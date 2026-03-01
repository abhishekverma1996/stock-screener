"""
Stock Screener Web Application

A professional stock screener web application built with FastAPI and Bootstrap 5.
"""

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

# Ensure package imports work when running `python main.py` from the app directory
import os
import sys
_CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
_PROJECT_ROOT = os.path.dirname(_CURRENT_DIR)
if _PROJECT_ROOT not in sys.path:
    sys.path.insert(0, _PROJECT_ROOT)

from app.routes.stock_routes import router as stock_router

# Create FastAPI application
app = FastAPI(
    title="Stock Screener",
    description="Professional Stock Screener with EMA Crossover Strategy",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# (UI removed) Static files no longer served from FastAPI as Next.js is the UI.
# Commented out to avoid 404 mounts if directory deleted.
# app.mount("/static", StaticFiles(directory="app/static"), name="static")

# Include routes
app.include_router(stock_router)


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "message": "Stock Screener API is running"}


@app.get("/")
async def root():
    """Root endpoint - simple API root message."""
    return {"status": "ok", "message": "Stock Screener API root. See /docs."}


if __name__ == "__main__":
    # Allow running the server with: `python main.py` (no auto-reload)
    import uvicorn
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run(app, host=host, port=port)
