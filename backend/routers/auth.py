from fastapi import APIRouter, HTTPException
from jose import jwt
from datetime import datetime, timedelta
import os

from schemas import AdminLogin

router = APIRouter()

SECRET_KEY = os.getenv("JWT_SECRET", "coding-assessment-secret-key-2024")
ALGORITHM = "HS256"

# Simple demo credentials
DEMO_ADMINS = {
    "admin": "admin123",
    "test": "test123"
}

def create_token(admin_id: str, username: str) -> str:
    expire = datetime.utcnow() + timedelta(hours=24)
    return jwt.encode(
        {"sub": admin_id, "username": username, "exp": expire},
        SECRET_KEY,
        algorithm=ALGORITHM,
    )

@router.post("/admin/login")
def admin_login(body: AdminLogin):
    try:
        if body.username in DEMO_ADMINS and DEMO_ADMINS[body.username] == body.password:
            token = create_token(body.username, body.username)
            return {"token": token, "username": body.username, "id": body.username}
        raise HTTPException(status_code=401, detail="Invalid credentials")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/admin/setup-password")
def setup_admin_password(body: AdminLogin):
    """Demo setup endpoint."""
    DEMO_ADMINS[body.username] = body.password
    return {"message": f"Admin {body.username} configured"}
