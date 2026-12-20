// Email and password sign-in, replacing the Manus OAuth flow.
//
// The constraint that decides the shape of this: no paid service and no mail
// provider (NFR-CST-01), so there is no verification mail and no magic link.
// Passwords are hashed with bcrypt, and password recovery uses a single-use
// link sent privately over the student's linked Telegram bot (when linked).
import { compare, hash } from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import type { Express, Request, Response } from "express";
import { nanoid } from "nanoid";
import { z } from "zod";

import { COOKIE_NAME, ONE_YEAR_MS } from "../shared/const.js";
import {
  isPasswordResetToken,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RESET_TTL_MS,
} from "../shared/authHelpers.js";
import { normalizeEmail } from "../shared/rootAdmin.js";
import { CLEARED_REFERRAL_COOKIE, readReferralCookie } from "../shared/referrals.js";
import { passwordResetMessage } from "../shared/telegram.js";
import { passwordResetTokens, users } from "../drizzle/schema.js";
import * as db from "./db.js";
import { appUrl, sendMessage, telegramBotToken } from "./telegram/api.js";
import { getSessionCookieOptions } from "./_core/cookies.js";
import { authenticateRequest, createSessionToken } from "./_core/session.js";

const BCRYPT_ROUNDS = 12;

const credentials = z.object({
  email: z.string().trim().min(5).max(320).email(),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
});

const registration = credentials.extend({
  name: z.string().trim().min(1).max(120),
});

const resetRequestInput = z.object({
  email: z.string().trim().min(5).max(320).email(),
});

const resetPasswordInput = z.object({
  token: z.string().trim().min(24).max(96),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
});

const changePasswordInput = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(PASSWORD_MIN_LENGTH).max(200),
});

const MESSAGES = {
  invalidInput: "تحقّق من البريد وكلمة المرور. كلمة المرور ٨ أحرف على الأقل.",
  invalidEmail: "أدخل بريدًا إلكترونيًا صحيحًا.",
  emailTaken: "هذا البريد مسجّل بالفعل. سجّل الدخول بدلًا من إنشاء حساب.",
  badCredentials: "البريد أو كلمة المرور غير صحيحة.",
  resetSent:
    "لو الحساب ده موجود ومربوط ببوت Telegram، بعتنالك رابط إعادة التعيين في المحادثة الخاصة (صالح ١٥ دقيقة). ولو ما ربطتش Telegram قبل كده تقدر تنشئ حساب جديد ببريد مختلف أو تتواصل مع الدعم.",
  badResetToken: "رابط إعادة التعيين غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا أو أنشئ حسابًا جديدًا.",
  wrongCurrentPassword: "كلمة المرور الحالية غير صحيحة.",
  unauthorized: "سجّل الدخول أولًا لتغيير كلمة المرور.",
  unavailable: "تعذّر إتمام الطلب الآن. حاول بعد قليل.",
} as const;

function hashResetToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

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
      const referredByShareToken = readReferralCookie(req.headers.cookie);
      await db.createPasswordUser({
        openId,
        email,
        name: parsed.data.name,
        passwordHash: await hash(parsed.data.password, BCRYPT_ROUNDS),
        referredByShareToken,
      });

      const stored = await db.getUserByOpenId(openId);
      if (!stored) {
        res.status(503).json({ error: MESSAGES.unavailable });
        return;
      }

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

      // Compare even when the address is unknown so response time does not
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

  // Always replies 200 with the same honest message so account existence and
  // Telegram link state are never leaked.
  app.post("/api/auth/request-reset", async (req: Request, res: Response) => {
    const parsed = resetRequestInput.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: MESSAGES.invalidEmail });
      return;
    }
    const email = normalizeEmail(parsed.data.email);

    try {
      const user = await db.getUserByEmail(email);
      const database = await db.getDb();
      if (user?.telegramUserId && telegramBotToken() && database) {
        const rawToken = randomBytes(24).toString("base64url");
        const tokenHash = hashResetToken(rawToken);
        const now = new Date();
        const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MS);

        await database
          .update(passwordResetTokens)
          .set({ usedAt: now })
          .where(and(eq(passwordResetTokens.userId, user.id), isNull(passwordResetTokens.usedAt)));

        await database.insert(passwordResetTokens).values({
          userId: user.id,
          tokenHash,
          expiresAt,
        });

        const resetUrl = `${appUrl()}/login?reset=${encodeURIComponent(rawToken)}`;
        const msg = passwordResetMessage({ resetUrl });
        try {
          await sendMessage({ chatId: user.telegramUserId, text: msg.text, buttons: msg.buttons });
        } catch (error) {
          console.error("[Auth] Failed to send Telegram reset link", error);
        }
      }
      res.json({ ok: true, message: MESSAGES.resetSent });
    } catch (error) {
      console.error("[Auth] Reset request failed", error);
      res.status(503).json({ error: MESSAGES.unavailable });
    }
  });

  app.post("/api/auth/reset-password", async (req: Request, res: Response) => {
    const parsed = resetPasswordInput.safeParse(req.body);
    if (!parsed.success || !isPasswordResetToken(parsed.data.token)) {
      res.status(400).json({ error: MESSAGES.badResetToken });
      return;
    }

    try {
      const database = await db.getDb();
      if (!database) {
        res.status(503).json({ error: MESSAGES.unavailable });
        return;
      }

      const now = new Date();
      const tokenHash = hashResetToken(parsed.data.token);
      const spent = await database
        .update(passwordResetTokens)
        .set({ usedAt: now })
        .where(
          and(
            eq(passwordResetTokens.tokenHash, tokenHash),
            isNull(passwordResetTokens.usedAt),
            gt(passwordResetTokens.expiresAt, now)
          )
        )
        .returning({ userId: passwordResetTokens.userId });

      if (!spent.length) {
        res.status(400).json({ error: MESSAGES.badResetToken });
        return;
      }

      const userId = spent[0].userId;
      const newHash = await hash(parsed.data.password, BCRYPT_ROUNDS);
      const updated = await database
        .update(users)
        .set({ passwordHash: newHash, lastSignedIn: now })
        .where(eq(users.id, userId))
        .returning({ openId: users.openId, name: users.name });

      if (!updated.length) {
        res.status(400).json({ error: MESSAGES.badResetToken });
        return;
      }

      issueSession(
        res,
        req,
        await createSessionToken(updated[0].openId, { name: updated[0].name ?? "" })
      );
      res.json({ ok: true });
    } catch (error) {
      console.error("[Auth] Reset password failed", error);
      res.status(503).json({ error: MESSAGES.unavailable });
    }
  });

  app.post("/api/auth/change-password", async (req: Request, res: Response) => {
    const parsed = changePasswordInput.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: MESSAGES.invalidInput });
      return;
    }

    try {
      const sessionUser = await authenticateRequest(req).catch(() => null);
      if (!sessionUser) {
        res.status(401).json({ error: MESSAGES.unauthorized });
        return;
      }

      const database = await db.getDb();
      if (!database) {
        res.status(503).json({ error: MESSAGES.unavailable });
        return;
      }

      // Accounts created before password sign-in may have no passwordHash yet;
      // only verify the current password when one already exists.
      if (sessionUser.passwordHash) {
        const matches = await compare(parsed.data.currentPassword, sessionUser.passwordHash).catch(
          () => false
        );
        if (!matches) {
          res.status(401).json({ error: MESSAGES.wrongCurrentPassword });
          return;
        }
      }

      const newHash = await hash(parsed.data.newPassword, BCRYPT_ROUNDS);
      await database
        .update(users)
        .set({ passwordHash: newHash })
        .where(eq(users.id, sessionUser.id));

      res.json({ ok: true });
    } catch (error) {
      console.error("[Auth] Change password failed", error);
      res.status(503).json({ error: MESSAGES.unavailable });
    }
  });
}
