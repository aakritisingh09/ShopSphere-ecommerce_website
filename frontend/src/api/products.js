
import API from "./axios";

// Get all products
export const getProducts = async (params = {}) => {
  const response = await API.get("/products/", { params });
  return response.data;
};

// Get product by ID
export const getProductById = async (productId) => {
  const response = await API.get(`/products/${productId}`);
  return response.data;
};

// Create product (Admin)
export const createProduct = async (productData) => {
  const response = await API.post("/products/", productData);
  return response.data;
};

// Update product (Admin)
export const updateProduct = async (productId, productData) => {
  const response = await API.put(
    `/products/${productId}`,
    productData
  );
  return response.data;
};

// Delete product (Admin)
export const deleteProduct = async (productId) => {
  const response = await API.delete(`/products/${productId}`);
  return response.data;
};
// - Display products from PostgreSQL.
// - Search and filter products.
// - View individual product details.
// - Admin product creation, editing and deletion.