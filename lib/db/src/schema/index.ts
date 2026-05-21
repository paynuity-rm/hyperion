import {
  pgTable,
  serial,
  text,
  integer,
  bigint,
  doublePrecision,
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

// ---- Real Paynuity data tables (read-only; column names match Supabase) ----

export const banksTable = pgTable("banks", {
  bankName: text("bank_name").primaryKey(),
  bin: text("bin").notNull(),
  associationPrefix: bigint("association_prefix", { mode: "number" }),
  nMerchants: bigint("n_merchants", { mode: "number" }),
  notes: text("notes"),
});

export const associationsTable = pgTable(
  "associations",
  {
    associationId: text("association_id").primaryKey(),
    bank: text("bank").notNull(),
    bin: text("bin").notNull(),
    merchantCount: bigint("merchant_count", { mode: "number" }),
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
    processor: text("processor"),
    sicCode: text("sic_code"),
    highRiskCategory: text("high_risk_category"),
    dateOpen: text("date_open"),
    dateClosed: text("date_closed"),
    addressLine1: text("address_line1"),
    city: text("city"),
    state: text("state"),
    zip: text("zip"),
    firstPeriod: text("first_period"),
    lastPeriod: text("last_period"),
    nMonths: bigint("n_months", { mode: "number" }),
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
    rowId: text("row_id").primaryKey(),
    merchantKey: text("merchant_key").notNull(),
    bank: text("bank").notNull(),
    bin: text("bin").notNull(),
    associationId: text("association_id").notNull(),
    merchantId: text("merchant_id").notNull(),
    processor: text("processor"),
    period: text("residual_period").notNull(),
    totalSales: doublePrecision("Total_Sales"),
    totalTrans: doublePrecision("Total_Trans"),
    bankcardReturnSales: doublePrecision("Bankcard_Return_Sales"),
    bankcardReturnTrans: doublePrecision("Bankcard_Return_Trans"),
    cbSales: doublePrecision("CB_Sales"),
    cbTrans: doublePrecision("CB_Trans"),
    pinDebitSales: doublePrecision("PIN_Debit_Sales"),
    pinDebitTrans: doublePrecision("PIN_Debit_Trans"),
    pinDebitInterchange: doublePrecision("Rev_PIN_Debit_Interchange"),
    revTotal: doublePrecision("Rev_Total"),
    revInterchange: doublePrecision("Rev_Interchange_Fees"),
    revCardBrand: doublePrecision("Rev_Card_Brand"),
    revDiscount: doublePrecision("Rev_Discount_Fees"),
    revAuths: doublePrecision("Rev_Auths"),
    revBatches: doublePrecision("Rev_Batches"),
    revAvs: doublePrecision("Rev_AVS"),
    revPci: doublePrecision("Rev_PCI"),
    revMoMin: doublePrecision("Rev_Mo_Min"),
    revTrans: doublePrecision("Rev_Trans"),
    revMerchService: doublePrecision("Rev_Merch_Service"),
    revRegAdmin: doublePrecision("Rev_Reg_Admin"),
    expTotal: doublePrecision("Exp_Total"),
    expInterchange: doublePrecision("Exp_Interchange"),
    expCardBrand: doublePrecision("Exp_Card_Brand"),
    expChargebacks: doublePrecision("Exp_CB"),
    expBatches: doublePrecision("Exp_Batches"),
    expAuthDial: doublePrecision("Exp_Auth_Dial"),
    expAuthIp: doublePrecision("Exp_Auth_IP"),
    expAuthSsl: doublePrecision("Exp_Auth_SSL"),
    expAuthVoice: doublePrecision("Exp_Auth_Voice"),
    expSettlement: doublePrecision("Exp_Settlement"),
    expPci: doublePrecision("Exp_PCI"),
    expMerchServ: doublePrecision("Exp_Merchant_Serv"),
    expRegulatory: doublePrecision("Exp_Regulatory"),
    amexDispute: doublePrecision("Amex_Dispute"),
    amexRetrievals: doublePrecision("Amex_Retrievals"),
    discoverDispute: doublePrecision("Discover_Dispute"),
    discoverRetrievals: doublePrecision("Discover_Retrievals"),
    netResidual: doublePrecision("Net_Residual"),
    revSharePct: doublePrecision("Rev_Share_Percent"),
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
export const bankMonthlySummaryTable = pgTable(
  "bank_monthly_summary",
  {
    bank: text("bank").notNull(),
    bin: text("bin"),
    period: text("period").notNull(),
    merchants: bigint("merchants", { mode: "number" }),
    totalVolume: doublePrecision("total_volume"),
    totalTrans: doublePrecision("total_trans"),
    totalIncome: doublePrecision("total_income"),
    interchangeFees: doublePrecision("interchange_fees"),
    cardBrandFees: doublePrecision("card_brand_fees"),
    visaFeesEst: doublePrecision("visa_fees_est"),
    mcFeesEst: doublePrecision("mc_fees_est"),
    discoverFeesEst: doublePrecision("discover_fees_est"),
    amexFeesEst: doublePrecision("amex_fees_est"),
    tsysProcessingFees: doublePrecision("tsys_processing_fees"),
    chargebackFees: doublePrecision("chargeback_fees"),
    pciRegFees: doublePrecision("pci_reg_fees"),
    totalExpense: doublePrecision("total_expense"),
    netRevenue: doublePrecision("net_revenue"),
    netResidual: doublePrecision("net_residual"),
  },
  (t) => [
    index("bms_bank_idx").on(t.bank),
    index("bms_period_idx").on(t.period),
  ],
);

export type MonthlyRow = typeof monthlySummaryTable.$inferSelect;
export type BankMonthlyRow = typeof bankMonthlySummaryTable.$inferSelect;
