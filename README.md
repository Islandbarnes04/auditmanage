# AuditManage

**AuditManage** is a complete static web app (landing page + interactive audit & operations workspace) for businesses and individuals. It runs entirely in the browser with zero build step or external runtime dependencies.

## Features
- **Marketing Landing Page** — Explains what AuditManage does, why it matters, 3-step workflow, industry templates, FAQ, **2-week (14-day) free trial**, and pricing tiers (**\$20/mo** 1 user, **\$50/mo** up to 5 users, **\$130/mo** up to 25 users) with role permission matrix.
- **Bank Statement Audits & CSV Upload** — Drag-and-drop CSV bank statements (monthly or yearly), auto-categorized across groceries, entertainment, travel, shopping, office supplies, gas/fuel, software, payroll, rent, insurance, utilities, taxes, and more, with duplicate charge and anomaly detection.
- **Spreadsheet Breakdown & Exports** — Category Summary, Month × Category Pivot, and Full Editable Ledger with inline category edits, tax-deductible toggles, and 1-click CSV exports.
- **Taxes & Write-Offs Center** — Track Federal, State (20 states + custom rates), Self-Employment / Employer FICA, Sales Tax, and Local taxes owed vs. paid. Includes IRS line-item write-off builder (`0% / 50% / 100%` rules), Custom Write-Offs (Home Office, Section 179, Health Insurance, SEP-IRA, Cell/Internet %), Quarterly Q1–Q4 calendar, Audit Readiness Score, and **CPA Tax Packet CSV export**.
- **Payroll & Crucial Positions Checklist** — 10 tailored industry/personal templates with payroll % benchmarks, filled/vacant checklists, risk alerts, and hiring suggestions.
- **Smart Employee Scheduler** — Detects overtime, 6+ day burnout streaks, `<10h` short rest turnarounds, and off-peak overstaffing waste, with a 1-click **Auto-Optimize Schedule** button and CSV export.
- **Gas & Mileage Tracker** — Trip & fuel logging, MPG, cost-per-mile, editable IRS standard mileage rate, and automatic double-count protection against actual fuel expenses.
- **Cost Cuts & 6-Month Cash Forecast** — Actionable savings checklist, subscription/ghost-charge auditor, top vendors, break-even calculator, and interactive runway sliders.
- **AI Bo Assistant** — Built-in assistant (dedicated tab + floating drawer) answering questions live from your statements, taxes, shifts, mileage, and roles.
- **Team & Plan Access** — Switch between \$20 / \$50 / \$130 tiers with live seat-limit enforcement, role management, and reset-demo control.

## Files
- `index.html` — Landing page, app workspace shell, modals, and AI Bo drawer
- `styles.css` — Complete responsive design system + print/PDF styles
- `data.js` — Industry templates, tax tables, pricing plans, and sample 12-month data
- `engine.js` — CSV parser, financial audit engine, tax/write-off engine, scheduler optimizer, and AI Bo
- `charts.js` — Inline SVG chart renderers
- `app.js` — Interactive state management (`localStorage`) and UI controller

## Run Locally
Double-click `index.html` to open directly in any browser, **or** run a local HTTP server:

```bash
cd auditmanage
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy for Free
Because this is a pure static site with no build step, drag-and-drop this folder into **Netlify Drop**, **Cloudflare Pages**, **Vercel**, or push to **GitHub Pages** and set the root directory to `/`.

> **Disclaimer:** Financial figures, payroll benchmarks, and tax calculations in this frontend demo are illustrative planning estimates — connect a production backend (bank OAuth/Plaid, authentication, billing) and review tax outputs with a licensed CPA before production filing.
