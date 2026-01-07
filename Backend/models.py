from pydantic import BaseModel, Field, validator
from typing import List, Optional, Dict, Any
from datetime import datetime

# Model for creating a new session
class SessionCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="Session name")
    
    @validator('name')
    def name_must_not_be_empty(cls, v):
        if not v or v.strip() == "":
            raise ValueError('Session name cannot be empty')
        return v.strip()

# Model for session data
class CodeSession(BaseModel):
    session_id: str = Field(..., description="Unique session identifier")
    name: str = Field(..., description="Session name")
    created_at: datetime = Field(default_factory=datetime.utcnow, description="Session creation timestamp")
    history: List[Dict[str, Any]] = Field(default=[], description="Chat history")
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

# Model for code analysis requests
class CodeRequest(BaseModel):
    session_id: str = Field(..., description="Session ID to associate this request with")
    code: str = Field(..., min_length=1, description="Code snippet or requirements")
    language: str = Field(..., description="Programming language")
    action: str = Field(..., description="Action to perform: explain, debug, generate, or improve")
    
    @validator('code')
    def code_must_not_be_empty(cls, v):
        if not v or v.strip() == "":
            raise ValueError('Code cannot be empty')
        return v
    
    @validator('action')
    def action_must_be_valid(cls, v):
        valid_actions = ['explain', 'debug', 'generate', 'improve']
        if v.lower() not in valid_actions:
            raise ValueError(f'Action must be one of: {", ".join(valid_actions)}')
        return v.lower()
    
    @validator('language')
    def language_must_not_be_empty(cls, v):
        if not v or v.strip() == "":
            raise ValueError('Language cannot be empty')
        return v.lower()

# Model for general chat messages
class ChatMessage(BaseModel):
    session_id: str = Field(..., description="Session ID to associate this message with")
    message: str = Field(..., min_length=1, max_length=5000, description="User's message")
    
    @validator('message')
    def message_must_not_be_empty(cls, v):
        if not v or v.strip() == "":
            raise ValueError('Message cannot be empty')
        return v