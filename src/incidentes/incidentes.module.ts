import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { MulterModule } from '@nestjs/platform-express';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bus } from 'src/buses/entities/bus.entity';
import { Turno } from 'src/turnos/entities/turno.entity';
import { Incidente } from './entities/incidente.entity';
import { IncidentesController } from './incidentes.controller';
import { IncidentesService } from './incidentes.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Incidente, Turno, Bus]),
    MulterModule.register({ dest: './uploads/incidentes' }),
    HttpModule,
  ],
  controllers: [IncidentesController],
  providers: [IncidentesService],
})
export class IncidentesModule {}
