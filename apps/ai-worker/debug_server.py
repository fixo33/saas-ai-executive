#!/usr/bin/env python3
"""
Debug server for AI Worker FastAPI application
Run this file directly to start the server with debugging enabled
"""

import uvicorn
import os
import sys
from pathlib import Path

# Add the current directory to Python path
current_dir = Path(__file__).parent
sys.path.insert(0, str(current_dir))

# Import the FastAPI app
from app.main import app

def main():
    """Start the FastAPI server with uvicorn"""
    print("🐛 Starting AI Worker in DEBUG mode...")
    print(f"📁 Working directory: {current_dir}")
    print(f"🔍 Python path: {sys.path}")
    print("🌐 Server will be available at: http://localhost:8009")
    print("⚡ Auto-reload is enabled")
    print("-" * 50)
    
    try:
        uvicorn.run(
            "app.main:app",  # Module path to the FastAPI app
            host="0.0.0.0",
            port=8009,
            reload=True,
            reload_dirs=[str(current_dir)],  # Watch for changes in current directory
            log_level="debug"
        )
    except KeyboardInterrupt:
        print("\n👋 Shutting down AI Worker debug server...")
    except Exception as e:
        print(f"❌ Error starting server: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()