import uuid
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import logging
from app.models.schemas import ChatMessage, SessionResponse

logger = logging.getLogger(__name__)

class SessionService:
    def __init__(self):
        # In-memory storage for sessions (in production, use Redis or database)
        self.sessions: Dict[str, Dict] = {}
        self.session_messages: Dict[str, List[ChatMessage]] = {}
        self.session_timeout = timedelta(hours=24)  # Sessions expire after 24 hours
    
    def create_session(self, patient_age: Optional[int] = None) -> SessionResponse:
        """Create a new chat session"""
        try:
            session_id = str(uuid.uuid4())
            created_at = datetime.utcnow()
            
            session_data = {
                "session_id": session_id,
                "created_at": created_at,
                "last_activity": created_at,
                "patient_age": patient_age,
                "message_count": 0
            }
            
            self.sessions[session_id] = session_data
            self.session_messages[session_id] = []
            
            # Add initial bot message
            initial_message = ChatMessage(
                session_id=session_id,
                message="Hello! I'm your healthcare assistant. How can I help you today? If you'd like personalized advice, please let me know your age.",
                is_user=False,
                timestamp=created_at
            )
            self.session_messages[session_id].append(initial_message)
            
            logger.info(f"Created new session: {session_id}")
            
            return SessionResponse(
                session_id=session_id,
                created_at=created_at,
                patient_age=patient_age
            )
            
        except Exception as e:
            logger.error(f"Error creating session: {str(e)}")
            raise Exception(f"Failed to create session: {str(e)}")
    
    def get_session(self, session_id: str) -> Optional[Dict]:
        """Get session data by ID"""
        try:
            session = self.sessions.get(session_id)
            if session:
                # Check if session has expired
                if self._is_session_expired(session):
                    self._cleanup_session(session_id)
                    return None
                
                # Update last activity
                session["last_activity"] = datetime.utcnow()
                return session
            
            return None
            
        except Exception as e:
            logger.error(f"Error getting session {session_id}: {str(e)}")
            return None
    
    def add_message(self, message: ChatMessage) -> bool:
        """Add a message to a session"""
        try:
            session = self.get_session(message.session_id)
            if not session:
                logger.warning(f"Session {message.session_id} not found")
                return False
            
            self.session_messages[message.session_id].append(message)
            session["message_count"] += 1
            session["last_activity"] = datetime.utcnow()
            
            logger.info(f"Added message to session {message.session_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error adding message to session: {str(e)}")
            return False
    
    def get_session_messages(self, session_id: str, limit: int = 50) -> List[ChatMessage]:
        """Get messages for a session"""
        try:
            session = self.get_session(session_id)
            if not session:
                return []
            
            messages = self.session_messages.get(session_id, [])
            return messages[-limit:] if limit > 0 else messages
            
        except Exception as e:
            logger.error(f"Error getting messages for session {session_id}: {str(e)}")
            return []
    
    def update_patient_age(self, session_id: str, patient_age: int) -> bool:
        """Update patient age for a session"""
        try:
            session = self.get_session(session_id)
            if not session:
                return False
            
            session["patient_age"] = patient_age
            logger.info(f"Updated patient age for session {session_id}: {patient_age}")
            return True
            
        except Exception as e:
            logger.error(f"Error updating patient age: {str(e)}")
            return False
    
    def get_conversation_context(self, session_id: str, max_messages: int = 5) -> str:
        """Get recent conversation context for AI responses"""
        try:
            messages = self.get_session_messages(session_id, limit=max_messages)
            
            context_parts = []
            for msg in messages[-max_messages:]:
                role = "User" if msg.is_user else "Assistant"
                context_parts.append(f"{role}: {msg.message}")
            
            return " | ".join(context_parts)
            
        except Exception as e:
            logger.error(f"Error getting conversation context: {str(e)}")
            return ""
    
    def cleanup_expired_sessions(self) -> int:
        """Clean up expired sessions"""
        try:
            expired_sessions = []
            
            for session_id, session_data in self.sessions.items():
                if self._is_session_expired(session_data):
                    expired_sessions.append(session_id)
            
            for session_id in expired_sessions:
                self._cleanup_session(session_id)
            
            logger.info(f"Cleaned up {len(expired_sessions)} expired sessions")
            return len(expired_sessions)
            
        except Exception as e:
            logger.error(f"Error cleaning up expired sessions: {str(e)}")
            return 0
    
    def get_session_stats(self) -> Dict:
        """Get statistics about active sessions"""
        try:
            active_sessions = len(self.sessions)
            total_messages = sum(len(messages) for messages in self.session_messages.values())
            
            return {
                "active_sessions": active_sessions,
                "total_messages": total_messages,
                "average_messages_per_session": total_messages / active_sessions if active_sessions > 0 else 0
            }
            
        except Exception as e:
            logger.error(f"Error getting session stats: {str(e)}")
            return {"error": str(e)}
    
    def _is_session_expired(self, session_data: Dict) -> bool:
        """Check if a session has expired"""
        last_activity = session_data.get("last_activity", datetime.utcnow())
        return datetime.utcnow() - last_activity > self.session_timeout
    
    def _cleanup_session(self, session_id: str):
        """Clean up a specific session"""
        try:
            if session_id in self.sessions:
                del self.sessions[session_id]
            if session_id in self.session_messages:
                del self.session_messages[session_id]
            
            logger.info(f"Cleaned up session: {session_id}")
            
        except Exception as e:
            logger.error(f"Error cleaning up session {session_id}: {str(e)}")
    
    def delete_session(self, session_id: str) -> bool:
        """Manually delete a session"""
        try:
            if session_id in self.sessions:
                self._cleanup_session(session_id)
                return True
            return False
            
        except Exception as e:
            logger.error(f"Error deleting session {session_id}: {str(e)}")
            return False