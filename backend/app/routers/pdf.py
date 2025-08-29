from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import JSONResponse
from typing import List
import logging
from app.services.pdf_service import PDFService
from app.services.vector_service import VectorService
from app.dependencies import get_pdf_service, get_vector_service
from app.models.schemas import PDFUploadResponse, ErrorResponse, SearchRequest
from app.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/pdf", tags=["PDF Management"])

@router.post("/upload", response_model=PDFUploadResponse)
async def upload_pdf(
    file: UploadFile = File(...),
    pdf_service: PDFService = Depends(get_pdf_service),
    vector_service: VectorService = Depends(get_vector_service)
):
    """Upload and process a PDF file"""
    try:
        # Validate file type
        if not file.filename.lower().endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Validate file size
        file_content = await file.read()
        if len(file_content) > settings.MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413, 
                detail=f"File size exceeds maximum allowed size of {settings.MAX_FILE_SIZE} bytes"
            )
        
        # Reset file pointer
        await file.seek(0)
        file_content = await file.read()
        
        # Process PDF
        upload_response = await pdf_service.process_pdf(file_content, file.filename)
        
        # Extract text chunks and add to vector database
        chunks = await pdf_service._extract_text_with_pages(file_content, upload_response.file_id)
        
        if chunks:
            success = await vector_service.add_document_chunks(chunks)
            if not success:
                logger.warning(f"Failed to add chunks to vector database for file {file.filename}")
        
        logger.info(f"Successfully uploaded and processed PDF: {file.filename}")
        return upload_response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error uploading PDF {file.filename}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process PDF: {str(e)}")

@router.get("/list")
async def list_uploaded_files(pdf_service: PDFService = Depends(get_pdf_service)):
    """Get list of uploaded PDF files"""
    try:
        files = pdf_service.get_uploaded_files()
        return {"files": files, "count": len(files)}
        
    except Exception as e:
        logger.error(f"Error listing uploaded files: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to retrieve file list")

@router.get("/stats")
async def get_pdf_stats(
    pdf_service: PDFService = Depends(get_pdf_service),
    vector_service: VectorService = Depends(get_vector_service)
):
    """Get statistics about processed PDFs and vector database"""
    try:
        vector_stats = vector_service.get_collection_stats()
        uploaded_files = pdf_service.get_uploaded_files()
        
        return {
            "uploaded_files_count": len(uploaded_files),
            "vector_database": vector_stats,
            "status": "healthy"
        }
        
    except Exception as e:
        logger.error(f"Error getting PDF stats: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to retrieve statistics")

@router.delete("/reset-vector-db")
async def reset_vector_database(vector_service: VectorService = Depends(get_vector_service)):
    """Reset the vector database (for development/testing)"""
    try:
        success = vector_service.reset_collection()
        if success:
            return {"message": "Vector database reset successfully"}
        else:
            raise HTTPException(status_code=500, detail="Failed to reset vector database")
            
    except Exception as e:
        logger.error(f"Error resetting vector database: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to reset vector database")

@router.post("/search")
async def search_documents(
    search_request: SearchRequest,
    vector_service: VectorService = Depends(get_vector_service)
):
    """Search for similar content in uploaded documents"""
    try:
        results = await vector_service.search_similar_content(
            search_request.query, 
            search_request.top_k, 
            search_request.min_similarity
        )
        
        return {
            "query": search_request.query,
            "results": [
                {
                    "content": result.content,
                    "page_number": result.page_number,
                    "file_id": result.file_id,
                    "similarity_score": result.similarity_score
                }
                for result in results
            ],
            "count": len(results)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error searching documents: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to search documents")