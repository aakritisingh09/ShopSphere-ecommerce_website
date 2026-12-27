
import API from "./axios";

const TOKEN_KEY = "access_token";

// Save authentication token.
const saveToken = (data) => {
  const token = data?.access_token;

  if (!token) {
    throw new Error("Access token was not returned by the server.");
  }

  localStorage.setItem(TOKEN_KEY, token);
  return data;
};

// Register a new customer.
export const registerUser = async (userData) => {
  const response = await API.post("/auth/register", userData);
  return response.data;
};

// Verify registration OTP.
export const verifyOTP = async (otpData) => {
  const response = await API.post("/auth/verify-otp", otpData);
  return saveToken(response.data);
};

// Resend registration OTP.
export const resendOTP = async (email) => {
  const response = await API.post("/auth/resend-otp", {
    email: email.trim(),
  });

  return response.data;
};

// CUSTOMER LOGIN.
export const loginUser = async (credentials) => {
  const response = await API.post("/auth/login", credentials);
  return saveToken(response.data);
};

// ADMIN LOGIN.
export const loginAdmin = async (credentials) => {
  const response = await API.post(
    "/auth/admin/login",
    credentials
  );

  return saveToken(response.data);
};

// Get current authenticated user.
export const getCurrentUser = async () => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (!token) {
    throw new Error("Please log in. Authentication token not found.");
  }

  const response = await API.get("/auth/me");
  return response.data;
};

// Update profile.
export const updateProfile = async (profileData) => {
  const response = await API.patch("/auth/me", profileData);
  return response.data;
};

// Logout.
export const logoutUser = () => {
  localStorage.removeItem(TOKEN_KEY);
};

// Request password reset OTP.
export const requestPasswordReset = async (email) => {
  const response = await API.post("/auth/forgot-password", {
    email: email.trim(),
  });

  return response.data;
};

// Resend password reset OTP.
export const resendPasswordResetOTP = async (email) => {
  const response = await API.post(
    "/auth/resend-password-reset-otp",
    { email: email.trim() }
  );

  return response.data;
};

// Verify password reset OTP.
export const verifyPasswordResetOTP = async (data) => {
  const response = await API.post("/auth/verify-reset-otp", data);
  return response.data;
};

// Reset password.
export const resetPassword = async (data) => {
  const response = await API.post("/auth/reset-password", data);
  return response.data;
};
