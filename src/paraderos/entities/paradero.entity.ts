import { TipoParadero } from 'src/common/enums/tipo-paradero.enum';
import { decimalTransformer } from 'src/common/transformers/decimal.transformer';

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RutaParadero } from './ruta-paradero.entity';

@Entity('paraderos')
export class Paradero {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index({ unique: true })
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
    name: 'latitud',
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: false,
    transformer: decimalTransformer,
  })
  latitud!: number;

  @Column({
    name: 'longitud',
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: false,
    transformer: decimalTransformer,
  })
  longitud!: number;

  @Column({
    name: 'tipo',
    type: 'enum',
    enum: TipoParadero,
    nullable: false,
  })
  tipo!: TipoParadero;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @OneToMany(() => RutaParadero, (rutaParadero) => rutaParadero.paradero)
  rutasParadero!: RutaParadero[];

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