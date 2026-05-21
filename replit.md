# Paynuity Merchant Portfolio Analytics & Reporting Dashboard

Internal analytics platform that lets Paynuity's portfolio team explore merchant performance, residuals, chargebacks, and 17 other reports across banks, associations, and merchants — with an optional Supabase data source for live data.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm --filter @workspace/dashboard run dev` — run the dashboard frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes
- Required env: `DATABASE_URL`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Frontend: React 18 + Vite + Wouter + TanStack Query + Recharts + Tailwind/shadcn

## Where things live

- `artifacts/api-server/src/routes/` — Express routes (`portfolio.ts`, `reports.ts`, `drilldown.ts`, `auth.ts`, `users.ts`, `settings.ts`, `roles.ts`)
- `artifacts/dashboard/src/pages/` — page-level React components
- `artifacts/dashboard/src/components/error-state.tsx` — shared unavailable-data UI (exact required text)
- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks + types
- `lib/db/src/schema/` — Drizzle schema

## Architecture decisions

- Contract-first: OpenAPI drives both server validation schemas and client hooks. Regenerate after editing `openapi.yaml`.
- Unavailable external data (Reserves, Payouts, Transactions, Auth approval-decline, Daily Funding) returns HTTP 501 with the exact admin-facing error message used by `ErrorState`.
- `merchantKey` is `text` (not bigint) because real values exceed bigint max.
- All KPI deltas wrap raw values in `{value, deltaPct}` (`KpiDelta`) for consistent rendering.

## Product

- Executive Overview with portfolio KPIs, monthly trends, top merchants, processor/SIC splits, card-brand interchange
- Drill-down: Banks, Associations, Merchants (searchable, paginated) → Merchant Detail with monthly trends
- 20 reports: Chargebacks, Attrition, Residual P&L, Interchange, Fee Income, Disputes, Refunds, PIN Debit, Processing Volume, Profitability, Top Concentration, Industry, Geography, High-Risk, Cohort, Authorization, Settlement, plus 3 external-data reports (Reserves/Payouts/Transactions)
- Admin: Settings (Supabase URL / anon key / service key), Users (invite/disable/delete), Roles & Permissions

## User preferences

_None recorded yet._

## Gotchas

- After editing `openapi.yaml`, always run `pnpm --filter @workspace/api-spec run codegen` before typechecking.
- Do **not** change the OpenAPI `info.title` — it controls generated filenames.
- The `ErrorState` text must remain exactly: "There was an error — please see your administrator or try again later."

## Pointers

- See the `pnpm-workspace` skill for workspace structure and conventions.
