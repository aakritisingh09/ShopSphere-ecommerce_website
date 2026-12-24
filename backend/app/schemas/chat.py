
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field



class ChatMessageRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=1000
    )

    conversation_id: int | None = None

    session_id: str = Field(
        min_length=20,
        max_length=100
    )



class ChatMessageResponse(BaseModel):
    id: int
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime

    model_config = {
        "from_attributes": True
    }


class ChatConversationResponse(BaseModel):
    id: int
    title: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True
    }


class ChatReplyResponse(BaseModel):
    conversation_id: int
    reply: str
    messages: list[ChatMessageResponse]
