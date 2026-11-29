# Tali

**Tali Insights** brings budget guidance, spending alerts, and cash-flow estimates together on Home. It uses the on-device ledger and budget settings and works offline. Cycle forecasts require spending on at least two different days.

An offline-first mobile app for tracking personal daily expenses, managing categories, and viewing spending summaries without requiring an internet connection.

## Overview

Tali is designed to make daily expense logging fast and private:
- **100% Offline-First:** All reads, writes, edits, and summary calculations run locally on your device via SQLite.
- **Fast Daily Entry:** Log expenses in a few taps (amount, category, optional note, date).
- **Safe Local Persistence:** Versioned SQLite migrations protect your expense history across app updates.
- **Data Portability:** Export your records locally (CSV/JSON/PDF) without needing a cloud account.

## Tech Stack

- **Mobile Framework:** React Native + Expo (Managed Workflow) & Expo Router
- **Language:** TypeScript (strict mode)
- **State & UI:** Zustand, `lucide-react-native`, `react-native-svg`
- **Local Database:** `expo-sqlite` with Drizzle ORM (`drizzle-kit` migrations)
- **Testing & Quality:** Vitest, `tsc --noEmit`, ESLint (`expo lint`)
- **Builds:** EAS Build (`.apk` / `.aab`)

For the full architecture and database specification, see [TECH_STACK.md](TECH_STACK.md).

## Planned Project Structure

```text
tali/
├── app/                      # Expo Router screens & layouts (tabs, quick-add modal)
├── assets/                   # App icon, splash screen
├── src/
│   ├── domain/               # Pure TypeScript calculations (money, summary, budget)
│   ├── db/                   # expo-sqlite connection, Drizzle schema, migrations, repositories
│   ├── features/             # Feature modules (expenses, summary, categories, settings)
│   ├── components/           # Reusable UI components
│   ├── services/             # Local notifications, CSV/JSON export
│   └── store/                # Zustand UI/filter state
├── tests/                    # Vitest unit tests
├── TECH_STACK.md             # Tech stack & architecture specification
└── README.md
```

## Roadmap

1. **Phase 1 — Core Offline MVP:** Expo + TypeScript + `expo-sqlite` (Drizzle), quick-add expense modal, daily/monthly expense list, and category breakdown summary.
2. **Phase 2 — Quality of Life:** Monthly/category budgets, daily local notification reminders, and CSV/JSON backup & export.
3. **Phase 3 — Optional Enhancements:** Recurring expenses, SVG spending trend charts, and optional cloud backup.
