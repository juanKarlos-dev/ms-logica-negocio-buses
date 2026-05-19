import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { EstadoIncidente } from 'src/common/enums/estado-incidente.enum';

export class ComentarioIncidenteDto {
  @IsString({ message: 'El comentario debe ser una cadena de texto.' })
  @MaxLength(500, { message: 'El comentario no puede superar los 500 caracteres.' })
  comentario!: string;

  @IsOptional()
  @IsEnum(EstadoIncidente, {
    message: `El nuevoEstado debe ser uno de: ${Object.values(EstadoIncidente).join(', ')}.`,
  })
  nuevoEstado?: EstadoIncidente;
}
