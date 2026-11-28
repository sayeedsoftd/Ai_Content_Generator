"""
Standalone Seed Script to configure or reset the default Admin user.
Can be executed directly via:
    python seed_admin.py
"""
import sys
import os

# Add project root to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.security import get_password_hash, verify_password
from app.models.user import User
import app.models  # ensure models are loaded

def seed_admin_user():
    print(f"[*] Initializing database schema if needed...")
    Base.metadata.create_all(bind=engine)

    admin_email = settings.DEFAULT_ADMIN_EMAIL.strip().lower()
    admin_password = settings.DEFAULT_ADMIN_PASSWORD
    admin_name = settings.DEFAULT_ADMIN_NAME

    print(f"[*] Checking admin user: {admin_email}")
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == admin_email).first()
        if not user:
            print(f"[*] Admin user does not exist. Creating new admin account...")
            user = User(
                name=admin_name,
                email=admin_email,
                password_hash=get_password_hash(admin_password),
                role="admin",
                status="active",
                tier="enterprise",
                credits=9999,
                is_active=True,
                default_language="English",
                default_tone="Professional",
                theme_preference="dark"
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            print(f"[SUCCESS] Admin account created successfully!")
        else:
            print(f"[*] Admin user exists (ID: {user.id}). Synchronizing role and password...")
            user.role = "admin"
            user.status = "active"
            user.is_active = True
            user.tier = "enterprise"
            if not verify_password(admin_password, user.password_hash):
                user.password_hash = get_password_hash(admin_password)
                print(f"[*] Password hash updated to match configured password.")
            db.commit()
            db.refresh(user)
            print(f"[SUCCESS] Admin account updated and verified successfully!")

        print("\n=======================================================")
        print(f" Admin ID:       {user.id}")
        print(f" Admin Name:     {user.name}")
        print(f" Admin Email:    {user.email}")
        print(f" Role:           {user.role}")
        print(f" Status:         {user.status}")
        print(f" Active:         {user.is_active}")
        print(f" Bcrypt Hash:    {user.password_hash[:20]}... (secured)")
        print("=======================================================\n")
        return user
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Failed to seed admin user: {e}", file=sys.stderr)
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_admin_user()
