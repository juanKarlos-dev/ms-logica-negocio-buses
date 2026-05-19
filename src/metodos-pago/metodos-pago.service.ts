import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'crypto';
import { Ciudadano } from 'src/ciudadanos/entities/ciudadano.entity';
import { TipoMetodoPago } from 'src/common/enums/tipo-metodo-pago.enum';
import { DataSource, Repository } from 'typeorm';
import { CreateMetodoPagoCiudadanoDto } from './dto/create-metodo-pago-ciudadano.dto';
import { CreateMetodoPagoDto } from './dto/create-metodos-pago.dto';
import { IniciarRecargaDto } from './dto/iniciar-recarga.dto';
import { WebhookEpaycoDto } from './dto/webhook-epayco.dto';
import { MetodoPagoCiudadano } from './entities/metodo-pago-ciudadano.entity';
import { MetodoPago } from './entities/metodos-pago.entity';

@Injectable()
export class MetodosPagoService {
  constructor(
    @InjectRepository(MetodoPago)
    private readonly metodoPagoRepository: Repository<MetodoPago>,

    @InjectRepository(MetodoPagoCiudadano)
    private readonly metodoPagoCiudadanoRepository: Repository<MetodoPagoCiudadano>,

    @InjectRepository(Ciudadano)
    private readonly ciudadanoRepository: Repository<Ciudadano>,

    private readonly dataSource: DataSource,
  ) {}

  async createMetodoPago(createMetodoPagoDto: CreateMetodoPagoDto) {
    const nombreNormalizado = createMetodoPagoDto.nombre
      .trim()
      .replace(/\s+/g, ' ');

    const metodoPagoExistente = await this.metodoPagoRepository
      .createQueryBuilder('metodoPago')
      .where('LOWER(metodoPago.nombre) = LOWER(:nombre)', {
        nombre: nombreNormalizado,
      })
      .andWhere('metodoPago.activo = :activo', { activo: true })
      .getOne();

    if (metodoPagoExistente) {
      throw new BadRequestException(
        'Ya existe un método de pago activo con ese nombre.',
      );
    }

    const codigo = await this.generarCodigoMetodoPagoUnico();

    const metodoPago = this.metodoPagoRepository.create({
      codigo,
      nombre: nombreNormalizado,
      tipo: createMetodoPagoDto.tipo,
      activo: true,
    });

    const metodoPagoGuardado =
      await this.metodoPagoRepository.save(metodoPago);

    return {
      message: 'Método de pago registrado correctamente.',
      data: metodoPagoGuardado,
    };
  }

  async findAllMetodosPago() {
    const metodosPago = await this.metodoPagoRepository.find({
      where: { activo: true },
      order: { nombre: 'ASC' },
    });

    return {
      message: 'Listado de métodos de pago obtenido correctamente.',
      total: metodosPago.length,
      data: metodosPago,
    };
  }

  async asignarMetodoPagoCiudadano(
    createMetodoPagoCiudadanoDto: CreateMetodoPagoCiudadanoDto,
  ) {
    const ciudadano = await this.ciudadanoRepository.findOne({
      where: {
        id: createMetodoPagoCiudadanoDto.ciudadanoId,
        activo: true,
      },
    });

    if (!ciudadano) {
      throw new BadRequestException(
        `No existe un ciudadano activo con id ${createMetodoPagoCiudadanoDto.ciudadanoId}.`,
      );
    }

    const metodoPago = await this.metodoPagoRepository.findOne({
      where: {
        id: createMetodoPagoCiudadanoDto.metodoPagoId,
        activo: true,
      },
    });

    if (!metodoPago) {
      throw new BadRequestException(
        `No existe un método de pago activo con id ${createMetodoPagoCiudadanoDto.metodoPagoId}.`,
      );
    }

    const yaExiste = await this.metodoPagoCiudadanoRepository.findOne({
      where: {
        ciudadano: {
          id: ciudadano.id,
        },
        metodoPago: {
          id: metodoPago.id,
        },
        activo: true,
      },
      relations: {
        ciudadano: true,
        metodoPago: true,
      },
    });

    if (yaExiste) {
      throw new BadRequestException(
        'El ciudadano ya tiene asignado ese método de pago.',
      );
    }

    const codigo = await this.generarCodigoMetodoPagoCiudadanoUnico();

    const metodoPagoCiudadano =
      this.metodoPagoCiudadanoRepository.create({
        codigo,
        ciudadano,
        metodoPago,
        saldo: createMetodoPagoCiudadanoDto.saldoInicial,
        activo: true,
      });

    const metodoPagoCiudadanoGuardado =
      await this.metodoPagoCiudadanoRepository.save(metodoPagoCiudadano);

    return {
      message: 'Método de pago asignado al ciudadano correctamente.',
      data: this.formatearMetodoPagoCiudadano(metodoPagoCiudadanoGuardado),
    };
  }

  async findMetodosPagoCiudadano(ciudadanoId: number) {
    const metodos = await this.metodoPagoCiudadanoRepository.find({
      where: {
        ciudadano: {
          id: ciudadanoId,
        },
        activo: true,
      },
      relations: {
        ciudadano: true,
        metodoPago: true,
      },
      order: {
        id: 'ASC',
      },
    });

    return {
      message: 'Métodos de pago del ciudadano obtenidos correctamente.',
      total: metodos.length,
      data: metodos.map((metodo) =>
        this.formatearMetodoPagoCiudadano(metodo),
      ),
    };
  }

  async iniciarRecargaEpayco(dto: IniciarRecargaDto) {
    const ciudadano = await this.ciudadanoRepository.findOne({
      where: { id: dto.ciudadanoId, activo: true },
    });

    if (!ciudadano) {
      throw new BadRequestException(
        `No existe un ciudadano activo con id ${dto.ciudadanoId}.`,
      );
    }

    const metodoPagoCiudadano =
      await this.metodoPagoCiudadanoRepository.findOne({
        where: {
          id: dto.metodoPagoCiudadanoId,
          ciudadano: { id: ciudadano.id },
          activo: true,
        },
        relations: { ciudadano: true, metodoPago: true },
      });

    if (!metodoPagoCiudadano) {
      throw new BadRequestException(
        'El método de pago no existe, está inactivo o no pertenece al ciudadano.',
      );
    }

    if (
      metodoPagoCiudadano.metodoPago.tipo !== TipoMetodoPago.TARJETA_PREPAGADA
    ) {
      throw new BadRequestException(
        'Solo se pueden recargar métodos de pago de tipo tarjeta prepagada.',
      );
    }

    const timestamp = Date.now();
    const random6 = Math.floor(100000 + Math.random() * 900000);
    const referencia = `RECARGA-${metodoPagoCiudadano.id}-${timestamp}-${random6}`;

    const saldoActual = Number(metodoPagoCiudadano.saldo);

    return {
      message: 'Recarga iniciada correctamente.',
      data: {
        referencia,
        monto: dto.monto,
        descripcion: `Recarga tarjeta transporte #${metodoPagoCiudadano.codigo}`,
        publicKey: process.env.EPAYCO_PUBLIC_KEY,
        test: process.env.EPAYCO_TEST,
        saldoActual,
        saldoDespuesDeRecarga: saldoActual + dto.monto,
        email: metodoPagoCiudadano.ciudadano.email,
        comisionEpayco: '2.99% + $900 por transacción',
      },
    };
  }

  async procesarWebhookEpayco(body: any) {
    console.log('WEBHOOK RECIBIDO:', JSON.stringify(body));

    if (Number(body.x_cod_response) !== 1) {
      return { ok: false };
    }

    const descripcion: string = body.x_description ?? '';
    const codigoMPC = descripcion.split('#')[1]?.trim();
    console.log('CODIGO MPC EXTRAIDO:', codigoMPC);

    if (!codigoMPC) {
      throw new BadRequestException('No se pudo extraer el código MPC de x_description.');
    }

    const montoRecarga = parseFloat(body.x_amount);

    const nuevoSaldo = await this.dataSource.transaction(async (manager) => {
      const metodoPagoCiudadanoRepo =
        manager.getRepository(MetodoPagoCiudadano);

      const metodoPagoCiudadano = await metodoPagoCiudadanoRepo.findOne({
        where: { codigo: codigoMPC, activo: true },
        lock: { mode: 'pessimistic_write' },
      });
      console.log('METODO ENCONTRADO:', metodoPagoCiudadano?.id, metodoPagoCiudadano?.saldo);

      if (!metodoPagoCiudadano) {
        throw new BadRequestException(
          `No existe un método de pago activo con código ${codigoMPC}.`,
        );
      }

      metodoPagoCiudadano.saldo =
        Number(metodoPagoCiudadano.saldo) + montoRecarga;
      console.log('NUEVO SALDO A GUARDAR:', metodoPagoCiudadano.saldo);

      const guardado = await metodoPagoCiudadanoRepo.save(metodoPagoCiudadano);
      return guardado.saldo;
    });

    return { ok: true, nuevoSaldo };
  }

  async findMetodoPagoCiudadano(id: number) {
    const metodoPagoCiudadano =
      await this.metodoPagoCiudadanoRepository.findOne({
        where: {
          id,
          activo: true,
        },
        relations: {
          ciudadano: true,
          metodoPago: true,
        },
      });

    if (!metodoPagoCiudadano) {
      throw new NotFoundException(
        `No existe un método de pago ciudadano activo con id ${id}.`,
      );
    }

    return {
      message: 'Método de pago ciudadano encontrado correctamente.',
      data: this.formatearMetodoPagoCiudadano(metodoPagoCiudadano),
    };
  }

  private async generarCodigoMetodoPagoUnico(): Promise<string> {
    let codigo = '';
    let existe: MetodoPago | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `MP-${numeroAleatorio}`;

      existe = await this.metodoPagoRepository.findOne({
        where: { codigo },
      });
    } while (existe);

    return codigo;
  }

  private async generarCodigoMetodoPagoCiudadanoUnico(): Promise<string> {
    let codigo = '';
    let existe: MetodoPagoCiudadano | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `MPC-${numeroAleatorio}`;

      existe = await this.metodoPagoCiudadanoRepository.findOne({
        where: { codigo },
      });
    } while (existe);

    return codigo;
  }

  private formatearMetodoPagoCiudadano(
    metodoPagoCiudadano: MetodoPagoCiudadano,
  ) {
    return {
      id: metodoPagoCiudadano.id,
      codigo: metodoPagoCiudadano.codigo,
      saldo: metodoPagoCiudadano.saldo,
      activo: metodoPagoCiudadano.activo,
      ciudadano: metodoPagoCiudadano.ciudadano
        ? {
            id: metodoPagoCiudadano.ciudadano.id,
          }
        : null,
      metodoPago: metodoPagoCiudadano.metodoPago
        ? {
            id: metodoPagoCiudadano.metodoPago.id,
            codigo: metodoPagoCiudadano.metodoPago.codigo,
            nombre: metodoPagoCiudadano.metodoPago.nombre,
            tipo: metodoPagoCiudadano.metodoPago.tipo,
          }
        : null,
    };
  }
}