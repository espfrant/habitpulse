# HabitPulse

> **Distraction-free, browser-first personal habit tracking app.**  
> Built with Clean Architecture, React 19, TypeScript, Tailwind CSS, Catppuccin Mocha & Latte, browser `localStorage` persistence, Docker, Kubernetes, and GitHub Actions.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg?logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8.svg?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ed.svg?logo=docker&logoColor=white)](https://www.docker.com/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-Manifests-326ce5.svg?logo=kubernetes&logoColor=white)](https://kubernetes.io/)
[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088ff.svg?logo=github-actions&logoColor=white)](https://github.com/)
[![Theme](https://img.shields.io/badge/Palette-Catppuccin_Mocha_%26_Latte-cba6f7.svg)](https://github.com/catppuccin/catppuccin)

---

## Overview

HabitPulse runs **100% in the browser** with zero database or backend server dependencies:

- **Boolean & Quantitative Habits:** Track simple daily completions or numerical targets (e.g., `20 pages`, `2500 ml`).
- **Daily & Weekly Frequencies:** Supports daily habits as well as `N`-times-per-week ISO calendar commitments (`Mon..Sun`).
- **Week Navigation & History Editing:** Browse past or future weeks (`Previous week`, `Today`, date picker, `Next week`) and edit habit configuration without losing historical logs.
- **365-Day Consistency Heatmap:** Inspect year-long daily intensity (`0..4`) and streak stats for any habit.
- **Browser-Native Persistence (`localStorage`):** Versioned storage (`habitpulse:data:v1`) with cross-tab synchronization, plus **JSON Export / Import** backups and a deterministic 365-day demo dataset seeder.
- **Catppuccin Mocha & Latte Themes:** Instant light/dark switching persisted in `localStorage`.

---

## Architecture

HabitPulse preserves Clean Architecture boundaries inside `apps/web/src/`:

- `domain/` — Pure TypeScript habit normalization, ISO-8601 date arithmetic (immune to UTC timezone shifts), streak/heatmap math, and deterministic demo data generator.
- `storage/` — `HabitRepository` interface and `LocalStorageHabitRepository` with defensive parsing, `QuotaExceededError` handling, in-memory fallback, and JSON snapshot validation.
- `application/` — `HabitService` orchestrating dashboard summaries, weekly matrices, heatmaps, and backup import/export.
- `hooks/` — `useHabits` React hook with cross-tab `storage` event synchronization.
- `components/` — React UI components (`Header`, `SummaryCards`, `WeeklyHabitMatrix`, `AnnualHeatmap`, `HabitModal`).

---

## Local Development

### Prerequisites

- Node.js 22+
- `pnpm` 10+

### Quickstart

```bash
pnpm install
pnpm dev
```

The Vite development server starts at `http://localhost:5173`.

### Verification Commands

```bash
pnpm typecheck
pnpm test
pnpm build
```

---

## GitHub Pages Deployment

The workflow in [.github/workflows/pages.yml](.github/workflows/pages.yml) automatically builds and publishes `apps/web/dist` on every push to `main`:

1. Push your changes to `main`.
2. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The site will be published at `https://<username>.github.io/habitpulse/`.

---

## Containerization (Docker Compose)

Build and serve the static production SPA via Nginx on port `8080`:

```bash
docker compose up --build -d
```

Open `http://localhost:8080`. Health check endpoint: `http://localhost:8080/healthz`.

---

## Kubernetes Manifests

Deploy the static web workload and ingress:

```bash
kubectl apply -f k8s/
```

Includes:
- `k8s/00-namespace.yaml`
- `k8s/03-web.yaml`
- `k8s/04-ingress.yaml`

---

## Repository Structure

```text
.
├── .github/workflows/ci.yml
├── apps/
│   └── web/
│       ├── src/
│       │   ├── application/habit-service.ts
│       │   ├── components/
│       │   ├── domain/
│       │   ├── hooks/useHabits.ts
│       │   ├── storage/habit-repository.ts
│       │   ├── theme/catppuccin.ts
│       │   └── App.tsx
│       ├── test/
│       ├── Dockerfile
│       └── nginx.conf
├── k8s/
├── docker-compose.yml
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```
