// Telegram HTTP surface: one webhook and two scheduled endpoints.
//
// The schedule is Vercel Cron (see vercel.json), not node-cron. This app is a
// serverless function — server.ts exports the express app and never listens —
// so no process exists between requests for a timer to fire in. Cron calls
// these endpoints; they do the work and return.
import type { Express, Request, Response } from "express";

import {
  secretMatches,
  TELEGRAM_DAILY_PATH,
  TELEGRAM_SECRET_HEADER,
  TELEGRAM_WEBHOOK_PATH,
  TELEGRAM_WEEKLY_PATH,
} from "../../shared/telegram.js";
import { telegramWebhookSecret } from "./api.js";
import { handleUpdate, sendDailyMessage, sendWeeklyLeaderboard, type TelegramUpdate } from "./bot.js";

/**
 * Vercel Cron authenticates with `Authorization: Bearer $CRON_SECRET`. Accept
 * that, and also our own header so the endpoints can be triggered by hand
 * during setup. Both are compared without leaking length.
 */
function isAuthorizedSchedule(req: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const header = req.headers.authorization;
    if (typeof header === "string" && secretMatches(header.replace(/^Bearer\s+/i, ""), cronSecret)) {
      return true;
    }
  }
  const webhookSecret = telegramWebhookSecret();
  if (webhookSecret && secretMatches(req.headers[TELEGRAM_SECRET_HEADER], webhookSecret)) return true;
  return false;
}

export function registerTelegramRoutes(app: Express) {
  app.post(TELEGRAM_WEBHOOK_PATH, async (req: Request, res: Response) => {
    const expected = telegramWebhookSecret();
    // Fails closed, and fails closed hardest when nothing is configured: an
    // unset secret must never mean "accept anything", which is exactly what a
    // plain equality check against "" would do.
    if (!secretMatches(req.headers[TELEGRAM_SECRET_HEADER], expected)) {
      res.sendStatus(403);
      return;
    }

    // Answer before doing the work. Telegram redelivers any update it does not
    // see acknowledged quickly, and a redelivered /start would try to spend a
    // token that the first delivery already spent.
    res.sendStatus(200);
    try {
      await handleUpdate(req.body as TelegramUpdate);
    } catch (error) {
      console.error("[Telegram] webhook failed", error);
    }
  });

  // Vercel Cron issues GET; a manual trigger during setup is easier as POST.
  // One handler registered for both, rather than re-dispatching through
  // express's private router.
  const scheduled = (
    run: () => Promise<unknown>,
    label: string
  ) => async (req: Request, res: Response) => {
    if (!isAuthorizedSchedule(req)) {
      res.sendStatus(403);
      return;
    }
    try {
      res.json(await run());
    } catch (error) {
      console.error(`[Telegram] ${label} broadcast failed`, error);
      res.status(502).json({ sent: false, reason: "telegram_error" });
    }
  };

  const daily = scheduled(sendDailyMessage, "daily");
  const weekly = scheduled(sendWeeklyLeaderboard, "weekly");

  app.get(TELEGRAM_DAILY_PATH, daily);
  app.post(TELEGRAM_DAILY_PATH, daily);
  app.get(TELEGRAM_WEEKLY_PATH, weekly);
  app.post(TELEGRAM_WEEKLY_PATH, weekly);
}
