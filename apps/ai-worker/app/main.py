from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from app.config import PORT, FRONTEND_URL
from app.routers import document_processing
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

logger = logging.getLogger(__name__)

app = FastAPI(
    title="AI Worker Service",
    version="1.0.0",
    description="Python AI Worker for document processing, text extraction, and RAG"
)

# CORS middleware configuration to accept requests from NestJS API and Frontend
# Configured via FRONTEND_URL environment variable for security
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3001"],  # Frontend + NestJS API
    allow_credentials=True,
    allow_methods=["POST", "GET"],  # Restrict to needed methods only
    allow_headers=["*"],
)

# Include routers
app.include_router(document_processing.router)


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}


@app.on_event("startup")
async def startup_event():
    """Application startup event"""
    logger.info("AI Worker Service starting up...")
    logger.info(f"API Documentation: http://localhost:{PORT}/docs")


@app.on_event("shutdown")
async def shutdown_event():
    """Application shutdown event"""
    logger.info("AI Worker Service shutting down...")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=PORT)
