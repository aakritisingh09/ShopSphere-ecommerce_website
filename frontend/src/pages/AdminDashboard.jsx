
import "./AdminDashboard.css";
import { useEffect, useState } from "react";

import { getAdminDashboardStats } from "../api/admin";

import {
  getAllOrders,
  updateOrderStatus,
} from "../api/order";

import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../api/products";

import { logoutUser } from "../api/auth";

import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingBag,
  IndianRupee,
  Clock,
  Truck,
  XCircle,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  ClipboardList,
  Search,
  CheckCircle,
  Plus,
  Edit,
  Trash2,
  X,
  Save,
  Percent,
  Boxes,
  LogOut,
} from "lucide-react";

const STATUSES = [
  "all",
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const emptyProduct = {
  name: "",
  description: "",
  originalPrice: "",
  discount: "0",
  category: "",
  image_url: "",
  stock: "0",
  emoji: "🛍️",
  color: "#ffffff",
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);

  const [error, setError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const [productsError, setProductsError] = useState("");

  const [activeFilter, setActiveFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [productSearch, setProductSearch] = useState("");

  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState(null);

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);

  const [productMessage, setProductMessage] = useState("");

  // FETCH DASHBOARD STATISTICS
  const fetchStats = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAdminDashboardStats();
      setStats(data);
    } catch (err) {
      console.error("Admin dashboard error:", err);

      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  // FETCH ALL CUSTOMER ORDERS
  const fetchOrders = async (filter = activeFilter) => {
    try {
      setOrdersLoading(true);
      setOrdersError("");

      const data = await getAllOrders(
        filter === "all" ? "" : filter
      );

      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Admin orders error:", err);

      setOrdersError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load customer orders."
      );
    } finally {
      setOrdersLoading(false);
    }
  };

  // FETCH PRODUCTS
  const fetchProducts = async () => {
    try {
      setProductsLoading(true);
      setProductsError("");

      const data = await getProducts();

      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Admin products error:", err);

      setProductsError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load products."
      );
    } finally {
      setProductsLoading(false);
    }
  };

  // REFRESH EVERYTHING
  const refreshDashboard = async () => {
    await Promise.all([
      fetchStats(),
      fetchOrders(),
      fetchProducts(),
    ]);
  };

  // INITIAL LOAD
  useEffect(() => {
    fetchStats();
    fetchOrders("all");
    fetchProducts();
  }, []);

  // ADMIN LOGOUT
  const handleLogout = () => {
    logoutUser();
    window.location.href = "/";
  };

  // FILTER ORDERS
  const handleFilterChange = (filter) => {
    setActiveFilter(filter);
    fetchOrders(filter);
  };

  // UPDATE ORDER STATUS
  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      setUpdatingOrderId(orderId);
      setOrdersError("");

      await updateOrderStatus(orderId, newStatus);

      await Promise.all([
        fetchOrders(),
        fetchStats(),
      ]);
    } catch (err) {
      console.error("Order status update error:", err);

      setOrdersError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to update order status."
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // AVAILABLE STATUS TRANSITIONS
  const getAvailableStatuses = (status) => {
    const transitions = {
      pending: ["processing", "cancelled"],
      processing: ["shipped", "cancelled"],
      shipped: ["delivered"],
      delivered: [],
      cancelled: [],
    };

    return transitions[
      String(status || "").trim().toLowerCase()
    ] || [];
  };

  // SEARCH ORDERS
  const filteredOrders = orders.filter((order) => {
    const search = searchTerm.toLowerCase();

    return (
      String(order.id).includes(search) ||
      (order.customer_name || "").toLowerCase().includes(search) ||
      (order.customer_email || "").toLowerCase().includes(search)
    );
  });

  // SEARCH PRODUCTS
  const filteredProducts = products.filter((product) => {
    const search = productSearch.toLowerCase();

    return (
      String(product.id).includes(search) ||
      (product.name || "").toLowerCase().includes(search) ||
      (product.category || "").toLowerCase().includes(search)
    );
  });

  // FORMAT CURRENCY
  const formatPrice = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });

  // CALCULATE DISCOUNTED PRICE
  const calculateDiscountedPrice = (originalPrice, discount) => {
    const original = Number(originalPrice);
    const percentage = Number(discount);

    if (
      !Number.isFinite(original) ||
      !Number.isFinite(percentage)
    ) {
      return 0;
    }

    return Number(
      (original - (original * percentage) / 100).toFixed(2)
    );
  };

  // OPEN ADD PRODUCT FORM
  const openAddProduct = () => {
    setEditingProductId(null);
    setProductForm({ ...emptyProduct });
    setProductMessage("");
    setProductsError("");
    setShowProductForm(true);
  };

  // OPEN EDIT PRODUCT FORM
  const openEditProduct = (product) => {
    const originalPrice = Number(
      product.old_price || product.price || 0
    );

    const currentPrice = Number(product.price || 0);

    // Calculate discount from old_price and current price.
    // Use discount_percent as a fallback if available.
    let discount = 0;

    if (product.old_price && originalPrice > 0) {
      discount =
        Math.round(
          ((originalPrice - currentPrice) / originalPrice) * 10000
        ) / 100;
    } else if (product.discount_percent !== undefined) {
      discount = Number(product.discount_percent) || 0;
    }

    setEditingProductId(product.id);

    setProductForm({
      name: product.name || "",
      description: product.description || "",
      originalPrice: String(originalPrice),
      discount: String(discount),
      category: product.category || "",
      image_url: product.image_url || "",
      stock: String(product.stock ?? 0),
      emoji: product.emoji || "🛍️",
      color: product.color || "#ffffff",
    });

    setProductMessage("");
    setProductsError("");
    setShowProductForm(true);
  };

  // HANDLE FORM INPUTS
  const handleProductInput = (event) => {
    const { name, value } = event.target;

    setProductForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // CLOSE PRODUCT FORM
  const closeProductForm = () => {
    if (savingProduct) return;

    setShowProductForm(false);
    setEditingProductId(null);
    setProductForm({ ...emptyProduct });
  };

  // CREATE OR UPDATE PRODUCT
  const handleProductSubmit = async (event) => {
    event.preventDefault();

    try {
      setSavingProduct(true);
      setProductsError("");
      setProductMessage("");

      const originalPrice = Number(productForm.originalPrice);
      const discount = Number(productForm.discount);
      const stock = Number(productForm.stock);

      if (!productForm.name.trim()) {
        throw new Error("Product name is required.");
      }

      if (!productForm.category.trim()) {
        throw new Error("Product category is required.");
      }

      if (
        !Number.isFinite(originalPrice) ||
        originalPrice <= 0
      ) {
        throw new Error("Enter a valid original price.");
      }

      if (
        !Number.isFinite(discount) ||
        discount < 0 ||
        discount >= 100
      ) {
        throw new Error("Discount must be between 0% and 99.99%.");
      }

      if (
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        throw new Error("Stock must be a non-negative whole number.");
      }

      // Backend calculates the selling price from original price
      // and discount_percent.
      const payload = {
        name: productForm.name.trim(),
        description: productForm.description.trim() || null,
        price: originalPrice,
        discount_percent: discount,
        category: productForm.category.trim(),
        image_url: productForm.image_url.trim() || null,
        stock,
        emoji: productForm.emoji.trim() || "🛍️",
        color: productForm.color,
      };

      if (editingProductId !== null) {
        await updateProduct(editingProductId, payload);
        setProductMessage("Product updated successfully.");
      } else {
        await createProduct(payload);
        setProductMessage("Product added successfully.");
      }

      setShowProductForm(false);
      setEditingProductId(null);
      setProductForm({ ...emptyProduct });

      await Promise.all([
        fetchProducts(),
        fetchStats(),
      ]);
    } catch (err) {
      console.error("Product save error:", err);

      setProductsError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to save product."
      );
    } finally {
      setSavingProduct(false);
    }
  };

  // DELETE PRODUCT
  const handleDeleteProduct = async (product) => {
    try {
      setDeletingProductId(product.id);
      setProductsError("");
      setProductMessage("");

      await deleteProduct(product.id);

      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id)
      );

      setProductMessage(
        `"${product.name}" has been successfully deleted.`
      );

      await fetchStats();
    } catch (err) {
      console.error("Product delete error:", err);

      setProductsError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to delete product."
      );
    } finally {
      setDeletingProductId(null);
    }
  };

  // DASHBOARD STATISTIC CARDS
  const cards = [
    {
      title: "Total Users",
      value: stats?.total_users ?? 0,
      icon: Users,
      color: "#2563eb",
      background: "#dbeafe",
    },
    {
      title: "Total Products",
      value: stats?.total_products ?? 0,
      icon: Package,
      color: "#7c3aed",
      background: "#ede9fe",
    },
    {
      title: "Total Orders",
      value: stats?.total_orders ?? 0,
      icon: ShoppingBag,
      color: "#0891b2",
      background: "#cffafe",
    },
    {
      title: "Total Revenue",
      value: `₹${formatPrice(stats?.total_revenue ?? 0)}`,
      icon: IndianRupee,
      color: "#059669",
      background: "#d1fae5",
    },
    {
      title: "Pending Orders",
      value: stats?.pending_orders ?? 0,
      icon: Clock,
      color: "#d97706",
      background: "#fef3c7",
    },
    {
      title: "Delivered Orders",
      value: stats?.delivered_orders ?? 0,
      icon: Truck,
      color: "#16a34a",
      background: "#dcfce7",
    },
    {
      title: "Cancelled Orders",
      value: stats?.cancelled_orders ?? 0,
      icon: XCircle,
      color: "#dc2626",
      background: "#fee2e2",
    },
  ];

  return (
    <div className="admin-dashboard">

      {/* DASHBOARD HEADER */}
      <div className="admin-dashboard-header">
        <div>
          <h1>
            <LayoutDashboard size={28} />
            Admin Dashboard
          </h1>

          <p>
            Welcome to your ShopSphere administration panel.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="admin-refresh-btn"
            onClick={refreshDashboard}
            disabled={loading || ordersLoading || productsLoading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            type="button"
            className="admin-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>

      {/* DASHBOARD LOADING */}
      {loading && (
        <div className="admin-message">
          Loading dashboard statistics...
        </div>
      )}

      {/* DASHBOARD ERROR */}
      {error && (
        <div className="admin-error">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {/* STATISTICS */}
      {!loading && !error && stats && (
        <>
          <div className="admin-welcome-card">
            <div>
              <ShieldCheck size={30} />

              <div>
                <h2>ShopSphere Admin Panel</h2>
                <p>Manage your store from one place.</p>
              </div>
            </div>
          </div>

          <div className="admin-stats-grid">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  className="admin-stat-card"
                  key={card.title}
                >
                  <div
                    className="admin-stat-icon"
                    style={{
                      color: card.color,
                      background: card.background,
                    }}
                  >
                    <Icon size={25} />
                  </div>

                  <div>
                    <p>{card.title}</p>
                    <h2>{card.value}</h2>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* PRODUCT MANAGEMENT */}
      <section className="admin-products-section">

        <div className="admin-products-header">
          <div>
            <h2>
              <Package size={23} />
              Product Management
            </h2>

            <p>
              Add products, update prices, manage discounts and stock.
            </p>
          </div>

          <button
            type="button"
            className="admin-add-product-btn"
            onClick={openAddProduct}
          >
            <Plus size={18} />
            Add Product
          </button>
        </div>

        {/* PRODUCT SUCCESS MESSAGE */}
        {productMessage && (
          <div className="admin-success">
            <CheckCircle size={18} />
            {productMessage}
          </div>
        )}

        {/* PRODUCT ERROR MESSAGE */}
        {productsError && (
          <div className="admin-error">
            <AlertCircle size={20} />
            {productsError}
          </div>
        )}

        {/* PRODUCT SEARCH */}
        <div className="admin-products-toolbar">
          <div className="admin-search-box">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search product name, category or ID..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
            />
          </div>

          <span className="admin-product-count">
            {filteredProducts.length} products
          </span>
        </div>

        {/* ADD / EDIT PRODUCT FORM */}
        {showProductForm && (
          <div className="admin-product-form-card">

            <div className="admin-product-form-header">
              <h3>
                {editingProductId !== null ? (
                  <>
                    <Edit size={19} />
                    Edit Product
                  </>
                ) : (
                  <>
                    <Plus size={19} />
                    Add New Product
                  </>
                )}
              </h3>

              <button
                type="button"
                className="admin-close-form-btn"
                onClick={closeProductForm}
                disabled={savingProduct}
                aria-label="Close product form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleProductSubmit}>
              <div className="admin-product-form-grid">

                <div className="admin-form-group">
                  <label>Product Name *</label>
                  <input
                    name="name"
                    value={productForm.name}
                    onChange={handleProductInput}
                    placeholder="Enter product name"
                    minLength={2}
                    maxLength={150}
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Category *</label>
                  <input
                    name="category"
                    value={productForm.category}
                    onChange={handleProductInput}
                    placeholder="e.g. Electronics"
                    maxLength={100}
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Original Price (₹) *</label>
                  <input
                    type="number"
                    name="originalPrice"
                    value={productForm.originalPrice}
                    onChange={handleProductInput}
                    placeholder="Enter original price"
                    min="0.01"
                    step="0.01"
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>
                    <Percent size={15} />
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    name="discount"
                    value={productForm.discount}
                    onChange={handleProductInput}
                    placeholder="0"
                    min="0"
                    max="99.99"
                    step="0.01"
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Selling Price (₹)</label>
                  <input
                    value={
                      productForm.originalPrice &&
                      Number(productForm.originalPrice) > 0
                        ? formatPrice(
                            calculateDiscountedPrice(
                              productForm.originalPrice,
                              productForm.discount
                            )
                          )
                        : "0"
                    }
                    readOnly
                  />
                </div>

                <div className="admin-form-group">
                  <label>
                    <Boxes size={15} />
                    Available Stock *
                  </label>
                  <input
                    type="number"
                    name="stock"
                    value={productForm.stock}
                    onChange={handleProductInput}
                    min="0"
                    step="1"
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Product Emoji</label>
                  <input
                    name="emoji"
                    value={productForm.emoji}
                    onChange={handleProductInput}
                    placeholder="🛍️"
                    maxLength={30}
                  />
                </div>

                <div className="admin-form-group">
                  <label>Product Background Color</label>
                  <input
                    type="color"
                    name="color"
                    value={productForm.color}
                    onChange={handleProductInput}
                  />
                </div>

                <div className="admin-form-group admin-form-full">
                  <label>Image URL</label>
                  <input
                    type="url"
                    name="image_url"
                    value={productForm.image_url}
                    onChange={handleProductInput}
                    placeholder="https://example.com/product-image.jpg"
                  />
                </div>

                <div className="admin-form-group admin-form-full">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={productForm.description}
                    onChange={handleProductInput}
                    placeholder="Enter product description"
                    rows="4"
                    maxLength={2000}
                  />
                </div>

              </div>

              {/* LIVE PRICE PREVIEW */}
              <div className="admin-price-preview">
                <div>
                  <span>Original Price</span>
                  <strong>
                    ₹{formatPrice(productForm.originalPrice)}
                  </strong>
                </div>

                <div>
                  <span>Discount</span>
                  <strong>
                    {Number(productForm.discount || 0)}%
                  </strong>
                </div>

                <div>
                  <span>Final Selling Price</span>
                  <strong>
                    ₹{formatPrice(
                      calculateDiscountedPrice(
                        productForm.originalPrice,
                        productForm.discount
                      )
                    )}
                  </strong>
                </div>
              </div>

              {/* FORM ACTIONS */}
              <div className="admin-product-form-actions">
                <button
                  type="button"
                  className="admin-cancel-btn"
                  onClick={closeProductForm}
                  disabled={savingProduct}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-save-product-btn"
                  disabled={savingProduct}
                >
                  <Save size={17} />

                  {savingProduct
                    ? "Saving..."
                    : editingProductId !== null
                      ? "Update Product"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* PRODUCTS TABLE */}
        {productsLoading ? (
          <div className="admin-message">
            Loading products...
          </div>
        ) : (
          <div className="admin-products-table-wrapper">
            <table className="admin-products-table">

              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Original Price</th>
                  <th>Selling Price</th>
                  <th>Discount</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="admin-empty">
                      No products found.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => {
                    const originalPrice = Number(
                      product.old_price || product.price || 0
                    );

                    const sellingPrice = Number(
                      product.price || 0
                    );

                    const discount =
                      product.old_price && originalPrice > 0
                        ? (
                            ((originalPrice - sellingPrice) /
                              originalPrice) *
                            100
                          ).toFixed(2)
                        : Number(product.discount_percent || 0).toFixed(2);

                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="admin-product-name">
                            <span
                              className="admin-product-emoji"
                              style={{
                                background: product.color || "#f5f5f4",
                              }}
                            >
                              {product.emoji || "🛍️"}
                            </span>

                            <div>
                              <strong>{product.name}</strong>
                              <small>#{product.id}</small>
                            </div>
                          </div>
                        </td>

                        <td>{product.category}</td>

                        <td>
                          ₹{formatPrice(originalPrice)}
                        </td>

                        <td>
                          <strong>
                            ₹{formatPrice(sellingPrice)}
                          </strong>
                        </td>

                        <td>
                          {Number(discount) > 0 ? (
                            <span className="admin-discount-badge">
                              {discount}% OFF
                            </span>
                          ) : (
                            <span className="admin-no-discount">
                              No discount
                            </span>
                          )}
                        </td>

                        <td>
                          <span
                            className={
                              Number(product.stock) > 0
                                ? "admin-stock-available"
                                : "admin-stock-empty"
                            }
                          >
                            {product.stock ?? 0}
                          </span>
                        </td>

                        <td>
                          <div className="admin-product-actions">
                            <button
                              type="button"
                              className="admin-edit-product-btn"
                              onClick={() => openEditProduct(product)}
                              title="Edit product"
                            >
                              <Edit size={16} />
                            </button>

                            <button
                              type="button"
                              className="admin-delete-product-btn"
                              onClick={() => handleDeleteProduct(product)}
                              disabled={
                                deletingProductId === product.id
                              }
                              title="Delete product"
                            >
                              {deletingProductId === product.id ? (
                                <RefreshCw size={16} />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>

            </table>
          </div>
        )}
      </section>

      {/* ORDER MANAGEMENT */}
      <section className="admin-orders-section">

        <div className="admin-orders-header">
          <div>
            <h2>
              <ClipboardList size={23} />
              Customer Orders
            </h2>

            <p>
              View and manage all ShopSphere orders.
            </p>
          </div>
        </div>

        <div className="admin-orders-toolbar">
          <div className="admin-search-box">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search order ID, customer or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* ORDER FILTERS */}
        <div className="admin-order-filters">
          {STATUSES.map((status) => (
            <button
              type="button"
              key={status}
              className={
                activeFilter === status
                  ? "admin-filter-btn active"
                  : "admin-filter-btn"
              }
              onClick={() => handleFilterChange(status)}
            >
              {status === "all"
                ? "All Orders"
                : status.charAt(0).toUpperCase() +
                  status.slice(1)}
            </button>
          ))}
        </div>

        {ordersError && (
          <div className="admin-error">
            <AlertCircle size={20} />
            {ordersError}
          </div>
        )}

        {ordersLoading && (
          <div className="admin-message">
            Loading customer orders...
          </div>
        )}

        {!ordersLoading && !ordersError && (
          <div className="admin-orders-table-wrapper">
            <table className="admin-orders-table">

              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Products</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                  <th>Update Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="admin-empty">
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const availableStatuses =
                      getAvailableStatuses(order.status);

                    return (
                      <tr key={order.id}>

                        <td>
                          <strong>#{order.id}</strong>

                          <small>
                            {order.created_at
                              ? new Date(
                                  order.created_at
                                ).toLocaleDateString("en-IN")
                              : "N/A"}
                          </small>
                        </td>

                        <td>
                          <strong>
                            {order.customer_name || "Customer"}
                          </strong>

                          <small>
                            {order.customer_email || "N/A"}
                          </small>
                        </td>

                        <td>
                          <div className="admin-order-products">
                            {order.items?.map((item, index) => (
                              <div key={item.id || index}>
                                <span>📦</span>
                                {item.product_name} × {item.quantity}
                              </div>
                            ))}
                          </div>
                        </td>

                        <td>
                          <strong>
                            ₹{formatPrice(order.total_amount)}
                          </strong>
                        </td>

                        <td>
                          <span className="admin-payment-status">
                            {order.payment_status || "pending"}
                          </span>

                          <small>
                            {order.payment_method || "N/A"}
                          </small>
                        </td>

                        <td>
                          <span
                            className={`admin-status-badge ${order.status}`}
                          >
                            {order.status}
                          </span>
                        </td>

                        <td>
                          {availableStatuses.length > 0 ? (
                            <select
                              className="admin-status-select"
                              value=""
                              disabled={
                                updatingOrderId === order.id
                              }
                              onChange={(e) => {
                                const newStatus = e.target.value;

                                if (newStatus) {
                                  handleStatusUpdate(
                                    order.id,
                                    newStatus
                                  );
                                }
                              }}
                            >
                              <option value="">
                                {updatingOrderId === order.id
                                  ? "Updating..."
                                  : "Change status"}
                              </option>

                              {availableStatuses.map((status) => (
                                <option
                                  key={status}
                                  value={status}
                                >
                                  {status.charAt(0).toUpperCase() +
                                    status.slice(1)}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="admin-locked-status">
                              <CheckCircle size={15} />
                              Locked
                            </span>
                          )}
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>

            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminDashboard;
