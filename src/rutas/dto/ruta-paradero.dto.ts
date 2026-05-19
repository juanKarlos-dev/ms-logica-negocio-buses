import { Type } from 'class-transformer';
import { IsInt, IsNumber, Max, Min } from 'class-validator';

export class RutaParaderoDto {
  @Type(() => Number)
  @IsInt({ message: 'El paraderoId debe ser un número entero.' })
  @Min(1, { message: 'El paraderoId debe ser mayor a 0.' })
  paraderoId!: number;

  @Type(() => Number)
  @IsInt({ message: 'El orden debe ser un número entero.' })
  @Min(1, { message: 'El orden debe iniciar desde 1.' })
  orden!: number;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'La distancia debe ser un número válido.' },
  )
  @Min(0, { message: 'La distancia no puede ser negativa.' })
  @Max(99999999, { message: 'La distancia supera el valor permitido.' })
  distanciaDesdeAnteriorMetros!: number;

  @Type(() => Number)
  @IsInt({ message: 'El tiempo estimado debe ser un número entero.' })
  @Min(0, { message: 'El tiempo estimado no puede ser negativo.' })
  tiempoEstimadoDesdeAnteriorMinutos!: number;
}