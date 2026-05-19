import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateEmpresaDto } from './dto/create-empresa.dto';
import { UpdateEmpresaDto } from './dto/update-empresa.dto';
import { Empresa } from './entities/empresa.entity';

@Injectable()
export class EmpresasService {
  constructor(
    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,
  ) {}

  async create(createEmpresaDto: CreateEmpresaDto) {
    await this.validarNitUnico(createEmpresaDto.nit);

    const codigo = await this.generarCodigoUnico();

    const empresa = this.empresaRepository.create({
      codigo,
      nombre: createEmpresaDto.nombre,
      nit: createEmpresaDto.nit,
      activo: true,
    });

    const empresaGuardada = await this.empresaRepository.save(empresa);

    return {
      message: 'Empresa registrada correctamente.',
      data: empresaGuardada,
    };
  }

  async findAll() {
    const empresas = await this.empresaRepository.find({
      where: { activo: true },
      order: { nombre: 'ASC' },
    });

    return {
      message: 'Listado de empresas obtenido correctamente.',
      total: empresas.length,
      data: empresas,
    };
  }

  async findOne(id: number) {
    const empresa = await this.empresaRepository.findOne({
      where: { id, activo: true },
    });

    if (!empresa) {
      throw new NotFoundException(`No existe una empresa activa con id ${id}.`);
    }

    return {
      message: 'Empresa encontrada correctamente.',
      data: empresa,
    };
  }

  async update(id: number, updateEmpresaDto: UpdateEmpresaDto) {
    const empresa = await this.empresaRepository.findOne({
      where: { id, activo: true },
    });

    if (!empresa) {
      throw new NotFoundException(`No existe una empresa activa con id ${id}.`);
    }

    if (updateEmpresaDto.nit !== undefined && updateEmpresaDto.nit !== empresa.nit) {
      await this.validarNitUnico(updateEmpresaDto.nit, id);
    }

    Object.assign(empresa, updateEmpresaDto);

    const empresaActualizada = await this.empresaRepository.save(empresa);

    return {
      message: 'Empresa actualizada correctamente.',
      data: empresaActualizada,
    };
  }

  async remove(id: number) {
    const empresa = await this.empresaRepository.findOne({
      where: { id, activo: true },
    });

    if (!empresa) {
      throw new NotFoundException(`No existe una empresa activa con id ${id}.`);
    }

    empresa.activo = false;

    await this.empresaRepository.save(empresa);

    return {
      message: 'Empresa eliminada correctamente.',
      data: {
        id: empresa.id,
        codigo: empresa.codigo,
        activo: empresa.activo,
      },
    };
  }

  private async validarNitUnico(nit: string, idActual?: number): Promise<void> {
    const query = this.empresaRepository
      .createQueryBuilder('empresa')
      .where('empresa.nit = :nit', { nit })
      .andWhere('empresa.activo = :activo', { activo: true });

    if (idActual) {
      query.andWhere('empresa.id != :idActual', { idActual });
    }

    const empresaExistente = await query.getOne();

    if (empresaExistente) {
      throw new BadRequestException(
        'Ya existe una empresa activa registrada con ese NIT.',
      );
    }
  }

  private async generarCodigoUnico(): Promise<string> {
    let codigo = '';
    let existeEmpresa: Empresa | null = null;

    do {
      const numeroAleatorio = Math.floor(100000 + Math.random() * 900000);
      codigo = `EMP-${numeroAleatorio}`;

      existeEmpresa = await this.empresaRepository.findOne({
        where: { codigo },
      });
    } while (existeEmpresa);

    return codigo;
  }
}