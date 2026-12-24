
import API from "./axios";


// Register a new user.
export const registerUser = async (userData) => {
  const response = await API.post("/auth/register", userData);

  return response.data;
};


// Verify registration OTP.
export const verifyOTP = async (otpData) => {
  const response = await API.post("/auth/verify-otp", otpData);

  const token = response.data?.access_token;

  if (!token) {
    throw new Error("Access token was not returned by the server.");
  }

  localStorage.setItem("access_token", token);

  return response.data;
};


// Resend registration OTP.
export const resendOTP = async (email) => {
  const response = await API.post("/auth/resend-otp", {
    email: email.trim()
  });

  return response.data;
};


// Login user.
export const loginUser = async (credentials) => {
  const response = await API.post("/auth/login", credentials);

  const token = response.data?.access_token;

  if (!token) {
    throw new Error("Access token was not returned by the server.");
  }

  localStorage.setItem("access_token", token);

  return response.data;
};

export const updateProfile = async (profileData) => {
  const response = await API.patch("/auth/me", profileData);
  return response.data;
};

// Get logged-in user.
export const getCurrentUser = async () => {
  const response = await API.get("/auth/me");

  return response.data;
};

// Logout user.
export const logoutUser = () => {
  localStorage.removeItem("access_token");
};

// forgot password - request otp
export const requestPasswordReset = async (email) =>{
  const response = await API.post("/auth/forgot-password", {
    email: email.trim(),
  });
  return response.data;
};

// resend password rest otp
export const resendPasswordResetOTP = async (email) => {
  const response = await API.post(
    "/auth/resend-password-reset-otp",
    {
      email: email.trime(),
    }
  );
  return response.data;
};
// verify password reset otp
export const verifyPasswordResetOTP = async (data) => {
  const response = await API.post(
    "/auth/verify-reset-otp",
  );
  return response.data;
};
// reset password
export const resetPassword = async (data) => {
  const response = await API.post(
    "/auth/reset-password",
    data
  );
  return response.data;
};
