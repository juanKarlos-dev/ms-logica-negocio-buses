import { EstadoBus } from 'src/common/enums/estado-bus.enum';
import { Empresa } from 'src/empresas/entities/empresa.entity';
import { Gps } from 'src/gps/entities/gps.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('buses')
export class Bus {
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

  @Index({ unique: true })
  @Column({
    name: 'placa',
    type: 'varchar',
    length: 15,
    unique: true,
    nullable: false,
  })
  placa!: string;

  @Column({
    name: 'modelo',
    type: 'varchar',
    length: 80,
    nullable: false,
  })
  modelo!: string;

  @Column({
    name: 'anio',
    type: 'int',
    nullable: false,
  })
  anio!: number;

  @Column({
    name: 'capacidad_maxima_pasajeros',
    type: 'int',
    nullable: false,
  })
  capacidadMaximaPasajeros!: number;

  @Column({
    name: 'capacidad_sentados',
    type: 'int',
    nullable: false,
  })
  capacidadSentados!: number;

  @Column({
    name: 'capacidad_parados',
    type: 'int',
    nullable: false,
  })
  capacidadParados!: number;

  @Column({
    name: 'estado',
    type: 'enum',
    enum: EstadoBus,
    nullable: false,
  })
  estado!: EstadoBus;

  @Column({
    name: 'foto_url',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  fotoUrl?: string | null;

  @Index({ unique: true })
  @Column({
    name: 'codigo_qr',
    type: 'varchar',
    length: 100,
    unique: true,
    nullable: false,
  })
  codigoQr!: string;

  @Column({
    name: 'disponible_para_programacion',
    type: 'boolean',
    default: true,
  })
  disponibleParaProgramacion!: boolean;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @ManyToOne(() => Empresa, (empresa) => empresa.buses, {
    nullable: false,
  })
  @JoinColumn({ name: 'empresa_id' })
  empresa!: Empresa;

  @OneToOne(() => Gps, (gps) => gps.bus)
  gps?: Gps;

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