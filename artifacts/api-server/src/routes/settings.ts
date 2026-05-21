import { Router, type IRouter } from "express";
import { eq, inArray } from "drizzle-orm";
import { db, settingsTable } from "@workspace/db";
import { UpdateSupabaseSettingsBody } from "@workspace/api-zod";

const router: IRouter = Router();

const KEYS = {
  url: "supabase.url",
  anonKey: "supabase.anonKey",
  serviceKey: "supabase.serviceKey",
  schema: "supabase.schema",
} as const;

async function loadAll() {
  const rows = await db
    .select()
    .from(settingsTable)
    .where(inArray(settingsTable.key, Object.values(KEYS)));
  const byKey = new Map(rows.map((r) => [r.key, r]));
  return {
    url: byKey.get(KEYS.url)?.value ?? null,
    anonKey: byKey.get(KEYS.anonKey)?.value ?? null,
    hasServiceKey: Boolean(byKey.get(KEYS.serviceKey)?.value),
    schema: byKey.get(KEYS.schema)?.value ?? "public",
    updatedAt:
      [...byKey.values()]
        .map((r) => r.updatedAt.getTime())
        .sort((a, b) => b - a)[0] ?? null,
  };
}

router.get("/settings/supabase", async (_req, res): Promise<void> => {
  const cur = await loadAll();
  res.json({
    url: cur.url,
    anonKey: cur.anonKey,
    hasServiceKey: cur.hasServiceKey,
    schema: cur.schema,
    connected: Boolean(cur.url && cur.anonKey && cur.hasServiceKey),
    updatedAt: cur.updatedAt ? new Date(cur.updatedAt).toISOString() : null,
  });
});

router.put("/settings/supabase", async (req, res): Promise<void> => {
  const parsed = UpdateSupabaseSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updates: { key: string; value: string | null }[] = [];
  if (parsed.data.url !== undefined)
    updates.push({ key: KEYS.url, value: parsed.data.url || null });
  if (parsed.data.anonKey !== undefined)
    updates.push({ key: KEYS.anonKey, value: parsed.data.anonKey || null });
  if (parsed.data.serviceKey !== undefined)
    updates.push({ key: KEYS.serviceKey, value: parsed.data.serviceKey || null });
  if (parsed.data.schema !== undefined)
    updates.push({ key: KEYS.schema, value: parsed.data.schema || "public" });

  const now = new Date();
  for (const u of updates) {
    const existing = await db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.key, u.key))
      .limit(1);
    if (existing.length > 0) {
      await db
        .update(settingsTable)
        .set({ value: u.value, updatedAt: now })
        .where(eq(settingsTable.key, u.key));
    } else {
      await db
        .insert(settingsTable)
        .values({ key: u.key, value: u.value, updatedAt: now });
    }
  }
  const cur = await loadAll();
  res.json({
    url: cur.url,
    anonKey: cur.anonKey,
    hasServiceKey: cur.hasServiceKey,
    schema: cur.schema,
    connected: Boolean(cur.url && cur.anonKey && cur.hasServiceKey),
    updatedAt: cur.updatedAt ? new Date(cur.updatedAt).toISOString() : null,
  });
});

router.post("/settings/supabase/test", async (_req, res): Promise<void> => {
  const cur = await loadAll();
  if (!cur.url) {
    res.json({
      ok: false,
      message:
        "There was an error — please see your administrator or try again later.",
      checkedAt: new Date().toISOString(),
    });
    return;
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch(`${cur.url.replace(/\/$/, "")}/rest/v1/`, {
      method: "GET",
      headers: cur.anonKey
        ? { apikey: cur.anonKey, Authorization: `Bearer ${cur.anonKey}` }
        : {},
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    res.json({
      ok: r.ok,
      message: r.ok
        ? "Connection successful"
        : `Connection failed (HTTP ${r.status})`,
      checkedAt: new Date().toISOString(),
    });
  } catch {
    res.json({
      ok: false,
      message:
        "There was an error — please see your administrator or try again later.",
      checkedAt: new Date().toISOString(),
    });
  }
});

export default router;
