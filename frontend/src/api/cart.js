
import API from "./axios";

// Get user's cart
export const getCart = async () => {
  const response = await API.get("/cart/");
  return response.data;
};

// Add product to cart
export const addToCart = async (productId, quantity = 1) => {
  const response = await API.post("/cart/add", {
    product_id: productId,
    quantity: quantity,
  });
  return response.data;
};

// Update cart quantity
export const updateCartItem = async (cartItemId, quantity) => {
  const response = await API.put(
    `/cart/update/${cartItemId}`,
    { quantity }
  );
  return response.data;
};

// Remove item from cart
export const removeCartItem = async (cartItemId) => {
  const response = await API.delete(
    `/cart/remove/${cartItemId}`
  );
  return response.data;
};

// Clear entire cart
export const clearCart = async () => {
  const response = await API.delete("/cart/clear");
  return response.data;
};

