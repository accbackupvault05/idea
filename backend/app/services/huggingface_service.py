import httpx
import logging
from typing import Optional, Dict, Any
from app.config import settings

logger = logging.getLogger(__name__)

class HuggingFaceService:
    def __init__(self):
        self.api_key = settings.HUGGINGFACE_API_KEY
        self.model = settings.HUGGINGFACE_MODEL
        self.base_url = "https://api-inference.huggingface.co/models"
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
    
    async def generate_response(self, query: str, context: Optional[str] = None, patient_age: Optional[int] = None) -> Optional[str]:
        """Generate response using Hugging Face API for questions outside PDF scope"""
        try:
            if not self.api_key:
                logger.warning("Hugging Face API key not configured")
                return self._get_fallback_response(query, patient_age)
            
            # Prepare the prompt with healthcare context
            prompt = self._prepare_healthcare_prompt(query, context, patient_age)
            
            # Try text generation first
            response = await self._call_text_generation_api(prompt)
            if response:
                return self._clean_response(response)
            
            # Fallback to conversational API
            response = await self._call_conversational_api(query, context, patient_age)
            if response:
                return self._clean_response(response)
            
            # Final fallback
            return self._get_fallback_response(query, patient_age)
            
        except Exception as e:
            logger.error(f"Error generating Hugging Face response: {str(e)}")
            return self._get_fallback_response(query, patient_age)
    
    async def _call_text_generation_api(self, prompt: str) -> Optional[str]:
        """Call Hugging Face text generation API"""
        try:
            url = f"{self.base_url}/gpt2"  # Using GPT-2 as a reliable fallback
            
            payload = {
                "inputs": prompt,
                "parameters": {
                    "max_length": 200,
                    "temperature": 0.7,
                    "do_sample": True,
                    "pad_token_id": 50256
                }
            }
            
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(url, json=payload, headers=self.headers)
                
                if response.status_code == 200:
                    result = response.json()
                    if isinstance(result, list) and len(result) > 0:
                        generated_text = result[0].get("generated_text", "")
                        # Extract only the new part (after the prompt)
                        if generated_text.startswith(prompt):
                            return generated_text[len(prompt):].strip()
                        return generated_text.strip()
                else:
                    logger.warning(f"Text generation API returned status {response.status_code}")
                    
        except Exception as e:
            logger.error(f"Error calling text generation API: {str(e)}")
        
        return None
    
    async def _call_conversational_api(self, query: str, context: Optional[str] = None, patient_age: Optional[int] = None) -> Optional[str]:
        """Call Hugging Face conversational API as fallback"""
        try:
            url = f"{self.base_url}/microsoft/DialoGPT-medium"
            
            # Prepare conversation context
            conversation_context = self._prepare_conversation_context(query, context, patient_age)
            
            payload = {
                "inputs": {
                    "past_user_inputs": [],
                    "generated_responses": [],
                    "text": conversation_context
                },
                "parameters": {
                    "temperature": 0.7,
                    "max_length": 150
                }
            }
            
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(url, json=payload, headers=self.headers)
                
                if response.status_code == 200:
                    result = response.json()
                    if "generated_text" in result:
                        return result["generated_text"].strip()
                else:
                    logger.warning(f"Conversational API returned status {response.status_code}")
                    
        except Exception as e:
            logger.error(f"Error calling conversational API: {str(e)}")
        
        return None
    
    def _prepare_healthcare_prompt(self, query: str, context: Optional[str] = None, patient_age: Optional[int] = None) -> str:
        """Prepare a healthcare-focused prompt"""
        prompt = "You are a helpful healthcare assistant. "
        
        if patient_age:
            prompt += f"The patient is {patient_age} years old. "
        
        if context:
            prompt += f"Based on the following medical information: {context[:200]}... "
        
        prompt += f"Please provide helpful information about: {query}\n\nResponse:"
        
        return prompt
    
    def _prepare_conversation_context(self, query: str, context: Optional[str] = None, patient_age: Optional[int] = None) -> str:
        """Prepare conversation context for conversational API"""
        context_parts = []
        
        if patient_age:
            context_parts.append(f"Patient age: {patient_age}")
        
        if context:
            context_parts.append(f"Medical context: {context[:100]}")
        
        context_str = " | ".join(context_parts)
        
        if context_str:
            return f"{context_str} | Question: {query}"
        else:
            return query
    
    def _clean_response(self, response: str) -> str:
        """Clean and format the AI response"""
        if not response:
            return ""
        
        # Remove common artifacts
        response = response.strip()
        response = response.replace("</s>", "")
        response = response.replace("<pad>", "")
        
        # Limit response length
        if len(response) > 500:
            response = response[:500] + "..."
        
        return response
    
    def _get_fallback_response(self, query: str, patient_age: Optional[int] = None) -> str:
        """Provide a fallback response when AI services are unavailable"""
        age_context = f" for a {patient_age}-year-old patient" if patient_age else ""
        
        fallback_responses = {
            "symptom": f"I understand you're asking about symptoms{age_context}. While I can't provide specific medical advice, I recommend consulting with a healthcare professional for proper evaluation and diagnosis.",
            "treatment": f"For treatment-related questions{age_context}, it's important to consult with a qualified healthcare provider who can assess your specific situation and medical history.",
            "medication": f"Regarding medications{age_context}, please consult with a pharmacist or healthcare provider for accurate information about dosages, interactions, and suitability.",
            "emergency": "If this is a medical emergency, please contact emergency services immediately (911 in the US) or go to the nearest emergency room.",
            "general": f"I understand your healthcare question{age_context}. For the most accurate and personalized medical information, I recommend consulting with a healthcare professional."
        }
        
        query_lower = query.lower()
        
        if any(word in query_lower for word in ["emergency", "urgent", "severe", "chest pain", "difficulty breathing"]):
            return fallback_responses["emergency"]
        elif any(word in query_lower for word in ["symptom", "pain", "ache", "feel"]):
            return fallback_responses["symptom"]
        elif any(word in query_lower for word in ["treatment", "therapy", "cure", "heal"]):
            return fallback_responses["treatment"]
        elif any(word in query_lower for word in ["medication", "drug", "pill", "dose"]):
            return fallback_responses["medication"]
        else:
            return fallback_responses["general"]
    
    async def check_api_status(self) -> Dict[str, Any]:
        """Check if Hugging Face API is accessible"""
        try:
            if not self.api_key:
                return {"status": "error", "message": "API key not configured"}
            
            url = f"{self.base_url}/gpt2"
            payload = {"inputs": "test"}
            
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(url, json=payload, headers=self.headers)
                
                if response.status_code == 200:
                    return {"status": "healthy", "message": "API accessible"}
                else:
                    return {"status": "error", "message": f"API returned status {response.status_code}"}
                    
        except Exception as e:
            return {"status": "error", "message": str(e)}