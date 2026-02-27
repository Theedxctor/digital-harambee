1. Project Overview: Digital Harambee (Transparency First)
Mission: To digitize the traditional Kenyan Harambee (community fundraising) by providing a transparent, real-time dashboard that tracks contributions and expenditures, solving the "Trust Gap" in community financing.

Core Features (MVP)
Public Campaign Pages: Unique landing pages for each cause (e.g., medical, wedding, education).

Live Contribution Tracker: A progress bar that updates as funds are raised.

Manual Verification (SMS Parser): An admin tool to paste M-Pesa SMS texts to instantly update the dashboard.

Expenditure Log: A section where admins post "Proof of Spend" (e.g., photos of hospital receipts).

M-Pesa Sandbox Integration: STK Push simulation for automated giving.

2. Technical Stack
Frontend: Next.js 15+ (App Router), Tailwind CSS, Lucide React (icons).

Backend: FastAPI (Python 3.12+), Pydantic v2.

Database: Supabase (PostgreSQL) + Vector Store (for future AI scaling).

Deployment: Vercel (Frontend), Railway/Render (Backend).

3. The "Claude Code" Instructions (CLAUDE.md)
Create this file in your root directory. It tells Claude Code exactly how to behave and what standards to follow.

Code snippet
# Digital Harambee Project Context

## Project Goals
- Build a transparent community fundraising platform for the Kenyan context.
- Prioritize mobile-first design (PWA) using Next.js.
- Ensure strict financial logic for contributions and spending.

## Tech Stack
- Frontend: Next.js (App Router), Tailwind, TypeScript.
- Backend: FastAPI (Python), PostgreSQL (Supabase).
- APIs: Safaricom Daraja Sandbox (Simulated).

## Coding Standards
- **Python:** Use Type Hints, follow PEP 8, use `FastAPI` APIRouter for modularity.
- **Next.js:** Use Functional Components, Tailwind for styling, and `zod` for form validation.
- **Naming:** CamelCase for TS/JS, snake_case for Python.

## Common Commands
- Run Frontend: `npm run dev`
- Run Backend: `uvicorn main:app --reload`
- Run Tests: `pytest` (Backend) / `npm test` (Frontend)
4. Database Schema (The Blueprint)
You'll need to tell Claude Code to create these tables in Supabase:

Campaigns: id, title, description, target_amount, current_amount, category, status (active/closed).

Contributions: id, campaign_id, amount, contributor_name, mpesa_code, is_verified (bool).

Expenditures: id, campaign_id, amount, description, receipt_url, timestamp.

5. How to start building with Claude Code
Once you have these files, open your terminal in the project folder and start the session:

Initialize the project: claude "Initialize a Next.js frontend in a /frontend folder and a FastAPI backend in a /backend folder"

Set up the DB: claude "Create the SQLAlchemy models for Campaigns and Contributions based on the schema in my documentation"

Build the Parser: claude "Create a Python utility in the backend that uses Regex to parse a standard M-Pesa SMS and return a JSON object with name, amount, and code"