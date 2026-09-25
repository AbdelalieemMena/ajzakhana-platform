// Email and password sign-in, replacing the Manus OAuth flow.
//
// The constraint that decides the shape of this: no paid service and no mail
// provider (NFR-CST-01), so there is no verification mail and no magic link.
// What is left is a password, hashed with bcrypt, issuing exactly the session
// cookie the rest of the app already understands.
//
// Sign-up therefore does not prove the address belongs to the person. Email is
// an identifier and a way to tell accounts apart, not a verified channel;
// nothing may be sent to it and nothing may be trusted because of it.
import { compare, hash } from "bcryptjs";
import type { Express, Request, Response } from "express";
import { nanoid } from "nanoid";
import { z } from "zod";

import { COOKIE_NAME, ONE_YEAR_MS } from "../shared/const.js";
import { normalizeEmail } from "../shared/rootAdmin.js";
import { CLEARED_REFERRAL_COOKIE, readReferralCookie } from "../shared/referrals.js";
import * as db from "./db.js";
import { getSessionCookieOptions } from "./_core/cookies.js";
import { createSessionToken } from "./_core/session.js";

const BCRYPT_ROUNDS = 12;

// Deliberately permissive on shape and strict on length: the product serves
// Egyptian students whose addresses this has no business second-guessing.
const credentials = z.object({
  email: z.string().trim().min(5).max(320).email(),
  password: z.string().min(8).max(200),
});

const registration = credentials.extend({
  name: z.string().trim().min(1).max(120),
});

const MESSAGES = {
  invalidInput: "تحقّق من البريد وكلمة المرور. كلمة المرور ٨ أحرف على الأقل.",
  emailTaken: "هذا البريد مسجّل بالفعل. سجّل الدخول بدلًا من إنشاء حساب.",
  badCredentials: "البريد أو كلمة المرور غير صحيحة.",
  unavailable: "تعذّر إتمام الطلب الآن. حاول بعد قليل.",
} as const;

function issueSession(res: Response, req: Request, token: string) {
  res.cookie(COOKIE_NAME, token, {
    ...getSessionCookieOptions(req),
    maxAge: ONE_YEAR_MS,
  });
}

export function registerAuthRoutes(app: Express) {
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    const parsed = registration.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: MESSAGES.invalidInput });
      return;
    }
    const email = normalizeEmail(parsed.data.email);

    try {
      if (await db.getUserByEmail(email)) {
        res.status(409).json({ error: MESSAGES.emailTaken });
        return;
      }

      const openId = `aj_${nanoid(24)}`;
      // C-08: the share page has written this cookie since launch and nothing
      // read it, so every signup recorded a null token and the referral row of
      // the funnel read zero without ever looking broken.
      const referredByShareToken = readReferralCookie(req.headers.cookie);
      await db.createPasswordUser({
        openId,
        email,
        name: parsed.data.name,
        passwordHash: await hash(parsed.data.password, BCRYPT_ROUNDS),
        referredByShareToken,
      });

      // upsertUser returns quietly when the database is unavailable, so confirm
      // the account exists before handing out a session for it.
      const stored = await db.getUserByOpenId(openId);
      if (!stored) {
        res.status(503).json({ error: MESSAGES.unavailable });
        return;
      }

      // Spent once the account carries it. Otherwise one share would be
      // credited with every later signup from the same browser.
      if (referredByShareToken) res.append("set-cookie", CLEARED_REFERRAL_COOKIE);
      issueSession(res, req, await createSessionToken(openId, { name: parsed.data.name }));
      res.status(201).json({ ok: true });
    } catch (error) {
      console.error("[Auth] Registration failed", error);
      res.status(503).json({ error: MESSAGES.unavailable });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    const parsed = credentials.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: MESSAGES.invalidInput });
      return;
    }
    const email = normalizeEmail(parsed.data.email);

    try {
      const user = await db.getUserByEmail(email);

      // Hash even when the address is unknown, so the response time does not
      // reveal which addresses have accounts.
      const storedHash = user?.passwordHash ?? "$2a$12$" + "".padEnd(53, ".");
      const matches = await compare(parsed.data.password, storedHash).catch(() => false);

      if (!user || !user.passwordHash || !matches) {
        res.status(401).json({ error: MESSAGES.badCredentials });
        return;
      }

      await db.touchLastSignedIn(user.openId);
      issueSession(res, req, await createSessionToken(user.openId, { name: user.name ?? "" }));
      res.json({ ok: true });
    } catch (error) {
      console.error("[Auth] Login failed", error);
      res.status(503).json({ error: MESSAGES.unavailable });
    }
  });
}
