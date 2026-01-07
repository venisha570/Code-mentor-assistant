from fastapi import APIRouter, HTTPException
from models import SessionCreate, CodeSession
from db import create_session, get_session, list_sessions, delete_session
from datetime import datetime
import uuid

router = APIRouter()

@router.post("/create")
async def create_new_session(session_create: SessionCreate):
    """Create a new session with auto-generated ID"""
    session_id = str(uuid.uuid4())
    session_data = {
        "session_id": session_id,
        "name": session_create.name,
        "created_at": datetime.utcnow(),
        "history": []
    }
    try:
        await create_session(session_data)
        return {
            "session_id": session_id,
            "name": session_create.name,
            "created_at": session_data["created_at"],
            "history": []
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create session: {str(e)}")

@router.get("/list")
async def get_all_sessions():
    """Get all sessions"""
    try:
        sessions = await list_sessions()
        # Convert MongoDB _id to string and format response
        formatted_sessions = []
        for session in sessions:
            formatted_sessions.append({
                "session_id": session.get("session_id"),
                "name": session.get("name"),
                "created_at": session.get("created_at"),
                "history": session.get("history", [])
            })
        return {"sessions": formatted_sessions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch sessions: {str(e)}")

@router.get("/{session_id}")
async def get_session_detail(session_id: str):
    """Get a specific session by ID"""
    try:
        session = await get_session(session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        return {
            "session_id": session.get("session_id"),
            "name": session.get("name"),
            "created_at": session.get("created_at"),
            "history": session.get("history", [])
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch session: {str(e)}")

@router.delete("/{session_id}")
async def delete_session_by_id(session_id: str):
    """Delete a session"""
    try:
        deleted_count = await delete_session(session_id)
        if deleted_count == 0:
            raise HTTPException(status_code=404, detail="Session not found")
        return {"message": "Session deleted successfully", "session_id": session_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete session: {str(e)}")

@router.patch("/{session_id}/rename")
async def rename_session(session_id: str, session_create: SessionCreate):
    """Rename a session"""
    try:
        from db import db
        result = await db.sessions.update_one(
            {"session_id": session_id},
            {"$set": {"name": session_create.name}}
        )
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Session not found")
        return {"message": "Session renamed successfully", "session_id": session_id, "new_name": session_create.name}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to rename session: {str(e)}")