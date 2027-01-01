# BolKhata

**Speak your transactions. Never lose track of udhaar.**

BolKhata is a voice-first digital *udhaar* (credit) ledger built for Indian kirana shopkeepers. Instead of interrupting daily work to search customers and type amounts, a shopkeeper can speak naturally in Hindi, Hinglish, Kannada, Tamil, or English, review a clear confirmation preview, and save entries in seconds.

**Repository:** [https://github.com/Afnan-0206/BolKhata](https://github.com/Afnan-0206/BolKhata)

---

## Make your first sample entry

1. Open the Khata workspace and select a customer (or add a fictional one for the demo).
2. Speak an amount and name, or use manual entry if speech recognition is unavailable.
3. Review the customer, amount and credit/payment direction in the confirmation step; save only once the details are correct.
4. Open the customer's history to verify the resulting balance. Use Undo to mark a mistaken transaction as reversed, and preview any reminder before sending it.

BolKhata is a prototype for exploring a faster small-shop workflow, not an audited accounting system. Use sample entries for public demonstrations. Browser speech recognition support and processing vary by browser; speech may be processed by the browser's service even without app-level API keys. Manual entry remains the alternative. A generated WhatsApp link is not proof that a reminder was delivered.

## Key Features

- **Voice-First Ledger (`Khata`)**: Controlled 4-stage voice loop (`1. Listen → 2. Understand → 3. Confirm → 4. Saved`) preventing accidental or duplicate financial writes.
- **Browser Speech-to-Text + Multilingual NLU**: Uses the browser's Web Speech API (`hi-IN`, `en-IN`, `kn-IN`, `ta-IN`) with Devanagari-to-Latin transliteration and rule-based NLU—requires no app-level speech API key; browser support and processing depend on the browser.
- **Duplicate-Name Disambiguation**: Distinguishes customers sharing a name (e.g., `Ramesh Kumar` vs. `Ramesh Tailor`) before saving.
- **Customer Directory & Detail Inspector**: Search by name/area/phone, sort by highest due, add new customers, record payments, and track overpayments as **Advance (`Aage Jama`)**.
- **Reversible History (`Undo`)**: Marks mistaken transactions as undone while preserving full audit history.
- **WhatsApp Payment Reminders**: Generates polite Hindi-English reminder previews and `wa.me` links for pending dues.
- **Interactive 3D Experience**: Full-screen 3D Moon hero with curved voice-to-ledger ribbon, interactive 3D particle backdrop, and animated sketchbook footer.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, TypeScript, Tailwind CSS v4, Framer Motion, Three.js (`@react-three/fiber`, `@react-three/drei`), Lucide Icons |
| **Speech & Voice** | Browser Web Speech API (`SpeechRecognition`), `MediaRecorder`, `speechSynthesis` |
| **Backend** | Node.js, Express, TypeScript, `better-sqlite3` (SQLite in WAL mode), Multer |
| **Deployment** | Docker & Docker Compose (Nginx + Node), Cloudflare Pages (`frontend/public/_redirects`) |

---

## Quick Start

### Option 1: One Command with Docker (Recommended)

Starts both **Frontend** (`http://localhost:8080`) and **Backend** (`http://localhost:5001`) with a fresh empty SQLite ledger—**no `.env` file or secret keys required**:

```bash
docker compose up --build
```

- Open **BolKhata**: [http://localhost:8080](http://localhost:8080)
- Backend health check: [http://localhost:5001/api/health](http://localhost:5001/api/health)
- Stop containers: `docker compose down`

### Option 2: Run Locally Without Docker

**Terminal 1 — Backend (`backend/`)**
```bash
cd backend
npm install
npm run seed
npm run dev
```

**Terminal 2 — Frontend (`frontend/`)**
```bash
cd frontend
npm install
npm run dev
```

---

## Environment Variables

The app runs out of the box **without** a `.env` file or API keys. Reference templates with placeholder values are provided:

- [`.env.example`](.env.example) (root)
- [`backend/.env.example`](backend/.env.example) (`PORT`, `DATABASE_PATH`, optional `GEMINI_API_KEY`)
- [`frontend/.env.example`](frontend/.env.example) (`VITE_API_BASE_URL`)

---

## Deploying Frontend to Cloudflare Pages

1. Connect `Afnan-0206/BolKhata` in **Cloudflare Dashboard → Workers & Pages → Pages**.
2. Set **Root directory** to `frontend`, **Build command** to `npm run build`, and **Build output directory** to `dist`.
3. SPA routing is preconfigured via [`frontend/public/_redirects`](frontend/public/_redirects).

---

## Repository Structure

```text
BolKhata/
├── frontend/                 # React + Vite + TypeScript voice-first UI
│   ├── public/               # Favicon, robots.txt, llms.txt, ai-catalog.json, _redirects
│   ├── src/
│   │   ├── components/       # UI components, 3D Hero, DoodleCrewFooter, UdhaarBackdrop
│   │   ├── pages/            # KhataPage, CustomersPage, CustomerDetailPage, DuesOverviewPage
│   │   ├── hooks/            # useVoiceRecorder, useVoiceFlow, useSpeechFeedback
│   │   ├── services/         # voiceService, customerService, ledgerService
│   │   └── styles/           # Tailwind v4 + custom design tokens (globals.css)
│   ├── Dockerfile
│   └── nginx.conf
├── backend/                  # Express + SQLite API server
│   ├── src/
│   │   ├── db/               # SQLite connection, schema.sql, seed.ts
│   │   ├── routes/           # /api/ledger, /api/customers, /api/transactions, /api/voice
│   │   └── services/         # Rule-based multilingual NLU & ledger services
│   └── Dockerfile
├── docs/
│   ├── CONTRIBUTING.md       # Branching policy, PR rules, and release process
│   └── GIT_WORKFLOW.md       # Practical Git commands for daily collaboration
├── docker-compose.yml        # Single-command full-stack container setup
├── .env.example              # Placeholder environment configuration
└── README.md
```

---

## Team & Responsibilities

| Member | Role | Focus Area |
| :--- | :--- | :--- |
| **Afnan** | Frontend & Repository Owner | Frontend architecture/UI (`frontend/`), Docker/Cloudflare setup, and `dev` → `main` releases |
| **Shrenik** | Backend | Express APIs, SQLite schema, and voice NLU engine (`backend/`) |
| **Gagan** | Additional Development & Integration | Cross-cutting features, frontend-backend integration, and testing |

For collaboration rules and Git commands, see [Contributing Guidelines](docs/CONTRIBUTING.md) and [Git Workflow Guide](docs/GIT_WORKFLOW.md).

### Reliable confirmation and ledger totals

Run `npm run seed` in `backend` (or set `DEMO_SEED=true` on first launch)
only when you explicitly want demo records. Empty production ledgers start
empty. Backend summary counts confirmed entries on the Asia/Kolkata calendar
date, with no minimum or demo offset. Demo fallback views are labeled and
read-only; credit, payment and undo require a connected backend.

Every reviewed credit or payment must include a stable `confirmationId`
(8–128 alphanumeric, underscore, hyphen or colon characters). The same ID
and normalized payload can be retried without another write; a changed payload
returns HTTP 409. The original transaction ID is returned along with the
current customer balance. Undo records the first undo timestamp and repeated
undo calls are safe. IDs and ledger changes are persisted in one SQLite
transaction; voice drafts reuse their draft IDs.

API and historical SQLite columns retain rupee units; balance updates use
integer paise with a maximum absolute balance of ₹10 billion, converting back
to rupees only for compatible storage. Input allows at most two decimal places.
Legacy binary rounding drift near exact paise is normalized; genuine precision
beyond a paise is rejected for manual review rather than silently rounded.

Run the synthetic Express/SQLite integration suite: `cd backend && npm ci && npm test`.
It checks concurrent confirmation retries, conflicting payloads, payments with
advance credit, repeated undo, exact fractional arithmetic and the IST date
boundary without real customer data or external services.
