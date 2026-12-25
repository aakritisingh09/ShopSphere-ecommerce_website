
import API from "./axios";

export const getAdminDashboardStats = async () => {
  const response = await API.get("/admin/dashboard/stats");
  return response.data;
};
