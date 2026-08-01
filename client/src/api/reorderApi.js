import api from "./axios";

export const suggestReorderPoint = (productId) =>
  api.get(`/reorder/${productId}/suggest`).then((res) => res.data);

export const applyReorderPoint = (productId, data) =>
  api.put(`/reorder/${productId}/apply`, data).then((res) => res.data);