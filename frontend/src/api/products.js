
import API from "./axios";

// GET ALL PRODUCTS
export const getProducts = async (params = {}) => {
  try {
    const response = await API.get("/products/", { params });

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

// GET PRODUCT BY ID
export const getProductById = async (productId) => {
  if (!Number.isInteger(Number(productId)) || Number(productId) <= 0) {
    throw new Error("Invalid product ID.");
  }

  const response = await API.get(`/products/${productId}`);
  return response.data;
};

// CREATE PRODUCT — Admin
export const createProduct = async (productData) => {
  if (!productData || typeof productData !== "object") {
    throw new Error("Invalid product data.");
  }

  const response = await API.post("/products/", productData);
  return response.data;
};

// UPDATE PRODUCT — Admin
export const updateProduct = async (productId, productData) => {
  if (!Number.isInteger(Number(productId)) || Number(productId) <= 0) {
    throw new Error("Invalid product ID.");
  }

  if (!productData || typeof productData !== "object") {
    throw new Error("Invalid product data.");
  }

  const response = await API.put(
    `/products/${productId}`,
    productData
  );

  return response.data;
};

// DELETE PRODUCT — Admin (Soft Delete)
export const deleteProduct = async (productId) => {
  if (!Number.isInteger(Number(productId)) || Number(productId) <= 0) {
    throw new Error("Invalid product ID.");
  }

  await API.delete(`/products/${productId}`);

  return true;
};
