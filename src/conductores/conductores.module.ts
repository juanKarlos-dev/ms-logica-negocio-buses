import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Empresa } from 'src/empresas/entities/empresa.entity';

import { ConductoresController } from './conductores.controller';
import { ConductoresService } from './conductores.service';
import { Conductor } from './entities/conductore.entity';
import { Persona } from 'src/personas/entities/persona.entity';


@Module({
  imports: [TypeOrmModule.forFeature([Conductor, Persona, Empresa])],
  controllers: [ConductoresController],
  providers: [ConductoresService],
  exports: [TypeOrmModule, ConductoresService],
})
export class ConductoresModule {}