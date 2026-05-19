import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { TipoRecurrencia } from 'src/common/enums/tipo-recurrencia.enum';


export class CreateProgramacionDto {
  @Type(() => Number)
  @IsInt({ message: 'El rutaId debe ser un número entero.' })
  @Min(1, { message: 'El rutaId debe ser mayor a 0.' })
  rutaId!: number;

  @Type(() => Number)
  @IsInt({ message: 'El busId debe ser un número entero.' })
  @Min(1, { message: 'El busId debe ser mayor a 0.' })
  busId!: number;

  @IsDateString(
    {},
    { message: 'La fechaHoraSalida debe tener formato de fecha válido.' },
  )
  fechaHoraSalida!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El margenToleranciaMinutos debe ser un número entero.' })
  @Min(0, { message: 'El margen de tolerancia no puede ser negativo.' })
  @Max(60, {
    message: 'El margen de tolerancia no puede superar 60 minutos.',
  })
  margenToleranciaMinutos?: number;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean({ message: 'El campo recurrente debe ser booleano.' })
  recurrente?: boolean;

  @IsOptional()
  @IsEnum(TipoRecurrencia, {
    message:
      'El tipoRecurrencia debe ser NINGUNA, LUNES_A_VIERNES, FINES_DE_SEMANA o DIARIA.',
  })
  tipoRecurrencia?: TipoRecurrencia;
}