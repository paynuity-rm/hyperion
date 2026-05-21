import { db } from "@workspace/db";
import { rolesTable, usersTable, settingsTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "./logger";

/**
 * Seeds ONLY admin tables (roles, users, settings).
 * Data tables (banks, associations, merchants, monthly_summary) are
 * managed by the real Paynuity Supabase database and never seeded.
 */
export async function seedIfEmpty(): Promise<void> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(rolesTable);
  if (Number(count) > 0) {
    logger.info("Seed: admin tables already populated, skipping.");
    return;
  }

  logger.info("Seed: creating default roles, users, and settings.");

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

  const [adminRole, analystRole, viewerRole] = await db
    .insert(rolesTable)
    .values([
      {
        name: "Admin",
        description:
          "Full access including users, roles, and Supabase connection settings.",
        permissions: PERMISSIONS,
      },
      {
        name: "Analyst",
        description:
          "Read all portfolio, merchant, and report data; export to CSV and PDF.",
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
        description:
          "Read-only access to dashboards and reports. No exports.",
        permissions: ["portfolio:read", "merchant:read", "report:read"],
      },
    ])
    .returning();

  await db.insert(usersTable).values([
    {
      email: "admin@paynuity.com",
      name: "Portfolio Admin",
      roleId: adminRole!.id,
      status: "active",
    },
    {
      email: "analyst@paynuity.com",
      name: "Senior Analyst",
      roleId: analystRole!.id,
      status: "active",
    },
    {
      email: "viewer@paynuity.com",
      name: "Read-Only Viewer",
      roleId: viewerRole!.id,
      status: "active",
    },
  ]);

  await db.insert(settingsTable).values([
    { key: "supabase_url", value: null },
    { key: "supabase_anon_key", value: null },
    { key: "supabase_service_key", value: null },
  ]);

  logger.info("Seed: admin seed complete.");
}
