import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateEmpresaDto {
  @IsString({ message: 'El nombre de la empresa debe ser un texto.' })
  @IsNotEmpty({ message: 'El nombre de la empresa es obligatorio.' })
  @MaxLength(120, {
    message: 'El nombre de la empresa no puede superar los 120 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  nombre!: string;

  @IsString({ message: 'El NIT debe ser un texto.' })
  @IsNotEmpty({ message: 'El NIT de la empresa es obligatorio.' })
  @MaxLength(30, {
    message: 'El NIT no puede superar los 30 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, '') : value,
  )
  nit!: string;
}