import { Ciudadano } from 'src/ciudadanos/entities/ciudadano.entity';
import { decimalTransformer } from 'src/common/transformers/decimal.transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MetodoPago } from './metodos-pago.entity';


@Entity('metodos_pago_ciudadano')
export class MetodoPagoCiudadano {
  @PrimaryGeneratedColumn()
  id!: number;
  
  @Column({
    name: 'codigo',
    type: 'varchar',
    length: 30,
    unique: true,
    nullable: false,
  })
  codigo!: string;

  @Column({
    name: 'saldo',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  saldo!: number;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @ManyToOne(() => Ciudadano, {
    nullable: false,
  })
  @JoinColumn({ name: 'ciudadano_id' })
  ciudadano!: Ciudadano;

  @ManyToOne(() => MetodoPago, (metodoPago) => metodoPago.metodosPagoCiudadano, {
    nullable: false,
  })
  @JoinColumn({ name: 'metodo_pago_id' })
  metodoPago!: MetodoPago;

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