import { Router, type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import { CMS_PAGES } from "../../shared/cmsCatalog.js";
import { cmsAdminEmail, CMS_COOKIE, CMS_VISITOR_COOKIE } from "./cms.constants.js";
import { signCmsSession, verifyCmsPassword, resolveCmsOperator } from "./cms.auth.js";
import { authenticateRequest } from "../_core/session.js";
import {
  readCmsAnalytics,
  readCmsCatalog,
  readCmsPage,
  recordCmsView,
  saveCmsFields,
  saveCmsSeo,
} from "./cms.store.js";
import { toPublicCmsPage } from "../../shared/cmsMerge.js";

function readCookies(header?: string) {
  const out: Record<string, string> = {};
  for (const part of (header ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (!key) continue;
    out[key] = decodeURIComponent(rest.join("="));
  }
  return out;
}

function cookieOptions(req: Request) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: req.protocol === "https" || req.headers["x-forwarded-proto"] === "https",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  };
}

async function requireCmsAdmin(req: Request, res: Response) {
  const cookies = readCookies(req.headers.cookie);
  let appUser = null;
  try {
    appUser = await authenticateRequest(req);
  } catch {
    /* CMS password cookie can still open the studio */
  }
  const operator = await resolveCmsOperator(cookies[CMS_COOKIE], appUser);
  if (operator) return operator;
  res.status(401).json({ message: "هذه اللوحة للسوبر أدمن فقط" });
  return null;
}

export function createCmsRouter() {
  const router = Router();

  router.post("/auth/login", async (req, res) => {
    const ok = await verifyCmsPassword(req.body?.email ?? "", req.body?.password ?? "");
    if (!ok) {
      res.status(401).json({ message: "البريد أو كلمة المرور غير صحيحة" });
      return;
    }
    res.cookie(CMS_COOKIE, await signCmsSession(), cookieOptions(req));
    res.json({ email: cmsAdminEmail(), role: "super-admin" });
  });

  router.post("/auth/logout", (req, res) => {
    res.clearCookie(CMS_COOKIE, { ...cookieOptions(req), maxAge: 0 });
    res.json({ success: true });
  });

  router.get("/auth/me", async (req, res) => {
    const operator = await requireCmsAdmin(req, res);
    if (!operator) return;
    res.json({ email: operator.email, role: "super-admin" });
  });

  router.get("/pages", async (req, res) => {
    if (!(await requireCmsAdmin(req, res))) return;
    res.json(await readCmsCatalog());
  });

  router.get("/pages/:key", async (req, res) => {
    if (!(await requireCmsAdmin(req, res))) return;
    res.json(await readCmsPage(req.params.key));
  });

  router.put("/pages/:key/fields", async (req, res) => {
    if (!(await requireCmsAdmin(req, res))) return;
    res.json(await saveCmsFields(req.params.key, req.body?.fields ?? []));
  });

  router.put("/pages/:key/seo", async (req, res) => {
    if (!(await requireCmsAdmin(req, res))) return;
    res.json(
      await saveCmsSeo(req.params.key, {
        title: req.body?.title ?? "",
        description: req.body?.description ?? "",
        keywords: req.body?.keywords ?? "",
      })
    );
  });

  router.get("/analytics", async (req, res) => {
    if (!(await requireCmsAdmin(req, res))) return;
    res.json(await readCmsAnalytics());
  });

  router.get("/public/pages/:key", async (req, res) => {
    // Published copy is the same for every visitor, so the edge may hold it a
    // minute and serve a stale copy while it refetches. An edit shows within
    // about a minute.
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    res.json(toPublicCmsPage(await readCmsPage(req.params.key)));
  });

  router.get("/public/sitemap", (_req, res) => {
    res.json(CMS_PAGES.map(page => ({ path: page.path, key: page.key, title: page.seo.title })));
  });

  router.post("/public/collect", async (req, res) => {
    const cookies = readCookies(req.headers.cookie);
    const visitorId = cookies[CMS_VISITOR_COOKIE] || randomUUID();
    if (!cookies[CMS_VISITOR_COOKIE]) {
      res.cookie(CMS_VISITOR_COOKIE, visitorId, { ...cookieOptions(req), httpOnly: false });
    }
    res.json(
      await recordCmsView({
        path: req.body?.path || req.headers.referer || "/",
        visitorId,
        referrer: req.body?.referrer ?? null,
      })
    );
  });

  return router;
}
