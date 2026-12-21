import AuthPage from "./AuthPage";
import { checkoutOrder } from "./api/order";
import { useMemo, useState, useEffect, useRef } from "react";

import { getCurrentUser, logoutUser } from "./api/auth";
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

// Used only to pick an emoji / colour when the backend does not send one.
const fallbackProducts = [
  { id: 1, name: "Wireless Headphones", emoji: "🎧", color: "#e9e5ff" },
  { id: 2, name: "Smart Watch Pro", emoji: "⌚", color: "#e1efff" },
  { id: 3, name: "Classic Sneakers", emoji: "👟", color: "#fff0e5" },
  { id: 4, name: "Premium Backpack", emoji: "🎒", color: "#e7f4e9" },
  { id: 5, name: "Modern Sunglasses", emoji: "🕶️", color: "#fce8ee" },
  { id: 6, name: "Luxury Perfume", emoji: "🧴", color: "#f5eddf" },
  { id: 7, name: "Bluetooth Speaker", emoji: "🔊", color: "#e8e9ff" },
  { id: 8, name: "Minimal Desk Lamp", emoji: "💡", color: "#fff4dc" },
  { id: 9, name: "Cozy Throw Blanket", emoji: "🛋️", color: "#f0f0f0" },
  { id: 10, name: "Fitness Tracker Band", emoji: "🏃‍♂️", color: "#e0f7fa" },
  { id: 11, name: "Yoga Mat Pro", emoji: "🧘‍♀️", color: "#fce4ec" },
  { id: 12, name: "Kids' Play Tent", emoji: "🏕️", color: "#fffde7" },
  { id: 13, name: "Children's Storybook", emoji: "📚", color: "#e8f5e9" },
  { id: 14, name: "Men's Casual Shirt", emoji: "👕", color: "#f3e5f5" },
  { id: 15, name: "Women's Summer Dress", emoji: "👗", color: "#fff3e0" },
  { id: 16, name: "GenZ Trendy Hoodie", emoji: "🧥", color: "#e1f5fe" },
  { id: 17, name: "Wireless Earbuds", emoji: "🎧", color: "#fce4ec" },
  { id: 18, name: "Smartphone G12", emoji: "📱", color: "#e8f5e9" },
  { id: 19, name: "Gaming Laptop X", emoji: "💻", color: "#f3e5f5" },
  { id: 20, name: "4K Ultra HD TV", emoji: "📺", color: "#fff3e0" },
  { id: 21, name: "Smart Home Hub", emoji: "🏠", color: "#e1f5fe" },
  { id: 22, name: "Wireless Charging Pad", emoji: "🔌", color: "#fce4ec" },
  { id: 23, name: "Noise-Canceling Headphones", emoji: "🎧", color: "#e8f5e9" },
  { id: 24, name: "Smart Thermostat", emoji: "🌡️", color: "#f3e5f5" },
];

const categories = [
  "All", "Men", "Women", "Kids", "GenZ",
  "Electronics", "Fashion", "Sports",
  "Accessories", "Beauty", "Home & Living",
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
  STUDIO: "All",
};

const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

// FastAPI can return `detail` as a string OR an array of validation objects.
// Rendering an object in React would crash the app, so always convert to text.
function getErrorMessage(error, fallback) {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string" && detail.trim()) return detail;

  if (Array.isArray(detail)) {
    const text = detail
      .map((item) => item?.msg)
      .filter(Boolean)
      .join(", ");
    if (text) return text;
  }

  return fallback;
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
    emoji: "🛍️",
    color: "#f0edff",
  };
};


function App() {
  const searchInputRef = useRef(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [products, setProducts] = useState([]);

  const [notification, setNotification] = useState("");
  const [activePanel, setActivePanel] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [page, setPage] = useState("shop");
  const [shippingLoading, setShippingLoading] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [wishlistUpdating, setWishlistUpdating] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  // Local review storage until a persistent review API exists.
  const [reviews, setReviews] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("shopsphere_reviews") || "{}");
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

  // Save reviews OUTSIDE the state updater (updaters must stay pure).
  useEffect(() => {
    try {
      localStorage.setItem("shopsphere_reviews", JSON.stringify(reviews));
    } catch {
      /* storage full or blocked - ignore */
    }
  }, [reviews]);

  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => setNotification(""), 3000);
    return () => clearTimeout(timer);
  }, [notification]);

  // Lock page scroll while a modal / side panel is open, close with Escape.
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

  function notify(message) {
    // New object-like reset so the same message can show again.
    setNotification("");
    setTimeout(() => setNotification(message), 0);
  }

  // PRODUCTS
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

    console.log("Extracted products:", data);

    if (data.length === 0) {
      console.warn("API returned no products.");
    }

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
          product.old_price ?? product.oldPrice ?? product.price ?? 0
        ),
        rating: Number(product.rating || 4.5),
        emoji: visual.emoji,
        color: visual.color,
        stock: Number(product.stock ?? 0),
      };
    });

    setProducts(mappedProducts);
  } catch (error) {
    console.error("PRODUCT LOADING ERROR:", error);
    console.error("API error response:", error?.response?.data);

    setProducts([]);
    notify(
      getErrorMessage(error, "Unable to load products. Check backend connection.")
    );
  }
}

  // CART
  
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

    // Use already-loaded products first.
    let catalog = products;

    // Fetch product details if stock is missing from cart response.
    const needsStockLookup = cartItems.some(
      (item) => item.product?.stock == null && item.stock == null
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
          : Array.isArray(productsResponse?.data?.products)
          ? productsResponse.data.products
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
        (p) => Number(p.id) === productId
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
        product.price ?? catalogProduct?.price ?? 0
      );

      const quantity = Number(item.quantity || 0);

      return {
        id: productId,
        cartItemId: item.id,
        name: product.name || catalogProduct?.name || "Product",
        category:
          product.category || catalogProduct?.category || "Other",
        price,
        quantity,
        stock: Number(availableStock),
        emoji: visual.emoji,
        color: visual.color,
        subtotal: Number(
          item.subtotal ?? price * quantity
        ),
      };
    });

    console.log("Updated cart with stock:", items);

    setCart(items);
  } catch (error) {
    console.error("Cart loading failed:", error);
    notify("Unable to load your cart. Please try again.");
  }
}


  // WISHLIST
  async function loadBackendWishlist() {
    try {
      const response = await getWishlist();

      const items = Array.isArray(response)
        ? response
        : response?.items || response?.data?.items || [];

      const productIds = items
        .map((item) => item.product?.id ?? item.product_id)
        .filter((id) => id !== undefined && id !== null)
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
        setCurrentUser(user);

        await Promise.all([loadBackendCart(), loadBackendWishlist()]);
      } catch (error) {
        console.error("Session restoration failed:", error);
        logoutUser();
        setCurrentUser(null);
        setCart([]);
        setWishlist([]);
      } finally {
        setAuthLoading(false);
      }
    }

    restoreSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // SEARCH AND CATEGORY FILTERING
  const filteredProducts = useMemo(() => {
    const searchTerm = search.toLowerCase().trim();

    return products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;

      const matchesSearch =
        product.name.toLowerCase().includes(searchTerm) ||
        String(product.category || "").toLowerCase().includes(searchTerm);

      return matchesCategory && matchesSearch;
    });
  }, [products, category, search]);

  // CART CALCULATIONS
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // An item is a problem if it is sold out or the quantity exceeds stock.
  const hasOutOfStockItems = cart.some(
    (item) => item.stock <= 0 || item.quantity > item.stock
  );

  // ADD TO CART
  async function addToCart(product) {
    if (!currentUser) {
      notify("Please login before adding products to your cart.");
      setSelectedProduct(null);
      setActivePanel("profile");
      return;
    }

    if (!product.id) {
      notify("This product does not have a valid database ID.");
      return;
    }

    if (product.stock <= 0) {
      notify("Sorry! This product is currently out of stock.");
      return;
    }

    try {
      await addToCartAPI(product.id, 1);
      await loadBackendCart();
      notify("Product added to your bag successfully!");
      setSelectedProduct(null); // avoid modal + cart panel stacking
      setActivePanel("cart");
    } catch (error) {
      console.error("Add to cart error:", error);
      notify(getErrorMessage(error, "Could not add product to cart."));
    }
  }

  // CHANGE CART QUANTITY
  async function changeQuantity(cartItemId, amount) {
    const item = cart.find((product) => product.cartItemId === cartItemId);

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

        await updateCartItem(cartItemId, newQuantity);
      }

      await loadBackendCart();
    } catch (error) {
      console.error("Cart update error:", error);
      notify(getErrorMessage(error, "Could not update your cart."));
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
      notify(getErrorMessage(error, "Could not remove this product."));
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
        setWishlist((current) => current.filter((item) => item !== id));
        notify("Removed from wishlist.");
      } else {
        await addToWishlist(id);
        setWishlist((current) =>
          current.includes(id) ? current : [...current, id]
        );
        notify("Added to wishlist.");
      }
    } catch (error) {
      console.error("Wishlist update failed:", error);
      notify(getErrorMessage(error, "Unable to update your wishlist."));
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
      (sum, review) => sum + Number(review.rating),
      0
    );

    return {
      rating: Number((total / productReviews.length).toFixed(1)),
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
      [key]: [newReview, ...(previous[key] || [])],
    }));

    setReviewText("");
    setReviewRating(5);
    notify("Thank you! Your review has been added.");
  }

  function deleteReview(productId, reviewId) {
    const key = String(productId);

    setReviews((previous) => ({
      ...previous,
      [key]: (previous[key] || []).filter((review) => review.id !== reviewId),
    }));

    notify("Review deleted.");
  }

  // PRODUCT RECOMMENDATIONS
  function getRecommendations(product) {
    if (!product) return [];

    return products
      .filter(
        (item) =>
          item.id !== product.id && item.category === product.category
      )
      .slice(0, 4);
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
      notify("Some items are out of stock. Please adjust your cart.");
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
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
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
        notify(`Please enter ${field.replace("_", " ")}.`);
        return;
      }
    }

    if (!/^[6-9]\d{9}$/.test(shipping.phone.trim())) {
      notify("Please enter a valid 10-digit Indian mobile number.");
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

    // Preserve the existing COD backend address format.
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
        throw new Error("Unable to load Razorpay Checkout.");
      }

      // CREATE PAYMENT ORDER
      const createResponse = await fetch(
        `${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/payments/create-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("access_token")}`,
          },
          body: JSON.stringify({
            shipping,
          }),
        }
      );

      const razorpayOrder = await createResponse.json();

      if (!createResponse.ok) {
        throw new Error(
          razorpayOrder.detail || "Could not create payment order."
        );
      }

      if (
        !razorpayOrder.key_id ||
        !razorpayOrder.order_id ||
        !razorpayOrder.amount
      ) {
        throw new Error("Invalid Razorpay order response from backend.");
      }

      // RAZORPAY CHECKOUT OPTIONS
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
            // VERIFY PAYMENT ON BACKEND
            const verifyResponse = await fetch(
              `${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/payments/verify`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${localStorage.getItem("access_token")}`,
                },
                body: JSON.stringify({
                  razorpay_order_id: paymentResponse.razorpay_order_id,
                  razorpay_payment_id: paymentResponse.razorpay_payment_id,
                  razorpay_signature: paymentResponse.razorpay_signature,
                }),
              }
            );

            const verification = await verifyResponse.json();

            if (!verifyResponse.ok) {
              throw new Error(
                verification.detail || "Payment verification failed."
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
            console.error("Payment verification error:", error);
            notify(error.message || "Payment verification failed.");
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
        getErrorMessage(error, error.message || "Unable to process your order.")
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

  // PRODUCT DETAILS MODAL
  function openProductDetails(product) {
    setSelectedProduct(product);
    setReviewRating(5);
    setReviewText("");
  }

  function closeProductDetails() {
    setSelectedProduct(null);
  }

  // SHIPPING PAGE
  if (page === "shipping") {
    const updateShipping = (event) => {
      const { name } = event.target;
      let { value } = event.target;

      // Phone and PIN code accept digits only.
      if (name === "phone" || name === "pincode") {
        value = value.replace(/\D/g, "");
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

          <h2>ShopSphere</h2>
          <span>Secure Checkout</span>
        </header>

        <div className="shipping-container">
          <div className="shipping-form-section">
            <span className="eyebrow">DELIVERY INFORMATION</span>
            <h1>Shipping Details</h1>
            <p>Where should we deliver your order?</p>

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
                    paymentMethod === "online" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="online"
                    checked={paymentMethod === "online"}
                    onChange={() => setPaymentMethod("online")}
                  />

                  <span className="payment-option-content">
                    <strong>Pay Online</strong>
                    <small>Secure payment through Razorpay.</small>
                    <small>UPI · Credit Card · Debit Card · Net Banking</small>
                  </span>

                  <strong className="razorpay-brand">Razorpay</strong>
                </label>

                <label
                  className={`payment-option ${
                    paymentMethod === "cod" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                  />

                  <span className="payment-option-content">
                    <strong>Cash on Delivery</strong>
                    <small>Pay when your order arrives.</small>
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
              <div className="shipping-summary-item" key={item.cartItemId}>
                <span>
                  {item.name} × {item.quantity}
                </span>

                <strong>{formatPrice(item.price * item.quantity)}</strong>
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
          <div className="app-notification">{notification}</div>
        )}
      </div>
    );
  }

  // ORDER CONFIRMATION
  if (page === "confirmation" && placedOrder) {
    return (
      <div className="order-confirmation">
        <div className="confirmation-card">
          <div className="confirmation-icon">✓</div>

          <span className="eyebrow">ORDER PLACED</span>
          <h1>Thank you for shopping!</h1>

          <p>Your order has been created successfully.</p>

          <div className="confirmation-details">
            <span>Order ID</span>
            <strong>#{placedOrder.id}</strong>

            <span>Order Total</span>
            <strong>{formatPrice(placedOrder.total_amount)}</strong>

            <span>Order Status</span>
            <strong>{placedOrder.status}</strong>

            {placedOrder.payment_status && (
              <>
                <span>Payment Status</span>
                <strong>{placedOrder.payment_status}</strong>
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

          {/* <nav className={mobileMenu ? "navigation open" : "navigation"}>
            <a href="#home" onClick={() => setMobileMenu(false)}>
              Home
            </a>

            <a
              href="#shop"
              onClick={(event) => {
                event.preventDefault();
                scrollToProducts();
              }}
            >
              Shop
            </a>

            <a href="#benefits" onClick={() => setMobileMenu(false)}>
              Why us
            </a>
          </nav> */}

          <button
            className="mobile-toggle"
            onClick={() => setMobileMenu(!mobileMenu)}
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
              "STUDIO",
            ].map((item) => (
              <a
                href="#shop"
                key={item}
                onClick={(event) => {
                  event.preventDefault();
                  setCategory(categoryMap[item] || "All");
                  scrollToProducts();
                }}
                className="category-link"
              >
                {item}
                {item === "STUDIO" && <span className="new-label">NEW</span>}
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
                  // Scroll only when the user starts typing, not on every key.
                  if (!search && value) scrollToProducts();
                  setSearch(value);
                }}
              />

              <button
                type="button"
                className="search-toggle"
                onClick={() => searchInputRef.current?.focus()}
                aria-label="Search"
              >
                <Search size={22} />
              </button>
            </div>

            <button
              className="nav-action"
              aria-label="Profile"
              onClick={() => setActivePanel("profile")}
            >
              <UserRound size={22} />
              <span>Profile</span>
            </button>

            <button
              className="nav-action"
              aria-label="Wishlist"
              onClick={() => setActivePanel("wishlist")}
            >
              <span className="nav-icon-wrapper">
                <Heart size={22} />
                {wishlist.length > 0 && (
                  <span className="count">{wishlist.length}</span>
                )}
              </span>
              <span>Wishlist</span>
            </button>

            <button
              className="nav-action"
              aria-label="Shopping Bag"
              onClick={() => setActivePanel("cart")}
            >
              <span className="nav-icon-wrapper">
                <ShoppingBag size={22} />
                {cartCount > 0 && <span className="count">{cartCount}</span>}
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
            <span className="eyebrow">THE NEW COLLECTION 2027</span>

            <h1>
              Find your style. <span>Love your life.</span>
            </h1>

            <p>
              Discover thoughtfully selected products that bring style,
              comfort and quality into your everyday life.
            </p>

            <button className="primary-button" onClick={scrollToProducts}>
              Explore collection <ArrowRight size={18} />
            </button>

            <div className="hero-note">
              <span>✦</span> Curated products. Better experiences.
            </div>
          </div>

          <div className="hero-art">
            <div className="hero-circle">
              <span>🛍️</span>
            </div>

            <div className="hero-float">YOUR STYLE, YOUR WAY ✨</div>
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
              <span className="eyebrow">OUR COLLECTION</span>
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
                className={category === item ? "category active" : "category"}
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
              const inWishlist = wishlist.includes(Number(product.id));

              return (
                <article className="product-card" key={product.id}>
                  <div
                    className="product-image"
                    style={{ backgroundColor: product.color }}
                  >
                    <span className="product-emoji">{product.emoji}</span>

                    {product.oldPrice > product.price && (
                      <span className="sale">
                        {Math.round(
                          (1 - product.price / product.oldPrice) * 100
                        )}
                        % OFF
                      </span>
                    )}

                    <button
                      className={
                        inWishlist
                          ? "wishlist-button selected"
                          : "wishlist-button"
                      }
                      aria-label="Toggle wishlist"
                      onClick={() => toggleWishlist(product.id)}
                      disabled={wishlistUpdating || authLoading}
                    >
                      <Heart
                        size={20}
                        fill={inWishlist ? "currentColor" : "none"}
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
                      <strong>{formatPrice(product.price)}</strong>

                      {product.oldPrice > product.price && (
                        <del>{formatPrice(product.oldPrice)}</del>
                      )}
                    </div>

                    <button
                      className="add-button"
                      onClick={() => addToCart(product)}
                      disabled={product.stock <= 0 || authLoading}
                    >
                      <ShoppingBag size={18} />
                      {product.stock <= 0 ? "Out of stock" : "Add to cart"}
                    </button>

                    <button
                      className="text-button"
                      onClick={() => openProductDetails(product)}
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
              <p>Try another search or category.</p>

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

        <p>Making everyday shopping a little more special.</p>

        <p className="copyright">
          © {new Date().getFullYear()} ShopSphere. All rights reserved.
        </p>
      </footer>

      {/* PRODUCT DETAILS, REVIEWS AND RECOMMENDATIONS */}
      {selectedProduct && (
        <div className="overlay modal-overlay" onClick={closeProductDetails}>
          <div
            className="product-modal"
            onClick={(event) => event.stopPropagation()}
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
              style={{ backgroundColor: selectedProduct.color }}
            >
              <span className="product-emoji">{selectedProduct.emoji}</span>
            </div>

            <span className="eyebrow">{selectedProduct.category}</span>

            <h2>{selectedProduct.name}</h2>

            <div className="price-row">
              <strong>{formatPrice(selectedProduct.price)}</strong>
              {selectedProduct.oldPrice > selectedProduct.price && (
                <del>{formatPrice(selectedProduct.oldPrice)}</del>
              )}
            </div>

            <div className="rating">
              <Star size={17} fill="currentColor" />
              {getProductRating(selectedProduct).rating.toFixed(1)}
              <span>
                ({getProductReviews(selectedProduct.id).length} reviews)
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
              onClick={() => addToCart(selectedProduct)}
            >
              <ShoppingBag size={18} />
              Add to cart
            </button>

            <div className="product-reviews">
              <span className="eyebrow">CUSTOMER FEEDBACK</span>
              <h3>
                <MessageCircle size={19} />
                Customer Reviews
              </h3>

              <form onSubmit={submitReview}>
                <label>Your Rating</label>

                <div className="review-stars">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setReviewRating(rating)}
                      aria-label={`Rate ${rating} stars`}
                    >
                      <Star
                        size={24}
                        fill={rating <= reviewRating ? "currentColor" : "none"}
                      />
                    </button>
                  ))}
                </div>

                <label htmlFor="reviewText">Write your review</label>

                <textarea
                  id="reviewText"
                  value={reviewText}
                  onChange={(event) => setReviewText(event.target.value)}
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
                {getProductReviews(selectedProduct.id).length === 0 ? (
                  <div className="panel-empty">
                    <MessageCircle size={30} />
                    <p>No reviews yet. Be the first to review!</p>
                  </div>
                ) : (
                  getProductReviews(selectedProduct.id).map((review) => (
                    <div className="review-item" key={review.id}>
                      <div className="review-heading">
                        <strong>{review.user}</strong>
                        <span>
                          {new Date(review.date).toLocaleDateString("en-IN")}
                        </span>
                      </div>

                      <div className="review-stars static">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={15}
                            fill={star <= review.rating ? "currentColor" : "none"}
                          />
                        ))}
                      </div>

                      <p>{review.comment}</p>

                      {currentUser?.full_name === review.user && (
                        <button
                          className="text-button"
                          onClick={() =>
                            deleteReview(selectedProduct.id, review.id)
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
              <span className="eyebrow">YOU MAY ALSO LIKE</span>
              <h3>Recommended Products</h3>

              <div className="recommendations-grid">
                {getRecommendations(selectedProduct).map((product) => (
                  <button
                    className="recommendation-card"
                    key={product.id}
                    onClick={() => openProductDetails(product)}
                  >
                    <div
                      className="recommendation-image"
                      style={{ backgroundColor: product.color }}
                    >
                      <span>{product.emoji}</span>
                    </div>

                    <strong>{product.name}</strong>
                    <span>{formatPrice(product.price)}</span>
                  </button>
                ))}
              </div>

              {getRecommendations(selectedProduct).length === 0 && (
                <p>No similar products available right now.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SIDE PANEL */}
      {activePanel && (
        <div className="overlay" onClick={() => setActivePanel("")}>
          <aside
            className="side-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="panel-heading">
              {/* <h2>
                {activePanel === "cart"
                  ? "Your Shopping Cart"
                  : activePanel === "wishlist"
                  ? "Your Wishlist"
                  : currentUser
                  ? "Your Profile"
                  : "Welcome to ShopSphere"}
              </h2> */}

              {/* <button
                className="close-button"
                onClick={() => setActivePanel("")}
                aria-label="Close panel"
              >
                <X />
              </button> */}
            </div>

            {/* CART */}
            {activePanel === "cart" && (
              <>
                {cart.length === 0 ? (
                  <div className="panel-empty">
                    <ShoppingBag size={42} />
                    <h3>Your cart is empty</h3>
                    <p>Discover something you'll love.</p>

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
                        <div className="cart-item" key={item.cartItemId}>
                          <div
                            className="cart-emoji"
                            style={{ background: item.color }}
                          >
                            {item.emoji}
                          </div>

                          <div className="cart-details">
                            <strong>{item.name}</strong>

                            <span>{formatPrice(item.price)}</span>

                            {item.stock <= 0 && (
                              <small className="stock-warning">
                                Out of stock
                              </small>
                            )}

                            <div className="quantity-control">
                              <button
                                onClick={() =>
                                  changeQuantity(item.cartItemId, -1)
                                }
                                aria-label="Decrease quantity"
                              >
                                <Minus size={14} />
                              </button>

                              <span>{item.quantity}</span>

                              <button
                                onClick={() =>
                                  changeQuantity(item.cartItemId, 1)
                                }
                                aria-label="Increase quantity"
                                disabled={item.quantity >= item.stock}
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>

                          <button
                            className="remove-button"
                            onClick={() =>
                              handleRemoveCartItem(item.cartItemId)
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
                        <strong>{formatPrice(cartTotal)}</strong>
                      </div>

                      <p>Shipping and taxes calculated at checkout.</p>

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

                  <span className="profile-role">{currentUser.role}</span>

                  <button
                    className="logout-button"
                    onClick={() => {
                      logoutUser();
                      setCurrentUser(null);
                      setCart([]);
                      setWishlist([]);
                      setActivePanel("");
                      notify("You have been logged out.");
                    }}
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <AuthPage
                  onClose={() => setActivePanel("")}
                  onAuthenticated={async (user) => {
                    setCurrentUser(user);
                    setActivePanel("");

                    await Promise.all([
                      loadBackendCart(),
                      loadBackendWishlist(),
                    ]);
                  }}
                />
              ))}

            {/* WISHLIST */}
            {activePanel === "wishlist" && (
              <div className="panel-items">
                {!currentUser ? (
                  <div className="panel-emptyy">
                    <Heart size={42} />
                    <h3>Login to view your wishlist</h3>
                    <p>Your saved products will appear here.</p>

                    <button
                      className="primary-button"
                      onClick={() => setActivePanel("profile")}
                    >
                      Login
                    </button>
                  </div>
                ) : wishlist.length === 0 ? (
                  <div className="panel-empty">
                    <Heart size={42} />
                    <h3>Your wishlist is empty</h3>
                    <p>Save products you love here.</p>
                  </div>
                ) : (
                  products
                    .filter((product) =>
                      wishlist.includes(Number(product.id))
                    )
                    .map((product) => (
                      <div className="cart-item" key={product.id}>
                        <div
                          className="cart-emoji"
                          style={{ background: product.color }}
                        >
                          {product.emoji}
                        </div>

                        <div className="cart-details">
                          <strong>{product.name}</strong>
                          <span>{formatPrice(product.price)}</span>

                          <button
                            className="text-button"
                            onClick={() => addToCart(product)}
                            disabled={product.stock <= 0}
                          >
                            {product.stock <= 0
                              ? "Out of stock"
                              : "Add to cart"}
                          </button>
                        </div>

                        <button
                          className="remove-button"
                          onClick={() => toggleWishlist(product.id)}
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
      {notification && <div className="app-notification">{notification}</div>}
    </div>
  );
}

export default App;
