import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { Order } from './entities/order.entity';
import { Shipment } from './entities/shipment.entity';
import { BullModule } from '@nestjs/bullmq';
import { ShopifyWorker } from './shopify.worker';
import { WebhookWorker } from './webhook.worker';
import { EventsGateway } from './events.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, Shipment]),
    BullModule.registerQueue({
      name: 'shopify-updates',
    }),
    BullModule.registerQueue({
      name: 'incoming-webhooks',
    }),
  ],
  controllers: [OrdersController],
  providers: [OrdersService, ShopifyWorker, WebhookWorker, EventsGateway],
  exports: [OrdersService],
})
export class OrdersModule {}

