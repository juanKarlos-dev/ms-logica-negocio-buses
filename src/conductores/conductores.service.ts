import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Empresa } from 'src/empresas/entities/empresa.entity';

import { DataSource, Repository } from 'typeorm';
import { Conductor } from './entities/conductore.entity';
import { CreateConductorDto } from './dto/create-conductore.dto';
import { UpdateConductorDto } from './dto/update-conductore.dto';
import { Persona } from 'src/personas/entities/persona.entity';


@Injectable()
export class ConductoresService {
  constructor(
    @InjectRepository(Conductor)
    private readonly conductorRepository: Repository<Conductor>,

    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,

    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,

    private readonly dataSource: DataSource,
  ) {}

  async create(
    empresaIdHeader: string | undefined,
    createConductorDto: CreateConductorDto,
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

    await this.validarPersonaUnica(createConductorDto);
    await this.validarLicenciaUnica(createConductorDto.numeroLicencia);
    this.validarLicenciaVigente(createConductorDto.fechaVencimientoLicencia);

    return this.dataSource.transaction(async (manager) => {
      const personaRepo = manager.getRepository(Persona);
      const conductorRepo = manager.getRepository(Conductor);

      const persona = personaRepo.create({
        securityUserId: createConductorDto.securityUserId ?? null,
        nombres: createConductorDto.nombres,
        apellidos: createConductorDto.apellidos,
        tipoDocumento: createConductorDto.tipoDocumento,
        numeroDocumento: createConductorDto.numeroDocumento,
        email: createConductorDto.email,
        telefono: createConductorDto.telefono ?? null,
        fechaNacimiento: createConductorDto.fechaNacimiento ?? null,
        activo: true,
      });

      const personaGuardada = await personaRepo.save(persona);

      const codigo = await this.generarCodigoUnico(conductorRepo);

      const conductor = conductorRepo.create({
        codigo,
        numeroLicencia: createConductorDto.numeroLicencia,
        fechaVencimientoLicencia:
          createConductorDto.fechaVencimientoLicencia,
        activo: true,
        persona: personaGuardada,
        empresa,
      });

      const conductorGuardado = await conductorRepo.save(conductor);

      return {
        message: 'Conductor registrado correctamente.',
        data: this.formatearConductor(conductorGuardado),
      };
    });
  }

  async findAll(empresaIdHeader?: string) {
    const query = this.conductorRepository
      .createQueryBuilder('conductor')
      .leftJoinAndSelect('conductor.persona', 'persona')
      .leftJoinAndSelect('conductor.empresa', 'empresa')
      .where('conductor.activo = :activo', { activo: true })
      .orderBy('persona.apellidos', 'ASC')
      .addOrderBy('persona.nombres', 'ASC');

    if (empresaIdHeader) {
      const empresaId = this.obtenerEmpresaIdDesdeHeader(empresaIdHeader);
      query.andWhere('empresa.id = :empresaId', { empresaId });
    }

    const conductores = await query.getMany();

    return {
      message: 'Listado de conductores obtenido correctamente.',
      total: conductores.length,
      data: conductores.map((conductor) =>
        this.formatearConductor(conductor),
      ),
    };
  }

  async findOne(id: number) {
    const conductor = await this.conductorRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        persona: true,
        empresa: true,
      },
    });

    if (!conductor) {
      throw new NotFoundException(
        `No existe un conductor activo con id ${id}.`,
      );
    }

    return {
      message: 'Conductor encontrado correctamente.',
      data: this.formatearConductor(conductor),
    };
  }

  async update(id: number, updateConductorDto: UpdateConductorDto) {
    const conductor = await this.conductorRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        persona: true,
        empresa: true,
      },
    });

    if (!conductor) {
      throw new NotFoundException(
        `No existe un conductor activo con id ${id}.`,
      );
    }

    if (
      updateConductorDto.numeroLicencia !== undefined &&
      updateConductorDto.numeroLicencia !== conductor.numeroLicencia
    ) {
      await this.validarLicenciaUnica(updateConductorDto.numeroLicencia, id);
    }

    const fechaVencimientoFinal =
      updateConductorDto.fechaVencimientoLicencia ??
      conductor.fechaVencimientoLicencia;

    this.validarLicenciaVigente(fechaVencimientoFinal);

    if (
      updateConductorDto.numeroDocumento !== undefined &&
      updateConductorDto.numeroDocumento !== conductor.persona.numeroDocumento
    ) {
      await this.validarNumeroDocumentoUnico(
        updateConductorDto.numeroDocumento,
        conductor.persona.id,
      );
    }

    if (
      updateConductorDto.email !== undefined &&
      updateConductorDto.email !== conductor.persona.email
    ) {
      await this.validarEmailUnico(
        updateConductorDto.email,
        conductor.persona.id,
      );
    }

    if (
      updateConductorDto.securityUserId !== undefined &&
      updateConductorDto.securityUserId !== conductor.persona.securityUserId
    ) {
      await this.validarSecurityUserIdUnico(
        updateConductorDto.securityUserId,
        conductor.persona.id,
      );
    }

    Object.assign(conductor.persona, {
      securityUserId:
        updateConductorDto.securityUserId ?? conductor.persona.securityUserId,
      nombres: updateConductorDto.nombres ?? conductor.persona.nombres,
      apellidos: updateConductorDto.apellidos ?? conductor.persona.apellidos,
      tipoDocumento:
        updateConductorDto.tipoDocumento ?? conductor.persona.tipoDocumento,
      numeroDocumento:
        updateConductorDto.numeroDocumento ??
        conductor.persona.numeroDocumento,
      email: updateConductorDto.email ?? conductor.persona.email,
      telefono: updateConductorDto.telefono ?? conductor.persona.telefono,
      fechaNacimiento:
        updateConductorDto.fechaNacimiento ??
        conductor.persona.fechaNacimiento,
    });

    Object.assign(conductor, {
      numeroLicencia:
        updateConductorDto.numeroLicencia ?? conductor.numeroLicencia,
      fechaVencimientoLicencia: fechaVencimientoFinal,
    });

    const conductorActualizado =
      await this.conductorRepository.save(conductor);

    return {
      message: 'Conductor actualizado correctamente.',
      data: this.formatearConductor(conductorActualizado),
    };
  }

  async remove(id: number) {
    const conductor = await this.conductorRepository.findOne({
      where: {
        id,
        activo: true,
      },
      relations: {
        persona: true,
      },
    });

    if (!conductor) {
      throw new NotFoundException(
        `No existe un conductor activo con id ${id}.`,
      );
    }

    conductor.activo = false;
    conductor.persona.activo = false;

    await this.conductorRepository.save(conductor);

    return {
      message: 'Conductor eliminado correctamente.',
      data: {
        id: conductor.id,
        codigo: conductor.codigo,
        activo: conductor.activo,
        personaActiva: conductor.persona.activo,
      },
    };
  }

  private obtenerEmpresaIdDesdeHeader(empresaIdHeader?: string): number {
    if (!empresaIdHeader) {
      throw new BadRequestException(
        'El header x-empresa-id es obligatorio para asociar el conductor a la empresa autenticada.',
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

  private async validarPersonaUnica(
    createConductorDto: CreateConductorDto,
  ): Promise<void> {
    await this.validarNumeroDocumentoUnico(
      createConductorDto.numeroDocumento,
    );
    await this.validarEmailUnico(createConductorDto.email);

    if (createConductorDto.securityUserId) {
      await this.validarSecurityUserIdUnico(
        createConductorDto.securityUserId,
      );
    }
  }

  private async validarNumeroDocumentoUnico(
    numeroDocumento: string,
    personaIdActual?: number,
  ): Promise<void> {
    const query = this.personaRepository
      .createQueryBuilder('persona')
      .where('persona.numeroDocumento = :numeroDocumento', {
        numeroDocumento,
      })
      .andWhere('persona.activo = :activo', { activo: true });

    if (personaIdActual) {
      query.andWhere('persona.id != :personaIdActual', { personaIdActual });
    }

    const persona = await query.getOne();

    if (persona) {
      throw new BadRequestException(
        'Ya existe una persona activa con ese número de documento.',
      );
    }
  }

  private async validarEmailUnico(
    email: string,
    personaIdActual?: number,
  ): Promise<void> {
    const query = this.personaRepository
      .createQueryBuilder('persona')
      .where('persona.email = :email', { email })
      .andWhere('persona.activo = :activo', { activo: true });

    if (personaIdActual) {
      query.andWhere('persona.id != :personaIdActual', { personaIdActual });
    }

    const persona = await query.getOne();

    if (persona) {
      throw new BadRequestException(
        'Ya existe una persona activa con ese email.',
      );
    }
  }

  private async validarSecurityUserIdUnico(
    securityUserId: string,
    personaIdActual?: number,
  ): Promise<void> {
    const query = this.personaRepository
      .createQueryBuilder('persona')
      .where('persona.securityUserId = :securityUserId', { securityUserId })
      .andWhere('persona.activo = :activo', { activo: true });

    if (personaIdActual) {
      query.andWhere('persona.id != :personaIdActual', { personaIdActual });
    }

    const persona = await query.getOne();

    if (persona) {
      throw new BadRequestException(
        'Ya existe una persona activa asociada a ese securityUserId.',
      );
    }
  }

  private async validarLicenciaUnica(
    numeroLicencia: string,
    conductorIdActual?: number,
  ): Promise<void> {
    const query = this.conductorRepository
      .createQueryBuilder('conductor')
      .where('conductor.numeroLicencia = :numeroLicencia', {
        numeroLicencia,
      })
      .andWhere('conductor.activo = :activo', { activo: true });

    if (conductorIdActual) {
      query.andWhere('conductor.id != :conductorIdActual', {
        conductorIdActual,
      });
    }

    const conductor = await query.getOne();

    if (conductor) {
      throw new BadRequestException(
        'Ya existe un conductor activo con ese número de licencia.',
      );
    }
  }

  private validarLicenciaVigente(fechaVencimientoLicencia: string): void {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const fechaVencimiento = new Date(fechaVencimientoLicencia);
    fechaVencimiento.setHours(0, 0, 0, 0);

    if (fechaVencimiento <= hoy) {
      throw new BadRequestException(
        'La licencia del conductor debe estar vigente.',
      );
    }
  }

  private async generarCodigoUnico(
    repository: Repository<Conductor> = this.conductorRepository,
  ): Promise<string> {
    let codigo = '';
    let existeConductor: Conductor | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `CON-${numeroAleatorio}`;

      existeConductor = await repository.findOne({
        where: { codigo },
      });
    } while (existeConductor);

    return codigo;
  }

  private formatearConductor(conductor: Conductor) {
    return {
      id: conductor.id,
      codigo: conductor.codigo,
      numeroLicencia: conductor.numeroLicencia,
      fechaVencimientoLicencia: conductor.fechaVencimientoLicencia,
      activo: conductor.activo,
      persona: {
        id: conductor.persona.id,
        securityUserId: conductor.persona.securityUserId,
        nombres: conductor.persona.nombres,
        apellidos: conductor.persona.apellidos,
        tipoDocumento: conductor.persona.tipoDocumento,
        numeroDocumento: conductor.persona.numeroDocumento,
        email: conductor.persona.email,
        telefono: conductor.persona.telefono,
        fechaNacimiento: conductor.persona.fechaNacimiento,
      },
      empresa: conductor.empresa
        ? {
            id: conductor.empresa.id,
            codigo: conductor.empresa.codigo,
            nombre: conductor.empresa.nombre,
            nit: conductor.empresa.nit,
          }
        : null,
    };
  }
}