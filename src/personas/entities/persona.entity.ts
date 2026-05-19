import { TipoDocumento } from 'src/common/enums/tipo-documento.enum';
import { Conductor } from 'src/conductores/entities/conductore.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('personas')
export class Persona {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({
    name: 'security_user_id',
    type: 'varchar',
    length: 80,
    unique: true,
    nullable: true,
  })
  securityUserId?: string | null;

  @Column({
    name: 'nombres',
    type: 'varchar',
    length: 100,
    nullable: false,
  })
  nombres!: string;

  @Column({
    name: 'apellidos',
    type: 'varchar',
    length: 100,
    nullable: false,
  })
  apellidos!: string;

  @Column({
    name: 'tipo_documento',
    type: 'enum',
    enum: TipoDocumento,
    nullable: false,
  })
  tipoDocumento!: TipoDocumento;

  @Column({
    name: 'numero_documento',
    type: 'varchar',
    length: 30,
    unique: true,
    nullable: false,
  })
  numeroDocumento!: string;

  @Column({
    name: 'email',
    type: 'varchar',
    length: 120,
    unique: true,
    nullable: false,
  })
  email!: string;

  @Column({
    name: 'telefono',
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  telefono?: string | null;

  @Column({
    name: 'fecha_nacimiento',
    type: 'date',
    nullable: true,
  })
  fechaNacimiento?: string | null;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @OneToOne(() => Conductor, (conductor) => conductor.persona)
  conductor?: Conductor;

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