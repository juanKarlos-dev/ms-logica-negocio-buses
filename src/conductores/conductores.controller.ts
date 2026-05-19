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
import { ConductoresService } from './conductores.service';
import { CreateConductorDto } from './dto/create-conductore.dto';
import { UpdateConductorDto } from './dto/update-conductore.dto';


@Controller('conductores')
export class ConductoresController {
  constructor(private readonly conductoresService: ConductoresService) {}

  @Post()
  create(
    @Headers('x-empresa-id') empresaId: string | undefined,
    @Body() createConductorDto: CreateConductorDto,
  ) {
    return this.conductoresService.create(empresaId, createConductorDto);
  }

  @Get()
  findAll(@Headers('x-empresa-id') empresaId?: string) {
    return this.conductoresService.findAll(empresaId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.conductoresService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateConductorDto: UpdateConductorDto,
  ) {
    return this.conductoresService.update(id, updateConductorDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.conductoresService.remove(id);
  }
}