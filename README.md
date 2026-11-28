# OmniGen AI — Full-Stack AI Content Generator SaaS Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111.0-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.12%20%7C%203.13-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.3-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-1.5%20Pro-8E75C2?logo=google&logoColor=white)](https://aistudio.google.com)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

An enterprise-ready, production-grade **AI Content Generator SaaS Web Application** built with modern **Glassmorphism UI**, full-stack security, relational **MySQL database** integration, and **Google Gemini AI**. Suitable for a **Final Year Project**, high-impact **Portfolio Project**, and commercial **SaaS startup**.

---

## 🌟 Highlights & Key Features

### 🎨 Design & User Experience
- **Premium Glassmorphism Aesthetic:** Obsidian dark theme and crisp light theme with translucent frosted panels, backdrop blur (`backdrop-blur-xl`), and ambient neon gradients.
- **Fully Responsive Architecture:** Optimized across Desktop (1920p/1080p), Tablet (iPad/Surface), and Mobile (iOS/Android) with collapsible navigation and slide-out mobile drawers.
- **Real-Time Interactive Feedback:** Loading spinners, micro-animations, skeleton states, and context-sensitive toast alerts (`react-hot-toast`).

### 🤖 18 Specialized AI Content Generation Tools
Every tool supports both **English** (global standard) and **Bangla (বাংলা)** native generation:
1. **Blog Generator:** Complete long-form articles with SEO titles, hooks, H2/H3 headings, actionable takeaways, and meta keywords.
2. **Email Generator:** High-converting sales outreach, onboarding, newsletters, follow-ups, and formal business letters.
3. **Caption Generator:** Multi-variation catchy captions tailored for Instagram, LinkedIn, X (Twitter), Facebook, and TikTok.
4. **Content Rewrite:** Intelligent rewrites across styles (Executive, Persuasive, Academic, Casual, Punchy, Storyteller).
5. **AI Summarizer:** Condenses long documents, research papers, or articles into structured bullet points or executive summaries.
6. **AI Keyword Generator:** High-intent seed, long-tail, and LSI keyword extraction with search intent and difficulty insights.
7. **AI SEO Optimizer:** Analyzes keywords against content and provides actionable headings, density recommendations, and meta descriptions.
8. **Grammar & Spell Checker:** Thorough proofreading with side-by-side corrected text, explanations of errors, and stylistic improvements.
9. **AI Tone Changer:** Transforms text into Authoritative, Diplomatic, Friendly, Urgent, Humorous, or Academic tones.
10. **Title & Headline Generator:** High-CTR, viral, and curiosity-driven headline suggestions categorized by formula.
11. **Hashtag Generator:** Balanced mix of high-volume, niche, and trending hashtags for social discovery.
12. **Product Description Generator:** Benefit-driven e-commerce copy formatted for Shopify, Amazon, WooCommerce, and Etsy.
13. **YouTube & Reels Script Generator:** Timed scripts featuring hook openings, scene directions, audio cues, and closing CTAs.
14. **Bangla ↔ English Translate & Improve:** Contextual, culturally-fluent bilingual translation with grammatical enhancement.
15. **AI Content Ideas Generator:** 360-degree editorial topic angles, viral hooks, and series ideas for marketing teams.
16. **AI FAQ Generator:** Frequently Asked Questions paired with clear, authoritative answers for products and services.
17. **Call-to-Action (CTA) Generator:** High-converting button text, banner copy, and closing paragraphs.
18. **Content Similarity Checker:** Semantic similarity comparison between two texts with overlap percentage and plagiarism risk rating.

### 🛡️ Enterprise Security & Architecture
- **Strict Server-Side Isolation:** Google Gemini API keys are never bundled into client-side JavaScript. All AI calls flow through protected FastAPI endpoints.
- **Role-Based Access Control (RBAC):** Distinct `user` and `admin` permissions with secure token-level claims and database-backed authorization.
- **JWT Authentication & Bcrypt Hashing:** Multi-session token validation with `token_version` tracking for instant revocation upon password change or global logout.
- **Owner Data Isolation:** Relational SQL queries are strictly filtered by authenticated user ID (`user_id == current_user.id`).
- **Resilient AI Pipeline:** Automatic exponential backoff with random jitter for transient network delays and rate limits (HTTP 429/503).

### 👑 Enterprise Admin Control Center
- **Dedicated Admin Portal (`/admin/dashboard`):** Real-time analytics, user registration graphs, and 6 central KPI metrics.
- **User Management (`/admin/users`):** Full searchable table with user details modal, role indicators, block/unblock toggles, and cascade deletion.
- **Content Moderation (`/admin/content`):** View all generated content across the platform with markdown preview, author filters, and deletion tools.
- **AI Tool Management (`/admin/tools`):** Real-time dynamic enable/disable toggle switches for every individual AI tool.
- **Deep Analytics (`/admin/analytics`):** 14-day production volume curves, language distribution (EN vs BN), and top active users leaderboard.
- **Security Audit Logs (`/admin/logs`):** Full chronological audit trail tracking sign-ins, content generations, and administrative actions.
- **System Settings (`/admin/settings`):** Dynamic Gemini model selector, fallback model settings, starter credit quotas, and maintenance mode toggle.

### 🛠️ Advanced Utility & Content Operations
- **Interactive Content Editor:** Live inline editing with real-time word counting and direct synchronization to MySQL.
- **Multi-Format Export Engine:** Download generated copy instantly as **TXT**, **Markdown (.md)**, or **Branded A4 PDF**.
- **Real-Time SEO Analyzer Modal:** Analyzes keyword frequency, content readability, title strength, and meta tag structure with a 0-100 score.
- **Content Diff Comparison:** Side-by-side original prompt vs. generated output comparator.
- **Searchable Content History & Favorites:** Fast client-side and server-side filtering by AI tool, date range, and bookmark status.

---

## 📁 Final Folder Structure

```
ContentGenerator/
├── backend/                             # FastAPI Python Backend
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py                  # JWT Auth & User session dependency
│   │   │   └── v1/
│   │   │       ├── endpoints/
│   │   │       │   ├── auth.py          # /register, /login, /google, /profile, /change-password, /logout-all, /account
│   │   │       │   ├── content.py       # /generate, /history, /stats, /:id, /favorite, /download
│   │   │       │   ├── health.py        # /health (Database & Gemini health check)
│   │   │       │   ├── templates.py     # /templates (preset tool metadata)
│   │   │       │   └── users.py         # /users/me (profile & credit balance)
│   │   │       └── router.py            # Aggregated V1 API Router
│   │   ├── core/
│   │   │   ├── config.py                # Pydantic Settings & environment loader
│   │   │   ├── database.py              # SQLAlchemy engine, session maker, and Base
│   │   │   ├── exceptions.py            # Typed Gemini AI and system exception handlers
│   │   │   └── security.py              # Bcrypt hashing, token encoding & decoding
│   │   ├── models/                      # SQLAlchemy Relational Models
│   │   │   ├── content.py               # GeneratedContent & FavoriteContent models
│   │   │   ├── template.py              # ContentTemplate model
│   │   │   └── user.py                  # User model (auth, credits, preferences, token_version)
│   │   ├── schemas/                     # Pydantic DTOs & Validation Models
│   │   │   ├── common.py                # PaginatedResponse & ApiResponse
│   │   │   ├── content.py               # Generation requests, updates, stats & SEO audits
│   │   │   ├── template.py              # Template metadata schemas
│   │   │   └── user.py                  # User create, login, profile & password schemas
│   │   ├── services/
│   │   │   ├── ai_service.py            # Official Google GenAI SDK client, retries & failover
│   │   │   └── prompt_templates.py      # Prompt templates for all 18 tools (EN/BN)
│   │   └── main.py                      # FastAPI application, CORS, and auto-migration
│   ├── .env.example                     # Backend environment configuration template
│   ├── requirements.txt                 # Backend Python package dependencies
│   ├── test_all_features.py             # Automated end-to-end integration test suite
│   └── README.md
│
├── frontend/                            # React + Vite Frontend
│   ├── public/                          # Static web assets & SVG logos
│   ├── src/
│   │   ├── api/
│   │   │   ├── auth.ts                  # Authentication & profile endpoints
│   │   │   ├── client.ts                # Axios instance with JWT interceptors
│   │   │   ├── content.ts               # Content generation, history, and stats API
│   │   │   └── templates.ts             # Templates catalog API
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Badge.tsx            # Categorical & status pill badges
│   │   │   │   ├── Button.tsx           # Glass button with state-aware spinners
│   │   │   │   ├── Card.tsx             # Translucent frosted glass card
│   │   │   │   ├── GoogleLoginButton.tsx# Google OAuth 2.0 Sign-In button
│   │   │   │   ├── Input.tsx            # Form inputs with floating labels & errors
│   │   │   │   └── Spinner.tsx          # SVG animated loading spinner
│   │   │   ├── content/
│   │   │   │   ├── ContentDiffModal.tsx # Side-by-side original vs output diff viewer
│   │   │   │   ├── ContentEditor.tsx    # Live editable content box with word count & exports
│   │   │   │   ├── ProtectedRoute.tsx   # React Router auth-guard
│   │   │   │   ├── SEOAnalyzerModal.tsx # Keyword density & SEO audit modal
│   │   │   │   └── TemplateCard.tsx     # AI Tool selection card
│   │   │   └── layout/
│   │   │       ├── AppLayout.tsx        # Dashboard shell with Navbar & Sidebar
│   │   │       ├── Footer.tsx           # Public marketing footer
│   │   │       ├── Navbar.tsx           # Top navigation with avatar & credit badge
│   │   │       └── Sidebar.tsx          # Navigation sidebar with responsive toggle
│   │   ├── context/
│   │   │   ├── AuthContext.tsx          # Auth state, login/logout, profile sync
│   │   │   └── ThemeContext.tsx         # Dark / Light theme provider & HTML class toggle
│   │   ├── hooks/
│   │   │   ├── useAuth.ts               # Custom authentication hook
│   │   │   └── useTheme.ts              # Theme selector hook
│   │   ├── pages/
│   │   │   ├── DashboardPage.tsx        # Analytics metrics, quick actions & recent history
│   │   │   ├── GeneratorPage.tsx        # Studio workspace hosting all 18 AI tools
│   │   │   ├── HistoryPage.tsx          # History catalog with search, filter, edit & export
│   │   │   ├── LandingPage.tsx          # Public SaaS showcase & feature walkthrough
│   │   │   ├── LoginPage.tsx            # Glassmorphism login & Google Sign-In
│   │   │   ├── NotFoundPage.tsx         # 404 error handler
│   │   │   ├── RegisterPage.tsx         # Account registration with starter credits
│   │   │   └── SettingsPage.tsx         # User profile, avatars, tone defaults & danger zone
│   │   ├── types/
│   │   │   └── index.ts                 # Central TypeScript interfaces & types
│   │   ├── utils/
│   │   │   ├── exportUtils.ts           # Client-side TXT, Markdown, and PDF generation
│   │   │   └── seoAnalyzer.ts           # Keyword density, readability & title scorer
│   │   ├── App.tsx                      # Application router definition
│   │   ├── index.css                    # Tailwind CSS v4 styling & glass effects
│   │   └── main.tsx                     # React 19 application mounting point
│   ├── .env.example                     # Frontend environment configuration template
│   ├── package.json                     # Node.js dependencies and scripts
│   ├── tsconfig.json                    # TypeScript compiler options
│   └── vite.config.ts                   # Vite build & bundler configuration
│
└── README.md                            # Comprehensive project manual
```

---

## ⚙️ Installation & Setup Guide

### Prerequisites
- **Python**: Version 3.11, 3.12, or 3.13
- **Node.js**: Version 18.x or 20.x+ with `npm`
- **MySQL Server**: Version 8.0+ (or XAMPP / MariaDB)
- **Google Gemini API Key**: Free key from [Google AI Studio](https://aistudio.google.com/app/apikey)

---

### Step 1: Database Setup (MySQL)

1. Open your MySQL client (MySQL Workbench, phpMyAdmin, or CLI) and create the database:
   ```sql
   CREATE DATABASE IF NOT EXISTS ai_content_generator 
   CHARACTER SET utf8mb4 
   COLLATE utf8mb4_unicode_ci;
   ```

2. Note down your MySQL username (usually `root`), password, host (`localhost`), and port (`3306`).

---

### Step 2: Backend Setup (FastAPI + Python)

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   - **Windows (PowerShell):**
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   - **Linux / macOS:**
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. Install required Python packages:
   ```bash
   pip install --upgrade pip
   pip install -r requirements.txt
   ```

4. Configure environment variables:
   Copy `.env.example` to `.env`:
   - **Windows:** `copy .env.example .env`
   - **Linux/macOS:** `cp .env.example .env`

   Open `.env` and set your credentials:
   ```env
   # MySQL Connection
   DB_USER=root
   DB_PASSWORD=your_actual_password
   DB_NAME=ai_content_generator
   DATABASE_URL=mysql+pymysql://root:your_actual_password@localhost:3306/ai_content_generator

   # Google Gemini API Key
   GEMINI_API_KEY=AIzaSy...your_actual_gemini_api_key_here
   GEMINI_MODEL=gemini-1.5-pro

   # JWT Secret Key (Minimum 32 characters)
   SECRET_KEY=9a3f2b1c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1
   ```

5. Run the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
   - **Interactive API Documentation (Swagger):** `http://127.0.0.1:8000/docs`
   - **Alternative ReDoc:** `http://127.0.0.1:8000/redoc`

---

### Step 3: Frontend Setup (React + Vite)

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install Node dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Copy `.env.example` to `.env`:
   - **Windows:** `copy .env.example .env`
   - **Linux/macOS:** `cp .env.example .env`

   Ensure `VITE_API_BASE_URL` points to your running backend:
   ```env
   VITE_API_BASE_URL=http://localhost:8000/api/v1
   VITE_APP_NAME="OmniGen AI"
   ```

4. Start the Vite development server:
   ```bash
   npm run dev
   ```

5. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```

---

## 🔑 Default Accounts & Admin Credentials

On first startup, the database automatically seeds two default accounts for immediate testing:

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Administrator** | `abusayeedt202@gmail.com` | `sayeed210088` | Full Admin Panel access (`/admin/*`) & standard generator tools |
| **Standard User** | `demo@example.com` | `password123` | User Dashboard (`/app/*`) & all 18 AI tools |

> **Note:** Only users with `role: "admin"` can access `/admin/*` routes and `/api/admin/*` backend endpoints. Unauthorized users are immediately redirected back to the user application with an error notification.

---

## 🧪 Running Automated Tests

A complete automated end-to-end test suite is included in `backend/test_all_features.py` that verifies user registration, session tokens, generation across all 18 AI tools, dashboard statistics, history pagination, favoriting, editing, and account deletion.

To run the verification test:
```bash
cd backend
python test_all_features.py
```

To run the frontend production build verification:
```bash
cd frontend
npm run build
```

---

## 🔒 Security Best Practices Implemented

1. **Zero Secret Leaks:** `GEMINI_API_KEY` is referenced solely within `backend/app/core/config.py` and `ai_service.py`. The Vite frontend bundle contains no AI keys.
2. **Password Cryptography:** Passwords hashed with salted Bcrypt (`passlib[bcrypt]`).
3. **Session Revocation:** JWT tokens carry a `ver` (token version) claim checked against the database on every authenticated request. Users can revoke all other active sessions with a single click.
4. **Ownership Verification:** All CRUD operations enforce user ownership (`GeneratedContent.user_id == current_user.id`), preventing unauthorized data leakage.
5. **CORS Whitelist:** Configurable allowed origins prevent unauthorized cross-origin requests.

---

## 📄 License & Attribution

This project is open-source and released under the **MIT License**. Suitable for academic project evaluation, portfolio demonstration, and commercial extension.
