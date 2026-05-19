import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Ruta } from './entities/ruta.entity';
import { Paradero } from '../paraderos/entities/paradero.entity';
import { RutaParadero } from '../paraderos/entities/ruta-paradero.entity';

import { RutasController } from './rutas.controller';
import { RutasService } from './rutas.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Ruta,
      RutaParadero,
      Paradero,
    ]),
  ],
  controllers: [RutasController],
  providers: [RutasService],
  exports: [TypeOrmModule, RutasService],
})
export class RutasModule {}