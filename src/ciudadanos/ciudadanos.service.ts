import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { CreateCiudadanoDto } from './dto/create-ciudadano.dto';
import { UpdateCiudadanoDto } from './dto/update-ciudadano.dto';
import { Ciudadano } from './entities/ciudadano.entity';

@Injectable()
export class CiudadanosService {
  constructor(
    @InjectRepository(Ciudadano)
    private readonly ciudadanoRepository: Repository<Ciudadano>,
  ) {}

  async create(createCiudadanoDto: CreateCiudadanoDto): Promise<Ciudadano> {
    // Si el email ya existe, actualiza ese ciudadano en lugar de crear uno nuevo
    const existePorEmail = await this.ciudadanoRepository.findOne({
      where: { email: createCiudadanoDto.email },
    });

    if (existePorEmail) {
      Object.assign(existePorEmail, createCiudadanoDto);
      return await this.ciudadanoRepository.save(existePorEmail);
    }

    // Email nuevo: si el securityUserId ya está vinculado a otro ciudadano
    // (ej. re-registro tras eliminar cuenta en ms-seguridad), reasigna ese registro
    // para evitar violación de constraint UNIQUE en la DB
    const existePorSecurityUserId = await this.ciudadanoRepository.findOne({
      where: { securityUserId: createCiudadanoDto.securityUserId },
    });

    if (existePorSecurityUserId) {
      Object.assign(existePorSecurityUserId, createCiudadanoDto);
      return await this.ciudadanoRepository.save(existePorSecurityUserId);
    }

    const ciudadano = this.ciudadanoRepository.create(createCiudadanoDto);
    return await this.ciudadanoRepository.save(ciudadano);
  }

  async findAll(): Promise<Ciudadano[]> {
    return await this.ciudadanoRepository.find({
      where: { activo: true },
      order: {
        id: 'DESC',
      },
    });
  }

  async findOne(id: number): Promise<Ciudadano> {
    const ciudadano = await this.ciudadanoRepository.findOne({
      where: { id },
    });

    if (!ciudadano) {
      throw new NotFoundException(`Ciudadano #${id} no encontrado`);
    }

    return ciudadano;
  }

  async findBySecurityUserId(securityUserId: string): Promise<Ciudadano> {
    const ciudadano = await this.ciudadanoRepository.findOne({
      where: { securityUserId },
    });

    if (!ciudadano) {
      throw new NotFoundException(
        `No existe ciudadano asociado al usuario de seguridad ${securityUserId}`,
      );
    }

    return ciudadano;
  }

  async update(
    id: number,
    updateCiudadanoDto: UpdateCiudadanoDto,
  ): Promise<Ciudadano> {
    const ciudadano = await this.findOne(id);

    if (updateCiudadanoDto.email) {
      const emailEnUso = await this.ciudadanoRepository.findOne({
        where: {
          email: updateCiudadanoDto.email,
          id: Not(id),
        },
      });

      if (emailEnUso) {
        throw new ConflictException('Ya existe otro ciudadano con este email');
      }
    }

    if (updateCiudadanoDto.securityUserId) {
      const securityUserIdEnUso = await this.ciudadanoRepository.findOne({
        where: {
          securityUserId: updateCiudadanoDto.securityUserId,
          id: Not(id),
        },
      });

      if (securityUserIdEnUso) {
        throw new ConflictException(
          'Ya existe otro ciudadano asociado a este usuario de seguridad',
        );
      }
    }

    const { direccion, ...datosCiudadano } = updateCiudadanoDto;

    Object.assign(ciudadano, datosCiudadano);

    if (direccion) {
      if (ciudadano.direccion) {
        Object.assign(ciudadano.direccion, direccion);
      } else {
        ciudadano.direccion = direccion as any;
      }
    }

    return await this.ciudadanoRepository.save(ciudadano);
  }

  async remove(id: number): Promise<{ message: string }> {
    const ciudadano = await this.findOne(id);

    ciudadano.activo = false;

    await this.ciudadanoRepository.save(ciudadano);

    return {
      message: `Ciudadano #${id} desactivado correctamente`,
    };
  }
}