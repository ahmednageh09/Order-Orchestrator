import { IsString, IsNotEmpty, IsEmail, IsObject, IsDateString, IsOptional } from 'class-validator';

export class ShopifyWebhookDto {
  @IsNotEmpty()
  id: string | number;

  @IsNotEmpty()
  @IsDateString()
  updated_at: string;

  @IsString()
  @IsOptional()
  order_number?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  customer_name?: string;

  @IsString()
  @IsOptional()
  status?: string;

  @IsObject()
  @IsOptional()
  shipping_address?: any;
}
