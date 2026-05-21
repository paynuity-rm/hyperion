import { and, gte, lte, eq, sql, type SQL } from "drizzle-orm";
import { monthlySummaryTable } from "@workspace/db";

export type GlobalFilters = {
  from?: string;
  to?: string;
  bank?: string;
  processor?: string;
  actualsOnly?: boolean;
};

export function parseFilters(q: Record<string, unknown>): GlobalFilters {
  const get = (k: string): string | undefined => {
    const v = q[k];
    if (typeof v === "string" && v.length > 0) return v;
    return undefined;
  };
  return {
    from: get("from"),
    to: get("to"),
    bank: get("bank"),
    processor: get("processor"),
    actualsOnly: q["actualsOnly"] === "true" || q["actualsOnly"] === true,
  };
}

export function filterConditions(f: GlobalFilters): SQL<unknown>[] {
  const conds: SQL<unknown>[] = [];
  if (f.from) conds.push(gte(monthlySummaryTable.period, f.from));
  if (f.to) conds.push(lte(monthlySummaryTable.period, f.to));
  if (f.bank) conds.push(eq(monthlySummaryTable.bank, f.bank));
  if (f.processor) conds.push(eq(monthlySummaryTable.processor, f.processor));
  // is_projected was removed from the real Paynuity schema; actualsOnly is a no-op.
  void f.actualsOnly;
  return conds;
}

export function whereOf(f: GlobalFilters): SQL<unknown> | undefined {
  const conds = filterConditions(f);
  if (conds.length === 0) return undefined;
  return and(...conds);
}

export const num = (v: unknown): number => Number(v ?? 0);
export const sumSql = (col: SQL.Aliased<number> | unknown) =>
  sql<number>`coalesce(sum(${col as SQL}), 0)`;
