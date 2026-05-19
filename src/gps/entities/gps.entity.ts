import { Bus } from 'src/buses/entities/bus.entity';
import { EstadoGps } from 'src/common/enums/estado-gps.enum';
import { decimalTransformer } from 'src/common/transformers/decimal.transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('gps')
export class Gps {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({
    name: 'codigo',
    type: 'varchar',
    length: 20,
    unique: true,
    nullable: false,
  })
  codigo!: string;

  @OneToOne(() => Bus, (bus) => bus.gps, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'bus_id' })
  bus!: Bus;

  @Column({
    name: 'estado',
    type: 'enum',
    enum: EstadoGps,
    default: EstadoGps.INACTIVO,
  })
  estado!: EstadoGps;

  @Column({
    name: 'tracking_activo',
    type: 'boolean',
    default: false,
  })
  trackingActivo!: boolean;

  @Column({
    name: 'latitud_actual',
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: true,
    transformer: decimalTransformer,
  })
  latitudActual?: number | null;

  @Column({
    name: 'longitud_actual',
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: true,
    transformer: decimalTransformer,
  })
  longitudActual?: number | null;

  @Column({
    name: 'fecha_ultima_actualizacion',
    type: 'timestamp',
    nullable: true,
  })
  fechaUltimaActualizacion?: Date | null;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp',
  })
  createdAt!: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamp',
  })
  updatedAt!: Date;
}