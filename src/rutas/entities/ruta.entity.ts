import { decimalTransformer } from 'src/common/transformers/decimal.transformer';
import { RutaParadero } from 'src/paraderos/entities/ruta-paradero.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('rutas')
export class Ruta {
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

  @Column({
    name: 'nombre',
    type: 'varchar',
    length: 100,
    nullable: false,
  })
  nombre!: string;

  @Column({
    name: 'descripcion',
    type: 'varchar',
    length: 255,
    nullable: false,
  })
  descripcion!: string;

  @Column({
    name: 'tarifa',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
    transformer: decimalTransformer,
  })
  tarifa!: number;

  @Column({
    name: 'tiempo_estimado_total_minutos',
    type: 'int',
    default: 0,
  })
  tiempoEstimadoTotalMinutos!: number;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @OneToMany(() => RutaParadero, (rutaParadero) => rutaParadero.ruta, {
    cascade: ['insert', 'update'],
  })
  paraderos!: RutaParadero[];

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