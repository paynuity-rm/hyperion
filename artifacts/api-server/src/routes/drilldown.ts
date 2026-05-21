import { Router, type IRouter } from "express";
import { sql, and, eq, desc, asc, ilike, or, type SQL } from "drizzle-orm";
import {
  db,
  banksTable,
  associationsTable,
  merchantsTable,
  monthlySummaryTable,
} from "@workspace/db";

const router: IRouter = Router();
const m = monthlySummaryTable;

router.get("/banks", async (_req, res): Promise<void> => {
  const banks = await db.select().from(banksTable).orderBy(banksTable.bankName);
  const stats = await db
    .select({
      bank: m.bank,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
      activeMerchants: sql<number>`count(distinct ${m.merchantKey})`,
      lastPeriod: sql<string | null>`max(${m.period})`,
    })
    .from(m)
    .groupBy(m.bank);
  const byBank = new Map(stats.map((s) => [s.bank, s]));
  res.json(
    banks.map((b) => {
      const s = byBank.get(b.bankName);
      return {
        bankName: b.bankName,
        bin: b.bin,
        associationPrefix: b.associationPrefix,
        notes: b.notes,
        nMerchants: Number(s?.activeMerchants ?? b.nMerchants),
        volume: Number(s?.volume ?? 0),
        residual: Number(s?.residual ?? 0),
        lastPeriod: s?.lastPeriod ?? null,
      };
    }),
  );
});

router.get("/banks/:bankName", async (req, res): Promise<void> => {
  const raw = req.params["bankName"];
  const bankName = Array.isArray(raw) ? raw[0] : raw;
  if (typeof bankName !== "string") {
    res.status(400).json({ error: "bankName required" });
    return;
  }
  const [bank] = await db
    .select()
    .from(banksTable)
    .where(eq(banksTable.bankName, bankName))
    .limit(1);
  if (!bank) {
    res.status(404).json({ error: "Bank not found" });
    return;
  }
  const trends = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      netResidual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
      revTotal: sql<number>`coalesce(sum(${m.revTotal}), 0)`,
      expTotal: sql<number>`coalesce(sum(${m.expTotal}), 0)`,
      activeMerchants: sql<number>`count(distinct ${m.merchantKey})`,
    })
    .from(m)
    .where(eq(m.bank, bankName))
    .groupBy(m.period)
    .orderBy(m.period);

  const assocs = await db
    .select({
      associationId: associationsTable.associationId,
      bin: associationsTable.bin,
      merchantCount: associationsTable.merchantCount,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(associationsTable)
    .leftJoin(
      m,
      sql`${m.associationId} = ${associationsTable.associationId}`,
    )
    .where(eq(associationsTable.bank, bankName))
    .groupBy(
      associationsTable.associationId,
      associationsTable.bin,
      associationsTable.merchantCount,
    )
    .orderBy(desc(sql`coalesce(sum(${m.totalSales}), 0)`));

  res.json({
    bankName: bank.bankName,
    bin: bank.bin,
    associationPrefix: bank.associationPrefix,
    notes: bank.notes,
    trends: trends.map((t) => ({
      period: t.period,
      isProjected: Boolean(t.isProjected),
      totalSales: Number(t.totalSales),
      netResidual: Number(t.netResidual),
      revTotal: Number(t.revTotal),
      expTotal: Number(t.expTotal),
      activeMerchants: Number(t.activeMerchants),
    })),
    associations: assocs.map((a) => ({
      associationId: a.associationId,
      bin: a.bin,
      merchantCount: a.merchantCount,
      volume: Number(a.volume),
      residual: Number(a.residual),
    })),
  });
});

router.get("/associations", async (req, res): Promise<void> => {
  const bankFilter =
    typeof req.query["bank"] === "string" ? req.query["bank"] : undefined;
  const baseQ = db
    .select({
      associationId: associationsTable.associationId,
      bank: associationsTable.bank,
      bin: associationsTable.bin,
      merchantCount: associationsTable.merchantCount,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(associationsTable)
    .leftJoin(m, sql`${m.associationId} = ${associationsTable.associationId}`)
    .groupBy(
      associationsTable.associationId,
      associationsTable.bank,
      associationsTable.bin,
      associationsTable.merchantCount,
    );
  const rows = await (bankFilter
    ? baseQ.where(eq(associationsTable.bank, bankFilter))
    : baseQ);
  rows.sort((a, b) => Number(b.volume) - Number(a.volume));
  res.json(
    rows.map((r) => ({
      associationId: r.associationId,
      bank: r.bank,
      bin: r.bin,
      merchantCount: r.merchantCount,
      volume: Number(r.volume),
      residual: Number(r.residual),
    })),
  );
});

router.get("/associations/:associationId", async (req, res): Promise<void> => {
  const raw = req.params["associationId"];
  const associationId = Array.isArray(raw) ? raw[0] : raw;
  if (typeof associationId !== "string") {
    res.status(400).json({ error: "associationId required" });
    return;
  }
  const [a] = await db
    .select()
    .from(associationsTable)
    .where(eq(associationsTable.associationId, associationId))
    .limit(1);
  if (!a) {
    res.status(404).json({ error: "Association not found" });
    return;
  }
  const trends = await db
    .select({
      period: m.period,
      isProjected: sql<boolean>`bool_or(${m.isProjected})`,
      totalSales: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      netResidual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
      activeMerchants: sql<number>`count(distinct ${m.merchantKey})`,
    })
    .from(m)
    .where(eq(m.associationId, associationId))
    .groupBy(m.period)
    .orderBy(m.period);

  const topMerchants = await db
    .select({
      merchantKey: merchantsTable.merchantKey,
      merchantDba: merchantsTable.merchantDba,
      state: merchantsTable.state,
      sicLabel: merchantsTable.sicLabel,
      volume: sql<number>`coalesce(sum(${m.totalSales}), 0)`,
      residual: sql<number>`coalesce(sum(${m.netResidual}), 0)`,
    })
    .from(merchantsTable)
    .leftJoin(m, sql`${m.merchantKey} = ${merchantsTable.merchantKey}`)
    .where(eq(merchantsTable.associationId, associationId))
    .groupBy(
      merchantsTable.merchantKey,
      merchantsTable.merchantDba,
      merchantsTable.state,
      merchantsTable.sicLabel,
    )
    .orderBy(desc(sql`coalesce(sum(${m.totalSales}), 0)`))
    .limit(25);

  res.json({
    associationId: a.associationId,
    bank: a.bank,
    bin: a.bin,
    merchantCount: a.merchantCount,
    trends: trends.map((t) => ({
      period: t.period,
      isProjected: Boolean(t.isProjected),
      totalSales: Number(t.totalSales),
      netResidual: Number(t.netResidual),
      activeMerchants: Number(t.activeMerchants),
    })),
    topMerchants: topMerchants.map((mer) => ({
      merchantKey: mer.merchantKey,
      merchantDba: mer.merchantDba,
      state: mer.state,
      sicLabel: mer.sicLabel,
      volume: Number(mer.volume),
      residual: Number(mer.residual),
    })),
  });
});

router.get("/merchants", async (req, res): Promise<void> => {
  const q = req.query as Record<string, string | undefined>;
  const pageSize = Math.min(
    Math.max(parseInt(q["pageSize"] ?? q["limit"] ?? "25", 10) || 25, 1),
    500,
  );
  const page = Math.max(parseInt(q["page"] ?? "1", 10) || 1, 1);
  const offset = (page - 1) * pageSize;
  const conds: SQL<unknown>[] = [];
  if (q["bank"]) conds.push(eq(merchantsTable.bank, q["bank"]));
  if (q["associationId"])
    conds.push(eq(merchantsTable.associationId, q["associationId"]));
  if (q["processor"]) conds.push(eq(merchantsTable.processor, q["processor"]));
  if (q["sicCode"]) conds.push(eq(merchantsTable.sicCode, q["sicCode"]));
  if (q["state"]) conds.push(eq(merchantsTable.state, q["state"]));
  if (q["highRisk"] === "true")
    conds.push(sql`${merchantsTable.highRiskCategory} is not null`);
  if (q["status"] === "active")
    conds.push(sql`${merchantsTable.dateClosed} is null`);
  if (q["status"] === "closed")
    conds.push(sql`${merchantsTable.dateClosed} is not null`);
  if (q["search"]) {
    const term = `%${q["search"]}%`;
    const orCond = or(
      ilike(merchantsTable.merchantDba, term),
      ilike(merchantsTable.merchantId, term),
      ilike(merchantsTable.merchantKey, term),
      ilike(merchantsTable.city, term),
    );
    if (orCond) conds.push(orCond);
  }
  const where = conds.length ? and(...conds) : undefined;
  const sortBy = q["sortBy"] ?? "lifetimeVolume";
  const sortDir = q["sortDir"] === "asc" ? asc : desc;
  const sortCol =
    sortBy === "lifetimeResidual"
      ? merchantsTable.lifetimeResidual
      : sortBy === "merchantDba"
        ? merchantsTable.merchantDba
        : sortBy === "state"
          ? merchantsTable.state
          : merchantsTable.lifetimeVolume;

  const baseList = db
    .select({
      merchantKey: merchantsTable.merchantKey,
      bank: merchantsTable.bank,
      associationId: merchantsTable.associationId,
      merchantId: merchantsTable.merchantId,
      merchantDba: merchantsTable.merchantDba,
      processor: merchantsTable.processor,
      sicCode: merchantsTable.sicCode,
      sicLabel: merchantsTable.sicLabel,
      highRiskCategory: merchantsTable.highRiskCategory,
      city: merchantsTable.city,
      state: merchantsTable.state,
      firstPeriod: merchantsTable.firstPeriod,
      lastPeriod: merchantsTable.lastPeriod,
      dateOpen: merchantsTable.dateOpen,
      dateClosed: merchantsTable.dateClosed,
      lifetimeVolume: merchantsTable.lifetimeVolume,
      lifetimeResidual: merchantsTable.lifetimeResidual,
    })
    .from(merchantsTable);
  const rowsQ = (where ? baseList.where(where) : baseList)
    .orderBy(sortDir(sortCol))
    .limit(pageSize)
    .offset(offset);

  const baseCount = db
    .select({ count: sql<number>`count(*)::int` })
    .from(merchantsTable);
  const [countRow] = await (where ? baseCount.where(where) : baseCount);
  const rows = await rowsQ;
  res.json({
    items: rows.map((r) => ({
      merchantKey: r.merchantKey,
      merchantId: r.merchantId,
      dba: r.merchantDba,
      bank: r.bank,
      bin: "",
      processor: r.processor,
      associationId: r.associationId,
      sicCode: r.sicCode,
      highRiskCategory: r.highRiskCategory,
      city: r.city,
      state: r.state,
      zip: null,
      dateOpen: r.dateOpen,
      dateClosed: r.dateClosed,
      firstPeriod: r.firstPeriod,
      lastPeriod: r.lastPeriod,
      status: r.dateClosed ? "closed" : "open",
      lifetimeVolume: r.lifetimeVolume != null ? Number(r.lifetimeVolume) : null,
      lifetimeResidual: r.lifetimeResidual != null ? Number(r.lifetimeResidual) : null,
    })),
    page,
    pageSize,
    total: Number(countRow?.count ?? 0),
  });
});

router.get("/merchants/:merchantKey", async (req, res): Promise<void> => {
  const raw = req.params["merchantKey"];
  const merchantKey = Array.isArray(raw) ? raw[0] : raw;
  if (typeof merchantKey !== "string") {
    res.status(400).json({ error: "merchantKey required" });
    return;
  }
  const [merchant] = await db
    .select()
    .from(merchantsTable)
    .where(eq(merchantsTable.merchantKey, merchantKey))
    .limit(1);
  if (!merchant) {
    res.status(404).json({
      error: "There was an error — please see your administrator or try again later.",
    });
    return;
  }
  const monthly = await db
    .select()
    .from(m)
    .where(eq(m.merchantKey, merchantKey))
    .orderBy(m.period);
  res.json({
    merchant: {
      merchantKey: merchant.merchantKey,
      merchantId: merchant.merchantId,
      dba: merchant.merchantDba,
      bank: merchant.bank,
      bin: "",
      processor: merchant.processor,
      associationId: merchant.associationId,
      sicCode: merchant.sicCode,
      highRiskCategory: merchant.highRiskCategory,
      city: merchant.city,
      state: merchant.state,
      zip: null,
      dateOpen: merchant.dateOpen,
      dateClosed: merchant.dateClosed,
      firstPeriod: merchant.firstPeriod,
      lastPeriod: merchant.lastPeriod,
      status: merchant.dateClosed ? "closed" : "open",
      lifetimeVolume: merchant.lifetimeVolume != null ? Number(merchant.lifetimeVolume) : null,
      lifetimeResidual: merchant.lifetimeResidual != null ? Number(merchant.lifetimeResidual) : null,
    },
    monthly: monthly.map((r) => ({
      period: r.period,
      isProjected: r.isProjected,
      volume: Number(r.totalSales),
      transactions: Number(r.totalTrans),
      income: Number(r.revTotal),
      netResidual: Number(r.netResidual),
      revSharePct: r.revSharePct != null ? Number(r.revSharePct) : null,
    })),
  });
});

router.get("/merchants/:merchantKey/transactions", (_req, res): void => {
  res.status(501).json({
    error: "There was an error — please see your administrator or try again later.",
    code: "DATA_UNAVAILABLE",
  });
});

export default router;
