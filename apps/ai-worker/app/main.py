from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from datetime import datetime, timezone
from contextlib import asynccontextmanager
import uuid
import json
import traceback
from app.config import PORT, FRONTEND_URL
from app.routers import document_processing, retrieval, generation
import logging

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

logger = logging.getLogger(__name__)


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Middleware to log requests with correlation IDs"""
    
    async def dispatch(self, request: Request, call_next):
        correlation_id = str(uuid.uuid4())

        # Add correlation ID to request state for use in endpoints
        request.state.correlation_id = correlation_id

        start_time = datetime.now(timezone.utc)

        # Log incoming request
        logger.info(
            f"[{correlation_id}] {request.method} {request.url.path} - "
            f"Client: {request.client.host if request.client else 'unknown'}"
        )

        try:
            response = await call_next(request)
            process_time = (datetime.now(timezone.utc) - start_time).total_seconds()

            # Log response
            logger.info(
                f"[{correlation_id}] {request.method} {request.url.path} - "
                f"Status: {response.status_code} - "
                f"Duration: {process_time:.3f}s"
            )

            # Add correlation ID to response headers
            response.headers["X-Correlation-ID"] = correlation_id

            return response

        except Exception as e:
            process_time = (datetime.now(timezone.utc) - start_time).total_seconds()
            logger.error(
                f"[{correlation_id}] {request.method} {request.url.path} - "
                f"Error: {str(e)} - "
                f"Duration: {process_time:.3f}s"
            )
            raise


async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler for unhandled exceptions"""
    correlation_id = getattr(request.state, 'correlation_id', str(uuid.uuid4()))

    logger.error(
        f"[{correlation_id}] Unhandled exception in {request.method} {request.url.path}: "
        f"{str(exc)}\n{traceback.format_exc()}"
    )

    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "code": "INTERNAL_SERVER_ERROR",
            "correlation_id": correlation_id
        }
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager for startup and shutdown events"""
    # Startup
    logger.info("AI Worker Service starting up...")
    logger.info(f"API Documentation: http://localhost:{PORT}/docs")
    yield
    # Shutdown
    logger.info("AI Worker Service shutting down...")


app = FastAPI(
    title="AI Worker Service",
    version="1.0.0",
    description="Python AI Worker for document processing, text extraction, and RAG",
    lifespan=lifespan
)

# CORS middleware configuration to accept requests from NestJS API and Frontend
# Configured via FRONTEND_URL environment variable for security
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3003", "http://localhost:3003"],  # Frontend + NestJS API
    allow_credentials=True,
    allow_methods=["POST", "GET"],  # Restrict to needed methods only
    allow_headers=["*"],
)

# Add request logging middleware
app.add_middleware(RequestLoggingMiddleware)

# Add global exception handler
app.add_exception_handler(Exception, global_exception_handler)

# Include routers
app.include_router(document_processing.router)
app.include_router(retrieval.router)
app.include_router(generation.router)


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=PORT)
