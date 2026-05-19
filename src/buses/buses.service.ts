import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EstadoBus } from 'src/common/enums/estado-bus.enum';
import { Empresa } from 'src/empresas/entities/empresa.entity';
import { Repository } from 'typeorm';
import { CreateBusDto } from './dto/create-bus.dto';
import { UpdateBusDto } from './dto/update-bus.dto';
import { Bus } from './entities/bus.entity';

@Injectable()
export class BusesService {
  constructor(
    @InjectRepository(Bus)
    private readonly busRepository: Repository<Bus>,

    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,
  ) {}

  async create(empresaIdHeader: string | undefined, createBusDto: CreateBusDto) {
    const empresaId = this.obtenerEmpresaIdDesdeHeader(empresaIdHeader);

    this.validarCapacidades(
      createBusDto.capacidadMaximaPasajeros,
      createBusDto.capacidadSentados,
      createBusDto.capacidadParados,
    );

    const empresa = await this.empresaRepository.findOne({
      where: {
        id: empresaId,
        activo: true,
      },
    });

    if (!empresa) {
      throw new BadRequestException(
        `No existe una empresa activa con id ${empresaId}.`,
      );
    }

    const placaNormalizada = this.normalizarPlaca(createBusDto.placa);

    await this.validarPlacaUnica(placaNormalizada);

    const codigo = await this.generarCodigoUnico();
    const codigoQr = await this.generarCodigoQrUnico();

    const bus = this.busRepository.create({
      codigo,
      placa: placaNormalizada,
      modelo: createBusDto.modelo.trim().replace(/\s+/g, ' '),
      anio: createBusDto.anio,
      capacidadMaximaPasajeros: createBusDto.capacidadMaximaPasajeros,
      capacidadSentados: createBusDto.capacidadSentados,
      capacidadParados: createBusDto.capacidadParados,
      estado: createBusDto.estado,
      fotoUrl: createBusDto.fotoUrl ?? null,
      codigoQr,
      disponibleParaProgramacion: createBusDto.estado === EstadoBus.OPERATIVO,
      activo: true,
      empresa,
    });

    const busGuardado = await this.busRepository.save(bus);

    return {
      message: 'Bus registrado correctamente.',
      data: this.formatearBus(busGuardado),
    };
  }

  async findAll(empresaIdHeader?: string) {
    const query = this.busRepository
      .createQueryBuilder('bus')
      .leftJoinAndSelect('bus.empresa', 'empresa')
      .where('bus.activo = :activo', { activo: true })
      .orderBy('bus.placa', 'ASC');

    if (empresaIdHeader) {
      const empresaId = this.obtenerEmpresaIdDesdeHeader(empresaIdHeader);
      query.andWhere('empresa.id = :empresaId', { empresaId });
    }

    const buses = await query.getMany();

    return {
      message: 'Listado de buses obtenido correctamente.',
      total: buses.length,
      data: buses.map((bus) => this.formatearBus(bus)),
    };
  }

  async findOne(id: number) {
    const bus = await this.busRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        empresa: true,
      },
    });

    if (!bus) {
      throw new NotFoundException(`No existe un bus activo con id ${id}.`);
    }

    return {
      message: 'Bus encontrado correctamente.',
      data: this.formatearBus(bus),
    };
  }

  async update(id: number, updateBusDto: UpdateBusDto) {
    const bus = await this.busRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        empresa: true,
      },
    });

    if (!bus) {
      throw new NotFoundException(`No existe un bus activo con id ${id}.`);
    }

    const placaFinal =
      updateBusDto.placa !== undefined
        ? this.normalizarPlaca(updateBusDto.placa)
        : bus.placa;

    if (placaFinal !== bus.placa) {
      await this.validarPlacaUnica(placaFinal, id);
    }

    const capacidadMaximaFinal =
      updateBusDto.capacidadMaximaPasajeros ?? bus.capacidadMaximaPasajeros;

    const capacidadSentadosFinal =
      updateBusDto.capacidadSentados ?? bus.capacidadSentados;

    const capacidadParadosFinal =
      updateBusDto.capacidadParados ?? bus.capacidadParados;

    this.validarCapacidades(
      capacidadMaximaFinal,
      capacidadSentadosFinal,
      capacidadParadosFinal,
    );

    const estadoFinal = updateBusDto.estado ?? bus.estado;

    Object.assign(bus, {
      ...updateBusDto,
      placa: placaFinal,
      modelo:
        updateBusDto.modelo !== undefined
          ? updateBusDto.modelo.trim().replace(/\s+/g, ' ')
          : bus.modelo,
      capacidadMaximaPasajeros: capacidadMaximaFinal,
      capacidadSentados: capacidadSentadosFinal,
      capacidadParados: capacidadParadosFinal,
      estado: estadoFinal,
      disponibleParaProgramacion: estadoFinal === EstadoBus.OPERATIVO,
    });

    const busActualizado = await this.busRepository.save(bus);

    return {
      message: 'Bus actualizado correctamente.',
      data: this.formatearBus(busActualizado),
    };
  }

  async actualizarFoto(id: number, fotoUrl: string) {
    const bus = await this.busRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        empresa: true,
      },
    });

    if (!bus) {
      throw new NotFoundException(`No existe un bus activo con id ${id}.`);
    }

    bus.fotoUrl = fotoUrl;

    const busActualizado = await this.busRepository.save(bus);

    return {
      message: 'Foto del bus actualizada correctamente.',
      data: this.formatearBus(busActualizado),
    };
  }

  async remove(id: number) {
    const bus = await this.busRepository.findOne({
      where: {
        id,
        activo: true,
      },
    });

    if (!bus) {
      throw new NotFoundException(`No existe un bus activo con id ${id}.`);
    }

    bus.activo = false;
    bus.disponibleParaProgramacion = false;

    await this.busRepository.save(bus);

    return {
      message: 'Bus eliminado correctamente.',
      data: {
        id: bus.id,
        codigo: bus.codigo,
        placa: bus.placa,
        activo: bus.activo,
        disponibleParaProgramacion: bus.disponibleParaProgramacion,
      },
    };
  }

  private obtenerEmpresaIdDesdeHeader(empresaIdHeader?: string): number {
    if (!empresaIdHeader) {
      throw new BadRequestException(
        'El header x-empresa-id es obligatorio para asociar el bus a la empresa autenticada.',
      );
    }

    const empresaId = Number(empresaIdHeader);

    if (!Number.isInteger(empresaId) || empresaId <= 0) {
      throw new BadRequestException(
        'El header x-empresa-id debe ser un número entero mayor a 0.',
      );
    }

    return empresaId;
  }

  private validarCapacidades(
    capacidadMaximaPasajeros: number,
    capacidadSentados: number,
    capacidadParados: number,
  ): void {
    if (capacidadSentados + capacidadParados !== capacidadMaximaPasajeros) {
      throw new BadRequestException(
        'La suma de capacidad sentados y parados debe ser igual a la capacidad máxima de pasajeros.',
      );
    }
  }

  private async validarPlacaUnica(
    placa: string,
    idActual?: number,
  ): Promise<void> {
    const query = this.busRepository
      .createQueryBuilder('bus')
      .where('bus.placa = :placa', { placa })
      .andWhere('bus.activo = :activo', { activo: true });

    if (idActual) {
      query.andWhere('bus.id != :idActual', { idActual });
    }

    const busExistente = await query.getOne();

    if (busExistente) {
      throw new BadRequestException(
        'Ya existe un bus activo registrado con esa placa.',
      );
    }
  }

  private normalizarPlaca(placa: string): string {
    return placa.trim().replace(/\s+/g, '').replace(/-/g, '').toUpperCase();
  }

  private async generarCodigoUnico(): Promise<string> {
    let codigo = '';
    let existeBus: Bus | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `BUS-${numeroAleatorio}`;

      existeBus = await this.busRepository.findOne({
        where: { codigo },
      });
    } while (existeBus);

    return codigo;
  }

  private async generarCodigoQrUnico(): Promise<string> {
    let codigoQr = '';
    let existeBus: Bus | null = null;

    do {
      const numeroAleatorio = Math.floor(100000000 + Math.random() * 900000000);
      codigoQr = `QR-BUS-${numeroAleatorio}`;

      existeBus = await this.busRepository.findOne({
        where: { codigoQr },
      });
    } while (existeBus);

    return codigoQr;
  }

  private formatearBus(bus: Bus) {
    return {
      id: bus.id,
      codigo: bus.codigo,
      placa: bus.placa,
      modelo: bus.modelo,
      anio: bus.anio,
      capacidadMaximaPasajeros: bus.capacidadMaximaPasajeros,
      capacidadSentados: bus.capacidadSentados,
      capacidadParados: bus.capacidadParados,
      estado: bus.estado,
      fotoUrl: bus.fotoUrl,
      codigoQr: bus.codigoQr,
      qrPayload: `BUS_VALIDATION:${bus.codigoQr}`,
      disponibleParaProgramacion: bus.disponibleParaProgramacion,
      activo: bus.activo,
      empresa: bus.empresa
        ? {
            id: bus.empresa.id,
            codigo: bus.empresa.codigo,
            nombre: bus.empresa.nombre,
            nit: bus.empresa.nit,
          }
        : null,
    };
  }
}