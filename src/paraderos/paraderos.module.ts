import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Paradero } from './entities/paradero.entity';
import { ParaderosController } from './paraderos.controller';
import { ParaderosService } from './paraderos.service';

@Module({
  imports: [TypeOrmModule.forFeature([Paradero])],
  controllers: [ParaderosController],
  providers: [ParaderosService],
  exports: [TypeOrmModule, ParaderosService],
})
export class ParaderosModule {}