import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('direcciones')
export class Direccion {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 100 })
  ciudad!: string;

  @Column({ length: 100 })
  barrio!: string;

  @Column({ name: 'direccion_completa', length: 150 })
  direccionCompleta!: string;

  @Column({ nullable: true, length: 150 })
  referencia?: string;
}