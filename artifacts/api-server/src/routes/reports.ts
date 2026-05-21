import { Router, type IRouter } from "express";
import { sql, desc, eq, and } from "drizzle-orm";
import {
  db,
  monthlySummaryTable,
  merchantsTable,
} from "@workspace/db";
import { parseFilters, whereOf } from "../lib/filters";

const router: IRouter = Router();
const m = monthlySummaryTable;
const UNAVAILABLE_MSG =
  "There was an error — please see your administrator or try again later.";

function unavailable(_req: unknown, res: { status: (n: number) => { json: (b: unknown) => void } }): void {
  res.status(501).json({ error: UNAVAILABLE_MSG, code: "DATA_UNAVAILABLE" });
}

router.get("/reports/reserves", (_req, res): void => {
  res.status(501).json({ error: UNAVAILABLE_MSG, code: "DATA_UNAVAILABLE" });
});
router.get("/reports/payouts", (_req, res): void => {
  res.status(501).json({ error: UNAVAILABLE_MSG, code: "DATA_UNAVAILABLE" });
});
router.get("/reports/transactions", (_req, res): void => {
  res.status(501).json({ error: UNAVAILABLE_MSG, code: "DATA_UNAVAILABLE" });
});

router.get("/reports/chargebacks", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const [tot] = await db
    .select({
      cbSales: sql<number>`coalesce(sum(${m.cbSales}), 0)`,
      cbTrans: sql<number>`coalesce(sum(${m.cbTrans}), 0)`,
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      totalTrans: sql<number>`coalesce(sum(${m.totalTrans}), 0)`,
      chargebackCost: sql<number>`coalesce(sum(${m.expChargebacks}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`);
  const trend = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      cbSales: sql<number>`coalesce(sum(${m.cbSales}), 0)`,
      cbTrans: sql<number>`coalesce(sum(${m.cbTrans}), 0)`,
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      totalTrans: sql<number>`coalesce(sum(${m.totalTrans}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);
  const offenders = await db
    .select({
      merchantKey: m.merchantKey,
      dba: merchantsTable.merchantDba,
      bank: m.bank,
      cbSales: sql<number>`coalesce(sum(${m.cbSales}), 0)`,
      cbTrans: sql<number>`coalesce(sum(${m.cbTrans}), 0)`,
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      totalTrans: sql<number>`coalesce(sum(${m.totalTrans}), 0)`,
    })
    .from(m)
    .innerJoin(merchantsTable, eq(merchantsTable.merchantKey, m.merchantKey))
    .where(where ?? sql`true`)
    .groupBy(m.merchantKey, merchantsTable.merchantDba, m.bank)
    .having(sql`coalesce(sum(${m.cbTrans}), 0) > 0`)
    .orderBy(desc(sql`coalesce(sum(${m.cbSales}), 0)`))
    .limit(25);
  res.json({
    totals: {
      cbSales: Number(tot?.cbSales ?? 0),
      cbTrans: Number(tot?.cbTrans ?? 0),
      cbCost: Number(tot?.chargebackCost ?? 0),
      amountRatio:
        Number(tot?.totalSales ?? 0) > 0
          ? Number(tot?.cbSales ?? 0) / Number(tot?.totalSales ?? 0)
          : 0,
      countRatio:
        Number(tot?.totalTrans ?? 0) > 0
          ? Number(tot?.cbTrans ?? 0) / Number(tot?.totalTrans ?? 0)
          : 0,
    },
    trend: trend.map((t) => ({
      period: t.period,
      isProjected: Boolean(t.isProjected),
      cbSales: Number(t.cbSales),
      cbTrans: Number(t.cbTrans),
      amountRatio:
        Number(t.totalSales) > 0 ? Number(t.cbSales) / Number(t.totalSales) : 0,
      countRatio:
        Number(t.totalTrans) > 0 ? Number(t.cbTrans) / Number(t.totalTrans) : 0,
    })),
    topOffenders: offenders.map((o) => {
      const countRatio =
        Number(o.totalTrans) > 0 ? Number(o.cbTrans) / Number(o.totalTrans) : 0;
      return {
        merchantKey: o.merchantKey,
        merchantDba: o.dba,
        bank: o.bank,
        cbSales: Number(o.cbSales),
        cbTrans: Number(o.cbTrans),
        countRatio,
        flagged: countRatio > 0.009,
      };
    }),
  });
});

router.get("/reports/attrition", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const granularity =
    (req.query["granularity"] as string | undefined) === "year"
      ? "year"
      : "month";

  const merchantsAll = await db
    .select({
      merchantKey: merchantsTable.merchantKey,
      bank: merchantsTable.bank,
      firstPeriod: merchantsTable.firstPeriod,
      lastPeriod: merchantsTable.lastPeriod,
      dateClosed: merchantsTable.dateClosed,
    })
    .from(merchantsTable)
    .where(f.bank ? eq(merchantsTable.bank, f.bank) : sql`true`);

  const allPeriods = await db
    .selectDistinct({ period: m.period })
    .from(m)
    .orderBy(m.period);

  const buckets = new Map<
    string,
    { boarded: number; closed: number; active: number; churned: number }
  >();
  for (const p of allPeriods.map((r) => r.period)) {
    const key = granularity === "year" ? p.slice(0, 4) : p;
    if (!buckets.has(key))
      buckets.set(key, { boarded: 0, closed: 0, active: 0, churned: 0 });
  }
  for (const mer of merchantsAll) {
    if (mer.firstPeriod) {
      const k =
        granularity === "year"
          ? mer.firstPeriod.slice(0, 4)
          : mer.firstPeriod;
      const b = buckets.get(k);
      if (b) b.boarded += 1;
    }
    if (mer.dateClosed && mer.lastPeriod) {
      const k =
        granularity === "year"
          ? mer.lastPeriod.slice(0, 4)
          : mer.lastPeriod;
      const b = buckets.get(k);
      if (b) {
        b.closed += 1;
        b.churned += 1;
      }
    }
  }
  // Active = distinct merchants with monthly_summary rows in bucket
  const activeRows = await db
    .select({
      period: m.period,
      active: sql<number>`count(distinct ${m.merchantKey})`,
    })
    .from(m)
    .where(f.bank ? eq(m.bank, f.bank) : sql`true`)
    .groupBy(m.period);
  for (const r of activeRows) {
    const k = granularity === "year" ? r.period.slice(0, 4) : r.period;
    const b = buckets.get(k);
    if (b) b.active = Math.max(b.active, Number(r.active));
  }
  const series = [...buckets.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([period, v]) => ({
      period,
      boarded: v.boarded,
      closed: v.closed,
      active: v.active,
      retentionPct:
        v.active + v.closed > 0 ? v.active / (v.active + v.closed) : 1,
    }));
  res.json({
    granularity,
    totals: {
      totalMerchants: merchantsAll.length,
      closed: merchantsAll.filter((x) => x.dateClosed).length,
      active: merchantsAll.filter((x) => !x.dateClosed).length,
    },
    series,
  });
});

router.get("/reports/residual-pl", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const [tot] = await db
    .select({
      revTotal: sql<number>`coalesce(sum(${m.revTotal}), 0)`,
      expTotal: sql<number>`coalesce(sum(${m.expTotal}), 0)`,
      revInterchange: sql<number>`coalesce(sum(${m.revInterchange}), 0)`,
      revCardBrand: sql<number>`coalesce(sum(${m.revCardBrand}), 0)`,
      revDiscount: sql<number>`coalesce(sum(${m.revDiscount}), 0)`,
      revAuths: sql<number>`coalesce(sum(${m.revAuths}), 0)`,
      revBatches: sql<number>`coalesce(sum(${m.revBatches}), 0)`,
      revAvs: sql<number>`coalesce(sum(${m.revAvs}), 0)`,
      revPci: sql<number>`coalesce(sum(${m.revPci}), 0)`,
      revMoMin: sql<number>`coalesce(sum(${m.revMoMin}), 0)`,
      revOther: sql<number>`coalesce(sum(${m.revOther}), 0)`,
      expInterchange: sql<number>`coalesce(sum(${m.expInterchange}), 0)`,
      expCardBrand: sql<number>`coalesce(sum(${m.expCardBrand}), 0)`,
      expProcessor: sql<number>`coalesce(sum(${m.expProcessor}), 0)`,
      expChargebacks: sql<number>`coalesce(sum(${m.expChargebacks}), 0)`,
      netResidual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`);

  const monthly = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      revTotal: sql<number>`coalesce(sum(${m.revTotal}), 0)`,
      expTotal: sql<number>`coalesce(sum(${m.expTotal}), 0)`,
      netResidual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);

  const t = tot!;
  const netRevenue = Number(t.revTotal) - Number(t.expTotal);
  res.json({
    waterfall: [
      { label: "Gross Revenue", value: Number(t.revTotal) },
      { label: "Interchange Cost", value: -Number(t.expInterchange) },
      { label: "Card Brand Cost", value: -Number(t.expCardBrand) },
      { label: "Processor Cost", value: -Number(t.expProcessor) },
      { label: "Chargeback Cost", value: -Number(t.expChargebacks) },
      { label: "Other Cost", value: -(Number(t.expTotal) - Number(t.expInterchange) - Number(t.expCardBrand) - Number(t.expProcessor) - Number(t.expChargebacks)) },
      { label: "Net Revenue", value: netRevenue },
      { label: "Partner Share", value: -(netRevenue - Number(t.netResidual)) },
      { label: "Net Residual", value: Number(t.netResidual) },
    ],
    revenueByLine: [
      { line: "Interchange", amount: Number(t.revInterchange) },
      { line: "Card Brand", amount: Number(t.revCardBrand) },
      { line: "Discount", amount: Number(t.revDiscount) },
      { line: "Authorization", amount: Number(t.revAuths) },
      { line: "Batches", amount: Number(t.revBatches) },
      { line: "AVS", amount: Number(t.revAvs) },
      { line: "PCI", amount: Number(t.revPci) },
      { line: "Monthly Minimum", amount: Number(t.revMoMin) },
      { line: "Other", amount: Number(t.revOther) },
    ],
    monthly: monthly.map((r) => ({
      period: r.period,
      isProjected: Boolean(r.isProjected),
      revTotal: Number(r.revTotal),
      expTotal: Number(r.expTotal),
      netRevenue: Number(r.revTotal) - Number(r.expTotal),
      netResidual: Number(r.netResidual),
    })),
  });
});

router.get("/reports/interchange", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const monthly = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      interchange: sql<number>`coalesce(sum(${m.expInterchange}), 0)`,
      cardBrand: sql<number>`coalesce(sum(${m.expCardBrand}), 0)`,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);
  res.json({
    monthly: monthly.map((r) => ({
      period: r.period,
      isProjected: Boolean(r.isProjected),
      interchange: Number(r.interchange),
      cardBrand: Number(r.cardBrand),
      interchangeBps:
        Number(r.volume) > 0 ? (Number(r.interchange) / Number(r.volume)) * 10000 : 0,
      cardBrandBps:
        Number(r.volume) > 0 ? (Number(r.cardBrand) / Number(r.volume)) * 10000 : 0,
      volume: Number(r.volume),
    })),
  });
});

router.get("/reports/fee-income", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const [t] = await db
    .select({
      auths: sql<number>`coalesce(sum(${m.revAuths}), 0)`,
      batches: sql<number>`coalesce(sum(${m.revBatches}), 0)`,
      avs: sql<number>`coalesce(sum(${m.revAvs}), 0)`,
      pci: sql<number>`coalesce(sum(${m.revPci}), 0)`,
      moMin: sql<number>`coalesce(sum(${m.revMoMin}), 0)`,
      discount: sql<number>`coalesce(sum(${m.revDiscount}), 0)`,
      other: sql<number>`coalesce(sum(${m.revOther}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`);
  const items = [
    { feeType: "Discount", amount: Number(t?.discount ?? 0) },
    { feeType: "Authorization", amount: Number(t?.auths ?? 0) },
    { feeType: "Batches", amount: Number(t?.batches ?? 0) },
    { feeType: "AVS", amount: Number(t?.avs ?? 0) },
    { feeType: "PCI", amount: Number(t?.pci ?? 0) },
    { feeType: "Monthly Minimum", amount: Number(t?.moMin ?? 0) },
    { feeType: "Other", amount: Number(t?.other ?? 0) },
  ];
  const total = items.reduce((s, x) => s + x.amount, 0);
  res.json({
    items: items.map((i) => ({
      ...i,
      pct: total > 0 ? i.amount / total : 0,
    })),
  });
});

router.get("/reports/disputes", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const monthly = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      amexDispute: sql<number>`coalesce(sum(${m.amexDispute}), 0)`,
      amexRetrievals: sql<number>`coalesce(sum(${m.amexRetrievals}), 0)`,
      discoverDispute: sql<number>`coalesce(sum(${m.discoverDispute}), 0)`,
      discoverRetrievals: sql<number>`coalesce(sum(${m.discoverRetrievals}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);
  res.json({
    monthly: monthly.map((r) => ({
      period: r.period,
      isProjected: Boolean(r.isProjected),
      amexDispute: Number(r.amexDispute),
      amexRetrievals: Number(r.amexRetrievals),
      discoverDispute: Number(r.discoverDispute),
      discoverRetrievals: Number(r.discoverRetrievals),
    })),
  });
});

router.get("/reports/refunds", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const monthly = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      returnSales: sql<number>`coalesce(sum(${m.bankcardReturnSales}), 0)`,
      returnTrans: sql<number>`coalesce(sum(${m.bankcardReturnTrans}), 0)`,
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);
  res.json({
    monthly: monthly.map((r) => ({
      period: r.period,
      isProjected: Boolean(r.isProjected),
      returnSales: Number(r.returnSales),
      returnTrans: Number(r.returnTrans),
      returnRate:
        Number(r.totalSales) > 0
          ? Number(r.returnSales) / Number(r.totalSales)
          : 0,
    })),
  });
});

router.get("/reports/pin-debit", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const monthly = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      pinSales: sql<number>`coalesce(sum(${m.pinDebitSales}), 0)`,
      pinTrans: sql<number>`coalesce(sum(${m.pinDebitTrans}), 0)`,
      pinInterchange: sql<number>`coalesce(sum(${m.pinDebitInterchange}), 0)`,
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);
  res.json({
    monthly: monthly.map((r) => ({
      period: r.period,
      isProjected: Boolean(r.isProjected),
      pinSales: Number(r.pinSales),
      pinTrans: Number(r.pinTrans),
      pinInterchange: Number(r.pinInterchange),
      pinShare:
        Number(r.totalSales) > 0
          ? Number(r.pinSales) / Number(r.totalSales)
          : 0,
    })),
  });
});

router.get("/reports/processing-volume", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const monthly = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      totalTrans: sql<number>`coalesce(sum(${m.totalTrans}), 0)`,
      activeMerchants: sql<number>`count(distinct ${m.merchantKey})`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);
  res.json({
    monthly: monthly.map((r) => ({
      period: r.period,
      isProjected: Boolean(r.isProjected),
      totalSales: Number(r.totalSales),
      totalTrans: Number(r.totalTrans),
      avgTicket:
        Number(r.totalTrans) > 0
          ? Number(r.totalSales) / Number(r.totalTrans)
          : 0,
      activeMerchants: Number(r.activeMerchants),
    })),
  });
});

router.get("/reports/profitability", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const byBank = await db
    .select({
      bank: m.bank,
      revTotal: sql<number>`coalesce(sum(${m.revTotal}), 0)`,
      expTotal: sql<number>`coalesce(sum(${m.expTotal}), 0)`,
      netResidual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.bank)
    .orderBy(desc(sql`coalesce(sum(${m.netResidual}), 0)`));
  const topMerchants = await db
    .select({
      merchantKey: m.merchantKey,
      dba: merchantsTable.merchantDba,
      bank: m.bank,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      revTotal: sql<number>`coalesce(sum(${m.revTotal}), 0)`,
    })
    .from(m)
    .innerJoin(merchantsTable, eq(merchantsTable.merchantKey, m.merchantKey))
    .where(where ?? sql`true`)
    .groupBy(m.merchantKey, merchantsTable.merchantDba, m.bank)
    .orderBy(desc(sql`coalesce(sum(${m.netResidual}), 0)`))
    .limit(25);
  res.json({
    byBank: byBank.map((b) => ({
      bank: b.bank,
      revTotal: Number(b.revTotal),
      expTotal: Number(b.expTotal),
      netRevenue: Number(b.revTotal) - Number(b.expTotal),
      netResidual: Number(b.netResidual),
      margin:
        Number(b.revTotal) > 0
          ? Number(b.netResidual) / Number(b.revTotal)
          : 0,
    })),
    topMerchants: topMerchants.map((mer) => ({
      merchantKey: mer.merchantKey,
      merchantDba: mer.dba,
      bank: mer.bank,
      residual: Number(mer.residual),
      volume: Number(mer.volume),
      margin:
        Number(mer.revTotal) > 0
          ? Number(mer.residual) / Number(mer.revTotal)
          : 0,
    })),
  });
});

router.get("/reports/top-concentration", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const n = Math.min(
    Math.max(parseInt(String(req.query["n"] ?? "10"), 10) || 10, 1),
    100,
  );
  const all = await db
    .select({
      merchantKey: m.merchantKey,
      dba: merchantsTable.merchantDba,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
    })
    .from(m)
    .innerJoin(merchantsTable, eq(merchantsTable.merchantKey, m.merchantKey))
    .where(where ?? sql`true`)
    .groupBy(m.merchantKey, merchantsTable.merchantDba)
    .orderBy(desc(sql`coalesce(sum(${m.totalSales}), 0)`));
  const total = all.reduce((s, x) => s + Number(x.volume), 0);
  const top = all.slice(0, n);
  const topVolume = top.reduce((s, x) => s + Number(x.volume), 0);
  const hhi = all.reduce((s, x) => {
    const share = total > 0 ? (Number(x.volume) / total) * 100 : 0;
    return s + share * share;
  }, 0);
  res.json({
    n,
    totalMerchants: all.length,
    totalVolume: total,
    topVolume,
    concentrationPct: total > 0 ? topVolume / total : 0,
    hhi,
    items: top.map((x) => ({
      merchantKey: x.merchantKey,
      merchantDba: x.dba,
      volume: Number(x.volume),
      share: total > 0 ? Number(x.volume) / total : 0,
    })),
  });
});

router.get("/reports/industry", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const rows = await db
    .select({
      sicCode: merchantsTable.sicCode,
      sicLabel: merchantsTable.sicLabel,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
      merchants: sql<number>`count(distinct ${m.merchantKey})`,
    })
    .from(m)
    .innerJoin(merchantsTable, eq(merchantsTable.merchantKey, m.merchantKey))
    .where(where ?? sql`true`)
    .groupBy(merchantsTable.sicCode, merchantsTable.sicLabel)
    .orderBy(desc(sql`coalesce(sum(${m.totalSales}), 0)`));
  res.json(
    rows.map((r) => ({
      sicCode: r.sicCode ?? "—",
      sicLabel: r.sicLabel ?? "—",
      volume: Number(r.volume),
      residual: Number(r.residual),
      merchants: Number(r.merchants),
    })),
  );
});

router.get("/reports/geography", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const rows = await db
    .select({
      state: merchantsTable.state,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
      merchants: sql<number>`count(distinct ${m.merchantKey})`,
    })
    .from(m)
    .innerJoin(merchantsTable, eq(merchantsTable.merchantKey, m.merchantKey))
    .where(where ?? sql`true`)
    .groupBy(merchantsTable.state)
    .orderBy(desc(sql`coalesce(sum(${m.totalSales}), 0)`));
  res.json({
    items: rows.map((r) => ({
      state: r.state ?? "—",
      volume: Number(r.volume),
      residual: Number(r.residual),
      merchants: Number(r.merchants),
    })),
  });
});

router.get("/reports/high-risk", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const baseWhere = where
    ? and(where, sql`${merchantsTable.highRiskCategory} is not null`)
    : sql`${merchantsTable.highRiskCategory} is not null`;
  const byCategory = await db
    .select({
      category: merchantsTable.highRiskCategory,
      merchants: sql<number>`count(distinct ${m.merchantKey})`,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
      cbSales: sql<number>`coalesce(sum(${m.cbSales}), 0)`,
    })
    .from(m)
    .innerJoin(merchantsTable, eq(merchantsTable.merchantKey, m.merchantKey))
    .where(baseWhere)
    .groupBy(merchantsTable.highRiskCategory)
    .orderBy(desc(sql`coalesce(sum(${m.totalSales}), 0)`));
  res.json({
    categories: byCategory.map((c) => ({
      category: c.category ?? "Unknown",
      merchants: Number(c.merchants),
      volume: Number(c.volume),
      residual: Number(c.residual),
      chargebackAmount: Number(c.cbSales),
    })),
  });
});

router.get("/reports/cohort", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const cohorts = await db
    .select({
      cohort: sql<string>`substring(${merchantsTable.firstPeriod}, 1, 7)`,
      merchantKey: merchantsTable.merchantKey,
    })
    .from(merchantsTable)
    .where(f.bank ? eq(merchantsTable.bank, f.bank) : sql`true`);
  const byCohort = new Map<string, string[]>();
  for (const c of cohorts) {
    const k = c.cohort ?? "unknown";
    if (!byCohort.has(k)) byCohort.set(k, []);
    byCohort.get(k)!.push(c.merchantKey);
  }
  const activity = await db
    .select({
      merchantKey: m.merchantKey,
      period: m.period,
    })
    .from(m)
    .where(f.bank ? eq(m.bank, f.bank) : sql`true`);
  const activeByMerchant = new Map<string, Set<string>>();
  for (const a of activity) {
    if (!activeByMerchant.has(a.merchantKey))
      activeByMerchant.set(a.merchantKey, new Set());
    activeByMerchant.get(a.merchantKey)!.add(a.period);
  }
  const periods = [...new Set(activity.map((a) => a.period))].sort();
  const result = [...byCohort.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .filter(([k]) => k !== "unknown" && k.length === 7)
    .slice(-18) // last 18 cohorts
    .map(([cohortKey, keys]) => {
      const startIdx = periods.indexOf(cohortKey);
      if (startIdx < 0) return null;
      const retention: { monthIndex: number; active: number; pct: number }[] = [];
      for (let i = 0; i < Math.min(24, periods.length - startIdx); i++) {
        const p = periods[startIdx + i]!;
        let active = 0;
        for (const k of keys)
          if (activeByMerchant.get(k)?.has(p)) active += 1;
        retention.push({
          monthIndex: i,
          active,
          pct: keys.length > 0 ? active / keys.length : 0,
        });
      }
      return { cohort: cohortKey, size: keys.length, retention };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  res.json({ cohorts: result });
});

router.get("/reports/authorization", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const monthly = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      dial: sql<number>`coalesce(sum(${m.expAuthDial}), 0)`,
      ip: sql<number>`coalesce(sum(${m.expAuthIp}), 0)`,
      ssl: sql<number>`coalesce(sum(${m.expAuthSsl}), 0)`,
      voice: sql<number>`coalesce(sum(${m.expAuthVoice}), 0)`,
      trans: sql<number>`coalesce(sum(${m.totalTrans}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);
  res.json({
    monthly: monthly.map((r) => ({
      period: r.period,
      isProjected: Boolean(r.isProjected),
      dial: Number(r.dial),
      ip: Number(r.ip),
      ssl: Number(r.ssl),
      voice: Number(r.voice),
      totalCost:
        Number(r.dial) + Number(r.ip) + Number(r.ssl) + Number(r.voice),
      trans: Number(r.trans),
    })),
    approvalDeclineAvailable: false,
    approvalDeclineMessage: UNAVAILABLE_MSG,
  });
});

router.get("/reports/settlement", async (req, res): Promise<void> => {
  const f = parseFilters(req.query as Record<string, unknown>);
  const where = whereOf(f);
  const monthly = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      settlement: sql<number>`coalesce(sum(${m.expSettlement}), 0)`,
      batches: sql<number>`coalesce(sum(${m.expBatches}), 0)`,
      trans: sql<number>`coalesce(sum(${m.totalTrans}), 0)`,
    })
    .from(m)
    .where(where ?? sql`true`)
    .groupBy(m.period)
    .orderBy(m.period);
  res.json({
    monthly: monthly.map((r) => ({
      period: r.period,
      isProjected: Boolean(r.isProjected),
      settlement: Number(r.settlement),
      batches: Number(r.batches),
      trans: Number(r.trans),
    })),
    dailyFundingAvailable: false,
    dailyFundingMessage: UNAVAILABLE_MSG,
  });
});

export default router;
