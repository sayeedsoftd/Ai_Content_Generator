"""
Automated Comprehensive Test Suite for Manual Payment, Subscription & Credit Management.
"""
import sys
import os
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from unittest.mock import patch
from app.main import app, ensure_database_schema
from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.models.user import User
from app.models.subscription import SubscriptionPlan, UserSubscription
from app.models.payment import PaymentMethod, PaymentRequest
from app.models.credit_transaction import CreditTransaction
from app.models.template import ContentTemplate
from app.services.ai_service import AIServiceResponse

def run_billing_test_suite():
    print("[1] Initializing schema and seed data...")
    Base.metadata.create_all(bind=engine)
    ensure_database_schema(engine)
    client = TestClient(app)
    db = SessionLocal()

    # 1. Login as Admin
    admin_res = client.post("/api/v1/auth/login", json={
        "email": "abusayeedt202@gmail.com",
        "password": "sayeed210088"
    })
    assert admin_res.status_code == 200, f"Admin login failed: {admin_res.text}"
    admin_token = admin_res.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    print("  -> Admin authenticated successfully.")

    # 2. Setup standard test customer
    customer = db.query(User).filter(User.email == "billing_customer@omnigen.ai").first()
    if not customer:
        customer = User(
            name="SaaS Customer",
            email="billing_customer@omnigen.ai",
            password_hash=get_password_hash("Customer123!"),
            role="user",
            status="active",
            tier="free",
            credits=10,
            is_active=True
        )
        db.add(customer)
        db.commit()
        db.refresh(customer)
    else:
        customer.credits = 10
        db.commit()

    cust_res = client.post("/api/v1/auth/login", json={
        "email": "billing_customer@omnigen.ai",
        "password": "Customer123!"
    })
    assert cust_res.status_code == 200, f"Customer login failed: {cust_res.text}"
    cust_token = cust_res.json()["access_token"]
    cust_headers = {"Authorization": f"Bearer {cust_token}"}
    print("  -> Customer authenticated successfully.")

    # 3. Test Public / User Billing Endpoints
    plans_res = client.get("/api/v1/billing/plans")
    assert plans_res.status_code == 200
    plans = plans_res.json()
    assert len(plans) >= 3, f"Expected at least 3 seeded plans, got {len(plans)}"
    target_plan = plans[0]
    print(f"  -> Plans endpoint OK ({len(plans)} plans available). Selected: '{target_plan['name']}' ({target_plan['final_price']} {target_plan['currency']})")

    methods_res = client.get("/api/v1/billing/payment-methods")
    assert methods_res.status_code == 200
    methods = methods_res.json()
    assert len(methods) >= 4, f"Expected at least 4 payment methods, got {len(methods)}"
    bkash_method = next((m for m in methods if m['type'] == 'bkash'), methods[0])
    print(f"  -> Payment methods OK ({len(methods)} methods). Selected: {bkash_method['name']} ({bkash_method['account_number']})")

    # 4. Customer submits payment verification request
    trx_id = f"TRX_{int(datetime.now().timestamp())}"
    submit_res = client.post("/api/v1/billing/submit-payment", json={
        "plan_id": target_plan["id"],
        "payment_method_id": bkash_method["id"],
        "full_name": "SaaS Customer",
        "email": "billing_customer@omnigen.ai",
        "sender_account": "01799998888",
        "transaction_id": trx_id,
        "amount_paid": target_plan["final_price"],
        "currency": "BDT",
        "payment_date": "2026-11-10 16:30",
        "additional_note": "Sent from bKash personal app. Please approve quickly."
    }, headers=cust_headers)
    assert submit_res.status_code == 201, f"Submit payment failed: {submit_res.text}"
    payment_req = submit_res.json()
    assert payment_req["status"] == "pending"
    payment_req_id = payment_req["id"]
    print(f"  -> Payment verification submitted OK (ID: #{payment_req_id}, TrxID: {trx_id}, Status: pending)")

    # 5. Customer checks payment history
    my_payments = client.get("/api/v1/billing/my-payments", headers=cust_headers)
    assert my_payments.status_code == 200
    assert any(p["id"] == payment_req_id for p in my_payments.json())
    print("  -> Customer payment history verified.")

    # 6. Admin reviews and approves payment
    admin_pending = client.get("/api/v1/admin/payments?status=pending", headers=admin_headers)
    assert admin_pending.status_code == 200
    items = admin_pending.json()["items"]
    assert any(p["id"] == payment_req_id for p in items)

    approve_res = client.put(f"/api/v1/admin/payments/{payment_req_id}/review", json={
        "action": "approve"
    }, headers=admin_headers)
    assert approve_res.status_code == 200, f"Approve failed: {approve_res.text}"
    approved_data = approve_res.json()
    assert approved_data["status"] == "approved"
    print(f"  -> Admin approved payment #{payment_req_id}. Subscription activated!")

    # Verify user received subscription and credits
    db.refresh(customer)
    expected_credits = 10 + target_plan["credit_amount"]
    assert customer.credits == expected_credits, f"Expected {expected_credits} credits, got {customer.credits}"
    print(f"  -> User credits successfully updated to {customer.credits} (+{target_plan['credit_amount']}).")

    # Verify double approval is blocked
    double_res = client.put(f"/api/v1/admin/payments/{payment_req_id}/review", json={
        "action": "approve"
    }, headers=admin_headers)
    assert double_res.status_code == 400, "Double approval was NOT prevented!"
    print("  -> Double approval protection verified (400 Bad Request).")

    # 7. Test Subscription Stacking
    active_sub = db.query(UserSubscription).filter(UserSubscription.user_id == customer.id, UserSubscription.status == "active").first()
    assert active_sub is not None
    original_expiry = active_sub.expiry_date

    # Stack another 30-day subscription manually via Admin
    stack_res = client.post(f"/api/v1/admin/users/{customer.id}/adjust-subscription", json={
        "extend_days": 30,
        "reason": "Promotional bonus 30 days extension"
    }, headers=admin_headers)
    assert stack_res.status_code == 200
    db.refresh(active_sub)
    stacked_expiry = active_sub.expiry_date
    diff = stacked_expiry - original_expiry
    assert diff.days == 30, f"Expected 30 days stack difference, got {diff.days}"
    print(f"  -> Subscription duration stacking verified (+30 days: {stacked_expiry.strftime('%Y-%m-%d')}).")

    # 8. Test Credit Cost & Generation Deduction (Option B)
    fake_ai_result = AIServiceResponse(
        content="## SEO Optimized Blog Post\nHigh-value content generated via AI.",
        word_count=15,
        character_count=90,
        model="gemini-1.5-pro",
        language="English"
    )

    with patch("app.api.v1.endpoints.content.ai_service.generate", return_value=fake_ai_result):
        credits_before = customer.credits
        # blog-generator has credit_cost = 2
        gen_res = client.post("/api/v1/content/generate", json={
            "content_type": "blog-generator",
            "blog_topic": "SaaS Scaling Strategies",
            "language": "English"
        }, headers=cust_headers)
        assert gen_res.status_code == 201, f"Generation failed: {gen_res.text}"
        db.refresh(customer)
        assert customer.credits == credits_before - 2, f"Expected {credits_before - 2} credits, got {customer.credits}"
        print(f"  -> Generation with credit cost 2 properly deducted: {credits_before} -> {customer.credits}.")

    # 9. Verify Credit Transaction Ledger
    cust_txs = client.get("/api/v1/billing/my-credit-history", headers=cust_headers)
    assert cust_txs.status_code == 200
    tx_list = cust_txs.json()
    assert len(tx_list) >= 2
    assert any(t["transaction_type"] == "subscription" for t in tx_list)
    assert any(t["transaction_type"] == "generation" and t["amount"] == -2 for t in tx_list)
    print("  -> Credit transaction ledger verified.")

    # 10. Admin Financial Dashboard Stats
    stats_res = client.get("/api/v1/admin/billing/stats", headers=admin_headers)
    assert stats_res.status_code == 200
    fin_stats = stats_res.json()
    assert fin_stats["approved_payments_count"] >= 1
    assert fin_stats["total_revenue"] >= target_plan["final_price"]
    assert fin_stats["active_subscriptions_count"] >= 1
    print(f"  -> Admin Financial Stats OK: Revenue={fin_stats['total_revenue']} BDT, Approved={fin_stats['approved_payments_count']}")

    print("\n=======================================================")
    print(">>> ALL BILLING, SUBSCRIPTION, PAYMENT & CREDIT TESTS PASSED! <<<")
    print("=======================================================\n")
    db.close()

if __name__ == "__main__":
    run_billing_test_suite()
