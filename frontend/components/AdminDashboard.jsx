import { useEffect, useState  } from "react";
import{
    getAllOrders,
    updateOrderStatus,
} from "../src/api/order";

const statuses = [
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
];

const formatPrice =(amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;
function getErrorMessage(error){
    const detail = error?.response?.data?.detail;

    if (typeof detail === "string") return detail;

    return error?.message || "Something went wrong.";

}

export default function AdminDashboard({ currentUser, onBack, notify}) {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState (null);

    async function loadOrders(selectedFilter = filter){
        try{
            setLoading(true);

            const data = await getAllOrders(
                selectedFilter === "all" ? "" : selectedFilter

            );
            setOrders(Array.isArray(data) ? data : []);

        } catch(error){
            console.error("Admin orders error:", error);
            notify(getErrorMessage(error));
        }finally{
            setLoading(false);
        }
    }
    useEffect(() => {
        loadOrders(filter);

    },[filter]);


    async function handleStatusChange(orderId, newStatus){
        try{
            setUpdatingId(orderId);

            await updateOrderStatus(orderId, newStatus);

            await loadOrders(filter);

            notify(`Order #${orderId} updated successfully.`);

        }catch(error){
            console.error("Order status update error:", error);
            notify(getErrorMessage(error));

        }finally{
            setUpdatingId(null);
        }
    }
      const filteredOrders = orders.filter((order) => {
    const term = search.trim().toLowerCase();

    if (!term) return true;

    return (
      String(order.id).includes(term) ||
      String(order.customer_name || "").toLowerCase().includes(term) ||
      String(order.customer_email || "").toLowerCase().includes(term)
    );
  });

  const totalRevenue = orders
    .filter((order) => order.payment_status === "paid")
    .reduce(
      (total, order) => total + Number(order.total_amount || 0),
      0
    );

  if (String(currentUser?.role || "").toLowerCase() !== "admin") {
    return (
      <div className="admin-access-denied">
        <h2>🛡️ Admin access required</h2>
        <p>You are not authorized to access this dashboard.</p>
        <button onClick={onBack}>Back to Shop</button>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <h2>Shop<span>Sphere</span></h2>

        <p className="admin-sidebar-label">ADMIN PANEL</p>

        <button className="admin-menu-active">
          📦 Order Management
        </button>

        <button onClick={onBack}>
          🛍️ Back to Shop
        </button>

        <div className="admin-sidebar-user">
          🛡️ {currentUser.full_name}
          <small>Administrator</small>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <span>SHOPSPHERE ADMINISTRATION</span>
            <h1>Order Management</h1>
            <p>Manage customer orders and delivery status.</p>
          </div>

          <button onClick={() => loadOrders(filter)}>
            ↻ Refresh Orders
          </button>
        </header>

        <section className="admin-stat-grid">
          <div className="admin-stat-card">
            <span>Orders Found</span>
            <strong>{orders.length}</strong>
            <span>📦</span>
          </div>

          <div className="admin-stat-card">
            <span>Pending</span>
            <strong>
              {orders.filter((o) => o.status === "pending").length}
            </strong>
            <span>⏳</span>
          </div>

          <div className="admin-stat-card">
            <span>Shipped</span>
            <strong>
              {orders.filter((o) => o.status === "shipped").length}
            </strong>
            <span>🚚</span>
          </div>

          <div className="admin-stat-card">
            <span>Delivered</span>
            <strong>
              {orders.filter((o) => o.status === "delivered").length}
            </strong>
            <span>✅</span>
          </div>

          <div className="admin-stat-card">
            <span>Paid Order Revenue</span>
            <strong>{formatPrice(totalRevenue)}</strong>
            <span>💰</span>
          </div>
        </section>

        <section className="admin-orders-section">
          <div className="admin-orders-heading">
            <div>
              <h2>Customer Orders</h2>
              <p>View orders and update their delivery progress.</p>
            </div>

            <input
              type="search"
              placeholder="Search order ID, customer or email..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="admin-filter-tabs">
            {["all", ...statuses].map((status) => (
              <button
                key={status}
                className={filter === status ? "active" : ""}
                onClick={() => setFilter(status)}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="admin-message">Loading orders...</p>
          ) : filteredOrders.length === 0 ? (
            <p className="admin-message">No orders found.</p>
          ) : (
            <div className="admin-order-list">
              {filteredOrders.map((order) => (
                <article className="admin-order-card" key={order.id}>
                  <div className="admin-order-top">
                    <div>
                      <h3>Order #{order.id}</h3>
                      <p>
                        {order.created_at
                          ? new Date(order.created_at).toLocaleString("en-IN")
                          : "Date unavailable"}
                      </p>
                    </div>

                    <strong>
                      {formatPrice(order.total_amount)}
                    </strong>
                  </div>

                  <div className="admin-customer-info">
                    <p>
                      <strong>Customer:</strong>{" "}
                      {order.customer_name || "Not available"}
                    </p>
                    <p>
                      <strong>Email:</strong>{" "}
                      {order.customer_email || "Not available"}
                    </p>
                    <p>
                      <strong>Payment:</strong>{" "}
                      {order.payment_status || "Not available"}
                    </p>
                    <p>
                      <strong>Method:</strong>{" "}
                      {order.payment_method || "Not available"}
                    </p>
                  </div>

                  <div className="admin-order-items">
                    <strong>Products</strong>

                    {(order.items || []).map((item) => (
                      <p key={item.id}>
                        🛍️ {item.product_name} × {item.quantity}
                      </p>
                    ))}
                  </div>

                  <div className="admin-order-bottom">
                    <span>
                      Current status: <strong>{order.status}</strong>
                    </span>

                    <label>
                      Update status

                      <select
                        value={order.status}
                        disabled={
                          updatingId === order.id ||
                          ["cancelled", "delivered"].includes(order.status)
                        }
                        onChange={(event) =>
                          handleStatusChange(order.id, event.target.value)
                        }
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status.charAt(0).toUpperCase() +
                              status.slice(1)}
                          </option>
                        ))}
                      </select>
                    </label>

                    {updatingId === order.id && (
                      <span>Updating...</span>
                    )}
                  </div>

                  <details className="admin-shipping-details">
                    <summary>View shipping address</summary>
                    <p>{order.shipping_address}</p>
                  </details>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );

}
