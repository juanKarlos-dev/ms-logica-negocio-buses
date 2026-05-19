import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class DescensoBoletoDto {
  @Type(() => Number)
  @IsInt({ message: 'El ciudadanoId debe ser un número entero.' })
  @Min(1, { message: 'El ciudadanoId debe ser mayor a 0.' })
  ciudadanoId!: number;

  @Type(() => Number)
  @IsInt({ message: 'El paraderoDescensoId debe ser un número entero.' })
  @Min(1, { message: 'El paraderoDescensoId debe ser mayor a 0.' })
  paraderoDescensoId!: number;
}
