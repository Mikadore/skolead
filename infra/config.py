"""Validated infrastructure settings; this is the only module that reads env vars."""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Literal, Self

from pydantic import (
    AnyHttpUrl,
    BaseModel,
    ConfigDict,
    Field,
    SecretStr,
    field_validator,
    model_validator,
)

Mode = Literal["setup", "deploy"]


class InfraConfig(BaseModel):
    model_config = ConfigDict(frozen=True)

    mode: Mode
    user: str = "skoda"
    app_dir: Path = Path("/srv/apps/skolead")
    app_url: AnyHttpUrl = AnyHttpUrl("https://skolead.mikadore.dev")
    app_port: int = Field(default=18100, ge=1024, le=65535)
    volume_name: str = "skolead_postgres_data"
    image_repository: str = "ghcr.io/mikadore/skolead"
    demo_admin_email: str = "admin@example.com"
    demo_user_email: str = "user@example.com"

    deploy_host: str
    ssh_key_path: Path

    image_digest: str | None = Field(default=None, pattern=r"^sha256:[0-9a-f]{64}$")
    ghcr_user: str | None = None
    github_token: SecretStr | None = None
    demo_admin_password: SecretStr | None = None
    demo_user_password: SecretStr | None = None
    # Optional AI provider credentials, forwarded to the running app container
    # through the server-side ai.env file. Absent keys simply disable their
    # provider; application startup and deployment never depend on them.
    groq_api_key: SecretStr | None = None
    gemini_api_key: SecretStr | None = None
    openrouter_api_key: SecretStr | None = None

    @field_validator("deploy_host")
    @classmethod
    def validate_deploy_host(cls, value: str) -> str:
        if not value or value.startswith("-") or any(character.isspace() for character in value):
            raise ValueError("DEPLOY_HOST must be an IP address or DNS name")
        return value

    @field_validator("ssh_key_path", mode="before")
    @classmethod
    def expand_ssh_key_path(cls, value: str | Path) -> Path:
        if not value:
            raise ValueError("SSH_KEY_PATH is required")
        return Path(value).expanduser()

    @field_validator("ssh_key_path")
    @classmethod
    def check_ssh_key_path(cls, value: Path) -> Path:
        if not value.is_file():
            raise ValueError("SSH_KEY_PATH must point to an existing private key file")
        return value

    @field_validator("image_repository")
    @classmethod
    def validate_image_repository(cls, value: str) -> str:
        if not re.fullmatch(r"[a-z0-9.-]+(?::[0-9]+)?(?:/[a-z0-9._-]+)+", value):
            raise ValueError("APP_IMAGE_REPOSITORY must be a lowercase registry/repository name")
        return value

    @field_validator("volume_name")
    @classmethod
    def validate_volume_name(cls, value: str) -> str:
        if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]*", value):
            raise ValueError("POSTGRES_VOLUME_NAME contains unsupported characters")
        return value

    @field_validator("demo_admin_password", "demo_user_password")
    @classmethod
    def validate_demo_password(cls, value: SecretStr | None) -> SecretStr | None:
        if value is not None:
            password = value.get_secret_value()
            if len(password) < 8:
                raise ValueError("demo passwords must be at least 8 characters")
            if any(character in password for character in "\r\n\x00"):
                raise ValueError("demo passwords cannot contain line breaks or NUL")
        return value

    @field_validator("ghcr_user")
    @classmethod
    def validate_ghcr_user(cls, value: str | None) -> str | None:
        if value is not None and not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*", value):
            raise ValueError("GHCR_USER contains unsupported characters")
        return value

    @model_validator(mode="after")
    def validate_mode(self) -> Self:
        if self.mode == "deploy":
            required: dict[str, object | None] = {
                "IMAGE_DIGEST": self.image_digest,
                "DEMO_ADMIN_PASSWORD": self.demo_admin_password,
                "DEMO_USER_PASSWORD": self.demo_user_password,
            }
            if self.image_repository.startswith("ghcr.io/"):
                required["GHCR_USER"] = self.ghcr_user
                required["GITHUB_TOKEN"] = self.github_token
            missing = [name for name, value in required.items() if value is None]
            if missing:
                raise ValueError(f"missing deployment settings: {', '.join(missing)}")
        return self


def load_config(mode: Mode) -> InfraConfig:
    """Read and validate the deployment settings for one command."""
    ssh_key_path = os.environ.get("SSH_KEY_PATH")
    if not ssh_key_path:
        raise ValueError("SSH_KEY_PATH is required")

    config = InfraConfig(
        mode=mode,
        image_repository=os.environ.get(
            "APP_IMAGE_REPOSITORY",
            "ghcr.io/mikadore/skolead",
        ),
        deploy_host=os.environ.get("DEPLOY_HOST", ""),
        ssh_key_path=Path(ssh_key_path),
        image_digest=os.environ.get("IMAGE_DIGEST"),
        ghcr_user=os.environ.get("GHCR_USER"),
        github_token=SecretStr(os.environ["GITHUB_TOKEN"])
        if os.environ.get("GITHUB_TOKEN")
        else None,
        demo_admin_password=SecretStr(os.environ["DEMO_ADMIN_PASSWORD"])
        if os.environ.get("DEMO_ADMIN_PASSWORD")
        else None,
        demo_user_password=SecretStr(os.environ["DEMO_USER_PASSWORD"])
        if os.environ.get("DEMO_USER_PASSWORD")
        else None,
        groq_api_key=SecretStr(os.environ["GROQ_API_KEY"])
        if os.environ.get("GROQ_API_KEY")
        else None,
        gemini_api_key=SecretStr(os.environ["GEMINI_API_KEY"])
        if os.environ.get("GEMINI_API_KEY")
        else None,
        openrouter_api_key=SecretStr(os.environ["OPENROUTER_API_KEY"])
        if os.environ.get("OPENROUTER_API_KEY")
        else None,
    )
    return config
