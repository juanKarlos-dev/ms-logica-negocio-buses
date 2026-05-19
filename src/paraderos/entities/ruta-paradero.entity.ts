import { decimalTransformer } from 'src/common/transformers/decimal.transformer';
import { Paradero } from 'src/paraderos/entities/paradero.entity';
import { Ruta } from 'src/rutas/entities/ruta.entity';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('rutas_paraderos')
@Index('UQ_ruta_paradero_orden', ['ruta', 'orden'], { unique: true })
@Index('UQ_ruta_paradero_paradero', ['ruta', 'paradero'], { unique: true })
export class RutaParadero {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Ruta, (ruta) => ruta.paraderos, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ruta_id' })
  ruta!: Ruta;

  @ManyToOne(() => Paradero, (paradero) => paradero.rutasParadero, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'paradero_id' })
  paradero!: Paradero;

  @Column({
    name: 'orden',
    type: 'int',
    nullable: false,
  })
  orden!: number;

  @Column({
    name: 'distancia_desde_anterior_metros',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
    transformer: decimalTransformer,
  })
  distanciaDesdeAnteriorMetros!: number;

  @Column({
    name: 'tiempo_estimado_desde_anterior_minutos',
    type: 'int',
    nullable: false,
  })
  tiempoEstimadoDesdeAnteriorMinutos!: number;
}