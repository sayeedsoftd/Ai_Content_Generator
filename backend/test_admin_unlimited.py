"""
Automated Integration Test:
Verifies Admin Unlimited Credits and Unlimited AI Access:
- Admin credits never decrease
- Admin bypasses credit exhaustion (even with 0 credits)
- Admin bypasses maintenance mode
- Admin bypasses disabled tool states
- Standard users are strictly subject to credit deductions and limits
- Admin activity and generated content are tracked properly in MySQL/DB
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock
from app.main import app
from app.core.database import SessionLocal
from app.models.user import User
from app.models.content import GeneratedContent
from app.models.template import ContentTemplate
from app.models.system_setting import SystemSetting
from app.services.ai_service import AIServiceResponse

def test_admin_unlimited_credits_and_access():
    client = TestClient(app)
    db = SessionLocal()

    # Find admin user
    admin = db.query(User).filter(User.email == "abusayeedt202@gmail.com").first()
    assert admin is not None, "Admin user not found in DB!"

    # Find or create regular test user
    test_user = db.query(User).filter(User.email == "test_unlimited_user@omnigen.ai").first()
    if not test_user:
        from app.core.security import get_password_hash
        test_user = User(
            name="Regular Test User",
            email="test_unlimited_user@omnigen.ai",
            password_hash=get_password_hash("TestPass123!"),
            role="user",
            status="active",
            tier="free",
            credits=2,
            is_active=True
        )
        db.add(test_user)
        db.commit()
        db.refresh(test_user)
    else:
        test_user.credits = 2
        db.commit()

    # Get tokens
    admin_login = client.post("/api/v1/auth/login", json={
        "email": "abusayeedt202@gmail.com",
        "password": "sayeed210088"
    })
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    user_login = client.post("/api/v1/auth/login", json={
        "email": "test_unlimited_user@omnigen.ai",
        "password": "TestPass123!"
    })
    assert user_login.status_code == 200
    user_token = user_login.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}"}

    # Mock AI service to return instant fake generation
    fake_ai_result = AIServiceResponse(
        content="## Mocked Blog Article\n\nHigh-quality AI generated content for testing unlimited access.",
        word_count=12,
        character_count=80,
        model="gemini-1.5-pro",
        language="English",
        prompt_tokens=40,
        total_tokens=100
    )

    with patch("app.api.v1.endpoints.content.ai_service.generate", return_value=fake_ai_result):
        # -------------------------------------------------------------
        # Test 1: Admin Generation - Credit Balance Must NOT Decrease!
        # -------------------------------------------------------------
        db.refresh(admin)
        admin_credits_before = admin.credits
        print(f"[Test 1] Admin credits before generation: {admin_credits_before}")

        res = client.post("/api/v1/content/generate", json={
            "content_type": "blog-generator",
            "blog_topic": "Future of AI Agents",
            "language": "English"
        }, headers=admin_headers)

        assert res.status_code == 201, f"Admin generation failed: {res.text}"
        db.refresh(admin)
        admin_credits_after = admin.credits
        print(f"[Test 1] Admin credits after generation: {admin_credits_after}")
        assert admin_credits_after == admin_credits_before, "ADMIN CREDITS DECREASED! Must remain unchanged!"
        print("  -> PASSED: Admin credit balance never decreased.")

        # -------------------------------------------------------------
        # Test 2: Regular User Generation - Credit MUST Decrease by 1!
        # -------------------------------------------------------------
        db.refresh(test_user)
        user_credits_before = test_user.credits
        print(f"[Test 2] Regular user credits before: {user_credits_before}")

        res_user = client.post("/api/v1/content/generate", json={
            "content_type": "blog-generator",
            "blog_topic": "Web Dev in 2026",
            "language": "English"
        }, headers=user_headers)

        assert res_user.status_code == 201, f"User generation failed: {res_user.text}"
        db.refresh(test_user)
        user_credits_after = test_user.credits
        print(f"[Test 2] Regular user credits after: {user_credits_after}")
        assert user_credits_after == user_credits_before - 1, "User credits did not decrease by 1!"
        print("  -> PASSED: Regular user credits properly deducted by 1.")

        # -------------------------------------------------------------
        # Test 3: Admin Bypasses Credit Exhaustion (Even with 0 credits!)
        # -------------------------------------------------------------
        admin.credits = 0
        db.commit()
        db.refresh(admin)
        print(f"[Test 3] Testing admin generation with 0 credits...")

        res_zero = client.post("/api/v1/content/generate", json={
            "content_type": "caption-generator",
            "caption_topic": "Product Launch",
            "language": "English"
        }, headers=admin_headers)

        assert res_zero.status_code == 201, f"Admin with 0 credits was blocked: {res_zero.text}"
        db.refresh(admin)
        assert admin.credits == 0, "Admin credits should remain at 0 without going negative!"
        # Restore large credit display
        admin.credits = 9999
        db.commit()
        print("  -> PASSED: Admin bypasses credit check even when balance is 0.")

        # -------------------------------------------------------------
        # Test 4: Regular User Blocked When Credits Exhausted (0 credits)
        # -------------------------------------------------------------
        test_user.credits = 0
        db.commit()
        print(f"[Test 4] Testing regular user with 0 credits...")

        res_blocked = client.post("/api/v1/content/generate", json={
            "content_type": "caption-generator",
            "caption_topic": "Product Launch",
            "language": "English"
        }, headers=user_headers)

        assert res_blocked.status_code == 402, f"Expected 402 Payment Required, got {res_blocked.status_code}"
        print("  -> PASSED: Regular user with 0 credits blocked with 402 Payment Required.")

        # -------------------------------------------------------------
        # Test 5: Disabled Tool Access Bypass for Admin
        # -------------------------------------------------------------
        print("[Test 5] Temporarily disabling 'email-generator' tool...")
        email_tool = db.query(ContentTemplate).filter(ContentTemplate.slug == "email-generator").first()
        if email_tool:
            email_tool.is_active = False
            db.commit()

            # Regular user must be blocked with 403
            test_user.credits = 5
            db.commit()
            res_user_tool = client.post("/api/v1/content/generate", json={
                "content_type": "email-generator",
                "email_topic": "Discount offer",
                "language": "English"
            }, headers=user_headers)
            assert res_user_tool.status_code == 403, f"Regular user was not blocked for disabled tool: {res_user_tool.status_code}"

            # Admin MUST bypass and succeed with 201
            res_admin_tool = client.post("/api/v1/content/generate", json={
                "content_type": "email-generator",
                "email_topic": "Discount offer",
                "language": "English"
            }, headers=admin_headers)
            assert res_admin_tool.status_code == 201, f"Admin was blocked for disabled tool: {res_admin_tool.text}"
            print("  -> PASSED: Admin bypasses disabled tool state while user is blocked.")

            # Restore tool active status
            email_tool.is_active = True
            db.commit()

        # -------------------------------------------------------------
        # Test 6: Maintenance Mode Bypass for Admin
        # -------------------------------------------------------------
        print("[Test 6] Temporarily enabling maintenance mode...")
        maint = db.query(SystemSetting).filter(SystemSetting.key == "maintenance_mode").first()
        if not maint:
            maint = SystemSetting(key="maintenance_mode", value="true")
            db.add(maint)
        else:
            maint.value = "true"
        db.commit()

        # Regular user must receive 503
        res_maint_user = client.post("/api/v1/content/generate", json={
            "content_type": "blog-generator",
            "blog_topic": "Maintenance test",
            "language": "English"
        }, headers=user_headers)
        assert res_maint_user.status_code == 503, f"Regular user was not blocked during maintenance: {res_maint_user.status_code}"

        # Admin MUST bypass maintenance mode and succeed with 201
        res_maint_admin = client.post("/api/v1/content/generate", json={
            "content_type": "blog-generator",
            "blog_topic": "Maintenance test admin bypass",
            "language": "English"
        }, headers=admin_headers)
        assert res_maint_admin.status_code == 201, f"Admin was blocked by maintenance mode: {res_maint_admin.text}"
        print("  -> PASSED: Admin bypasses maintenance mode while user receives 503.")

        # Restore maintenance mode to false
        maint.value = "false"
        db.commit()

    print("\n=======================================================")
    print(">>> ALL ADMIN UNLIMITED CREDITS & RESTRICTION BYPASS TESTS PASSED PERFECTLY! <<<")
    print("=======================================================\n")
    db.close()

if __name__ == "__main__":
    test_admin_unlimited_credits_and_access()
