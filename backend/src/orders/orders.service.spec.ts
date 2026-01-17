import { Test, TestingModule } from '@nestjs/testing';
import { OrdersService } from './orders.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';
import { Shipment } from './entities/shipment.entity';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { getQueueToken } from '@nestjs/bullmq';

describe('OrdersService', () => {
  let service: OrdersService;
  let orderRepo: any;

  const mockOrderRepo = {
    findOne: jest.fn(),
  };
  const mockShipmentRepo = {};
  const mockDataSource = {
    transaction: jest.fn(),
  };
  const mockEventEmitter = {
    emit: jest.fn(),
  };
  const mockQueue = {
    add: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: getRepositoryToken(Order),
          useValue: mockOrderRepo,
        },
        {
          provide: getRepositoryToken(Shipment),
          useValue: mockShipmentRepo,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: EventEmitter2,
          useValue: mockEventEmitter,
        },
        {
          provide: getQueueToken('shopify-updates'),
          useValue: mockQueue,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    orderRepo = module.get(getRepositoryToken(Order));
  });

  it('should ignore stale updates (idempotency)', async () => {
    const staleDate = new Date('2023-01-01');
    const newerDateInDb = new Date('2023-01-02');
    
    // Mock transaction behavior
    mockDataSource.transaction.mockImplementation(async (cb) => {
      const manager = {
        findOne: jest.fn().mockResolvedValue({
          id: '123',
          shopifyUpdatedAt: newerDateInDb,
        }),
      };
      return cb(manager);
    });

    const result = await service.handleShopifyWebhook({
      id: '123',
      updated_at: staleDate.toISOString(),
    } as any);

    expect(result?.status).toBe('ignored');
    expect(mockDataSource.transaction).toHaveBeenCalled();
  });

  it('should process fresh updates', async () => {
    const freshDate = new Date('2023-01-03');
    const olderDateInDb = new Date('2023-01-02');
    const savedOrder = { id: '123', shopifyUpdatedAt: freshDate };
    
    mockDataSource.transaction.mockImplementation(async (cb) => {
      const manager = {
        findOne: jest.fn().mockResolvedValue({
          id: '123',
          shopifyUpdatedAt: olderDateInDb,
        }),
        save: jest.fn().mockResolvedValue(savedOrder),
        create: jest.fn().mockReturnValue({}),
      };
      return cb(manager);
    });

    const result = await service.handleShopifyWebhook({
      id: '123',
      updated_at: freshDate.toISOString(),
      order_number: 'ORD-1',
    } as any);

    expect(result?.status).toBe('processed');
    expect(mockDataSource.transaction).toHaveBeenCalled();
    expect(mockEventEmitter.emit).toHaveBeenCalledWith('order.updated', savedOrder);
  });
});
