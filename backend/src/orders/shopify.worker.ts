import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';

@Processor('shopify-updates', {
  concurrency: 1, // Ensure single stream for rate limiting
  limiter: {
    max: 2, // 2 requests
    duration: 1000, // per 1 second
  },
})
@Injectable()
export class ShopifyWorker extends WorkerHost {
  private readonly logger = new Logger(ShopifyWorker.name);

  constructor(private configService: ConfigService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing shopify update for order: ${job.data.orderId}`);
    
    try {
      // TODO: Implement actual Shopify Admin API call
      
      // Simulating processing time
      await new Promise(resolve => setTimeout(resolve, 100));
      
      this.logger.log(`Successfully processed Shopify job for order: ${job.data.orderId}`);
    } catch (error) {
      this.logger.error(`Failed to process Shopify job for order: ${job.data.orderId}`, error.stack);
      throw error;
    }
  }
}
