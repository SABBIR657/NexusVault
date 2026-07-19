import api from "./axios";

export const fetchSuppliers = () => api.get("/suppliers").then((res) => res.data);
export const createSupplier = (data) => api.post("/suppliers", data).then((res) => res.data);