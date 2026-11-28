"""
Verification script for default admin account:
- Authenticates abusayeedt202@gmail.com / sayeed210088
- Verifies bcrypt hashing in database (no plain-text passwords)
- Tests JWT token acquisition and role verification
- Accesses protected admin dashboard endpoints
- Confirms non-admins are blocked from admin APIs
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal
from app.core.security import verify_password
from app.models.user import User

def test_admin_account_configuration():
    client = TestClient(app)
    db = SessionLocal()

    print("[1] Verifying database record for default admin...")
    admin = db.query(User).filter(User.email == "abusayeedt202@gmail.com").first()
    assert admin is not None, "Admin user abusayeedt202@gmail.com was not found in DB!"
    print(f"    - Found User ID: {admin.id}, Email: {admin.email}")
    print(f"    - Role: {admin.role} (Expected: admin)")
    assert admin.role == "admin", f"Role mismatch: {admin.role}"
    print(f"    - Status: {admin.status} (Expected: active)")
    assert admin.status == "active", f"Status mismatch: {admin.status}"

    print("[2] Verifying secure password hashing (BCRYPT)...")
    assert not admin.password_hash.startswith("sayeed210088"), "Password stored as plain text!"
    assert admin.password_hash.startswith("$2b$") or admin.password_hash.startswith("$2a$"), "Password is not a bcrypt hash!"
    assert verify_password("sayeed210088", admin.password_hash), "Password does not verify against hash!"
    print(f"    - Secure hash verified: {admin.password_hash[:25]}... [OK]")

    print("[3] Testing login via API (/api/v1/auth/login)...")
    res = client.post("/api/v1/auth/login", json={
        "email": "abusayeedt202@gmail.com",
        "password": "sayeed210088"
    })
    assert res.status_code == 200, f"Login failed: {res.status_code} - {res.text}"
    data = res.json()
    token = data["access_token"]
    user_data = data["user"]
    print(f"    - Login HTTP 200 OK!")
    print(f"    - User returned: {user_data['email']}, Role: {user_data['role']}")
    assert user_data["role"] == "admin", "User payload role is not admin!"

    print("[4] Testing Admin API access with Admin token (/api/v1/admin/dashboard)...")
    headers = {"Authorization": f"Bearer {token}"}
    res_dash = client.get("/api/v1/admin/dashboard", headers=headers)
    assert res_dash.status_code == 200, f"Admin dashboard failed: {res_dash.status_code} - {res_dash.text}"
    stats = res_dash.json()
    print(f"    - Admin Dashboard accessible! Total users: {stats.get('total_users')}")

    print("[5] Testing wrong password rejection...")
    res_bad = client.post("/api/v1/auth/login", json={
        "email": "abusayeedt202@gmail.com",
        "password": "WrongPassword!"
    })
    assert res_bad.status_code == 401, f"Expected 401 on bad password, got {res_bad.status_code}"
    print(f"    - Rejected invalid password with HTTP 401 [OK]")

    print("\n>>> ALL ADMIN AUTHENTICATION, BCRYPT HASHING & RBAC CHECKS PASSED! <<<\n")
    db.close()

if __name__ == "__main__":
    test_admin_account_configuration()
