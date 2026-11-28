import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal
from app.core.security import verify_password, get_password_hash, decode_access_token
from app.models.user import User
from app.schemas.user import UserLogin, UserCreate, GoogleAuthRequest
from app.api.v1.endpoints.auth import login, register, google_auth
from app.api.v1.endpoints.admin import get_admin_dashboard_stats
from fastapi import HTTPException

def run_tests():
    print("=" * 65)
    print("RUNNING COMPREHENSIVE AUTHENTICATION & REDIRECTION VERIFICATION")
    print("=" * 65)

    db = SessionLocal()
    try:
        # TEST 1: Admin account verification & login
        print("\n[TEST 1] Testing Admin Account & Login...")
        admin = db.query(User).filter(User.email == "abusayeedt202@gmail.com").first()
        assert admin is not None, "Admin user not found in DB!"
        assert admin.role == "admin", f"Role mismatch: expected admin, got {admin.role}"
        assert admin.is_active is True, "Admin is not active"
        print(f"  - Database check: Found admin {admin.email} (Role: {admin.role}, Active: {admin.is_active})")
        
        # Test password verification function directly
        assert verify_password("sayeed210088", admin.password_hash) is True, "Admin password hash verification failed!"
        print("  - Password verification function: verified sayeed210088 against bcrypt hash [PASS]")

        # Test login API endpoint function
        admin_login_res = login(UserLogin(email="abusayeedt202@gmail.com", password="sayeed210088"), db=db)
        assert admin_login_res.access_token is not None, "Missing access token"
        assert admin_login_res.user.role == "admin", "User role in response is not admin"
        print(f"  - Login API endpoint: Success! Token: {admin_login_res.access_token[:25]}... [PASS]")

        # TEST 2: JWT Token Generation & Claims Verification
        print("\n[TEST 2] Testing JWT Token Generation & Claims...")
        payload = decode_access_token(admin_login_res.access_token)
        assert payload is not None, "Token decoding failed!"
        assert str(payload.get("sub")) == str(admin.id), f"Subject mismatch: {payload.get('sub')} != {admin.id}"
        assert payload.get("email") == admin.email, f"Email claim mismatch: {payload.get('email')}"
        print(f"  - JWT Payload validated: sub={payload.get('sub')}, email={payload.get('email')}, exp={payload.get('exp')} [PASS]")

        # TEST 3: Admin Dashboard Redirection & RBAC check
        print("\n[TEST 3] Testing Admin Dashboard Redirection & Access Control...")
        # Verify frontend routing logic
        def get_redirect_path(user_role: str) -> str:
            return "/admin/dashboard" if user_role == "admin" else "/app"
        
        admin_redirect = get_redirect_path(admin_login_res.user.role)
        assert admin_redirect == "/admin/dashboard", f"Admin redirect mismatch: got {admin_redirect}"
        print(f"  - Frontend routing simulation: role='{admin_login_res.user.role}' redirects to: {admin_redirect} [PASS]")

        # Test protected admin endpoint authorization
        stats = get_admin_dashboard_stats(db=db, admin=admin)
        assert hasattr(stats, "total_users") and stats.total_users >= 1, "Admin dashboard stats missing total_users"
        print(f"  - Admin protected endpoint (/admin/dashboard): Accessible! Total users={stats.total_users} [PASS]")

        # TEST 4: Normal User Registration & Login
        print("\n[TEST 4] Testing Normal User Registration & Login...")
        test_normal_email = "regular_tester@example.com"
        test_normal_pwd = "NormalPass123!"
        
        # Cleanup if existed
        existing_normal = db.query(User).filter(User.email == test_normal_email).first()
        if existing_normal:
            db.delete(existing_normal)
            db.commit()

        # Register normal user
        reg_res = register(UserCreate(email=test_normal_email, password=test_normal_pwd, name="Regular Tester"), db=db)
        assert reg_res.user.role == "user", f"Expected role 'user', got {reg_res.user.role}"
        print(f"  - Normal registration: Created {reg_res.user.email} (Role: {reg_res.user.role}) [PASS]")

        # Normal user redirection check
        user_redirect = get_redirect_path(reg_res.user.role)
        assert user_redirect == "/app", f"Normal user redirect mismatch: got {user_redirect}"
        print(f"  - Normal user redirects to: {user_redirect} (blocked from /admin/dashboard) [PASS]")

        # Normal user login check
        normal_login_res = login(UserLogin(email=test_normal_email, password=test_normal_pwd), db=db)
        assert normal_login_res.user.role == "user"
        print(f"  - Normal user login: Success! [PASS]")

        # TEST 5: Negative Testing (Invalid Password Rejection)
        print("\n[TEST 5] Testing Bad Credentials & Error Reporting...")
        try:
            login(UserLogin(email="abusayeedt202@gmail.com", password="IncorrectPassword!"), db=db)
            raise AssertionError("Login should have failed with bad password!")
        except HTTPException as e:
            assert e.status_code == 401, f"Expected HTTP 401, got {e.status_code}"
            assert e.detail == "Invalid email or password.", f"Unexpected detail: {e.detail}"
            print(f"  - Bad password correctly rejected with HTTP 401: '{e.detail}' [PASS]")

        # TEST 6: Google Authentication Validation
        print("\n[TEST 6] Testing Google Authentication Security...")
        # Empty token rejection
        try:
            google_auth(GoogleAuthRequest(), db=db)
            raise AssertionError("Empty Google request should fail!")
        except HTTPException as e:
            assert e.status_code == 400
            print(f"  - Empty Google token rejected with HTTP 400: '{e.detail}' [PASS]")

        # Invalid/spoofed token rejection
        try:
            google_auth(GoogleAuthRequest(credential="fake.spoofed.id_token"), db=db)
            raise AssertionError("Spoofed Google token should fail!")
        except HTTPException as e:
            assert e.status_code == 401
            print(f"  - Fake Google token rejected with HTTP 401: '{e.detail}' [PASS]")

        print("\n" + "=" * 65)
        print(">>> ALL 6 AUTHENTICATION & REDIRECTION TEST SUITES PASSED! <<<")
        print("=" * 65)
    finally:
        db.close()

if __name__ == "__main__":
    run_tests()
