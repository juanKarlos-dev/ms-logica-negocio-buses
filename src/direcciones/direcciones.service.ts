import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Direccion } from './entities/direccione.entity';
import { CreateDireccionDto } from './dto/create-direccione.dto';
import { UpdateDireccionDto } from './dto/update-direccione.dto';


@Injectable()
export class DireccionesService {
  constructor(
    @InjectRepository(Direccion)
    private readonly direccionRepository: Repository<Direccion>,
  ) {}

  async create(createDireccionDto: CreateDireccionDto): Promise<Direccion> {
    const direccion = this.direccionRepository.create(createDireccionDto);

    return this.direccionRepository.save(direccion);
  }

  async findAll(): Promise<Direccion[]> {
    return this.direccionRepository.find({
      order: {
        id: 'DESC',
      },
    });
  }

  async findOne(id: number): Promise<Direccion> {
    const direccion = await this.direccionRepository.findOne({
      where: { id },
    });

    if (!direccion) {
       throw new NotFoundException(`Dirección #${id} no encontrada`);
    }

    return direccion;
  }

  async update(
    id: number,
    updateDireccionDto: UpdateDireccionDto,
  ): Promise<Direccion> {
    const direccion = await this.findOne(id);

    const updated = Object.assign(direccion, updateDireccionDto);

    return await this.direccionRepository.save(updated);
  }

  async remove(id: number): Promise<{ message: string }> {
    const direccion = await this.findOne(id);

    await this.direccionRepository.remove(direccion);

    return {
      message: `Dirección con id ${id} eliminada correctamente`,
    };
  }
}