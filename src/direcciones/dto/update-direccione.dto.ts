import { PartialType } from '@nestjs/mapped-types';
import { CreateDireccionDto } from './create-direccione.dto';


export class UpdateDireccionDto extends PartialType(CreateDireccionDto) {}
