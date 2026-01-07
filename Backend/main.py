from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from routes import session, code
from agent import validate_api_key
import logging
import traceback

# Configure logging with more detail
logging.basicConfig(
    level=logging.DEBUG,  # Changed to DEBUG for more info
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Lifespan context manager for startup/shutdown events
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("🚀 Starting Code Mentor Assistant API...")
    
    # Validate API key on startup
    is_valid, message = await validate_api_key()
    if is_valid:
        logger.info(f"✅ {message}")
    else:
        logger.error(f"❌ API Key Validation Failed: {message}")
        logger.warning("⚠️  The application will start, but AI features may not work properly.")
    
    logger.info("✅ Application startup complete")
    
    yield
    
    # Shutdown
    logger.info("👋 Shutting down Code Mentor Assistant API...")

# Initialize FastAPI app with lifespan
app = FastAPI(
    title="Code Mentor Assistant API",
    description="AI-powered code analysis and chat assistant",
    version="1.0.0",
    lifespan=lifespan
)

# Add exception handler to catch all errors
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"❌ Global exception handler caught: {exc}", exc_info=True)
    logger.error(f"Request: {request.method} {request.url}")
    logger.error(f"Traceback: {traceback.format_exc()}")
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": str(exc),
            "type": type(exc).__name__,
            "detail": "An internal error occurred. Check server logs for details."
        }
    )

# CORS Configuration
origins = [
    "http://localhost",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(session.router, prefix="/api/session", tags=["Sessions"])
app.include_router(code.router, prefix="/api/code", tags=["Code Analysis & Chat"])

# Root endpoint
@app.get("/", tags=["Root"])
def read_root():
    return {
        "message": "Code Mentor Assistant API Running",
        "version": "1.0.0",
        "status": "healthy",
        "endpoints": {
            "sessions": "/api/session",
            "code": "/api/code",
            "docs": "/docs",
            "redoc": "/redoc"
        }
    }

# Health check endpoint
@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "Code Mentor Assistant",
        "version": "1.0.0"
    }

# API information endpoint
@app.get("/api/info", tags=["Info"])
def api_info():
    return {
        "api_name": "Code Mentor Assistant",
        "version": "1.0.0",
        "features": [
            "Code explanation",
            "Code debugging",
            "Code generation",
            "Code improvement",
            "General chat assistance",
            "Session management",
            "Persistent history"
        ],
        "supported_languages": [
            "python",
            "javascript",
            "java",
            "cpp",
            "csharp",
            "go",
            "rust",
            "php",
            "ruby",
            "typescript"
        ],
        "actions": [
            "explain",
            "debug",
            "generate",
            "improve"
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="debug"  # Changed to debug
    )