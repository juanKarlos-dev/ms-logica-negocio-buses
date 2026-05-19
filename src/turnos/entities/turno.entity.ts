import { Bus } from 'src/buses/entities/bus.entity';
import { EstadoTurno } from 'src/common/enums/estado-turno.enum';
import { Conductor } from 'src/conductores/entities/conductore.entity';
import { Empresa } from 'src/empresas/entities/empresa.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('turnos')
export class Turno {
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
    name: 'fecha_inicio_programada',
    type: 'timestamp',
    nullable: false,
  })
  fechaInicioProgramada!: Date;

  @Column({
    name: 'fecha_fin_programada',
    type: 'timestamp',
    nullable: false,
  })
  fechaFinProgramada!: Date;

  @Column({
    name: 'fecha_inicio_real',
    type: 'timestamp',
    nullable: true,
  })
  fechaInicioReal?: Date | null;

  @Column({
    name: 'fecha_fin_real',
    type: 'timestamp',
    nullable: true,
  })
  fechaFinReal?: Date | null;

  @Column({
    name: 'estado',
    type: 'enum',
    enum: EstadoTurno,
    default: EstadoTurno.PROGRAMADO,
  })
  estado!: EstadoTurno;

  @Column({
    name: 'observaciones_inicio',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  observacionesInicio?: string | null;

  @Column({
    name: 'observaciones_cierre',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  observacionesCierre?: string | null;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @ManyToOne(() => Conductor, (conductor) => conductor.turnos, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'conductor_id' })
  conductor!: Conductor;

  @ManyToOne(() => Bus, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'bus_id' })
  bus!: Bus;

  @ManyToOne(() => Empresa, {
    nullable: false,
    onDelete: 'RESTRICT',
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