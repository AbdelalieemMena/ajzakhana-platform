import { COOKIE_NAME, ONE_YEAR_MS, OAUTH_STATE_COOKIE, decodeOAuthState } from "../../shared/const.js";
import { REFERRAL_COOKIE, sanitizeShareToken } from "../../shared/referrals.js";
import { parse as parseCookieHeader } from "cookie";
import type { Express, Request, Response } from "express";
import * as db from "../db.js";
import { getSessionCookieOptions } from "./cookies.js";
import { ENV } from "./env.js";
import { sdk } from "./sdk.js";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");

    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }

    // CSRF guard: the nonce in `state` must match the one-time cookie that
    // startLogin set in the browser that began this login. An attacker can
    // forge `state`, but cannot plant this cookie in the victim's browser.
    const { nonce } = decodeOAuthState(state);
    const expectedNonce = parseCookieHeader(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
    if (!nonce || nonce !== expectedNonce) {
      res.status(403).json({ error: "invalid oauth state" });
      return;
    }
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }

      const referralToken = sanitizeShareToken(
        parseCookieHeader(req.headers.cookie ?? "")[REFERRAL_COOKIE]
      );
      let referredByShareToken: string | null = null;
      if (referralToken) {
        try {
          const share = await db.getPublicAchievementShare(referralToken);
          if (share) referredByShareToken = referralToken;
        } catch {
          referredByShareToken = null;
        }
      }

      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: new Date(),
        referredByShareToken: referredByShareToken ?? undefined,
      });

      if (!ENV.cookieSecret.trim() && ENV.isProduction) {
        res.status(500).json({ error: "JWT_SECRET is required" });
        return;
      }

      // upsertUser returns quietly when the database is unavailable, so without
      // this the login would set a valid cookie for a user that was never
      // stored: the browser looks signed in, every later request is rejected as
      // "User not found", and an operator's admin promotion is silently lost.
      const stored = await db.getUserByOpenId(userInfo.openId);
      if (!stored) {
        console.error("[Auth] Sign-in aborted: user could not be stored", {
          openId: userInfo.openId,
        });
        res.status(503).json({ error: "تعذّر إتمام تسجيل الدخول الآن. حاول بعد قليل." });
        return;
      }

      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.redirect(302, "/");
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
