import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";

const COOKIE_NAME = "paynuity_portal";
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30;

function secret(): string {
  return process.env.SESSION_SECRET ?? "dev-session-secret";
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function issueGateCookie(res: Response): void {
  const expires = Date.now() + MAX_AGE_MS;
  const payload = `v1.${expires}`;
  const token = `${payload}.${sign(payload)}`;
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: MAX_AGE_MS,
    path: "/",
  });
}

export function clearGateCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}

export function hasValidGateCookie(req: Request): boolean {
  const raw = (req as Request & { cookies?: Record<string, string> }).cookies?.[COOKIE_NAME];
  if (!raw || typeof raw !== "string") return false;
  const parts = raw.split(".");
  if (parts.length !== 3) return false;
  const [v, expStr, sig] = parts;
  const payload = `${v}.${expStr}`;
  const expected = sign(payload);
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  return true;
}

export function verifyPortalPassword(input: unknown): boolean {
  const expected = process.env.PORTAL_PASSWORD;
  if (!expected || typeof input !== "string" || input.length === 0) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const OPEN_PREFIXES = ["/gate/", "/healthz"];

export function gateMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (OPEN_PREFIXES.some((p) => req.path === p || req.path.startsWith(p))) {
    next();
    return;
  }
  if (hasValidGateCookie(req)) {
    next();
    return;
  }
  res.status(401).json({ error: "portal_locked" });
}
