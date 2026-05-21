import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const rolesTable = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  permissions: text("permissions").array().notNull().default([]),
});

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  roleId: integer("role_id")
    .notNull()
    .references(() => rolesTable.id),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const settingsTable = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const banksTable = pgTable("banks", {
  bankName: text("bank_name").primaryKey(),
  bin: text("bin").notNull(),
  associationPrefix: text("association_prefix"),
  nMerchants: integer("n_merchants").notNull().default(0),
  notes: text("notes"),
});

export const associationsTable = pgTable(
  "associations",
  {
    associationId: text("association_id").primaryKey(),
    bank: text("bank").notNull(),
    bin: text("bin").notNull(),
    merchantCount: integer("merchant_count").notNull().default(0),
  },
  (t) => [index("assoc_bank_idx").on(t.bank)],
);

export const merchantsTable = pgTable(
  "merchants",
  {
    merchantKey: text("merchant_key").primaryKey(),
    bank: text("bank").notNull(),
    bin: text("bin").notNull(),
    associationId: text("association_id").notNull(),
    merchantId: text("merchant_id").notNull(),
    merchantDba: text("merchant_dba").notNull(),
    processor: text("processor").notNull(),
    sicCode: text("sic_code"),
    sicLabel: text("sic_label"),
    highRiskCategory: text("high_risk_category"),
    dateOpen: text("date_open"),
    dateClosed: text("date_closed"),
    city: text("city"),
    state: text("state"),
    zip: text("zip"),
    firstPeriod: text("first_period"),
    lastPeriod: text("last_period"),
    lifetimeVolume: doublePrecision("lifetime_volume").notNull().default(0),
    lifetimeResidual: doublePrecision("lifetime_residual").notNull().default(0),
  },
  (t) => [
    index("merch_bank_idx").on(t.bank),
    index("merch_assoc_idx").on(t.associationId),
    index("merch_state_idx").on(t.state),
    index("merch_sic_idx").on(t.sicCode),
  ],
);

export const monthlySummaryTable = pgTable(
  "monthly_summary",
  {
    id: serial("id").primaryKey(),
    merchantKey: text("merchant_key").notNull(),
    bank: text("bank").notNull(),
    bin: text("bin").notNull(),
    associationId: text("association_id").notNull(),
    processor: text("processor").notNull(),
    period: text("period").notNull(),
    isProjected: boolean("is_projected").notNull().default(false),
    totalSales: doublePrecision("total_sales").notNull().default(0),
    totalTrans: doublePrecision("total_trans").notNull().default(0),
    bankcardReturnSales: doublePrecision("bankcard_return_sales")
      .notNull()
      .default(0),
    bankcardReturnTrans: doublePrecision("bankcard_return_trans")
      .notNull()
      .default(0),
    cbSales: doublePrecision("cb_sales").notNull().default(0),
    cbTrans: doublePrecision("cb_trans").notNull().default(0),
    pinDebitSales: doublePrecision("pin_debit_sales").notNull().default(0),
    pinDebitTrans: doublePrecision("pin_debit_trans").notNull().default(0),
    pinDebitInterchange: doublePrecision("pin_debit_interchange")
      .notNull()
      .default(0),
    revTotal: doublePrecision("rev_total").notNull().default(0),
    revInterchange: doublePrecision("rev_interchange").notNull().default(0),
    revCardBrand: doublePrecision("rev_card_brand").notNull().default(0),
    revDiscount: doublePrecision("rev_discount").notNull().default(0),
    revAuths: doublePrecision("rev_auths").notNull().default(0),
    revBatches: doublePrecision("rev_batches").notNull().default(0),
    revAvs: doublePrecision("rev_avs").notNull().default(0),
    revPci: doublePrecision("rev_pci").notNull().default(0),
    revMoMin: doublePrecision("rev_mo_min").notNull().default(0),
    revOther: doublePrecision("rev_other").notNull().default(0),
    expTotal: doublePrecision("exp_total").notNull().default(0),
    expInterchange: doublePrecision("exp_interchange").notNull().default(0),
    expCardBrand: doublePrecision("exp_card_brand").notNull().default(0),
    expProcessor: doublePrecision("exp_processor").notNull().default(0),
    expChargebacks: doublePrecision("exp_chargebacks").notNull().default(0),
    expBatches: doublePrecision("exp_batches").notNull().default(0),
    expAuthDial: doublePrecision("exp_auth_dial").notNull().default(0),
    expAuthIp: doublePrecision("exp_auth_ip").notNull().default(0),
    expAuthSsl: doublePrecision("exp_auth_ssl").notNull().default(0),
    expAuthVoice: doublePrecision("exp_auth_voice").notNull().default(0),
    expSettlement: doublePrecision("exp_settlement").notNull().default(0),
    expPci: doublePrecision("exp_pci").notNull().default(0),
    expOther: doublePrecision("exp_other").notNull().default(0),
    visaEst: doublePrecision("visa_est").notNull().default(0),
    mcEst: doublePrecision("mc_est").notNull().default(0),
    discoverEst: doublePrecision("discover_est").notNull().default(0),
    amexEst: doublePrecision("amex_est").notNull().default(0),
    amexDispute: doublePrecision("amex_dispute").notNull().default(0),
    amexRetrievals: doublePrecision("amex_retrievals").notNull().default(0),
    discoverDispute: doublePrecision("discover_dispute").notNull().default(0),
    discoverRetrievals: doublePrecision("discover_retrievals")
      .notNull()
      .default(0),
    netResidual: doublePrecision("net_residual").notNull().default(0),
    revSharePct: doublePrecision("rev_share_pct").notNull().default(0),
  },
  (t) => [
    uniqueIndex("ms_merch_period_uidx").on(t.merchantKey, t.period),
    index("ms_period_idx").on(t.period),
    index("ms_bank_idx").on(t.bank),
    index("ms_assoc_idx").on(t.associationId),
  ],
);

export type Role = typeof rolesTable.$inferSelect;
export type User = typeof usersTable.$inferSelect;
export type Bank = typeof banksTable.$inferSelect;
export type Association = typeof associationsTable.$inferSelect;
export type Merchant = typeof merchantsTable.$inferSelect;
export type MonthlyRow = typeof monthlySummaryTable.$inferSelect;
