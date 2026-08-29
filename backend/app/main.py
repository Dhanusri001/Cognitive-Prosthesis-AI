import os
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.db.session import engine
from app.db.models import Base

# Import Routers
from app.api.endpoints.health import router as health_router
from app.api.endpoints.patients import router as patients_router
from app.api.endpoints.people import router as people_router
from app.api.endpoints.memories import router as memories_router
from app.api.endpoints.recognition import router as recognition_router
from app.api.endpoints.objects import router as objects_router
from app.api.endpoints.emotion import router as emotion_router
from app.api.endpoints.chat import router as chat_router
from app.api.endpoints.interactions import router as interactions_router

# Create Database tables on startup
print("Initializing database tables...")
Base.metadata.create_all(bind=engine)
print("Database tables initialized.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Multimodal AI Cognitive Prosthesis - Backend Core Services",
    version="1.0.0",
)

# CORS setup
origins = settings.ALLOWED_ORIGINS
if isinstance(origins, str):
    origins = [origins]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Uploads directory for static files access (photos)
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Router setup
app.include_router(health_router)
app.include_router(patients_router)
app.include_router(people_router)
app.include_router(memories_router)
app.include_router(recognition_router)
app.include_router(objects_router)
app.include_router(emotion_router)
app.include_router(chat_router)
app.include_router(interactions_router)


@app.get("/")
async def root():
    return {
        "message": "Welcome to the Multimodal AI Cognitive Prosthesis API",
        "docs_url": "/docs",
        "health_check": "/health"
    }


if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
