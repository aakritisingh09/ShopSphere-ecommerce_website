
import axios from "axios";

const API_BASE_URL = (
  import.meta.env.DEV
    ? "http://127.0.0.1:8000"
    : "https://shopsphere-ecommerce-website-1-ssiw.onrender.com"
).replace(/\/+$/, "");

const API = axios.create({
  baseURL: API_BASE_URL.replace(/\/+$/, ""),
  headers: {
    "Content-Type": "application/json",
  },
});

console.log("ShopSphere API:", API.defaults.baseURL);

// Attach JWT token to protected API requests.
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");

    if (token && token.trim()) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token.trim()}`;
    } else if (config.headers) {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle authentication and authorization errors.
API.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.detail ||
      error.message ||
      "Something went wrong.";

    if (status === 401) {
      console.error("Authentication failed:", message);

      window.dispatchEvent(
        new CustomEvent("auth:unauthorized", {
          detail: { status, message },
        })
      );
    }

    if (status === 403) {
      console.warn("Access forbidden:", message);
    }

    return Promise.reject(error);
  }
);

export default API;
