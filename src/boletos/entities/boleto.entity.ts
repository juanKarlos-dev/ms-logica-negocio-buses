import { Ciudadano } from 'src/ciudadanos/entities/ciudadano.entity';
import { EstadoBoleto } from 'src/common/enums/estado-boleto.enum';
import { decimalTransformer } from 'src/common/transformers/decimal.transformer';
import { MetodoPagoCiudadano } from 'src/metodos-pago/entities/metodo-pago-ciudadano.entity';
import { Paradero } from 'src/paraderos/entities/paradero.entity';
import { Programacion } from 'src/programaciones/entities/programacione.entity';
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

@Entity('boletos')
export class Boleto {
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
    name: 'estado',
    type: 'enum',
    enum: EstadoBoleto,
    default: EstadoBoleto.ACTIVO,
  })
  estado!: EstadoBoleto;

  @Column({
    name: 'tarifa_aplicada',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
    transformer: decimalTransformer,
  })
  tarifaAplicada!: number;

  @Column({
    name: 'saldo_posterior_abordaje',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  saldoPosteriorAbordaje?: number | null;

  @Column({
    name: 'fecha_hora_abordaje',
    type: 'timestamp',
    nullable: false,
  })
  fechaHoraAbordaje!: Date;

  @Column({
    name: 'fecha_hora_descenso',
    type: 'timestamp',
    nullable: true,
  })
  fechaHoraDescenso?: Date | null;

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

  @ManyToOne(() => Programacion, {
    nullable: false,
  })
  @JoinColumn({ name: 'programacion_id' })
  programacion!: Programacion;

  @ManyToOne(() => MetodoPagoCiudadano, {
    nullable: false,
  })
  @JoinColumn({ name: 'metodo_pago_ciudadano_id' })
  metodoPagoCiudadano!: MetodoPagoCiudadano;

  @ManyToOne(() => Paradero, {
    nullable: false,
  })
  @JoinColumn({ name: 'paradero_abordaje_id' })
  paraderoAbordaje!: Paradero;

  @ManyToOne(() => Paradero, {
    nullable: true,
  })
  @JoinColumn({ name: 'paradero_descenso_id' })
  paraderoDescenso?: Paradero | null;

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