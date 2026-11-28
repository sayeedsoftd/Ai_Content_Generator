import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.exceptions import GeminiAIException
from app.api.v1.router import api_router
from app.api.v1.endpoints import admin, admin_billing
from app.api.v1.endpoints.templates import PRESET_TEMPLATES
from app.core.security import get_password_hash, verify_password
from app.models.user import User
from app.models.template import ContentTemplate
from app.models.system_setting import SystemSetting
from app.models.payment import PaymentMethod, PaymentRequest
from app.models.subscription import SubscriptionPlan, UserSubscription
from app.models.credit_transaction import CreditTransaction
# Import models to ensure they are registered with Base metadata
import app.models

# Configure logging
logging.basicConfig(
    level=logging.INFO if not settings.APP_DEBUG else logging.DEBUG,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger("omnigen_api")

def ensure_database_schema(db_engine):
    """Ensure newly added model columns and seeds exist in the database."""
    from sqlalchemy import inspect, text
    try:
        inspector = inspect(db_engine)
        if "users" in inspector.get_table_names():
            columns = [c["name"] for c in inspector.get_columns("users")]
            new_cols = [
                ("default_language", "VARCHAR(50) DEFAULT 'English'"),
                ("default_tone", "VARCHAR(50) DEFAULT 'Professional'"),
                ("theme_preference", "VARCHAR(50) DEFAULT 'dark'"),
                ("token_version", "INTEGER DEFAULT 1"),
                ("status", "VARCHAR(20) DEFAULT 'active'"),
            ]
            with db_engine.connect() as conn:
                for col_name, col_type in new_cols:
                    if col_name not in columns:
                        try:
                            conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_type}"))
                            conn.commit()
                            logger.info(f"Migrated column {col_name} onto users table.")
                        except Exception as col_err:
                            logger.warning(f"Column migration notice for {col_name}: {col_err}")

        # Check content_templates table for credit_cost column
        if "content_templates" in inspector.get_table_names():
            tmpl_cols = [c["name"] for c in inspector.get_columns("content_templates")]
            if "credit_cost" not in tmpl_cols:
                with db_engine.connect() as conn:
                    try:
                        conn.execute(text("ALTER TABLE content_templates ADD COLUMN credit_cost INTEGER DEFAULT 1"))
                        conn.commit()
                        logger.info("Migrated credit_cost column onto content_templates table.")
                    except Exception as col_err:
                        logger.warning(f"Column migration notice for credit_cost: {col_err}")

        # Check activity_logs table for admin_id column
        if "activity_logs" in inspector.get_table_names():
            act_cols = [c["name"] for c in inspector.get_columns("activity_logs")]
            if "admin_id" not in act_cols:
                with db_engine.connect() as conn:
                    try:
                        conn.execute(text("ALTER TABLE activity_logs ADD COLUMN admin_id INTEGER DEFAULT NULL"))
                        conn.commit()
                        logger.info("Migrated admin_id column onto activity_logs table.")
                    except Exception as col_err:
                        logger.warning(f"Column migration notice for admin_id: {col_err}")

        # Seed initial admin and templates using a Session
        db = SessionLocal()
        try:
            # 1. Seed or synchronize configured default admin user
            admin_email = settings.DEFAULT_ADMIN_EMAIL.strip().lower()
            admin_user = db.query(User).filter(User.email == admin_email).first()
            if not admin_user:
                admin_account = User(
                    name=settings.DEFAULT_ADMIN_NAME,
                    email=admin_email,
                    password_hash=get_password_hash(settings.DEFAULT_ADMIN_PASSWORD),
                    role="admin",
                    status="active",
                    tier="enterprise",
                    credits=9999,
                    is_active=True,
                    default_language="English",
                    default_tone="Professional",
                    theme_preference="dark"
                )
                db.add(admin_account)
                db.commit()
                logger.info(f"Default Admin account seeded: {admin_email} (Role: admin, Status: active)")
            else:
                updated = False
                if admin_user.role != "admin":
                    admin_user.role = "admin"
                    updated = True
                if admin_user.status != "active":
                    admin_user.status = "active"
                    updated = True
                if not admin_user.is_active:
                    admin_user.is_active = True
                    updated = True
                if not verify_password(settings.DEFAULT_ADMIN_PASSWORD, admin_user.password_hash):
                    admin_user.password_hash = get_password_hash(settings.DEFAULT_ADMIN_PASSWORD)
                    updated = True
                else:
                    try:
                        import bcrypt
                        bcrypt.checkpw(settings.DEFAULT_ADMIN_PASSWORD.encode("utf-8"), admin_user.password_hash.encode("utf-8"))
                    except Exception:
                        admin_user.password_hash = get_password_hash(settings.DEFAULT_ADMIN_PASSWORD)
                        updated = True
                if updated:
                    db.commit()
                    logger.info(f"Default Admin account verified and synchronized: {admin_email}")

            # 1b. Seed Demo Creator user (for frontend 'Fill Demo Credentials' button)
            demo_email = "creator@omnigen.ai"
            demo_user = db.query(User).filter(User.email == demo_email).first()
            if not demo_user:
                demo_account = User(
                    name="Demo Creator",
                    email=demo_email,
                    password_hash=get_password_hash("DemoPass123!"),
                    role="user",
                    status="active",
                    tier="pro",
                    credits=150,
                    is_active=True,
                    default_language="English",
                    default_tone="Professional",
                    theme_preference="dark"
                )
                db.add(demo_account)
                db.commit()
                logger.info(f"Demo account seeded: {demo_email}")

            # 2. Seed content_templates if empty or incomplete
            existing_count = db.query(ContentTemplate).count()
            if existing_count < len(PRESET_TEMPLATES):
                for t in PRESET_TEMPLATES:
                    existing_t = db.query(ContentTemplate).filter(ContentTemplate.slug == t["slug"]).first()
                    if not existing_t:
                        new_tmpl = ContentTemplate(
                            slug=t["slug"],
                            name=t["name"],
                            description=t["description"],
                            category=t["category"],
                            icon=t["icon"],
                            prompt_template="",
                            default_tone=t["default_tone"],
                            is_premium=t["is_premium"],
                            is_active=t["is_active"]
                        )
                        db.add(new_tmpl)
                db.commit()
                logger.info("Content templates seeded into database.")

            # 3. Seed default system settings if empty
            if db.query(SystemSetting).count() == 0:
                default_settings = [
                    ("gemini_model", settings.GEMINI_MODEL, "Active Google Gemini primary model"),
                    ("gemini_fallback_model", settings.GEMINI_FALLBACK_MODEL, "Fallback model on rate limits"),
                    ("maintenance_mode", "false", "Block regular generation when true"),
                    ("starter_credits", "50", "Initial credits given to newly registered users"),
                    ("max_daily_requests", "100", "Maximum requests per user per 24 hours"),
                ]
                for k, v, d in default_settings:
                    db.add(SystemSetting(key=k, value=v, description=d))
                db.commit()
                logger.info("System settings seeded into database.")

            # 4. Seed default Payment Methods if empty
            if db.query(PaymentMethod).count() == 0:
                default_methods = [
                    PaymentMethod(
                        name="bKash Personal",
                        type="bkash",
                        account_number="01712345678",
                        instructions="Go to your bKash App or dial *247#. Select 'Send Money' to Personal number 01712345678. Enter exact plan amount. Keep the TrxID and screenshot.",
                        is_active=True
                    ),
                    PaymentMethod(
                        name="Nagad Personal",
                        type="nagad",
                        account_number="01812345678",
                        instructions="Go to your Nagad App or dial *167#. Select 'Send Money' to Personal number 01812345678. Enter exact plan amount. Keep the TrxID and screenshot.",
                        is_active=True
                    ),
                    PaymentMethod(
                        name="Rocket Personal",
                        type="rocket",
                        account_number="01912345678",
                        instructions="Go to your Rocket App or dial *322#. Select 'Send Money' to Personal number 01912345678. Enter exact plan amount. Save the TrxID.",
                        is_active=True
                    ),
                    PaymentMethod(
                        name="Dutch-Bangla Bank (DBBL)",
                        type="bank",
                        account_number="115.120.0098765",
                        account_name="OmniGen AI Technologies Ltd.",
                        bank_name="Dutch-Bangla Bank PLC",
                        branch_name="Gulshan Branch, Dhaka",
                        routing_number="090271638",
                        instructions="Transfer via BEFTN, NPSB, or direct branch deposit. Include your email as deposit reference.",
                        is_active=True
                    )
                ]
                db.add_all(default_methods)
                db.commit()
                logger.info("Default payment methods (bKash, Nagad, Rocket, Bank) seeded.")

            # 5. Seed default Subscription Plans if empty
            if db.query(SubscriptionPlan).count() == 0:
                default_plans = [
                    SubscriptionPlan(
                        name="Starter Plan",
                        description="Essential tools for freelance creators, bloggers, and solo copywriters.",
                        price=499.0,
                        currency="BDT",
                        original_price=555.0,
                        discount_percentage=10.0,
                        final_price=499.0,
                        credit_amount=200,
                        duration_value=30,
                        duration_unit="days",
                        features="blog-generator,email-generator,caption-generator,content-rewrite,summarizer",
                        is_active=True,
                        is_promotional=False
                    ),
                    SubscriptionPlan(
                        name="Pro Creator Plan",
                        description="Complete access to all 18 AI tools with high credit limits and priority speed.",
                        price=1499.0,
                        currency="BDT",
                        original_price=1875.0,
                        discount_percentage=20.0,
                        final_price=1499.0,
                        credit_amount=1000,
                        duration_value=30,
                        duration_unit="days",
                        features="all",
                        is_active=True,
                        is_promotional=True
                    ),
                    SubscriptionPlan(
                        name="Enterprise Agency Plan",
                        description="Maximum generation bandwidth, bulk credits, and 90-day extended duration.",
                        price=3999.0,
                        currency="BDT",
                        original_price=5333.0,
                        discount_percentage=25.0,
                        final_price=3999.0,
                        credit_amount=3500,
                        duration_value=90,
                        duration_unit="days",
                        features="all",
                        is_active=True,
                        is_promotional=False
                    )
                ]
                db.add_all(default_plans)
                db.commit()
                logger.info("Default subscription plans seeded.")

            # 6. Seed differentiated AI tool credit costs (Option B)
            tool_cost_mapping = {
                "blog-generator": 2,
                "video-script": 2,
                "seo-optimizer": 2,
                "similarity-checker": 2,
            }
            for slug, cost in tool_cost_mapping.items():
                t = db.query(ContentTemplate).filter(ContentTemplate.slug == slug).first()
                if t and t.credit_cost != cost:
                    t.credit_cost = cost
            db.commit()
        except Exception as seed_err:
            logger.warning(f"Seed initialization notice: {seed_err}")
            db.rollback()
        finally:
            db.close()

    except Exception as e:
        logger.warning(f"Schema inspection warning: {e}")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables if they do not exist
    logger.info("Initializing database tables...")
    try:
        Base.metadata.create_all(bind=engine)
        ensure_database_schema(engine)
        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.warning(f"Could not initialize database on startup (Check MySQL status): {e}")
    yield
    # Shutdown
    logger.info("Shutting down application...")

app = FastAPI(
    title=f"{settings.APP_NAME} Backend API",
    description="Full-stack AI Content Generator SaaS platform powered by Google Gemini API & FastAPI.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan
)

# CORS Middleware setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS if isinstance(settings.ALLOWED_ORIGINS, list) else ["*"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Gemini AI Exception Handler
@app.exception_handler(GeminiAIException)
async def gemini_exception_handler(request: Request, exc: GeminiAIException):
    logger.error(f"Gemini AI Exception [{exc.error_code}] on {request.url}: {exc.message}")
    headers = {}
    if exc.retry_after is not None:
        headers["Retry-After"] = str(int(exc.retry_after))
    return JSONResponse(
        status_code=exc.status_code,
        content=exc.to_dict(),
        headers=headers
    )

# Global Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global error on {request.url}: {exc}", exc_info=True)
    err_msg = str(exc) if settings.APP_DEBUG else "An internal server error occurred"
    return JSONResponse(
        status_code=500,
        content={"success": False, "detail": err_msg, "message": err_msg, "error": str(exc)}
    )

# Register API Router
app.include_router(api_router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix="/api/admin", tags=["Admin (Direct)"])
app.include_router(admin_billing.router, prefix="/api/admin", tags=["Admin Billing (Direct)"])

@app.get("/", tags=["Root"])
def root():
    return {
        "app": settings.APP_NAME,
        "status": "online",
        "docs": "/docs",
        "version": "1.0.0",
        "api_v1": settings.API_V1_STR
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
