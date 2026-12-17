import AuthPage from "./AuthPage";
import { useMemo, useState, useEffect } from "react";
import { getCurrentUser, logoutUser } from "./api/auth";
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
} from "lucide-react";

const products = [
  { id: 1, name: "Wireless Headphones", category: "Electronics", price: 2499, oldPrice: 3999, rating: 4.8, emoji: "🎧", color: "#e9e5ff" },
  { id: 2, name: "Smart Watch Pro", category: "Electronics", price: 3299, oldPrice: 4999, rating: 4.7, emoji: "⌚", color: "#e1efff" },
  { id: 3, name: "Classic Sneakers", category: "Fashion", price: 1899, oldPrice: 2999, rating: 4.6, emoji: "👟", color: "#fff0e5" },
  { id: 4, name: "Premium Backpack", category: "Fashion", price: 1499, oldPrice: 2299, rating: 4.5, emoji: "🎒", color: "#e7f4e9" },
  { id: 5, name: "Modern Sunglasses", category: "Accessories", price: 999, oldPrice: 1599, rating: 4.4, emoji: "🕶️", color: "#fce8ee" },
  { id: 6, name: "Luxury Perfume", category: "Accessories", price: 1799, oldPrice: 2499, rating: 4.9, emoji: "🧴", color: "#f5eddf" },
  { id: 7, name: "Bluetooth Speaker", category: "Electronics", price: 1299, oldPrice: 1999, rating: 4.6, emoji: "🔊", color: "#e8e9ff" },
  { id: 8, name: "Minimal Desk Lamp", category: "Home & Living", price: 1199, oldPrice: 1899, rating: 4.5, emoji: "💡", color: "#fff4dc" },
  { id: 9, name: "Cozy Throw Blanket", category: "Home & Living", price: 899, oldPrice: 1499, rating: 4.7, emoji: "🛋️", color: "#f0f0f0" },
  { id: 10, name: "Fitness Tracker Band", category: "Sports", price: 1599, oldPrice: 2499, rating: 4.8, emoji: "🏃‍♂️", color: "#e0f7fa" },
  { id: 11, name: "Yoga Mat Pro", category: "Sports", price: 1299, oldPrice: 1999, rating: 4.6, emoji: "🧘‍♀️", color: "#fce4ec" },
  { id: 12, name: "Kids' Play Tent", category: "Kids", price: 1499, oldPrice: 2299, rating: 4.7, emoji: "🏕️", color: "#fffde7" },
  { id: 13, name: "Children's Storybook", category: "Kids", price: 499, oldPrice: 899, rating: 4.9, emoji: "📚", color: "#e8f5e9" },
  { id: 14, name: "Men's Casual Shirt", category: "Men", price: 1299, oldPrice: 1999, rating: 4.5, emoji: "👕", color: "#f3e5f5" },
  { id: 15, name: "Women's Summer Dress", category: "Women", price: 1599, oldPrice: 2499, rating: 4.6, emoji: "👗", color: "#fff3e0" },
  { id: 16, name: "GenZ Trendy Hoodie", category: "GenZ", price: 1799, oldPrice: 2799, rating: 4.8, emoji: "🧥", color: "#e1f5fe" },
  { id: 17, name: "Wireless Earbuds", category: "Electronics", price: 1999, oldPrice: 2999, rating: 4.7, emoji: "🎧", color: "#fce4ec" },
  { id: 18, name: "Smartphone G12", category: "Electronics", price: 14999, oldPrice: 19999, rating: 4.6, emoji: "📱", color: "#e8f5e9" },
  { id: 19, name: "Gaming Laptop X", category: "Electronics", price: 79999, oldPrice: 99999, rating: 4.9, emoji: "💻", color: "#f3e5f5" },
  { id: 20, name: "4K Ultra HD TV", category: "Electronics", price: 49999, oldPrice: 69999, rating: 4.8, emoji: "📺", color: "#fff3e0" },
  { id: 21, name: "Smart Home Hub", category: "Electronics", price: 5999, oldPrice: 8999, rating: 4.7, emoji: "🏠", color: "#e1f5fe" },
  { id: 22, name: "Wireless Charging Pad", category: "Electronics", price: 1999, oldPrice: 2999, rating: 4.6, emoji: "🔌", color: "#fce4ec" },
  { id: 23, name: "Noise-Canceling Headphones", category: "Electronics", price: 6999, oldPrice: 9999, rating: 4.8, emoji: "🎧", color: "#e8f5e9" },
  { id: 24, name: "Smart Thermostat", category: "Electronics", price: 8999, oldPrice: 12999, rating: 4.7, emoji: "🌡️", color: "#f3e5f5" },
  // { id: 25, name: "Portable Bluetooth Speaker", category: "Electronics", price: 2999, oldPrice: 4999, rating: 4.6, emoji: "🔊", color: "#fff3e0" },
];

const categories = ["All","Men","Women","Kids","GenZ","Electronics","Fashion","Sports","Accessories","Beauty","Home & Living"];

function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [activePanel, setActivePanel] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
  const restoreSession = async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setAuthLoading(false);
      return;
    }

    try {
      const user = await getCurrentUser();
      setCurrentUser(user);
    } catch (error) {
      logoutUser();
      setCurrentUser(null);
    } finally {
      setAuthLoading(false);
    }
  };

  restoreSession();
}, []);
  const [mobileMenu, setMobileMenu] = useState(false);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;

      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.category.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [category, search]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  function addToCart(product) {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);

      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { ...product, quantity: 1 }];
    });
  }

  function changeQuantity(id, amount) {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function toggleWishlist(id) {
    setWishlist((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function scrollToProducts() {
    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth",
    });
    setMobileMenu(false);
  }

  return (
    <div className="store">
      <div className="announcement">
        Free delivery on orders above ₹999 | Shop the latest collection
      </div>

      
<header className="header">
  {/* FIRST NAVIGATION ROW */}
  <div className="top-navbar">
    <a href="#home" className="brand">
      Shop<span>Sphere...</span>
    </a>

    <nav className={mobileMenu ? "navigation open" : "navigation"}>
      <a href="#home" onClick={() => setMobileMenu(false)}>Home</a>
      <a href="#shop" onClick={scrollToProducts}>Shop</a>
      <a href="#benefits" onClick={() => setMobileMenu(false)}>Why us</a>
    </nav>

    <button
      className="mobile-toggle"
      onClick={() => setMobileMenu(!mobileMenu)}
      aria-label="Toggle navigation"
    >
      {mobileMenu ? <X /> : <Menu />}
    </button>
  </div>

  {/* SECOND NAVIGATION ROW */}
  <div className="category-navbar">
    <nav className="category-navigation">
      {["ALL", "MEN", "WOMEN", "KIDS", "GENZ","ELECTRONICS","FASHION","SPORTS","ACCESSORIES","BEAUTY","HOME & LIVING","STUDIO"].map(
        (item) => (
          <a
            href="#shop"
            key={item}
            onClick={scrollToProducts}
            className="category-link"
          >
            {item}
            {item === "STUDIO" && <span className="new-label">NEW</span>}
          </a>
        )
      )}
    </nav>


    <div className="second-navbar-actions">
         <div className={ `search-box ${searchOpen ? "search-open" : ""}`}>
    <input
    type="search"
    placeholder="Search for products..."
    value={search}
    onChange={(event) => {
      setSearch(event.target.value);
      scrollToProducts();
    }}
    tabIndex={searchOpen ? 0 : -1}
  />
  <button
    type="button"
    className="search-toggle"
    onClick={() => setSearchOpen((prev) => !prev)}
    aria-label="Toggle search"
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
          {cartCount > 0 && (
            <span className="count">{cartCount}</span>
          )}
        </span>
        <span>Bag</span>
      </button>
    </div>
  </div>
</header>


      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">THE NEW COLLECTION 2027</span>
            <h1>Find your style. <span>Love your life.</span></h1>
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

        <section className="benefits" id="benefits">
          <div className="benefit">
            <Truck />
            <div><strong>Free Shipping</strong><span>On orders above ₹999</span></div>
          </div>
          <div className="benefit">
            <ShieldCheck />
            <div><strong>Secure Shopping</strong><span>Protected checkout</span></div>
          </div>
          <div className="benefit">
            <Headphones />
            <div><strong>Customer Support</strong><span>Here to help you</span></div>
          </div>
        </section>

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


<div className="product-grid">
  {filteredProducts.map((product) => (
    <article className="product-card" key={product.id}>
      {/* Product image */}
      <div
        className="product-image"
        style={{ backgroundColor: product.color }}
      >
        <span className="product-emoji">{product.emoji}</span>

        <span className="sale">
          {Math.round(
            (1 - product.price / product.oldPrice) * 100
          )}% OFF
        </span>

        <button
          className={
            wishlist.includes(product.id)
              ? "wishlist-button selected"
              : "wishlist-button"
          }
          aria-label="Toggle wishlist"
          onClick={() => toggleWishlist(product.id)}
        >
          <Heart
            size={20}
            fill={
              wishlist.includes(product.id)
                ? "currentColor"
                : "none"
            }
          />
        </button>
      </div>

      {/* Product details */}
      <div className="product-info">
        <div className="product-meta">
          <span className="product-category">
            {product.category}
          </span>

          <span className="rating">
            <Star size={16} fill="currentColor" />
            {product.rating}
          </span>
        </div>

        <h3>{product.name}</h3>

        <div className="price-row">
          <strong>
            ₹{product.price.toLocaleString("en-IN")}
          </strong>
          <del>
            ₹{product.oldPrice.toLocaleString("en-IN")}
          </del>
        </div>

        <button
          className="add-button"
          onClick={() => addToCart(product)}
        >
          <ShoppingBag size={18} />
          Add to cart
        </button>
      </div>
    </article>
  ))}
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

      <footer className="footer">
        <a href="#home" className="brand_footer">Shop<span>Sphere...</span></a>
        <p>Making everyday shopping a little more special.</p>
        <p className="copyright">© 2026 ShopSphere.. All rights reserved.</p>
      </footer>

      {activePanel && (
        <div className="overlay" onClick={() => setActivePanel("")}>
          <aside className="side-panel" onClick={(event) => event.stopPropagation()}>
            <div className="panel-heading">
              <h2>
                  {activePanel === "cart"
                  ? "Your Shopping Cart"
                  : activePanel === "wishlist"
                  ? "Your Wishlist"
                  : "Welcome to ShopSphere"}
              </h2>
              <button className="close-button" onClick={() => setActivePanel("")}>
                <X />
              </button>
            </div>

            {activePanel === "cart" && (
              <>
                {cart.length === 0 ? (
                  <div className="panel-emptyy">
                    <ShoppingBag size={42} />
                    <h3>Your cart is empty</h3>
                    <p>Discover something you'll love.</p>
                    <button className="primary-button" onClick={() => {
                      setActivePanel("");
                      scrollToProducts();
                    }}>
                      Start shopping
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="panel-items">
                      {cart.map((item) => (
                        <div className="cart-item" key={item.id}>
                          <div className="cart-emoji" style={{ background: item.color }}>
                            {item.emoji}
                          </div>
                          <div className="cart-details">
                            <strong>{item.name}</strong>
                            <span>₹{item.price.toLocaleString("en-IN")}</span>
                            <div className="quantity-control">
                              <button onClick={() => changeQuantity(item.id, -1)}><Minus size={14} /></button>
                              <span>{item.quantity}</span>
                              <button onClick={() => changeQuantity(item.id, 1)}><Plus size={14} /></button>
                            </div>
                          </div>
                          <button className="remove-button" onClick={() => setCart((current) => current.filter((p) => p.id !== item.id))}>
                            <Trash2 size={17} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="cart-summary">
                      <div className="total-row">
                        <span>Subtotal</span>
                        <strong>₹{cartTotal.toLocaleString("en-IN")}</strong>
                      </div>
                      <p>Shipping and taxes calculated at checkout.</p>
                      <button className="primary-button checkout-button" disabled>
                        Checkout coming soon
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
            {activePanel === "profile" && (
            currentUser ? (
            <div className="profile-content">
            <div className="profile-avatar">
            <UserRound size={36} />
            </div>

          <h3>{currentUser.full_name}</h3>
          <p>{currentUser.email}</p>

          <span className="profile-role">
          {currentUser.role}
          </span>

          <button
          className="logout-button"
          onClick={() => {
          logoutUser();
          setCurrentUser(null);
          setActivePanel("");
        }}
      >
        Logout
      </button>
      </div>
    ) : (
    <AuthPage
      onClose={() => setActivePanel("")}
      onAuthenticated={(user) => {
        setCurrentUser(user);
        setActivePanel("");
      }}
    />
  )
)}

            {activePanel === "wishlist" && (
              <div className="panel-items">
                {wishlist.length === 0 ? (
                  <div className="panel-empty">
                    <Heart size={42} />
                    <h3>Your wishlist is empty</h3>
                    <p>Save products you love here.</p>
                  </div>
                ) : (
                  products
                    .filter((product) => wishlist.includes(product.id))
                    .map((product) => (
                      <div className="cart-item" key={product.id}>
                        <div className="cart-emoji" style={{ background: product.color }}>
                          {product.emoji}
                        </div>
                        <div className="cart-details">
                          <strong>{product.name}</strong>
                          <span>₹{product.price.toLocaleString("en-IN")}</span>
                          <button className="text-button" onClick={() => {
                            addToCart(product);
                            setActivePanel("cart");
                          }}>
                            Add to cart
                          </button>
                        </div>
                        <button className="remove-button" onClick={() => toggleWishlist(product.id)}>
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
    </div>
  );
}

export default App;
