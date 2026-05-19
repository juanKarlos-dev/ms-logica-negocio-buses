import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class AbordajeBoletoDto {
  @Type(() => Number)
  @IsInt({ message: 'El ciudadanoId debe ser un número entero.' })
  @Min(1, { message: 'El ciudadanoId debe ser mayor a 0.' })
  ciudadanoId!: number;

  @Type(() => Number)
  @IsInt({ message: 'El busId debe ser un número entero.' })
  @Min(1, { message: 'El busId debe ser mayor a 0.' })
  busId!: number;

  @Type(() => Number)
  @IsInt({ message: 'El metodoPagoCiudadanoId debe ser un número entero.' })
  @Min(1, { message: 'El metodoPagoCiudadanoId debe ser mayor a 0.' })
  metodoPagoCiudadanoId!: number;

  @Type(() => Number)
  @IsInt({ message: 'El paraderoAbordajeId debe ser un número entero.' })
  @Min(1, { message: 'El paraderoAbordajeId debe ser mayor a 0.' })
  paraderoAbordajeId!: number;
}