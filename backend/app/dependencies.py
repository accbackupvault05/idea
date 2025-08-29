"""
Dependency injection for services
"""
from app.services.session_service import SessionService
from app.services.chat_service import ChatService
from app.services.vector_service import VectorService
from app.services.huggingface_service import HuggingFaceService
from app.services.pdf_service import PDFService

# Global service instances (singletons)
_session_service = None
_chat_service = None
_vector_service = None
_huggingface_service = None
_pdf_service = None

def get_session_service() -> SessionService:
    """Get the session service instance"""
    global _session_service
    if _session_service is None:
        _session_service = SessionService()
    return _session_service

def get_chat_service() -> ChatService:
    """Get the chat service instance"""
    global _chat_service
    if _chat_service is None:
        # Inject dependencies
        _chat_service = ChatService(
            vector_service=get_vector_service(),
            huggingface_service=get_huggingface_service(),
            session_service=get_session_service()
        )
    return _chat_service

def get_vector_service() -> VectorService:
    """Get the vector service instance"""
    global _vector_service
    if _vector_service is None:
        _vector_service = VectorService()
    return _vector_service

def get_huggingface_service() -> HuggingFaceService:
    """Get the Hugging Face service instance"""
    global _huggingface_service
    if _huggingface_service is None:
        _huggingface_service = HuggingFaceService()
    return _huggingface_service

def get_pdf_service() -> PDFService:
    """Get the PDF service instance"""
    global _pdf_service
    if _pdf_service is None:
        _pdf_service = PDFService()
    return _pdf_service