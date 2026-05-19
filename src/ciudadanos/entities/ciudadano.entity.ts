import { Direccion } from 'src/direcciones/entities/direccione.entity';
import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';


@Entity('ciudadanos')
export class Ciudadano {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'security_user_id', unique: true })
  securityUserId!: string;

  @Column({ length: 100 })
  nombre!: string;

  @Column({ length: 100 })
  apellido!: string;

  @Column({ unique: true, length: 150 })
  email!: string;

  @Column({ nullable: true })
  tipoDocumento?: string;

  @Column({ nullable: true })
  numeroDocumento?: string;

  @Column({ nullable: true })
  telefono?: string;

  @Column({ name: 'fecha_nacimiento', type: 'date', nullable: true })
  fechaNacimiento?: Date;

  @Column({ default: true })
  activo!: boolean;

  @OneToOne(() => Direccion, {
    cascade: true,
    eager: true,
    nullable: true,
  })
  @JoinColumn({ name: 'direccion_id' })
  direccion?: Direccion;
}