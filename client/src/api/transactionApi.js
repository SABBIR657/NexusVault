import api from "./axios";

export const fetchTransactions = (params) => api.get("/transactions", { params }).then((res) => res.data);
export const stockIn = (data) => api.post("/transactions/stock-in", data).then((res) => res.data);
export const stockOut = (data) => api.post("/transactions/stock-out", data).then((res) => res.data);
export const transferStock = (data) => api.post("/transactions/transfer", data).then((res) => res.data);