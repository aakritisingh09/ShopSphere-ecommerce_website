
import API from "./axios";


// Checkout and place order.
export const checkoutOrder = async (shippingAddress) => {
  if (
    typeof shippingAddress !== "string" ||
    shippingAddress.trim().length < 10 ||
    shippingAddress.trim().length > 1000
  ) {
    throw new Error(
      "Shipping address must contain between 10 and 1000 characters."
    );
  }

  const response = await API.post("/orders/checkout", {
    shipping_address: shippingAddress.trim(),
  });

  return response.data;
};
// Cancel an order.
export const cancelOrder = async (orderId) => {
  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new Error("Invalid order ID.");
  }

  const response = await API.patch(
    `/orders/${orderId}/cancel`
  );

  return response.data;
};


// Update order status (Admin).
export const updateOrderStatus = async (orderId, newStatus) => {
  const allowedStatuses = [
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ];

  const normalizedStatus = String(newStatus || "")
    .trim()
    .toLowerCase();

  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw new Error("Invalid order ID.");
  }

  if (!allowedStatuses.includes(normalizedStatus)) {
    throw new Error(
      `Invalid order status: ${normalizedStatus || "empty"}.`
    );
  }

  const response = await API.patch(
    `/orders/${orderId}/status`,
    { status: normalizedStatus }
  );

  return response.data;
};

// Get all orders belonging to the logged-in customer.
export const getMyOrders = async () => {
  const response = await API.get("/orders/my-orders");
  return response.data;
};

// Get a specific order belonging to the logged-in customer.
export const getOrderById = async (orderId) => {
  const response = await API.get(`/orders/${orderId}`);
  return response.data;
};

// Admin: fetch all customer orders.
export const getAllOrders = async (orderStatus = "") => {
  const response = await API.get("/orders/admin/all", {
    params: orderStatus ? { order_status: orderStatus } : {},
  });
  return response.data;
};