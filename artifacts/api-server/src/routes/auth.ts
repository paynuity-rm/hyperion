import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, rolesTable } from "@workspace/db";
import { LoginBody } from "@workspace/api-zod";

const router: IRouter = Router();

const DEFAULT_USER_EMAIL = "admin@paynuity.com";

async function loadUserByEmail(email: string) {
  const rows = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      name: usersTable.name,
      status: usersTable.status,
      roleName: rolesTable.name,
      permissions: rolesTable.permissions,
    })
    .from(usersTable)
    .innerJoin(rolesTable, eq(usersTable.roleId, rolesTable.id))
    .where(eq(usersTable.email, email))
    .limit(1);
  return rows[0];
}

router.get("/auth/me", async (req, res): Promise<void> => {
  const email =
    (typeof req.headers["x-user-email"] === "string"
      ? req.headers["x-user-email"]
      : undefined) ?? DEFAULT_USER_EMAIL;
  const user = await loadUserByEmail(email);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.roleName,
    permissions: user.permissions,
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const user = await loadUserByEmail(parsed.data.email);
  if (!user || user.status !== "active") {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  await db
    .update(usersTable)
    .set({ lastLoginAt: new Date() })
    .where(eq(usersTable.id, user.id));
  res.json({
    token: `dev-token-${user.id}`,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.roleName,
      permissions: user.permissions,
    },
  });
});

router.post("/auth/logout", (_req, res): void => {
  res.sendStatus(204);
});

export default router;
