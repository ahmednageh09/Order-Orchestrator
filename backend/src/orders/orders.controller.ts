import { Controller, Post, Get, Body, Param, Put, Patch, Logger, HttpStatus, HttpCode, Query } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { OrdersService } from './orders.service';
import { ShopifyWebhookDto } from './dto/shopify-webhook.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Controller('orders')
export class OrdersController {
  private readonly logger = new Logger(OrdersController.name);

  constructor(
    private readonly ordersService: OrdersService,
    @InjectQueue('incoming-webhooks') private webhookQueue: Queue,
  ) {}

  @Post('webhook/shopify')
  @HttpCode(HttpStatus.OK)
  async handleShopifyWebhook(@Body() payload: ShopifyWebhookDto) {
    this.logger.log(`Received Shopify webhook: ${payload.id}`);
    
    // Push to queue for async processing
    await this.webhookQueue.add('process-webhook', payload, {
      jobId: `webhook-${payload.id}-${payload.updated_at}`, // Deduplication key
      removeOnComplete: true,
      attempts: 3
    });

    return { status: 'queued', message: 'Webhook received for processing' };
  }

  @Put(':id/shipment')
  async updateShipment(
    @Param('id') id: string,
    @Body() updateShipmentDto: UpdateShipmentDto,
  ) {
    this.logger.log(`Updating shipment for order: ${id}`);
    return this.ordersService.updateShipmentStatus(id, updateShipmentDto);
  }

  @Patch(':id')
  async updateOrder(
    @Param('id') id: string,
    @Body() updateOrderDto: UpdateOrderDto,
  ) {
    this.logger.log(`Manually updating order: ${id}`);
    return this.ordersService.updateOrder(id, updateOrderDto);
  }

  @Get('feed')
  async getLiveFeed(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.ordersService.getLiveFeed(page, limit);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    this.logger.log(`Fetching order details: ${id}`);
    return this.ordersService.findOne(id);
  }
}
