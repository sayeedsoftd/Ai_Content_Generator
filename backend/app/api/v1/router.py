from fastapi import APIRouter
from app.api.v1.endpoints import auth, users, content, templates, health, admin, billing, admin_billing

api_router = APIRouter()

api_router.include_router(health.router, tags=["Health"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(content.router, prefix="/content", tags=["Content Generator"])
api_router.include_router(templates.router, prefix="/templates", tags=["Templates"])
api_router.include_router(billing.router, prefix="/billing", tags=["Billing & Payments"])
api_router.include_router(admin.router, prefix="/admin", tags=["Admin Panel"])
api_router.include_router(admin_billing.router, prefix="/admin", tags=["Admin Billing & Payments"])
