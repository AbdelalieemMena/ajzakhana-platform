import { COOKIE_NAME } from "../shared/const.js";
import {
  getAcademicProfile,
  getNotificationPreference,
  getUnreadReminderEvents,
  markReminderEventSeen,
  saveAcademicProfile,
  saveNotificationPreference,
} from "./db.js";
import { getSessionCookieOptions } from "./_core/cookies.js";
import { systemRouter } from "./_core/systemRouter.js";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc.js";
import { academicProfileInput, notificationPreferenceInput, personalProfileInput, reminderEventIdInput } from "./profile.validation.js";
import { normalizeProfileForStorage } from "../shared/personalProfile.js";
import { parse as parseCookie } from "cookie";
import { syncUserReminderSchedule } from "./reminders.js";
import { productRouter } from "./product.router.js";
import { businessRouter } from "./business.router.js";
import { getPrayerTimesByCity, getPrayerTimesByCoordinates } from "./prayer.js";
import { z } from "zod";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    // The context carries the whole users row; the bcrypt hash must never leave
    // the server, so the client gets every other column and not that one.
    me: publicProcedure.query(opts => {
      if (!opts.ctx.user) return null;
      const { passwordHash: _passwordHash, ...safeUser } = opts.ctx.user;
      return safeUser;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  profile: router({
    getAcademic: protectedProcedure.query(async ({ ctx }) => (await getAcademicProfile(ctx.user.id)) ?? null),
    saveAcademic: protectedProcedure
      .input(academicProfileInput)
      .mutation(({ ctx, input }) => saveAcademicProfile({ userId: ctx.user.id, ...input })),
    savePersonal: protectedProcedure
      .input(personalProfileInput)
      .mutation(({ ctx, input }) =>
        saveAcademicProfile({
          userId: ctx.user.id,
          ...normalizeProfileForStorage(input),
        })
      ),
  }),
  notifications: router({
    get: protectedProcedure.query(async ({ ctx }) => (await getNotificationPreference(ctx.user.id)) ?? null),
    save: protectedProcedure
      .input(notificationPreferenceInput)
      .mutation(({ ctx, input }) => saveNotificationPreference({ userId: ctx.user.id, ...input })),
    syncSchedule: protectedProcedure.mutation(async ({ ctx }) => {
      const preference = await getNotificationPreference(ctx.user.id);
      if (!preference) throw new Error("Save notification preferences before syncing a schedule");
      if (process.env.NODE_ENV !== "production") {
        return { configured: false, channel: "in_app" as const, telegramLinked: false, pendingDeployment: true, nextExecutionAt: null };
      }
      const sessionToken = parseCookie(ctx.req.headers.cookie ?? "")[COOKIE_NAME] ?? "";
      const result = await syncUserReminderSchedule(preference, sessionToken);
      return { ...result, pendingDeployment: false };
    }),
    pending: protectedProcedure.query(({ ctx }) => getUnreadReminderEvents(ctx.user.id)),
    markSeen: protectedProcedure.input(reminderEventIdInput).mutation(({ ctx, input }) => markReminderEventSeen(ctx.user.id, input.id)),
  }),
  prayer: router({
    get: protectedProcedure.input(z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }).optional()).query(async ({ ctx, input }) => {
      if (input) return getPrayerTimesByCoordinates(input.latitude, input.longitude);
      const preference = await getNotificationPreference(ctx.user.id);
      if (!preference?.locationCity || !preference.locationCountry) return null;
      return getPrayerTimesByCity(preference.locationCity, preference.locationCountry);
    }),
  }),
  product: productRouter,
  business: businessRouter,
});

export type AppRouter = typeof appRouter;
