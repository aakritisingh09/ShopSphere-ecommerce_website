
import API from "./axios";

const SESSION_KEY = "shopsphere_chat_session";
const CONVERSATION_KEY = "shopsphere_chat_conversation";

export const getChatSessionId = () => {
  let sessionId = localStorage.getItem(SESSION_KEY);

  if (!sessionId) {
    sessionId = `shopsphere-${crypto.randomUUID()}`;
    localStorage.setItem(SESSION_KEY, sessionId);
  }

  return sessionId;
};

const getAuthenticatedUserKey = () => {
  const token = localStorage.getItem("access_token");

  if (!token) return null;

  try {
    const payload = token.split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(normalized));
    return decoded.sub ? `user_${decoded.sub}` : "authenticated";
  } catch {
    return "authenticated";
  }
};

const getConversationStorageKey = () => {
  const userKey = getAuthenticatedUserKey();

  return userKey
    ? `${CONVERSATION_KEY}_${userKey}`
    : `${CONVERSATION_KEY}_guest_${getChatSessionId()}`;
};

export const getChatConversationId = () => {
  const value = localStorage.getItem(getConversationStorageKey());
  return value ? Number(value) : null;
};

export const saveChatConversationId = (conversationId) => {
  if (conversationId) {
    localStorage.setItem(
      getConversationStorageKey(),
      String(conversationId)
    );
  }
};

export const clearChatConversationId = () => {
  localStorage.removeItem(getConversationStorageKey());
};

export const sendChatMessage = async (message) => {
  const conversationId = getChatConversationId();

  const payload = {
    message,
    session_id: getChatSessionId(),
    conversation_id: conversationId,
  };

  try {
    const response = await API.post("/chat/message", payload);

    if (response.data.conversation_id) {
      saveChatConversationId(response.data.conversation_id);
    }

    return response.data;
  } catch (error) {
    if (error.response?.status !== 403 || !conversationId) {
      throw error;
    }

    clearChatConversationId();

    const retryResponse = await API.post("/chat/message", {
      ...payload,
      conversation_id: null,
    });

    if (retryResponse.data.conversation_id) {
      saveChatConversationId(retryResponse.data.conversation_id);
    }

    return retryResponse.data;
  }
};

export const getChatHistory = async () => {
  const conversationId = getChatConversationId();

  if (!conversationId) return [];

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
    if (
      error.response?.status === 403 ||
      error.response?.status === 404
    ) {
      clearChatConversationId();
      return [];
    }

    throw error;
  }
};
