import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { EstadoBus } from 'src/common/enums/estado-bus.enum';

export class IniciarTurnoDto {
  @IsEnum(EstadoBus, {
    message:
      'El estadoConfirmadoBus debe ser OPERATIVO, MANTENIMIENTO o FUERA_DE_SERVICIO.',
  })
  estadoConfirmadoBus!: EstadoBus;

  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser texto.' })
  @MaxLength(255, {
    message: 'Las observaciones no pueden superar los 255 caracteres.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  observacionesInicio?: string;
}