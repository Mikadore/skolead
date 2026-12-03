"""Render environment files without exposing secret values in command output."""

from config import InfraConfig


def render_app_env(config: InfraConfig) -> str:
    """Render non-secret settings used for Compose interpolation and the app."""
    return "\n".join(
        (
            f"APP_URL={str(config.app_url).rstrip('/')}",
            f"APP_PORT={config.app_port}",
            "AI_ENABLED=false",
            f"APP_IMAGE_REPOSITORY={config.image_repository}",
            f"POSTGRES_VOLUME_NAME={config.volume_name}",
            "",
        ),
    )


def render_seed_env(config: InfraConfig) -> str:
    """Render literal one-run seed credentials for a temporary mode-0600 file."""
    if config.demo_admin_password is None or config.demo_user_password is None:
        raise ValueError("deploy config requires both demo passwords")

    values = (
        ("DEMO_ACCOUNTS_ENABLED", "true"),
        ("DEMO_ADMIN_EMAIL", config.demo_admin_email),
        ("DEMO_ADMIN_PASSWORD", config.demo_admin_password.get_secret_value()),
        ("DEMO_USER_EMAIL", config.demo_user_email),
        ("DEMO_USER_PASSWORD", config.demo_user_password.get_secret_value()),
    )
    return "".join(f"{key}={value}\n" for key, value in values)


def render_deploy_env(config: InfraConfig) -> str:
    """Render safe deploy inputs consumed by deploy.sh."""
    if config.image_digest is None:
        raise ValueError("deploy config requires an image digest")
    values = [
        f"IMAGE_REPOSITORY={config.image_repository}",
        f"IMAGE_DIGEST={config.image_digest}",
    ]
    if config.ghcr_user is not None:
        values.append(f"GHCR_USER={config.ghcr_user}")
    return "\n".join(values) + "\n"
