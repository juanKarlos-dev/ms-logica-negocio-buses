import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';

export class BuscarParaderosCercanosDto {
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 7 },
    { message: 'La latitud debe ser un número válido.' },
  )
  @Min(-90, { message: 'La latitud mínima permitida es -90.' })
  @Max(90, { message: 'La latitud máxima permitida es 90.' })
  latitud!: number;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 7 },
    { message: 'La longitud debe ser un número válido.' },
  )
  @Min(-180, { message: 'La longitud mínima permitida es -180.' })
  @Max(180, { message: 'La longitud máxima permitida es 180.' })
  longitud!: number;
}