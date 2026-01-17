const API_BASE = typeof window !== "undefined" ? (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001") : "http://localhost:3001";

export interface PaginatedOrders {
  orders: any[];
  total: number;
  page: number;
  lastPage: number;
}

export const apiService = {
  async fetchOrders(page: number = 1, limit: number = 20): Promise<PaginatedOrders> {
    const response = await fetch(`${API_BASE}/orders/feed?page=${page}&limit=${limit}`);
    if (!response.ok) throw new Error("Failed to fetch orders");
    return response.json();
  },

  async updateOrder(id: string, data: any) {
    const response = await fetch(`${API_BASE}/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Failed to update order");
    return response.json();
  },
};
