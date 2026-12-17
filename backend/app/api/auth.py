"""Authentication, TOTP MFA, and role-management endpoints (SRS Section 2)."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.mfa import (
    build_otpauth_uri,
    generate_qr_svg_data_uri,
    generate_totp_secret,
    verify_totp_code,
)
from app.core.security import (
    create_access_token,
    create_mfa_challenge_token,
    decode_mfa_challenge_token,
    get_current_user,
    hash_password,
    require_roles,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import (
    AuthTokenResponse,
    LoginRequest,
    MfaDisableRequest,
    MfaEnableRequest,
    MfaSetupResponse,
    MfaVerifyLoginRequest,
    RegisterRequest,
    UserRead,
    UserRoleUpdate,
)

router = APIRouter(tags=["auth"])


@router.post(
    "/auth/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Register a new Analyst or Decision Maker account."""
    normalized_email = payload.email.strip().lower()
    if payload.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Public self-registration cannot assign the 'admin' role.",
        )

    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        role=payload.role,
        password_hash=hash_password(payload.password),
        mfa_enabled=False,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user)
    return AuthTokenResponse(
        access_token=token,
        mfa_required=False,
        user=_to_user_read(user),
    )


@router.post("/auth/login", response_model=AuthTokenResponse)
def login_user(
    payload: LoginRequest,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """
    Authenticate with email + password.

    If MFA is enabled on the account, returns a short-lived `mfa_challenge_token`
    instead of an access token until the 6-digit TOTP code is verified.
    """
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )

    if user.mfa_enabled and user.mfa_secret:
        challenge = create_mfa_challenge_token(user)
        return AuthTokenResponse(
            access_token=None,
            mfa_required=True,
            mfa_challenge_token=challenge,
            user=_to_user_read(user),
        )

    token = create_access_token(user)
    return AuthTokenResponse(
        access_token=token,
        mfa_required=False,
        user=_to_user_read(user),
    )


@router.post("/auth/mfa/verify", response_model=AuthTokenResponse)
def verify_mfa_login(
    payload: MfaVerifyLoginRequest,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Complete a 2-step MFA login by verifying a 6-digit authenticator code."""
    user = decode_mfa_challenge_token(payload.mfa_challenge_token, db)
    if not user.mfa_enabled or not user.mfa_secret:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MFA is not enabled on this account.",
        )
    if not verify_totp_code(user.mfa_secret, payload.code):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid 6-digit authenticator code.",
        )

    token = create_access_token(user)
    return AuthTokenResponse(
        access_token=token,
        mfa_required=False,
        user=_to_user_read(user),
    )


@router.post("/auth/mfa/setup", response_model=MfaSetupResponse)
def start_mfa_setup(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MfaSetupResponse:
    """Generate a new TOTP secret and scannable SVG QR code for the signed-in user."""
    secret = generate_totp_secret()
    current_user.mfa_secret = secret
    db.commit()

    uri = build_otpauth_uri(current_user.email, secret)
    qr_svg = generate_qr_svg_data_uri(uri)
    return MfaSetupResponse(
        secret=secret,
        otpauth_uri=uri,
        qr_svg_data_uri=qr_svg,
    )


@router.post("/auth/mfa/enable", response_model=UserRead)
def enable_mfa(
    payload: MfaEnableRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserRead:
    """Confirm TOTP setup by verifying a 6-digit code and enabling MFA."""
    if not current_user.mfa_secret:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Run MFA setup first to generate an authenticator secret.",
        )
    if not verify_totp_code(current_user.mfa_secret, payload.code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid 6-digit verification code. Check your authenticator clock and retry.",
        )

    current_user.mfa_enabled = True
    db.commit()
    db.refresh(current_user)
    return _to_user_read(current_user)


@router.post("/auth/mfa/disable", response_model=UserRead)
def disable_mfa(
    payload: MfaDisableRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserRead:
    """Disable MFA after confirming the user's current password."""
    if not verify_password(payload.password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password.",
        )

    current_user.mfa_enabled = False
    current_user.mfa_secret = None
    db.commit()
    db.refresh(current_user)
    return _to_user_read(current_user)


@router.get("/auth/me", response_model=UserRead)
def read_current_user(current_user: User = Depends(get_current_user)) -> UserRead:
    """Return the currently authenticated user profile."""
    return _to_user_read(current_user)


@router.get("/users", response_model=list[UserRead])
def list_users(
    _admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[UserRead]:
    """List all user accounts (Environment Administrator only)."""
    users = db.query(User).order_by(User.created_at.asc()).all()
    return [_to_user_read(u) for u in users]


@router.patch("/users/{user_id}/role", response_model=UserRead)
def update_user_role(
    user_id: str,
    payload: UserRoleUpdate,
    admin_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> UserRead:
    """Update a user's SRS role (Environment Administrator only)."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User '{user_id}' not found.",
        )
    if user.id == admin_user.id and payload.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot demote your own active administrator account.",
        )
    user.role = payload.role
    db.commit()
    db.refresh(user)
    return _to_user_read(user)


def _to_user_read(user: User) -> UserRead:
    return UserRead(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,  # type: ignore[arg-type]
        mfa_enabled=user.mfa_enabled,
        is_active=user.is_active,
        created_at=user.created_at,
    )
