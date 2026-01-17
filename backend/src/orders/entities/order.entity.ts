import { Entity, Column, PrimaryColumn, UpdateDateColumn, CreateDateColumn, OneToMany, Index } from 'typeorm';
import { Shipment } from './shipment.entity';

@Entity('orders')
export class Order {
  @PrimaryColumn()
  id: string; // Shopify Order ID

  @Index()
  @Column({ nullable: true })
  orderNumber: string;

  @Column({ nullable: true })
  customerEmail: string;

  @Column({ nullable: true })
  customerName: string;

  @Column({ nullable: true })
  shippingAddress: string;

  @Column({ nullable: true, default: 'PENDING' })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  shopifyUpdatedAt: Date;

  @OneToMany(() => Shipment, (shipment: Shipment) => shipment.order, { cascade: true })
  shipments: Shipment[];

  @UpdateDateColumn()
  @Index()
  updatedAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
