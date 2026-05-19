import { Bus } from 'src/buses/entities/bus.entity';
import { EstadoProgramacion } from 'src/common/enums/estado-programacion.enum';
import { TipoRecurrencia } from 'src/common/enums/tipo-recurrencia.enum';

import { Empresa } from 'src/empresas/entities/empresa.entity';
import { Ruta } from 'src/rutas/entities/ruta.entity';
import { Turno } from 'src/turnos/entities/turno.entity';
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

@Entity('programaciones')
@Index('IDX_programaciones_bus_fecha', ['bus', 'fechaHoraSalida'])
export class Programacion {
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
    name: 'fecha_hora_salida',
    type: 'timestamp',
    nullable: false,
  })
  fechaHoraSalida!: Date;

  @Column({
    name: 'margen_tolerancia_minutos',
    type: 'int',
    default: 5,
  })
  margenToleranciaMinutos!: number;

  @Column({
    name: 'recurrente',
    type: 'boolean',
    default: false,
  })
  recurrente!: boolean;

  @Column({
    name: 'tipo_recurrencia',
    type: 'enum',
    enum: TipoRecurrencia,
    default: TipoRecurrencia.NINGUNA,
  })
  tipoRecurrencia!: TipoRecurrencia;

  @Column({
    name: 'estado',
    type: 'enum',
    enum: EstadoProgramacion,
    default: EstadoProgramacion.PROGRAMADO,
  })
  estado!: EstadoProgramacion;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @ManyToOne(() => Ruta, {
    nullable: false,
  })
  @JoinColumn({ name: 'ruta_id' })
  ruta!: Ruta;

  @ManyToOne(() => Bus, {
    nullable: false,
  })
  @JoinColumn({ name: 'bus_id' })
  bus!: Bus;

  @ManyToOne(() => Turno, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'turno_id' })
  turno!: Turno;

  @ManyToOne(() => Empresa, {
    nullable: false,
  })
  @JoinColumn({ name: 'empresa_id' })
  empresa!: Empresa;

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