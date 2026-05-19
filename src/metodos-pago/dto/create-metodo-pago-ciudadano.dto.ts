import { Type } from 'class-transformer';
import { IsInt, IsNumber, Max, Min } from 'class-validator';

export class CreateMetodoPagoCiudadanoDto {
  @Type(() => Number)
  @IsInt({ message: 'El ciudadanoId debe ser un número entero.' })
  @Min(1, { message: 'El ciudadanoId debe ser mayor a 0.' })
  ciudadanoId!: number;

  @Type(() => Number)
  @IsInt({ message: 'El metodoPagoId debe ser un número entero.' })
  @Min(1, { message: 'El metodoPagoId debe ser mayor a 0.' })
  metodoPagoId!: number;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El saldo inicial debe ser un número válido.' },
  )
  @Min(0, { message: 'El saldo inicial no puede ser negativo.' })
  @Max(999999999, { message: 'El saldo inicial supera el valor permitido.' })
  saldoInicial!: number;
}