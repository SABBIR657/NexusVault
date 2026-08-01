import api from "./axios";

export const fetchUsers = () => api.get("/users").then((res) => res.data);
export const updateUserRole = (id, role) => api.put(`/users/${id}/role`, { role }).then((res) => res.data);
export const deleteUser = (id) => api.delete(`/users/${id}`).then((res) => res.data);