export class MetodosPago {}
import { TipoMetodoPago } from 'src/common/enums/tipo-metodo-pago.enum';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MetodoPagoCiudadano } from './metodo-pago-ciudadano.entity';


@Entity('metodos_pago')
export class MetodoPago {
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
    length: 80,
    nullable: false,
  })
  nombre!: string;

  @Column({
    name: 'tipo',
    type: 'enum',
    enum: TipoMetodoPago,
    nullable: false,
  })
  tipo!: TipoMetodoPago;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @OneToMany(
    () => MetodoPagoCiudadano,
    (metodoPagoCiudadano) => metodoPagoCiudadano.metodoPago,
  )
  metodosPagoCiudadano!: MetodoPagoCiudadano[];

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