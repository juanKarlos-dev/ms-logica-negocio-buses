import { Bus } from 'src/buses/entities/bus.entity';
import { EstadoIncidente } from 'src/common/enums/estado-incidente.enum';
import { GravedadIncidente } from 'src/common/enums/gravedad-incidente.enum';
import { TipoIncidente } from 'src/common/enums/tipo-incidente.enum';
import { decimalTransformer } from 'src/common/transformers/decimal.transformer';
import { Turno } from 'src/turnos/entities/turno.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('incidentes')
export class Incidente {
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
    name: 'tipo',
    type: 'enum',
    enum: TipoIncidente,
    nullable: false,
  })
  tipo!: TipoIncidente;

  @Column({
    name: 'gravedad',
    type: 'enum',
    enum: GravedadIncidente,
    nullable: false,
  })
  gravedad!: GravedadIncidente;

  @Column({
    name: 'descripcion',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  descripcion?: string | null;

  @Column({
    name: 'estado',
    type: 'enum',
    enum: EstadoIncidente,
    default: EstadoIncidente.PENDIENTE,
  })
  estado!: EstadoIncidente;

  @Column({
    name: 'latitud',
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: true,
    transformer: decimalTransformer,
  })
  latitud?: number | null;

  @Column({
    name: 'longitud',
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: true,
    transformer: decimalTransformer,
  })
  longitud?: number | null;

  @Column({
    name: 'comentario_seguimiento',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  comentarioSeguimiento?: string | null;

  @Column({
    name: 'fotografias',
    type: 'text',
    nullable: true,
  })
  fotografias?: string | null;

  @Column({
    name: 'fecha_hora_reporte',
    type: 'timestamp',
    nullable: false,
  })
  fechaHoraReporte!: Date;

  @ManyToOne(() => Turno, {
    nullable: false,
  })
  @JoinColumn({ name: 'turno_id' })
  turno!: Turno;

  @ManyToOne(() => Bus, {
    nullable: false,
  })
  @JoinColumn({ name: 'bus_id' })
  bus!: Bus;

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
