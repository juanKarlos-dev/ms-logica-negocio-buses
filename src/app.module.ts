import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CiudadanosModule } from "./ciudadanos/ciudadanos.module";
import { DireccionesModule } from "./direcciones/direcciones.module";
import { ReportesModule } from "./reportes/reportes.module";
import { ParaderosModule } from './paraderos/paraderos.module';
import { RutasModule } from './rutas/rutas.module';
import { EmpresasModule } from './empresas/empresas.module';
import { BusesModule } from './buses/buses.module';
import { ConductoresModule } from './conductores/conductores.module';
import { TurnosModule } from './turnos/turnos.module';
import { PersonasModule } from './personas/personas.module';
import { ProgramacionesModule } from './programaciones/programaciones.module';
import { GpsModule } from './gps/gps.module';
import { MetodosPagoModule } from './metodos-pago/metodos-pago.module';
import { BoletosModule } from './boletos/boletos.module';
import { IncidentesModule } from './incidentes/incidentes.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST'),
        port: Number(config.get<string>('DB_PORT')),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASS'),
        database: config.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: config.get<string>('DB_SYNC') === 'true',
        logging: config.get<string>('DB_LOGGING') === 'true',
        retryAttempts: config.get<string>('NODE_ENV') === 'test' ? 0 : 10,
      }),
    }),

    CiudadanosModule,
    DireccionesModule,
    ReportesModule,
    ParaderosModule,
    RutasModule,
    EmpresasModule,
    BusesModule,
    PersonasModule,
    ConductoresModule,
    TurnosModule,
    ProgramacionesModule,
    GpsModule,
    MetodosPagoModule,
    BoletosModule,
    IncidentesModule,
  ],
})
export class AppModule {}
