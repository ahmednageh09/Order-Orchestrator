export type Shipment = {
  id: string;
  status: string;
  shippingFee: number;
  trackingNumber?: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  customerEmail: string;
  customerName?: string;
  shippingAddress: string;
  status: string;
  shopifyUpdatedAt: string;
  updatedAt: string;
  shipments: Shipment[];
};
