import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { TipoMetodoPago } from 'src/common/enums/tipo-metodo-pago.enum';

export class CreateMetodoPagoDto {
  @IsString({ message: 'El nombre del método de pago debe ser texto.' })
  @IsNotEmpty({ message: 'El nombre del método de pago es obligatorio.' })
  @MaxLength(80, {
    message: 'El nombre del método de pago no puede superar 80 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  nombre!: string;

  @IsEnum(TipoMetodoPago, {
    message: 'El tipo debe ser TARJETA_PREPAGADA, EFECTIVO o QR.',
  })
  tipo!: TipoMetodoPago;
}