# BolKhata

A collaborative hackathon project.

**Repository:** [https://github.com/Afnan-0206/BolKhata](https://github.com/Afnan-0206/BolKhata)

## Repository Structure

```text
BolKhata/
├── frontend/             # Frontend application (React + Vite)
├── backend/              # Backend API & database (Node.js + Express + SQLite)
├── docs/                 # Project documentation and Git workflow guides
│   ├── CONTRIBUTING.md   # Branching policy, PR rules, and release process
│   └── GIT_WORKFLOW.md   # Practical Git commands for daily collaboration
├── .github/
│   └── workflows/        # CI/CD workflow definitions
├── .gitignore            # Ignored build artifacts, dependencies, DB files, and secrets
└── README.md             # Project overview and team responsibilities
```

## Team & Responsibilities

| Member | Role | Focus Area |
| :--- | :--- | :--- |
| **Afnan** | Frontend & Repository Owner | Frontend architecture/UI (`frontend/`) and coordinating final releases from `dev` to `main` |
| **Shrenik** | Backend | Backend services, APIs, and database layer (`backend/`) |
| **Gagan** | Additional Development & Integration | Cross-cutting features, frontend-backend integration, and supporting development |

## Collaboration & Git Workflow

We follow a two-branch integration model:

- **`main`**: Stable production/release branch. Only Afnan coordinates final releases from `dev` into `main`.
- **`dev`**: Shared integration branch where all completed features are merged and tested.
- **Feature branches**: Created from `dev` and merged back into `dev` via Pull Requests after review and testing.

For full details, see:
- [Contributing Guidelines](docs/CONTRIBUTING.md)
- [Git Workflow Cheat Sheet](docs/GIT_WORKFLOW.md)
