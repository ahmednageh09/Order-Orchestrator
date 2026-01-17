import { IsEnum, IsNumber, IsString, IsOptional, Min } from 'class-validator';
import { ShipmentStatus } from '../entities/shipment.entity';

export class UpdateShipmentDto {
  @IsEnum(ShipmentStatus)
  status: ShipmentStatus;

  @IsNumber()
  @Min(0)
  shippingFee: number;

  @IsString()
  @IsOptional()
  trackingNumber?: string;
}
