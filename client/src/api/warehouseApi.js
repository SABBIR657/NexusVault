import api from "./axios";

export const fetchWarehouses = () => api.get("/warehouses").then((res) => res.data);