
import AuthPage from "./AuthPage";
import AdminDashboard from "./pages/AdminDashboard";
import ShopSphereChatbot from "../components/ShopSphereChatbot";
import {
  checkoutOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
} from "./api/order";
import { useMemo, useState, useEffect, useRef } from "react";

import {
  getCurrentUser,
  logoutUser,
  updateProfile,
} from "./api/auth";
import {
  getCart,
  addToCart as addToCartAPI,
  updateCartItem,
  removeCartItem,
} from "./api/cart";
import { getProducts } from "./api/products";
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from "./api/wishlist";

import {
  Search,
  ShoppingBag,
  Heart,
  Menu,
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Star,
  Truck,
  ShieldCheck,
  Headphones,
  UserRound,
  MessageCircle,
} from "lucide-react";

const categories = [
  "All",
  "Men",
  "Women",
  "Kids",
  "GenZ",
  "Electronics",
  "Fashion",
  "Sports",
  "Accessories",
  "Beauty",
  "Home & Living",
];

const categoryMap = {
  ALL: "All",
  MEN: "Men",
  WOMEN: "Women",
  KIDS: "Kids",
  GENZ: "GenZ",
  ELECTRONICS: "Electronics",
  FASHION: "Fashion",
  SPORTS: "Sports",
  ACCESSORIES: "Accessories",
  BEAUTY: "Beauty",
  "HOME & LIVING": "Home & Living",
};

const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

function getErrorMessage(error, fallback) {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail)) {
    const message = detail
      .map((item) => item?.msg)
      .filter(Boolean)
      .join(", ");

    if (message) return message;
  }

  return error?.message || fallback;
}

const getProductVisual = (product) => {
  const name = (product?.name || "").trim().toLowerCase();

  const productVisuals = {
    "wireless headphones": ["🎧", "#e9e5ff"],
    "smart watch pro": ["⌚", "#e1efff"],
    "classic sneakers": ["👟", "#fff0e5"],
    "premium backpack": ["🎒", "#e7f4e9"],
    "modern sunglasses": ["🕶️", "#fce8ee"],
    "luxury perfume": ["🧴", "#f5eddf"],
    "bluetooth speaker": ["🔊", "#e8e9ff"],
    "minimal desk lamp": ["💡", "#fff4dc"],
    "cozy throw blanket": ["🛋️", "#f0f0f0"],
    "fitness tracker band": ["🏃‍♂️", "#e0f7fa"],
    "yoga mat pro": ["🧘‍♀️", "#fce4ec"],
    "kids' play tent": ["🏕️", "#fffde7"],
    "children's storybook": ["📚", "#e8f5e9"],
    "men's casual shirt": ["👕", "#f3e5f5"],
    "women's summer dress": ["👗", "#fff3e0"],
    "genz trendy hoodie": ["🧥", "#e1f5fe"],
    "wireless earbuds": ["🎧", "#fce4ec"],
    "smartphone g12": ["📱", "#e8f5e9"],
    "gaming laptop x": ["💻", "#f3e5f5"],
    "4k ultra hd tv": ["📺", "#fff3e0"],
    "smart home hub": ["🏠", "#e1f5fe"],
    "wireless charging pad": ["🔌", "#fce4ec"],
    "noise-canceling headphones": ["🎧", "#e8f5e9"],
    "smart thermostat": ["🌡️", "#f3e5f5"],
  };

  const visual = productVisuals[name];

  if (visual) {
    return {
      emoji: visual[0],
      color: visual[1],
    };
  }

  return {
    emoji: product?.emoji || "🛍️",
    color: product?.color || "#f0edff",
  };
};

function getOrderProgress(status) {
  const steps = ["pending", "processing", "shipped", "delivered"];
  const currentStatus = String(status || "").toLowerCase();

  if (currentStatus === "cancelled") {
    return {
      steps,
      currentIndex: -1,
      cancelled: true,
    };
  }

  return {
    steps,
    currentIndex: steps.indexOf(currentStatus),
    cancelled: false,
  };
}

function OrderTimeline({ status }) {
  const progress = getOrderProgress(status);

  if (progress.cancelled) {
    return (
      <div className="order-cancelled">
        <strong>Order Cancelled</strong>
        <p>This order has been cancelled.</p>
      </div>
    );
  }

  return (
    <div className="order-timeline">
      {progress.steps.map((step, index) => (
        <div
          className={
            index <= progress.currentIndex
              ? "order-step completed"
              : "order-step"
          }
          key={step}
        >
          <span className="order-step-dot">
            {index <= progress.currentIndex ? "✓" : index + 1}
          </span>

          <span>
            {step.charAt(0).toUpperCase() + step.slice(1)}
          </span>
        </div>
      ))}
    </div>
  );
}
function isAdminPath(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";

  return (
    path === "/admin" ||
    path === "/admin/login" ||
    path === "/admin/dashboard"
  );
}


function App() {
  const searchInputRef = useRef(null);
  const productModalRef = useRef(null);

  // SEARCH AND CATEGORY
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  // PRODUCTS — MUST BE DECLARED BEFORE filteredProducts
  const [products, setProducts] = useState([]);

  // FILTER PRODUCTS BY SEARCH AND CATEGORY
  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const selectedCategory = category.trim().toLowerCase();

    return products.filter((product) => {
      const productCategory = String(
        product.category || ""
      ).trim().toLowerCase();

      const matchesCategory =
        selectedCategory === "all" ||
        productCategory === selectedCategory;

      const matchesSearch =
        !normalizedSearch ||
        [
          product.name,
          product.category,
          product.description,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(normalizedSearch)
        );

      return matchesCategory && matchesSearch;
    });
  }, [products, search, category]);

  // CART AND WISHLIST
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  // NOTIFICATION AND AUTHENTICATION
  const [notification, setNotification] = useState("");
  const [activePanel, setActivePanel] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);

  // PAYMENT AND PAGE
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [page, setPage] = useState("shop");

 const [isAdminRoute, setIsAdminRoute] = useState(() =>
  isAdminPath(window.location.pathname)
);

  const [shippingLoading, setShippingLoading] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  // CUSTOMER DASHBOARD NAVIGATION
  const [dashboardSection, setDashboardSection] = useState("dashboard");
  const [pendingDashboardSection, setPendingDashboardSection] = useState("dashboard");

  // PROFILE MANAGEMENT
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    address: "",
  });

  // PRODUCT DETAILS AND REVIEWS
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  // CUSTOMER ORDERS AND TRACKING
  const [myOrders, setMyOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetailsLoading, setOrderDetailsLoading] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);

  // WISHLIST
  const [wishlistUpdating, setWishlistUpdating] = useState(false);


 


  // Local review storage.
  const [reviews, setReviews] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("shopsphere_reviews") || "{}"
      );
    } catch {
      return {};
    }
  });

  const [shipping, setShipping] = useState({
    full_name: "",
    email: "",
    phone: "",
    house: "",
    street: "",
    landmark: "",
    city: "",
    state: "",
    pincode: "",
    instructions: "",
  });

  function notify(message) {
    setNotification("");
    setTimeout(() => setNotification(message), 0);
  }

  // CUSTOMER DASHBOARD NAVIGATION
  function openCustomerDashboard(section = "dashboard") {
    if (!currentUser) {
      setPendingDashboardSection(section);
      setActivePanel("profile");
      return;
    }

    setDashboardSection(section);
    setPendingDashboardSection("dashboard");
    setActivePanel("");
    setPage("customer-dashboard");

    if (section === "cart") {
      loadBackendCart();
    }

    if (section === "wishlist") {
      loadBackendWishlist();
    }

    if (section === "orders" || section === "tracking") {
      loadMyOrders();
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // PROFILE
  const handleEditProfile = () => {
    setProfileForm({
      full_name: currentUser?.full_name || "",
      email: currentUser?.email || "",
      phone: currentUser?.phone || "",
      address: currentUser?.address || "",
    });

    setIsEditingProfile(true);
  };

  const handleProfileChange = (event) => {
    const { name, value } = event.target;

    setProfileForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleProfileUpdate = async (event) => {
    event.preventDefault();

    if (!profileForm.full_name.trim()) {
      notify("Please enter your full name.");
      return;
    }

    if (!profileForm.email.trim()) {
      notify("Please enter your email.");
      return;
    }

    try {
      setProfileLoading(true);

      const updatedUser = await updateProfile({
        full_name: profileForm.full_name.trim(),
        email: profileForm.email.trim(),
        phone: profileForm.phone.trim(),
        address: profileForm.address.trim(),
      });

      const normalizedUser =
        updatedUser?.user ?? updatedUser?.data ?? updatedUser;

      if (!normalizedUser || !normalizedUser.id) {
        throw new Error(
          "Profile update succeeded but the server returned invalid user data."
        );
      }

      setCurrentUser(normalizedUser);
      setIsEditingProfile(false);

      notify("Profile updated successfully!");
    } catch (error) {
      console.error("Profile update error:", error);

      notify(
        getErrorMessage(
          error,
          "Unable to update profile. Please try again."
        )
      );
    } finally {
      setProfileLoading(false);
    }
  };

  // PRODUCT RECOMMENDATIONS
  const getRecommendations = (product) => {
    if (!product) return [];

    return products
      .filter(
        (item) =>
          Number(item.id) !== Number(product.id) &&
          item.category === product.category
      )
      .slice(0, 4);
  };
  // ADMIN PANEL ROUTE
  useEffect(() => {
  const handleLocationChange = () => {
    setIsAdminRoute(
      isAdminPath(window.location.pathname)
    );
  };

  window.addEventListener("popstate", handleLocationChange);

  return () => {
    window.removeEventListener(
      "popstate",
      handleLocationChange
    );
  };
}, []);

  // PRODUCT MODAL SCROLL
  useEffect(() => {
    if (selectedProduct && productModalRef.current) {
      productModalRef.current.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  }, [selectedProduct]);

  // SAVE REVIEWS
  useEffect(() => {
    try {
      localStorage.setItem(
        "shopsphere_reviews",
        JSON.stringify(reviews)
      );
    } catch {
      // Ignore storage errors.
    }
  }, [reviews]);

  // NOTIFICATION AUTO DISMISS
  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => {
      setNotification("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [notification]);

  // LOCK BODY SCROLL
  useEffect(() => {
    const isOpen = Boolean(selectedProduct || activePanel);

    document.body.style.overflow = isOpen ? "hidden" : "";

    function onKeyDown(event) {
      if (event.key === "Escape") {
        setSelectedProduct(null);
        setActivePanel("");
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [selectedProduct, activePanel]);

    // LOAD PRODUCTS
    async function loadProducts() {
      try {
        console.log("Fetching products...");

        const response = await getProducts();

        console.log("Products API response:", response);

        const data = Array.isArray(response)
          ? response
          : Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.products)
          ? response.products
          : Array.isArray(response?.items)
          ? response.items
          : Array.isArray(response?.data?.products)
          ? response.data.products
          : Array.isArray(response?.data?.items)
          ? response.data.items
          : [];

        const mappedProducts = data.map((product) => {
          const visual = getProductVisual(product);

          return {
            ...product,
            id: product.id,
            name: product.name || product.title || "Product",
            category: product.category || "Other",
            description: product.description || "",
            price: Number(product.price || 0),
            oldPrice: Number(
              product.old_price ??
                product.oldPrice ??
                product.price ??
                0
            ),
            rating: Number(product.rating || 4.5),
            emoji: product.emoji || visual.emoji,
            color: product.color || visual.color,
            stock: Number(product.stock ?? 0),
          };
        });

        setProducts(mappedProducts);
      } catch (error) {
        console.error("PRODUCT LOADING ERROR:", error);
        console.error("API error response:", error?.response?.data);

        setProducts([]);

        notify(
          getErrorMessage(
            error,
            "Unable to load products. Check backend connection."
          )
        );
      }
    }

    // LOAD BACKEND CART
    async function loadBackendCart() {
      try {
        const response = await getCart();

        const cartItems = Array.isArray(response)
          ? response
          : Array.isArray(response?.items)
          ? response.items
          : Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.items)
          ? response.data.items
          : [];

        let catalog = products;

        const needsStockLookup = cartItems.some(
          (item) =>
            item.product?.stock == null &&
            item.stock == null
        );

        if (needsStockLookup) {
          try {
            const productsResponse = await getProducts();

            catalog = Array.isArray(productsResponse)
              ? productsResponse
              : Array.isArray(productsResponse?.data)
              ? productsResponse.data
              : Array.isArray(productsResponse?.products)
              ? productsResponse.products
              : Array.isArray(productsResponse?.items)
              ? productsResponse.items
              : catalog;
          } catch (error) {
            console.error("Could not fetch product stock:", error);
          }
        }

        const items = cartItems.map((item) => {
          const product = item.product || {};

          const productId = Number(
            product.id ?? item.product_id
          );

          const catalogProduct = catalog.find(
            (productItem) =>
              Number(productItem.id) === productId
          );

          const mergedProduct = {
            ...catalogProduct,
            ...product,
          };

          const visual = getProductVisual(mergedProduct);

          const availableStock =
            product.stock ??
            catalogProduct?.stock ??
            item.stock ??
            0;

          const price = Number(
            product.price ??
              catalogProduct?.price ??
              0
          );

          const quantity = Number(item.quantity || 0);

          return {
            id: productId,
            cartItemId: item.id,

            name:
              product.name ||
              catalogProduct?.name ||
              "Product",

            category:
              product.category ||
              catalogProduct?.category ||
              "Other",

            description:
              product.description ||
              catalogProduct?.description ||
              "",

            price,

            oldPrice: Number(
              product.old_price ??
                product.oldPrice ??
                catalogProduct?.oldPrice ??
                price
            ),

            rating: Number(
              product.rating ??
                catalogProduct?.rating ??
                4.5
            ),

            quantity,
            stock: Number(availableStock),

            emoji:
              product.emoji ||
              catalogProduct?.emoji ||
              visual.emoji,

            color:
              product.color ||
              catalogProduct?.color ||
              visual.color,

            subtotal: Number(
              item.subtotal ?? price * quantity
            ),
          };
        });

        setCart(items);
      } catch (error) {
        console.error("Cart loading failed:", error);
        notify("Unable to load your cart. Please try again.");
      }
    }

  // LOAD WISHLIST
  async function loadBackendWishlist() {
    try {
      const response = await getWishlist();

      const items = Array.isArray(response)
        ? response
        : Array.isArray(response?.items)
        ? response.items
        : Array.isArray(response?.data?.items)
        ? response.data.items
        : [];

      const productIds = items
        .map(
          (item) =>
            item.product?.id ?? item.product_id
        )
        .filter(
          (id) => id !== undefined && id !== null
        )
        .map(Number);

      setWishlist([...new Set(productIds)]);
    } catch (error) {
      console.error("Wishlist loading failed:", error);
      setWishlist([]);
    }
  }

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // CUSTOMER ORDER TRACKING
  async function loadMyOrders(showLoader = true) {
    if (!currentUser) {
      setMyOrders([]);
      return;
    }

    try {
      if (showLoader) {
        setOrdersLoading(true);
      }

      const response = await getMyOrders();

      const orders = Array.isArray(response)
        ? response
        : Array.isArray(response?.items)
        ? response.items
        : Array.isArray(response?.orders)
        ? response.orders
        : Array.isArray(response?.data)
        ? response.data
        : [];

      setMyOrders(orders);

      if (selectedOrder?.id) {
        const latestSelectedOrder = await getOrderById(
          selectedOrder.id
        );

        setSelectedOrder(latestSelectedOrder);
      }
    } catch (error) {
      console.error(
        "Unable to load customer orders:",
        error
      );

      if (showLoader) {
        notify(
          getErrorMessage(
            error,
            "Unable to load your orders."
          )
        );
      }
    } finally {
      if (showLoader) {
        setOrdersLoading(false);
      }
    }
  }

  useEffect(() => {
    if (!currentUser) {
      setMyOrders([]);
      setSelectedOrder(null);
      return;
    }

    loadMyOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  // REFRESH ORDER STATUS EVERY 10 SECONDS WHILE VIEWING ORDERS
  useEffect(() => {
    const isViewingOrders =
      page === "customer-dashboard" &&
      ["orders", "tracking"].includes(dashboardSection);

    const isViewingOrderPanel =
      activePanel === "orders";

    if (
      !currentUser ||
      (!isViewingOrders && !isViewingOrderPanel)
    ) {
      return;
    }

    const interval = setInterval(() => {
      loadMyOrders(false);
    }, 10000);

    return () => clearInterval(interval);
  }, [
    currentUser,
    page,
    dashboardSection,
    activePanel,
    selectedOrder?.id,
  ]);

  // OPEN ORDER DETAILS
  async function handleTrackOrder(orderId) {
    try {
      setOrderDetailsLoading(true);
      setSelectedOrder(null);

      const order = await getOrderById(orderId);

      setSelectedOrder(order);
    } catch (error) {
      console.error("Order tracking failed:", error);

      notify(
        getErrorMessage(
          error,
          "Unable to load order details."
        )
      );
    } finally {
      setOrderDetailsLoading(false);
    }
  }

  // CANCEL CUSTOMER ORDER
  async function handleCancelOrder(orderId) {
    if (
      !window.confirm(
        "Are you sure you want to cancel this order?"
      )
    ) {
      return;
    }

    try {
      setCancellingOrderId(orderId);

      await cancelOrder(orderId);

      await loadMyOrders();

      if (selectedOrder?.id === orderId) {
        const updatedOrder = await getOrderById(orderId);
        setSelectedOrder(updatedOrder);
      }

      notify("Order cancellation request completed.");
    } catch (error) {
      console.error("Order cancellation failed:", error);

      notify(
        getErrorMessage(
          error,
          "Unable to cancel this order."
        )
      );
    } finally {
      setCancellingOrderId(null);
    }
  }

  // RESTORE SESSION
  useEffect(() => {
  async function restoreSession() {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setAuthLoading(false);
      return;
    }

    try {
      const user = await getCurrentUser();

      const role = String(user?.role || "")
        .trim()
        .toLowerCase();

      if (role !== "admin" && role !== "user") {
        logoutUser();
        setCurrentUser(null);
        return;
      }

      setCurrentUser(user);

      if (role === "admin") {
        window.history.replaceState(
          {},
          "",
          "/admin/dashboard"
        );

        setIsAdminRoute(true);
        return;
      }

      if (isAdminPath(window.location.pathname)) {
        window.history.replaceState({}, "", "/");
        setIsAdminRoute(false);
      }

      await Promise.all([
        loadBackendCart(),
        loadBackendWishlist(),
      ]);
    } catch (error) {
      console.error("Session restoration failed:", error);

      logoutUser();
      setCurrentUser(null);
      setCart([]);
      setWishlist([]);
      setMyOrders([]);
      setSelectedOrder(null);
    } finally {
      setAuthLoading(false);
    }
  }

  restoreSession();

  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);
  
  
  // SEPARATE ADMIN DASHBOARD
    // SEPARATE ADMIN DASHBOARD
  if (isAdminRoute) {
    if (authLoading) {
      return <div className="admin-loading">Loading admin dashboard...</div>;
    }

    if (!currentUser) {
      return (
        <AuthPage
          isAdminLogin={true}
          onAuthenticated={async () => {
            try {
              const verifiedUser = await getCurrentUser();
              const role = String(verifiedUser?.role || "")
                .trim()
                .toLowerCase();

              if (role !== "admin") {
                logoutUser();
                setCurrentUser(null);
                notify("This account does not have admin access.");
                return;
              }

              setCurrentUser(verifiedUser);
              window.history.replaceState({}, "", "/admin/dashboard");
              setIsAdminRoute(true);
            } catch (error) {
              console.error("Admin verification failed:", error);
              logoutUser();
              setCurrentUser(null);
              notify("Admin verification failed. Please login again.");
            }
          }}
        />
      );
    }

    if (String(currentUser?.role || "").trim().toLowerCase() !== "admin") {
      return (
        <div className="admin-access-denied">
          <h1>Access Denied</h1>
          <p>You do not have permission to access the Admin Dashboard.</p>
          <button
            type="button"
            onClick={() => {
              window.history.replaceState({}, "", "/");
              setIsAdminRoute(false);
              setPage("shop");
            }}
          >
            Back to Shop
          </button>
        </div>
      );
    }

    return <AdminDashboard />;
  }


  // CART CALCULATIONS
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) =>
      total + item.price * item.quantity,
    0
  );

  const hasOutOfStockItems = cart.some(
    (item) =>
      item.stock <= 0 ||
      item.quantity > item.stock
  );

  // ADD TO CART
  async function addToCart(product) {
    if (!currentUser) {
      notify(
        "Please login before adding products to your cart."
      );

      setSelectedProduct(null);
      setActivePanel("profile");
      return;
    }

    if (!product.id) {
      notify(
        "This product does not have a valid database ID."
      );
      return;
    }

    if (product.stock <= 0) {
      notify(
        "Sorry! This product is currently out of stock."
      );
      return;
    }

    try {
      await addToCartAPI(product.id, 1);

      await loadBackendCart();

      notify("Product added to your bag successfully!");

      setSelectedProduct(null);
      setActivePanel("cart");
    } catch (error) {
      console.error("Add to cart error:", error);

      notify(
        getErrorMessage(
          error,
          "Could not add product to cart."
        )
      );
    }
  }

  // CHANGE CART QUANTITY
  async function changeQuantity(cartItemId, amount) {
    const item = cart.find(
      (product) =>
        product.cartItemId === cartItemId
    );

    if (!item) return;

    const newQuantity = item.quantity + amount;

    try {
      if (newQuantity <= 0) {
        await removeCartItem(cartItemId);
      } else {
        if (newQuantity > item.stock) {
          notify("Sorry! No more stock available.");
          return;
        }

        await updateCartItem(
          cartItemId,
          newQuantity
        );
      }

      await loadBackendCart();
    } catch (error) {
      console.error("Cart update error:", error);

      notify(
        getErrorMessage(
          error,
          "Could not update your cart."
        )
      );
    }
  }

  // REMOVE CART ITEM
  async function handleRemoveCartItem(cartItemId) {
    try {
      await removeCartItem(cartItemId);

      await loadBackendCart();

      notify("Product removed from cart.");
    } catch (error) {
      console.error("Remove cart item error:", error);

      notify(
        getErrorMessage(
          error,
          "Could not remove this product."
        )
      );
    }
  }

  // WISHLIST
  async function toggleWishlist(rawId) {
    if (!currentUser) {
      notify("Please login to use your wishlist.");
      setActivePanel("profile");
      return;
    }

    const id = Number(rawId);

    if (wishlistUpdating || !id) return;

    const alreadyInWishlist = wishlist.includes(id);

    try {
      setWishlistUpdating(true);

      if (alreadyInWishlist) {
        await removeFromWishlist(id);

        setWishlist((current) =>
          current.filter((item) => item !== id)
        );

        notify("Removed from wishlist.");
      } else {
        await addToWishlist(id);

        setWishlist((current) =>
          current.includes(id)
            ? current
            : [...current, id]
        );

        notify("Added to wishlist.");
      }
    } catch (error) {
      console.error("Wishlist update failed:", error);

      notify(
        getErrorMessage(
          error,
          "Unable to update your wishlist."
        )
      );

      await loadBackendWishlist();
    } finally {
      setWishlistUpdating(false);
    }
  }

  // PRODUCT REVIEWS
  function getProductReviews(productId) {
    return reviews[String(productId)] || [];
  }

  function getProductRating(product) {
    const productReviews = getProductReviews(product.id);

    if (productReviews.length === 0) {
      return {
        rating: Number(product.rating || 0),
        count: 0,
      };
    }

    const total = productReviews.reduce(
      (sum, review) =>
        sum + Number(review.rating),
      0
    );

    return {
      rating: Number(
        (total / productReviews.length).toFixed(1)
      ),
      count: productReviews.length,
    };
  }

  function submitReview(event) {
    event.preventDefault();

    if (!currentUser) {
      notify("Please login to write a review.");

      setSelectedProduct(null);
      setActivePanel("profile");
      return;
    }

    if (!selectedProduct || !reviewText.trim()) {
      notify("Please enter your review.");
      return;
    }

    const newReview = {
      id: Date.now(),
      user: currentUser.full_name || "Customer",
      rating: reviewRating,
      comment: reviewText.trim(),
      date: new Date().toISOString(),
    };

    const key = String(selectedProduct.id);

    setReviews((previous) => ({
      ...previous,
      [key]: [
        newReview,
        ...(previous[key] || []),
      ],
    }));

    setReviewText("");
    setReviewRating(5);

    notify("Thank you! Your review has been added.");
  }

  function deleteReview(productId, reviewId) {
    const key = String(productId);

    setReviews((previous) => ({
      ...previous,
      [key]: (previous[key] || []).filter(
        (review) => review.id !== reviewId
      ),
    }));

    notify("Review deleted.");
  }

  // CHECKOUT
  function handleCheckout() {
    if (!currentUser) {
      notify("Please login before checkout.");
      setActivePanel("profile");
      return;
    }

    if (cart.length === 0) {
      notify("Your cart is empty.");
      return;
    }

    if (hasOutOfStockItems) {
      notify(
        "Some items are out of stock. Please adjust your cart."
      );
      return;
    }

    setActivePanel("");
    setPaymentMethod("cod");
    setPage("shipping");

    window.scrollTo({ top: 0 });

    setShipping((previous) => ({
      ...previous,
      full_name: currentUser.full_name || "",
      email: currentUser.email || "",
    }));
  }

  // LOAD RAZORPAY SCRIPT
  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");

      script.src =
        "https://checkout.razorpay.com/v1/checkout.js";

      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);

      document.body.appendChild(script);
    });

  // PLACE ORDER
  async function handlePlaceOrder(event) {
    event.preventDefault();

    if (shippingLoading) return;

    const requiredFields = [
      "full_name",
      "email",
      "phone",
      "house",
      "street",
      "city",
      "state",
      "pincode",
    ];

    for (const field of requiredFields) {
      if (!String(shipping[field] || "").trim()) {
        notify(
          `Please enter ${field.replace("_", " ")}.`
        );
        return;
      }
    }

    if (
      !/^[6-9]\d{9}$/.test(shipping.phone.trim())
    ) {
      notify(
        "Please enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    if (!/^\d{6}$/.test(shipping.pincode.trim())) {
      notify("Please enter a valid 6-digit PIN code.");
      return;
    }

    if (!cart.length) {
      notify("Your cart is empty.");
      return;
    }

    const address = [
      shipping.full_name.trim(),
      shipping.phone.trim(),
      shipping.house.trim(),
      shipping.street.trim(),
      shipping.landmark.trim(),
      shipping.city.trim(),
      shipping.state.trim(),
      `PIN: ${shipping.pincode.trim()}`,
      shipping.instructions.trim()
        ? `Delivery instructions: ${shipping.instructions.trim()}`
        : "",
    ]
      .filter(Boolean)
      .join(", ");

    setShippingLoading(true);

    try {
      // CASH ON DELIVERY
      if (paymentMethod === "cod") {
        const order = await checkoutOrder(address);

        setPlacedOrder(order);

        await loadBackendCart();

        setPage("confirmation");

        window.scrollTo({ top: 0 });

        return;
      }

      // ONLINE PAYMENT
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error(
          "Unable to load Razorpay Checkout."
        );
      }

      const apiBaseUrl = (
        import.meta.env.VITE_API_URL ||
        "https://shopsphere-ecommerce-website-1-ssiw.onrender.com"
      ).replace(/\/+$/, "");

      // CREATE PAYMENT ORDER
      const createResponse = await fetch(
        `${apiBaseUrl}/payments/create-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem(
              "access_token"
            )}`,
          },
          body: JSON.stringify({
            shipping,
          }),
        }
      );

      const razorpayOrder = await createResponse.json();

      if (!createResponse.ok) {
        throw new Error(
          razorpayOrder.detail ||
            "Could not create payment order."
        );
      }

      if (
        !razorpayOrder.key_id ||
        !razorpayOrder.order_id ||
        !razorpayOrder.amount
      ) {
        throw new Error(
          "Invalid Razorpay order response from backend."
        );
      }

      const options = {
        key: razorpayOrder.key_id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || "INR",
        name: "ShopSphere",
        description: "ShopSphere Order Payment",
        order_id: razorpayOrder.order_id,

        prefill: {
          name: shipping.full_name,
          email: shipping.email,
          contact: shipping.phone,
        },

        theme: {
          color: "#6c4ce4",
        },

        handler: async function (paymentResponse) {
          try {
            const verifyResponse = await fetch(
              `${apiBaseUrl}/payments/verify`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${localStorage.getItem(
                    "access_token"
                  )}`,
                },
                body: JSON.stringify({
                  razorpay_order_id:
                    paymentResponse.razorpay_order_id,

                  razorpay_payment_id:
                    paymentResponse.razorpay_payment_id,

                  razorpay_signature:
                    paymentResponse.razorpay_signature,
                }),
              }
            );

            const verification =
              await verifyResponse.json();

            if (!verifyResponse.ok) {
              throw new Error(
                verification.detail ||
                  "Payment verification failed."
              );
            }

            if (!verification.order) {
              throw new Error(
                "Payment verified, but order details were not returned."
              );
            }

            setPlacedOrder(verification.order);

            await loadBackendCart();

            setPage("confirmation");

            window.scrollTo({ top: 0 });
          } catch (error) {
            console.error(
              "Payment verification error:",
              error
            );

            notify(
              error.message ||
                "Payment verification failed."
            );
          } finally {
            setShippingLoading(false);
          }
        },

        modal: {
          ondismiss: () => {
            setShippingLoading(false);
            notify("Payment was cancelled.");
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response) => {
        setShippingLoading(false);

        notify(
          response.error?.description ||
            "Payment failed. Please try again."
        );
      });

      razorpay.open();
    } catch (error) {
      console.error("Order/payment error:", error);

      notify(
        getErrorMessage(
          error,
          error.message ||
            "Unable to process your order."
        )
      );

      setShippingLoading(false);
    }
  }

  // SCROLL TO PRODUCTS
  function scrollToProducts() {
    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth",
    });

    setMobileMenu(false);
  }

  // PRODUCT DETAILS
  function openProductDetails(product) {
    setSelectedProduct(product);
    setReviewRating(5);
    setReviewText("");
  }

  function closeProductDetails() {
    setSelectedProduct(null);
  }

  // OPEN PRODUCT FROM CART
  function openCartProduct(productId) {
    const product = products.find(
      (item) =>
        Number(item.id) === Number(productId)
    );

    if (!product) {
      notify(
        "Product details are currently unavailable."
      );
      return;
    }

    setActivePanel("");
    setPage("shop");
    openProductDetails(product);
  }

  // SHIPPING PAGE
  if (page === "shipping") {
    const updateShipping = (event) => {
      const { name } = event.target;
      let { value } = event.target;

      if (name === "phone") {
        value = value.replace(/\D/g, "").slice(0, 10);
      } else if (name === "pincode") {
        value = value.replace(/\D/g, "").slice(0, 6);
      }

      setShipping((previous) => ({
        ...previous,
        [name]: value,
      }));
    };

    return (
      <div className="shipping-page">
        <header className="shipping-header">
          <button
            className="shipping-back"
            type="button"
            onClick={() => setPage("shop")}
          >
            ← Back to shop
          </button>

          <a href="#" className="brand">
            <h2>
              Shop<span>Sphere...</span>
            </h2>
          </a>

          <span>Secure Checkout</span>
        </header>

        <div className="shipping-container">
          <div className="shipping-form-section">
            <span className="eyebrow">
              DELIVERY INFORMATION
            </span>

            <h1>Shipping Details</h1>

            <p>
              Where should we deliver your order?
            </p>

            <form onSubmit={handlePlaceOrder}>
              <div className="shipping-grid">
                <label>
                  Full Name *
                  <input
                    name="full_name"
                    value={shipping.full_name}
                    onChange={updateShipping}
                    required
                    maxLength={100}
                  />
                </label>

                <label>
                  Email *
                  <input
                    type="email"
                    name="email"
                    value={shipping.email}
                    onChange={updateShipping}
                    required
                  />
                </label>

                <label>
                  Mobile Number *
                  <input
                    type="tel"
                    inputMode="numeric"
                    name="phone"
                    value={shipping.phone}
                    onChange={updateShipping}
                    required
                    maxLength={10}
                    placeholder="10-digit mobile number"
                  />
                </label>

                <label>
                  House / Flat / Building *
                  <input
                    name="house"
                    value={shipping.house}
                    onChange={updateShipping}
                    required
                  />
                </label>

                <label className="shipping-full">
                  Street / Area *
                  <input
                    name="street"
                    value={shipping.street}
                    onChange={updateShipping}
                    required
                  />
                </label>

                <label>
                  Landmark
                  <input
                    name="landmark"
                    value={shipping.landmark}
                    onChange={updateShipping}
                  />
                </label>

                <label>
                  City *
                  <input
                    name="city"
                    value={shipping.city}
                    onChange={updateShipping}
                    required
                  />
                </label>

                <label>
                  State *
                  <input
                    name="state"
                    value={shipping.state}
                    onChange={updateShipping}
                    required
                  />
                </label>

                <label>
                  PIN Code *
                  <input
                    name="pincode"
                    inputMode="numeric"
                    value={shipping.pincode}
                    onChange={updateShipping}
                    required
                    maxLength={6}
                  />
                </label>

                <label className="shipping-full">
                  Delivery Instructions
                  <textarea
                    name="instructions"
                    value={shipping.instructions}
                    onChange={updateShipping}
                    placeholder="Optional instructions for delivery"
                  />
                </label>
              </div>

              <div className="payment-section">
                <span className="eyebrow">PAYMENT</span>

                <h2>Choose your payment method</h2>

                <label
                  className={`payment-option ${
                    paymentMethod === "online"
                      ? "selected"
                      : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="online"
                    checked={paymentMethod === "online"}
                    onChange={() =>
                      setPaymentMethod("online")
                    }
                  />

                  <span className="payment-option-content">
                    <strong>Pay Online</strong>

                    <small>
                      Secure payment through Razorpay.
                    </small>

                    <small>
                      UPI · Credit Card · Debit Card · Net Banking
                    </small>
                  </span>

                  <strong className="razorpay-brand">
                    Razorpay
                  </strong>
                </label>

                <label
                  className={`payment-option ${
                    paymentMethod === "cod"
                      ? "selected"
                      : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() =>
                      setPaymentMethod("cod")
                    }
                  />

                  <span className="payment-option-content">
                    <strong>Cash on Delivery</strong>
                    <small>
                      Pay when your order arrives.
                    </small>
                  </span>
                </label>
              </div>

              <button
                type="submit"
                className="primary-button shipping-submit"
                disabled={shippingLoading}
              >
                {shippingLoading
                  ? "Placing Order..."
                  : `Place Order · ${formatPrice(cartTotal)}`}
              </button>
            </form>
          </div>

          <aside className="shipping-summary">
            <h2>Order Summary</h2>

            {cart.map((item) => (
              <div
                className="shipping-summary-item"
                key={item.cartItemId}
              >
                <span>
                  {item.name} × {item.quantity}
                </span>

                <strong>
                  {formatPrice(
                    item.price * item.quantity
                  )}
                </strong>
              </div>
            ))}

            <hr />

            <div className="shipping-total">
              <span>Total</span>
              <strong>{formatPrice(cartTotal)}</strong>
            </div>
          </aside>
        </div>

        {notification && (
          <div className="app-notification">
            {notification}
          </div>
        )}
      </div>
    );
  }

  // CUSTOMER DASHBOARD
  if (page === "customer-dashboard" && currentUser) {
    const menuItems = [
      { id: "dashboard", label: "Dashboard", icon: "⌂" },
      { id: "profile", label: "My Profile", icon: "♙" },
      { id: "orders", label: "My Orders", icon: "▤" },
      { id: "tracking", label: "Track Orders", icon: "♧" },
      { id: "wishlist", label: "My Wishlist", icon: "♡" },
      { id: "cart", label: "My Cart", icon: "🛍" },
      { id: "reviews", label: "My Reviews", icon: "☆" },
      { id: "settings", label: "Settings", icon: "⚙" },
    ];

    const deliveredOrders = myOrders.filter(
      (order) =>
        String(order.status).toLowerCase() === "delivered"
    ).length;

    const pendingOrders = myOrders.filter(
      (order) =>
        ["pending", "processing", "shipped"].includes(
          String(order.status).toLowerCase()
        )
    ).length;

    const customerReviews = Object.entries(reviews).flatMap(
      ([productId, items]) =>
        items
          .filter(
            (review) =>
              review.user === currentUser.full_name
          )
          .map((review) => ({
            ...review,
            productName:
              products.find(
                (product) =>
                  String(product.id) === productId
              )?.name || "Product",
          }))
    );

    const selectSection = (section) => {
      setDashboardSection(section);

      if (
        section === "orders" ||
        section === "tracking"
      ) {
        loadMyOrders();
        setSelectedOrder(null);
      }

      if (section === "cart") {
        loadBackendCart();
      }

      if (section === "wishlist") {
        loadBackendWishlist();
      }
    };

    return (
      <div className="customer-dashboard">
        <aside className="customer-sidebar">
          <a href="#home" className="dashboard-brand">
            Shop<span>Sphere...</span>
          </a>

          <div className="sidebar-user">
            <div className="dashboard-avatar">
              {currentUser.full_name
                ?.charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <strong>{currentUser.full_name}</strong>
              <span>My Account</span>
            </div>
          </div>

          <p className="sidebar-label">ACCOUNT MENU</p>

          <nav className="dashboard-navigation">
            {menuItems.map((item) => (
              <button
                key={item.id}
                className={
                  dashboardSection === item.id
                    ? "dashboard-nav-link active"
                    : "dashboard-nav-link"
                }
                onClick={() =>
                  selectSection(item.id)
                }
              >
                <span className="dashboard-nav-icon">
                  {item.icon}
                </span>

                {item.label}

                <span className="dashboard-nav-arrow">
                  ›
                </span>
              </button>
            ))}
          </nav>

          <button
            className="dashboard-back-shop"
            onClick={() => setPage("shop")}
          >
            ← Continue Shopping
          </button>

          <button
            className="dashboard-logout"
            onClick={() => {
              logoutUser();
              setCurrentUser(null);
              setCart([]);
              setWishlist([]);
              setMyOrders([]);
              setSelectedOrder(null);
              setPage("shop");
              setActivePanel("");
              notify("Logged out successfully.");
            }}
          >
            ↪ Logout
          </button>
        </aside>

        <main className="customer-dashboard-main">
          <header className="dashboard-topbar">
            <div>
              <span className="eyebrow">MY ACCOUNT</span>

              <h1>
                {
                  menuItems.find(
                    (item) =>
                      item.id === dashboardSection
                  )?.label
                }
              </h1>
            </div>

            <button
              className="dashboard-shop-button"
              onClick={() => setPage("shop")}
            >
              <ShoppingBag size={18} />
              Shop Now
            </button>
          </header>

          {/* DASHBOARD OVERVIEW */}
          {dashboardSection === "dashboard" && (
            <section className="dashboard-section">
              <div className="dashboard-welcome">
                <div>
                  <span>WELCOME BACK!</span>

                  <h2>
                    Hello, {currentUser.full_name} 👋
                  </h2>

                  <p>
                    Manage your account and keep track
                    of your shopping.
                  </p>
                </div>

                <div className="welcome-decoration">
                  🛍️
                </div>
              </div>

              <div className="dashboard-stats">
                <div className="dashboard-stat-card">
                  <span>Total Orders</span>
                  <strong>{myOrders.length}</strong>
                  <ShoppingBag />
                </div>

                <div className="dashboard-stat-card">
                  <span>Pending Orders</span>
                  <strong>{pendingOrders}</strong>
                  <Truck />
                </div>

                <div className="dashboard-stat-card">
                  <span>Delivered Orders</span>
                  <strong>{deliveredOrders}</strong>
                  <ShieldCheck />
                </div>

                <div className="dashboard-stat-card">
                  <span>Wishlist Items</span>
                  <strong>{wishlist.length}</strong>
                  <Heart />
                </div>
              </div>

              <div className="dashboard-content-card">
                <div className="dashboard-card-heading">
                  <div>
                    <h3>Recent Orders</h3>
                    <p>Your latest shopping activity.</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() =>
                      selectSection("orders")
                    }
                  >
                    View All →
                  </button>
                </div>

                {ordersLoading ? (
                  <p>Loading orders...</p>
                ) : myOrders.length === 0 ? (
                  <div className="dashboard-empty">
                    <ShoppingBag size={35} />
                    <h3>No orders yet</h3>

                    <button
                      className="primary-button"
                      onClick={() => setPage("shop")}
                    >
                      Start Shopping
                    </button>
                  </div>
                ) : (
                  myOrders.slice(0, 5).map((order) => (
                    <div
                      className="dashboard-order-row"
                      key={order.id}
                    >
                      <div>
                        <strong>
                          Order #{order.id}
                        </strong>

                        <span>
                          {order.created_at
                            ? new Date(
                                order.created_at
                              ).toLocaleDateString("en-IN")
                            : "Date unavailable"}
                        </span>
                      </div>

                      <strong>
                        {formatPrice(order.total_amount)}
                      </strong>

                      <span className="order-status">
                        {order.status}
                      </span>

                      <button
                        className="text-button"
                        onClick={() => {
                          setDashboardSection("tracking");
                          handleTrackOrder(order.id);
                        }}
                      >
                        View Details →
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* PROFILE */}
          {dashboardSection === "profile" && (
            <section className="dashboard-section">
              <div className="dashboard-content-card">
                <h2>Personal Information</h2>
                <p>
                  Manage your personal account details.
                </p>

                {!isEditingProfile ? (
                  <>
                    <div className="dashboard-profile-details">
                      <div>
                        <label>Full Name</label>
                        <strong>
                          {currentUser.full_name}
                        </strong>
                      </div>

                      <div>
                        <label>Email</label>
                        <strong>
                          {currentUser.email}
                        </strong>
                      </div>

                      <div>
                        <label>Phone</label>
                        <strong>
                          {currentUser.phone || "Not added"}
                        </strong>
                      </div>

                      <div>
                        <label>Address</label>
                        <strong>
                          {currentUser.address || "Not added"}
                        </strong>
                      </div>
                    </div>

                    <button
                      className="primary-button"
                      onClick={handleEditProfile}
                    >
                      Edit Profile
                    </button>
                  </>
                ) : (
                  <form
                    className="profile-edit-form"
                    onSubmit={handleProfileUpdate}
                  >
                    <label>Full Name</label>

                    <input
                      name="full_name"
                      value={profileForm.full_name}
                      onChange={handleProfileChange}
                      required
                    />

                    <label>Email</label>

                    <input
                      type="email"
                      name="email"
                      value={profileForm.email}
                      onChange={handleProfileChange}
                      required
                    />

                    <label>Phone</label>

                    <input
                      name="phone"
                      value={profileForm.phone}
                      onChange={handleProfileChange}
                    />

                    <label>Address</label>

                    <textarea
                      name="address"
                      value={profileForm.address}
                      onChange={handleProfileChange}
                    />

                    <button
                      className="primary-button"
                      disabled={profileLoading}
                    >
                      {profileLoading
                        ? "Saving..."
                        : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      className="text-button"
                      onClick={() =>
                        setIsEditingProfile(false)
                      }
                    >
                      Cancel
                    </button>
                  </form>
                )}
              </div>
            </section>
          )}

          {/* MY ORDERS */}
          {dashboardSection === "orders" && (
            <section className="dashboard-section">
              <div className="dashboard-content-card">
                <h2>My Orders</h2>

                <p>
                  All your previous and current orders.
                </p>

                {ordersLoading ? (
                  <p>Loading orders...</p>
                ) : myOrders.length === 0 ? (
                  <div className="dashboard-empty">
                    <ShoppingBag size={35} />
                    <h3>No orders found</h3>
                  </div>
                ) : (
                  myOrders.map((order) => (
                    <div
                      className="dashboard-order-row"
                      key={order.id}
                    >
                      <div>
                        <strong>
                          Order #{order.id}
                        </strong>

                        <span>
                          {order.created_at
                            ? new Date(
                                order.created_at
                              ).toLocaleDateString("en-IN")
                            : "Date unavailable"}
                        </span>
                      </div>

                      <strong>
                        {formatPrice(order.total_amount)}
                      </strong>

                      <span className="order-status">
                        {order.status}
                      </span>

                      <button
                        className="text-button"
                        onClick={() => {
                          setDashboardSection("tracking");
                          handleTrackOrder(order.id);
                        }}
                      >
                        Track →
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* TRACK ORDERS */}
          {dashboardSection === "tracking" && (
            <section className="dashboard-section">
              <div className="dashboard-content-card">
                <h2>Track Your Orders</h2>

                {!selectedOrder ? (
                  ordersLoading ? (
                    <p>Loading orders...</p>
                  ) : myOrders.length === 0 ? (
                    <p>
                      No orders available for tracking.
                    </p>
                  ) : (
                    myOrders.map((order) => (
                      <div
                        className="dashboard-order-row"
                        key={order.id}
                      >
                        <strong>
                          Order #{order.id}
                        </strong>

                        <span>{order.status}</span>

                        <button
                          className="text-button"
                          onClick={() =>
                            handleTrackOrder(order.id)
                          }
                        >
                          Track Order →
                        </button>
                      </div>
                    ))
                  )
                ) : (
                  <div className="dashboard-order-detail">
                    <button
                      className="text-button"
                      onClick={() =>
                        setSelectedOrder(null)
                      }
                    >
                      ← All Orders
                    </button>

                    <h3>
                      Order #{selectedOrder.id}
                    </h3>

                    <OrderTimeline
                      status={selectedOrder.status}
                    />

                    <p>
                      <strong>Status:</strong>{" "}
                      {selectedOrder.status}
                    </p>

                    <p>
                      <strong>Payment:</strong>{" "}
                      {selectedOrder.payment_status ||
                        "Not available"}
                    </p>

                    <p>
                      <strong>Address:</strong>{" "}
                      {selectedOrder.shipping_address}
                    </p>

                    {(selectedOrder.items || []).map(
                      (item) => (
                        <div
                          className="dashboard-order-row"
                          key={item.id}
                        >
                          <strong>
                            {item.product_name || "Product"}
                          </strong>

                          <span>
                            Qty: {item.quantity}
                          </span>

                          <strong>
                            {formatPrice(
                              item.subtotal ??
                                item.price * item.quantity
                            )}
                          </strong>
                        </div>
                      )
                    )}

                    <h3>
                      Total:{" "}
                      {formatPrice(
                        selectedOrder.total_amount
                      )}
                    </h3>

                    {["pending", "processing"].includes(
                      String(
                        selectedOrder.status
                      ).toLowerCase()
                    ) && (
                      <button
                        className="cancel-order-button"
                        disabled={
                          cancellingOrderId ===
                          selectedOrder.id
                        }
                        onClick={() =>
                          handleCancelOrder(
                            selectedOrder.id
                          )
                        }
                      >
                        {cancellingOrderId ===
                        selectedOrder.id
                          ? "Cancelling..."
                          : "Cancel Order"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* WISHLIST */}
          {dashboardSection === "wishlist" && (
            <section className="dashboard-section">
              <div className="dashboard-content-card">
                <h2>
                  My Wishlist ({wishlist.length})
                </h2>

                <div className="dashboard-product-grid">
                  {products
                    .filter((product) =>
                      wishlist.includes(
                        Number(product.id)
                      )
                    )
                    .map((product) => (
                      <div
                        className="dashboard-wishlist-item"
                        key={product.id}
                      >
                        <div
                          className="dashboard-wishlist-image"
                          style={{
                            background: product.color,
                          }}
                        >
                          {product.emoji}
                        </div>

                        <strong>{product.name}</strong>

                        <span>
                          {formatPrice(product.price)}
                        </span>

                        <button
                          className="primary-button"
                          onClick={() =>
                            addToCart(product)
                          }
                        >
                          Add to Cart
                        </button>

                        <button
                          className="text-button"
                          onClick={() =>
                            toggleWishlist(product.id)
                          }
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                </div>

                {wishlist.length === 0 && (
                  <div className="dashboard-empty">
                    <Heart size={35} />
                    <h3>Your wishlist is empty</h3>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* CART */}
          {dashboardSection === "cart" && (
            <section className="dashboard-section">
              <div className="dashboard-content-card">
                <h2>My Shopping Cart</h2>

                {cart.length === 0 ? (
                  <div className="dashboard-empty">
                    <ShoppingBag size={35} />
                    <h3>Your cart is empty</h3>

                    <button
                      className="primary-button"
                      onClick={() => setPage("shop")}
                    >
                      Start Shopping
                    </button>
                  </div>
                ) : (
                  <>
                    {cart.map((item) => (
                      <div
                        className="dashboard-order-row"
                        key={item.cartItemId}
                      >
                        <button
                          type="button"
                          className="text-button cart-product-link"
                          onClick={() =>
                            openCartProduct(item.id)
                          }
                        >
                          {item.emoji} {item.name}
                          <ArrowRight size={15} />
                        </button>

                        <span>
                          {formatPrice(item.price)}
                        </span>

                        <span>
                          Quantity: {item.quantity}
                        </span>

                        <button
                          className="text-button"
                          onClick={() =>
                            changeQuantity(
                              item.cartItemId,
                              -1
                            )
                          }
                        >
                          −
                        </button>

                        <button
                          className="text-button"
                          onClick={() =>
                            handleRemoveCartItem(
                              item.cartItemId
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                    ))}

                    <h3>
                      Subtotal: {formatPrice(cartTotal)}
                    </h3>

                    <button
                      className="primary-button"
                      onClick={handleCheckout}
                    >
                      Proceed to Checkout
                    </button>
                  </>
                )}
              </div>
            </section>
          )}

          {/* REVIEWS */}
          {dashboardSection === "reviews" && (
            <section className="dashboard-section">
              <div className="dashboard-content-card">
                <h2>My Reviews</h2>

                <p>
                  Reviews you've written for ShopSphere products.
                </p>

                {customerReviews.length === 0 ? (
                  <div className="dashboard-empty">
                    <Star size={35} />
                    <h3>No reviews yet</h3>
                    <p>
                      Your submitted reviews will appear here.
                    </p>
                  </div>
                ) : (
                  customerReviews.map((review) => (
                    <div
                      className="dashboard-review-row"
                      key={review.id}
                    >
                      <strong>
                        {review.productName}
                      </strong>

                      <span>
                        ⭐ {review.rating}/5
                      </span>

                      <p>{review.comment}</p>

                      <button
                        className="text-button"
                        onClick={() => {
                          const product = products.find(
                            (item) =>
                              item.name ===
                              review.productName
                          );

                          if (product) {
                            openProductDetails(product);
                            setPage("shop");
                          }
                        }}
                      >
                        View Product
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* SETTINGS */}
          {dashboardSection === "settings" && (
            <section className="dashboard-section">
              <div className="dashboard-content-card">
                <h2>Account Settings</h2>

                <p>
                  Manage your ShopSphere account.
                </p>

                <div className="dashboard-settings-row">
                  <div>
                    <strong>
                      Personal Information
                    </strong>

                    <p>
                      Update your name, email, phone and address.
                    </p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() =>
                      selectSection("profile")
                    }
                  >
                    Manage →
                  </button>
                </div>

                <div className="dashboard-settings-row">
                  <div>
                    <strong>My Orders</strong>

                    <p>
                      Review your order history.
                    </p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() =>
                      selectSection("orders")
                    }
                  >
                    View →
                  </button>
                </div>

                <div className="dashboard-settings-row">
                  <div>
                    <strong>Logout</strong>

                    <p>
                      Sign out of your ShopSphere account.
                    </p>
                  </div>

                  <button
                    className="dashboard-logout"
                    onClick={() => {
                      logoutUser();
                      setCurrentUser(null);
                      setCart([]);
                      setWishlist([]);
                      setMyOrders([]);
                      setSelectedOrder(null);
                      setPage("shop");
                      notify("Logged out successfully.");
                    }}
                  >
                    Logout
                  </button>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    );
  }

  // ORDER CONFIRMATION
  if (page === "confirmation" && placedOrder) {
    return (
      <div className="order-confirmation">
        <div className="confirmation-card">
          <div className="confirmation-icon">✓</div>

          <span className="eyebrow">
            ORDER PLACED
          </span>

          <h1>Thank you for shopping!</h1>

          <p>
            Your order has been created successfully.
          </p>

          <div className="confirmation-details">
            <span>Order ID</span>
            <strong>#{placedOrder.id}</strong>

            <span>Order Total</span>
            <strong>
              {formatPrice(placedOrder.total_amount)}
            </strong>

            <span>Order Status</span>
            <strong>{placedOrder.status}</strong>

            {placedOrder.payment_status && (
              <>
                <span>Payment Status</span>
                <strong>
                  {placedOrder.payment_status}
                </strong>
              </>
            )}
          </div>

          <button
            className="primary-button"
            onClick={() => {
              setPlacedOrder(null);
              setPage("shop");
              setActivePanel("");
            }}
          >
            Continue Shopping →
          </button>
        </div>
      </div>
    );
  }

  // MAIN SHOP PAGE
  return (
    <div className="store">
      <header className="header">
        <div className="top-navbar">
          <a href="#home" className="brand">
            Shop<span>Sphere...</span>
          </a>

          <button
            className="mobile-toggle"
            onClick={() =>
              setMobileMenu(!mobileMenu)
            }
            aria-label="Toggle navigation"
          >
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>

        <div className="category-navbar">
          <nav className="category-navigation">
            {[
              "ALL",
              "MEN",
              "WOMEN",
              "KIDS",
              "GENZ",
              "ELECTRONICS",
              "FASHION",
              "SPORTS",
              "ACCESSORIES",
              "BEAUTY",
              "HOME & LIVING",
            ].map((item) => (
              <a
                href="#shop"
                key={item}
                onClick={(event) => {
                  event.preventDefault();

                  setCategory(
                    categoryMap[item] || "All"
                  );

                  scrollToProducts();
                }}
                className="category-link"
              >
                {item}
              </a>
            ))}
          </nav>

          <div className="second-navbar-actions">
            <div className="search-box">
              <input
                ref={searchInputRef}
                type="search"
                placeholder="Search for products..."
                value={search}
                onChange={(event) => {
                  const value = event.target.value;

                  if (!search && value) {
                    scrollToProducts();
                  }

                  setSearch(value);
                }}
              />

              <button
                type="button"
                className="search-toggle"
                onClick={() =>
                  searchInputRef.current?.focus()
                }
                aria-label="Search"
              >
                <Search size={22} />
              </button>
            </div>

            <button
              className="nav-action"
              aria-label="Profile"
              onClick={() => {
                if (currentUser) {
                  openCustomerDashboard("dashboard");
                } else {
                  setActivePanel("profile");
                }
              }}
            >
              <UserRound size={22} />
              <span>Profile</span>
            </button>

            <button
              className="nav-action"
              aria-label="Wishlist"
              onClick={() =>
                setActivePanel("wishlist")
              }
            >
              <span className="nav-icon-wrapper">
                <Heart size={22} />

                {wishlist.length > 0 && (
                  <span className="count">
                    {wishlist.length}
                  </span>
                )}
              </span>

              <span>Wishlist</span>
            </button>

            <button
              className="nav-action"
              aria-label="Shopping Bag"
              onClick={() => {
              setActivePanel("cart");
              }}
            >
              <span className="nav-icon-wrapper">
                <ShoppingBag size={22} />

                {cartCount > 0 && (
                  <span className="count">
                    {cartCount}
                  </span>
                )}
              </span>

              <span>Bag</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">
              THE NEW COLLECTION 2027
            </span>

            <h1>
              Find your style.{" "}
              <span>Love your life.</span>
            </h1>

            <p>
              Discover thoughtfully selected products
              that bring style, comfort and quality
              into your everyday life.
            </p>

            <button
              className="primary-button"
              onClick={scrollToProducts}
            >
              Explore collection{" "}
              <ArrowRight size={18} />
            </button>

            <div className="hero-note">
              <span>✦</span>{" "}
              Curated products. Better experiences.
            </div>
          </div>

          <div className="hero-art">
            <div className="hero-circle">
              <span>🛍️</span>
            </div>

            <div className="hero-float">
              YOUR STYLE, YOUR WAY ✨
            </div>
          </div>
        </section>

        <div className="announcement">
          Free delivery on orders above ₹999 | Shop the latest collection
        </div>

        {/* BENEFITS */}
        <section className="benefits" id="benefits">
          <div className="benefit">
            <Truck />

            <div>
              <strong>Free Shipping</strong>
              <span>On orders above ₹999</span>
            </div>
          </div>

          <div className="benefit">
            <ShieldCheck />

            <div>
              <strong>Secure Shopping</strong>
              <span>Protected checkout</span>
            </div>
          </div>

          <div className="benefit">
            <Headphones />

            <div>
              <strong>Customer Support</strong>
              <span>Here to help you</span>
            </div>
          </div>
        </section>

        {/* SHOP */}
        <section className="shop-section" id="shop">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                OUR COLLECTION
              </span>

              <h2>Explore our products</h2>

              <p>Find something you'll love.</p>
            </div>

            <span className="result-count">
              {filteredProducts.length} products
            </span>
          </div>

          <div className="categories">
            {categories.map((item) => (
              <button
                key={item}
                className={
                  category === item
                    ? "category active"
                    : "category"
                }
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          
{/* PRODUCT GRID */}
<div className="product-grid">
  {filteredProducts.map((product) => {
    const productRating = getProductRating(product);

    const inWishlist = wishlist.includes(
      Number(product.id)
    );

    return (
      <article
        className="product-card"
        key={product.id}
        onClick={() => openProductDetails(product)}
        role="button"
        tabIndex={0}
        aria-label={`View ${product.name} product details`}
        onKeyDown={(e) => {
          if (
            e.target === e.currentTarget &&
            (e.key === "Enter" || e.key === " ")
          ) {
            e.preventDefault();
            openProductDetails(product);
          }
        }}
        style={{ cursor: "pointer" }}
      >
        <div
          className="product-image"
          style={{
            backgroundColor: product.color,
          }}
        >
          <span className="product-emoji">
            {product.emoji}
          </span>

          {product.oldPrice > product.price && (
            <span className="sale">
              {Math.round(
                (1 - product.price / product.oldPrice) * 100
              )}
              % OFF
            </span>
          )}

          <button
            type="button"
            className={
              inWishlist
                ? "wishlist-button selected"
                : "wishlist-button"
            }
            aria-label="Toggle wishlist"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            disabled={wishlistUpdating || authLoading}
          >
            <Heart
              size={20}
              fill={
                inWishlist ? "currentColor" : "none"
              }
            />
          </button>
        </div>

        <div className="product-info">
          <div className="product-meta">
            <span className="product-category">
              {product.category}
            </span>

            <span className="rating">
              <Star size={16} fill="currentColor" />
              {productRating.rating.toFixed(1)}
            </span>
          </div>

          <h3>{product.name}</h3>

          <div className="price-row">
            <strong>
              {formatPrice(product.price)}
            </strong>

            {product.oldPrice > product.price && (
              <del>
                {formatPrice(product.oldPrice)}
              </del>
            )}
          </div>

          <button
            type="button"
            className="add-button"
            onClick={(e) => {
              e.stopPropagation();
              addToCart(product);
            }}
            disabled={
              product.stock <= 0 || authLoading
            }
          >
            <ShoppingBag size={18} />

            {product.stock <= 0
              ? "Out of stock"
              : "Add to cart"}
          </button>

          <button
            type="button"
            className="text-button"
            onClick={(e) => {
              e.stopPropagation();
              openProductDetails(product);
            }}
          >
            View Details & Reviews
          </button>
        </div>
      </article>
    );
  })}
</div>

{filteredProducts.length === 0 && (
  <div className="empty-products">
    <span>🔎</span>

    <h3>No products found</h3>

    <p>
      Try another search or category.
    </p>

    <button
      className="primary-button"
      onClick={() => {
        setSearch("");
        setCategory("All");
      }}
    >
      Clear filters
    </button>
  </div>
)}

        </section>
      </main>


    {/* FOOTER */}
    <footer className="footer">
    <a href="#home" className="brand_footer">
    Shop<span>Sphere...</span>
    </a>

  <p>
    Making everyday shopping a little more special.
  </p>

  <div className="footer-contact">
    <h3>Contact Us</h3>

    <p>
      <strong>Email:</strong>{" "}
      <a href="mailto:support@shopsphere.com">
        support@shopsphere.com
      </a>
    </p>

    <p>
      <strong>Phone:</strong>{" "}
      <a href="tel:+919876543210">
        +91 98765 43210
      </a>
    </p>

    <p>
      <strong>Location:</strong> Indore, Madhya Pradesh, India
    </p>
  </div>

  <p className="copyright">
    © {new Date().getFullYear()} ShopSphere.
    All rights reserved.
  </p>
</footer>

      {/* PRODUCT DETAILS, REVIEWS AND RECOMMENDATIONS */}
      {selectedProduct && (
        <div
          className="overlay modal-overlay"
          onClick={closeProductDetails}
        >
          <div
            className="product-modal"
            ref={productModalRef}
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <button
              className="close-button modal-close"
              onClick={closeProductDetails}
              aria-label="Close product details"
            >
              <X />
            </button>

            <div
              className="product-image modal-image"
              style={{
                backgroundColor:
                  selectedProduct.color,
              }}
            >
              <span className="product-emoji">
                {selectedProduct.emoji}
              </span>
            </div>

            <span className="eyebrow">
              {selectedProduct.category}
            </span>

            <h2>{selectedProduct.name}</h2>

            <div className="price-row">
              <strong>
                {formatPrice(selectedProduct.price)}
              </strong>

              {selectedProduct.oldPrice >
                selectedProduct.price && (
                <del>
                  {formatPrice(
                    selectedProduct.oldPrice
                  )}
                </del>
              )}
            </div>

            <div className="rating">
              <Star size={17} fill="currentColor" />

              {getProductRating(
                selectedProduct
              ).rating.toFixed(1)}

              <span>
                (
                {
                  getProductReviews(
                    selectedProduct.id
                  ).length
                }{" "}
                reviews)
              </span>
            </div>

            <p className="modal-description">
              {selectedProduct.description ||
                "Explore this product from our ShopSphere collection."}
            </p>

            <p className="modal-stock">
              {selectedProduct.stock > 0
                ? `${selectedProduct.stock} items available`
                : "Currently out of stock"}
            </p>

            <button
              className="primary-button"
              disabled={selectedProduct.stock <= 0}
              onClick={() =>
                addToCart(selectedProduct)
              }
            >
              <ShoppingBag size={18} />
              Add to cart
            </button>

            {/* CUSTOMER REVIEWS */}
            <div className="product-reviews">
              <span className="eyebrow">
                CUSTOMER FEEDBACK
              </span>

              <h3>
                <MessageCircle size={19} />
                Customer Reviews
              </h3>

              <form onSubmit={submitReview}>
                <label>Your Rating</label>

                <div className="review-stars">
                  {[1, 2, 3, 4, 5].map(
                    (rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() =>
                          setReviewRating(rating)
                        }
                        aria-label={`Rate ${rating} stars`}
                      >
                        <Star
                          size={24}
                          fill={
                            rating <= reviewRating
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>
                    )
                  )}
                </div>

                <label htmlFor="reviewText">
                  Write your review
                </label>

                <textarea
                  id="reviewText"
                  value={reviewText}
                  onChange={(event) =>
                    setReviewText(
                      event.target.value
                    )
                  }
                  placeholder="Share your experience with this product..."
                  rows={4}
                  maxLength={1000}
                  required
                />

                <button
                  type="submit"
                  className="primary-button"
                  disabled={!reviewText.trim()}
                >
                  Submit Review
                </button>
              </form>

              <div className="review-list">
                {getProductReviews(
                  selectedProduct.id
                ).length === 0 ? (
                  <div className="panel-empty">
                    <MessageCircle size={30} />

                    <p>
                      No reviews yet. Be the first to review!
                    </p>
                  </div>
                ) : (
                  getProductReviews(
                    selectedProduct.id
                  ).map((review) => (
                    <div
                      className="review-item"
                      key={review.id}
                    >
                      <div className="review-heading">
                        <strong>
                          {review.user}
                        </strong>

                        <span>
                          {new Date(
                            review.date
                          ).toLocaleDateString("en-IN")}
                        </span>
                      </div>

                      <div className="review-stars static">
                        {[1, 2, 3, 4, 5].map(
                          (star) => (
                            <Star
                              key={star}
                              size={15}
                              fill={
                                star <= review.rating
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          )
                        )}
                      </div>

                      <p>{review.comment}</p>

                      {currentUser?.full_name ===
                        review.user && (
                        <button
                          className="text-button"
                          onClick={() =>
                            deleteReview(
                              selectedProduct.id,
                              review.id
                            )
                          }
                        >
                          Delete review
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* RECOMMENDATIONS */}
            <div className="recommendations">
              <span className="eyebrow">
                YOU MAY ALSO LIKE
              </span>

              <h3>Recommended Products</h3>

              <div className="recommendations-grid">
                {getRecommendations(
                  selectedProduct
                ).map((product) => (
                  <button
                    className="recommendation-card"
                    key={product.id}
                    onClick={() =>
                      openProductDetails(product)
                    }
                  >
                    <div
                      className="recommendation-image"
                      style={{
                        backgroundColor:
                          product.color,
                      }}
                    >
                      <span>{product.emoji}</span>
                    </div>

                    <strong>{product.name}</strong>

                    <span>
                      {formatPrice(product.price)}
                    </span>
                  </button>
                ))}
              </div>

              {getRecommendations(
                selectedProduct
              ).length === 0 && (
                <p>
                  No similar products available right now.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SIDE PANEL */}
      {activePanel && (
        <div
          className="overlay"
          onClick={() => setActivePanel("")}
        >
          <aside
            className="side-panel"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="panel-heading"></div>

            {/* CART */}
            {activePanel === "cart" && (
              <>
                {cart.length === 0 ? (
                  <div className="panel-empty">
                    <ShoppingBag size={42} />

                    <h3>Your cart is empty</h3>

                    <p>
                      Discover something you'll love.
                    </p>

                    <button
                      className="primary-button"
                      onClick={() => {
                        setActivePanel("");
                        scrollToProducts();
                      }}
                    >
                      Start shopping
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="panel-items">
                      {cart.map((item) => (
                        <div
                          className="cart-item"
                          key={item.cartItemId}
                        >
                          <button
                            type="button"
                            className="cart-emoji cart-product-image-button"
                            style={{
                              background: item.color,
                            }}
                            onClick={() =>
                              openCartProduct(item.id)
                            }
                            aria-label={`View ${item.name} details`}
                          >
                            {item.emoji}
                          </button>

                          <div className="cart-details">
                            <button
                              type="button"
                              className="cart-product-link"
                              onClick={() =>
                                openCartProduct(item.id)
                              }
                            >
                              {item.name}
                            </button>

                            <span>
                              {formatPrice(item.price)}
                            </span>

                            {item.stock <= 0 && (
                              <small className="stock-warning">
                                Out of stock
                              </small>
                            )}

                            <div className="quantity-control">
                              <button
                                onClick={() =>
                                  changeQuantity(
                                    item.cartItemId,
                                    -1
                                  )
                                }
                                aria-label="Decrease quantity"
                              >
                                <Minus size={14} />
                              </button>

                              <span>
                                {item.quantity}
                              </span>

                              <button
                                onClick={() =>
                                  changeQuantity(
                                    item.cartItemId,
                                    1
                                  )
                                }
                                aria-label="Increase quantity"
                                disabled={
                                  item.quantity >=
                                  item.stock
                                }
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>

                          <button
                            className="remove-button"
                            onClick={() =>
                              handleRemoveCartItem(
                                item.cartItemId
                              )
                            }
                            aria-label="Remove item"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="cart-summary">
                      <div className="total-row">
                        <span>Subtotal</span>

                        <strong>
                          {formatPrice(cartTotal)}
                        </strong>
                      </div>

                      <p>
                        Shipping and taxes calculated at checkout.
                      </p>

                      <button
                        className="primary-button checkout-button"
                        onClick={handleCheckout}
                        disabled={cart.length === 0}
                      >
                        {hasOutOfStockItems
                          ? "Review out of stock items"
                          : "Proceed to checkout"}
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {/* PROFILE */}
            {activePanel === "profile" &&
              (currentUser ? (
                <div className="profile-content">
                  <div className="profile-avatar">
                    <UserRound size={36} />
                  </div>

                  <h3>{currentUser.full_name}</h3>

                  <p>{currentUser.email}</p>

                  <span className="profile-role">
                    {currentUser.role}
                  </span>

                  {!isEditingProfile ? (
                    <>
                      <div className="profile-details">
                        <div className="profile-detail">
                          <label>Full Name</label>
                          <p>
                            {currentUser.full_name ||
                              "Not added"}
                          </p>
                        </div>

                        <div className="profile-detail">
                          <label>Email Address</label>
                          <p>
                            {currentUser.email ||
                              "Not added"}
                          </p>
                        </div>

                        <div className="profile-detail">
                          <label>Phone Number</label>
                          <p>
                            {currentUser.phone ||
                              "Not added"}
                          </p>
                        </div>

                        <div className="profile-detail">
                          <label>Address</label>
                          <p>
                            {currentUser.address ||
                              "Not added"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="primary-button"
                        onClick={handleEditProfile}
                      >
                        Edit Profile
                      </button>

                      <button
                        type="button"
                        className="primary-button"
                        onClick={async () => {
                          setSelectedOrder(null);
                          setActivePanel("orders");
                          await loadMyOrders();
                        }}
                      >
                        <Truck size={18} />
                        My Orders / Track Order
                      </button>

                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => {
                          logoutUser();
                          setCurrentUser(null);
                          setCart([]);
                          setWishlist([]);
                          setMyOrders([]);
                          setSelectedOrder(null);
                          setActivePanel("");
                          setPage("shop");
                          notify("Logged out successfully.");
                        }}
                      >
                        Logout
                      </button>
                    </>
                  ) : (
                    <form
                      className="profile-edit-form"
                      onSubmit={handleProfileUpdate}
                    >
                      <h3>Edit Your Profile</h3>

                      <label>Full Name</label>

                      <input
                        name="full_name"
                        value={profileForm.full_name}
                        onChange={handleProfileChange}
                        required
                      />

                      <label>Email Address</label>

                      <input
                        type="email"
                        name="email"
                        value={profileForm.email}
                        onChange={handleProfileChange}
                        required
                      />

                      <label>Phone Number</label>

                      <input
                        type="tel"
                        name="phone"
                        value={profileForm.phone}
                        onChange={handleProfileChange}
                      />

                      <label>Address</label>

                      <textarea
                        name="address"
                        value={profileForm.address}
                        onChange={handleProfileChange}
                        rows={3}
                      />

                      <button
                        type="submit"
                        className="primary-button"
                        disabled={profileLoading}
                      >
                        {profileLoading
                          ? "Saving..."
                          : "Save Changes"}
                      </button>

                      <button
                        type="button"
                        className="primary-button"
                        onClick={() =>
                          setIsEditingProfile(false)
                        }
                        disabled={profileLoading}
                      >
                        Cancel
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <AuthPage
                  onClose={() =>
                    setActivePanel("")
                  }
                  onAuthenticated={(user) => {
                    setCurrentUser(user);
                    setActivePanel("");

                    const requestedSection =
                      pendingDashboardSection ||
                      "dashboard";

                    setDashboardSection(
                      requestedSection
                    );

                    setPendingDashboardSection(
                      "dashboard"
                    );

                    setPage("customer-dashboard");

                    loadBackendCart();
                    loadBackendWishlist();

                    if (
                      requestedSection === "orders" ||
                      requestedSection === "tracking"
                    ) {
                      loadMyOrders();
                    }

                    window.scrollTo({
                      top: 0,
                      behavior: "smooth",
                    });
                  }}
                />
              ))}

            {/* CUSTOMER ORDER TRACKING */}
            {activePanel === "orders" && (
              <div className="orders-panel">
                <div className="panel-heading">
                  <h2>My Orders</h2>

                  <button
                    type="button"
                    className="close-button"
                    onClick={() => {
                      setActivePanel("");
                      setSelectedOrder(null);
                    }}
                  >
                    <X />
                  </button>
                </div>

                {ordersLoading ? (
                  <div className="panel-empty">
                    <p>Loading your orders...</p>
                  </div>
                ) : selectedOrder ? (
                  <div className="order-detail">
                    <button
                      type="button"
                      className="text-button"
                      onClick={() =>
                        setSelectedOrder(null)
                      }
                    >
                      ← Back to My Orders
                    </button>

                    <h3>
                      Order #{selectedOrder.id}
                    </h3>

                    <p>
                      Placed on{" "}
                      {selectedOrder.created_at
                        ? new Date(
                            selectedOrder.created_at
                          ).toLocaleDateString("en-IN")
                        : "Date unavailable"}
                    </p>

                    <OrderTimeline
                      status={selectedOrder.status}
                    />

                    <div className="order-detail-info">
                      <p>
                        <strong>Order Status:</strong>{" "}
                        {selectedOrder.status}
                      </p>

                      <p>
                        <strong>Payment Status:</strong>{" "}
                        {selectedOrder.payment_status ||
                          "Not available"}
                      </p>

                      <p>
                        <strong>Payment Method:</strong>{" "}
                        {selectedOrder.payment_method ||
                          "Not available"}
                      </p>

                      <p>
                        <strong>Shipping Address:</strong>{" "}
                        {selectedOrder.shipping_address}
                      </p>
                    </div>

                    <h4>Ordered Products</h4>

                    {(selectedOrder.items || []).map(
                      (item) => (
                        <div
                          className="order-product-item"
                          key={item.id}
                        >
                          <div>
                            <strong>
                              {item.product_name || "Product"}
                            </strong>

                            <p>
                              Quantity: {item.quantity}
                            </p>
                          </div>

                          <strong>
                            {formatPrice(
                              item.subtotal ??
                                item.price * item.quantity
                            )}
                          </strong>
                        </div>
                      )
                    )}

                    <div className="order-total">
                      <span>Total Amount</span>

                      <strong>
                        {formatPrice(
                          selectedOrder.total_amount
                        )}
                      </strong>
                    </div>

                    {["pending", "processing"].includes(
                      String(
                        selectedOrder.status || ""
                      ).toLowerCase()
                    ) && (
                      <button
                        type="button"
                        className="cancel-order-button"
                        disabled={
                          cancellingOrderId ===
                          selectedOrder.id
                        }
                        onClick={() =>
                          handleCancelOrder(
                            selectedOrder.id
                          )
                        }
                      >
                        {cancellingOrderId ===
                        selectedOrder.id
                          ? "Cancelling..."
                          : "Cancel Order"}
                      </button>
                    )}
                  </div>
                ) : orderDetailsLoading ? (
                  <div className="panel-empty">
                    <p>Loading order details...</p>
                  </div>
                ) : myOrders.length === 0 ? (
                  <div className="panel-empty">
                    <ShoppingBag size={42} />

                    <h3>No orders yet</h3>

                    <p>
                      Your placed orders will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="my-orders-list">
                    {myOrders.map((order) => (
                      <div
                        className="my-order-card"
                        key={order.id}
                      >
                        <div className="my-order-header">
                          <strong>
                            Order #{order.id}
                          </strong>

                          <span
                            className={`order-status ${String(
                              order.status || ""
                            ).toLowerCase()}`}
                          >
                            {order.status}
                          </span>
                        </div>

                        <p>
                          {order.created_at
                            ? new Date(
                                order.created_at
                              ).toLocaleDateString("en-IN")
                            : "Date unavailable"}
                        </p>

                        <div className="my-order-footer">
                          <strong>
                            {formatPrice(
                              order.total_amount
                            )}
                          </strong>

                          <button
                            type="button"
                            className="text-button"
                            onClick={() =>
                              handleTrackOrder(order.id)
                            }
                          >
                            Track Order{" "}
                            <ArrowRight size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* WISHLIST */}
            {activePanel === "wishlist" && (
              <div className="panel-items">
                {!currentUser ? (
                  <div className="panel-emptyy">
                    <Heart size={42} />

                    <h3>
                      Login to view your wishlist
                    </h3>

                    <p>
                      Your saved products will appear here.
                    </p>

                    <button
                      className="primary-button"
                      onClick={() =>
                        setActivePanel("profile")
                      }
                    >
                      Login
                    </button>
                  </div>
                ) : wishlist.length === 0 ? (
                  <div className="panel-emptyy">
                    <Heart size={42} />

                    <h3>Your wishlist is empty</h3>

                    <p>
                      Save products you love here.
                    </p>
                  </div>
                ) : (
                  products
                    .filter((product) =>
                      wishlist.includes(
                        Number(product.id)
                      )
                    )
                    .map((product) => (
                      <div
                        className="cart-item"
                        key={product.id}
                      >
                        <div
                          className="cart-emoji"
                          style={{
                            background: product.color,
                          }}
                        >
                          {product.emoji}
                        </div>

                        <div className="cart-details">
                          <strong>
                            {product.name}
                          </strong>

                          <span>
                            {formatPrice(product.price)}
                          </span>

                          <button
                            className="text-button"
                            onClick={() =>
                              addToCart(product)
                            }
                            disabled={product.stock <= 0}
                          >
                            {product.stock <= 0
                              ? "Out of stock"
                              : "Add to cart"}
                          </button>
                        </div>

                        <button
                          className="remove-button"
                          onClick={() =>
                            toggleWishlist(product.id)
                          }
                          aria-label="Remove from wishlist"
                          disabled={wishlistUpdating}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    ))
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* NOTIFICATION */}
      {notification && (
        <div className="app-notification">
          {notification}
        </div>
      )}

<ShopSphereChatbot
  products={products}
  onProductClick={openProductDetails}
  onAddToCart={addToCart}
/>
</div>
);
}

export default App;
