import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Paradero } from 'src/paraderos/entities/paradero.entity';
import { DataSource, In, Repository } from 'typeorm';
import { CreateRutaDto } from './dto/create-ruta.dto';
import { RutaParaderoDto } from './dto/ruta-paradero.dto';
import { UpdateRutaDto } from './dto/update-ruta.dto';
import { RutaParadero } from 'src/paraderos/entities/ruta-paradero.entity';
import { Ruta } from './entities/ruta.entity';


@Injectable()
export class RutasService {
  constructor(
    @InjectRepository(Ruta)
    private readonly rutaRepository: Repository<Ruta>,

    @InjectRepository(Paradero)
    private readonly paraderoRepository: Repository<Paradero>,

    private readonly dataSource: DataSource,
  ) {}

  async create(createRutaDto: CreateRutaDto) {
    this.validarEstructuraParaderos(createRutaDto.paraderos);

    return this.dataSource.transaction(async (manager) => {
      const rutaRepo = manager.getRepository(Ruta);
      const rutaParaderoRepo = manager.getRepository(RutaParadero);
      const paraderoRepo = manager.getRepository(Paradero);

      const paraderoIds = createRutaDto.paraderos.map(
        (item) => item.paraderoId,
      );

      const paraderosEncontrados = await paraderoRepo.find({
        where: {
          id: In(paraderoIds),
          activo: true,
        },
      });

      this.validarParaderosExistentesYActivos(
        paraderoIds,
        paraderosEncontrados,
      );

      this.validarParaderosLogicamenteUnicos(paraderosEncontrados);

      const codigo = await this.generarCodigoUnico(rutaRepo);

      const tiempoTotal = this.calcularTiempoTotal(createRutaDto.paraderos);

      const ruta = rutaRepo.create({
        codigo,
        nombre: createRutaDto.nombre.trim().replace(/\s+/g, ' '),
        descripcion: createRutaDto.descripcion.trim().replace(/\s+/g, ' '),
        tarifa: createRutaDto.tarifa,
        tiempoEstimadoTotalMinutos: tiempoTotal,
        activo: true,
      });

      const rutaGuardada = await rutaRepo.save(ruta);

      const rutaParaderos = createRutaDto.paraderos.map((item) => {
        const paradero = paraderosEncontrados.find(
          (p) => p.id === item.paraderoId,
        );

        if (!paradero) {
          throw new BadRequestException(
            `El paradero con id ${item.paraderoId} no existe o está inactivo.`,
          );
        }

        return rutaParaderoRepo.create({
          ruta: rutaGuardada,
          paradero,
          orden: item.orden,
          distanciaDesdeAnteriorMetros: item.distanciaDesdeAnteriorMetros,
          tiempoEstimadoDesdeAnteriorMinutos:
            item.tiempoEstimadoDesdeAnteriorMinutos,
        });
      });

      await rutaParaderoRepo.save(rutaParaderos);

      const rutaCompleta = await this.obtenerRutaConParaderos(
        rutaGuardada.id,
        rutaRepo,
      );

      return {
        message: 'Ruta creada correctamente.',
        data: this.formatearRutaConParaderos(rutaCompleta),
      };
    });
  }

  async findAll(nombre?: string) {
    const query = this.rutaRepository
      .createQueryBuilder('ruta')
      .where('ruta.activo = :activo', { activo: true })
      .orderBy('ruta.nombre', 'ASC');

    if (nombre) {
      query.andWhere('LOWER(ruta.nombre) LIKE LOWER(:nombre)', {
        nombre: `%${nombre.trim()}%`,
      });
    }

    const rutas = await query.getMany();

    return {
      message: 'Listado de rutas disponibles obtenido correctamente.',
      total: rutas.length,
      data: rutas.map((ruta) => ({
        id: ruta.id,
        codigo: ruta.codigo,
        nombre: ruta.nombre,
        descripcion: ruta.descripcion,
        tarifa: ruta.tarifa,
        tiempoEstimadoTotalMinutos: ruta.tiempoEstimadoTotalMinutos,
        activo: ruta.activo,
      })),
    };
  }

  async findOne(id: number) {
    const ruta = await this.obtenerRutaConParaderos(id);

    return {
      message: 'Ruta encontrada correctamente.',
      data: this.formatearRutaConParaderos(ruta),
    };
  }

  async getMapaRuta(id: number) {
    const ruta = await this.obtenerRutaConParaderos(id);

    return {
      message:
        'Datos de la ruta para visualización en mapa obtenidos correctamente.',
      data: {
        id: ruta.id,
        codigo: ruta.codigo,
        nombre: ruta.nombre,
        descripcion: ruta.descripcion,
        tarifa: ruta.tarifa,
        tiempoEstimadoTotalMinutos: ruta.tiempoEstimadoTotalMinutos,
        puntos: ruta.paraderos.map((rutaParadero) => ({
          orden: rutaParadero.orden,
          paraderoId: rutaParadero.paradero.id,
          codigo: rutaParadero.paradero.codigo,
          nombre: rutaParadero.paradero.nombre,
          latitud: rutaParadero.paradero.latitud,
          longitud: rutaParadero.paradero.longitud,
          tipo: rutaParadero.paradero.tipo,
          distanciaDesdeAnteriorMetros:
            rutaParadero.distanciaDesdeAnteriorMetros,
          tiempoEstimadoDesdeAnteriorMinutos:
            rutaParadero.tiempoEstimadoDesdeAnteriorMinutos,
        })),
      },
    };
  }

  async update(id: number, updateRutaDto: UpdateRutaDto) {
    return this.dataSource.transaction(async (manager) => {
      const rutaRepo = manager.getRepository(Ruta);
      const rutaParaderoRepo = manager.getRepository(RutaParadero);
      const paraderoRepo = manager.getRepository(Paradero);

      const ruta = await rutaRepo.findOne({
        where: {
          id,
          activo: true,
        },
      });

      if (!ruta) {
        throw new NotFoundException(`No existe una ruta activa con id ${id}.`);
      }

      if (updateRutaDto.nombre !== undefined) {
        ruta.nombre = updateRutaDto.nombre.trim().replace(/\s+/g, ' ');
      }

      if (updateRutaDto.descripcion !== undefined) {
        ruta.descripcion = updateRutaDto.descripcion
          .trim()
          .replace(/\s+/g, ' ');
      }

      if (updateRutaDto.tarifa !== undefined) {
        ruta.tarifa = updateRutaDto.tarifa;
      }

      if (updateRutaDto.paraderos !== undefined) {
        this.validarEstructuraParaderos(updateRutaDto.paraderos);

        const paraderoIds = updateRutaDto.paraderos.map(
          (item) => item.paraderoId,
        );

        const paraderosEncontrados = await paraderoRepo.find({
          where: {
            id: In(paraderoIds),
            activo: true,
          },
        });

        this.validarParaderosExistentesYActivos(
          paraderoIds,
          paraderosEncontrados,
        );

        this.validarParaderosLogicamenteUnicos(paraderosEncontrados);

        ruta.tiempoEstimadoTotalMinutos = this.calcularTiempoTotal(
          updateRutaDto.paraderos,
        );

        await rutaParaderoRepo
          .createQueryBuilder()
          .delete()
          .from(RutaParadero)
          .where('ruta_id = :rutaId', { rutaId: id })
          .execute();

        const nuevosRutaParaderos = updateRutaDto.paraderos.map((item) => {
          const paradero = paraderosEncontrados.find(
            (p) => p.id === item.paraderoId,
          );

          if (!paradero) {
            throw new BadRequestException(
              `El paradero con id ${item.paraderoId} no existe o está inactivo.`,
            );
          }

          return rutaParaderoRepo.create({
            ruta,
            paradero,
            orden: item.orden,
            distanciaDesdeAnteriorMetros: item.distanciaDesdeAnteriorMetros,
            tiempoEstimadoDesdeAnteriorMinutos:
              item.tiempoEstimadoDesdeAnteriorMinutos,
          });
        });

        await rutaParaderoRepo.save(nuevosRutaParaderos);
      }

      await rutaRepo.save(ruta);

      const rutaActualizada = await this.obtenerRutaConParaderos(id, rutaRepo);

      return {
        message: 'Ruta actualizada correctamente.',
        data: this.formatearRutaConParaderos(rutaActualizada),
      };
    });
  }

  async remove(id: number) {
    const ruta = await this.rutaRepository.findOne({
      where: {
        id,
        activo: true,
      },
    });

    if (!ruta) {
      throw new NotFoundException(`No existe una ruta activa con id ${id}.`);
    }

    ruta.activo = false;

    await this.rutaRepository.save(ruta);

    return {
      message: 'Ruta eliminada correctamente.',
      data: {
        id: ruta.id,
        codigo: ruta.codigo,
        activo: ruta.activo,
      },
    };
  }

  private async obtenerRutaConParaderos(
    id: number,
    repository: Repository<Ruta> = this.rutaRepository,
  ): Promise<Ruta> {
    const ruta = await repository
      .createQueryBuilder('ruta')
      .leftJoinAndSelect('ruta.paraderos', 'rutaParadero')
      .leftJoinAndSelect('rutaParadero.paradero', 'paradero')
      .where('ruta.id = :id', { id })
      .andWhere('ruta.activo = :activo', { activo: true })
      .orderBy('rutaParadero.orden', 'ASC')
      .getOne();

    if (!ruta) {
      throw new NotFoundException(`No existe una ruta activa con id ${id}.`);
    }

    return ruta;
  }

  private validarEstructuraParaderos(paraderos: RutaParaderoDto[]): void {
    if (!paraderos || paraderos.length < 3) {
      throw new BadRequestException(
        'La ruta debe tener al menos 3 paraderos.',
      );
    }

    const paraderoIds = paraderos.map((item) => item.paraderoId);
    const ordenes = paraderos.map((item) => item.orden);

    const paraderosUnicos = new Set(paraderoIds);
    if (paraderosUnicos.size !== paraderoIds.length) {
      throw new BadRequestException(
        'La ruta no puede tener paraderos duplicados.',
      );
    }

    const ordenesUnicos = new Set(ordenes);
    if (ordenesUnicos.size !== ordenes.length) {
      throw new BadRequestException(
        'La ruta no puede tener órdenes duplicados.',
      );
    }

    const ordenesOrdenados = [...ordenes].sort((a, b) => a - b);

    for (let i = 0; i < ordenesOrdenados.length; i++) {
      const ordenEsperado = i + 1;

      if (ordenesOrdenados[i] !== ordenEsperado) {
        throw new BadRequestException(
          'Los órdenes de los paraderos deben ser secuenciales iniciando en 1.',
        );
      }
    }

    const primerParadero = paraderos.find((item) => item.orden === 1);

    if (!primerParadero) {
      throw new BadRequestException(
        'La ruta debe tener un paradero inicial con orden 1.',
      );
    }

    if (
      primerParadero.distanciaDesdeAnteriorMetros !== 0 ||
      primerParadero.tiempoEstimadoDesdeAnteriorMinutos !== 0
    ) {
      throw new BadRequestException(
        'El primer paradero debe tener distancia y tiempo desde anterior en 0.',
      );
    }

    const paraderosPosteriores = paraderos.filter((item) => item.orden > 1);

    const existeDistanciaInvalida = paraderosPosteriores.some(
      (item) => item.distanciaDesdeAnteriorMetros <= 0,
    );

    if (existeDistanciaInvalida) {
      throw new BadRequestException(
        'Los paraderos posteriores al primero deben tener distancia mayor a 0.',
      );
    }

    const existeTiempoInvalido = paraderosPosteriores.some(
      (item) => item.tiempoEstimadoDesdeAnteriorMinutos <= 0,
    );

    if (existeTiempoInvalido) {
      throw new BadRequestException(
        'Los paraderos posteriores al primero deben tener tiempo estimado mayor a 0.',
      );
    }
  }

  private validarParaderosExistentesYActivos(
    paraderoIds: number[],
    paraderosEncontrados: Paradero[],
  ): void {
    if (paraderosEncontrados.length !== paraderoIds.length) {
      throw new BadRequestException(
        'Uno o más paraderos no existen o están inactivos.',
      );
    }
  }

  private validarParaderosLogicamenteUnicos(paraderos: Paradero[]): void {
    const claves = paraderos.map((paradero) =>
      this.generarClaveLogicaParadero(paradero),
    );

    const clavesUnicas = new Set(claves);

    if (clavesUnicas.size !== claves.length) {
      throw new BadRequestException(
        'La ruta contiene paraderos duplicados por nombre y ubicación GPS. Corrige los paraderos antes de crear la ruta.',
      );
    }
  }

  private generarClaveLogicaParadero(paradero: Paradero): string {
    const nombre = paradero.nombre.trim().replace(/\s+/g, ' ').toLowerCase();
    const latitud = Number(paradero.latitud).toFixed(7);
    const longitud = Number(paradero.longitud).toFixed(7);

    return `${nombre}|${latitud}|${longitud}`;
  }

  private calcularTiempoTotal(paraderos: RutaParaderoDto[]): number {
    return paraderos.reduce(
      (total, item) => total + item.tiempoEstimadoDesdeAnteriorMinutos,
      0,
    );
  }

  private async generarCodigoUnico(
    repository: Repository<Ruta> = this.rutaRepository,
  ): Promise<string> {
    let codigo = '';
    let existeRuta: Ruta | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `RUT-${numeroAleatorio}`;

      existeRuta = await repository.findOne({
        where: { codigo },
      });
    } while (existeRuta);

    return codigo;
  }

  private formatearRutaConParaderos(ruta: Ruta) {
    return {
      id: ruta.id,
      codigo: ruta.codigo,
      nombre: ruta.nombre,
      descripcion: ruta.descripcion,
      tarifa: ruta.tarifa,
      tiempoEstimadoTotalMinutos: ruta.tiempoEstimadoTotalMinutos,
      activo: ruta.activo,
      paraderos: ruta.paraderos.map((rutaParadero) => ({
        orden: rutaParadero.orden,
        distanciaDesdeAnteriorMetros:
          rutaParadero.distanciaDesdeAnteriorMetros,
        tiempoEstimadoDesdeAnteriorMinutos:
          rutaParadero.tiempoEstimadoDesdeAnteriorMinutos,
        paradero: {
          id: rutaParadero.paradero.id,
          codigo: rutaParadero.paradero.codigo,
          nombre: rutaParadero.paradero.nombre,
          latitud: rutaParadero.paradero.latitud,
          longitud: rutaParadero.paradero.longitud,
          tipo: rutaParadero.paradero.tipo,
        },
      })),
    };
  }
}