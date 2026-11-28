# BolKhata Git Workflow Guide

Practical Git commands for **Afnan** (Frontend / Repo Owner), **Shrenik** (Backend), and **Gagan** (Additional Development & Integration).

---

## 1. Initial Setup (One-Time)

Clone the repository and move into the project folder:

```bash
git clone https://github.com/Afnan-0206/BolKhata.git
cd BolKhata
```

Fetch all remote branches and switch to `dev`:

```bash
git fetch origin
git checkout -b dev origin/dev
```

*(If `dev` has not been pushed to GitHub yet, Afnan creates it once from `main`:)*

```bash
git checkout -b dev
git push -u origin dev
```

---

## 2. Starting a New Feature

Always start from an up-to-date `dev` branch:

```bash
git checkout dev
git pull origin dev
```

Create your feature branch from `dev`:

- **Afnan (Frontend):**
  ```bash
  git checkout -b feature/frontend-<short-name>
  ```
- **Shrenik (Backend):**
  ```bash
  git checkout -b feature/backend-<short-name>
  ```
- **Gagan (Development & Integration):**
  ```bash
  git checkout -b feature/integration-<short-name>
  ```

---

## 3. Daily Work: Stage, Commit, and Push

Check what files changed:

```bash
git status
```

Stage and commit your work with a clear message:

```bash
git add <file-or-folder>
git commit -m "feat(frontend): add dashboard layout"
```

Push your feature branch to GitHub:

```bash
git push -u origin <your-branch-name>
```

*(For subsequent pushes on the same branch, `git push` is enough.)*

---

## 4. Opening a Pull Request (PR)

1. Go to [https://github.com/Afnan-0206/BolKhata](https://github.com/Afnan-0206/BolKhata).
2. Click **Compare & pull request**.
3. **Set the base branch to `dev`** (not `main`) and the compare branch to your feature branch.
4. Describe what you built and how to test it.
5. Request review from a teammate, test the changes, and merge into `dev` once approved.

---

## 5. Keeping Your Feature Branch Up to Date with `dev`

If `dev` has new commits while you are working on your feature branch, pull them into your branch so you catch conflicts early:

```bash
git checkout dev
git pull origin dev
git checkout <your-branch-name>
git merge dev
```

If Git reports merge conflicts:
1. Open the conflicted files and resolve the `<<<<<<<`, `=======`, `>>>>>>>` markers.
2. Test that everything still works.
3. Stage and commit the merge:
   ```bash
   git add .
   git commit -m "chore: merge latest dev into <your-branch-name>"
   git push
   ```

---

## 6. Cleaning Up After a PR Is Merged

Once your PR is merged into `dev`, switch back to `dev`, pull the latest changes, and delete the old local branch:

```bash
git checkout dev
git pull origin dev
git branch -d <your-branch-name>
```

---

## 7. Release Workflow (Afnan Only: `dev` → `main`)

When `dev` is tested and ready for a stable release, **Afnan** coordinates the merge into `main`:

```bash
git checkout dev
git pull origin dev
git checkout main
git pull origin main
git merge --no-ff dev -m "release: merge dev into main"
git push origin main
```

*(Alternatively, Afnan can open and merge a Pull Request on GitHub from `dev` → `main` after verifying all checks pass.)*
