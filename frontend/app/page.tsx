"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { LayoutGrid, Loader2, Package } from "lucide-react";

import { apiService } from "@/services/api.service";
import { useSocket } from "@/hooks/useSocket";
import { Header } from "@/components/dashboard/Header";
import { OrderCard } from "@/components/dashboard/OrderCard";
import { EditOrderModal } from "@/components/dashboard/EditOrderModal";
import { Order } from "@/components/dashboard/types";



export default function Dashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editFields, setEditFields] = useState({ 
    shippingAddress: "",
    customerName: "",
    status: ""
  });
  const [conflict, setConflict] = useState<string | null>(null);

  const editingOrderRef = useRef<Order | null>(null);
  const editFieldsRef = useRef({ 
    shippingAddress: "",
    customerName: "",
    status: ""
  });

  useEffect(() => {
    editingOrderRef.current = editingOrder;
  }, [editingOrder]);

  useEffect(() => {
    editFieldsRef.current = editFields;
  }, [editFields]);

  const fetchInitialOrders = useCallback(async () => {
    try {
      const data = await apiService.fetchOrders(1, 20);
      setOrders(data.orders);
      setHasMore(data.page < data.lastPage);
      setPage(2);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMoreData = async () => {
    try {
      const data = await apiService.fetchOrders(page, 20);
      setOrders((prev) => [...prev, ...data.orders]);
      setHasMore(data.page < data.lastPage);
      setPage((prev) => prev + 1);
    } catch (error) {
      console.error("Error fetching more orders:", error);
    }
  };

  useEffect(() => {
    fetchInitialOrders();
  }, [fetchInitialOrders]);

  const handleOrderUpdated = useCallback((updatedOrder: Order) => {
    setOrders((prev) => {
      const index = prev.findIndex((o) => o.id === updatedOrder.id.toString());
      if (index === -1) return [updatedOrder, ...prev];
      
      const newOrders = [...prev];
      newOrders[index] = { ...newOrders[index], ...updatedOrder };
      return newOrders;
    });

    if (editingOrderRef.current?.id === updatedOrder.id.toString()) {
        const remoteAddress = updatedOrder.shippingAddress;
        if (remoteAddress !== editFieldsRef.current.shippingAddress) {
            setConflict(`Address changed remotely to: ${remoteAddress}`);
        }
    }
  }, []);

  const handleShipmentUpdated = useCallback(() => {
  }, []);

  useSocket(handleOrderUpdated, handleShipmentUpdated);

  const handleEdit = (order: Order) => {
    setEditingOrder(order);
    let addressValue = order.shippingAddress;
    try {
        const addr = JSON.parse(order.shippingAddress);
        addressValue = addr.address1 || order.shippingAddress;
    } catch {
      addressValue = order.shippingAddress;
    }
    
    setEditFields({ 
        shippingAddress: addressValue,
        customerName: order.customerName || "",
        status: order.status || "STABLE"
    });
    setConflict(null);
  };

  const handleSave = async () => {
    if (!editingOrder) return;
    try {
        await apiService.updateOrder(editingOrder.id, editFields);
        setEditingOrder(null);
        setConflict(null);
    } catch (error) {
        console.error("Failed to save order updates", error);
    }
  };



  return (
    <div className="h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="flex-grow flex flex-col max-w-7xl mx-auto w-full pt-8 min-h-0">
        <header className="px-8 mb-6 flex flex-col md:flex-row md:items-end justify-between gap-6 shrink-0">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
              Operational Overview
            </h2>
            <div className="flex gap-4 text-[11px] text-slate-500 font-bold items-center mt-2 tracking-wider">
              <div className="flex items-center gap-1.5 uppercase">
                <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
                <span>{orders.length} Active Shipments</span>
              </div>
            </div>
          </div>
        </header>

        {loading && orders.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 px-8 flex-grow">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="enterprise-card h-64 bg-slate-100 animate-pulse border-none shadow-none" />
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-8 pb-8">
             {orders.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-full pb-20 opacity-60">
                 <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mb-6">
                   <Package className="w-10 h-10 text-slate-300" />
                 </div>
                 <h3 className="text-xl font-bold text-slate-700 tracking-tight">No Orders Yet</h3>
                 <p className="text-sm font-medium text-slate-400 mt-2 max-w-xs text-center leading-relaxed">
                   New orders will appear here automatically as they are synced from the platform.
                 </p>
               </div>
             ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {orders.map((order: Order) => (
                   <div key={order.id} className="h-[276px]">
                     <OrderCard order={order} onEdit={handleEdit} />
                   </div>
                 ))}
               </div>
             )}
          </div>
        )}
      </main>

      <EditOrderModal 
        order={editingOrder}
        editFields={editFields}
        conflict={conflict}
        onClose={() => setEditingOrder(null)}
        onSave={handleSave}
        onFieldChange={(fields) => {
            setEditFields(fields);
            setConflict(null);
        }}
      />
    </div>
  );
}
