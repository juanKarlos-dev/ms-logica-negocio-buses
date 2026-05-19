import { IsEnum, IsOptional } from 'class-validator';
import { EstadoIncidente } from 'src/common/enums/estado-incidente.enum';
import { TipoIncidente } from 'src/common/enums/tipo-incidente.enum';

export class QueryIncidentesDto {
  @IsOptional()
  @IsEnum(TipoIncidente, {
    message: `El tipo debe ser uno de: ${Object.values(TipoIncidente).join(', ')}.`,
  })
  tipo?: TipoIncidente;

  @IsOptional()
  @IsEnum(EstadoIncidente, {
    message: `El estado debe ser uno de: ${Object.values(EstadoIncidente).join(', ')}.`,
  })
  estado?: EstadoIncidente;
}
