import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bus } from 'src/buses/entities/bus.entity';
import { Empresa } from 'src/empresas/entities/empresa.entity';
import { Ruta } from 'src/rutas/entities/ruta.entity';
import { Turno } from 'src/turnos/entities/turno.entity';
import { Programacion } from './entities/programacione.entity';
import { ProgramacionesController } from './programaciones.controller';
import { ProgramacionesService } from './programaciones.service';

@Module({
  imports: [TypeOrmModule.forFeature([Programacion, Ruta, Bus, Turno, Empresa])],
  controllers: [ProgramacionesController],
  providers: [ProgramacionesService],
  exports: [TypeOrmModule, ProgramacionesService],
})
export class ProgramacionesModule {}