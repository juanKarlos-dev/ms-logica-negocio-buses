import { Type } from 'class-transformer';
import { IsInt, IsString } from 'class-validator';

export class WebhookEpaycoDto {
  @IsString({ message: 'x_ref_payco debe ser una cadena de texto.' })
  x_ref_payco!: string;

  @IsString({ message: 'x_transaction_id debe ser una cadena de texto.' })
  x_transaction_id!: string;

  @IsString({ message: 'x_amount debe ser una cadena de texto.' })
  x_amount!: string;

  @IsString({ message: 'x_currency_code debe ser una cadena de texto.' })
  x_currency_code!: string;

  @IsString({ message: 'x_signature debe ser una cadena de texto.' })
  x_signature!: string;

  @Type(() => Number)
  @IsInt({ message: 'x_cod_response debe ser un número entero.' })
  x_cod_response!: number;

  @IsString({ message: 'x_response debe ser una cadena de texto.' })
  x_response!: string;
}
