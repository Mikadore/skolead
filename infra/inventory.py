"""The single production server, pinned to the committed host public key."""

import os
from pathlib import Path

from config import load_config

ROOT = Path(__file__).resolve().parent
HOST_KEY_FILE = ROOT / "host_key.pub"
config = load_config("setup")


def load_host_key() -> tuple[str, str]:
    fields = HOST_KEY_FILE.read_text(encoding="utf-8").split()
    if len(fields) < 2 or not fields[0].startswith("ssh-"):
        raise ValueError("infra/host_key.pub must contain the VPS SSH public key")
    return fields[0], fields[1]


host_key_type, host_key_data = load_host_key()
if not host_key_type.startswith("ssh-"):
    raise ValueError("infra/host_key.pub must contain the VPS SSH public key")

# Paramiko's known_hosts lookup uses the connection hostname. Bind the committed
# key to DEPLOY_HOST in a local ignored file so StrictHostKeyChecking can stay on.
known_hosts_file = ROOT / ".known_hosts"
known_hosts_file.write_text(
    f"{config.deploy_host} {host_key_type} {host_key_data}\n",
    encoding="utf-8",
)
os.chmod(known_hosts_file, 0o600)

hosts = [
    (
        config.deploy_host,
        {
            "ssh_user": config.user,
            "ssh_key": str(config.ssh_key_path),
            "ssh_allow_agent": False,
            "ssh_look_for_keys": False,
            "ssh_known_hosts_file": str(known_hosts_file),
            "ssh_strict_host_key_checking": "yes",
        },
    ),
]
