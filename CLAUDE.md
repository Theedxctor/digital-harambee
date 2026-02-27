# Digital Harambee Project Context

## Project Goals
- Build a transparent community fundraising platform for the Kenyan context.
- Prioritize mobile-first design (PWA) using Next.js 15 (App Router).
- Strict financial logic: every contribution tracked, every expenditure verified.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), Tailwind CSS, TypeScript, Lucide React
- **Backend:** FastAPI (Python 3.12+), Pydantic v2, SQLAlchemy 2.0
- **Database:** Supabase (PostgreSQL)
- **APIs:** Safaricom Daraja Sandbox (M-Pesa STK Push + C2B)

## Project Structure
```
Harambee/
├── frontend/       # Next.js 15 app
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── app/
│       ├── models/       # SQLAlchemy ORM models
│       ├── schemas/      # Pydantic request/response schemas
│       ├── routers/      # FastAPI route modules
│       ├── utils/        # mpesa_parser.py and other helpers
│       └── database.py   # DB connection + get_db() dependency
└── .env.example
```

## Coding Standards

### Python (Backend)
- Use **Type Hints** on all function signatures.
- Follow **PEP 8**; max line length 100.
- Use `FastAPI APIRouter` for all routes — never add routes to `main.py` directly.
- Use **snake_case** for all variables, functions, and file names.
- All Pydantic models use `model_config = {"from_attributes": True}` for ORM compatibility.

### Next.js / TypeScript (Frontend)
- Use **Functional Components** only (no class components).
- Use **Tailwind CSS** for all styling — no inline styles.
- Use **`zod`** for all form validation schemas.
- Use **CamelCase** for TypeScript variables/functions and **PascalCase** for components.
- Fetch from backend using the `NEXT_PUBLIC_API_URL` environment variable.

## Common Commands
```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload        # Start dev server (http://localhost:8000)
pytest tests/ -v                 # Run all tests

# Frontend
cd frontend
npm install
npm run dev                      # Start dev server (http://localhost:3000)
```

## M-Pesa SMS Parser
TheParser (`backend/app/utils/mpesa_parser.py`) supports 3 SMS types:
- `received`  — Money sent from an individual's M-Pesa
- `buygoods`  — Payment to a Till Number
- `paybill`   — Payment to a Paybill + Account Number

Always use `POST /contributions/parse` to preview parsed data **before** saving to DB with `POST /contributions/`.

## Financial Rules
- `campaigns.current_amount` is updated atomically when a contribution is saved.
- Duplicate M-Pesa codes (`mpesa_code`) are rejected with a `409 Conflict`.
- All amounts stored as `NUMERIC(12, 2)` — never floating point in the DB.
