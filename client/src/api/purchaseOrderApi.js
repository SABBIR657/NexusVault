import api from "./axios";

export const fetchPurchaseOrders = (params) => api.get("/purchase-orders", { params }).then((res) => res.data);
export const createPurchaseOrder = (data) => api.post("/purchase-orders", data).then((res) => res.data);
export const updatePurchaseOrderStatus = (id, status) =>
  api.put(`/purchase-orders/${id}/status`, { status }).then((res) => res.data);