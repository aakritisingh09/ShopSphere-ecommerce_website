
import axios from "axios";

const apiBaseUrl = (
  import.meta.env.DEV
    ? "http://127.0.0.1:8000"
    : "https://shopsphere-ecommerce-website-1-ssiw.onrender.com"
).replace(/\/+$/, "");

// Attach JWT token to protected requests.
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Store JWT token returned by login and registration verification.
const saveAuthentication = (data) => {
  if (!data?.access_token) {
    throw new Error("Authentication token was not returned by the server.");
  }

  localStorage.setItem("access_token", data.access_token);

  return data;
};

// CUSTOMER REGISTRATION
export const registerUser = async (userData) => {
  const response = await API.post("/register", userData);
  return response.data;
};

// VERIFY REGISTRATION OTP
export const verifyOTP = async (otpData) => {
  const response = await API.post("/verify-otp", otpData);

  return saveAuthentication(response.data);
};

// RESEND REGISTRATION OTP
export const resendOTP = async (email) => {
  const response = await API.post("/resend-otp", {
    email,
  });

  return response.data;
};

// CUSTOMER LOGIN
export const loginUser = async (credentials) => {
  const response = await API.post("/login", credentials);

  return saveAuthentication(response.data);
};

// REQUEST PASSWORD RESET OTP
export const requestPasswordReset = async (email) => {
  const response = await API.post("/forgot-password", {
    email,
  });

  return response.data;
};

// RESEND PASSWORD RESET OTP
export const resendPasswordResetOTP = async (email) => {
  const response = await API.post("/resend-password-reset-otp", {
    email,
  });

  return response.data;
};

// VERIFY PASSWORD RESET OTP
export const verifyPasswordResetOTP = async (otpData) => {
  const response = await API.post("/verify-reset-otp", otpData);

  return response.data;
};

// RESET PASSWORD
export const resetPassword = async (resetData) => {
  const response = await API.post("/reset-password", resetData);

  return response.data;
};

// GET CURRENT LOGGED-IN USER
export const getCurrentUser = async () => {
  const response = await API.get("/me");
  return response.data;
};

// ADMIN DASHBOARD STATISTICS
export const getAdminDashboardStats = async () => {
  const response = await API.get("/admin/dashboard/stats");
  return response.data;
};

// LOGOUT
export const logoutUser = () => {
  localStorage.removeItem("access_token");
};

export default API;
