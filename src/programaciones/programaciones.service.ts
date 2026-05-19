import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Bus } from 'src/buses/entities/bus.entity';
import { EstadoBus } from 'src/common/enums/estado-bus.enum';
import { EstadoProgramacion } from 'src/common/enums/estado-programacion.enum';
import { EstadoTurno } from 'src/common/enums/estado-turno.enum';

import { Empresa } from 'src/empresas/entities/empresa.entity';
import { Ruta } from 'src/rutas/entities/ruta.entity';
import { Turno } from 'src/turnos/entities/turno.entity';
import { Repository } from 'typeorm';
import { ConsultarHorariosDto } from './dto/consultar-horarios.dto';
import { Programacion } from './entities/programacione.entity';
import { CreateProgramacionDto } from './dto/create-programacione.dto';
import { UpdateProgramacionDto } from './dto/update-programacione.dto';
import { TipoRecurrencia } from 'src/common/enums/tipo-recurrencia.enum';



@Injectable()
export class ProgramacionesService {
  constructor(
    @InjectRepository(Programacion)
    private readonly programacionRepository: Repository<Programacion>,

    @InjectRepository(Ruta)
    private readonly rutaRepository: Repository<Ruta>,

    @InjectRepository(Bus)
    private readonly busRepository: Repository<Bus>,

    @InjectRepository(Turno)
    private readonly turnoRepository: Repository<Turno>,

    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,
  ) {}

  async create(
    empresaIdHeader: string | undefined,
    createProgramacionDto: CreateProgramacionDto,
  ) {
    const empresaId = this.obtenerEmpresaIdDesdeHeader(empresaIdHeader);

    const empresa = await this.obtenerEmpresaActiva(empresaId);
    const ruta = await this.obtenerRutaActiva(createProgramacionDto.rutaId);
    const bus = await this.obtenerBusActivoDeEmpresa(
      createProgramacionDto.busId,
      empresaId,
    );

    this.validarBusDisponibleParaProgramacion(bus);

    const fechaHoraSalida = new Date(createProgramacionDto.fechaHoraSalida);
    this.validarFecha(fechaHoraSalida, 'La fechaHoraSalida no es válida.');

    const margenToleranciaMinutos =
      createProgramacionDto.margenToleranciaMinutos ?? 5;

    const recurrente = createProgramacionDto.recurrente ?? false;
    const tipoRecurrencia =
      createProgramacionDto.tipoRecurrencia ?? TipoRecurrencia.NINGUNA;

    this.validarRecurrencia(recurrente, tipoRecurrencia);

    await this.validarSinProgramacionActivaBus(
      bus.id,
      fechaHoraSalida,
      margenToleranciaMinutos,
    );

    const turno = await this.buscarTurnoAsignadoParaBus(
      bus.id,
      empresaId,
      fechaHoraSalida,
    );

    const codigo = await this.generarCodigoUnico();

    const programacion = this.programacionRepository.create({
      codigo,
      fechaHoraSalida,
      margenToleranciaMinutos,
      recurrente,
      tipoRecurrencia,
      estado: EstadoProgramacion.PROGRAMADO,
      activo: true,
      ruta,
      bus,
      turno,
      empresa,
    });

    const programacionGuardada =
      await this.programacionRepository.save(programacion);

    const programacionCompleta = await this.obtenerProgramacionConRelaciones(
      programacionGuardada.id,
    );

    return {
      message: 'Programación creada correctamente.',
      data: this.formatearProgramacion(programacionCompleta),
    };
  }

  async findAll(empresaIdHeader?: string) {
    const query = this.programacionRepository
      .createQueryBuilder('programacion')
      .leftJoinAndSelect('programacion.ruta', 'ruta')
      .leftJoinAndSelect('programacion.bus', 'bus')
      .leftJoinAndSelect('programacion.turno', 'turno')
      .leftJoinAndSelect('turno.conductor', 'conductor')
      .leftJoinAndSelect('conductor.persona', 'persona')
      .leftJoinAndSelect('programacion.empresa', 'empresa')
      .where('programacion.activo = :activo', { activo: true })
      .orderBy('programacion.fechaHoraSalida', 'ASC');

    if (empresaIdHeader) {
      const empresaId = this.obtenerEmpresaIdDesdeHeader(empresaIdHeader);
      query.andWhere('empresa.id = :empresaId', { empresaId });
    }

    const programaciones = await query.getMany();

    return {
      message: 'Listado de programaciones obtenido correctamente.',
      total: programaciones.length,
      data: programaciones.map((programacion) =>
        this.formatearProgramacion(programacion),
      ),
    };
  }

  async findHorariosVisibles(queryDto: ConsultarHorariosDto) {
    const query = this.programacionRepository
      .createQueryBuilder('programacion')
      .leftJoinAndSelect('programacion.ruta', 'ruta')
      .leftJoinAndSelect('programacion.bus', 'bus')
      .leftJoinAndSelect('programacion.turno', 'turno')
      .leftJoinAndSelect('turno.conductor', 'conductor')
      .leftJoinAndSelect('conductor.persona', 'persona')
      .leftJoinAndSelect('programacion.empresa', 'empresa')
      .where('programacion.activo = :activo', { activo: true })
      .andWhere('programacion.estado = :estado', {
        estado: EstadoProgramacion.PROGRAMADO,
      })
      .orderBy('programacion.fechaHoraSalida', 'ASC');

    if (queryDto.rutaId !== undefined) {
      query.andWhere('ruta.id = :rutaId', { rutaId: queryDto.rutaId });
    }

    if (queryDto.fechaDesde !== undefined) {
      const fechaDesde = new Date(queryDto.fechaDesde);
      this.validarFecha(fechaDesde, 'La fechaDesde no es válida.');
      query.andWhere('programacion.fechaHoraSalida >= :fechaDesde', {
        fechaDesde,
      });
    }

    if (queryDto.fechaHasta !== undefined) {
      const fechaHasta = new Date(queryDto.fechaHasta);
      this.validarFecha(fechaHasta, 'La fechaHasta no es válida.');
      query.andWhere('programacion.fechaHoraSalida <= :fechaHasta', {
        fechaHasta,
      });
    }

    const programaciones = await query.getMany();

    return {
      message: 'Horarios visibles obtenidos correctamente.',
      total: programaciones.length,
      data: programaciones.map((programacion) => ({
        id: programacion.id,
        codigo: programacion.codigo,
        fechaHoraSalida: programacion.fechaHoraSalida,
        margenToleranciaMinutos: programacion.margenToleranciaMinutos,
        recurrente: programacion.recurrente,
        tipoRecurrencia: programacion.tipoRecurrencia,
        estado: programacion.estado,
        ruta: {
          id: programacion.ruta.id,
          codigo: programacion.ruta.codigo,
          nombre: programacion.ruta.nombre,
          descripcion: programacion.ruta.descripcion,
          tarifa: programacion.ruta.tarifa,
          tiempoEstimadoTotalMinutos:
            programacion.ruta.tiempoEstimadoTotalMinutos,
        },
        bus: {
          id: programacion.bus.id,
          codigo: programacion.bus.codigo,
          placa: programacion.bus.placa,
          modelo: programacion.bus.modelo,
          estado: programacion.bus.estado,
        },
        conductor: {
          id: programacion.turno.conductor.id,
          codigo: programacion.turno.conductor.codigo,
          nombres: programacion.turno.conductor.persona.nombres,
          apellidos: programacion.turno.conductor.persona.apellidos,
        },
        empresa: {
          id: programacion.empresa.id,
          codigo: programacion.empresa.codigo,
          nombre: programacion.empresa.nombre,
        },
      })),
    };
  }

  async findOne(id: number) {
    const programacion = await this.obtenerProgramacionConRelaciones(id);

    return {
      message: 'Programación encontrada correctamente.',
      data: this.formatearProgramacion(programacion),
    };
  }

  async update(id: number, updateProgramacionDto: UpdateProgramacionDto) {
    const programacion = await this.obtenerProgramacionConRelaciones(id);

    if (programacion.estado !== EstadoProgramacion.PROGRAMADO) {
      throw new BadRequestException(
        'Solo se pueden modificar programaciones en estado PROGRAMADO.',
      );
    }

    const rutaIdFinal = updateProgramacionDto.rutaId ?? programacion.ruta.id;
    const busIdFinal = updateProgramacionDto.busId ?? programacion.bus.id;

    const fechaHoraSalidaFinal =
      updateProgramacionDto.fechaHoraSalida !== undefined
        ? new Date(updateProgramacionDto.fechaHoraSalida)
        : programacion.fechaHoraSalida;

    this.validarFecha(
      fechaHoraSalidaFinal,
      'La fechaHoraSalida no es válida.',
    );

    const margenFinal =
      updateProgramacionDto.margenToleranciaMinutos ??
      programacion.margenToleranciaMinutos;

    const recurrenteFinal =
      updateProgramacionDto.recurrente ?? programacion.recurrente;

    const tipoRecurrenciaFinal =
      updateProgramacionDto.tipoRecurrencia ?? programacion.tipoRecurrencia;

    this.validarRecurrencia(recurrenteFinal, tipoRecurrenciaFinal);

    const ruta = await this.obtenerRutaActiva(rutaIdFinal);
    const bus = await this.obtenerBusActivoDeEmpresa(
      busIdFinal,
      programacion.empresa.id,
    );

    this.validarBusDisponibleParaProgramacion(bus);

    await this.validarSinProgramacionActivaBus(
      bus.id,
      fechaHoraSalidaFinal,
      margenFinal,
      id,
    );

    const turno = await this.buscarTurnoAsignadoParaBus(
      bus.id,
      programacion.empresa.id,
      fechaHoraSalidaFinal,
    );

    programacion.ruta = ruta;
    programacion.bus = bus;
    programacion.turno = turno;
    programacion.fechaHoraSalida = fechaHoraSalidaFinal;
    programacion.margenToleranciaMinutos = margenFinal;
    programacion.recurrente = recurrenteFinal;
    programacion.tipoRecurrencia = tipoRecurrenciaFinal;

    if (updateProgramacionDto.estado !== undefined) {
      programacion.estado = updateProgramacionDto.estado;
    }

    const programacionActualizada =
      await this.programacionRepository.save(programacion);

    const programacionCompleta = await this.obtenerProgramacionConRelaciones(
      programacionActualizada.id,
    );

    return {
      message: 'Programación actualizada correctamente.',
      data: this.formatearProgramacion(programacionCompleta),
    };
  }

  async remove(id: number) {
    const programacion = await this.programacionRepository.findOne({
      where: {
        id,
        activo: true,
      },
    });

    if (!programacion) {
      throw new NotFoundException(
        `No existe una programación activa con id ${id}.`,
      );
    }

    programacion.activo = false;
    programacion.estado = EstadoProgramacion.CANCELADO;

    await this.programacionRepository.save(programacion);

    return {
      message: 'Programación cancelada correctamente.',
      data: {
        id: programacion.id,
        codigo: programacion.codigo,
        estado: programacion.estado,
        activo: programacion.activo,
      },
    };
  }

  private async obtenerEmpresaActiva(empresaId: number): Promise<Empresa> {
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

    return empresa;
  }

  private async obtenerRutaActiva(rutaId: number): Promise<Ruta> {
    const ruta = await this.rutaRepository.findOne({
      where: {
        id: rutaId,
        activo: true,
      },
    });

    if (!ruta) {
      throw new BadRequestException(
        `No existe una ruta activa con id ${rutaId}.`,
      );
    }

    return ruta;
  }

  private async obtenerBusActivoDeEmpresa(
    busId: number,
    empresaId: number,
  ): Promise<Bus> {
    const bus = await this.busRepository.findOne({
      where: {
        id: busId,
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

    return bus;
  }

  private validarBusDisponibleParaProgramacion(bus: Bus): void {
    if (bus.estado !== EstadoBus.OPERATIVO) {
      throw new BadRequestException(
        'El bus debe estar en estado OPERATIVO para crear una programación.',
      );
    }

    if (!bus.disponibleParaProgramacion) {
      throw new BadRequestException(
        'El bus no está disponible para asignar programaciones.',
      );
    }
  }

  private async buscarTurnoAsignadoParaBus(
    busId: number,
    empresaId: number,
    fechaHoraSalida: Date,
  ): Promise<Turno> {
    const turno = await this.turnoRepository
      .createQueryBuilder('turno')
      .leftJoinAndSelect('turno.conductor', 'conductor')
      .leftJoinAndSelect('conductor.persona', 'persona')
      .leftJoinAndSelect('turno.bus', 'bus')
      .leftJoinAndSelect('turno.empresa', 'empresa')
      .where('turno.activo = :activo', { activo: true })
      .andWhere('empresa.id = :empresaId', { empresaId })
      .andWhere('bus.id = :busId', { busId })
      .andWhere('turno.estado IN (:...estados)', {
        estados: [EstadoTurno.PROGRAMADO, EstadoTurno.EN_CURSO],
      })
      .andWhere('turno.fechaInicioProgramada <= :fechaHoraSalida', {
        fechaHoraSalida,
      })
      .andWhere('turno.fechaFinProgramada >= :fechaHoraSalida', {
        fechaHoraSalida,
      })
      .getOne();

    if (!turno) {
      throw new BadRequestException(
        'El bus no tiene un conductor asignado mediante turno para ese horario.',
      );
    }

    return turno;
  }

  private async validarSinProgramacionActivaBus(
    busId: number,
    fechaHoraSalida: Date,
    margenToleranciaMinutos: number,
    programacionIdActual?: number,
  ): Promise<void> {
    const query = this.programacionRepository
      .createQueryBuilder('programacion')
      .leftJoin('programacion.bus', 'bus')
      .where('programacion.activo = :activo', { activo: true })
      .andWhere('programacion.estado = :estado', {
        estado: EstadoProgramacion.PROGRAMADO,
      })
      .andWhere('bus.id = :busId', { busId })
      .andWhere(
        'ABS(TIMESTAMPDIFF(MINUTE, programacion.fecha_hora_salida, :fechaHoraSalida)) <= GREATEST(programacion.margen_tolerancia_minutos, :margenToleranciaMinutos)',
        {
          fechaHoraSalida,
          margenToleranciaMinutos,
        },
      );

    if (programacionIdActual) {
      query.andWhere('programacion.id != :programacionIdActual', {
        programacionIdActual,
      });
    }

    const programacionExistente = await query.getOne();

    if (programacionExistente) {
      throw new BadRequestException(
        'El bus ya tiene una programación activa en el mismo horario o dentro del margen de tolerancia.',
      );
    }
  }

  private validarRecurrencia(
    recurrente: boolean,
    tipoRecurrencia: TipoRecurrencia,
  ): void {
    if (recurrente && tipoRecurrencia === TipoRecurrencia.NINGUNA) {
      throw new BadRequestException(
        'Si la programación es recurrente, debe indicar LUNES_A_VIERNES, FINES_DE_SEMANA o DIARIA.',
      );
    }

    if (!recurrente && tipoRecurrencia !== TipoRecurrencia.NINGUNA) {
      throw new BadRequestException(
        'Si la programación no es recurrente, el tipoRecurrencia debe ser NINGUNA.',
      );
    }
  }

  private validarFecha(fecha: Date, mensaje: string): void {
    if (Number.isNaN(fecha.getTime())) {
      throw new BadRequestException(mensaje);
    }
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

  private async obtenerProgramacionConRelaciones(
    id: number,
  ): Promise<Programacion> {
    const programacion = await this.programacionRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        ruta: true,
        bus: true,
        turno: {
          conductor: {
            persona: true,
          },
        },
        empresa: true,
      },
    });

    if (!programacion) {
      throw new NotFoundException(
        `No existe una programación activa con id ${id}.`,
      );
    }

    return programacion;
  }

  private async generarCodigoUnico(): Promise<string> {
    let codigo = '';
    let existeProgramacion: Programacion | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `PRO-${numeroAleatorio}`;

      existeProgramacion = await this.programacionRepository.findOne({
        where: { codigo },
      });
    } while (existeProgramacion);

    return codigo;
  }

  private formatearProgramacion(programacion: Programacion) {
    return {
      id: programacion.id,
      codigo: programacion.codigo,
      fechaHoraSalida: programacion.fechaHoraSalida,
      margenToleranciaMinutos: programacion.margenToleranciaMinutos,
      recurrente: programacion.recurrente,
      tipoRecurrencia: programacion.tipoRecurrencia,
      estado: programacion.estado,
      activo: programacion.activo,
      ruta: programacion.ruta
        ? {
            id: programacion.ruta.id,
            codigo: programacion.ruta.codigo,
            nombre: programacion.ruta.nombre,
            descripcion: programacion.ruta.descripcion,
            tarifa: programacion.ruta.tarifa,
            tiempoEstimadoTotalMinutos:
              programacion.ruta.tiempoEstimadoTotalMinutos,
          }
        : null,
      bus: programacion.bus
        ? {
            id: programacion.bus.id,
            codigo: programacion.bus.codigo,
            placa: programacion.bus.placa,
            modelo: programacion.bus.modelo,
            estado: programacion.bus.estado,
            disponibleParaProgramacion:
              programacion.bus.disponibleParaProgramacion,
          }
        : null,
      turno: programacion.turno
        ? {
            id: programacion.turno.id,
            codigo: programacion.turno.codigo,
            estado: programacion.turno.estado,
            fechaInicioProgramada: programacion.turno.fechaInicioProgramada,
            fechaFinProgramada: programacion.turno.fechaFinProgramada,
            conductor: programacion.turno.conductor
              ? {
                  id: programacion.turno.conductor.id,
                  codigo: programacion.turno.conductor.codigo,
                  numeroLicencia: programacion.turno.conductor.numeroLicencia,
                  persona: programacion.turno.conductor.persona
                    ? {
                        id: programacion.turno.conductor.persona.id,
                        nombres: programacion.turno.conductor.persona.nombres,
                        apellidos:
                          programacion.turno.conductor.persona.apellidos,
                        numeroDocumento:
                          programacion.turno.conductor.persona
                            .numeroDocumento,
                        email: programacion.turno.conductor.persona.email,
                      }
                    : null,
                }
              : null,
          }
        : null,
      empresa: programacion.empresa
        ? {
            id: programacion.empresa.id,
            codigo: programacion.empresa.codigo,
            nombre: programacion.empresa.nombre,
            nit: programacion.empresa.nit,
          }
        : null,
    };
  }
}