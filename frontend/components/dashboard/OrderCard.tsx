"use client";

import { motion } from "framer-motion";
import { ArrowRight, User, MapPin, Package, Info } from "lucide-react";
import { Order } from "./types";

interface OrderCardProps {
  order: Order;
  onEdit: (order: Order) => void;
}

export const OrderCard = ({ order, onEdit }: OrderCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      layout
      className="enterprise-card p-6 flex flex-col h-full bg-white"
    >
      <div className="flex justify-between items-start mb-6">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Order Number</span>
          <div className="flex items-baseline gap-1">
             <span className="text-sm font-bold text-slate-400">#</span>
             <h3 className="text-xl font-bold text-slate-800 font-mono tracking-tight">
              {order.orderNumber}
             </h3>
          </div>
        </div>
        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
          <Package className="w-5 h-5 text-blue-500" />
        </div>
      </div>

      <div className="space-y-4 flex-grow">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0 border border-blue-100">
            <User className="w-4 h-4 text-blue-600" />
          </div>
          <div className="truncate">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Customer</p>
            <p className="text-sm font-semibold text-slate-700 truncate">{order.customerName || order.customerEmail || "Guest Registration"}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
            <MapPin className="w-4 h-4 text-slate-600" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Delivery Point</p>
            <p className="text-xs font-medium text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
              {(() => {
                try {
                  const addr = JSON.parse(order.shippingAddress);
                  return `${addr.address1 || ""}${addr.city ? `, ${addr.city}` : ""}`;
                } catch {
                  return order.shippingAddress;
                }
              })()}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-5 border-t border-slate-50 flex items-center justify-between">
        <div className="status-pill">
          <div className={`w-1.5 h-1.5 ${
            order.status?.toUpperCase() === 'DELIVERED' ? 'bg-emerald-500' : 
            order.status?.toUpperCase() === 'PENDING' ? 'bg-blue-500' :
            order.status?.toUpperCase() === 'CANCELLED' ? 'bg-red-500' :
            'bg-amber-500'
          } rounded-full`} />
          <span className="uppercase">{order.status || 'PENDING'}</span>
        </div>
        <button 
          onClick={() => onEdit(order)}
          className="group flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors"
        >
          Manage
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </motion.div>
  );
};
