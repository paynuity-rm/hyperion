import { db } from "@workspace/db";
import {
  banksTable,
  associationsTable,
  merchantsTable,
  monthlySummaryTable,
  rolesTable,
  usersTable,
  settingsTable,
} from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "./logger";

type BankSeed = {
  bankName: string;
  bin: string;
  associationPrefix: string;
  notes?: string;
  nAssociations: number;
  nMerchants: number;
};

const BANKS: BankSeed[] = [
  { bankName: "WAB", bin: "412811", associationPrefix: "411", nAssociations: 10, nMerchants: 120 },
  { bankName: "Esquire", bin: "432118", associationPrefix: "432", nAssociations: 8, nMerchants: 90 },
  { bankName: "Wells", bin: "464442", associationPrefix: "464", nAssociations: 12, nMerchants: 140 },
  { bankName: "Merrick/DPS", bin: "409413", associationPrefix: "409", nAssociations: 9, nMerchants: 110 },
  { bankName: "PaySafe", bin: "464563", associationPrefix: "465", nAssociations: 7, nMerchants: 75 },
  { bankName: "CardConnect", bin: "421194", associationPrefix: "421", nAssociations: 8, nMerchants: 95 },
  { bankName: "Upserve", bin: "491324", associationPrefix: "491", nAssociations: 5, nMerchants: 55 },
  { bankName: "CoCard", bin: "481183", associationPrefix: "481", nAssociations: 4, nMerchants: 45 },
  { bankName: "NABCO", bin: "408466", associationPrefix: "408", nAssociations: 0, nMerchants: 0, notes: "No merchants yet" },
];

const SIC_CODES: { code: string; label: string; highRisk?: string }[] = [
  { code: "5812", label: "Restaurants" },
  { code: "5411", label: "Grocery Stores" },
  { code: "5541", label: "Service Stations" },
  { code: "5651", label: "Family Clothing" },
  { code: "5712", label: "Furniture" },
  { code: "5732", label: "Electronics" },
  { code: "5942", label: "Book Stores" },
  { code: "7011", label: "Lodging" },
  { code: "7299", label: "Personal Services" },
  { code: "7372", label: "Software" },
  { code: "8011", label: "Medical Services" },
  { code: "8021", label: "Dental Services" },
  { code: "5045", label: "Computer Wholesale" },
  { code: "5921", label: "Liquor Stores", highRisk: "Alcohol" },
  { code: "7995", label: "Gambling", highRisk: "Gaming" },
  { code: "5993", label: "Tobacco", highRisk: "Tobacco" },
  { code: "5967", label: "Direct Marketing", highRisk: "MOTO" },
  { code: "4814", label: "Telecom" },
  { code: "5999", label: "Specialty Retail" },
  { code: "7997", label: "Membership Clubs" },
];

const STATES = [
  "CA","NY","TX","FL","IL","PA","OH","GA","NC","MI","NJ","VA","WA","AZ","MA","TN","IN","MO","MD","WI","CO","MN","SC","AL","LA","KY","OR","OK","CT","UT","IA","NV","AR","MS","KS","NM","NE","WV","ID","HI","NH","ME","MT","RI","DE","SD","ND","AK","VT","WY",
];

const CITIES: Record<string, string[]> = {
  CA: ["Los Angeles", "San Francisco", "San Diego", "San Jose", "Oakland"],
  NY: ["New York", "Buffalo", "Rochester", "Syracuse", "Albany"],
  TX: ["Houston", "Dallas", "Austin", "San Antonio", "Fort Worth"],
  FL: ["Miami", "Orlando", "Tampa", "Jacksonville", "Tallahassee"],
  IL: ["Chicago", "Springfield", "Peoria", "Rockford", "Naperville"],
};

const DBA_ADJ = ["Sunrise", "Crescent", "Iron", "Maple", "Cedar", "Harbor", "Summit", "Riverside", "Lone Star", "Pacific", "Atlantic", "Golden", "Silver", "Twin", "Royal", "Liberty", "Heritage", "Pioneer", "Apex", "Vista", "Orchard", "Highland"];
const DBA_NOUN = ["Diner", "Market", "Grill", "Auto", "Boutique", "Pharmacy", "Outfitters", "Coffee", "Bakery", "Salon", "Hardware", "Studios", "Clinic", "Brewing", "Tavern", "Wireless", "Tickets", "Wellness", "Roasters", "Apparel", "Repair", "Eatery"];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(42);
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)]!;
const choice = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)]!;

function buildPeriods(): { period: string; isProjected: boolean }[] {
  // 2019-11 through 2026-03. Projected from 2024-10 onward.
  const out: { period: string; isProjected: boolean }[] = [];
  let y = 2019;
  let m = 11;
  while (y < 2026 || (y === 2026 && m <= 3)) {
    const period = `${y}-${String(m).padStart(2, "0")}`;
    const isProjected = y > 2024 || (y === 2024 && m >= 10);
    out.push({ period, isProjected });
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

export async function seedIfEmpty(): Promise<void> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(banksTable);
  if (Number(count) > 0) {
    logger.info("Seed: banks already present, skipping seed.");
    return;
  }

  logger.info("Seed: starting Paynuity synthetic data seed.");

  // Roles & permissions
  const PERMISSIONS = [
    "portfolio:read",
    "merchant:read",
    "merchant:export",
    "report:read",
    "report:export",
    "user:read",
    "user:write",
    "settings:read",
    "settings:write",
  ];

  const roleInserts = [
    {
      name: "Admin",
      description: "Full access including users, roles, and Supabase connection settings.",
      permissions: PERMISSIONS,
    },
    {
      name: "Analyst",
      description: "Read all portfolio, merchant, and report data; export to CSV and PDF.",
      permissions: [
        "portfolio:read",
        "merchant:read",
        "merchant:export",
        "report:read",
        "report:export",
        "settings:read",
      ],
    },
    {
      name: "Viewer",
      description: "Read-only access to dashboards and reports. No exports.",
      permissions: ["portfolio:read", "merchant:read", "report:read"],
    },
  ];
  const insertedRoles = await db
    .insert(rolesTable)
    .values(roleInserts)
    .returning();
  const adminRole = insertedRoles.find((r) => r.name === "Admin")!;
  const analystRole = insertedRoles.find((r) => r.name === "Analyst")!;
  const viewerRole = insertedRoles.find((r) => r.name === "Viewer")!;

  await db.insert(usersTable).values([
    {
      email: "admin@paynuity.com",
      name: "Avery Sloane",
      roleId: adminRole.id,
      status: "active",
      lastLoginAt: new Date(),
    },
    {
      email: "analyst@paynuity.com",
      name: "Jordan Park",
      roleId: analystRole.id,
      status: "active",
      lastLoginAt: new Date(Date.now() - 86_400_000),
    },
    {
      email: "viewer@paynuity.com",
      name: "Riley Chen",
      roleId: viewerRole.id,
      status: "active",
    },
    {
      email: "casey@paynuity.com",
      name: "Casey Morgan",
      roleId: analystRole.id,
      status: "invited",
    },
  ]);

  await db.insert(settingsTable).values([
    { key: "supabase.url", value: null },
    { key: "supabase.anonKey", value: null },
    { key: "supabase.serviceKey", value: null },
    { key: "supabase.schema", value: "public" },
  ]);

  // Banks
  await db.insert(banksTable).values(
    BANKS.map((b) => ({
      bankName: b.bankName,
      bin: b.bin,
      associationPrefix: b.associationPrefix,
      nMerchants: b.nMerchants,
      notes: b.notes ?? null,
    })),
  );

  // Associations
  const associationRows: typeof associationsTable.$inferInsert[] = [];
  for (const bank of BANKS) {
    for (let i = 0; i < bank.nAssociations; i++) {
      const assocId = `${bank.associationPrefix}${String(100 + i).padStart(3, "0")}`;
      associationRows.push({
        associationId: assocId,
        bank: bank.bankName,
        bin: bank.bin,
        merchantCount: 0,
      });
    }
  }
  if (associationRows.length > 0) {
    await db.insert(associationsTable).values(associationRows);
  }

  // Merchants
  const periods = buildPeriods();
  const merchantRows: typeof merchantsTable.$inferInsert[] = [];
  const monthlyRows: typeof monthlySummaryTable.$inferInsert[] = [];

  let midCounter = 100000000000000; // 15-digit
  const associationsByBank = new Map<string, string[]>();
  for (const a of associationRows) {
    const list = associationsByBank.get(a.bank) ?? [];
    list.push(a.associationId);
    associationsByBank.set(a.bank, list);
  }
  const assocMerchantCount = new Map<string, number>();

  for (const bank of BANKS) {
    const assocList = associationsByBank.get(bank.bankName) ?? [];
    if (assocList.length === 0) continue;
    for (let i = 0; i < bank.nMerchants; i++) {
      const mid = String(++midCounter).slice(-15);
      const merchantKey = `${bank.bin}${mid}`.slice(0, 21).padEnd(21, "0");
      const sic = pick(SIC_CODES);
      const state = pick(STATES);
      const cityList = CITIES[state] ?? [`${state} City`];
      const city = pick(cityList);
      const dba = `${pick(DBA_ADJ)} ${pick(DBA_NOUN)}`;
      const association = pick(assocList);
      assocMerchantCount.set(association, (assocMerchantCount.get(association) ?? 0) + 1);
      const processor = rand() < 0.7 ? "TSYS" : "FD_NORTH";

      // Lifecycle
      const startIdx = Math.floor(rand() * (periods.length - 12));
      const lifespan = Math.min(
        periods.length - startIdx,
        18 + Math.floor(rand() * (periods.length - 18)),
      );
      const endIdx = startIdx + lifespan - 1;
      const closed = rand() < 0.18 && endIdx < periods.length - 6;
      const dateOpen = periods[startIdx]!.period + "-01";
      const dateClosed = closed ? periods[endIdx]!.period + "-15" : null;

      // Per-merchant scale
      const sizeTier = rand();
      const baseMonthly =
        sizeTier < 0.6
          ? 8_000 + rand() * 35_000
          : sizeTier < 0.9
            ? 60_000 + rand() * 200_000
            : 350_000 + rand() * 1_500_000;
      const avgTicket = 12 + rand() * 220;
      const revShare = 30 + Math.floor(rand() * 40); // 30-70

      let lifetimeVolume = 0;
      let lifetimeResidual = 0;

      for (let p = startIdx; p <= endIdx; p++) {
        const { period, isProjected } = periods[p]!;
        // seasonal multiplier
        const month = Number(period.slice(5, 7));
        const seasonal =
          1 + 0.15 * Math.sin(((month - 1) / 12) * Math.PI * 2) + (rand() - 0.5) * 0.18;
        const drift = 1 + (p - startIdx) * 0.004;
        const volume = Math.max(0, baseMonthly * seasonal * drift);
        const trans = Math.max(1, Math.round(volume / avgTicket));
        const cbRate = sic.highRisk ? 0.008 + rand() * 0.012 : 0.0008 + rand() * 0.0025;
        const cbAmount = volume * cbRate;
        const cbCount = Math.round(trans * cbRate);
        const returnsAmount = volume * (0.004 + rand() * 0.012);
        const returnsCount = Math.round(trans * 0.003);
        const pinSales = processor === "TSYS" ? volume * 0.12 : volume * 0.06;
        const pinTrans = Math.round(trans * (processor === "TSYS" ? 0.1 : 0.05));
        const pinInterchange = pinSales * 0.0008;

        const revInterchange = volume * 0.018;
        const revCardBrand = volume * 0.0035;
        const revDiscount = volume * 0.005;
        const revAuths = trans * 0.025;
        const revBatches = 15 + rand() * 25;
        const revAvs = trans * 0.01;
        const revPci = 9.95;
        const revMoMin = 25;
        const revOther = volume * 0.0008;
        const revTotal =
          revInterchange +
          revCardBrand +
          revDiscount +
          revAuths +
          revBatches +
          revAvs +
          revPci +
          revMoMin +
          revOther;

        const expInterchange = volume * 0.0165;
        const expCardBrand = volume * 0.0032;
        const expProcessor = volume * 0.0012 + trans * 0.018;
        const expChargebacks = cbAmount * 0.05 + cbCount * 20;
        const expBatches = 10 + rand() * 12;
        const expAuthDial = trans * 0.005;
        const expAuthIp = trans * 0.008;
        const expAuthSsl = trans * 0.002;
        const expAuthVoice = trans * 0.0005;
        const expSettlement = trans * 0.004;
        const expPci = 5.95;
        const expOther = volume * 0.0006;
        const expTotal =
          expInterchange +
          expCardBrand +
          expProcessor +
          expChargebacks +
          expBatches +
          expAuthDial +
          expAuthIp +
          expAuthSsl +
          expAuthVoice +
          expSettlement +
          expPci +
          expOther;

        const netRevenue = revTotal - expTotal;
        const netResidual = netRevenue * (revShare / 100);

        // Card brand split (est) — Visa 56%, MC 24%, Disc 6%, Amex 14%
        const cardBrandPool = revCardBrand + expCardBrand;
        const visaEst = cardBrandPool * 0.56;
        const mcEst = cardBrandPool * 0.24;
        const discoverEst = cardBrandPool * 0.06;
        const amexEst = cardBrandPool * 0.14;

        const amexDispute = Math.round(trans * 0.0006);
        const amexRetrievals = Math.round(trans * 0.0003);
        const discoverDispute = Math.round(trans * 0.0004);
        const discoverRetrievals = Math.round(trans * 0.0002);

        lifetimeVolume += volume;
        lifetimeResidual += netResidual;

        monthlyRows.push({
          merchantKey,
          bank: bank.bankName,
          bin: bank.bin,
          associationId: association,
          processor,
          period,
          isProjected,
          totalSales: volume,
          totalTrans: trans,
          bankcardReturnSales: returnsAmount,
          bankcardReturnTrans: returnsCount,
          cbSales: cbAmount,
          cbTrans: cbCount,
          pinDebitSales: pinSales,
          pinDebitTrans: pinTrans,
          pinDebitInterchange: pinInterchange,
          revTotal,
          revInterchange,
          revCardBrand,
          revDiscount,
          revAuths,
          revBatches,
          revAvs,
          revPci,
          revMoMin,
          revOther,
          expTotal,
          expInterchange,
          expCardBrand,
          expProcessor,
          expChargebacks,
          expBatches,
          expAuthDial,
          expAuthIp,
          expAuthSsl,
          expAuthVoice,
          expSettlement,
          expPci,
          expOther,
          visaEst,
          mcEst,
          discoverEst,
          amexEst,
          amexDispute,
          amexRetrievals,
          discoverDispute,
          discoverRetrievals,
          netResidual,
          revSharePct: revShare,
        });
      }

      merchantRows.push({
        merchantKey,
        bank: bank.bankName,
        bin: bank.bin,
        associationId: association,
        merchantId: mid,
        merchantDba: dba,
        processor,
        sicCode: sic.code,
        sicLabel: sic.label,
        highRiskCategory: sic.highRisk ?? null,
        dateOpen,
        dateClosed,
        city,
        state,
        zip: String(10000 + Math.floor(rand() * 89999)),
        firstPeriod: periods[startIdx]!.period,
        lastPeriod: periods[endIdx]!.period,
        lifetimeVolume,
        lifetimeResidual,
      });
    }
  }

  if (merchantRows.length > 0) {
    // chunk inserts to avoid parameter limit
    const CHUNK = 500;
    for (let i = 0; i < merchantRows.length; i += CHUNK) {
      await db.insert(merchantsTable).values(merchantRows.slice(i, i + CHUNK));
    }
  }
  logger.info({ count: merchantRows.length }, "Seed: inserted merchants");

  if (monthlyRows.length > 0) {
    const CHUNK = 1000;
    for (let i = 0; i < monthlyRows.length; i += CHUNK) {
      await db
        .insert(monthlySummaryTable)
        .values(monthlyRows.slice(i, i + CHUNK));
    }
  }
  logger.info({ count: monthlyRows.length }, "Seed: inserted monthly rows");

  // Update association merchant counts
  for (const [assocId, n] of assocMerchantCount.entries()) {
    await db
      .update(associationsTable)
      .set({ merchantCount: n })
      .where(sql`${associationsTable.associationId} = ${assocId}`);
  }

  logger.info("Seed: complete.");
}
