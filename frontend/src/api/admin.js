import axios from "axios";

const API = axios.create({
    baseURL:
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000",
});

// Attach the logged-in user's token to every admin request.
API.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("access_token");

        if(token){
            config.headers.Authorization = `Bearer ${token}`;

        }
        return config;
    },
    (error) => Promise.reject(error)
);
// Get Admin dashboard statistics
export const getAdminDashboardStats = async () => {
    const response = await API.get("/admin/dashboard/stats");
    return response.data;
};

export default API;