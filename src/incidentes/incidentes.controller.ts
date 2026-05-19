import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { ComentarioIncidenteDto } from './dto/comentario-incidente.dto';
import { CrearIncidenteDto } from './dto/crear-incidente.dto';
import { QueryIncidentesDto } from './dto/query-incidentes.dto';
import { IncidentesService } from './incidentes.service';

@Controller('incidentes')
export class IncidentesController {
  constructor(private readonly incidentesService: IncidentesService) {}

  @Post()
  crearIncidente(
    @Headers('x-conductor-id') conductorId: string | undefined,
    @Body() crearIncidenteDto: CrearIncidenteDto,
  ) {
    return this.incidentesService.crearIncidente(conductorId, crearIncidenteDto);
  }

  @Get('bus/:busId')
  getIncidentesPorBus(
    @Headers('x-empresa-id') empresaId: string | undefined,
    @Param('busId', ParseIntPipe) busId: number,
    @Query() query: QueryIncidentesDto,
  ) {
    return this.incidentesService.getIncidentesPorBus(empresaId, busId, query);
  }

  @Post(':id/fotografias')
  @UseInterceptors(AnyFilesInterceptor())
  agregarFotografias(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Debes enviar al menos una fotografía.');
    }
    return this.incidentesService.agregarFotografias(id, files);
  }

  @Patch(':id/comentario')
  agregarComentarioIncidente(
    @Param('id', ParseIntPipe) id: number,
    @Headers('x-empresa-id') empresaId: string | undefined,
    @Body() comentarioIncidenteDto: ComentarioIncidenteDto,
  ) {
    return this.incidentesService.agregarComentarioIncidente(
      id,
      empresaId,
      comentarioIncidenteDto,
    );
  }
}
