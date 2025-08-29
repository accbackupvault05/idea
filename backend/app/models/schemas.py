from pydantic import BaseModel, Field, validator
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid

class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    message: str = Field(..., min_length=1, max_length=1000)
    is_user: bool
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    source_pages: Optional[List[int]] = None
    confidence_score: Optional[float] = None

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    session_id: str
    patient_age: Optional[int] = Field(None, ge=0, le=150)
    
    @validator('message')
    def validate_message(cls, v):
        if not v.strip():
            raise ValueError('Message cannot be empty')
        return v.strip()

class ChatResponse(BaseModel):
    message: str
    source_pages: Optional[List[int]] = None
    confidence_score: Optional[float] = None
    is_from_pdf: bool = False
    disclaimer: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class SessionCreate(BaseModel):
    patient_age: Optional[int] = Field(None, ge=0, le=150)

class SessionResponse(BaseModel):
    session_id: str
    created_at: datetime
    patient_age: Optional[int] = None

class PDFUploadResponse(BaseModel):
    filename: str
    file_id: str
    pages_processed: int
    chunks_created: int
    upload_timestamp: datetime = Field(default_factory=datetime.utcnow)

class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    top_k: int = Field(5, ge=1, le=20)
    min_similarity: float = Field(0.3, ge=0.0, le=1.0)
    
    @validator('query')
    def validate_query(cls, v):
        if not v.strip():
            raise ValueError('Query cannot be empty')
        return v.strip()

class HealthCheck(BaseModel):
    status: str = "healthy"
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    version: str = "1.0.0"

class ErrorResponse(BaseModel):
    error: str
    detail: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class DocumentChunk(BaseModel):
    id: str
    content: str
    page_number: int
    file_id: str
    embedding: Optional[List[float]] = None

class SearchResult(BaseModel):
    content: str
    page_number: int
    file_id: str
    similarity_score: float