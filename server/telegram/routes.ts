// Telegram HTTP surface: one webhook and two scheduled endpoints.
//
// The schedule is Vercel Cron (see vercel.json), not node-cron. This app is a
// serverless function — server.ts exports the express app and never listens —
// so no process exists between requests for a timer to fire in. Cron calls
// these endpoints; they do the work and return.
import type { Express, Request, Response } from "express";

import {
  TELEGRAM_DAILY_PATH,
  TELEGRAM_SECRET_HEADER,
  TELEGRAM_WEBHOOK_PATH,
  TELEGRAM_WEEKLY_PATH,
  secretMatches,
} from "../../shared/telegram.js";
import { isAuthorizedCronRequest, processDueReminders } from "../reminders.js";
import { telegramWebhookSecret } from "./api.js";
import { handleUpdate, sendDailyMessage, sendWeeklyLeaderboard, sendWeeklyReports, type TelegramUpdate } from "./bot.js";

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

    // Do the work, then answer. On Vercel the function may be frozen as soon
    // as the response is sent, so work started after it can simply never run.
    // A failure is logged and still acknowledged with 200: Telegram redelivers
    // anything it does not see acknowledged, and a redelivered /start would try
    // to spend a token that the first delivery already spent.
    try {
      await handleUpdate(req.body as TelegramUpdate);
    } catch (error) {
      console.error("[Telegram] webhook failed", error);
    }
    res.sendStatus(200);
  });

  // Vercel Cron issues GET; a manual trigger during setup is easier as POST.
  // One handler registered for both, rather than re-dispatching through
  // express's private router.
  const scheduled = (
    run: () => Promise<unknown>,
    label: string
  ) => async (req: Request, res: Response) => {
    if (!isAuthorizedCronRequest(req)) {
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

  // Daily cron sends the group morning message and sweeps academic reminders
  // (upcoming exams & overdue room goals) so Vercel Hobby still delivers them
  // once a day even without a separate minute-level cron.
  const daily = scheduled(async () => {
    const results = await Promise.allSettled([
      sendDailyMessage(),
      processDueReminders({ includeTimeBased: false }),
    ]);
    return {
      daily: results[0].status === "fulfilled" ? results[0].value : { sent: false, reason: "failed" },
      reminders: results[1].status === "fulfilled" ? results[1].value : { ok: false, reason: "failed" },
    };
  }, "daily");
  // The Friday cron does both: the group leaderboard and one personal report
  // per linked student. Reports run even if the leaderboard throws — a failure
  // to post to the group is not a reason to withhold everyone's own week.
  const weekly = scheduled(async () => {
    const results = await Promise.allSettled([sendWeeklyLeaderboard(), sendWeeklyReports()]);
    return {
      leaderboard: results[0].status === "fulfilled" ? results[0].value : { sent: false, reason: "failed" },
      reports: results[1].status === "fulfilled" ? results[1].value : { sent: 0, reason: "failed" },
    };
  }, "weekly");

  app.get(TELEGRAM_DAILY_PATH, daily);
  app.post(TELEGRAM_DAILY_PATH, daily);
  app.get(TELEGRAM_WEEKLY_PATH, weekly);
  app.post(TELEGRAM_WEEKLY_PATH, weekly);
}
