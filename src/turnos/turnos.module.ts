import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bus } from 'src/buses/entities/bus.entity';

import { Empresa } from 'src/empresas/entities/empresa.entity';
import { Gps } from 'src/gps/entities/gps.entity';
import { Turno } from './entities/turno.entity';
import { TurnosController } from './turnos.controller';
import { TurnosService } from './turnos.service';
import { Conductor } from 'src/conductores/entities/conductore.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Turno, Conductor, Bus, Empresa, Gps])],
  controllers: [TurnosController],
  providers: [TurnosService],
  exports: [TypeOrmModule, TurnosService],
})
export class TurnosModule {}