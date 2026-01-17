"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Package2, AlertCircle, X, Check } from "lucide-react";
import { Order } from "./types";

interface EditOrderModalProps {
  order: Order | null;
  editFields: { 
    shippingAddress: string;
    customerName: string;
    status: string;
  };
  conflict: string | null;
  onClose: () => void;
  onSave: () => void;
  onFieldChange: (fields: { 
    shippingAddress: string;
    customerName: string;
    status: string;
  }) => void;
}

export const EditOrderModal = ({ 
  order, 
  editFields, 
  conflict, 
  onClose, 
  onSave, 
  onFieldChange 
}: EditOrderModalProps) => {
  return (
    <AnimatePresence>
      {order && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ y: 20, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.98 }}
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="flex items-center justify-between px-8 py-6 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center border border-blue-100">
                  <Package2 className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Order Management</h3>
                  <p className="text-slate-500 text-[10px] font-medium font-mono uppercase tracking-tight">
                    Order Number: {order.orderNumber}
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-200/50 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-8 space-y-5">
              {conflict && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex gap-3"
                >
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold text-amber-700 uppercase tracking-tight">Attention</p>
                    <p className="text-xs font-medium text-amber-600 leading-relaxed mt-0.5">The merchant has just changed the address. Do you want your change or his?</p>
                  </div>
                </motion.div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 px-0.5">Customer Name</label>
                  <input 
                    type="text"
                    value={editFields.customerName}
                    onChange={(e) => onFieldChange({ ...editFields, customerName: e.target.value })}
                    className="input-field py-2"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 px-0.5">System Status</label>
                  <select 
                    value={editFields.status}
                    onChange={(e) => onFieldChange({ ...editFields, status: e.target.value })}
                    className="input-field py-2 appearance-none bg-no-repeat bg-[right_0.75rem_center] bg-[length:1rem_1rem]"
                    style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")` }}
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="PROCESSING">PROCESSING</option>
                    <option value="SHIPPED">SHIPPED</option>
                    <option value="DELIVERED">DELIVERED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 px-0.5">Shipping Destination</label>
                <textarea 
                  value={editFields.shippingAddress}
                  onChange={(e) => onFieldChange({ ...editFields, shippingAddress: e.target.value })}
                  className="input-field h-24 resize-none text-slate-600 font-medium leading-relaxed"
                  placeholder="Street, City, Zip..."
                />
              </div>
            </div>

            <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex gap-3">
              <button 
                onClick={onClose}
                className="btn-ghost flex-1"
              >
                Discard
              </button>
              <button 
                onClick={onSave}
                className="btn-primary flex-[1.5]"
              >
                <Check className="w-4 h-4" />
                Apply Changes
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
