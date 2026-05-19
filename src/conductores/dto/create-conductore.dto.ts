import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { TipoDocumento } from 'src/common/enums/tipo-documento.enum';

export class CreateConductorDto {
  @IsOptional()
  @IsString({ message: 'El securityUserId debe ser un texto.' })
  @MaxLength(80, {
    message: 'El securityUserId no puede superar los 80 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  securityUserId?: string;

  @IsString({ message: 'Los nombres deben ser texto.' })
  @IsNotEmpty({ message: 'Los nombres son obligatorios.' })
  @MaxLength(100, { message: 'Los nombres no pueden superar 100 caracteres.' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  nombres!: string;

  @IsString({ message: 'Los apellidos deben ser texto.' })
  @IsNotEmpty({ message: 'Los apellidos son obligatorios.' })
  @MaxLength(100, {
    message: 'Los apellidos no pueden superar 100 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  apellidos!: string;

  @IsEnum(TipoDocumento, {
    message: 'El tipoDocumento debe ser CC, CE o PASAPORTE.',
  })
  tipoDocumento!: TipoDocumento;

  @IsString({ message: 'El número de documento debe ser texto.' })
  @IsNotEmpty({ message: 'El número de documento es obligatorio.' })
  @MaxLength(30, {
    message: 'El número de documento no puede superar 30 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, '') : value,
  )
  numeroDocumento!: string;

  @IsEmail({}, { message: 'El email debe ser válido.' })
  @MaxLength(120, { message: 'El email no puede superar 120 caracteres.' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email!: string;

  @IsOptional()
  @IsString({ message: 'El teléfono debe ser texto.' })
  @MaxLength(30, { message: 'El teléfono no puede superar 30 caracteres.' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, '') : value,
  )
  telefono?: string;

  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fechaNacimiento debe tener formato de fecha válido.' },
  )
  fechaNacimiento?: string;

  @IsString({ message: 'El número de licencia debe ser texto.' })
  @IsNotEmpty({ message: 'El número de licencia es obligatorio.' })
  @MaxLength(40, {
    message: 'El número de licencia no puede superar 40 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().replace(/\s+/g, '').toUpperCase()
      : value,
  )
  numeroLicencia!: string;

  @IsDateString(
    {},
    {
      message:
        'La fechaVencimientoLicencia debe tener formato de fecha válido.',
    },
  )
  fechaVencimientoLicencia!: string;
}