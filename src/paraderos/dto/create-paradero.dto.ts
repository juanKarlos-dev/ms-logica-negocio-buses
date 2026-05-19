import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { TipoParadero } from '../../common/enums/tipo-paradero.enum';

export class CreateParaderoDto {
  @IsString({ message: 'El nombre debe ser un texto.' })
  @IsNotEmpty({ message: 'El nombre del paradero es obligatorio.' })
  @MaxLength(100, {
    message: 'El nombre del paradero no puede superar los 100 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  nombre!: string;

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

  @IsEnum(TipoParadero, {
    message: 'El tipo de paradero debe ser PARADERO, ESTACION o TERMINAL.',
  })
  tipo!: TipoParadero;
}