"""Pydantic schemas for authentication, registration, and role management."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

UserRole = Literal["admin", "analyst", "decision_maker"]


class RegisterRequest(BaseModel):
    email: str = Field(min_length=5, max_length=160)
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=6, max_length=128)
    role: UserRole = "analyst"


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=160)
    password: str = Field(min_length=1, max_length=128)


class UserRead(BaseModel):
    id: str
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class UserRoleUpdate(BaseModel):
    role: UserRole
