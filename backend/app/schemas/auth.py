"""Pydantic schemas for authentication, password policy, MFA, and role management."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field, field_validator

UserRole = Literal["admin", "analyst", "decision_maker"]


class RegisterRequest(BaseModel):
    email: str = Field(min_length=5, max_length=160)
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    role: UserRole = "analyst"

    @field_validator("password")
    @classmethod
    def check_password_complexity(cls, value: str) -> str:
        has_letter = any(ch.isalpha() for ch in value)
        has_digit = any(ch.isdigit() for ch in value)
        if not (has_letter and has_digit):
            raise ValueError(
                "Password must be at least 8 characters and include both letters and numbers."
            )
        return value


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=160)
    password: str = Field(min_length=1, max_length=128)


class UserRead(BaseModel):
    id: str
    email: str
    full_name: str
    role: UserRole
    mfa_enabled: bool = False
    is_active: bool
    created_at: datetime


class AuthTokenResponse(BaseModel):
    access_token: str | None = None
    mfa_required: bool = False
    mfa_challenge_token: str | None = None
    token_type: str = "bearer"
    user: UserRead


class MfaVerifyLoginRequest(BaseModel):
    mfa_challenge_token: str
    code: str = Field(min_length=6, max_length=10)


class MfaSetupResponse(BaseModel):
    secret: str
    otpauth_uri: str
    qr_svg_data_uri: str


class MfaEnableRequest(BaseModel):
    code: str = Field(min_length=6, max_length=10)


class MfaDisableRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)


class UserRoleUpdate(BaseModel):
    role: UserRole
