import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { GravedadIncidente } from 'src/common/enums/gravedad-incidente.enum';
import { TipoIncidente } from 'src/common/enums/tipo-incidente.enum';

export class CrearIncidenteDto {
  @IsEnum(TipoIncidente, {
    message: `El tipo debe ser uno de: ${Object.values(TipoIncidente).join(', ')}.`,
  })
  tipo!: TipoIncidente;

  @IsEnum(GravedadIncidente, {
    message: `La gravedad debe ser una de: ${Object.values(GravedadIncidente).join(', ')}.`,
  })
  gravedad!: GravedadIncidente;

  @IsOptional()
  @IsString({ message: 'La descripción debe ser una cadena de texto.' })
  @MaxLength(500, { message: 'La descripción no puede superar los 500 caracteres.' })
  descripcion?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'La latitud debe ser un número.' })
  latitud?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'La longitud debe ser un número.' })
  longitud?: number;
}
