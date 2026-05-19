import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bus } from 'src/buses/entities/bus.entity';
import { Ciudadano } from 'src/ciudadanos/entities/ciudadano.entity';
import { MetodoPagoCiudadano } from 'src/metodos-pago/entities/metodo-pago-ciudadano.entity';
import { Paradero } from 'src/paraderos/entities/paradero.entity';
import { Programacion } from 'src/programaciones/entities/programacione.entity';
// import { RutaParadero } from 'src/rutas/entities/ruta-paradero.entity';
import { BoletosController } from './boletos.controller';
import { BoletosService } from './boletos.service';
import { Boleto } from './entities/boleto.entity';
import { RutaParadero } from 'src/paraderos/entities/ruta-paradero.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Boleto,
      Ciudadano,
      Bus,
      Programacion,
      MetodoPagoCiudadano,
      Paradero,
      RutaParadero,
    ]),
  ],
  controllers: [BoletosController],
  providers: [BoletosService],
  exports: [TypeOrmModule, BoletosService],
})
export class BoletosModule {}