from sqlalchemy import(
    Column,
    Integer,
    String,
    Text,
    ForeignKey,
    DateTime,
    Boolean,
    Index,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base

class ChatConversation(Base):
    __tablename__ ="chat_conversations"
    
    id = Column(
        Integer,
        primary_key=True,
        index=True
    )
    
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True
    )
    session_id = Column(
        String(100),
        nullable=True,
        index=True
    )
    title=Column(
        String(200),
        nullable=True
    )
    is_active=Column(
        Boolean,
        default=True,
        nullable=False
    )
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    updated_at=Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )
    user = relationship(
        "User",
        back_populates="chat_conversations"
    )
    messages = relationship(
        "ChatMessage",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="ChatMessage.created_at"
    )
    
class ChatMessage(Base):
    __tablename__ ="chat_messages"
    
    id = Column(
        Integer,
        primary_key=True,
        index=True
    )
    conversation_id =Column(
        Integer,
        ForeignKey(
            "chat_conversations.id",
            ondelete="CASCADE"
        ),
        nullable=False,
        index=True
    )
    role=Column(
        String(20),
        nullable=False
    )
    content=Column(
        Text,
        nullable=False
    )
    
    created_at=Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    conversation = relationship(
        "ChatConversation",
        back_populates="messages"
    )
    
    __table_args__ =(
        Index(
            "ix_chat_message_conversation_created",
            "conversation_id",
            "created_at"
        ),
    )
    