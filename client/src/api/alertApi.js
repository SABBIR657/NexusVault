import api from "./axios";

export const fetchAlerts = (params) => api.get("/alerts", { params }).then((res) => res.data);
export const resolveAlert = (id) => api.put(`/alerts/${id}/resolve`).then((res) => res.data);
export const scanProductAnomalies = (productId) =>
  api.post(`/alerts/scan/${productId}`).then((res) => res.data);