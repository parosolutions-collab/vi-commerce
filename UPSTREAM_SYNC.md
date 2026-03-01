# Create Store Repo From Base Repo

> For deployment guides, see [README.md — Documentation Index](README.md#documentation-index).

## Overview

Each store gets its own repo cloned from the base `vi-commerce` repo. The base repo stays as `upstream` for syncing shared improvements. The store repo is `origin` for store-specific customizations.

---

## 1) Create empty repo on GitHub

Create a new empty repo (e.g., `vi-commerce-store1`) — no README, license, or gitignore.

## 2) Clone the base repo

```bash
git clone <your-org>/vi-commerce.git vi-commerce-store1
cd vi-commerce-store1
```

## 3) Rename current remote to `upstream`

```bash
git remote rename origin upstream
```

## 4) Add your new repo as `origin`

```bash
git remote add origin <your-org>/vi-commerce-store1.git
```

## 5) Push base code into new repo

```bash
git push -u origin main
```

## 6) Verify remotes

```bash
git remote -v
```

Expected:
- `origin` → `vi-commerce-store1` (your store repo)
- `upstream` → `vi-commerce` (base repo)

## 7) Optional: disable push to upstream

Prevents accidental pushes to the base repo:

```bash
git remote set-url --push upstream DISABLED
```

---

## Syncing From Base Repo

When the base repo has improvements you want to pull into your store:

```bash
# Review what's new before merging
git fetch upstream
git log HEAD..upstream/main --oneline

# Merge when ready
git checkout main
git merge upstream/main
```

### If there are merge conflicts

Resolve conflicts in your editor (look for `<<<<<<<` markers), then:

```bash
git add .
git commit
git push origin main
```

### Tips

- Always review upstream changes before merging (`git log HEAD..upstream/main`)
- If a store has heavy customizations in a file that upstream also changed, consider whether to take upstream's version, keep yours, or combine both
- After syncing, test locally before deploying to production
