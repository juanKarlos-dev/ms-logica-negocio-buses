import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { firstValueFrom } from 'rxjs';
import { Bus } from 'src/buses/entities/bus.entity';
import { EstadoIncidente } from 'src/common/enums/estado-incidente.enum';
import { GravedadIncidente } from 'src/common/enums/gravedad-incidente.enum';
import { EstadoTurno } from 'src/common/enums/estado-turno.enum';
import { TipoIncidente } from 'src/common/enums/tipo-incidente.enum';
import { Turno } from 'src/turnos/entities/turno.entity';
import { Repository } from 'typeorm';
import { ComentarioIncidenteDto } from './dto/comentario-incidente.dto';
import { CrearIncidenteDto } from './dto/crear-incidente.dto';
import { QueryIncidentesDto } from './dto/query-incidentes.dto';
import { Incidente } from './entities/incidente.entity';

@Injectable()
export class IncidentesService {
  private readonly logger = new Logger(IncidentesService.name);

  constructor(
    @InjectRepository(Incidente)
    private readonly incidenteRepository: Repository<Incidente>,

    @InjectRepository(Turno)
    private readonly turnoRepository: Repository<Turno>,

    @InjectRepository(Bus)
    private readonly busRepository: Repository<Bus>,

    private readonly http: HttpService,
  ) {}

  async crearIncidente(
    conductorIdHeader: string | undefined,
    dto: CrearIncidenteDto,
  ) {
    const conductorId = this.obtenerConductorIdDesdeHeader(conductorIdHeader);

    const turno = await this.turnoRepository.findOne({
      where: {
        estado: EstadoTurno.EN_CURSO,
        activo: true,
        conductor: { id: conductorId },
      },
      relations: {
        conductor: { persona: true },
        bus: true,
      },
    });

    if (!turno) {
      throw new BadRequestException('No tienes un turno EN_CURSO activo.');
    }

    const codigo = await this.generarCodigoUnico();

    const incidente = this.incidenteRepository.create({
      codigo,
      tipo: dto.tipo,
      gravedad: dto.gravedad,
      descripcion: dto.descripcion ?? null,
      estado: EstadoIncidente.PENDIENTE,
      latitud: dto.latitud ?? null,
      longitud: dto.longitud ?? null,
      fechaHoraReporte: new Date(),
      turno,
      bus: turno.bus,
      activo: true,
    });

    const incidenteGuardado = await this.incidenteRepository.save(incidente);

    if (
      dto.gravedad === GravedadIncidente.ALTO ||
      dto.gravedad === GravedadIncidente.CRITICO
    ) {
      console.log('Enviando notificación email para incidente:', incidenteGuardado.gravedad);
      try {
        await firstValueFrom(
          this.http.post('http://localhost:3002/send-email', {
            to: 'juan.alegria22503@ucaldas.edu.co',
            subject: `🚨 Incidente ${incidenteGuardado.gravedad} - Bus ${turno.bus.placa}`,
            body: `<h2>Alerta de Incidente</h2>
              <p><b>Gravedad:</b> ${incidenteGuardado.gravedad}</p>
              <p><b>Tipo:</b> ${incidenteGuardado.tipo}</p>
              <p><b>Bus:</b> ${turno.bus.placa}</p>
              <p><b>Conductor:</b> ${turno.conductor.persona.nombres} ${turno.conductor.persona.apellidos}</p>
              <p><b>Descripción:</b> ${dto.descripcion ?? 'Sin descripción'}</p>
              <p><b>Fecha:</b> ${new Date().toLocaleString('es-CO')}</p>`,
            html: true,
          }),
        );
        console.log('Notificación email enviada correctamente para incidente:', incidenteGuardado.codigo);
      } catch (e) {
        this.logger.error('Error enviando notificación email: ' + e.message);
      }
    }

    return {
      message: 'Incidente reportado correctamente.',
      data: this.formatearIncidente(incidenteGuardado),
    };
  }

  async getIncidentesPorBus(
    empresaIdHeader: string | undefined,
    busId: number,
    query: QueryIncidentesDto,
  ) {
    const empresaId = this.obtenerEmpresaIdDesdeHeader(empresaIdHeader);

    const bus = await this.busRepository.findOne({
      where: { id: busId, activo: true, empresa: { id: empresaId } },
      relations: { empresa: true },
    });

    if (!bus) {
      throw new NotFoundException(
        'No existe un bus activo con ese id para la empresa indicada.',
      );
    }

    const qb = this.incidenteRepository
      .createQueryBuilder('incidente')
      .leftJoinAndSelect('incidente.turno', 'turno')
      .leftJoinAndSelect('turno.conductor', 'conductor')
      .leftJoinAndSelect('conductor.persona', 'persona')
      .leftJoinAndSelect('incidente.bus', 'bus')
      .addSelect('incidente.fotografias')
      .where('incidente.activo = :activo', { activo: true })
      .andWhere('bus.id = :busId', { busId })
      .orderBy('incidente.fechaHoraReporte', 'DESC');

    if (query.tipo) {
      qb.andWhere('incidente.tipo = :tipo', { tipo: query.tipo });
    }

    if (query.estado) {
      qb.andWhere('incidente.estado = :estado', { estado: query.estado });
    }

    const incidentes = await qb.getMany();

    const porTipo = Object.values(TipoIncidente).reduce(
      (acc, tipo) => {
        acc[tipo] = incidentes.filter((inc) => inc.tipo === tipo).length;
        return acc;
      },
      {} as Record<string, number>,
    );

    const porEstado = Object.values(EstadoIncidente).reduce(
      (acc, estado) => {
        acc[estado] = incidentes.filter((inc) => inc.estado === estado).length;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      message: 'Listado de incidentes del bus obtenido correctamente.',
      total: incidentes.length,
      estadisticas: {
        total: incidentes.length,
        porTipo,
        porEstado,
        tasaResolucion:
          incidentes.length === 0
            ? '0%'
            : `${Math.round((porEstado['RESUELTO'] / incidentes.length) * 100)}%`,
      },
      data: incidentes.map((inc) => ({
        id: inc.id,
        codigo: inc.codigo,
        tipo: inc.tipo,
        gravedad: inc.gravedad,
        descripcion: inc.descripcion ?? null,
        estado: inc.estado,
        comentarioSeguimiento: inc.comentarioSeguimiento ?? null,
        fechaHoraReporte: inc.fechaHoraReporte,
        latitud: inc.latitud ?? null,
        longitud: inc.longitud ?? null,
        conductor: inc.turno?.conductor?.persona
          ? {
              nombres: inc.turno.conductor.persona.nombres,
              apellidos: inc.turno.conductor.persona.apellidos,
            }
          : null,
        bus: inc.bus ? { id: inc.bus.id, placa: inc.bus.placa } : null,
        fotografias: inc.fotografias ? JSON.parse(inc.fotografias) : [],
      })),
    };
  }

  async agregarComentarioIncidente(
    incidenteId: number,
    empresaIdHeader: string | undefined,
    dto: ComentarioIncidenteDto,
  ) {
    const empresaId = this.obtenerEmpresaIdDesdeHeader(empresaIdHeader);

    const incidente = await this.incidenteRepository.findOne({
      where: { id: incidenteId, activo: true },
      relations: {
        bus: { empresa: true },
        turno: { conductor: { persona: true } },
      },
    });

    if (!incidente) {
      throw new NotFoundException(
        `No existe un incidente activo con id ${incidenteId}.`,
      );
    }

    if (incidente.bus.empresa.id !== empresaId) {
      throw new BadRequestException(
        'El incidente no pertenece a un bus de la empresa indicada.',
      );
    }

    incidente.comentarioSeguimiento = dto.comentario;

    if (dto.nuevoEstado) {
      incidente.estado = dto.nuevoEstado;
    }

    const incidenteActualizado =
      await this.incidenteRepository.save(incidente);

    return {
      message: 'Comentario de seguimiento registrado correctamente.',
      data: this.formatearIncidente(incidenteActualizado),
    };
  }

  async agregarFotografias(id: number, files: Express.Multer.File[]) {
    const fotos = files.filter((f) => f.fieldname === 'fotografias');

    if (fotos.length === 0) {
      throw new BadRequestException(
        'No se recibieron archivos con el campo "fotografias".',
      );
    }

    const incidente = await this.incidenteRepository.findOne({
      where: { id, activo: true },
    });

    if (!incidente) {
      throw new NotFoundException(
        `No existe un incidente activo con id ${id}.`,
      );
    }

    const fotosActuales: string[] = incidente.fotografias
      ? (JSON.parse(incidente.fotografias) as string[])
      : [];

    if (fotosActuales.length + fotos.length > 5) {
      throw new BadRequestException(
        `El incidente ya tiene ${fotosActuales.length} fotografía(s). No se pueden superar 5 en total.`,
      );
    }

    const nuevasRutas = fotos.map(
      (file) => `uploads/incidentes/${file.filename}`,
    );
    const fotosActualizadas = [...fotosActuales, ...nuevasRutas];

    incidente.fotografias = JSON.stringify(fotosActualizadas);
    const incidenteActualizado =
      await this.incidenteRepository.save(incidente);

    return {
      message: 'Fotografías agregadas correctamente.',
      data: {
        id: incidenteActualizado.id,
        codigo: incidenteActualizado.codigo,
        totalFotografias: fotosActualizadas.length,
        fotografias: fotosActualizadas,
      },
    };
  }

  async findIncidentesPorBus(
    busId: number,
    filtros: { tipo?: TipoIncidente; estado?: EstadoIncidente },
  ) {
    const bus = await this.busRepository.findOne({
      where: { id: busId, activo: true },
    });

    if (!bus) {
      throw new NotFoundException(`No existe un bus activo con id ${busId}.`);
    }

    const query = this.incidenteRepository
      .createQueryBuilder('incidente')
      .leftJoinAndSelect('incidente.turno', 'turno')
      .leftJoinAndSelect('turno.conductor', 'conductor')
      .leftJoinAndSelect('conductor.persona', 'persona')
      .leftJoinAndSelect('incidente.bus', 'bus')
      .where('incidente.activo = :activo', { activo: true })
      .andWhere('bus.id = :busId', { busId })
      .orderBy('incidente.fechaHoraReporte', 'DESC');

    if (filtros.tipo) {
      query.andWhere('incidente.tipo = :tipo', { tipo: filtros.tipo });
    }

    if (filtros.estado) {
      query.andWhere('incidente.estado = :estado', { estado: filtros.estado });
    }

    const incidentes = await query.getMany();

    return {
      message: 'Listado de incidentes del bus obtenido correctamente.',
      total: incidentes.length,
      data: incidentes.map((inc) => this.formatearIncidente(inc)),
    };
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

  private async generarCodigoUnico(): Promise<string> {
    let codigo = '';
    let existeIncidente: Incidente | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `INC-${numeroAleatorio}`;

      existeIncidente = await this.incidenteRepository.findOne({
        where: { codigo },
      });
    } while (existeIncidente);

    return codigo;
  }

  private formatearIncidente(incidente: Incidente) {
    return {
      id: incidente.id,
      codigo: incidente.codigo,
      tipo: incidente.tipo,
      gravedad: incidente.gravedad,
      descripcion: incidente.descripcion ?? null,
      estado: incidente.estado,
      comentarioSeguimiento: incidente.comentarioSeguimiento ?? null,
      latitud: incidente.latitud ?? null,
      longitud: incidente.longitud ?? null,
      fechaHoraReporte: incidente.fechaHoraReporte,
      activo: incidente.activo,
      turno: incidente.turno
        ? {
            id: incidente.turno.id,
            codigo: incidente.turno.codigo,
            estado: incidente.turno.estado,
            conductor: incidente.turno.conductor
              ? {
                  id: incidente.turno.conductor.id,
                  codigo: incidente.turno.conductor.codigo,
                  persona: incidente.turno.conductor.persona
                    ? {
                        nombres: incidente.turno.conductor.persona.nombres,
                        apellidos: incidente.turno.conductor.persona.apellidos,
                      }
                    : null,
                }
              : null,
          }
        : null,
      bus: incidente.bus
        ? {
            id: incidente.bus.id,
            codigo: incidente.bus.codigo,
            placa: incidente.bus.placa,
          }
        : null,
    };
  }
}
