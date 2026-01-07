from fastapi import APIRouter, HTTPException
from models import CodeRequest, ChatMessage
from agent import process_code, chat_with_llm
from db import update_session_history, get_session
from datetime import datetime

router = APIRouter()

@router.post("/analyze")
async def analyze_code(request: CodeRequest):
    """
    Analyze code using AI agent and save to session history.
    Supports actions: explain, debug, generate, improve
    """
    try:
        # Validate session exists
        session = await get_session(request.session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Process code with AI agent
        ai_response = await process_code(
            code=request.code,
            action=request.action,
            language=request.language
        )
        
        # Create history record for user's code submission
        user_message = {
            "role": "user",
            "timestamp": datetime.utcnow().isoformat(),
            "content": {
                "type": "code",
                "code": request.code,
                "language": request.language,
                "action": request.action
            }
        }
        
        # Create history record for AI's response
        assistant_message = {
            "role": "assistant",
            "timestamp": datetime.utcnow().isoformat(),
            "content": {
                "type": "response",
                "text": ai_response,
                "action": request.action,
                "language": request.language
            }
        }
        
        # Save both messages to session history
        await update_session_history(request.session_id, user_message)
        await update_session_history(request.session_id, assistant_message)
        
        return {
            "success": True,
            "response": ai_response,
            "action": request.action,
            "language": request.language,
            "user_message": user_message,
            "assistant_message": assistant_message
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to analyze code: {str(e)}")


@router.post("/chat")
async def chat_with_assistant(message: ChatMessage):
    """
    General chat endpoint for conversational text messages.
    Use this for Q&A, discussions, and non-code interactions.
    """
    try:
        # Validate session exists
        session = await get_session(message.session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Get conversation context from history (last 5 messages)
        history = session.get("history", [])
        context_messages = history[-5:] if len(history) > 5 else history
        
        # Build context string
        context = ""
        for msg in context_messages:
            role = msg.get("role", "")
            content = msg.get("content", {})
            if content.get("type") == "text":
                context += f"{role}: {content.get('text', '')}\n"
        
        # Create prompt with context
        prompt = f"{context}\nuser: {message.message}"
        
        # Get AI response
        ai_response = await chat_with_llm(prompt)
        
        # Create history records
        user_message = {
            "role": "user",
            "timestamp": datetime.utcnow().isoformat(),
            "content": {
                "type": "text",
                "text": message.message
            }
        }
        
        assistant_message = {
            "role": "assistant",
            "timestamp": datetime.utcnow().isoformat(),
            "content": {
                "type": "text",
                "text": ai_response
            }
        }
        
        # Save both messages to session history
        await update_session_history(message.session_id, user_message)
        await update_session_history(message.session_id, assistant_message)
        
        return {
            "success": True,
            "response": ai_response,
            "user_message": user_message,
            "assistant_message": assistant_message
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")


@router.get("/history/{session_id}")
async def get_session_history(session_id: str, limit: int = 50):
    """
    Get chat history for a specific session.
    Optional limit parameter to control number of messages returned.
    """
    try:
        session = await get_session(session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        history = session.get("history", [])
        
        # Return limited history (most recent messages)
        if limit and limit > 0:
            history = history[-limit:]
        
        return {
            "session_id": session_id,
            "history": history,
            "total_messages": len(session.get("history", []))
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch history: {str(e)}")