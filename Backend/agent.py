import os
import httpx
from dotenv import load_dotenv
from pathlib import Path

# DEBUG: Check .env file location
env_path = Path(__file__).parent / '.env'
print(f"🔍 DEBUG: Looking for .env at: {env_path}")
print(f"🔍 DEBUG: .env exists? {env_path.exists()}")

load_dotenv()

# DEBUG: Print environment variables
print(f"🔍 DEBUG: Raw OLLAMA_URL from env: {os.getenv('OLLAMA_URL')}")
print(f"🔍 DEBUG: Raw OLLAMA_MODEL from env: {os.getenv('OLLAMA_MODEL')}")

# Ollama configuration
OLLAMA_URL = "http://localhost:11434/api/generate" 
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")

print(f"✅ DEBUG: Final OLLAMA_URL: {OLLAMA_URL}")
print(f"✅ DEBUG: Final OLLAMA_MODEL: {OLLAMA_MODEL}")

# Timeout configuration
REQUEST_TIMEOUT = 120.0  # Ollama can be slow for first request

async def process_code(code: str, language: str, action: str) -> str:
    """
    Process code with different actions using Ollama
    """
    # Create detailed prompts based on action
    prompts = {
        "explain": f"You are a code mentor. Explain this {language} code in detail:\n\n```{language}\n{code}\n```\n\nProvide a clear explanation of what the code does.",
        "debug": f"You are a debugging expert. Analyze this {language} code for bugs and issues:\n\n```{language}\n{code}\n```\n\nIdentify potential bugs, errors, or improvements.",
        "generate": f"You are a code generator. Generate {language} code based on this description:\n\n{code}\n\nProvide clean, working code with comments.",
        "improve": f"You are a code optimization expert. Improve this {language} code:\n\n```{language}\n{code}\n```\n\nProvide an optimized version with explanations of improvements."
    }
    
    prompt = prompts.get(action, prompts["explain"])
    
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            response = await client.post(
                OLLAMA_URL,
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                return result.get("response", "No response from Ollama")
            else:
                return f"❌ Ollama error: {response.status_code} - {response.text}"
                
    except httpx.ConnectError:
        return "❌ Cannot connect to Ollama. Make sure Ollama is running on http://localhost:11434"
    except httpx.TimeoutException:
        return "⏱️ Request timed out. The model might be loading or the prompt is too complex."
    except Exception as e:
        return f"❌ Error processing code: {str(e)}"


async def chat_with_llm(message: str, history: list = None) -> str:
    """
    General chat with Ollama
    """
    # Build context from history
    context = ""
    if history:
        for msg in history[-5:]:  # Last 5 messages for context
            role = msg.get("role", "user")
            content = msg.get("content", "")
            context += f"{role}: {content}\n"
    
    prompt = f"""You are a helpful coding assistant and mentor. Help the user with their programming questions.

{context}
user: {message}
assistant:"""
    
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            response = await client.post(
                OLLAMA_URL,
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                return result.get("response", "No response from Ollama")
            else:
                return f"❌ Ollama error: {response.status_code} - {response.text}"
                
    except httpx.ConnectError:
        return "❌ Cannot connect to Ollama. Make sure Ollama is running on http://localhost:11434"
    except httpx.TimeoutException:
        return "⏱️ Request timed out. Try a shorter message."
    except Exception as e:
        return f"❌ Error in chat: {str(e)}"


async def validate_api_key() -> tuple[bool, str]:
    """
    Validate that Ollama is running and accessible
    """
    print(f"🔍 DEBUG validate_api_key: Using OLLAMA_URL = {OLLAMA_URL}")
    
    try:
        # Use the correct Ollama endpoint for checking tags
        ollama_check_url = OLLAMA_URL.replace("/api/generate", "/api/tags")
        print(f"🔍 DEBUG: Checking Ollama at: {ollama_check_url}")
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(ollama_check_url)
            
            print(f"🔍 DEBUG: Response status: {response.status_code}")
            print(f"🔍 DEBUG: Response text: {response.text[:200]}")  # First 200 chars
            
            if response.status_code == 200:
                data = response.json()
                models = data.get("models", [])
                
                # Check if the specified model exists
                model_names = [m.get("name", "") for m in models]
                
                if OLLAMA_MODEL in model_names or any(OLLAMA_MODEL in name for name in model_names):
                    return True, f"✅ Ollama is running with model '{OLLAMA_MODEL}'"
                else:
                    return True, f"⚠️ Ollama is running, but model '{OLLAMA_MODEL}' not found. Available models: {', '.join(model_names)}"
            else:
                return False, f"Ollama responded with status {response.status_code}"
                
    except httpx.ConnectError:
        return False, f"Cannot connect to Ollama at {OLLAMA_URL}. Make sure Ollama is running with 'ollama serve'"
    except Exception as e:
        return False, f"Validation error: {str(e)}"