
import API from "./axios";


// Get user's cart.
export const getCart = async () => {
  const response = await API.get("/cart/");
  return response.data;
};


// Add product to cart.
export const addToCart = async (productId, quantity = 1) => {
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new Error("Invalid product ID.");
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw new Error("Quantity must be between 1 and 100.");
  }

  const response = await API.post("/cart/add", {
    product_id: productId,
    quantity,
  });

  return response.data;
};


// Update cart quantity.
export const updateCartItem = async (cartItemId, quantity) => {
  if (!Number.isInteger(cartItemId) || cartItemId <= 0) {
    throw new Error("Invalid cart item ID.");
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw new Error("Quantity must be between 1 and 100.");
  }

  const response = await API.put(
    `/cart/update/${cartItemId}`,
    { quantity }
  );

  return response.data;
};


// Remove item from cart.
export const removeCartItem = async (cartItemId) => {
  if (!Number.isInteger(cartItemId) || cartItemId <= 0) {
    throw new Error("Invalid cart item ID.");
  }

  const response = await API.delete(
    `/cart/remove/${cartItemId}`
  );

  return response.data;
};


// Clear entire cart.
export const clearCart = async () => {
  const response = await API.delete("/cart/clear");
  return response.data;
};
