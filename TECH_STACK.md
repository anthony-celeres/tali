# Tali — Tech Stack & Architecture Specification

**Project:** Tali (Offline-First Daily Expense Tracker Mobile App)  
**Target Use Case:** Personal daily expense logging, category budgeting, and spending summaries without requiring an internet connection.  
**Architecture Goal:** Keep the app fast, 100% offline-capable, and lightweight while using a clean, type-safe SQLite + TypeScript backbone adapted from Pigro.

---

## 1. Guiding Architectural Principles

1. **Offline-First by Default:** Every read, write, edit, and summary calculation runs locally on the device with zero internet dependency.
2. **Fast Daily Entry:** Logging an expense should take only a few taps (amount, category, optional note, date).
3. **Versioned Local Persistence:** Schema changes must use migrations so app updates never wipe existing expense history.
4. **Domain Logic Separated from UI:** Spending totals, daily/monthly averages, category breakdowns, and budget calculations live in pure TypeScript modules (`src/domain/`) so they can be unit-tested independently of React Native screens.
5. **Simple Backup & Portability:** Users own their data via local CSV/JSON/PDF export without needing a cloud account.

---

## 2. Mobile Application Stack

| Layer | Choice | Purpose & Rationale |
| :--- | :--- | :--- |
| **Framework** | **React Native + Expo (Managed Workflow)** | Cross-platform Android/iOS app with fast iteration via Expo Go and standalone `.apk` / `.aab` builds via `EAS Build`. |
| **Language** | **TypeScript (strict mode)** | Compile-time safety for currency amounts, dates, and database models. |
| **Navigation** | **Expo Router** | File-based routing supporting tab navigation (*Today / Expenses*, *Summary*, *Categories / Settings*) and a modal quick-add expense screen. |
| **UI & Styling** | **React Native / Expo UI + NativeWind (optional)** | Clean, responsive mobile UI with large tap targets for quick one-handed expense entry. |
| **Client State** | **Zustand** | Lightweight global UI state (selected month/date range, active category filter, currency display); persistent data lives in SQLite. |
| **Icons & Charts** | **`lucide-react-native` + `react-native-svg`** | Crisp category icons and lightweight SVG charts for spending breakdowns without heavy dependencies. |

---

## 3. Offline-First Database & Persistence

| Layer | Choice | Purpose & Rationale |
| :--- | :--- | :--- |
| **Local Storage Engine** | **`expo-sqlite`** | Fast embedded SQLite database on Android/iOS for instant offline reads, writes, and SQL aggregations. |
| **ORM & Migrations** | **Drizzle ORM + `drizzle-kit`** | Type-safe SQL queries and versioned migrations to protect user expense records across updates. |
| **Primary Keys** | **UUID v4 (`expo-crypto`)** | Collision-free IDs that make future JSON backup/restore or optional multi-device sync straightforward. |
| **Timestamps** | `created_at`, `updated_at` (ISO-8601 / Unix ms) | Tracks record history cleanly without multi-user sync overhead. |

### Core Domain Tables (Planned)
- `settings` — Default currency (e.g., `PHP`), monthly budget target, reminder time preference.
- `categories` — Expense categories (e.g., *Food*, *Transport*, *Bills*, *Groceries*, *Personal*), icon name, color, sort order, archived flag.
- `expenses` — `id`, `amount_centavos` (integer to avoid floating-point rounding issues), `category_id`, `note`, `spent_at`, `created_at`, `updated_at`.
- `budgets` *(optional)* — Monthly or per-category spending limits for progress tracking.

---

## 4. Helpful Native Capabilities (Optional / Lightweight)

| Feature | Package | Purpose |
| :--- | :--- | :--- |
| **Daily Log Reminders** | `expo-notifications` | Local scheduled notification (e.g., evening reminder to log the day's expenses). |
| **Data Export & Backup** | `expo-file-system` + `expo-sharing` | Export monthly expenses as CSV/JSON for backup or spreadsheet use. |
| **Printable Reports** | `expo-print` *(optional)* | Generate clean monthly PDF expense summaries. |

---

## 5. Quality, Testing & Build Pipeline

| Tool | Role |
| :--- | :--- |
| **Vitest** | Unit tests for pure domain logic (`src/domain/`): daily/monthly totals, category percentages, budget remaining, and currency formatting. |
| **TypeScript (`tsc --noEmit`)** | Strict static type checking across UI, DB schema, and domain modules. |
| **ESLint** (`expo lint`) | Consistent code quality and React Native best practices. |
| **EAS Build** | Cloud builds for standalone Android `.apk` (personal sideloading/testing) and `.aab` (Play Store). |

---

## 6. Recommended Project Folder Structure

```text
tali/
├── app/                      # Expo Router screens & layouts (tabs, quick-add modal)
├── assets/                   # App icon, splash screen
├── src/
│   ├── domain/               # Pure TypeScript calculations (unit-tested)
│   │   ├── money.ts          # Centavo/decimal conversion & currency formatting
│   │   ├── summary.ts        # Daily/monthly totals, averages, category breakdowns
│   │   └── budget.ts         # Budget utilization & remaining allowance math
│   ├── db/                   # expo-sqlite connection, Drizzle schema, migrations, repositories
│   │   ├── schema.ts
│   │   ├── client.ts
│   │   ├── migrations/
│   │   └── repositories/
│   ├── features/             # Feature modules (expenses, summary, categories, settings)
│   ├── components/           # Reusable UI components (expense row, numpad, category pill)
│   ├── services/             # Local notifications, CSV/JSON export
│   └── store/                # Zustand UI/filter state
├── tests/                    # Vitest unit tests for domain & repository logic
├── TECH_STACK.md             # This specification
├── package.json
└── tsconfig.json
```

---

## 7. Phased Delivery Summary

- **Phase 1 — Core Offline MVP:** Expo + TypeScript + `expo-sqlite` (Drizzle) + quick-add expense modal + daily/monthly expense list + category breakdown summary. 100% offline.
- **Phase 2 — Quality of Life:** Monthly/category budgets, daily local notification reminder, CSV/JSON backup & export.
- **Phase 3 — Optional Enhancements:** Recurring expenses, simple SVG spending trend charts, or optional cloud backup.
