import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Order } from './entities/order.entity';
import { Shipment } from './entities/shipment.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ShopifyWebhookDto } from './dto/shopify-webhook.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(Shipment)
    private shipmentRepository: Repository<Shipment>,
    private dataSource: DataSource,
    private eventEmitter: EventEmitter2,
    @InjectQueue('shopify-updates')
    private shopifyQueue: Queue,
  ) {}

  async handleShopifyWebhook(payload: ShopifyWebhookDto) {
    const { id, updated_at, order_number, email, shipping_address } = payload;
    const orderIdString = id.toString();
    const shopifyUpdatedAt = new Date(updated_at);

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
          this.logger.log(`Processed webhook for order ${orderIdString}`);
          this.eventEmitter.emit('order.updated', result.order);
          return { status: 'processed', orderId: orderIdString };
        }

        this.logger.log(`Ignoring stale update for order ${orderIdString}`);
        return { status: 'ignored' };

      } catch (error) {
        attempts++;
        // Retry on concurrency-related errors (deadlocks, unique violations)
        if (attempts < 5 && (
          error.message.includes('deadlock') || 
          error.message.includes('lock timeout') || 
          error.code === '23505'
        )) {
          this.logger.warn(`Concurrency conflict for order ${orderIdString}, retry attempt ${attempts}`);
          await new Promise(resolve => setTimeout(resolve, Math.random() * 50 * attempts));
          continue;
        }
        
        this.logger.error(`Failed to process webhook for order ${orderIdString} after ${attempts} attempts: ${error.message}`);
        throw error;
      }
    }
  }

  async updateShipmentStatus(orderId: string, dto: UpdateShipmentDto) {
    const { status, shippingFee, trackingNumber } = dto;

    return await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, { where: { id: orderId } });
      if (!order) {
        throw new NotFoundException(`Order with ID ${orderId} not found`);
      }

      const shipment = manager.create(Shipment, {
        order,
        status,
        shippingFee,
        trackingNumber,
      });

      const savedShipment = await manager.save(shipment);

      // Enqueue rate-limited Shopify update
      await this.shopifyQueue.add('update-shopify-status', {
        orderId,
        status,
        trackingNumber,
      }, {
        jobId: `shopify-sync-${orderId}-${status}-${Date.now()}`,
        removeOnComplete: true,
      });

      this.eventEmitter.emit('shipment.updated', { orderId, ...savedShipment });
      
      return savedShipment;
    });
  }

  async getLiveFeed(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [orders, total] = await this.orderRepository.findAndCount({
      relations: ['shipments'],
      order: { updatedAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      orders,
      total,
      page,
      lastPage: Math.ceil(total / limit),
    };
  }

  async updateOrder(id: string, dto: UpdateOrderDto) {
    const order = await this.orderRepository.findOne({ where: { id } });
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    if (dto.shippingAddress) order.shippingAddress = dto.shippingAddress;
    if (dto.customerEmail) order.customerEmail = dto.customerEmail;
    if (dto.customerName) order.customerName = dto.customerName;
    if (dto.status) order.status = dto.status;

    const savedOrder = await this.orderRepository.save(order);
    this.eventEmitter.emit('order.updated', savedOrder);
    return savedOrder;
  }

  async findOne(id: string) {
    const order = await this.orderRepository.findOne({ 
      where: { id },
      relations: ['shipments']
    });
    if (!order) throw new NotFoundException(`Order ${id} not found`);
    return order;
  }
}
