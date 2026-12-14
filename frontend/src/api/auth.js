
import API from "./axios";

// Register a new user
export const registerUser = async (userData) => {
  const response = await API.post("/auth/register", userData);
  return response.data;
};

// Login user
export const loginUser = async (credentials) => {
  const response = await API.post("/auth/login", credentials);

  const token = response.data.access_token;

  localStorage.setItem("access_token", token);

  return response.data;
};

// Get logged-in user
export const getCurrentUser = async () => {
  const response = await API.get("/auth/me");
  return response.data;
};

// Logout user
export const logoutUser = () => {
  localStorage.removeItem("access_token");
};

// - registerUser() – Registers a new customer.
// - loginUser() – Logs in and stores the JWT token.
// - getCurrentUser() – Fetches the logged-in user's details.
// - logoutUser() – Removes the token during logout.