from fastapi import APIRouter, HTTPException
import logging
from app.models.schemas import HealthCheck
from app.services.huggingface_service import HuggingFaceService
from app.services.vector_service import VectorService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/health", tags=["Health Check"])

# Initialize services for health checks
huggingface_service = HuggingFaceService()
vector_service = VectorService()

@router.get("/", response_model=HealthCheck)
async def health_check():
    """Basic health check endpoint"""
    return HealthCheck()

@router.get("/detailed")
async def detailed_health_check():
    """Detailed health check including all services"""
    try:
        health_status = {
            "status": "healthy",
            "services": {}
        }
        
        # Check Hugging Face API
        try:
            hf_status = await huggingface_service.check_api_status()
            health_status["services"]["huggingface"] = hf_status
        except Exception as e:
            health_status["services"]["huggingface"] = {
                "status": "error",
                "message": str(e)
            }
        
        # Check Vector Database
        try:
            vector_stats = vector_service.get_collection_stats()
            health_status["services"]["vector_database"] = {
                "status": "healthy" if "error" not in vector_stats else "error",
                "stats": vector_stats
            }
        except Exception as e:
            health_status["services"]["vector_database"] = {
                "status": "error",
                "message": str(e)
            }
        
        # Determine overall status
        service_statuses = [
            service.get("status", "error") 
            for service in health_status["services"].values()
        ]
        
        if any(status == "error" for status in service_statuses):
            health_status["status"] = "degraded"
        
        return health_status
        
    except Exception as e:
        logger.error(f"Error in detailed health check: {str(e)}")
        raise HTTPException(status_code=500, detail="Health check failed")

@router.get("/ready")
async def readiness_check():
    """Readiness check for deployment"""
    try:
        # Check if essential services are ready
        vector_stats = vector_service.get_collection_stats()
        
        if "error" in vector_stats:
            raise HTTPException(status_code=503, detail="Vector database not ready")
        
        return {
            "status": "ready",
            "message": "All essential services are ready"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in readiness check: {str(e)}")
        raise HTTPException(status_code=503, detail="Service not ready")

@router.get("/live")
async def liveness_check():
    """Liveness check for deployment"""
    return {
        "status": "alive",
        "message": "Service is running"
    }