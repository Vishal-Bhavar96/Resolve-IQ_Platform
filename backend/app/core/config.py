import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "ResolveIQ Platform"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "resolveiq_super_secret_jwt_key_2026_enterprise_secure"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 1 day

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./resolveiq.db")

    # File Uploads
    UPLOAD_DIR: str = os.path.join(os.getcwd(), "uploads")

    model_config = SettingsConfigDict(case_sensitive=True)

settings = Settings()

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
