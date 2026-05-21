import { Router, type IRouter } from "express";
import { sql, desc } from "drizzle-orm";
import { and, eq, gte, lte } from "drizzle-orm";
import {
  db,
  monthlySummaryTable,
  merchantsTable,
  bankMonthlySummaryTable,
} from "@workspace/db";
import { parseFilters, whereOf } from "../lib/filters";

const router: IRouter = Router();

const m = monthlySummaryTable;

function kpi(value: number, deltaPct: number | null = null) {
  return { value, deltaPct };
}

router.get("/portfolio/overview", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const [agg] = await db
    .select({
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      totalTrans: sql<number>`coalesce(sum(${m.totalTrans}), 0)`,
      revTotal: sql<number>`coalesce(sum(${m.revTotal}), 0)`,
      expTotal: sql<number>`coalesce(sum(${m.expTotal}), 0)`,
      netResidual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
      cbSales: sql<number>`coalesce(sum(${m.cbSales}), 0)`,
      cbTrans: sql<number>`coalesce(sum(${m.cbTrans}), 0)`,
      activeMerchants: sql<number>`count(distinct ${m.merchantKey})`,
    })
    .from(m)
    .where(where ?? sql`true`);

  const totalSales = Number(agg?.totalSales ?? 0);
  const totalTrans = Number(agg?.totalTrans ?? 0);
  const revTotal = Number(agg?.revTotal ?? 0);
  const expTotal = Number(agg?.expTotal ?? 0);
  const netResidual = Number(agg?.netResidual ?? 0);
  const cbSales = Number(agg?.cbSales ?? 0);
  const cbTrans = Number(agg?.cbTrans ?? 0);
  const activeMerchants = Number(agg?.activeMerchants ?? 0);

  const byBank = await db
    .select({
      bank: m.bank,
      netResidual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.bank)
    .orderBy(desc(sql`coalesce(sum(${m.netResidual}), 0)`));

  res.json({
    totalVolume: kpi(totalSales),
    totalTransactions: kpi(totalTrans),
    totalIncome: kpi(revTotal),
    totalExpense: kpi(expTotal),
    netResidual: kpi(netResidual),
    activeMerchants: kpi(activeMerchants),
    avgRevSharePct: kpi(revTotal > 0 ? (netResidual / revTotal) * 100 : 0),
    chargebackRatio: kpi(
      totalSales > 0 ? (cbSales / totalSales) * 100 : 0,
    ),
    netResidualByBank: byBank.map((b) => ({
      key: b.bank,
      label: b.bank,
      value: Number(b.netResidual),
    })),
  });
  void cbTrans;
});

router.get("/portfolio/trends", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const rows = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`false`,
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      totalTrans: sql<number>`coalesce(sum(${m.totalTrans}), 0)`,
      revTotal: sql<number>`coalesce(sum(${m.revTotal}), 0)`,
      expTotal: sql<number>`coalesce(sum(${m.expTotal}), 0)`,
      netResidual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);
  res.json(
    rows.map((r) => ({
      period: r.period,
      isProjected: Boolean(r.isProjected),
      volume: Number(r.totalSales),
      transactions: Number(r.totalTrans),
      income: Number(r.revTotal),
      expense: Number(r.expTotal),
      netResidual: Number(r.netResidual),
    })),
  );
});

router.get("/portfolio/cost-breakdown", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const [agg] = await db
    .select({
      interchange: sql<number>`coalesce(sum(${m.expInterchange}), 0)`,
      cardBrand: sql<number>`coalesce(sum(${m.expCardBrand}), 0)`,
      processor: sql<number>`coalesce(sum(${m.expAuthDial} + ${m.expAuthIp} + ${m.expAuthSsl} + ${m.expAuthVoice} + ${m.expSettlement} + ${m.expBatches}), 0)`,
      chargebacks: sql<number>`coalesce(sum(${m.expChargebacks}), 0)`,
      batches: sql<number>`coalesce(sum(${m.expBatches}), 0)`,
      auth: sql<number>`coalesce(sum(${m.expAuthDial} + ${m.expAuthIp} + ${m.expAuthSsl} + ${m.expAuthVoice}), 0)`,
      settlement: sql<number>`coalesce(sum(${m.expSettlement}), 0)`,
      pci: sql<number>`coalesce(sum(${m.expPci}), 0)`,
      other: sql<number>`coalesce(sum(coalesce(${m.expMerchServ},0) + coalesce(${m.expRegulatory},0)), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`);
  const out = [
    { category: "Interchange", amount: Number(agg?.interchange ?? 0) },
    { category: "Card Brand Assessments", amount: Number(agg?.cardBrand ?? 0) },
    { category: "Processor Fees", amount: Number(agg?.processor ?? 0) },
    { category: "Chargebacks", amount: Number(agg?.chargebacks ?? 0) },
    { category: "Authorization", amount: Number(agg?.auth ?? 0) },
    { category: "Settlement", amount: Number(agg?.settlement ?? 0) },
    { category: "Batches", amount: Number(agg?.batches ?? 0) },
    { category: "PCI", amount: Number(agg?.pci ?? 0) },
    { category: "Other", amount: Number(agg?.other ?? 0) },
  ];
  const total = out.reduce((s, x) => s + x.amount, 0);
  res.json(
    out.map((x) => ({
      ...x,
      pct: total > 0 ? (x.amount / total) * 100 : 0,
    })),
  );
});

router.get("/portfolio/card-brand-split", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const b = bankMonthlySummaryTable;
  const conds = [];
  if (f.from) conds.push(gte(b.period, f.from));
  if (f.to) conds.push(lte(b.period, f.to));
  if (f.bank) conds.push(eq(b.bank, f.bank));
  const where = conds.length > 0 ? and(...conds) : undefined;
  const [agg] = await db
    .select({
      visa: sql<number>`coalesce(sum(${b.visaFeesEst}), 0)`,
      mc: sql<number>`coalesce(sum(${b.mcFeesEst}), 0)`,
      discover: sql<number>`coalesce(sum(${b.discoverFeesEst}), 0)`,
      amex: sql<number>`coalesce(sum(${b.amexFeesEst}), 0)`,
    })
    .from(b)
    .where(where ?? sql`true`);
  const items = [
    { brand: "Visa", estAmount: Number(agg?.visa ?? 0) },
    { brand: "Mastercard", estAmount: Number(agg?.mc ?? 0) },
    { brand: "Discover", estAmount: Number(agg?.discover ?? 0) },
    { brand: "American Express", estAmount: Number(agg?.amex ?? 0) },
  ];
  const total = items.reduce((s, x) => s + x.estAmount, 0);
  res.json(
    items.map((x) => ({
      ...x,
      pct: total > 0 ? (x.estAmount / total) * 100 : 0,
    })),
  );
});

router.get("/portfolio/top-merchants", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const by =
    (req.query["by"] as string | undefined) === "residual"
      ? "residual"
      : "volume";
  const limit = Math.min(
    Math.max(parseInt(String(req.query["limit"] ?? "10"), 10) || 10, 1),
    50,
  );
  const rows = await db
    .select({
      merchantKey: m.merchantKey,
      bank: m.bank,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.merchantKey, m.bank)
    .orderBy(
      by === "residual"
        ? desc(sql`coalesce(sum(${m.netResidual}), 0)`)
        : desc(sql`coalesce(sum(${m.totalSales}), 0)`),
    )
    .limit(limit);

  const keys = rows.map((r) => r.merchantKey);
  const merchInfo = keys.length
    ? await db
        .select({
          merchantKey: merchantsTable.merchantKey,
          dba: merchantsTable.merchantDba,
        })
        .from(merchantsTable)
        .where(sql`${merchantsTable.merchantKey} = ANY(${sql.raw(`ARRAY[${keys.map((k) => `'${String(k).replace(/'/g, "''")}'`).join(",")}]::text[]`)})`)
    : [];
  const info = new Map(merchInfo.map((r) => [String(r.merchantKey), r]));
  res.json(
    rows.map((r) => ({
      merchantKey: String(r.merchantKey),
      bank: r.bank,
      dba: info.get(String(r.merchantKey))?.dba ?? String(r.merchantKey),
      value: by === "residual" ? Number(r.residual) : Number(r.volume),
      secondary: by === "residual" ? Number(r.volume) : Number(r.residual),
    })),
  );
});

router.get("/portfolio/volume-by-processor", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const rows = await db
    .select({
      processor: m.processor,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.processor)
    .orderBy(desc(sql`coalesce(sum(${m.totalSales}), 0)`));
  res.json(
    rows.map((r) => ({
      key: r.processor,
      label: r.processor,
      value: Number(r.volume),
      secondary: Number(r.residual),
    })),
  );
});

router.get("/portfolio/volume-by-sic", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const rows = await db
    .select({
      sicCode: merchantsTable.sicCode,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(m)
    .innerJoin(merchantsTable, sql`${m.merchantKey} = ${merchantsTable.merchantKey}`)
    .where(where ?? sql`true`)
    .groupBy(merchantsTable.sicCode)
    .orderBy(desc(sql`coalesce(sum(${m.totalSales}), 0)`))
    .limit(20);
  res.json(
    rows.map((r) => ({
      key: r.sicCode ?? "—",
      label: r.sicCode ?? "—",
      value: Number(r.volume),
      secondary: Number(r.residual),
    })),
  );
});

export default router;
