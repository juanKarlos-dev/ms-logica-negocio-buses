import { Bus } from 'src/buses/entities/bus.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('empresas')
export class Empresa {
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
    length: 120,
    nullable: false,
  })
  nombre!: string;

  @Column({
    name: 'nit',
    type: 'varchar',
    length: 30,
    unique: true,
    nullable: false,
  })
  nit!: string;

  @Column({
    name: 'activo',
    type: 'boolean',
    default: true,
  })
  activo!: boolean;

  @OneToMany(() => Bus, (bus) => bus.empresa)
  buses!: Bus[];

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