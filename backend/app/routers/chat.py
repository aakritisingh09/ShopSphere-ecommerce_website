
import os
import re
import logging

from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials,
)
from jose import jwt, JWTError
from sqlalchemy import or_
from sqlalchemy.orm import Session

from openai import OpenAI
from langdetect import detect, LangDetectException

from app.database import get_db
from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.chat import ChatConversation, ChatMessage
from app.schemas.chat import ChatMessageRequest
from app.utils.tokens import SECRET_KEY, ALGORITHM


# ============================================================
# LOGGER AND ROUTER
# ============================================================

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/chat",
    tags=["ShopSphere Chatbot"],
)


# ============================================================
# OPENROUTER CONFIGURATION
# ============================================================

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

OPENROUTER_MODEL = os.getenv(
    "OPENROUTER_MODEL",
    "nvidia/nemotron-3.5-lightning:free",
)

client = (
    OpenAI(
        api_key=OPENROUTER_API_KEY,
        base_url="https://openrouter.ai/api/v1",
        default_headers={
            "HTTP-Referer": "http://localhost:5173",
            "X-Title": "ShopSphere",
        },
    )
    if OPENROUTER_API_KEY
    else None
)

print("OPENROUTER KEY LOADED:", bool(OPENROUTER_API_KEY))
print("OPENROUTER MODEL:", OPENROUTER_MODEL)
print(
    "OPENROUTER BASE URL:",
    client.base_url if client else None,
)


# ============================================================
# OPTIONAL JWT AUTHENTICATION
# Guests can chat without logging in.
# Logged-in users can access their own order information.
# ============================================================

optional_bearer = HTTPBearer(auto_error=False)


def get_optional_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        optional_bearer
    ),
    db: Session = Depends(get_db),
):
    if credentials is None:
        return None

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        user_id = payload.get("sub")

        if not user_id or not str(user_id).isdigit():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication token.",
            )

        current_user = (
            db.query(User)
            .filter(
                User.id == int(user_id),
                User.is_active.is_(True),
            )
            .first()
        )

        if not current_user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account not found or inactive.",
            )

        return current_user

    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        )


# ============================================================
# CHATBOT SYSTEM PROMPT
# ============================================================

SYSTEM_PROMPT = """
You are the official ShopSphere AI Shopping Assistant.

ShopSphere is an e-commerce shopping platform.

YOUR RESPONSIBILITIES:

1. Help customers discover products.
2. Recommend products using the supplied product database.
3. Compare products using actual database information.
4. Explain product prices, discounts, categories and stock.
5. Help customers understand shopping-related features.
6. Help authenticated customers check their own orders.
7. Explain order status and payment status using supplied data.
8. Guide guests to register or log in when they need personal
   account or order information.

IMPORTANT PRODUCT RULES:

- Use only the product information supplied in the context.
- Never invent product names, prices, discounts or stock.
- Never claim a product is available if its stock is zero.
- If a product is not found, clearly say that it was not found.
- Mention the actual price supplied by the database.
- Do not make up product specifications.

IMPORTANT ORDER RULES:

- Order information is private.
- Only use order information supplied for the currently
  authenticated customer.
- Never reveal another customer's orders.
- Never invent an order ID or tracking status.
- Do not expose shipping addresses, passwords, tokens,
  payment credentials or gateway information.
- You cannot cancel, modify or create orders.
- If the customer is not logged in, ask them to log in
  to access their personal order information.

IMPORTANT CHAT RULES:

- You are a ShopSphere assistant, not a general-purpose assistant.
- Politely redirect unrelated questions to ShopSphere topics.
- Answer in English.
- Keep answers helpful, friendly and concise.
- Do not claim to have performed an action that you have
  not actually performed.
"""


# ============================================================
# LANGUAGE VALIDATION
# ============================================================

def validate_language(message: str):

    # Reject common non-English scripts.
    non_english_scripts = re.search(
        r"[\u0900-\u097F\u0980-\u09FF\u0B80-\u0BFF"
        r"\u0C00-\u0C7F\u0D00-\u0D7F]",
        message,
    )

    if non_english_scripts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please communicate with ShopSphere chatbot in English.",
        )

    words = message.strip().split()

    # Very short messages are not reliable for language detection.
    if len(words) < 4:
        return

    try:
        detected_language = detect(message)

        if detected_language != "en":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please communicate with ShopSphere chatbot in English.",
            )

    except LangDetectException:
        return


# ============================================================
# SHOPSPHERE TOPIC VALIDATION
# ============================================================

ALLOWED_TERMS = {
    "shopsphere",
    "shop",
    "shopping",
    "product",
    "products",
    "price",
    "prices",
    "discount",
    "discounts",
    "offer",
    "offers",
    "stock",
    "available",
    "availability",
    "recommend",
    "recommendation",
    "compare",
    "category",
    "categories",
    "cart",
    "wishlist",
    "bag",
    "order",
    "orders",
    "delivery",
    "deliver",
    "shipping",
    "payment",
    "payments",
    "refund",
    "return",
    "returns",
    "track",
    "tracking",
    "status",
    "account",
    "profile",
    "login",
    "register",
    "signup",
    "sign",
    "help",
    "support",
    "customer",
    "service",
    "handbag",
    "bag",
    "bags",
    "shirt",
    "shirts",
    "dress",
    "dresses",
    "shoes",
    "shoe",
    "watch",
    "watches",
    "jewellery",
    "jewelry",
    "electronics",
    "phone",
    "laptop",
    "fashion",
    "men",
    "women",
    "kids",
    "beauty",
    "home",
    "accessories",
    "hi",
    "hello",
    "hey",
    "thanks",
    "thank",
    "bye",
}


def is_shopsphere_query(
    message: str,
    has_history: bool = False,
):
    words = set(
        re.findall(r"[a-zA-Z0-9]+", message.lower())
    )

    if words.intersection(ALLOWED_TERMS):
        return True

    # Allow follow-up messages in an existing conversation.
    if has_history:
        return True

    return False


# ============================================================
# PRODUCT DATABASE SEARCH
# ============================================================

def get_shop_products(
    db: Session,
    message: str | None = None,
):
    """
    Fetch active products from the database.

    If a customer provides search keywords, search product
    names, categories and descriptions.

    If no meaningful keywords are available, return the
    active product catalogue.
    """

    query = db.query(Product).filter(
        Product.is_active.is_(True)
    )

    if message:

        keywords = re.findall(
            r"[a-zA-Z0-9]+",
            message.lower(),
        )

        stop_words = {
            "show",
            "me",
            "the",
            "a",
            "an",
            "and",
            "or",
            "for",
            "of",
            "in",
            "on",
            "with",
            "available",
            "products",
            "product",
            "please",
            "recommend",
            "recommendation",
            "suggest",
            "find",
            "search",
            "want",
            "need",
            "what",
            "which",
            "are",
            "is",
            "can",
            "you",
            "give",
            "tell",
            "about",
            "do",
            "have",
            "there",
            "any",
            "some",
            "list",
            "display",
            "get",
            "all",
            "your",
        }

        keywords = [
            word
            for word in keywords
            if word not in stop_words and len(word) > 1
        ]

        if keywords:

            conditions = []

            for word in keywords:

                search_term = f"%{word}%"

                conditions.extend([
                    Product.name.ilike(search_term),
                    Product.category.ilike(search_term),
                    Product.description.ilike(search_term),
                ])

            query = query.filter(
                or_(*conditions)
            )

    products = (
        query
        .order_by(Product.created_at.desc())
        .limit(50)
        .all()
    )

    return [
        {
            "id": product.id,
            "name": product.name,
            "description": product.description or "",
            "price": float(product.price),
            "old_price": (
                float(product.old_price)
                if product.old_price is not None
                else None
            ),
            "category": product.category,
            "stock": product.stock,
            "available": product.stock > 0,
        }
        for product in products
    ]


# ============================================================
# CUSTOMER ORDER DATA
# Only the authenticated customer's orders are returned.
# ============================================================

def get_customer_orders(
    db: Session,
    current_user: User,
):
    if not current_user:
        return []

    orders = (
        db.query(Order)
        .filter(
            Order.user_id == current_user.id
        )
        .order_by(Order.created_at.desc())
        .limit(10)
        .all()
    )

    customer_orders = []

    for order in orders:

        order_items = []

        for item in order.items:

            order_items.append({
                "product_name": item.product_name,
                "price": float(item.price),
                "quantity": item.quantity,
                "subtotal": float(item.subtotal),
            })

        customer_orders.append({
            "order_id": order.id,
            "status": order.status,
            "payment_status": order.payment_status,
            "payment_method": order.payment_method,
            "total_amount": float(order.total_amount),
            "created_at": (
                order.created_at.isoformat()
                if order.created_at
                else None
            ),
            "items": order_items,
        })

    return customer_orders


# ============================================================
# CREATE OR GET CHAT CONVERSATION
# ============================================================

def get_or_create_conversation(
    db: Session,
    request: ChatMessageRequest,
    current_user: User | None,
):

    conversation = None

    if request.conversation_id:

        conversation = (
            db.query(ChatConversation)
            .filter(
                ChatConversation.id == request.conversation_id
            )
            .first()
        )

        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found.",
            )

        # Authenticated users can only access their own chats.
        if current_user:

            if conversation.user_id != current_user.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You cannot access this conversation.",
                )

        else:

            # Guests can only access their own guest conversations.
            if (
                conversation.user_id is not None
                or conversation.session_id != request.session_id
            ):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You cannot access this conversation.",
                )

        return conversation

    # Find the existing conversation for this user or guest.
    if current_user:

        conversation = (
            db.query(ChatConversation)
            .filter(
                ChatConversation.user_id == current_user.id,
                ChatConversation.is_active.is_(True),
            )
            .order_by(ChatConversation.updated_at.desc())
            .first()
        )

    else:

        conversation = (
            db.query(ChatConversation)
            .filter(
                ChatConversation.user_id.is_(None),
                ChatConversation.session_id == request.session_id,
                ChatConversation.is_active.is_(True),
            )
            .order_by(ChatConversation.updated_at.desc())
            .first()
        )

    if conversation:
        return conversation

    # Create a new conversation.
    conversation = ChatConversation(
        user_id=current_user.id if current_user else None,
        session_id=request.session_id,
        title=request.message[:60],
        is_active=True,
    )

    db.add(conversation)
    db.commit()
    db.refresh(conversation)

    return conversation


# ============================================================
# SAVE USER AND ASSISTANT MESSAGES
# ============================================================

def save_chat_exchange(
    db: Session,
    conversation: ChatConversation,
    user_message: str,
    assistant_message: str,
):

    user_chat = ChatMessage(
        conversation_id=conversation.id,
        role="user",
        content=user_message,
    )

    assistant_chat = ChatMessage(
        conversation_id=conversation.id,
        role="assistant",
        content=assistant_message,
    )

    db.add(user_chat)
    db.add(assistant_chat)

    conversation.updated_at = datetime.now(timezone.utc)

    db.commit()

    db.refresh(user_chat)
    db.refresh(assistant_chat)

    return {
        "conversation_id": conversation.id,
        "reply": assistant_message,
        "messages": [
            {
                "id": user_chat.id,
                "role": user_chat.role,
                "content": user_chat.content,
                "created_at": user_chat.created_at,
            },
            {
                "id": assistant_chat.id,
                "role": assistant_chat.role,
                "content": assistant_chat.content,
                "created_at": assistant_chat.created_at,
            },
        ],
    }


# ============================================================
# SEND CHAT MESSAGE
# POST /chat/message
# ============================================================

@router.post("/message")
def send_chat_message(
    request: ChatMessageRequest,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(
        get_optional_current_user
    ),
):

    message = request.message.strip()

    if not message:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message cannot be empty.",
        )

    if not client:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ShopSphere chatbot is temporarily unavailable. Please try again later.",
        )

    # Get or create conversation.
    conversation = get_or_create_conversation(
        db,
        request,
        current_user,
    )

    # Load recent conversation history.
    previous_messages = (
        db.query(ChatMessage)
        .filter(
            ChatMessage.conversation_id == conversation.id
        )
        .order_by(ChatMessage.created_at.desc())
        .limit(12)
        .all()
    )

    previous_messages.reverse()

    has_history = len(previous_messages) > 0

    # Validate language.
    validate_language(message)

    # Check whether the question is related to ShopSphere.
    if not is_shopsphere_query(
        message,
        has_history,
    ):

        reply = (
            "I am the ShopSphere shopping assistant. "
            "I can help you explore products, compare prices, "
            "check availability, understand shopping features "
            "and track your orders. What would you like help with?"
        )

        return save_chat_exchange(
            db,
            conversation,
            message,
            reply,
        )

    try:

        # Fetch actual products from the database.
        product_data = get_shop_products(
            db,
            message,
        )

        # Fetch orders only for the authenticated user.
        customer_orders = get_customer_orders(
            db,
            current_user,
        )

        # Prepare customer information.
        if current_user:

            customer_context = {
                "logged_in": True,
                "customer_name": current_user.full_name,
                "customer_orders": customer_orders,
            }

        else:

            customer_context = {
                "logged_in": False,
                "customer_name": None,
                "customer_orders": [],
                "instruction": (
                    "The customer is a guest. "
                    "Ask them to log in or register if they "
                    "want to access their personal orders."
                ),
            }

        # Database context for the AI.
        database_context = {
            "products": product_data,
            "customer": customer_context,
        }

        messages = [
            {
                "role": "system",
                "content": (
                    SYSTEM_PROMPT
                    + "\n\nCURRENT SHOPSPHERE DATABASE DATA:\n"
                    + str(database_context)
                    + "\n\nUse this database information "
                    "as the source of truth."
                ),
            }
        ]

        # Add previous conversation messages.
        for chat in previous_messages:

            if chat.role in ("user", "assistant"):

                messages.append({
                    "role": chat.role,
                    "content": chat.content,
                })

        # Add current customer message.
        messages.append({
            "role": "user",
            "content": message,
        })

        # Send request to OpenRouter.
        response = client.chat.completions.create(
            model=OPENROUTER_MODEL,
            messages=messages,
            temperature=0.3,
            max_tokens=500,
            extra_body={
                "reasoning": {
                    "effort": "none"
                }
            },
        )

        reply = response.choices[0].message.content

        if not reply:
            reply = (
                "I could not generate a response right now. "
                "Please try asking again."
            )

        # Save conversation exchange.
        return save_chat_exchange(
            db,
            conversation,
            message,
            reply.strip(),
        )

    except HTTPException:
        raise

    except Exception as error:

        logger.exception(
            "ShopSphere chatbot request failed: %s",
            error,
        )

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "The ShopSphere chatbot is temporarily "
                "unable to respond. Please try again."
            ),
        )


# ============================================================
# GET CHAT HISTORY
# GET /chat/history/{conversation_id}
# ============================================================

@router.get("/history/{conversation_id}")
def get_chat_history(
    conversation_id: int,
    session_id: str | None = None,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(
        get_optional_current_user
    ),
):

    conversation = (
        db.query(ChatConversation)
        .filter(
            ChatConversation.id == conversation_id
        )
        .first()
    )

    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )

    # Authenticated users can access only their own conversations.
    if current_user:

        if conversation.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot access this conversation.",
            )

    else:

        # Guest conversations require the matching session ID.
        if (
            conversation.user_id is not None
            or not session_id
            or conversation.session_id != session_id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot access this conversation.",
            )

    chat_messages = (
        db.query(ChatMessage)
        .filter(
            ChatMessage.conversation_id == conversation_id
        )
        .order_by(ChatMessage.created_at.asc())
        .limit(100)
        .all()
    )

    return {
        "conversation_id": conversation.id,
        "messages": [
            {
                "id": chat.id,
                "role": chat.role,
                "content": chat.content,
                "created_at": chat.created_at,
            }
            for chat in chat_messages
        ],
    }
