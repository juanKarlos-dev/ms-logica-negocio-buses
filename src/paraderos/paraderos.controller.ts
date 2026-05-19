import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { BuscarParaderosCercanosDto } from './dto/buscar-paraderos-cercanos.dto';
import { CreateParaderoDto } from './dto/create-paradero.dto';
import { UpdateParaderoDto } from './dto/update-paradero.dto';
import { ParaderosService } from './paraderos.service';

@Controller('paraderos')
export class ParaderosController {
  constructor(private readonly paraderosService: ParaderosService) {}

  @Post()
  create(@Body() createParaderoDto: CreateParaderoDto) {
    return this.paraderosService.create(createParaderoDto);
  }

  @Get('cercanos')
  findCercanos(@Query() query: BuscarParaderosCercanosDto) {
    return this.paraderosService.findCercanos(query);
  }

  @Get()
  findAll(@Query('nombre') nombre?: string) {
    return this.paraderosService.findAll(nombre);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.paraderosService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateParaderoDto: UpdateParaderoDto,
  ) {
    return this.paraderosService.update(id, updateParaderoDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.paraderosService.remove(id);
  }
}