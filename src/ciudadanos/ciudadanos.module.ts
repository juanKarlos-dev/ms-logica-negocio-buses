import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CiudadanosService } from './ciudadanos.service';
import { CiudadanosController } from './ciudadanos.controller';
import { Ciudadano } from './entities/ciudadano.entity';
import { Direccion } from 'src/direcciones/entities/direccione.entity';


@Module({
  imports: [TypeOrmModule.forFeature([Ciudadano, Direccion])],
  controllers: [CiudadanosController],
  providers: [CiudadanosService],
  exports: [CiudadanosService],
})
export class CiudadanosModule {}