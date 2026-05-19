import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional } from 'class-validator';
import { EstadoProgramacion } from 'src/common/enums/estado-programacion.enum';
import { CreateProgramacionDto } from './create-programacione.dto';


export class UpdateProgramacionDto extends PartialType(CreateProgramacionDto) {
  @IsOptional()
  @IsEnum(EstadoProgramacion, {
    message: 'El estado debe ser PROGRAMADO, CANCELADO o FINALIZADO.',
  })
  estado?: EstadoProgramacion;
}