import google.generativeai as genai
from app.core.config import settings

import time
import logging

logger = logging.getLogger(__name__)

def generate_gemini(prompt: str, max_retries: int = 0) -> str:
    """
    Calls Gemini 3.1 Flash Lite with retry logic and strict timeouts.
    """
    if not settings.GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY is not set.")
        
    genai.configure(api_key=settings.GEMINI_API_KEY, transport="rest")
    
    model = genai.GenerativeModel("gemini-3.1-flash-lite")
    
    for attempt in range(max_retries + 1):
        try:
            # Gemini SDK handles network requests synchronously here
            response = model.generate_content(
                prompt, 
                generation_config={"response_mime_type": "application/json"},
                request_options={"timeout": 25}
            )
            return response.text
        except Exception as e:
            if attempt == max_retries:
                logger.error(f"[Gemini API] Failed after {max_retries + 1} attempts: {str(e)}")
                raise e
            wait_time = 2 ** attempt
            logger.warning(f"[Gemini API] Attempt {attempt + 1} failed. Retrying in {wait_time}s... Error: {str(e)}")
            time.sleep(wait_time)
            
    raise RuntimeError("Gemini generation failed unexpectedly.")
