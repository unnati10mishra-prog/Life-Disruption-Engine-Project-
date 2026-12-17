"""Seeds clearly labelled local demonstration user accounts for all 3 SRS roles."""

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User


DEMO_USERS = [
    ("admin@lde.local", "LDE Administrator (Demo)", "admin", "Admin@123"),
    ("analyst@lde.local", "LDE Analyst (Demo)", "analyst", "Analyst@123"),
    ("decision@lde.local", "LDE Decision Maker (Demo)", "decision_maker", "Decision@123"),
]


def seed_demo_users(db: Session) -> None:
    """Create default role demo accounts if the users table is empty."""
    if db.query(User).count() > 0:
        return

    for email, full_name, role, password in DEMO_USERS:
        db.add(
            User(
                email=email,
                full_name=full_name,
                role=role,
                password_hash=hash_password(password),
                is_active=True,
            )
        )
    db.commit()
