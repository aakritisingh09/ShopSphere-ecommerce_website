
import API from "./axios";

const SESSION_KEY = "shopsphere_chat_session";
const CONVERSATION_KEY = "shopsphere_chat_conversation";

// Get or create a persistent chat session ID.
export const getChatSessionId = () => {
  let sessionId = localStorage.getItem(SESSION_KEY);

  if (!sessionId) {
    sessionId = `shopsphere-${crypto.randomUUID()}`;
    localStorage.setItem(SESSION_KEY, sessionId);
  }

  return sessionId;
};

// Get the saved conversation ID.
export const getChatConversationId = () => {
  const value = localStorage.getItem(CONVERSATION_KEY);
  return value ? Number(value) : null;
};

// Save the conversation ID returned by the backend.
export const saveChatConversationId = (conversationId) => {
  if (conversationId) {
    localStorage.setItem(
      CONVERSATION_KEY,
      String(conversationId)
    );
  }
};

// Send a message to the chatbot.
export const sendChatMessage = async (message) => {
  const response = await API.post("/chat/message", {
    message,
    session_id: getChatSessionId(),
    conversation_id: getChatConversationId(),
  });

  if (response.data.conversation_id) {
    saveChatConversationId(response.data.conversation_id);
  }

  return response.data;
};

// Retrieve previous conversation messages.
export const getChatHistory = async () => {
  const conversationId = getChatConversationId();

  if (!conversationId) {
    return [];
  }

  try {
    const response = await API.get(
      `/chat/history/${conversationId}`,
      {
        params: {
          session_id: getChatSessionId(),
        },
      }
    );

    return Array.isArray(response.data)
      ? response.data
      : response.data.messages || [];

  } catch (error) {
    // The saved conversation no longer exists.
    if (error.response?.status === 404) {
      console.warn(
        "Previous chat conversation not found. Starting a new conversation."
      );

      localStorage.removeItem(CONVERSATION_KEY);

      return [];
    }

    throw error;
  }
};