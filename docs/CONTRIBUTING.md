# Contributing to BolKhata

Welcome to the **BolKhata** repository! To keep our hackathon collaboration fast, clean, and conflict-free, all contributors must follow the branching and pull request workflow below.

## Branching Model

| Branch | Purpose | Who Merges |
| :--- | :--- | :--- |
| `main` | Stable production / release branch. Always deployable. | **Afnan** (Repository Owner) only |
| `dev` | Shared integration branch where features come together. | Team via reviewed Pull Requests |
| `feature/*` (or `fix/*`, `chore/*`) | Individual work branched off `dev`. | PR author / reviewer into `dev` |

## Core Rules

1. **`main` is protected for releases.**
   Never commit or push directly to `main`. Only **Afnan**, as repository owner, coordinates final releases from `dev` to `main`.
2. **`dev` is the shared integration branch.**
   Do not commit directly to `dev` for feature work. All changes reach `dev` through Pull Requests.
3. **Create feature branches from `dev`.**
   Always pull the latest `dev` before creating a new branch. Use clear, descriptive branch names:
   - `feature/frontend-login-ui`
   - `feature/backend-auth-api`
   - `feature/integration-api-client`
   - `fix/backend-sqlite-lock`
   - `docs/update-readme`
4. **Target `dev` with Pull Requests.**
   Every feature branch must be merged via a Pull Request (PR) targeting `dev` (not `main`).
5. **Review and test before merging.**
   - Verify your code builds and runs locally before opening a PR.
   - Keep PRs focused on a single feature or fix so they are easy to review.
   - At least one teammate should review and test the changes before merging into `dev`.
6. **Keep secrets and generated files out of Git.**
   Never commit `.env` files, `node_modules/`, build outputs (`dist/`), or local SQLite database files (`*.db`, `*.sqlite`). Use `.env.example` for documenting required environment variables.

## Release Process (`dev` → `main`)

1. All planned features for a milestone are merged into `dev` and tested together.
2. **Afnan** verifies the integrated build on `dev`.
3. **Afnan** opens and merges a release PR from `dev` into `main` (and optionally tags the release).
