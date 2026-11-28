# OmniGen AI - Backend (FastAPI + SQLAlchemy + MySQL)

## Tech Stack
- **Framework**: FastAPI
- **Language**: Python 3.10+
- **Database**: MySQL
- **ORM**: SQLAlchemy 2.0
- **AI Integration**: Google Gemini API (`google-generativeai`)
- **Authentication**: JWT (JSON Web Tokens) + Google OAuth support
- **Password Hashing**: Passlib + Bcrypt

## Directory Structure
```
backend/
├── app/
│   ├── api/
│   │   ├── deps.py                  # Auth dependencies (get_current_user)
│   │   └── v1/
│   │       ├── endpoints/
│   │       │   ├── auth.py          # Login, Register, Google Auth
│   │       │   ├── content.py       # Gemini AI Generation & history
│   │       │   ├── health.py        # Health & connection checks
│   │       │   ├── templates.py     # SaaS content templates
│   │       │   └── users.py         # Profile & credit tracking
│   │       └── router.py            # API V1 Router
│   ├── core/
│   │   ├── ai.py                    # Secure Gemini AI client
│   │   ├── config.py                # Environment configuration
│   │   ├── database.py              # SQLAlchemy engine & session
│   │   └── security.py              # JWT and password encryption
│   ├── models/                      # SQLAlchemy Database models
│   │   ├── content.py
│   │   ├── template.py
│   │   └── user.py
│   ├── schemas/                     # Pydantic validation schemas
│   │   ├── common.py
│   │   ├── content.py
│   │   ├── template.py
│   │   └── user.py
│   └── main.py                      # Application entry point & CORS
├── .env.example
├── requirements.txt
└── README.md
```

## Quick Start Setup

1. **Create and Activate Virtual Environment**:
   ```bash
   python -m venv venv
   # Windows:
   .\venv\Scripts\activate
   # Linux/macOS:
   source venv/bin/activate
   ```

2. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure Environment Variables**:
   Copy `.env.example` to `.env` and fill in:
   - `DB_USER`, `DB_PASSWORD`, `DB_NAME` (Ensure MySQL server is running)
   - `GEMINI_API_KEY` (From Google AI Studio)
   - `SECRET_KEY`

4. **Run the Development Server**:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

5. **Interactive Swagger Documentation**:
   - Swagger UI: `http://localhost:8000/docs`
   - Redoc: `http://localhost:8000/redoc`
