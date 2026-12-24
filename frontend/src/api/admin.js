import api from "./axios";

const limitAll = { limit: 100 };

export const fetchUsers = () =>
  api.get("/admin/users", { params: limitAll }).then((r) => r.data);

export const fetchUser = (id) =>
  api.get(`/admin/users/${id}`).then((r) => r.data.user);

export const fetchRequests = () =>
  api.get("/admin/requests", { params: { status: "pending" } }).then((r) => r.data);

export const reviewRequest = (id, approve) =>
  api.post(`/admin/requests/${id}/${approve ? "approve" : "reject"}`).then((r) => r.data.user);

export const deleteUser = (id) =>
  api.delete(`/admin/users/${id}`).then((r) => r.data);

export const resetUserProgress = (id) =>
  api.delete(`/admin/users/${id}/progress`, { data: { confirm: true } }).then((r) => r.data.user);

// Public endpoint, used to get module and story titles
export const fetchModules = () => api.get("/modules").then((r) => r.data);

export const errorMessage = (err) =>
  err?.response?.data?.message || err?.message || "Something went wrong";

export const createUser = (body) =>
  api.post("/admin/users", body).then((r) => r.data);

export const updateUser = (id, body) =>
  api.patch(`/admin/users/${id}`, body).then((r) => r.data);

// The list only has a summary, so fetch each user's full record too
export const fetchUsersDetailed = async () => {
  const { users } = await fetchUsers();
  return Promise.all(
    users.map(async (s) => ({ ...s, ...(await fetchUser(s.id)), id: s.id }))
  );
};
