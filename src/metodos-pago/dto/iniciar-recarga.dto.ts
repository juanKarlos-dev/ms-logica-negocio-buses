import { Type } from 'class-transformer';
import { IsInt, IsNumber, Max, Min } from 'class-validator';

export class IniciarRecargaDto {
  @Type(() => Number)
  @IsInt({ message: 'El ciudadanoId debe ser un número entero.' })
  @Min(1, { message: 'El ciudadanoId debe ser mayor a 0.' })
  ciudadanoId!: number;

  @Type(() => Number)
  @IsInt({ message: 'El metodoPagoCiudadanoId debe ser un número entero.' })
  @Min(1, { message: 'El metodoPagoCiudadanoId debe ser mayor a 0.' })
  metodoPagoCiudadanoId!: number;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El monto debe ser un número válido.' },
  )
  @Min(5000, { message: 'El monto mínimo de recarga es 5000.' })
  @Max(500000, { message: 'El monto máximo de recarga es 500000.' })
  monto!: number;
}
