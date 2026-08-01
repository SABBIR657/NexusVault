import api from "./axios";

export const fetchForecast = (productId, horizon = 7) =>
  api.get(`/forecast/${productId}`, { params: { horizon } }).then((res) => res.data);