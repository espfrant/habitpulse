# HabitPulse ⚡

> **Distraction-free, 100% browser-native personal habit tracking engine.**  
> Built with Clean Architecture, React 19, TypeScript, Vite 6, Tailwind CSS, Catppuccin **Mocha** & **Warm Latte**, zero-backend `localStorage` persistence, Docker, Kubernetes, and GitHub Actions.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-149eca.svg?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06b6d4.svg?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Storage](https://img.shields.io/badge/Storage-Browser_LocalStorage-f59e0b.svg)](#-browser-storage)
[![Docker](https://img.shields.io/badge/Docker-Nginx_Alpine-2496ed.svg?logo=docker&logoColor=white)](https://www.docker.com/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-Manifests-326ce5.svg?logo=kubernetes&logoColor=white)](https://kubernetes.io/)
[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088ff.svg?logo=github-actions&logoColor=white)](.github/workflows/ci.yml)
[![Theme](https://img.shields.io/badge/Palette-Catppuccin_Mocha_%26_Latte-cba6f7.svg)](#-themes-and-typography)

---

## 📖 Table of Contents

- [🌟 Overview](#-overview)
- [✨ Key Features](#-key-features)
- [🏗️ Architecture](#️-architecture)
- [🧮 Streak Engine](#-streak-engine)
- [🎨 Themes and Typography](#-themes-and-typography)
- [💾 Browser Storage](#-browser-storage)
- [🚀 Quickstart](#-quickstart)
- [🐳 Docker Deployment](#-docker-deployment)
- [☸️ Kubernetes](#️-kubernetes)
- [🌐 GitHub Pages](#-github-pages)
- [📁 Repository Structure](#-repository-structure)

---

## 🌟 Overview

HabitPulse is a **local-first, zero-database habit tracker** that runs completely inside your browser:

- 🔒 **Private by Design:** No server, no external database, no accounts — your habits never leave your device.
- ⚡ **Instant Interactions:** Synchronous reads and writes via versioned browser `localStorage` (`habitpulse:data:v1`), synchronized live across open tabs.
- 🧱 **Clean Architecture in the Frontend:** Pure TypeScript domain math (`domain/`), repository abstraction (`storage/`), application service (`application/`), and React UI (`components/`).

---

## ✨ Key Features

| Area | Capability | Details |
| :--- | :--- | :--- |
| ✅ **Tracking Modes** | Boolean & Quantitative | Check off daily completions (`Yes/No`) or log exact numbers (e.g., `20 pages`, `2500 ml`) with quick presets (`0`, `50%`, `Goal`) and `-`/`+` steppers |
| 📅 **Frequencies** | Daily & Weekly ISO Windows | Commit to every day or `N` times per ISO calendar week (`Mon..Sun`) with live weekly progress badges (e.g. `4 wks (2/4)`) |
| 🗓️ **Week Navigation** | Browse & Backfill History | Jump across weeks with `Previous week`, `Next week`, `Today`, or the inline calendar date picker |
| ✏️ **Habit Management** | Create, Edit & Delete | Edit names, descriptions, colors, targets, units, and frequencies without losing historical entries |
| 🔥 **365-Day Heatmap** | Annual Consistency Grid | GitHub-style 5-level intensity grid (`0..4`) with streak chips (`Current`, `Best`, `30-Day Rate`, `Total`) |
| 💾 **Data Portability** | JSON Backup & Demo Seeder | Export/import validated JSON snapshots, load 365 days of deterministic demo data, or clear browser storage safely with confirmations |

---

## 🏗️ Architecture

HabitPulse keeps strict separation of concerns inside [`apps/web/src/`](apps/web/src):

```text
┌──────────────────────────────────────────────────────────────────────┐
│  🎨 Presentation (React 19 + Tailwind CSS)                           │
│     Header · SummaryCards · WeeklyHabitMatrix · AnnualHeatmap · Modal│
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  🪝 State & Cross-Tab Sync (hooks/useHabits.ts)                      │
│     Reactive revision state + window "storage" event listener        │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  ⚙️ Application & Pure Domain (application/ + domain/)               │
│     HabitService · streak-calculator · date-utils · demo-seeder      │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  💾 Persistence Adapter (storage/habit-repository.ts)                │
│     LocalStorageHabitRepository ("habitpulse:data:v1") + In-Memory   │
└──────────────────────────────────────────────────────────────────────┘
```

| Layer | Responsibility | Key Files |
| :--- | :--- | :--- |
| **Domain** | Habit normalization, ISO-8601 calendar math, streak & heatmap calculators, deterministic PRNG demo seeder | [`domain/`](apps/web/src/domain) |
| **Storage** | `HabitRepository` contract, `localStorage` persistence, corrupted-JSON recovery, `QuotaExceededError` handling, JSON snapshot validation | [`habit-repository.ts`](apps/web/src/storage/habit-repository.ts) |
| **Application** | Dashboard summary aggregation, weekly matrix builder, heatmap builder, backup import/export | [`habit-service.ts`](apps/web/src/application/habit-service.ts) |
| **Hooks & UI** | Cross-tab sync hook, modals, quantitative popover, week navigator, theme switcher | [`hooks/`](apps/web/src/hooks), [`components/`](apps/web/src/components) |

---

## 🧮 Streak Engine

### 📅 Daily vs. Weekly Evaluation

1. **Daily Habits (`daily`):**
   - Completed when `value >= 1` (boolean) or `value >= targetValue` (quantitative).
   - Evaluates the full visible ISO week (`Mon..Sun`) and preserves yesterday's active streak if today has not been logged yet.
2. **Weekly Habits (`weekly`):**
   - Completed when at least `N` days (`1 <= N <= 7`) in an ISO week (`Mon..Sun`) meet the target.
   - Tracks consecutive completed ISO weeks; an in-progress week does not break the prior streak while the target remains achievable.
3. **30-Day Consistency Rate:**
   - Daily habits: `%` of completed days over the trailing 30-day window.
   - Weekly habits: `%` of weekly quota met across the last 4 ISO weeks.

### 🌍 Timezone-Safe Calendar Dates

All dates use pure calendar strings (`YYYY-MM-DD`) processed at UTC noon via [`date-utils.ts`](apps/web/src/domain/date-utils.ts), preventing daylight-saving or UTC-offset shifts around midnight.

### 🔥 365-Day Heatmap Intensity Levels

| Level | Condition (`value / targetValue`) | Meaning |
| :---: | :--- | :--- |
| `0` | `value <= 0` | No progress logged |
| `1` | `0 < ratio < 0.5` | Light / partial progress |
| `2` | `0.5 <= ratio < 1.0` | Halfway or higher |
| `3` | `ratio === 1.0` | Daily goal met |
| `4` | `ratio > 1.0` | Exceeded target |

---

## 🎨 Themes and Typography

HabitPulse pairs **Catppuccin Mocha** (dark) with a high-contrast **Warm Latte** (light) palette using RGB CSS custom properties for full Tailwind opacity support:

| Element | 🌙 Mocha (Dark) | ☀️ Warm Latte (Light) |
| :--- | :--- | :--- |
| **Canvas (`base`)** | `#1e1e2e` | `#f5f2eb` |
| **Cards (`mantle`)** | `#181825` | `#ffffff` |
| **Primary Ink (`text`)** | `#cdd6f4` | `#1f1d2b` |
| **Secondary Ink (`subtext0`)** | `#a6adc8` | `#4e4a5e` |
| **Primary Accent (`mauve`)** | `#cba6f7` | `#6d28d9` |
| **On-Accent Foreground** | `#11111b` | `#ffffff` |

- 🔤 **Typography Stack:** `Plus Jakarta Sans` (display headings & KPI numbers with `tabular-nums`), `Inter` (clean UI body copy), and `JetBrains Mono` (dates, badges, and heatmap labels).
- 🏷️ **14 Accent Colors:** Full Catppuccin accent picker per habit in [`catppuccin.ts`](apps/web/src/theme/catppuccin.ts).

---

## 💾 Browser Storage

Data is stored locally under `habitpulse:data:v1`:

```json
{
  "version": 1,
  "habits": [
    {
      "id": "uuid",
      "name": "Deep Work Architecture",
      "color": "mauve",
      "trackingType": "quantitative",
      "targetValue": 4,
      "unit": "hours",
      "frequencyType": "daily",
      "frequencyCount": 1,
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ],
  "entries": {
    "uuid": {
      "2026-12-07": 4
    }
  }
}
```

- 🔄 **Cross-Tab Sync:** Changes in one tab automatically update every open tab via the browser `storage` event.
- 🛡️ **Safe Fallbacks:** Automatically recovers from corrupted JSON and falls back to an in-memory store if browser storage is blocked.
- 📦 **Backup & Restore:** Use **Data → Export Backup (JSON)** and **Data → Import Backup (JSON)** to move data between browsers or devices.

---

## 🚀 Quickstart

### 📋 Prerequisites

- **Node.js** `22+`
- **pnpm** `10+`

### 🛠️ Run Locally

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173`.

### ✅ Verification Commands

| Command | Purpose |
| :--- | :--- |
| `pnpm typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `pnpm test` | Run domain, storage, and UI integration tests (`vitest run`) |
| `pnpm build` | Build static production assets into `apps/web/dist` |

---

## 🐳 Docker Deployment

Build and serve the static SPA with Nginx Alpine on port `8080`:

```bash
docker compose up --build -d
```

- 🌐 App URL: `http://localhost:8080`
- 🩺 Healthcheck: `http://localhost:8080/healthz`

---

## ☸️ Kubernetes

Deploy the static Nginx workload and Ingress manifests from [`k8s/`](k8s):

```bash
docker build -f apps/web/Dockerfile -t habitpulse-web:latest .
kubectl apply -f k8s/
```

Includes [`00-namespace.yaml`](k8s/00-namespace.yaml), [`03-web.yaml`](k8s/03-web.yaml), and [`04-ingress.yaml`](k8s/04-ingress.yaml).

---

## 🌐 GitHub Pages

GitHub Pages is currently **disabled** by default, and [`.github/workflows/pages.yml`](.github/workflows/pages.yml) is configured for **manual dispatch** (`workflow_dispatch`) so normal pushes only run CI checks.

To publish on GitHub Pages at any time:

1. In GitHub, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
2. Go to **Actions → Deploy to GitHub Pages → Run workflow**.

---

## 📁 Repository Structure

```text
.
├── .github/
│   └── workflows/
│       ├── ci.yml                     # Lint, typecheck, tests, Vite build & Docker build check
│       └── pages.yml                  # Manual GitHub Pages deployment workflow
├── apps/
│   └── web/
│       ├── public/
│       │   └── favicon.svg            # App icon
│       ├── src/
│       │   ├── application/           # HabitService & dashboard/heatmap view models
│       │   ├── components/            # Header, SummaryCards, WeeklyHabitMatrix, AnnualHeatmap, HabitModal
│       │   ├── domain/                # Pure TS domain math, date utils, demo seeder
│       │   ├── hooks/                 # useHabits hook with cross-tab sync
│       │   ├── storage/               # LocalStorageHabitRepository & JSON backup validation
│       │   ├── theme/                 # Mocha & Warm Latte palettes
│       │   ├── App.tsx                # Root shell, dialogs & toast notifications
│       │   └── index.css              # CSS theme tokens & typography defaults
│       ├── test/                      # Unit & jsdom localStorage integration tests
│       ├── Dockerfile                 # Multi-stage Node -> Nginx Alpine image
│       ├── nginx.conf                 # SPA fallback, gzip & security headers
│       └── vite.config.ts             # Vite 6 + Vitest config (base: './')
├── k8s/                               # Kubernetes namespace, web deployment & ingress
├── docker-compose.yml                 # Single-container Nginx deployment
├── package.json                       # Workspace scripts
├── pnpm-workspace.yaml
└── tsconfig.base.json
```
