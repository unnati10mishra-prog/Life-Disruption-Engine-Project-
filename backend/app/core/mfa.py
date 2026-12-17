"""RFC 6238 TOTP Multi-Factor Authentication helpers and SVG QR code generation."""

import base64
import hashlib
import hmac
import io
import secrets
import struct
import time
from urllib.parse import quote
import qrcode
import qrcode.image.svg

TOTP_INTERVAL_SECONDS = 30
TOTP_DIGITS = 6


def generate_totp_secret() -> str:
    """Generate a random 160-bit Base32 secret compatible with authenticator apps."""
    raw = secrets.token_bytes(20)
    return base64.b32encode(raw).decode("ascii").rstrip("=")


def _decode_base32(secret: str) -> bytes:
    cleaned = secret.strip().replace(" ", "").upper()
    padding = (-len(cleaned)) % 8
    return base64.b32decode(cleaned + ("=" * padding), casefold=True)


def compute_totp_code(secret: str, for_time: int | None = None) -> str:
    """Compute the 6-digit RFC 6238 HMAC-SHA1 TOTP code for a given timestamp."""
    timestamp = int(time.time()) if for_time is None else int(for_time)
    counter = timestamp // TOTP_INTERVAL_SECONDS
    key = _decode_base32(secret)
    msg = struct.pack(">Q", counter)
    digest = hmac.new(key, msg, hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code_int = (struct.unpack(">I", digest[offset : offset + 4])[0] & 0x7FFFFFFF) % (
        10**TOTP_DIGITS
    )
    return f"{code_int:0{TOTP_DIGITS}d}"


def verify_totp_code(
    secret: str,
    code: str,
    window: int = 1,
    for_time: int | None = None,
) -> bool:
    """Verify a 6-digit code allowing +/- `window` 30-second steps for clock drift."""
    cleaned_code = code.strip().replace(" ", "")
    if len(cleaned_code) != TOTP_DIGITS or not cleaned_code.isdigit():
        return False

    now = int(time.time()) if for_time is None else int(for_time)
    for step_offset in range(-window, window + 1):
        candidate = compute_totp_code(
            secret, for_time=now + step_offset * TOTP_INTERVAL_SECONDS
        )
        if hmac.compare_digest(candidate, cleaned_code):
            return True
    return False


def build_otpauth_uri(
    email: str,
    secret: str,
    issuer: str = "Life Disruption Engine",
) -> str:
    """Build standard otpauth:// URI recognized by Google/Microsoft Authenticator."""
    label = quote(f"{issuer}:{email}")
    issuer_param = quote(issuer)
    return (
        f"otpauth://totp/{label}?secret={secret}"
        f"&issuer={issuer_param}&algorithm=SHA1&digits={TOTP_DIGITS}&period={TOTP_INTERVAL_SECONDS}"
    )


def generate_qr_svg_data_uri(otpauth_uri: str) -> str:
    """Render an offline SVG QR code data URI for scanning in authenticator apps."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(otpauth_uri)
    qr.make(fit=True)
    img = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
    buf = io.BytesIO()
    img.save(buf)
    svg_b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/svg+xml;base64,{svg_b64}"
