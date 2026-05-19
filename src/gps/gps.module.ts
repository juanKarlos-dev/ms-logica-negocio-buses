import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Gps } from './entities/gps.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Gps])],
  exports: [TypeOrmModule],
})
export class GpsModule {}