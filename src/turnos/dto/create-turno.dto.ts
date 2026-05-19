import { Type } from 'class-transformer';
import { IsDateString, IsInt, Min } from 'class-validator';

export class CreateTurnoDto {
  @Type(() => Number)
  @IsInt({ message: 'El conductorId debe ser un número entero.' })
  @Min(1, { message: 'El conductorId debe ser mayor a 0.' })
  conductorId!: number;

  @Type(() => Number)
  @IsInt({ message: 'El busId debe ser un número entero.' })
  @Min(1, { message: 'El busId debe ser mayor a 0.' })
  busId!: number;

  @IsDateString(
    {},
    { message: 'La fechaInicioProgramada debe ser una fecha válida.' },
  )
  fechaInicioProgramada!: string;

  @IsDateString(
    {},
    { message: 'La fechaFinProgramada debe ser una fecha válida.' },
  )
  fechaFinProgramada!: string;
}