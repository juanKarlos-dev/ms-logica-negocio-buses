import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { RutaParaderoDto } from './ruta-paradero.dto';

export class CreateRutaDto {
  @IsString({ message: 'El nombre debe ser un texto.' })
  @IsNotEmpty({ message: 'El nombre de la ruta es obligatorio.' })
  @MaxLength(100, {
    message: 'El nombre de la ruta no puede superar los 100 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  nombre!: string;

  @IsString({ message: 'La descripción debe ser un texto.' })
  @IsNotEmpty({ message: 'La descripción de la ruta es obligatoria.' })
  @MaxLength(255, {
    message: 'La descripción no puede superar los 255 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  descripcion!: string;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'La tarifa debe ser un número válido.' },
  )
  @Min(0.01, { message: 'La tarifa debe ser mayor a 0.' })
  tarifa!: number;

  @IsArray({ message: 'Los paraderos deben enviarse en un arreglo.' })
  @ArrayMinSize(3, {
    message: 'La ruta debe tener al menos 3 paraderos.',
  })
  @ValidateNested({ each: true })
  @Type(() => RutaParaderoDto)
  paraderos!: RutaParaderoDto[];
}