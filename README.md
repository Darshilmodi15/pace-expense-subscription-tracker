# PACE — Proactive Expense & Subscription Tracker

> **Warn yourself before you overspend — or get charged for a forgotten subscription.**  
> Built for the **HackerRank Campus Crew × Adani University Prompt2Product Vibe Coding Hackathon**.

PACE is a local-first, INR-native Personal & Business financial control platform engineered around **forward-looking decisions**: daily Safe-to-Spend guardrails, dynamic multi-month carry-over budgets, 7-day subscription renewal protection, zero-double-counting month-end forecasts, and an interactive self-guided tour built for instant exploration without a demo video.

---

## Live Evaluation & Interactive Tour (60 Seconds)

1. **Zero Login Friction:** Open the live URL and click **Launch Live Workspace** (pre-loaded with realistic 6-month Indian personal & business demo data) or **Start 60-Second Interactive Guided Tour**.
2. **Switch Themes & Languages Anywhere:** Toggle **Light ("Warm Alabaster")** / **Dark ("Midnight Sapphire")** and **English / हिन्दी / ગુજરાતી** directly from both the Landing Page and the workspace top bar.
3. **Interactive Demo Hub (Bottom-Right):** Use the floating **Judge Walkthrough Checklist**, **Auto-Play 60s Showcase**, and **1-Click Scenario Presets** (*Healthy Month*, *Overspend Crisis*, *Renewal Storm*, *Empty State*) to test edge cases immediately.
4. **Top-Bar Date Time-Travel:** Jump `+1d`, `+7d`, `End of Month`, or pick any custom date right from the persistent header to watch renewals, carry-over budgets, and forecasts recalculate live.

---

## Base Requirements Coverage

| # | Requirement | How PACE Implements It |
|---|---|---|
| 1 | **Expenses & Income** | Full CRUD, instant search, type/category/date filters, sorting, bulk actions, and Undo delete toast across `Food`, `Travel`, `Rent`, `Shopping`, `Bills`, `Other`, and `Income`. |
| 2 | **Subscription Tracker & Renewal Alerts** | Monthly/Yearly billing cycles, Active/Paused toggles, dedicated Monthly Burn & Annual Commitment cards, 7-day & overdue Renewal Radar, Feb 28/29 billing-day preservation, and 1-click **Mark Paid** linked without double-counting. |
| 3 | **Budgets, Alerts & Safe-to-Spend** | Overall + per-category monthly budgets with exact integer 80% warning and 100% exceeded visual alerts, plus **Standard** & **Cautious** (post-renewal) daily Safe-to-Spend limits. |
| 4 | **Carry-Over & Auto-Recalculation** | Pure derived carry-over ledger starting from the earliest month with data. Unused budget rolls forward; overspending deducts from the next month. Editing or deleting any past entry recalculates all subsequent months immediately. |
| 5 | **Month-End Forecast** | Live formula `((Non-recurring spend to date / Day of month) × Days in month) + All recurring expenses & unpaid renewals due this month`, visualized with a daily burn-rate curve vs. budget ceiling. |
| 6 | **Smart Insights & Analytics Dashboard** | 3 interactive charts (**Category Spending Donut**, **Monthly Income vs. Expense + Net Savings Combo with tooltips**, **Top Categories Budget-Cap Velocity Bars**) plus plain-English MoM insights and anomaly detection. |
| 7 | **CSV Import & Export** | One-click CSV export for Transactions & Subscriptions (formula-injection safe) and RFC-4180 CSV import with flexible headers, 2-step preview validation, exact duplicate skipping, and row-level rejection reasons. |
| 8 | **Usable, Demo-Ready Product** | Schema-validated `localStorage` persistence with non-destructive corrupt-data recovery, idempotent **Load Demo Data**, **Clear All Data** confirmation, and persistent **Date Time-Travel** override. |

---

## Key Extra & Differentiating Features

- **"Can I Afford This?" Pre-Purchase Impact Simulator** — Simulates how a planned purchase affects daily Safe-to-Spend, category budget %, forecast, and next month's carry-over before spending.
- **Natural-Language Quick-Add + Indian Merchant Auto-Categorizer** — Parses inputs like `"450 lunch swiggy yesterday"` into amount, date, category, and note.
- **8-Step Interactive Spotlight Tour & Judge Demo Hub** — SVG cutout spotlight on desktop + thumb-friendly bottom sheet on mobile, driven live actions, and 1-click crisis presets.
- **Financial Health Score (0–100) & Interactive What-If Budget Sliders** — Composite financial score plus real-time budget cap simulation before saving.
- **Subscription Waste Analyzer, Recurring Auto-Detector & `.ics` Calendar Export** — Flags overlapping plans, detects untracked recurring charges, and exports renewal reminders to Google/Apple Calendar.
- **Personal ↔ Business Dual Workspaces** — Strictly isolated ledgers, **RBAC Expense Approvals** enforcing separation of duties (blocks self-approval), **AR/AP Invoices & GSTIN Contacts**, and an **Append-Only Audit Log**.
- **Accounts, Internal Transfers & Reconciliation** — Tracks Bank, Cash, Credit Cards (including negative balances), and Investments without distorting budgets/analytics.
- **Savings Goals, Scheduled Bills & Spending Heatmap Calendar** — Full obligation visibility in one workspace.
- **Branded PDF Statements & Full JSON Backups** — On-demand dynamically loaded `jsPDF` executive reports + complete backup/restore.
- **Power UX & Accessibility** — `Cmd/Ctrl+K` Command Palette, `N` Quick Add, `Shift+P` Privacy Blur Mode, 4 font sizes (`S`–`XL`), trilingual UI (`EN / हिन्दी / ગુજરાતી`), PWA manifest, and global ErrorBoundary crash shield.

---

## Engineering & Financial Math Guarantees

- **Exact Integer Paise Arithmetic:** All monetary storage and calculations run in integer paise (`₹1 = 100 paise`) to prevent floating-point rounding drift, formatted with Indian lakh/crore grouping (`en-IN`).
- **Date-Only IST (`Asia/Kolkata`) Engine:** Calendar math operates on strict `YYYY-MM-DD` strings to avoid timezone off-by-one bugs, with leap-year handling and original billing-day preservation (`Jan 31 → Feb 28/29 → Mar 31`).
- **Zero Double-Counting Invariants:** Internal account transfers never inflate expenses/income; savings goal contributions stay independent of spending budgets; marking a subscription paid logs one linked recurring expense and immediately removes that renewal from pending forecast commitments.
- **Performance Optimized:** Lazy-loaded routes (`React.lazy`) and dynamic `jsPDF` import keep initial bundle size lightweight for fast mobile loads.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Styling & Icons:** Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React
- **Visualizations:** Custom Interactive SVG Charts (Donut, Burn-Rate Area Curve, Grouped Bar + Net Line Combo, Circular Progress Ring)
- **Reporting & Persistence:** `jsPDF` (lazy-loaded), schema-validated `localStorage`, RFC-4180 CSV parser/exporter, `.ics` iCalendar generator
- **Testing:** Node built-in test runner (`node:test`) via `tsx`

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run development server (http://localhost:3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Run domain math & regression test suite
npm test

# Build optimized production bundle
npm run build
```

---

## Privacy & Local-First Note

PACE runs 100% locally in your browser with zero external tracking or server credential storage. Export JSON backups, CSV ledgers, `.ics` reminders, or branded PDF financial statements at any time.
