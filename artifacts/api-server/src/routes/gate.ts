import { Router, type IRouter } from "express";
import {
  issueGateCookie,
  clearGateCookie,
  hasValidGateCookie,
  verifyPortalPassword,
} from "../lib/gate";

const router: IRouter = Router();

router.get("/gate/status", (req, res) => {
  res.json({ authenticated: hasValidGateCookie(req) });
});

router.post("/gate/login", (req, res) => {
  const password = (req.body as { password?: unknown } | undefined)?.password;
  if (!verifyPortalPassword(password)) {
    res.status(401).json({ error: "invalid_password" });
    return;
  }
  issueGateCookie(res);
  res.json({ authenticated: true });
});

router.post("/gate/logout", (_req, res) => {
  clearGateCookie(res);
  res.json({ authenticated: false });
});

export default router;
