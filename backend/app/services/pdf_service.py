import os
import uuid
from typing import List, Tuple
import PyPDF2
from io import BytesIO
import logging
from app.models.schemas import DocumentChunk, PDFUploadResponse
from app.config import settings

logger = logging.getLogger(__name__)

class PDFService:
    def __init__(self):
        self.upload_dir = settings.UPLOAD_DIR
        
    async def process_pdf(self, file_content: bytes, filename: str) -> PDFUploadResponse:
        """Process uploaded PDF file and extract text with page numbers"""
        try:
            file_id = str(uuid.uuid4())
            
            # Save the uploaded file
            file_path = os.path.join(self.upload_dir, f"{file_id}_{filename}")
            with open(file_path, "wb") as f:
                f.write(file_content)
            
            # Extract text from PDF
            chunks = await self._extract_text_with_pages(file_content, file_id)
            
            logger.info(f"Processed PDF {filename}: {len(chunks)} chunks from {max([c.page_number for c in chunks]) if chunks else 0} pages")
            
            return PDFUploadResponse(
                filename=filename,
                file_id=file_id,
                pages_processed=max([c.page_number for c in chunks]) if chunks else 0,
                chunks_created=len(chunks)
            )
            
        except Exception as e:
            logger.error(f"Error processing PDF {filename}: {str(e)}")
            raise Exception(f"Failed to process PDF: {str(e)}")
    
    async def _extract_text_with_pages(self, file_content: bytes, file_id: str) -> List[DocumentChunk]:
        """Extract text from PDF with page number tracking"""
        chunks = []
        
        try:
            pdf_reader = PyPDF2.PdfReader(BytesIO(file_content))
            
            for page_num, page in enumerate(pdf_reader.pages, 1):
                try:
                    text = page.extract_text()
                    if text.strip():
                        # Split text into smaller chunks for better vector search
                        text_chunks = self._split_text(text, max_length=500)
                        
                        for chunk_text in text_chunks:
                            if chunk_text.strip():
                                chunk = DocumentChunk(
                                    id=str(uuid.uuid4()),
                                    content=chunk_text.strip(),
                                    page_number=page_num,
                                    file_id=file_id
                                )
                                chunks.append(chunk)
                                
                except Exception as e:
                    logger.warning(f"Error extracting text from page {page_num}: {str(e)}")
                    continue
                    
        except Exception as e:
            logger.error(f"Error reading PDF: {str(e)}")
            raise Exception(f"Failed to read PDF file: {str(e)}")
        
        return chunks
    
    def _split_text(self, text: str, max_length: int = 500) -> List[str]:
        """Split text into chunks while preserving sentence boundaries"""
        if len(text) <= max_length:
            return [text]
        
        chunks = []
        sentences = text.split('. ')
        current_chunk = ""
        
        for sentence in sentences:
            if len(current_chunk + sentence + '. ') <= max_length:
                current_chunk += sentence + '. '
            else:
                if current_chunk:
                    chunks.append(current_chunk.strip())
                current_chunk = sentence + '. '
        
        if current_chunk:
            chunks.append(current_chunk.strip())
        
        return chunks
    
    def get_uploaded_files(self) -> List[dict]:
        """Get list of uploaded PDF files"""
        files = []
        try:
            for filename in os.listdir(self.upload_dir):
                if filename.endswith('.pdf'):
                    file_path = os.path.join(self.upload_dir, filename)
                    file_stat = os.stat(file_path)
                    files.append({
                        'filename': filename,
                        'size': file_stat.st_size,
                        'modified': file_stat.st_mtime
                    })
        except Exception as e:
            logger.error(f"Error listing uploaded files: {str(e)}")
        
        return files