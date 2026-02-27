# 🤝 Digital Harambee

> **Transparent community fundraising for the digital age.**  
> Real-time M-Pesa contribution tracking with full accountability — every shilling in, every shilling out.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.12-blue?logo=python)](https://python.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://typescriptlang.org)

---

## 🎯 What is Digital Harambee?

**Harambee** (Swahili: *"all pull together"*) is a centuries-old Kenyan tradition of community fundraising — for medical bills, weddings, school fees, and more. The problem? **The "Trust Gap."** Cash collected in a room leaves no trace. Who contributed? Where did it go?

Digital Harambee solves this by providing:

- 📊 **Live contribution dashboards** updated via M-Pesa SMS parsing
- 🧾 **Expenditure logs** with receipt links (Proof of Spend)
- 🔍 **Radical transparency** — public campaign pages anyone can verify
- 📱 **Mobile-first PWA** for Kenya's smartphone-first users

---

## ✨ Features

| Feature | Description |
|---|---|
| **M-Pesa SMS Parser** | Paste any M-Pesa confirmation SMS — supports *Received*, *Buy Goods*, and *Pay Bill* formats |
| **Live Progress Bar** | Animated real-time fundraising tracker with shimmer effect |
| **Campaign Pages** | Public landing pages with contributor feed and expenditure log |
| **Admin Dashboard** | Parse SMS → preview → confirm flow, campaign creation, expenditure logging |
| **Duplicate Guard** | M-Pesa transaction codes are enforced unique — no double-counting |
| **Audit Trail** | Every contribution and expenditure is timestamped and stored |

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16 (App Router), TypeScript, Tailwind CSS, Lucide React |
| **Backend** | FastAPI (Python 3.12), Pydantic v2, SQLAlchemy 2.0 |
| **Database** | Supabase (PostgreSQL) |
| **Payments** | Safaricom Daraja API (M-Pesa STK Push sandbox) |
| **Deployment** | Vercel (Frontend), Railway/Render (Backend) |

---

## 📁 Project Structure

```
digital-harambee/
├── frontend/                   # Next.js 16 App Router
│   └── app/
│       ├── globals.css         # Design system & tokens
│       ├── layout.tsx          # Root layout + Navbar
│       ├── page.tsx            # Campaign listing (landing page)
│       ├── types.ts            # Shared TypeScript types
│       ├── api-client.ts       # Typed API client
│       ├── campaign/[id]/      # Public campaign detail page
│       └── admin/              # Admin dashboard
│
└── backend/                    # FastAPI app
    ├── main.py
    ├── requirements.txt
    └── app/
        ├── models/             # SQLAlchemy ORM models
        ├── schemas/            # Pydantic request/response schemas
        ├── routers/            # API route modules
        │   ├── campaigns.py
        │   ├── contributions.py
        │   └── expenditures.py
        ├── utils/
        │   └── mpesa_parser.py # M-Pesa SMS regex engine
        └── database.py         # DB connection
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm
- Python 3.12+
- A [Supabase](https://supabase.com) project (free tier works)

### 1. Clone the repo

```bash
git clone https://github.com/Theedxctor/digital-harambee.git
cd digital-harambee
```

### 2. Set up the backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Copy and configure environment variables:

```bash
cp ../.env.example .env
# Edit .env with your Supabase DB URL and Daraja keys
```

Start the backend:

```bash
.venv/bin/uvicorn main:app --reload
# API running at http://localhost:8000
# Swagger docs at http://localhost:8000/docs
```

### 3. Set up the frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local   # or create .env.local manually
# Set: NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
# App running at http://localhost:3000
```

### 4. Set up Supabase

Run the following SQL in your Supabase SQL Editor:

```sql
CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  target_amount NUMERIC(12,2) NOT NULL,
  current_amount NUMERIC(12,2) DEFAULT 0,
  category TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES campaigns(id),
  amount NUMERIC(12,2) NOT NULL,
  contributor_name TEXT,
  phone TEXT,
  mpesa_code TEXT UNIQUE NOT NULL,
  sms_type TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE expenditures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES campaigns(id),
  amount NUMERIC(12,2) NOT NULL,
  description TEXT,
  receipt_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## 📱 M-Pesa SMS Parser

The parser supports **3 official M-Pesa confirmation formats**:

**1. Money Received**
```
RCE4H2KWPS confirmed. You have received Ksh1,000.00 from JOHN DOE 0712345678 on 27/2/26 at 10:23 AM.
```

**2. Buy Goods (Till)**
```
SKE6QQ7ONK Confirmed. Ksh500.00 paid to JAVA HOUSE (Till No. 123456) on 27/2/26 at 2:30 PM.
```

**3. Pay Bill**
```
QGH3K2LMNP Confirmed. Ksh2,500.00 sent to KENYA POWER for account 123456789 on 27/2/26 at 9:15 AM.
```

### Run tests

```bash
cd backend
.venv/bin/pytest tests/ -v
# 8 passed ✅
```

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/contributions/parse` | Parse raw M-Pesa SMS (no DB write) |
| `POST` | `/contributions/` | Save verified contribution |
| `GET` | `/campaigns/` | List all active campaigns |
| `GET` | `/campaigns/{id}` | Get campaign + totals |
| `POST` | `/campaigns/` | Create new campaign |
| `POST` | `/expenditures/` | Log expenditure with receipt |
| `GET` | `/expenditures/{campaign_id}` | List expenditures |

Interactive docs: **http://localhost:8000/docs**

---

## 🤝 Contributing

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">
  <strong>Built with ❤️ for the Kenyan community</strong><br/>
  <em>Harambee — "All pull together"</em>
</div>
