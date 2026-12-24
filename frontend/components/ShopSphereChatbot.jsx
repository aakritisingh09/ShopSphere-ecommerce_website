
import { useEffect, useRef, useState } from "react";
import { sendChatMessage, getChatHistory } from "../src/api/chat";
import "./ShopSphereChatbot.css";

const suggestions = [
  "Show me available products",
  "What are your best products?",
  "Help me with my order",
  "What payment options are available?",
];

const WELCOME_MESSAGE = {
  role: "assistant",
  content:
    "Hi! Welcome to ShopSphere. 🛍️ I'm your shopping assistant. How can I help you today?",
};

export default function ShopSphereChatbot({
  products = [],
  onProductClick,
  onAddToCart,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(true);

  const messagesEndRef = useRef(null);

  // Load previous chat history.
  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      try {
        const history = await getChatHistory();

        if (active && history.length > 0) {
          setMessages(history);
          setShowSuggestions(false);
        }
      } catch (err) {
        console.error("Chat history loading failed:", err);
      }
    };

    loadHistory();

    return () => {
      active = false;
    };
  }, []);

  // Automatically scroll to latest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Find products mentioned in a response.
  const getMentionedProducts = (content) => {
    if (!content || !products.length) return [];

    const sortedProducts = [...products]
      .filter((product) => product.name)
      .sort((a, b) => b.name.length - a.name.length);

    const mentioned = sortedProducts.filter((product) => {
      const escapedName = product.name.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const pattern = new RegExp(
        `(^|[^a-zA-Z0-9])${escapedName}($|[^a-zA-Z0-9])`,
        "i"
      );

      return pattern.test(content);
    });

    return Array.from(
      new Map(
        mentioned.map((product) => [product.id, product])
      ).values()
    );
  };

  // Add an assistant response.
  const addAssistantMessage = (content, extra = {}) => {
    setMessages((previous) => [
      ...previous,
      {
        role: "assistant",
        content,
        ...extra,
      },
    ]);
  };

  // Send a message to the chatbot API.
  const handleSend = async (text = input) => {
    const message = text.trim();

    if (!message || loading) return;

    setError("");
    setInput("");
    setShowSuggestions(false);

    setMessages((previous) => [
      ...previous,
      { role: "user", content: message },
    ]);

    setLoading(true);

    try {
      const data = await sendChatMessage(message);

      addAssistantMessage(data.reply);
    } catch (err) {
      console.error("Chatbot error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to connect right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle option 1: Show all available products.
  const showAvailableProducts = () => {
    const availableProducts = products.filter(
      (product) => Number(product.stock) > 0
    );

    if (!availableProducts.length) {
      addAssistantMessage(
        "Sorry! No products are currently available."
      );
      return;
    }

    addAssistantMessage(
      `Here are ${availableProducts.length} products currently available at ShopSphere. 🛍️`,
      { productIds: availableProducts.map((product) => product.id) }
    );
  };

  // Handle option 2: Recommend a random product.
  const showRandomProduct = () => {
    const availableProducts = products.filter(
      (product) => Number(product.stock) > 0
    );

    if (!availableProducts.length) {
      addAssistantMessage(
        "Sorry! No products are currently in stock."
      );
      return;
    }

    const randomProduct =
      availableProducts[
        Math.floor(Math.random() * availableProducts.length)
      ];

    addAssistantMessage(
      "✨ Here's a product recommendation for you!",
      { productIds: [randomProduct.id] }
    );
  };

  // Handle option 3: Order support.
  const showOrderHelp = async () => {
    await handleSend("Help me with my order. Explain how I can track my order, check its status, or get support.");
  };

  // Handle option 4: Payment information.
  const showPaymentOptions = async () => {
    await handleSend("What payment options are available on ShopSphere? Please explain the supported payment methods.");
  };

  // Handle all four quick options.
  const handleSuggestion = (suggestion) => {
    if (loading) return;

    setError("");
    setShowSuggestions(false);

    if (suggestion === "Show me available products") {
      setMessages((previous) => [
        ...previous,
        { role: "user", content: suggestion },
      ]);

      showAvailableProducts();
      return;
    }

    if (suggestion === "What are your best products?") {
      setMessages((previous) => [
        ...previous,
        { role: "user", content: suggestion },
      ]);

      showRandomProduct();
      return;
    }

    if (suggestion === "Help me with my order") {
      showOrderHelp();
      return;
    }

    if (suggestion === "What payment options are available?") {
      showPaymentOptions();
    }
  };

  // Return to the four quick options.
  const handleRefresh = () => {
    if (loading) return;

    setError("");
    setInput("");
    setMessages([WELCOME_MESSAGE]);
    setShowSuggestions(true);
  };

  // Handle Enter key.
  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  // Find the latest assistant message.
  const latestAssistantIndex = messages.reduce(
    (latest, message, index) =>
      message.role === "assistant" ? index : latest,
    -1
  );

  return (
    <div className="shopsphere-chatbot">

      {!isOpen && (
        <button
          className="chatbot-launcher"
          onClick={() => setIsOpen(true)}
          aria-label="Open ShopSphere assistant"
        >
          <span>💬</span>
          <span className="chatbot-launcher-text">
            Chat with us
          </span>
        </button>
      )}

      {isOpen && (
        <div className="chatbot-window">

          {/* Header */}
          <div className="chatbot-header">
            <div className="chatbot-brand">
              <div className="chatbot-avatar">🛍️</div>

              <div>
                <h3>ShopSphere Assistant</h3>
                <p>
                  <span className="chatbot-online-dot" />
                  Here to help you shop
                </p>
              </div>
            </div>

            <button
              className="chatbot-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
            >
              ×
            </button>
          </div>

          {/* Messages */}
          <div className="chatbot-messages">

            <div className="chatbot-date-label">
              SHOPSPHERE SUPPORT
            </div>

            {messages.map((message, index) => {
              const mentionedProducts =
                message.role === "assistant"
                  ? message.productIds
                    ? products.filter((product) =>
                        message.productIds.includes(product.id)
                      )
                    : getMentionedProducts(message.content)
                  : [];

              return (
                <div
                  key={message.id || index}
                  className={`chatbot-message-row ${
                    message.role === "user"
                      ? "user-message-row"
                      : "assistant-message-row"
                  }`}
                >

                  {message.role === "assistant" && (
                    <div className="chatbot-small-avatar">
                      🛍️
                    </div>
                  )}

                  <div
                    className={`chatbot-message ${
                      message.role === "user"
                        ? "user-message"
                        : "assistant-message"
                    }`}
                  >

                    {/* Message text */}
                    {message.content && (
                      <div className="chatbot-message-content">
                        {message.content}
                      </div>
                    )}

                    {/* Separate product tiles */}
                    {mentionedProducts.length > 0 && (
                      <div className="chatbot-product-list">

                        {mentionedProducts.map((product) => (
                          <div
                            className="chatbot-product-card"
                            key={product.id}
                          >

                            <div className="chatbot-product-emoji">
                              {product.emoji || "🛍️"}
                            </div>

                            <div className="chatbot-product-info">
                              <h4>{product.name}</h4>

                              <p className="chatbot-product-price">
                                ₹
                                {Number(
                                  product.price || 0
                                ).toLocaleString("en-IN")}
                              </p>

                              {Number(product.old_price ?? product.oldPrice ?? 0) >
                                Number(product.price || 0) && (
                                <p className="chatbot-product-old-price">
                                  ₹
                                  {Number(
                                    product.old_price ??
                                      product.oldPrice
                                  ).toLocaleString("en-IN")}
                                </p>
                              )}

                              <p className="chatbot-product-stock">
                                {Number(product.stock) > 0
                                  ? `${product.stock} in stock`
                                  : "Out of stock"}
                              </p>
                            </div>

                            {/* Separate action buttons */}
                            <div className="chatbot-product-actions">

                              <button
                                type="button"
                                className="chatbot-view-product"
                                onClick={() => {
                                  setIsOpen(false);
                                  onProductClick?.(product);
                                }}
                              >
                                View Details
                              </button>

                              <button
                                type="button"
                                className="chatbot-add-cart"
                                disabled={
                                  Number(product.stock) <= 0 ||
                                  !onAddToCart
                                }
                                onClick={() => {
                                  setIsOpen(false);
                                  onAddToCart?.(product);
                                }}
                              >
                                {Number(product.stock) > 0
                                  ? "Add to Cart"
                                  : "Out of Stock"}
                              </button>

                            </div>
                          </div>
                        ))}

                      </div>
                    )}

                    {/* Refresh button */}
                    {message.role === "assistant" &&
                      index === latestAssistantIndex && (
                        <div className="chatbot-response-actions">
                          <button
                            type="button"
                            className="chatbot-refresh"
                            onClick={handleRefresh}
                            disabled={loading}
                            title="Show quick options"
                          >
                            ↻ Show Quick Options
                          </button>
                        </div>
                      )}

                  </div>
                </div>
              );
            })}

            {/* Typing indicator */}
            {loading && (
              <div className="chatbot-message-row assistant-message-row">
                <div className="chatbot-small-avatar">
                  🛍️
                </div>

                <div className="chatbot-message assistant-message chatbot-typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            {error && (
              <div className="chatbot-error">
                {error}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Four quick options */}
          {showSuggestions && (
            <div className="chatbot-suggestions">
              <p>Quick questions</p>

              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => handleSuggestion(suggestion)}
                  disabled={loading}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="chatbot-input-area">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about ShopSphere..."
              rows={1}
              maxLength={1000}
              disabled={loading}
            />

            <button
              className="chatbot-send"
              onClick={() => handleSend()}
              disabled={!input.trim() || loading}
              aria-label="Send message"
            >
              ➤
            </button>
          </div>

          <div className="chatbot-footer">
            Powered by ShopSphere AI
          </div>

        </div>
      )}
    </div>
  );
}
