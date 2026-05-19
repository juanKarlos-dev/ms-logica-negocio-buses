import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateDireccionDto {
  // Valida que ciudad sea texto
  @IsString()
  // Valida que ciudad no venga vacía
  @IsNotEmpty()
  // Valida que ciudad no supere 100 caracteres
  @MaxLength(100)
  ciudad!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  barrio!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  direccionCompleta!: string;

  // Permite que referencia no venga en el body
  @IsOptional()
  @IsString()
  @MaxLength(150)
  referencia?: string;
}