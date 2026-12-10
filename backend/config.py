"""Configuration management for ResQSwarm AI backend."""

from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

# Resolve project root and backend directories
BACKEND_DIR = Path(__file__).resolve().parent
BASE_DIR = BACKEND_DIR.parent
DATA_DIR = BASE_DIR / "data"
RUNTIME_STATE_FILE = DATA_DIR / "runtime_state.json"

# Load environment variables from backend/.env first, then project root .env
load_dotenv(BACKEND_DIR / ".env", override=False)
load_dotenv(BASE_DIR / ".env", override=False)


class Settings:
    """Application settings loaded from environment variables."""

    APP_NAME: str = "ResQSwarm AI"
    APP_VERSION: str = "1.0.0"

    @property
    def GEMINI_API_KEY(self) -> str:
        return os.getenv("GEMINI_API_KEY", "").strip()

    @property
    def GEMINI_MODEL(self) -> str:
        return os.getenv("GEMINI_MODEL", "gemini-3.5-flash").strip() or "gemini-3.5-flash"

    @property
    def BACKEND_HOST(self) -> str:
        return os.getenv("BACKEND_HOST", "127.0.0.1")

    @property
    def BACKEND_PORT(self) -> int:
        return int(os.getenv("BACKEND_PORT", "8000"))

    @property
    def cors_origins(self) -> list[str]:
        required_defaults = [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5174",
            "http://localhost:4173",
            "http://127.0.0.1:4173",
        ]
        raw = os.getenv("CORS_ORIGINS", "")
        configured = [origin.strip() for origin in raw.split(",") if origin.strip()]
        merged: list[str] = []
        for origin in [*required_defaults, *configured]:
            if origin not in merged:
                merged.append(origin)
        return merged

    @property
    def is_gemini_configured(self) -> bool:
        """Return True only when a non-placeholder GEMINI_API_KEY is available."""
        key = self.GEMINI_API_KEY
        if not key:
            return False
        placeholders = {"your_api_key_here", "your-gemini-api-key", "changeme"}
        return key.lower() not in placeholders


settings = Settings()
