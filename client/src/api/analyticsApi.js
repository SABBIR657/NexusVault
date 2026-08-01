import api from "./axios";

export const fetchKpis = (days) => api.get("/analytics/kpis", { params: { days } }).then((res) => res.data);
export const fetchDeadStock = (days) => api.get("/analytics/dead-stock", { params: { days } }).then((res) => res.data);