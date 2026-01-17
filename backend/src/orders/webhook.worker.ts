import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Order } from './entities/order.entity';
import { ShopifyWebhookDto } from './dto/shopify-webhook.dto';

@Processor('incoming-webhooks', { concurrency: 1 })
@Injectable()
export class WebhookWorker extends WorkerHost {
  private readonly logger = new Logger(WebhookWorker.name);

  constructor(
    private dataSource: DataSource,
    private eventEmitter: EventEmitter2,
  ) {
    super();
  }

  async process(job: Job<ShopifyWebhookDto>): Promise<any> {
    const payload = job.data;
    const { id, updated_at, order_number, email, shipping_address } = payload;
    const orderIdString = id.toString();
    const shopifyUpdatedAt = new Date(updated_at);

    this.logger.log(`Processing webhook for order: ${orderIdString}`);

    let attempts = 0;
    while (attempts < 5) {
      try {
        const result = await this.dataSource.transaction(async (manager) => {
          // Pessimistic lock to prevent race conditions
          let order = await manager.findOne(Order, { 
            where: { id: orderIdString },
            lock: { mode: 'pessimistic_write' }
          });

          // Idempotency check against locked record
          if (order && order.shopifyUpdatedAt >= shopifyUpdatedAt) {
            return { status: 'ignored' };
          }

          if (!order) {
            order = manager.create(Order, { id: orderIdString });
          }

          order.orderNumber = order_number || order.orderNumber;
          order.customerEmail = email || order.customerEmail;
          order.customerName = payload.customer_name || order.customerName;
          order.status = payload.status || order.status;
          order.shippingAddress = shipping_address ? JSON.stringify(shipping_address) : order.shippingAddress;
          order.shopifyUpdatedAt = shopifyUpdatedAt;

          const savedOrder = await manager.save(order);
          return { status: 'processed', order: savedOrder };
        });

        if (result.status === 'processed') {
            this.logger.log(`Successfully synced order ${orderIdString}`);
            this.eventEmitter.emit('order.updated', result.order);
            return { status: 'processed', orderId: orderIdString };
        }

        this.logger.log(`Ignoring stale update for order ${orderIdString}`);
        return { status: 'ignored' };

      } catch (error) {
        attempts++;
        if (attempts < 5 && (
          error.message.includes('deadlock') || 
          error.message.includes('lock timeout') || 
          error.code === '23505'
        )) {
          this.logger.warn(`Concurrency conflict for order ${orderIdString}, retry attempt ${attempts}`);
          await new Promise(resolve => setTimeout(resolve, Math.random() * 50 * attempts));
          continue;
        }
        
        this.logger.error(`Failed to process webhook for order ${orderIdString}: ${error.message}`);
        throw error;
      }
    }
  }
}
