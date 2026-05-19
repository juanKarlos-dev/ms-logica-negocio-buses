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
} from '@nestjs/common';
import { CreateTurnoDto } from './dto/create-turno.dto';
import { FinalizarTurnoDto } from './dto/finalizar-turno.dto';
import { IniciarTurnoDto } from './dto/iniciar-turno.dto';
import { UpdateTurnoDto } from './dto/update-turno.dto';
import { TurnosService } from './turnos.service';

@Controller('turnos')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  @Post()
  create(
    @Headers('x-empresa-id') empresaId: string | undefined,
    @Body() createTurnoDto: CreateTurnoDto,
  ) {
    return this.turnosService.create(empresaId, createTurnoDto);
  }

  @Get('actual/asignado')
  findTurnoActualAsignado(
    @Headers('x-conductor-id') conductorId: string | undefined,
  ) {
    return this.turnosService.findTurnoActualAsignado(conductorId);
  }

  @Get()
  findAll(@Headers('x-empresa-id') empresaId?: string) {
    return this.turnosService.findAll(empresaId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.turnosService.findOne(id);
  }

  @Patch(':id/iniciar')
  iniciarTurno(
    @Param('id', ParseIntPipe) id: number,
    @Headers('x-conductor-id') conductorId: string | undefined,
    @Body() iniciarTurnoDto: IniciarTurnoDto,
  ) {
    console.log('BODY RECIBIDO iniciarTurno:', JSON.stringify(iniciarTurnoDto));
    return this.turnosService.iniciarTurno(id, conductorId, iniciarTurnoDto);
  }

  @Patch(':id/finalizar')
  finalizarTurno(
    @Param('id', ParseIntPipe) id: number,
    @Body() finalizarTurnoDto: FinalizarTurnoDto,
  ) {
    return this.turnosService.finalizarTurno(id, finalizarTurnoDto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTurnoDto: UpdateTurnoDto,
  ) {
    return this.turnosService.update(id, updateTurnoDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.turnosService.remove(id);
  }
}