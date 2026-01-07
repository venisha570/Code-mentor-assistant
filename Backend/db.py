import motor.motor_asyncio
import os
from dotenv import load_dotenv
import urllib.parse

load_dotenv()

# Get MongoDB URL from environment
MONGO_URL = os.getenv("MONGO_URL")

if not MONGO_URL:
    print("WARNING: MONGO_URL not found in .env file!")
    MONGO_URL = "mongodb://localhost:27017"

# Parse the URL to handle special characters
try:
    # Create client with proper settings for MongoDB Atlas
    client = motor.motor_asyncio.AsyncIOMotorClient(
        MONGO_URL,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=10000,
        socketTimeoutMS=10000,
        retryWrites=True,
        w='majority'
    )
    
    db = client.code_mentor
    print(f"✅ MongoDB client initialized")
    
except Exception as e:
    print(f"❌ Error initializing MongoDB client: {e}")
    # Create a dummy client for testing
    client = None
    db = None

async def create_session(session_data: dict):
    """Create a new session"""
    try:
        if db is None:
            raise Exception("Database not initialized")
        result = await db.sessions.insert_one(session_data)
        return result.inserted_id
    except Exception as e:
        print(f"❌ Error creating session: {e}")
        raise

async def get_session(session_id: str):
    """Get session by ID"""
    try:
        if db is None:
            raise Exception("Database not initialized")
        return await db.sessions.find_one({"session_id": session_id})
    except Exception as e:
        print(f"❌ Error getting session: {e}")
        raise

async def list_sessions():
    """List all sessions"""
    try:
        if db is None:
            raise Exception("Database not initialized")
        sessions_cursor = db.sessions.find({}).sort("created_at", -1)
        return await sessions_cursor.to_list(100)
    except Exception as e:
        print(f"❌ Error listing sessions: {e}")
        raise

async def delete_session(session_id: str):
    """Delete session by ID"""
    try: 
        if db is None:
            raise Exception("Database not initialized")
        result = await db.sessions.delete_one({"session_id": session_id})
        return result.deleted_count
    except Exception as e:
        print(f"❌ Error deleting session: {e}")
        raise

async def update_session_history(session_id: str, record: dict):
    """Update session history"""
    try:
        if db is None:
            raise Exception("Database not initialized")
        await db.sessions.update_one(
            {"session_id": session_id}, 
            {"$push": {"history": record}}
        )
    except Exception as e:
        print(f"❌ Error updating session history: {e}")
        raise

# Test connection function
async def test_connection():
    """Test MongoDB connection"""
    try:
        if db is None:
            return False, "Database not initialized"
        
        # Try to ping the database
        await client.admin.command('ping')
        return True, "MongoDB connection successful"
    except Exception as e:
        return False, f"MongoDB connection failed: {str(e)}"