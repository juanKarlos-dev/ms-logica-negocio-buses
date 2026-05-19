import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CreateMetodoPagoCiudadanoDto } from './dto/create-metodo-pago-ciudadano.dto';
import { CreateMetodoPagoDto } from './dto/create-metodos-pago.dto';
import { IniciarRecargaDto } from './dto/iniciar-recarga.dto';
import { MetodosPagoService } from './metodos-pago.service';

@Controller('metodos-pago')
export class MetodosPagoController {
  constructor(private readonly metodosPagoService: MetodosPagoService) {}

  @Post()
  createMetodoPago(@Body() createMetodoPagoDto: CreateMetodoPagoDto) {
    return this.metodosPagoService.createMetodoPago(createMetodoPagoDto);
  }

  @Get()
  findAllMetodosPago() {
    return this.metodosPagoService.findAllMetodosPago();
  }

  @Post('ciudadanos')
  asignarMetodoPagoCiudadano(
    @Body() createMetodoPagoCiudadanoDto: CreateMetodoPagoCiudadanoDto,
  ) {
    return this.metodosPagoService.asignarMetodoPagoCiudadano(
      createMetodoPagoCiudadanoDto,
    );
  }

  @Get('ciudadanos/:ciudadanoId')
  findMetodosPagoCiudadano(
    @Param('ciudadanoId', ParseIntPipe) ciudadanoId: number,
  ) {
    return this.metodosPagoService.findMetodosPagoCiudadano(ciudadanoId);
  }

  @Get('ciudadanos/metodo/:id')
  findMetodoPagoCiudadano(@Param('id', ParseIntPipe) id: number) {
    return this.metodosPagoService.findMetodoPagoCiudadano(id);
  }

  @Post('recargar')
  iniciarRecargaEpayco(@Body() iniciarRecargaDto: IniciarRecargaDto) {
    return this.metodosPagoService.iniciarRecargaEpayco(iniciarRecargaDto);
  }

  @Post('webhook-epayco')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: false, forbidNonWhitelisted: false }))
  procesarWebhookEpayco(@Body() body: any) {
    return this.metodosPagoService.procesarWebhookEpayco(body);
  }
}