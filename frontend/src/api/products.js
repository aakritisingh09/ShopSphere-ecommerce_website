
import API from "./axios";

// Get all products
export const getProducts = async (params = {}) => {
  try {
    const response = await API.get("/products/", { params });

    console.log("Products API response:", response.data);

    return response.data;
  } catch (error) {
    console.error(
      "Products API error:",
      error.response?.status,
      error.response?.data || error.message
    );

    throw error;
  }
};

// Get product by ID
export const getProductById = async (productId) => {
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new Error("Invalid product ID.");
  }

  const response = await API.get(`/products/${productId}`);
  return response.data;
};

// Create product
export const createProduct = async (productData) => {
  const response = await API.post("/products/", productData);
  return response.data;
};

// Update product
export const updateProduct = async (productId, productData) => {
  const response = await API.put(`/products/${productId}`, productData);
  return response.data;
};

// Delete product
export const deleteProduct = async (productId) => {
  const response = await API.delete(`/products/${productId}`);
  return response.data;
};
