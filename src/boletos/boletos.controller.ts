import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { BoletosService } from './boletos.service';
import { AbordajeBoletoDto } from './dto/abordaje-boleto.dto';
import { DescensoBoletoDto } from './dto/descenso-boleto.dto';

@Controller('boletos')
export class BoletosController {
  constructor(private readonly boletosService: BoletosService) {}

  @Post('abordaje')
  registrarAbordaje(@Body() abordajeBoletoDto: AbordajeBoletoDto) {
    return this.boletosService.registrarAbordaje(abordajeBoletoDto);
  }

  @Post('descenso')
  registrarDescenso(@Body() descensoBoletoDto: DescensoBoletoDto) {
    return this.boletosService.registrarDescenso(descensoBoletoDto);
  }

  @Get()
  findAll() {
    return this.boletosService.findAll();
  }

  @Get('ciudadano/:ciudadanoId/historial')
  obtenerHistorialCiudadano(
    @Param('ciudadanoId', ParseIntPipe) ciudadanoId: number,
  ) {
    return this.boletosService.obtenerHistorialCiudadano(ciudadanoId);
  }

  @Get(':id/recorrido')
  obtenerRecorridoViaje(@Param('id', ParseIntPipe) id: number) {
    return this.boletosService.obtenerRecorridoViaje(id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.boletosService.findOne(id);
  }
}