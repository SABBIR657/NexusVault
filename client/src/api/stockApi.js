import api from "./axios";

export const fetchStock = (params) => api.get("/stock", { params }).then((res) => res.data);
export const fetchStockByProduct = (productId) =>
  api.get(`/stock/product/${productId}`).then((res) => res.data);
export const createStock = (data) => api.post("/stock", data).then((res) => res.data);
export const updateStock = (id, data) => api.put(`/stock/${id}`, data).then((res) => res.data);