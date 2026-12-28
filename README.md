# 🏥 MediScan AI

> India's AI-powered personal health assistant — Symptom Checker, Report Analyzer, Drug Interactions, Mental Health Support, and more.

**Live Demo:** [mediscanai.co.in](https://mediscanai.co.in)

---

## 🚀 Quick Start (Local Setup)

### Prerequisites
- Node.js 18+
- Python 3.10+
- Supabase account (free tier works)
- Groq API key (free at [console.groq.com](https://console.groq.com))

---

### 1. Clone the repo

```bash
git clone https://github.com/adi123f456/mediscan-ai.git
cd mediscan-ai
```

---

### 2. Backend Setup

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Setup environment
cp .env.example .env
# Edit .env and fill in your API keys (Groq, Supabase, etc.)

# Run the backend
uvicorn app.main:app --reload --port 8000
```

Backend runs at: `http://localhost:8000`  
API docs at: `http://localhost:8000/docs`

---

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env — set VITE_API_BASE_URL=http://localhost:8000

# Run the frontend
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## 🛠️ Supabase Setup

1. Create a project at [supabase.com](https://supabase.com)
2. Run this SQL in your SQL Editor:

```sql
-- OTP table for email verification
CREATE TABLE IF NOT EXISTS public.otps (
  email    TEXT PRIMARY KEY,
  code     TEXT NOT NULL,
  attempts INTEGER DEFAULT 0,
  created  BIGINT NOT NULL,
  expires  BIGINT NOT NULL
);
ALTER TABLE public.otps DISABLE ROW LEVEL SECURITY;

-- Family members
CREATE TABLE IF NOT EXISTS public.family_members (
  id        UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id   TEXT,
  name      TEXT,
  age       INTEGER,
  relation  TEXT,
  emoji     TEXT,
  conditions JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "family_select" ON public.family_members FOR SELECT USING (auth.uid()::text = user_id::text);
CREATE POLICY "family_insert" ON public.family_members FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);
CREATE POLICY "family_update" ON public.family_members FOR UPDATE USING (auth.uid()::text = user_id::text);
CREATE POLICY "family_delete" ON public.family_members FOR DELETE USING (auth.uid()::text = user_id::text);

-- Reminders
CREATE TABLE IF NOT EXISTS public.reminders (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    TEXT,
  title      TEXT,
  time       TEXT,
  days       JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reminders_all" ON public.reminders USING (user_id = current_user);
```

3. Copy your **Project URL** and **anon/service_role keys** to `backend/.env`

---

## 🔑 Required API Keys

| Service | Get it at | Used for |
|---------|-----------|----------|
| **Groq** | [console.groq.com](https://console.groq.com) | AI (free, fast) |
| **Supabase** | [supabase.com](https://supabase.com) | Database + Auth |
| **Brevo** | [brevo.com](https://brevo.com) | Email OTP (free tier) |
| **Razorpay** | [razorpay.com](https://razorpay.com) | Payments (test mode) |
| **reCAPTCHA** | [Google](https://www.google.com/recaptcha) | Optional |

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + React Three Fiber |
| Backend | FastAPI (Python) + Uvicorn |
| Database | Supabase (PostgreSQL) |
| Auth | Custom JWT + OTP via Email |
| AI | Groq (Llama 3.1 70B) |
| Deployment | Vercel (frontend) + Render (backend) |

---

## 🤖 Features

- 🔬 **Symptom Checker** — AI-powered Hindi/English diagnosis
- 📊 **Report Analyzer** — Upload blood reports, get instant analysis
- 💊 **Medicine Recommender** — Safe medicine suggestions
- ⚡ **Drug Interactions** — Check dangerous combinations
- 🧠 **Mental Health Chat** — Empathetic AI support
- 📅 **Daily Briefing** — India health news + vaccine alerts
- 👨‍👩‍👧 **Family Vault** — Track family health records
- 💉 **Vaccination Tracker** — India immunization schedule
- 🏥 **Health Fingerprint** — Overall health score
- 💬 **Second Opinion** — AI review of prescriptions

---

## 📁 Project Structure

```
mediscan-ai/
├── frontend/          # React + Vite app
│   ├── src/
│   │   ├── pages/    # All page components
│   │   ├── components/
│   │   ├── store/    # Zustand state management
│   │   └── lib/      # API helpers
│   └── .env.example
│
├── backend/           # FastAPI Python app
│   ├── app/
│   │   ├── routers/  # API endpoints
│   │   ├── services/ # AI + Auth services
│   │   └── lib/      # Supabase client
│   ├── requirements.txt
│   └── .env.example
```

---

## 📝 License

MIT License — free to use and modify.

---

*Built with ❤️ for India's healthcare*
