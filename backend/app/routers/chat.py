from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
import logging
from app.services.chat_service import ChatService
from app.services.session_service import SessionService
from app.dependencies import get_chat_service, get_session_service
from app.models.schemas import (
    ChatRequest, ChatResponse, ChatMessage, 
    SessionCreate, SessionResponse, ErrorResponse
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["Chat"])

@router.post("/session", response_model=SessionResponse)
async def create_chat_session(
    session_data: SessionCreate,
    session_service: SessionService = Depends(get_session_service)
):
    """Create a new chat session"""
    try:
        # Validate patient age if provided
        if session_data.patient_age is not None:
            if session_data.patient_age < 0 or session_data.patient_age > 150:
                raise HTTPException(status_code=400, detail="Patient age must be between 0 and 150")
        
        session_response = session_service.create_session(session_data.patient_age)
        logger.info(f"Created new chat session: {session_response.session_id}")
        
        return session_response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating chat session: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to create chat session")

@router.post("/message", response_model=ChatResponse)
async def send_chat_message(
    chat_request: ChatRequest,
    chat_service: ChatService = Depends(get_chat_service)
):
    """Send a chat message and get AI response"""
    try:
        # Validate input
        if not chat_request.message.strip():
            raise HTTPException(status_code=400, detail="Message cannot be empty")
        
        if len(chat_request.message) > 1000:
            raise HTTPException(status_code=400, detail="Message too long (max 1000 characters)")
        
        if chat_request.patient_age is not None:
            if chat_request.patient_age < 0 or chat_request.patient_age > 150:
                raise HTTPException(status_code=400, detail="Patient age must be between 0 and 150")
        
        # Process the chat message
        response = await chat_service.process_chat_message(chat_request)
        
        logger.info(f"Processed chat message for session {chat_request.session_id}")
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing chat message: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to process chat message")

@router.get("/history/{session_id}", response_model=List[ChatMessage])
async def get_chat_history(
    session_id: str, 
    limit: int = 50,
    session_service: SessionService = Depends(get_session_service),
    chat_service: ChatService = Depends(get_chat_service)
):
    """Get chat history for a session"""
    try:
        if limit < 1 or limit > 100:
            raise HTTPException(status_code=400, detail="Limit must be between 1 and 100")
        
        # Check if session exists
        session = session_service.get_session(session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        messages = await chat_service.get_chat_history(session_id, limit)
        
        return messages
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting chat history for session {session_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to retrieve chat history")

@router.get("/session/{session_id}")
async def get_session_info(
    session_id: str,
    session_service: SessionService = Depends(get_session_service)
):
    """Get session information"""
    try:
        session = session_service.get_session(session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        return {
            "session_id": session["session_id"],
            "created_at": session["created_at"],
            "last_activity": session["last_activity"],
            "patient_age": session.get("patient_age"),
            "message_count": session["message_count"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting session info for {session_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to retrieve session information")

@router.put("/session/{session_id}/age")
async def update_patient_age(session_id: str, patient_age: int):
    """Update patient age for a session"""
    try:
        if patient_age < 0 or patient_age > 150:
            raise HTTPException(status_code=400, detail="Patient age must be between 0 and 150")
        
        success = session_service.update_patient_age(session_id, patient_age)
        if not success:
            raise HTTPException(status_code=404, detail="Session not found")
        
        return {"message": "Patient age updated successfully", "patient_age": patient_age}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating patient age for session {session_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to update patient age")

@router.delete("/session/{session_id}")
async def delete_session(session_id: str):
    """Delete a chat session"""
    try:
        success = session_service.delete_session(session_id)
        if not success:
            raise HTTPException(status_code=404, detail="Session not found")
        
        return {"message": "Session deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting session {session_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to delete session")

@router.get("/stats")
async def get_chat_stats():
    """Get chat service statistics"""
    try:
        stats = chat_service.get_service_status()
        return stats
        
    except Exception as e:
        logger.error(f"Error getting chat stats: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to retrieve chat statistics")

@router.post("/cleanup")
async def cleanup_expired_sessions():
    """Clean up expired sessions"""
    try:
        cleaned_count = session_service.cleanup_expired_sessions()
        return {
            "message": f"Cleaned up {cleaned_count} expired sessions",
            "cleaned_sessions": cleaned_count
        }
        
    except Exception as e:
        logger.error(f"Error cleaning up expired sessions: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to cleanup expired sessions")