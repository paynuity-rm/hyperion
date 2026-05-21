import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, rolesTable } from "@workspace/db";
import {
  CreateUserBody,
  UpdateUserBody,
  GetUserParams,
  UpdateUserParams,
  DeleteUserParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const PERMISSION_CATALOG: { key: string; label: string; group: string }[] = [
  { key: "portfolio:read", label: "View portfolio analytics", group: "Read" },
  { key: "merchant:read", label: "View merchants", group: "Read" },
  { key: "merchant:export", label: "Export merchant lists (CSV)", group: "Export" },
  { key: "report:read", label: "View reports", group: "Read" },
  { key: "report:export", label: "Export reports (CSV / PDF)", group: "Export" },
  { key: "user:read", label: "View users and roles", group: "Admin" },
  { key: "user:write", label: "Invite, edit, and disable users", group: "Admin" },
  { key: "settings:read", label: "View settings", group: "Admin" },
  { key: "settings:write", label: "Edit Supabase connection settings", group: "Admin" },
];

async function userRow(id: number) {
  const rows = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      name: usersTable.name,
      status: usersTable.status,
      createdAt: usersTable.createdAt,
      lastLoginAt: usersTable.lastLoginAt,
      roleId: rolesTable.id,
      roleName: rolesTable.name,
    })
    .from(usersTable)
    .innerJoin(rolesTable, eq(usersTable.roleId, rolesTable.id))
    .where(eq(usersTable.id, id))
    .limit(1);
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    status: r.status,
    roleId: r.roleId,
    role: r.roleName,
    createdAt: r.createdAt.toISOString(),
    lastLoginAt: r.lastLoginAt?.toISOString() ?? null,
  };
}

router.get("/users", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      name: usersTable.name,
      status: usersTable.status,
      createdAt: usersTable.createdAt,
      lastLoginAt: usersTable.lastLoginAt,
      roleId: rolesTable.id,
      roleName: rolesTable.name,
    })
    .from(usersTable)
    .innerJoin(rolesTable, eq(usersTable.roleId, rolesTable.id))
    .orderBy(usersTable.createdAt);
  res.json(
    rows.map((r) => ({
      id: r.id,
      email: r.email,
      name: r.name,
      status: r.status,
      roleId: r.roleId,
      role: r.roleName,
      createdAt: r.createdAt.toISOString(),
      lastLoginAt: r.lastLoginAt?.toISOString() ?? null,
    })),
  );
});

router.post("/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [inserted] = await db
    .insert(usersTable)
    .values({
      email: parsed.data.email,
      name: parsed.data.name,
      roleId: parsed.data.roleId,
      status: "invited",
    })
    .returning({ id: usersTable.id });
  if (!inserted) {
    res.status(500).json({ error: "Failed to create user" });
    return;
  }
  const user = await userRow(inserted.id);
  res.status(201).json(user);
});

router.get("/users/:userId", async (req, res): Promise<void> => {
  const parsed = GetUserParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const user = await userRow(parsed.data.userId);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(user);
});

router.patch("/users/:userId", async (req, res): Promise<void> => {
  const params = UpdateUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateUserBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const update: Record<string, unknown> = {};
  if (body.data.name !== undefined) update.name = body.data.name;
  if (body.data.roleId !== undefined) update.roleId = body.data.roleId;
  if (body.data.status !== undefined) update.status = body.data.status;
  if (Object.keys(update).length > 0) {
    await db
      .update(usersTable)
      .set(update)
      .where(eq(usersTable.id, params.data.userId));
  }
  const user = await userRow(params.data.userId);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(user);
});

router.delete("/users/:userId", async (req, res): Promise<void> => {
  const parsed = DeleteUserParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  await db.delete(usersTable).where(eq(usersTable.id, parsed.data.userId));
  res.sendStatus(204);
});

router.get("/roles", async (_req, res): Promise<void> => {
  const rows = await db.select().from(rolesTable).orderBy(rolesTable.id);
  res.json(
    rows.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      permissions: r.permissions,
    })),
  );
});

router.get("/permissions", (_req, res): void => {
  res.json(PERMISSION_CATALOG);
});

export default router;
