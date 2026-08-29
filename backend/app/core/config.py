import os
from typing import List, Union
from pydantic import validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "Multimodal AI Cognitive Prosthesis with Emotion AI"
    PORT: int = 8000
    ENVIRONMENT: str = "development"
    
    # CORS Origins configuration
    ALLOWED_ORIGINS: Union[str, List[str]] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    @validator("ALLOWED_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> Union[List[str], str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    # Database
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/cognitive_prosthesis"

    # Qdrant Vector DB
    QDRANT_LOCAL_PATH: str = "qdrant_db"
    
    # Upload Dir
    UPLOAD_DIR: str = "uploads"

    # AI & LLM Service Configuration
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama3-8b-8192"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

# Ensure uploads and local DB folders exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.QDRANT_LOCAL_PATH, exist_ok=True)
