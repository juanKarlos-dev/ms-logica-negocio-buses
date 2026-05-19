import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { EstadoBus } from 'src/common/enums/estado-bus.enum';

export class CreateBusDto {
  @IsString({ message: 'La placa debe ser un texto.' })
  @IsNotEmpty({ message: 'La placa del bus es obligatoria.' })
  @MaxLength(15, { message: 'La placa no puede superar los 15 caracteres.' })
  @Matches(/^[A-Za-z0-9-]+$/, {
    message: 'La placa solo puede contener letras, números y guion.',
  })
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().replace(/\s+/g, '').replace(/-/g, '').toUpperCase()
      : value,
  )
  placa!: string;

  @IsString({ message: 'El modelo debe ser un texto.' })
  @IsNotEmpty({ message: 'El modelo del bus es obligatorio.' })
  @MaxLength(80, { message: 'El modelo no puede superar los 80 caracteres.' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  modelo!: string;

  @Type(() => Number)
  @IsInt({ message: 'El año debe ser un número entero.' })
  @Min(1980, { message: 'El año mínimo permitido es 1980.' })
  @Max(new Date().getFullYear() + 1, {
    message: 'El año no puede ser mayor al próximo año.',
  })
  anio!: number;

  @Type(() => Number)
  @IsInt({ message: 'La capacidad máxima debe ser un número entero.' })
  @Min(1, { message: 'La capacidad máxima debe ser mayor a 0.' })
  @Max(300, { message: 'La capacidad máxima no puede superar 300 pasajeros.' })
  capacidadMaximaPasajeros!: number;

  @Type(() => Number)
  @IsInt({ message: 'La capacidad de sentados debe ser un número entero.' })
  @Min(0, { message: 'La capacidad de sentados no puede ser negativa.' })
  @Max(300, { message: 'La capacidad de sentados no puede superar 300.' })
  capacidadSentados!: number;

  @Type(() => Number)
  @IsInt({ message: 'La capacidad de parados debe ser un número entero.' })
  @Min(0, { message: 'La capacidad de parados no puede ser negativa.' })
  @Max(300, { message: 'La capacidad de parados no puede superar 300.' })
  capacidadParados!: number;

  @IsEnum(EstadoBus, {
    message:
      'El estado debe ser OPERATIVO, MANTENIMIENTO o FUERA_DE_SERVICIO.',
  })
  estado!: EstadoBus;

  @IsOptional()
  @IsUrl({}, { message: 'La fotoUrl debe ser una URL válida.' })
  @MaxLength(255, { message: 'La fotoUrl no puede superar los 255 caracteres.' })
  fotoUrl?: string;
}