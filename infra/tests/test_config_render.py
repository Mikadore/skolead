from __future__ import annotations

from pathlib import Path

import pytest
from pydantic import SecretStr, ValidationError

from config import InfraConfig, load_config
from render import render_ai_env, render_app_env, render_deploy_env, render_seed_env


def set_setup_environment(monkeypatch: pytest.MonkeyPatch, key_path: Path) -> None:
    for name in (
        "APP_IMAGE_REPOSITORY",
        "IMAGE_DIGEST",
        "GHCR_USER",
        "GITHUB_TOKEN",
        "DEMO_ADMIN_PASSWORD",
        "DEMO_USER_PASSWORD",
    ):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("DEPLOY_HOST", "203.0.113.8")
    monkeypatch.setenv("SSH_KEY_PATH", str(key_path))


def set_deploy_environment(monkeypatch: pytest.MonkeyPatch, key_path: Path) -> None:
    set_setup_environment(monkeypatch, key_path)
    monkeypatch.setenv("IMAGE_DIGEST", f"sha256:{'a' * 64}")
    monkeypatch.setenv("GHCR_USER", "skoda-bot")
    monkeypatch.setenv("GITHUB_TOKEN", "ghs-test-token")
    monkeypatch.setenv("DEMO_ADMIN_PASSWORD", "AdminPassword123!")
    monkeypatch.setenv("DEMO_USER_PASSWORD", "UserPassword123!")


def make_key(tmp_path: Path) -> Path:
    key_path = tmp_path / "deploy-key"
    key_path.write_text("test key", encoding="utf-8")
    return key_path


def test_setup_config_uses_typed_defaults_and_is_frozen(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    key_path = make_key(tmp_path)
    set_setup_environment(monkeypatch, key_path)

    config = load_config("setup")

    assert config.user == "skoda"
    assert config.app_dir == Path("/srv/apps/skolead")
    assert str(config.app_url).rstrip("/") == "https://skolead.mikadore.dev"
    assert config.app_port == 18100
    assert config.volume_name == "skolead_postgres_data"
    assert config.image_repository == "ghcr.io/mikadore/skolead"
    assert config.demo_admin_email == "admin@example.com"
    assert config.demo_user_email == "user@example.com"
    assert InfraConfig.model_config["frozen"] is True


def test_deploy_config_requires_digest_and_passwords(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    set_setup_environment(monkeypatch, make_key(tmp_path))
    with pytest.raises(ValidationError, match="IMAGE_DIGEST"):
        load_config("deploy")

    monkeypatch.setenv("IMAGE_DIGEST", "sha256:bad")
    with pytest.raises(ValidationError):
        load_config("deploy")


def test_deploy_rendering_keeps_secrets_out_of_deploy_environment(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    set_deploy_environment(monkeypatch, make_key(tmp_path))
    config = load_config("deploy")

    deploy_env = render_deploy_env(config)
    seed_env = render_seed_env(config)

    assert deploy_env == (
        "IMAGE_REPOSITORY=ghcr.io/mikadore/skolead\n"
        f"IMAGE_DIGEST=sha256:{'a' * 64}\n"
        "GHCR_USER=skoda-bot\n"
    )
    assert "GITHUB_TOKEN" not in deploy_env
    assert "AdminPassword123!" not in deploy_env
    assert "DEMO_ACCOUNTS_ENABLED=true" in seed_env
    assert "DEMO_ADMIN_EMAIL=admin@example.com" in seed_env
    assert "DEMO_ADMIN_PASSWORD=AdminPassword123!" in seed_env
    assert "DEMO_USER_PASSWORD=UserPassword123!" in seed_env
    assert config.github_token is not None
    assert "ghs-test-token" not in repr(config)


def test_seed_rendering_preserves_compose_special_characters() -> None:
    config = InfraConfig(
        mode="deploy",
        deploy_host="203.0.113.8",
        ssh_key_path=Path(__file__).resolve(),
        image_digest=f"sha256:{'b' * 64}",
        ghcr_user="skoda-bot",
        github_token=SecretStr("token-value"),
        demo_admin_password=SecretStr('quote" dollar$ slash\\ pass'),
        demo_user_password=SecretStr("normal-password"),
    )

    seed_env = render_seed_env(config)

    assert 'DEMO_ADMIN_PASSWORD=quote" dollar$ slash\\ pass' in seed_env


def test_local_registry_deploy_does_not_require_ghcr_credentials(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    set_setup_environment(monkeypatch, make_key(tmp_path))
    monkeypatch.setenv("APP_IMAGE_REPOSITORY", "127.0.0.1:5000/skolead")
    monkeypatch.setenv("IMAGE_DIGEST", f"sha256:{'c' * 64}")
    monkeypatch.setenv("DEMO_ADMIN_PASSWORD", "AdminPassword123!")
    monkeypatch.setenv("DEMO_USER_PASSWORD", "UserPassword123!")

    config = load_config("deploy")

    assert config.image_repository == "127.0.0.1:5000/skolead"
    assert config.github_token is None


def test_app_environment_rendering_is_non_secret() -> None:
    config = InfraConfig(
        mode="setup",
        deploy_host="203.0.113.8",
        ssh_key_path=Path(__file__).resolve(),
    )

    assert render_app_env(config) == (
        "APP_URL=https://skolead.mikadore.dev\n"
        "APP_PORT=18100\n"
        "APP_IMAGE_REPOSITORY=ghcr.io/mikadore/skolead\n"
        "POSTGRES_VOLUME_NAME=skolead_postgres_data\n"
    )


def test_ai_env_rendering_omits_unconfigured_providers() -> None:
    config = InfraConfig(
        mode="setup",
        deploy_host="203.0.113.8",
        ssh_key_path=Path(__file__).resolve(),
    )

    assert render_ai_env(config) == ""
    assert config.groq_api_key is None


def test_ai_env_rendering_writes_configured_keys_literally() -> None:
    config = InfraConfig(
        mode="setup",
        deploy_host="203.0.113.8",
        ssh_key_path=Path(__file__).resolve(),
        groq_api_key=SecretStr("gsk-test-groq"),
        gemini_api_key=SecretStr("gem-key"),
        openrouter_api_key=SecretStr("sk-or-test"),
    )

    ai_env = render_ai_env(config)

    assert ai_env == (
        "GROQ_API_KEY=gsk-test-groq\nGEMINI_API_KEY=gem-key\nOPENROUTER_API_KEY=sk-or-test\n"
    )
    # Secrets never leak through the config representation.
    assert "gsk-test-groq" not in repr(config)
    assert "gsk-test-groq" not in render_app_env(config)
    assert ai_env != render_app_env(config)
