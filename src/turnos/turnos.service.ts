import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Bus } from 'src/buses/entities/bus.entity';
import { EstadoBus } from 'src/common/enums/estado-bus.enum';
import { EstadoGps } from 'src/common/enums/estado-gps.enum';
import { EstadoTurno } from 'src/common/enums/estado-turno.enum';

import { Empresa } from 'src/empresas/entities/empresa.entity';
import { Gps } from 'src/gps/entities/gps.entity';
import { Repository } from 'typeorm';
import { CreateTurnoDto } from './dto/create-turno.dto';
import { FinalizarTurnoDto } from './dto/finalizar-turno.dto';
import { IniciarTurnoDto } from './dto/iniciar-turno.dto';
import { UpdateTurnoDto } from './dto/update-turno.dto';
import { Turno } from './entities/turno.entity';
import { Conductor } from 'src/conductores/entities/conductore.entity';

@Injectable()
export class TurnosService {
  constructor(
    @InjectRepository(Turno)
    private readonly turnoRepository: Repository<Turno>,

    @InjectRepository(Conductor)
    private readonly conductorRepository: Repository<Conductor>,

    @InjectRepository(Bus)
    private readonly busRepository: Repository<Bus>,

    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,

    @InjectRepository(Gps)
    private readonly gpsRepository: Repository<Gps>,
  ) {}

  async create(
    empresaIdHeader: string | undefined,
    createTurnoDto: CreateTurnoDto,
  ) {
    const empresaId = this.obtenerEmpresaIdDesdeHeader(empresaIdHeader);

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

    const conductor = await this.conductorRepository.findOne({
      where: {
        id: createTurnoDto.conductorId,
        activo: true,
        empresa: {
          id: empresaId,
        },
      },
      relations: {
        persona: true,
        empresa: true,
      },
    });

    if (!conductor) {
      throw new BadRequestException(
        'El conductor no existe, está inactivo o no pertenece a la empresa.',
      );
    }

    const bus = await this.busRepository.findOne({
      where: {
        id: createTurnoDto.busId,
        activo: true,
        empresa: {
          id: empresaId,
        },
      },
      relations: {
        empresa: true,
      },
    });

    if (!bus) {
      throw new BadRequestException(
        'El bus no existe, está inactivo o no pertenece a la empresa.',
      );
    }

    if (bus.estado !== EstadoBus.OPERATIVO) {
      throw new BadRequestException(
        'Solo se pueden programar turnos para buses en estado OPERATIVO.',
      );
    }

    const fechaInicio = new Date(createTurnoDto.fechaInicioProgramada);
    const fechaFin = new Date(createTurnoDto.fechaFinProgramada);

    this.validarRangoFechas(fechaInicio, fechaFin);

    await this.validarSinCruceDeTurnosBus(bus.id, fechaInicio, fechaFin);
    await this.validarSinCruceDeTurnosConductor(
      conductor.id,
      fechaInicio,
      fechaFin,
    );

    const codigo = await this.generarCodigoUnico();

    const turno = this.turnoRepository.create({
      codigo,
      fechaInicioProgramada: fechaInicio,
      fechaFinProgramada: fechaFin,
      fechaInicioReal: null,
      fechaFinReal: null,
      estado: EstadoTurno.PROGRAMADO,
      observacionesInicio: null,
      activo: true,
      conductor,
      bus,
      empresa,
    });

    const turnoGuardado = await this.turnoRepository.save(turno);

    return {
      message: 'Turno programado correctamente.',
      data: this.formatearTurno(turnoGuardado),
    };
  }

  async findTurnoActualAsignado(conductorIdHeader: string | undefined) {
    const conductorId = this.obtenerConductorIdDesdeHeader(conductorIdHeader);
    const ahora = new Date();

    const turno = await this.turnoRepository
      .createQueryBuilder('turno')
      .leftJoinAndSelect('turno.conductor', 'conductor')
      .leftJoinAndSelect('conductor.persona', 'persona')
      .leftJoinAndSelect('turno.bus', 'bus')
      .leftJoinAndSelect('turno.empresa', 'empresa')
      .where('turno.activo = :activo', { activo: true })
      .andWhere('conductor.id = :conductorId', { conductorId })
      .andWhere('turno.estado = :estado', {
        estado: EstadoTurno.PROGRAMADO,
      })
      .andWhere('turno.fechaInicioProgramada <= :ahora', { ahora })
      .andWhere('turno.fechaFinProgramada >= :ahora', { ahora })
      .getOne();

    if (!turno) {
      throw new NotFoundException(
        'No tienes un turno PROGRAMADO para la fecha/hora actual.',
      );
    }

    return {
      message: 'Turno actual asignado obtenido correctamente.',
      data: {
        turnoId: turno.id,
        codigo: turno.codigo,
        estado: turno.estado,
        fechaInicioProgramada: turno.fechaInicioProgramada,
        fechaFinProgramada: turno.fechaFinProgramada,
        busAsignado: {
          id: turno.bus.id,
          codigo: turno.bus.codigo,
          placa: turno.bus.placa,
          modelo: turno.bus.modelo,
          estado: turno.bus.estado,
        },
        conductor: {
          id: turno.conductor.id,
          codigo: turno.conductor.codigo,
          nombres: turno.conductor.persona.nombres,
          apellidos: turno.conductor.persona.apellidos,
        },
        empresa: {
          id: turno.empresa.id,
          codigo: turno.empresa.codigo,
          nombre: turno.empresa.nombre,
        },
      },
    };
  }

  async iniciarTurno(
    turnoId: number,
    conductorIdHeader: string | undefined,
    iniciarTurnoDto: IniciarTurnoDto,
  ) {
    const conductorId = this.obtenerConductorIdDesdeHeader(conductorIdHeader);

    const turno = await this.turnoRepository.findOne({
      where: {
        id: turnoId,
        activo: true,
      },
      relations: {
        conductor: {
          persona: true,
        },
        bus: {
          empresa: true,
        },
        empresa: true,
      },
    });

    if (!turno) {
      throw new NotFoundException(`No existe un turno activo con id ${turnoId}.`);
    }

    if (turno.conductor.id !== conductorId) {
      throw new BadRequestException(
        'El turno no pertenece al conductor autenticado.',
      );
    }

    if (turno.estado !== EstadoTurno.PROGRAMADO) {
      throw new BadRequestException(
        'Solo se pueden iniciar turnos en estado PROGRAMADO.',
      );
    }

    const ahora = new Date();

    if (turno.bus.estado !== EstadoBus.OPERATIVO) {
      throw new BadRequestException(
        'No se puede iniciar el turno porque el bus asignado no está en estado OPERATIVO.',
      );
    }

    if (iniciarTurnoDto.estadoConfirmadoBus !== EstadoBus.OPERATIVO) {
      throw new BadRequestException(
        'Para iniciar el turno, el conductor debe confirmar que el bus está OPERATIVO.',
      );
    }

    turno.estado = EstadoTurno.EN_CURSO;
    turno.fechaInicioReal = ahora;
    turno.observacionesInicio = iniciarTurnoDto.observacionesInicio ?? null;

    const turnoIniciado = await this.turnoRepository.save(turno);

    return {
      message: 'Turno iniciado correctamente.',
      data: this.formatearTurno(turnoIniciado),
    };
  }

  async finalizarTurno(id: number, dto: FinalizarTurnoDto) {
    const turno = await this.turnoRepository.findOne({
      where: { id, activo: true },
      relations: {
        conductor: { persona: true },
        bus: true,
        empresa: true,
      },
    });

    if (!turno) {
      throw new NotFoundException(`No existe un turno activo con id ${id}.`);
    }

    if (turno.estado !== EstadoTurno.EN_CURSO) {
      throw new BadRequestException(
        'Solo se pueden finalizar turnos en estado EN_CURSO.',
      );
    }

    turno.estado = EstadoTurno.FINALIZADO;
    turno.fechaFinReal = new Date();
    if (dto.observacionesCierre) turno.observacionesCierre = dto.observacionesCierre;

    const turnoFinalizado = await this.turnoRepository.save(turno);

    return {
      message: 'Turno finalizado correctamente.',
      data: this.formatearTurno(turnoFinalizado),
    };
  }

  async findAll(empresaIdHeader?: string) {
    const query = this.turnoRepository
      .createQueryBuilder('turno')
      .leftJoinAndSelect('turno.conductor', 'conductor')
      .leftJoinAndSelect('conductor.persona', 'persona')
      .leftJoinAndSelect('turno.bus', 'bus')
      .leftJoinAndSelect('turno.empresa', 'empresa')
      .where('turno.activo = :activo', { activo: true })
      .orderBy('turno.fechaInicioProgramada', 'ASC');

    if (empresaIdHeader) {
      const empresaId = this.obtenerEmpresaIdDesdeHeader(empresaIdHeader);
      query.andWhere('empresa.id = :empresaId', { empresaId });
    }

    const turnos = await query.getMany();

    return {
      message: 'Listado de turnos obtenido correctamente.',
      total: turnos.length,
      data: turnos.map((turno) => this.formatearTurno(turno)),
    };
  }

  async findOne(id: number) {
    const turno = await this.turnoRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        conductor: {
          persona: true,
        },
        bus: true,
        empresa: true,
      },
    });

    if (!turno) {
      throw new NotFoundException(`No existe un turno activo con id ${id}.`);
    }

    return {
      message: 'Turno encontrado correctamente.',
      data: this.formatearTurno(turno),
    };
  }

  async update(id: number, updateTurnoDto: UpdateTurnoDto) {
    const turno = await this.turnoRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        conductor: {
          persona: true,
        },
        bus: true,
        empresa: true,
      },
    });

    if (!turno) {
      throw new NotFoundException(`No existe un turno activo con id ${id}.`);
    }

    if (turno.estado !== EstadoTurno.PROGRAMADO) {
      throw new BadRequestException(
        'Solo se pueden modificar turnos en estado PROGRAMADO.',
      );
    }

    const fechaInicio =
      updateTurnoDto.fechaInicioProgramada !== undefined
        ? new Date(updateTurnoDto.fechaInicioProgramada)
        : turno.fechaInicioProgramada;

    const fechaFin =
      updateTurnoDto.fechaFinProgramada !== undefined
        ? new Date(updateTurnoDto.fechaFinProgramada)
        : turno.fechaFinProgramada;

    this.validarRangoFechas(fechaInicio, fechaFin);

    if (
      updateTurnoDto.busId !== undefined &&
      updateTurnoDto.busId !== turno.bus.id
    ) {
      const bus = await this.busRepository.findOne({
        where: {
          id: updateTurnoDto.busId,
          activo: true,
          empresa: {
            id: turno.empresa.id,
          },
        },
        relations: {
          empresa: true,
        },
      });

      if (!bus) {
        throw new BadRequestException(
          'El bus no existe, está inactivo o no pertenece a la empresa.',
        );
      }

      if (bus.estado !== EstadoBus.OPERATIVO) {
        throw new BadRequestException(
          'Solo se pueden programar turnos para buses en estado OPERATIVO.',
        );
      }

      turno.bus = bus;
    }

    if (
      updateTurnoDto.conductorId !== undefined &&
      updateTurnoDto.conductorId !== turno.conductor.id
    ) {
      const conductor = await this.conductorRepository.findOne({
        where: {
          id: updateTurnoDto.conductorId,
          activo: true,
          empresa: {
            id: turno.empresa.id,
          },
        },
        relations: {
          persona: true,
          empresa: true,
        },
      });

      if (!conductor) {
        throw new BadRequestException(
          'El conductor no existe, está inactivo o no pertenece a la empresa.',
        );
      }

      turno.conductor = conductor;
    }

    await this.validarSinCruceDeTurnosBus(
      turno.bus.id,
      fechaInicio,
      fechaFin,
      id,
    );

    await this.validarSinCruceDeTurnosConductor(
      turno.conductor.id,
      fechaInicio,
      fechaFin,
      id,
    );

    turno.fechaInicioProgramada = fechaInicio;
    turno.fechaFinProgramada = fechaFin;

    const turnoActualizado = await this.turnoRepository.save(turno);

    return {
      message: 'Turno actualizado correctamente.',
      data: this.formatearTurno(turnoActualizado),
    };
  }

  async remove(id: number) {
    const turno = await this.turnoRepository.findOne({
      where: {
        id,
        activo: true,
      },
    });

    if (!turno) {
      throw new NotFoundException(`No existe un turno activo con id ${id}.`);
    }

    if (turno.estado === EstadoTurno.EN_CURSO) {
      throw new BadRequestException(
        'No se puede eliminar un turno que está EN_CURSO.',
      );
    }

    turno.activo = false;
    turno.estado = EstadoTurno.CANCELADO;

    await this.turnoRepository.save(turno);

    return {
      message: 'Turno cancelado correctamente.',
      data: {
        id: turno.id,
        codigo: turno.codigo,
        estado: turno.estado,
        activo: turno.activo,
      },
    };
  }

  private async activarGpsDelBus(
    bus: Bus,
    latitudInicial: number | undefined,
    longitudInicial: number | undefined,
    fechaActualizacion: Date,
  ): Promise<Gps> {
    let gps = await this.gpsRepository.findOne({
      where: {
        bus: {
          id: bus.id,
        },
      },
      relations: {
        bus: true,
      },
    });

    if (!gps) {
      const codigo = await this.generarCodigoGpsUnico();

      gps = this.gpsRepository.create({
        codigo,
        bus,
        estado: EstadoGps.ACTIVO,
        trackingActivo: true,
        latitudActual: latitudInicial ?? null,
        longitudActual: longitudInicial ?? null,
        fechaUltimaActualizacion: fechaActualizacion,
        activo: true,
      });
    } else {
      gps.estado = EstadoGps.ACTIVO;
      gps.trackingActivo = true;
      gps.latitudActual = latitudInicial ?? gps.latitudActual ?? null;
      gps.longitudActual = longitudInicial ?? gps.longitudActual ?? null;
      gps.fechaUltimaActualizacion = fechaActualizacion;
      gps.activo = true;
    }

    return this.gpsRepository.save(gps);
  }

  private obtenerEmpresaIdDesdeHeader(empresaIdHeader?: string): number {
    if (!empresaIdHeader) {
      throw new BadRequestException('El header x-empresa-id es obligatorio.');
    }

    const empresaId = Number(empresaIdHeader);

    if (!Number.isInteger(empresaId) || empresaId <= 0) {
      throw new BadRequestException(
        'El header x-empresa-id debe ser un número entero mayor a 0.',
      );
    }

    return empresaId;
  }

  private obtenerConductorIdDesdeHeader(conductorIdHeader?: string): number {
    if (!conductorIdHeader) {
      throw new BadRequestException(
        'El header x-conductor-id es obligatorio.',
      );
    }

    const conductorId = Number(conductorIdHeader);

    if (!Number.isInteger(conductorId) || conductorId <= 0) {
      throw new BadRequestException(
        'El header x-conductor-id debe ser un número entero mayor a 0.',
      );
    }

    return conductorId;
  }

  private validarRangoFechas(fechaInicio: Date, fechaFin: Date): void {
    if (
      Number.isNaN(fechaInicio.getTime()) ||
      Number.isNaN(fechaFin.getTime())
    ) {
      throw new BadRequestException('Las fechas del turno no son válidas.');
    }

    if (fechaInicio >= fechaFin) {
      throw new BadRequestException(
        'La fecha de inicio del turno debe ser menor que la fecha de fin.',
      );
    }
  }

  private async validarSinCruceDeTurnosBus(
    busId: number,
    fechaInicio: Date,
    fechaFin: Date,
    turnoIdActual?: number,
  ): Promise<void> {
    const query = this.turnoRepository
      .createQueryBuilder('turno')
      .leftJoin('turno.bus', 'bus')
      .where('bus.id = :busId', { busId })
      .andWhere('turno.activo = :activo', { activo: true })
      .andWhere('turno.estado IN (:...estados)', {
        estados: [EstadoTurno.PROGRAMADO, EstadoTurno.EN_CURSO],
      })
      .andWhere('turno.fechaInicioProgramada < :fechaFin', { fechaFin })
      .andWhere('turno.fechaFinProgramada > :fechaInicio', { fechaInicio });

    if (turnoIdActual) {
      query.andWhere('turno.id != :turnoIdActual', { turnoIdActual });
    }

    const turnoExistente = await query.getOne();

    if (turnoExistente) {
      throw new BadRequestException(
        'El bus ya tiene un turno programado que se cruza con ese horario.',
      );
    }
  }

  private async validarSinCruceDeTurnosConductor(
    conductorId: number,
    fechaInicio: Date,
    fechaFin: Date,
    turnoIdActual?: number,
  ): Promise<void> {
    const query = this.turnoRepository
      .createQueryBuilder('turno')
      .leftJoin('turno.conductor', 'conductor')
      .where('conductor.id = :conductorId', { conductorId })
      .andWhere('turno.activo = :activo', { activo: true })
      .andWhere('turno.estado IN (:...estados)', {
        estados: [EstadoTurno.PROGRAMADO, EstadoTurno.EN_CURSO],
      })
      .andWhere('turno.fechaInicioProgramada < :fechaFin', { fechaFin })
      .andWhere('turno.fechaFinProgramada > :fechaInicio', { fechaInicio });

    if (turnoIdActual) {
      query.andWhere('turno.id != :turnoIdActual', { turnoIdActual });
    }

    const turnoExistente = await query.getOne();

    if (turnoExistente) {
      throw new BadRequestException(
        'El conductor ya tiene un turno programado que se cruza con ese horario.',
      );
    }
  }

  private async generarCodigoUnico(): Promise<string> {
    let codigo = '';
    let existeTurno: Turno | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `TUR-${numeroAleatorio}`;

      existeTurno = await this.turnoRepository.findOne({
        where: { codigo },
      });
    } while (existeTurno);

    return codigo;
  }

  private async generarCodigoGpsUnico(): Promise<string> {
    let codigo = '';
    let existeGps: Gps | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `GPS-${numeroAleatorio}`;

      existeGps = await this.gpsRepository.findOne({
        where: { codigo },
      });
    } while (existeGps);

    return codigo;
  }

  private formatearTurno(turno: Turno) {
    return {
      id: turno.id,
      codigo: turno.codigo,
      fechaInicioProgramada: turno.fechaInicioProgramada,
      fechaFinProgramada: turno.fechaFinProgramada,
      fechaInicioReal: turno.fechaInicioReal,
      fechaFinReal: turno.fechaFinReal,
      estado: turno.estado,
      observacionesInicio: turno.observacionesInicio,
      activo: turno.activo,
      conductor: turno.conductor
        ? {
            id: turno.conductor.id,
            codigo: turno.conductor.codigo,
            numeroLicencia: turno.conductor.numeroLicencia,
            persona: turno.conductor.persona
              ? {
                  id: turno.conductor.persona.id,
                  nombres: turno.conductor.persona.nombres,
                  apellidos: turno.conductor.persona.apellidos,
                  numeroDocumento:
                    turno.conductor.persona.numeroDocumento,
                  email: turno.conductor.persona.email,
                }
              : null,
          }
        : null,
      bus: turno.bus
        ? {
            id: turno.bus.id,
            codigo: turno.bus.codigo,
            placa: turno.bus.placa,
            modelo: turno.bus.modelo,
            estado: turno.bus.estado,
          }
        : null,
      empresa: turno.empresa
        ? {
            id: turno.empresa.id,
            codigo: turno.empresa.codigo,
            nombre: turno.empresa.nombre,
          }
        : null,
    };
  }
}