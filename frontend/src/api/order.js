
import API from "./axios";

// Checkout and place order
export const checkoutOrder = async (shippingAddress) => {
  const response = await API.post("/orders/checkout", {
    shipping_address: shippingAddress,
  });
  return response.data;
};

// Get all logged-in user's orders
export const getMyOrders = async () => {
  const response = await API.get("/orders/my-orders");
  return response.data;
};

// Get a specific order
export const getOrderById = async (orderId) => {
  const response = await API.get(`/orders/${orderId}`);
  return response.data;
};

// Cancel an order
export const cancelOrder = async (orderId) => {
  const response = await API.patch(
    `/orders/${orderId}/cancel`
  );
  return response.data;
};

// Update order status (Admin)
export const updateOrderStatus = async (orderId, newStatus) => {
  const response = await API.patch(
    `/orders/${orderId}/status`,
    { status: newStatus }
  );
  return response.data;
};
