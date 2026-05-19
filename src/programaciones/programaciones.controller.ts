import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ConsultarHorariosDto } from './dto/consultar-horarios.dto';
import { CreateProgramacionDto } from './dto/create-programacione.dto';

import { ProgramacionesService } from './programaciones.service';
import { UpdateProgramacionDto } from './dto/update-programacione.dto';

@Controller('programaciones')
export class ProgramacionesController {
  constructor(
    private readonly programacionesService: ProgramacionesService,
  ) {}

  @Post()
  create(
    @Headers('x-empresa-id') empresaId: string | undefined,
    @Body() createProgramacionDto: CreateProgramacionDto,
  ) {
    return this.programacionesService.create(
      empresaId,
      createProgramacionDto,
    );
  }

  @Get('horarios/visibles')
  findHorariosVisibles(@Query() query: ConsultarHorariosDto) {
    return this.programacionesService.findHorariosVisibles(query);
  }

  @Get()
  findAll(@Headers('x-empresa-id') empresaId?: string) {
    return this.programacionesService.findAll(empresaId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.programacionesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProgramacionDto: UpdateProgramacionDto,
  ) {
    return this.programacionesService.update(id, updateProgramacionDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.programacionesService.remove(id);
  }
}