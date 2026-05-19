import { Empresa } from 'src/empresas/entities/empresa.entity';
import { Persona } from 'src/personas/entities/persona.entity';
import { Turno } from 'src/turnos/entities/turno.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('conductores')
export class Conductor {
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
    name: 'numero_licencia',
    type: 'varchar',
    length: 40,
    unique: true,
    nullable: false,
  })
  numeroLicencia!: string;

  @Column({
    name: 'fecha_vencimiento_licencia',
    type: 'date',
    nullable: false,
  })
  fechaVencimientoLicencia!: string;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @OneToOne(() => Persona, (persona) => persona.conductor, {
    nullable: false,
    cascade: ['insert', 'update'],
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'persona_id' })
  persona!: Persona;

  @ManyToOne(() => Empresa, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'empresa_id' })
  empresa!: Empresa;

  @OneToMany(() => Turno, (turno) => turno.conductor)
  turnos!: Turno[];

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