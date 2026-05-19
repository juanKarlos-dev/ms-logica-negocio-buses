import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ciudadano } from 'src/ciudadanos/entities/ciudadano.entity';
import { MetodoPagoCiudadano } from './entities/metodo-pago-ciudadano.entity';
import { MetodoPago } from './entities/metodos-pago.entity';
import { MetodosPagoController } from './metodos-pago.controller';
import { MetodosPagoService } from './metodos-pago.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([MetodoPago, MetodoPagoCiudadano, Ciudadano]),
  ],
  controllers: [MetodosPagoController],
  providers: [MetodosPagoService],
  exports: [TypeOrmModule, MetodosPagoService],
})
export class MetodosPagoModule {}