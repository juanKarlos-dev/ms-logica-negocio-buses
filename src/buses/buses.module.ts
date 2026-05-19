import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Empresa } from 'src/empresas/entities/empresa.entity';
import { BusesController } from './buses.controller';
import { BusesService } from './buses.service';
import { Bus } from './entities/bus.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Bus, Empresa])],
  controllers: [BusesController],
  providers: [BusesService],
  exports: [TypeOrmModule, BusesService],
})
export class BusesModule {}