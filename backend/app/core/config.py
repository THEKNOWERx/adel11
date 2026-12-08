"""Application configuration loaded from environment variables."""

from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central configuration for MED-RESCUE backend service."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "MED-RESCUE-API"
    APP_VERSION: str = "0.1.0"
    APP_ENV: Literal["local", "development", "staging", "production"] = "local"
    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"

    HOST: str = "0.0.0.0"
    PORT: int = 8000
    CORS_ORIGINS: list[str] = Field(default=["http://localhost:3000", "http://localhost:8081"])

    SECRET_KEY: str = Field(
        default="local-dev-insecure-secret-key-change-in-production-min32ch",
        description="Cryptographic secret key for session signing",
    )

    # JWT Authentication
    JWT_SECRET_KEY: str = Field(
        default="local-dev-jwt-secret-key-change-in-production-min32ch!",
        description="Secret key used for JWT signing and verification",
    )
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # OTP Security Parameters
    OTP_EXPIRE_MINUTES: int = 5
    OTP_MAX_ATTEMPTS: int = 3
    OTP_COOLDOWN_SECONDS: int = 60
    OTP_MOCK_DEV_CODE: str = (
        "123456"  # Mock OTP code used only when mock provider active in dev/test
    )

    # Database
    DATABASE_URL: str = Field(
        default="postgresql+psycopg://medrescue_user:medrescue_dev_password@localhost:5432/medrescue_db",
        description="PostgreSQL + PostGIS connection string",
    )
    DATABASE_URL_ASYNC: str = Field(
        default="postgresql+asyncpg://medrescue_user:medrescue_dev_password@localhost:5432/medrescue_db",
        description="Async connection string for SQLAlchemy AsyncSession",
    )

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # Medical & Safety Guardrails
    EMERGENCY_DISPATCH_ENABLED: bool = False
    EMERGENCY_DISPATCH_MODE: Literal["disabled", "mock", "live"] = "mock"


settings = Settings()
