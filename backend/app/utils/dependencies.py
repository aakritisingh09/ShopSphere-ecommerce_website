
import logging

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from jose import jwt, JWTError
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.user import User
from app.utils.tokens import SECRET_KEY, ALGORITHM


logger = logging.getLogger(__name__)

security = HTTPBearer(auto_error=False)


def unauthorized(detail="Invalid or expired authentication token."):
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"}
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:

    if credentials is None:
        raise unauthorized("Authentication required. Please log in.")

    if credentials.scheme.lower() != "bearer":
        raise unauthorized("Invalid authentication scheme.")

    token = credentials.credentials

    if not token:
        raise unauthorized("Authentication token is missing.")

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = payload.get("sub")

        if not isinstance(user_id, str) or not user_id.isdigit():
            raise unauthorized("Invalid authentication token subject.")

        user = (
            db.query(User)
            .filter(User.id == int(user_id))
            .first()
        )

        if user is None:
            raise unauthorized("User account not found.")

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account is inactive."
            )

        return user

    except HTTPException:
        raise

    except (JWTError, ValueError, TypeError):
        logger.warning("JWT validation failed.")
        raise unauthorized()

    except SQLAlchemyError:
        logger.exception("Database error during authentication.")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to authenticate user."
        )


def require_admin(
    current_user: User = Depends(get_current_user)
) -> User:

    if (current_user.role or "").strip().lower() != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required."
        )

    return current_user
