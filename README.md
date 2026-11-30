# BolKhata

**Speak your transactions. Never lose track of udhaar.**

BolKhata is a voice-first digital *udhaar* (credit) ledger built for Indian kirana shopkeepers. Instead of interrupting daily work to search customers and type amounts, a shopkeeper can speak naturally in Hindi, Hinglish, Kannada, Tamil, or English, review a clear confirmation preview, and save entries in seconds.

**Repository:** [https://github.com/Afnan-0206/BolKhata](https://github.com/Afnan-0206/BolKhata)

---

## Key Features

- **Voice-First Ledger (`Khata`)**: Controlled 4-stage voice loop (`1. Listen → 2. Understand → 3. Confirm → 4. Saved`) preventing accidental or duplicate financial writes.
- **Local Speech-to-Text + Multilingual NLU**: Uses the browser's Web Speech API (`hi-IN`, `en-IN`, `kn-IN`, `ta-IN`) with Devanagari-to-Latin transliteration and rule-based NLU—works without external API keys.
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

Starts both **Frontend** (`http://localhost:8080`) and **Backend** (`http://localhost:5001`) with SQLite auto-seeded—**no `.env` file or secret keys required**:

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
