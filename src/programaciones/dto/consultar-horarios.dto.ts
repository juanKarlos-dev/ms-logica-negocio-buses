import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, Min } from 'class-validator';

export class ConsultarHorariosDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El rutaId debe ser un número entero.' })
  @Min(1, { message: 'El rutaId debe ser mayor a 0.' })
  rutaId?: number;

  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fechaDesde debe tener formato de fecha válido.' },
  )
  fechaDesde?: string;

  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fechaHasta debe tener formato de fecha válido.' },
  )
  fechaHasta?: string;
}