"""Password hashing and session tokens (stdlib only).

Passwords: PBKDF2-HMAC-SHA256 with a per-user random salt, stored as
"pbkdf2_sha256$<iterations>$<salt_hex>$<hash_hex>". Verification is
constant-time. Session tokens are 256-bit random values; only their
SHA-256 hash is stored server-side.
"""

import hashlib
import hmac
import secrets

ITERATIONS = 200_000
SALT_BYTES = 16
TOKEN_BYTES = 32
SESSION_TTL_SECONDS = 30 * 24 * 60 * 60  # 30 days


def hash_password(password):
    salt = secrets.token_bytes(SALT_BYTES)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, ITERATIONS
    )
    return "pbkdf2_sha256${}${}${}".format(ITERATIONS, salt.hex(), digest.hex())


def verify_password(password, stored):
    try:
        scheme, iterations, salt_hex, hash_hex = stored.split("$")
        if scheme != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt_hex),
            int(iterations),
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(digest.hex(), hash_hex)


def new_token():
    """Returns (raw_token_for_client, stored_hash)."""
    raw = secrets.token_urlsafe(TOKEN_BYTES)
    stored = hashlib.sha256(raw.encode("utf-8")).hexdigest()
    return raw, stored


def hash_token(raw):
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()
