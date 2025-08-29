import chromadb
from chromadb.config import Settings as ChromaSettings
from sentence_transformers import SentenceTransformer
from typing import List, Dict, Any
import logging
import uuid
from app.models.schemas import DocumentChunk, SearchResult
from app.config import settings

logger = logging.getLogger(__name__)

class VectorService:
    def __init__(self):
        self.db_path = settings.VECTOR_DB_PATH
        self.model = SentenceTransformer('all-MiniLM-L6-v2')
        self.client = None
        self.collection = None
        self._initialize_db()
    
    def _initialize_db(self):
        """Initialize ChromaDB client and collection"""
        try:
            self.client = chromadb.PersistentClient(
                path=self.db_path,
                settings=ChromaSettings(
                    anonymized_telemetry=False,
                    allow_reset=True
                )
            )
            
            # Get or create collection with cosine similarity
            self.collection = self.client.get_or_create_collection(
                name="healthcare_documents",
                metadata={"description": "Healthcare PDF documents for chatbot", "hnsw:space": "cosine"}
            )
            
            logger.info("Vector database initialized successfully")
            
        except Exception as e:
            logger.error(f"Error initializing vector database: {str(e)}")
            raise Exception(f"Failed to initialize vector database: {str(e)}")
    
    async def add_document_chunks(self, chunks: List[DocumentChunk]) -> bool:
        """Add document chunks to vector database"""
        try:
            if not chunks:
                return True
            
            # Generate embeddings for all chunks
            texts = [chunk.content for chunk in chunks]
            embeddings = self.model.encode(texts).tolist()
            
            # Prepare data for ChromaDB
            ids = [chunk.id for chunk in chunks]
            metadatas = [
                {
                    "page_number": chunk.page_number,
                    "file_id": chunk.file_id,
                    "content_length": len(chunk.content)
                }
                for chunk in chunks
            ]
            
            # Add to collection
            self.collection.add(
                embeddings=embeddings,
                documents=texts,
                metadatas=metadatas,
                ids=ids
            )
            
            logger.info(f"Added {len(chunks)} document chunks to vector database")
            return True
            
        except Exception as e:
            logger.error(f"Error adding document chunks: {str(e)}")
            return False
    
    async def search_similar_content(self, query: str, top_k: int = 5, min_similarity: float = 0.3) -> List[SearchResult]:
        """Search for similar content in the vector database"""
        try:
            if not self.collection:
                logger.warning("Vector database not initialized")
                return []
            
            # Generate query embedding
            query_embedding = self.model.encode([query]).tolist()[0]
            
            # Search in ChromaDB
            results = self.collection.query(
                query_embeddings=[query_embedding],
                n_results=top_k,
                include=['documents', 'metadatas', 'distances']
            )
            
            search_results = []
            
            if results['documents'] and results['documents'][0]:
                for i, (doc, metadata, distance) in enumerate(zip(
                    results['documents'][0],
                    results['metadatas'][0],
                    results['distances'][0]
                )):
                    # Convert distance to similarity score (ChromaDB uses cosine distance)
                    similarity_score = 1 - distance
                    
                    if similarity_score >= min_similarity:
                        search_result = SearchResult(
                            content=doc,
                            page_number=metadata['page_number'],
                            file_id=metadata['file_id'],
                            similarity_score=similarity_score
                        )
                        search_results.append(search_result)
            
            logger.info(f"Found {len(search_results)} relevant documents for query")
            return search_results
            
        except Exception as e:
            logger.error(f"Error searching vector database: {str(e)}")
            return []
    
    def get_collection_stats(self) -> Dict[str, Any]:
        """Get statistics about the vector database collection"""
        try:
            if not self.collection:
                return {"error": "Collection not initialized"}
            
            count = self.collection.count()
            return {
                "total_documents": count,
                "collection_name": self.collection.name,
                "status": "healthy"
            }
            
        except Exception as e:
            logger.error(f"Error getting collection stats: {str(e)}")
            return {"error": str(e)}
    
    def reset_collection(self) -> bool:
        """Reset the vector database collection (for testing/development)"""
        try:
            if self.collection:
                self.client.delete_collection(name="healthcare_documents")
                self.collection = self.client.create_collection(
                    name="healthcare_documents",
                    metadata={"description": "Healthcare PDF documents for chatbot", "hnsw:space": "cosine"}
                )
                logger.info("Vector database collection reset successfully")
                return True
        except Exception as e:
            logger.error(f"Error resetting collection: {str(e)}")
            return False