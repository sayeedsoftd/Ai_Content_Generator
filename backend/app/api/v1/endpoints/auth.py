import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import requests

from app.core.config import settings
from app.core.database import get_db
from app.core.security import verify_password, get_password_hash, create_access_token
from app.models.user import User
from app.services.activity_service import log_activity
from app.schemas.user import (
    UserCreate,
    UserLogin,
    UserResponse,
    Token,
    GoogleAuthRequest,
    UserUpdate,
    PasswordChangeRequest,
    AccountDeleteRequest,
)
from app.api.deps import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user account with email, name, and hashed password.
    Allocates 50 free credits and returns signed JWT token.
    """
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == user_in.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists. Please sign in.",
        )

    # Sanitize and hash password
    user_name = user_in.name or user_in.email.split("@")[0].capitalize()
    hashed = get_password_hash(user_in.password)

    new_user = User(
        name=user_name,
        email=user_in.email.lower(),
        password_hash=hashed,
        role="user",
        tier="free",
        credits=50,
        is_active=True,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    logger.info(f"New user registered: {new_user.email} (ID: {new_user.id})")
    log_activity(
        db=db,
        action="USER_REGISTER",
        description=f"New user registered: {new_user.email}",
        user_id=new_user.id
    )

    access_token = create_access_token(
        subject=new_user.id,
        email=new_user.email,
        token_version=new_user.token_version or 1,
    )
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse.model_validate(new_user)
    )

@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticate user with email and password.
    Returns signed JWT access token.
    """
    clean_email = str(login_data.email).strip().lower()
    clean_password = str(login_data.password).strip()

    user = db.query(User).filter(User.email == clean_email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.password_hash:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This account was registered using Google Sign-In. Please click 'Sign in with Google'.",
        )

    # Validate against bcrypt password hash (checking raw input and trimmed input)
    is_valid = verify_password(login_data.password, user.password_hash)
    if not is_valid and clean_password:
        is_valid = verify_password(clean_password, user.password_hash)

    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active or getattr(user, 'status', None) == "blocked":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated or blocked by an administrator. Please contact support.",
        )

    logger.info(f"User logged in: {user.email}")
    log_activity(
        db=db,
        action="USER_LOGIN",
        description=f"User signed in: {user.email}",
        user_id=user.id
    )
    access_token = create_access_token(
        subject=user.id,
        email=user.email,
        token_version=user.token_version or 1,
    )
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )

@router.post("/google", response_model=Token)
def google_auth(auth_data: GoogleAuthRequest, db: Session = Depends(get_db)):
    """
    Authenticate or register via real Google OAuth 2.0 / Google Identity Services.
    Accepts verified Google ID token (credential) or verified Google OAuth access_token.
    Rejects any unverified, spoofed, or manual input.
    """
    email: Optional[str] = None
    name: Optional[str] = None
    google_id: Optional[str] = None
    profile_image: Optional[str] = None

    if not auth_data.credential and not auth_data.access_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google authentication token (credential or access_token) is required.",
        )

    # 1. Verification of Google ID Token (from Google Identity Services)
    if auth_data.credential:
        try:
            target_audience = settings.GOOGLE_CLIENT_ID if (settings.GOOGLE_CLIENT_ID and "your_google_client_id" not in settings.GOOGLE_CLIENT_ID) else None
            try:
                from google.oauth2 import id_token
                from google.auth.transport import requests as google_requests
                id_info = id_token.verify_oauth2_token(
                    auth_data.credential,
                    google_requests.Request(),
                    audience=target_audience
                )
            except Exception as local_err:
                logger.warning(f"Local token verification fallback: {local_err}")
                verify_url = f"https://oauth2.googleapis.com/tokeninfo?id_token={auth_data.credential}"
                res = requests.get(verify_url, timeout=10)
                if res.status_code != 200:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Google token verification failed: Invalid or expired ID token."
                    )
                id_info = res.json()

            if target_audience and id_info.get("aud") != target_audience:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Google token verification failed: Audience mismatch."
                )

            email = id_info.get("email")
            google_id = str(id_info.get("sub"))
            name = id_info.get("name")
            profile_image = id_info.get("picture")
            
            # Ensure email was verified by Google
            if not id_info.get("email_verified", True):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Google account email is not verified by Google."
                )
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error validating Google ID token: {e}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Google authentication failed: {str(e)}"
            )

    # 2. Verification of Google OAuth 2.0 Access Token
    elif auth_data.access_token:
        try:
            userinfo_res = requests.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {auth_data.access_token}"},
                timeout=10
            )
            if userinfo_res.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Google OAuth verification failed: Invalid access token."
                )
            userinfo = userinfo_res.json()
            if not userinfo.get("email_verified", True):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Google account email is not verified by Google."
                )
            email = userinfo.get("email")
            google_id = str(userinfo.get("sub"))
            name = userinfo.get("name")
            profile_image = userinfo.get("picture")
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error validating Google access token: {e}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Google OAuth connection failed: {str(e)}"
            )

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google profile must provide a valid verified email address."
        )

    # Check if user already exists by google_id or verified email
    user = db.query(User).filter(
        (User.google_id == google_id) | (User.email == email.lower())
    ).first()

    if not user:
        # Create brand-new user with 50 credits and active status
        user = User(
            name=name or email.split("@")[0].capitalize(),
            email=email.lower(),
            google_id=google_id,
            profile_image=profile_image,
            role="user",
            status="active",
            tier="free",
            credits=50,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        logger.info(f"New user created via verified Google OAuth: {user.email} (ID: {user.id})")
        log_activity(
            db=db,
            action="GOOGLE_REGISTER",
            description=f"New user registered via Google OAuth: {user.email}",
            user_id=user.id
        )
    else:
        # Update OAuth identifiers and profile image if not set
        changed = False
        if not user.google_id and google_id:
            user.google_id = google_id
            changed = True
        if profile_image and (not user.profile_image or user.profile_image != profile_image):
            user.profile_image = profile_image
            changed = True
        if name and not user.name:
            user.name = name
            changed = True
        if changed:
            user.updated_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(user)

        logger.info(f"User signed in via verified Google OAuth: {user.email} (ID: {user.id})")
        log_activity(
            db=db,
            action="GOOGLE_LOGIN",
            description=f"User signed in via Google OAuth: {user.email}",
            user_id=user.id
        )

    if not user.is_active or getattr(user, 'status', None) == "blocked":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated or blocked by an administrator. Please contact support.",
        )

    access_token = create_access_token(
        subject=user.id,
        email=user.email,
        token_version=user.token_version or 1,
    )
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )

@router.get("/me", response_model=UserResponse)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Protected route returning authenticated user's profile and credit balance."""
    return UserResponse.model_validate(current_user)

@router.post("/logout")
def logout_endpoint(current_user: User = Depends(get_current_user)):
    """Protected route to acknowledge user logout."""
    return {"success": True, "message": "Successfully logged out."}

@router.patch("/profile", response_model=UserResponse)
@router.put("/profile", response_model=UserResponse)
def update_profile(
    profile_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Update authenticated user's profile details and preferences.
    Persists name, profile image, default language, default AI tone, and theme preference to MySQL.
    """
    if profile_data.name is not None:
        trimmed = profile_data.name.strip()
        if len(trimmed) > 0:
            current_user.name = trimmed

    if profile_data.profile_image is not None:
        current_user.profile_image = profile_data.profile_image.strip() or None

    if profile_data.default_language is not None:
        lang = profile_data.default_language.strip()
        if lang in ["English", "Bangla"]:
            current_user.default_language = lang

    if profile_data.default_tone is not None:
        tone = profile_data.default_tone.strip()
        if len(tone) > 0:
            current_user.default_tone = tone

    if profile_data.theme_preference is not None:
        theme = profile_data.theme_preference.strip().lower()
        if theme in ["dark", "light", "system"]:
            current_user.theme_preference = theme

    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(current_user)
    logger.info(f"User updated profile: {current_user.email}")
    return UserResponse.model_validate(current_user)

@router.post("/change-password")
def change_password(
    pwd_data: PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Change user password with verification of current password.
    Requires minimum 6 characters.
    Increments token_version to invalidate prior session tokens and returns a fresh access token.
    """
    if current_user.password_hash:
        if not verify_password(pwd_data.current_password, current_user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The current password you provided is incorrect.",
            )
    elif not current_user.google_id:
        # If user has neither password_hash nor google_id, anomaly
        pass

    if len(pwd_data.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 6 characters long.",
        )

    # Hash new password
    current_user.password_hash = get_password_hash(pwd_data.new_password)
    current_user.token_version = (current_user.token_version or 1) + 1
    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(current_user)

    logger.info(f"Password changed for user: {current_user.email}")

    # Generate new token for the active session
    new_token = create_access_token(
        subject=current_user.id,
        email=current_user.email,
        token_version=current_user.token_version,
    )

    return {
        "success": True,
        "message": "Password updated successfully. Your new password is now active.",
        "access_token": new_token,
        "token_type": "bearer",
    }

@router.post("/logout-all")
def logout_all_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Terminates all active sessions across all devices by incrementing the user's token version.
    """
    current_user.token_version = (current_user.token_version or 1) + 1
    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()
    logger.info(f"All sessions revoked for user: {current_user.email}")
    return {
        "success": True,
        "message": "All active sessions have been terminated. Please sign in again.",
    }

@router.delete("/account")
def delete_account(
    req: AccountDeleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Permanently delete the authenticated user's account and all associated data.
    Requires confirm_text=='DELETE' and password verification for password-based accounts.
    """
    if req.confirm_text.strip().upper() != "DELETE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please type 'DELETE' to confirm account termination.",
        )

    if current_user.password_hash:
        if not req.password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password is required to confirm account deletion.",
            )
        if not verify_password(req.password, current_user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incorrect password. Account deletion aborted.",
            )

    user_email = current_user.email
    db.delete(current_user)
    db.commit()
    logger.info(f"User account deleted: {user_email}")
    return {
        "success": True,
        "message": "Your account and all associated data have been permanently removed.",
    }
