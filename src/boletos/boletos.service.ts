import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Bus } from 'src/buses/entities/bus.entity';
import { Ciudadano } from 'src/ciudadanos/entities/ciudadano.entity';
import { EstadoBoleto } from 'src/common/enums/estado-boleto.enum';
import { EstadoProgramacion } from 'src/common/enums/estado-programacion.enum';
import { TipoMetodoPago } from 'src/common/enums/tipo-metodo-pago.enum';
import { MetodoPagoCiudadano } from 'src/metodos-pago/entities/metodo-pago-ciudadano.entity';
import { Paradero } from 'src/paraderos/entities/paradero.entity';

import { Programacion } from 'src/programaciones/entities/programacione.entity';
import { DataSource, Repository } from 'typeorm';
import { AbordajeBoletoDto } from './dto/abordaje-boleto.dto';
import { DescensoBoletoDto } from './dto/descenso-boleto.dto';
import { Boleto } from './entities/boleto.entity';
import { RutaParadero } from 'src/paraderos/entities/ruta-paradero.entity';

@Injectable()
export class BoletosService {
  constructor(
    @InjectRepository(Boleto)
    private readonly boletoRepository: Repository<Boleto>,

    @InjectRepository(Ciudadano)
    private readonly ciudadanoRepository: Repository<Ciudadano>,

    @InjectRepository(Bus)
    private readonly busRepository: Repository<Bus>,

    @InjectRepository(Programacion)
    private readonly programacionRepository: Repository<Programacion>,

    @InjectRepository(MetodoPagoCiudadano)
    private readonly metodoPagoCiudadanoRepository: Repository<MetodoPagoCiudadano>,

    @InjectRepository(Paradero)
    private readonly paraderoRepository: Repository<Paradero>,

    @InjectRepository(RutaParadero)
    private readonly rutaParaderoRepository: Repository<RutaParadero>,

    private readonly dataSource: DataSource,
  ) {}

  async registrarAbordaje(abordajeBoletoDto: AbordajeBoletoDto) {
    const ahora = new Date();

    return this.dataSource.transaction(async (manager) => {
      const ciudadanoRepo = manager.getRepository(Ciudadano);
      const busRepo = manager.getRepository(Bus);
      const programacionRepo = manager.getRepository(Programacion);
      const metodoPagoCiudadanoRepo =
        manager.getRepository(MetodoPagoCiudadano);
      const paraderoRepo = manager.getRepository(Paradero);
      const rutaParaderoRepo = manager.getRepository(RutaParadero);
      const boletoRepo = manager.getRepository(Boleto);

      const ciudadano = await ciudadanoRepo.findOne({
        where: {
          id: abordajeBoletoDto.ciudadanoId,
          activo: true,
        },
      });

      if (!ciudadano) {
        throw new BadRequestException(
          `No existe un ciudadano activo con id ${abordajeBoletoDto.ciudadanoId}.`,
        );
      }

      const bus = await busRepo.findOne({
        where: {
          id: abordajeBoletoDto.busId,
          activo: true,
        },
      });

      if (!bus) {
        throw new BadRequestException(
          `No existe un bus activo con id ${abordajeBoletoDto.busId}.`,
        );
      }

      const programacionActiva =
        await this.identificarProgramacionActivaDelBus(
          programacionRepo,
          bus.id,
          ahora,
        );

      const paraderoAbordaje = await paraderoRepo.findOne({
        where: {
          id: abordajeBoletoDto.paraderoAbordajeId,
          activo: true,
        },
      });

      if (!paraderoAbordaje) {
        throw new BadRequestException(
          `No existe un paradero activo con id ${abordajeBoletoDto.paraderoAbordajeId}.`,
        );
      }

      await this.validarParaderoPerteneceARuta(
        rutaParaderoRepo,
        programacionActiva.ruta.id,
        paraderoAbordaje.id,
      );

      await this.validarCiudadanoSinBoletoActivo(
        boletoRepo,
        ciudadano.id,
      );

      const pasajerosActivos = await boletoRepo.count({
        where: {
          programacion: {
            id: programacionActiva.id,
          },
          estado: EstadoBoleto.ACTIVO,
          activo: true,
        },
      });

      if (pasajerosActivos >= bus.capacidadMaximaPasajeros) {
        throw new BadRequestException(
          'Abordaje rechazado: el bus está lleno.',
        );
      }

      const metodoPagoCiudadano =
        await metodoPagoCiudadanoRepo.findOne({
          where: {
            id: abordajeBoletoDto.metodoPagoCiudadanoId,
            activo: true,
            ciudadano: {
              id: ciudadano.id,
            },
          },
          relations: {
            ciudadano: true,
            metodoPago: true,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

      if (!metodoPagoCiudadano) {
        throw new BadRequestException(
          'El método de pago no existe, está inactivo o no pertenece al ciudadano.',
        );
      }

      const tarifa = Number(programacionActiva.ruta.tarifa);
      let saldoRestante: number | null = null;

      if (
        metodoPagoCiudadano.metodoPago.tipo ===
        TipoMetodoPago.TARJETA_PREPAGADA
      ) {
        if (Number(metodoPagoCiudadano.saldo) < tarifa) {
          throw new BadRequestException(
            'Saldo insuficiente para realizar el abordaje.',
          );
        }

        metodoPagoCiudadano.saldo =
          Number(metodoPagoCiudadano.saldo) - tarifa;

        await metodoPagoCiudadanoRepo.save(metodoPagoCiudadano);

        saldoRestante = Number(metodoPagoCiudadano.saldo);
      }

      const codigo = await this.generarCodigoBoletoUnico(boletoRepo);

      const boleto = boletoRepo.create({
        codigo,
        ciudadano,
        programacion: programacionActiva,
        metodoPagoCiudadano,
        paraderoAbordaje,
        paraderoDescenso: null,
        tarifaAplicada: tarifa,
        saldoPosteriorAbordaje: saldoRestante,
        fechaHoraAbordaje: ahora,
        fechaHoraDescenso: null,
        estado: EstadoBoleto.ACTIVO,
        activo: true,
      });

      const boletoGuardado = await boletoRepo.save(boleto);

      const cuposDisponibles =
        bus.capacidadMaximaPasajeros - pasajerosActivos - 1;

      return {
        message: 'Abordaje exitoso',
        data: {
          boleto: {
            id: boletoGuardado.id,
            codigo: boletoGuardado.codigo,
            estado: boletoGuardado.estado,
            tarifaAplicada: boletoGuardado.tarifaAplicada,
            fechaHoraAbordaje: boletoGuardado.fechaHoraAbordaje,
          },
          ciudadano: {
            id: ciudadano.id,
          },
          programacion: {
            id: programacionActiva.id,
            codigo: programacionActiva.codigo,
            fechaHoraSalida: programacionActiva.fechaHoraSalida,
          },
          ruta: {
            id: programacionActiva.ruta.id,
            codigo: programacionActiva.ruta.codigo,
            nombre: programacionActiva.ruta.nombre,
            tarifa: programacionActiva.ruta.tarifa,
          },
          bus: {
            id: bus.id,
            codigo: bus.codigo,
            placa: bus.placa,
            capacidadMaximaPasajeros: bus.capacidadMaximaPasajeros,
            pasajerosActivos: pasajerosActivos + 1,
            cuposDisponibles,
          },
          metodoPago: {
            id: metodoPagoCiudadano.id,
            codigo: metodoPagoCiudadano.codigo,
            tipo: metodoPagoCiudadano.metodoPago.tipo,
            saldoRestante,
          },
          paraderoAbordaje: {
            id: paraderoAbordaje.id,
            codigo: paraderoAbordaje.codigo,
            nombre: paraderoAbordaje.nombre,
            latitud: paraderoAbordaje.latitud,
            longitud: paraderoAbordaje.longitud,
          },
        },
      };
    });
  }

  async registrarDescenso(descensoBoletoDto: DescensoBoletoDto) {
    return this.dataSource.transaction(async (manager) => {
      const boletoRepo = manager.getRepository(Boleto);
      const paraderoRepo = manager.getRepository(Paradero);
      const rutaParaderoRepo = manager.getRepository(RutaParadero);

      const boleto = await boletoRepo.findOne({
        where: {
          ciudadano: { id: descensoBoletoDto.ciudadanoId },
          estado: EstadoBoleto.ACTIVO,
          activo: true,
        },
        relations: {
          ciudadano: true,
          programacion: { ruta: true },
        },
      });

      if (!boleto) {
        throw new BadRequestException(
          'El ciudadano no tiene un boleto activo.',
        );
      }

      const paraderoDescenso = await paraderoRepo.findOne({
        where: {
          id: descensoBoletoDto.paraderoDescensoId,
          activo: true,
        },
      });

      if (!paraderoDescenso) {
        throw new BadRequestException(
          `No existe un paradero activo con id ${descensoBoletoDto.paraderoDescensoId}.`,
        );
      }

      await this.validarParaderoPerteneceARuta(
        rutaParaderoRepo,
        boleto.programacion.ruta.id,
        paraderoDescenso.id,
      );

      const ahora = new Date();
      const tiempoTotalViajeMinutos = Math.round(
        (ahora.getTime() - boleto.fechaHoraAbordaje.getTime()) / (1000 * 60),
      );

      boleto.estado = EstadoBoleto.COMPLETADO;
      boleto.fechaHoraDescenso = ahora;
      boleto.paraderoDescenso = paraderoDescenso;

      const boletoActualizado = await boletoRepo.save(boleto);

      return {
        message: 'Viaje completado - Gracias por usar nuestro servicio',
        data: {
          boleto: {
            id: boletoActualizado.id,
            codigo: boletoActualizado.codigo,
            estado: boletoActualizado.estado,
            tarifaAplicada: boletoActualizado.tarifaAplicada,
            fechaHoraAbordaje: boletoActualizado.fechaHoraAbordaje,
            fechaHoraDescenso: boletoActualizado.fechaHoraDescenso,
          },
          ciudadano: {
            id: boleto.ciudadano.id,
          },
          paraderoDescenso: {
            id: paraderoDescenso.id,
            codigo: paraderoDescenso.codigo,
            nombre: paraderoDescenso.nombre,
            latitud: paraderoDescenso.latitud,
            longitud: paraderoDescenso.longitud,
          },
          tiempoTotalViajeMinutos,
        },
      };
    });
  }

  async obtenerHistorialCiudadano(ciudadanoId: number) {
    const ciudadano = await this.ciudadanoRepository.findOne({
      where: { id: ciudadanoId, activo: true },
    });

    if (!ciudadano) {
      throw new NotFoundException(
        `No existe un ciudadano activo con id ${ciudadanoId}.`,
      );
    }

    const boletos = await this.boletoRepository.find({
      where: {
        ciudadano: { id: ciudadanoId },
        activo: true,
      },
      relations: {
        programacion: { ruta: true, bus: true },
        paraderoAbordaje: true,
        paraderoDescenso: true,
      },
      order: { fechaHoraAbordaje: 'DESC' },
    });

    return {
      message: 'Historial de viajes obtenido correctamente.',
      total: boletos.length,
      data: boletos.map((boleto) => {
        const tiempoViajeMinutos =
          boleto.fechaHoraDescenso
            ? Math.round(
                (boleto.fechaHoraDescenso.getTime() -
                  boleto.fechaHoraAbordaje.getTime()) /
                  (1000 * 60),
              )
            : null;

        return {
          id: boleto.id,
          codigo: boleto.codigo,
          estado: boleto.estado,
          tarifaAplicada: boleto.tarifaAplicada,
          fechaHoraAbordaje: boleto.fechaHoraAbordaje,
          fechaHoraDescenso: boleto.fechaHoraDescenso ?? null,
          tiempoViajeMinutos,
          paraderoAbordaje: boleto.paraderoAbordaje
            ? { id: boleto.paraderoAbordaje.id, nombre: boleto.paraderoAbordaje.nombre }
            : null,
          paraderoDescenso: boleto.paraderoDescenso
            ? { id: boleto.paraderoDescenso.id, nombre: boleto.paraderoDescenso.nombre }
            : null,
          ruta: boleto.programacion?.ruta
            ? { id: boleto.programacion.ruta.id, nombre: boleto.programacion.ruta.nombre }
            : null,
          bus: boleto.programacion?.bus
            ? { placa: boleto.programacion.bus.placa }
            : null,
        };
      }),
    };
  }

  async obtenerRecorridoViaje(id: number) {
    const boleto = await this.boletoRepository.findOne({
      where: { id, activo: true },
      relations: {
        ciudadano: true,
        programacion: {
          ruta: true,
          bus: true,
          turno: { conductor: { persona: true } },
        },
        metodoPagoCiudadano: { metodoPago: true },
        paraderoAbordaje: true,
        paraderoDescenso: true,
      },
    });

    if (!boleto) {
      throw new NotFoundException(`No existe un boleto activo con id ${id}.`);
    }

    const rutaParaderos = await this.rutaParaderoRepository.find({
      where: { ruta: { id: boleto.programacion.ruta.id } },
      relations: { paradero: true },
      order: { orden: 'ASC' },
    });

    const tiempoTotalViajeMinutos =
      boleto.fechaHoraDescenso
        ? Math.round(
            (boleto.fechaHoraDescenso.getTime() -
              boleto.fechaHoraAbordaje.getTime()) /
              (1000 * 60),
          )
        : null;

    const conductor = boleto.programacion.turno.conductor;
    const persona = conductor.persona;

    return {
      message: 'Recorrido del viaje obtenido correctamente.',
      data: {
        boleto: {
          id: boleto.id,
          codigo: boleto.codigo,
          estado: boleto.estado,
          tarifaAplicada: boleto.tarifaAplicada,
          fechaHoraAbordaje: boleto.fechaHoraAbordaje,
          fechaHoraDescenso: boleto.fechaHoraDescenso ?? null,
          tiempoTotalViajeMinutos,
        },
        ciudadano: { id: boleto.ciudadano.id },
        ruta: {
          id: boleto.programacion.ruta.id,
          codigo: boleto.programacion.ruta.codigo,
          nombre: boleto.programacion.ruta.nombre,
        },
        bus: {
          id: boleto.programacion.bus.id,
          codigo: boleto.programacion.bus.codigo,
          placa: boleto.programacion.bus.placa,
        },
        conductor: {
          id: conductor.id,
          nombreCompleto: `${persona.nombres} ${persona.apellidos}`,
        },
        paraderoAbordaje: {
          id: boleto.paraderoAbordaje.id,
          codigo: boleto.paraderoAbordaje.codigo,
          nombre: boleto.paraderoAbordaje.nombre,
          latitud: boleto.paraderoAbordaje.latitud,
          longitud: boleto.paraderoAbordaje.longitud,
        },
        paraderoDescenso: boleto.paraderoDescenso
          ? {
              id: boleto.paraderoDescenso.id,
              codigo: boleto.paraderoDescenso.codigo,
              nombre: boleto.paraderoDescenso.nombre,
              latitud: boleto.paraderoDescenso.latitud,
              longitud: boleto.paraderoDescenso.longitud,
            }
          : null,
        mapaRuta: rutaParaderos.map((rp) => ({
          orden: rp.orden,
          distanciaDesdeAnteriorMetros: rp.distanciaDesdeAnteriorMetros,
          tiempoEstimadoDesdeAnteriorMinutos: rp.tiempoEstimadoDesdeAnteriorMinutos,
          esParaderoAbordaje: rp.paradero.id === boleto.paraderoAbordaje.id,
          esParaderoDescenso: boleto.paraderoDescenso
            ? rp.paradero.id === boleto.paraderoDescenso.id
            : false,
          paradero: {
            id: rp.paradero.id,
            codigo: rp.paradero.codigo,
            nombre: rp.paradero.nombre,
            latitud: rp.paradero.latitud,
            longitud: rp.paradero.longitud,
          },
        })),
      },
    };
  }

  async findAll() {
    const boletos = await this.boletoRepository.find({
      where: {
        activo: true,
      },
      relations: {
        ciudadano: true,
        programacion: {
          ruta: true,
          bus: true,
        },
        metodoPagoCiudadano: {
          metodoPago: true,
        },
        paraderoAbordaje: true,
        paraderoDescenso: true,
      },
      order: {
        fechaHoraAbordaje: 'DESC',
      },
    });

    return {
      message: 'Listado de boletos obtenido correctamente.',
      total: boletos.length,
      data: boletos.map((boleto) => this.formatearBoleto(boleto)),
    };
  }

  async findOne(id: number) {
    const boleto = await this.boletoRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        ciudadano: true,
        programacion: {
          ruta: true,
          bus: true,
        },
        metodoPagoCiudadano: {
          metodoPago: true,
        },
        paraderoAbordaje: true,
        paraderoDescenso: true,
      },
    });

    if (!boleto) {
      throw new NotFoundException(`No existe un boleto activo con id ${id}.`);
    }

    return {
      message: 'Boleto encontrado correctamente.',
      data: this.formatearBoleto(boleto),
    };
  }

  private async identificarProgramacionActivaDelBus(
    programacionRepo: Repository<Programacion>,
    busId: number,
    ahora: Date,
  ): Promise<Programacion> {
    const programacion = await programacionRepo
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
      .andWhere('bus.id = :busId', { busId })
      .andWhere(
        'DATE_SUB(programacion.fecha_hora_salida, INTERVAL programacion.margen_tolerancia_minutos MINUTE) <= :ahora',
        { ahora },
      )
      .andWhere(
        'DATE_ADD(programacion.fecha_hora_salida, INTERVAL (ruta.tiempo_estimado_total_minutos + programacion.margen_tolerancia_minutos) MINUTE) >= :ahora',
        { ahora },
      )
      .getOne();

    if (!programacion) {
      throw new BadRequestException(
        'No existe una programación activa para este bus en la fecha/hora actual.',
      );
    }

    return programacion;
  }

  private async validarParaderoPerteneceARuta(
    rutaParaderoRepo: Repository<RutaParadero>,
    rutaId: number,
    paraderoId: number,
  ): Promise<void> {
    const rutaParadero = await rutaParaderoRepo.findOne({
      where: {
        ruta: {
          id: rutaId,
        },
        paradero: {
          id: paraderoId,
        },
      },
      relations: {
        ruta: true,
        paradero: true,
      },
    });

    if (!rutaParadero) {
      throw new BadRequestException(
        'El paradero de abordaje no pertenece a la ruta de la programación activa.',
      );
    }
  }

  private async validarCiudadanoSinBoletoActivo(
    boletoRepo: Repository<Boleto>,
    ciudadanoId: number,
  ): Promise<void> {
    const boletoActivo = await boletoRepo.findOne({
      where: {
        ciudadano: {
          id: ciudadanoId,
        },
        estado: EstadoBoleto.ACTIVO,
        activo: true,
      },
      relations: {
        ciudadano: true,
      },
    });

    if (boletoActivo) {
      throw new BadRequestException(
        'El ciudadano ya tiene un boleto activo. Debe finalizar el viaje actual antes de abordar nuevamente.',
      );
    }
  }

  private async generarCodigoBoletoUnico(
    boletoRepo: Repository<Boleto> = this.boletoRepository,
  ): Promise<string> {
    let codigo = '';
    let existe: Boleto | null = null;

    do {
      const numeroAleatorio = Math.floor(100000000 + Math.random() * 900000000);
      codigo = `BOL-${numeroAleatorio}`;

      existe = await boletoRepo.findOne({
        where: { codigo },
      });
    } while (existe);

    return codigo;
  }

  private formatearBoleto(boleto: Boleto) {
    return {
      id: boleto.id,
      codigo: boleto.codigo,
      estado: boleto.estado,
      tarifaAplicada: boleto.tarifaAplicada,
      saldoPosteriorAbordaje: boleto.saldoPosteriorAbordaje,
      fechaHoraAbordaje: boleto.fechaHoraAbordaje,
      fechaHoraDescenso: boleto.fechaHoraDescenso,
      activo: boleto.activo,
      ciudadano: boleto.ciudadano
        ? {
            id: boleto.ciudadano.id,
          }
        : null,
      programacion: boleto.programacion
        ? {
            id: boleto.programacion.id,
            codigo: boleto.programacion.codigo,
            fechaHoraSalida: boleto.programacion.fechaHoraSalida,
            ruta: boleto.programacion.ruta
              ? {
                  id: boleto.programacion.ruta.id,
                  codigo: boleto.programacion.ruta.codigo,
                  nombre: boleto.programacion.ruta.nombre,
                  tarifa: boleto.programacion.ruta.tarifa,
                }
              : null,
            bus: boleto.programacion.bus
              ? {
                  id: boleto.programacion.bus.id,
                  codigo: boleto.programacion.bus.codigo,
                  placa: boleto.programacion.bus.placa,
                }
              : null,
          }
        : null,
      metodoPago: boleto.metodoPagoCiudadano
        ? {
            id: boleto.metodoPagoCiudadano.id,
            codigo: boleto.metodoPagoCiudadano.codigo,
            tipo: boleto.metodoPagoCiudadano.metodoPago?.tipo,
          }
        : null,
      paraderoAbordaje: boleto.paraderoAbordaje
        ? {
            id: boleto.paraderoAbordaje.id,
            codigo: boleto.paraderoAbordaje.codigo,
            nombre: boleto.paraderoAbordaje.nombre,
          }
        : null,
      paraderoDescenso: boleto.paraderoDescenso
        ? {
            id: boleto.paraderoDescenso.id,
            codigo: boleto.paraderoDescenso.codigo,
            nombre: boleto.paraderoDescenso.nombre,
          }
        : null,
    };
  }
}