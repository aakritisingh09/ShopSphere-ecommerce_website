
import API from "./axios";


// Get wishlist.
export const getWishlist = async () => {
  const response = await API.get("/wishlist/");
  return response.data;
};


// Add product to wishlist.
export const addToWishlist = async (productId) => {
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new Error("Invalid product ID.");
  }

  const response = await API.post(
    `/wishlist/add/${productId}`
  );

  return response.data;
};


// Remove product from wishlist.
export const removeFromWishlist = async (productId) => {
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new Error("Invalid product ID.");
  }

  const response = await API.delete(
    `/wishlist/remove/${productId}`
  );

  return response.data;
};


// Clear wishlist.
export const clearWishlist = async () => {
  const response = await API.delete("/wishlist/clear");
  return response.data;
};
