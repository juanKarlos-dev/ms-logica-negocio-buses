import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BuscarParaderosCercanosDto } from './dto/buscar-paraderos-cercanos.dto';
import { CreateParaderoDto } from './dto/create-paradero.dto';
import { UpdateParaderoDto } from './dto/update-paradero.dto';
import { Paradero } from './entities/paradero.entity';

@Injectable()
export class ParaderosService {
  constructor(
    @InjectRepository(Paradero)
    private readonly paraderoRepository: Repository<Paradero>,
  ) {}

  async create(createParaderoDto: CreateParaderoDto) {
    const nombreNormalizado = this.normalizarNombre(createParaderoDto.nombre);

    await this.validarParaderoDuplicado(
      nombreNormalizado,
      createParaderoDto.latitud,
      createParaderoDto.longitud,
    );

    const codigo = await this.generarCodigoUnico();

    const paradero = this.paraderoRepository.create({
      ...createParaderoDto,
      nombre: nombreNormalizado,
      codigo,
      activo: true,
    });

    const paraderoGuardado = await this.paraderoRepository.save(paradero);

    return {
      message: 'Paradero registrado correctamente.',
      data: paraderoGuardado,
    };
  }

  async findAll(nombre?: string) {
    const query = this.paraderoRepository
      .createQueryBuilder('paradero')
      .where('paradero.activo = :activo', { activo: true })
      .orderBy('paradero.nombre', 'ASC');

    if (nombre) {
      query.andWhere('LOWER(paradero.nombre) LIKE LOWER(:nombre)', {
        nombre: `%${nombre.trim()}%`,
      });
    }

    const paraderos = await query.getMany();

    return {
      message: 'Listado de paraderos obtenido correctamente.',
      total: paraderos.length,
      data: paraderos,
    };
  }

  async findCercanos(query: BuscarParaderosCercanosDto) {
    const { latitud, longitud } = query;

    const paraderos = await this.paraderoRepository
      .createQueryBuilder('paradero')
      .leftJoinAndSelect('paradero.rutasParadero', 'rutaParadero')
      .leftJoinAndSelect(
        'rutaParadero.ruta',
        'ruta',
        'ruta.activo = :rutaActiva',
        { rutaActiva: true },
      )
      .where('paradero.activo = :activo', { activo: true })
      .getMany();

    const paraderosConDistancia = paraderos
      .map((paradero) => {
        const distanciaMetros = this.calcularDistanciaEnMetros(
          latitud,
          longitud,
          paradero.latitud,
          paradero.longitud,
        );

        const rutas =
          paradero.rutasParadero
            ?.filter((rutaParadero) => rutaParadero.ruta?.activo)
            .map((rutaParadero) => ({
              id: rutaParadero.ruta.id,
              codigo: rutaParadero.ruta.codigo,
              nombre: rutaParadero.ruta.nombre,
              descripcion: rutaParadero.ruta.descripcion,
              tarifa: rutaParadero.ruta.tarifa,
              ordenEnRuta: rutaParadero.orden,
            })) ?? [];

        return {
          id: paradero.id,
          codigo: paradero.codigo,
          nombre: paradero.nombre,
          latitud: paradero.latitud,
          longitud: paradero.longitud,
          tipo: paradero.tipo,
          distanciaMetros: Math.round(distanciaMetros),
          rutas,
        };
      })
      .sort((a, b) => a.distanciaMetros - b.distanciaMetros)
      .slice(0, 5);

    return {
      message: 'Paraderos cercanos obtenidos correctamente.',
      total: paraderosConDistancia.length,
      ubicacionReferencia: {
        latitud,
        longitud,
      },
      data: paraderosConDistancia,
    };
  }

  async findOne(id: number) {
    const paradero = await this.paraderoRepository.findOne({
      where: {
        id,
        activo: true,
      },
    });

    if (!paradero) {
      throw new NotFoundException(`No existe un paradero activo con id ${id}.`);
    }

    return {
      message: 'Paradero encontrado correctamente.',
      data: paradero,
    };
  }

  async update(id: number, updateParaderoDto: UpdateParaderoDto) {
    const paradero = await this.paraderoRepository.findOne({
      where: {
        id,
        activo: true,
      },
    });

    if (!paradero) {
      throw new NotFoundException(`No existe un paradero activo con id ${id}.`);
    }

    const nombreFinal =
      updateParaderoDto.nombre !== undefined
        ? this.normalizarNombre(updateParaderoDto.nombre)
        : paradero.nombre;

    const latitudFinal =
      updateParaderoDto.latitud !== undefined
        ? updateParaderoDto.latitud
        : paradero.latitud;

    const longitudFinal =
      updateParaderoDto.longitud !== undefined
        ? updateParaderoDto.longitud
        : paradero.longitud;

    await this.validarParaderoDuplicadoAlActualizar(
      id,
      nombreFinal,
      latitudFinal,
      longitudFinal,
    );

    Object.assign(paradero, {
      ...updateParaderoDto,
      nombre: nombreFinal,
      latitud: latitudFinal,
      longitud: longitudFinal,
    });

    const paraderoActualizado = await this.paraderoRepository.save(paradero);

    return {
      message: 'Paradero actualizado correctamente.',
      data: paraderoActualizado,
    };
  }

  async remove(id: number) {
    const paradero = await this.paraderoRepository.findOne({
      where: {
        id,
        activo: true,
      },
    });

    if (!paradero) {
      throw new NotFoundException(`No existe un paradero activo con id ${id}.`);
    }

    paradero.activo = false;

    await this.paraderoRepository.save(paradero);

    return {
      message: 'Paradero eliminado correctamente.',
      data: {
        id: paradero.id,
        codigo: paradero.codigo,
        activo: paradero.activo,
      },
    };
  }

  private async validarParaderoDuplicado(
    nombre: string,
    latitud: number,
    longitud: number,
  ): Promise<void> {
    const paraderoExistente = await this.paraderoRepository
      .createQueryBuilder('paradero')
      .where('LOWER(paradero.nombre) = LOWER(:nombre)', { nombre })
      .andWhere('paradero.latitud = :latitud', { latitud })
      .andWhere('paradero.longitud = :longitud', { longitud })
      .andWhere('paradero.activo = :activo', { activo: true })
      .getOne();

    if (paraderoExistente) {
      throw new BadRequestException(
        'Ya existe un paradero activo con el mismo nombre y la misma ubicación GPS.',
      );
    }
  }

  private async validarParaderoDuplicadoAlActualizar(
    id: number,
    nombre: string,
    latitud: number,
    longitud: number,
  ): Promise<void> {
    const paraderoExistente = await this.paraderoRepository
      .createQueryBuilder('paradero')
      .where('LOWER(paradero.nombre) = LOWER(:nombre)', { nombre })
      .andWhere('paradero.latitud = :latitud', { latitud })
      .andWhere('paradero.longitud = :longitud', { longitud })
      .andWhere('paradero.activo = :activo', { activo: true })
      .andWhere('paradero.id != :id', { id })
      .getOne();

    if (paraderoExistente) {
      throw new BadRequestException(
        'Ya existe otro paradero activo con el mismo nombre y la misma ubicación GPS.',
      );
    }
  }

  private async generarCodigoUnico(): Promise<string> {
    let codigo = '';
    let existeParadero: Paradero | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `PAR-${numeroAleatorio}`;

      existeParadero = await this.paraderoRepository.findOne({
        where: { codigo },
      });
    } while (existeParadero);

    return codigo;
  }

  private normalizarNombre(nombre: string): string {
    return nombre.trim().replace(/\s+/g, ' ');
  }

  private calcularDistanciaEnMetros(
    latitudOrigen: number,
    longitudOrigen: number,
    latitudDestino: number,
    longitudDestino: number,
  ): number {
    const radioTierraMetros = 6371000;

    const latitudOrigenRad = this.convertirGradosARadianes(latitudOrigen);
    const latitudDestinoRad = this.convertirGradosARadianes(latitudDestino);

    const diferenciaLatitudRad = this.convertirGradosARadianes(
      latitudDestino - latitudOrigen,
    );

    const diferenciaLongitudRad = this.convertirGradosARadianes(
      longitudDestino - longitudOrigen,
    );

    const a =
      Math.sin(diferenciaLatitudRad / 2) *
        Math.sin(diferenciaLatitudRad / 2) +
      Math.cos(latitudOrigenRad) *
        Math.cos(latitudDestinoRad) *
        Math.sin(diferenciaLongitudRad / 2) *
        Math.sin(diferenciaLongitudRad / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return radioTierraMetros * c;
  }

  private convertirGradosARadianes(grados: number): number {
    return grados * (Math.PI / 180);
  }
}