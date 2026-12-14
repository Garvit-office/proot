
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Proot Nutrition AI"
    database_url: str = (
        "postgresql+psycopg://proot:proot_local_password"
        "@localhost:5433/proot_nutrition"
    )
    storage_dir: str = "storage/images"
    max_image_size_mb: int = 12

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )


settings = Settings()
