import { TRPCError } from "@trpc/server";
import { canAccessAdmin } from "../shared/rootAdmin.js";
import { GENERIC_ERROR_MESSAGE, isDatabaseError } from "./_core/errors.js";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc.js";
import {
  exportLaunchNoticeAudience,
  getMyOrganization,
  getPublicBillingCatalog,
  getRoomAccessSnapshot,
  getUnifiedBusinessOverview,
  inviteOrganizationMember,
  listAdminAlerts,
  listBusinessUsers,
  listMyAlerts,
  listMySubscriptionOrders,
  previewCheckoutAmount,
  removeOrganizationMember,
  resolveSupportContact,
  reviewSubscriptionOrder,
  revokeAccessGrant,
  saveAccessGrant,
  saveBusinessDiscount,
  saveBusinessPaymentMethod,
  saveBusinessPlan,
  getUserAccessStatus,
  isRootAdmin,
  issueOperatorPasswordResetLink,
  setAdminRole,
  submitSubscriptionOrder,
  recordAdminAudit,
} from "./business.db.js";
import {
  accessGrantInput,
  adminUserListInput,
  businessDiscountInput,
  businessPaymentMethodInput,
  businessPlanInput,
  checkoutInput,
  orgInviteInput,
  orgMemberInput,
  previewCheckoutInput,
  revokeAccessInput,
  adminRoleInput,
  reviewOrderInput,
  adminAnalyticsInput,
  adminActivityLogInput,
  supportTicketInput,
  supportTicketListInput,
  supportTicketResolveInput,
} from "./product.validation.js";
import { loadOperatorMetrics } from "./metrics.js";
import { randomBytes } from "node:crypto";
import { createLinkToken, getTelegramStatus, setDailyMessageEnabled, setTelegramDeliveryMode, setWeeklyReportEnabled, unlinkTelegram } from "./telegram/bot.js";
import { TELEGRAM_LINK_TOKEN_BYTES, telegramDeepLink } from "../shared/telegram.js";
import {
  getActivityLog,
  getAnalytics,
  getDashboardKpis,
  getRoomsOverview,
  getSubscriptionsOverview,
} from "./admin.analytics.db.js";
import {
  countSupportTicketsByStatus,
  createSupportTicket,
  listMySupportTickets,
  listSupportTickets,
  setSupportTicketStatus,
} from "./support.db.js";
import { z } from "zod";

const ownerAdminProcedure = adminProcedure.use(({ ctx, next }) => {
  if (!isRootAdmin(ctx.user))
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "هذه العملية متاحة لمالك أجزخانة فقط",
    });
  return next({ ctx });
});

function asTrpc(error: unknown): never {
  // A driver error is our failure, not a bad request, and its message names
  // tables, constraints and parameters. Log it; tell the user only that it
  // did not go through.
  if (isDatabaseError(error)) {
    console.error("[business] database error", error);
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: GENERIC_ERROR_MESSAGE, cause: error });
  }
  const message = error instanceof Error ? error.message : "تعذر إتمام العملية";
  throw new TRPCError({ code: "BAD_REQUEST", message });
}

export const businessRouter = router({
  catalog: publicProcedure.query(() => getPublicBillingCatalog()),
  // Public on purpose: the landing page and the support hub need it before a
  // visitor signs in, and it is the route offered when something else fails.
  supportContact: publicProcedure.query(() => resolveSupportContact()),
  access: router({
    status: protectedProcedure.query(({ ctx }) =>
      getUserAccessStatus(ctx.user.id)
    ),
    rooms: protectedProcedure.query(({ ctx }) =>
      getRoomAccessSnapshot(ctx.user.id, canAccessAdmin(ctx.user) ? "admin" : ctx.user.role)
    ),
  }),
  // In-app alert feeds. Polled by the bell on each surface at the NFR-PRF-03
  // floor; no push provider is involved on either side.
  alerts: router({
    admin: adminProcedure.query(() => listAdminAlerts()),
    mine: protectedProcedure.query(({ ctx }) => listMyAlerts(ctx.user.id)),
  }),
  checkout: router({
    preview: protectedProcedure
      .input(previewCheckoutInput)
      .query(async ({ ctx, input }) => {
        try {
          return await previewCheckoutAmount(input.planId, input.discountCode, ctx.user.email);
        } catch (error) {
          asTrpc(error);
        }
      }),
    submit: protectedProcedure
      .input(checkoutInput)
      .mutation(async ({ ctx, input }) => {
        try {
          return await submitSubscriptionOrder({
            userId: ctx.user.id,
            planId: input.planId,
            provider: input.provider,
            transferReference: input.transferReference,
            discountCode: input.discountCode,
            userEmail: ctx.user.email,
          });
        } catch (error) {
          asTrpc(error);
        }
      }),
    mine: protectedProcedure.query(({ ctx }) =>
      listMySubscriptionOrders(ctx.user.id)
    ),
  }),
  organization: router({
    mine: protectedProcedure.query(({ ctx }) => getMyOrganization(ctx.user.id)),
    invite: protectedProcedure
      .input(orgInviteInput)
      .mutation(async ({ ctx, input }) => {
        try {
          return await inviteOrganizationMember(ctx.user.id, input.email);
        } catch (error) {
          asTrpc(error);
        }
      }),
    remove: protectedProcedure
      .input(orgMemberInput)
      .mutation(async ({ ctx, input }) => {
        try {
          return await removeOrganizationMember(ctx.user.id, input.userId);
        } catch (error) {
          asTrpc(error);
        }
      }),
  }),
  telegram: router({
    status: protectedProcedure.query(({ ctx }) => getTelegramStatus(ctx.user.id)),
    // A mutation, not a query: it mints a credential and retires the previous
    // one, so it must not be re-run by a cache refetch.
    createLink: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        // base64url of 24 random bytes: inside Telegram's deep-link alphabet
        // and its 64-character payload limit.
        const token = randomBytes(TELEGRAM_LINK_TOKEN_BYTES).toString("base64url");
        const created = await createLinkToken(ctx.user.id, token);
        return { url: telegramDeepLink(token), expiresAt: created.expiresAt };
      } catch (error) {
        asTrpc(error);
      }
    }),
    setDeliveryMode: protectedProcedure
      .input(z.object({
        mode: z.enum(["in_app", "bot", "room"]),
        roomId: z.number().int().positive().nullable().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          return await setTelegramDeliveryMode({ userId: ctx.user.id, mode: input.mode, roomId: input.roomId ?? null });
        } catch (error) {
          asTrpc(error);
        }
      }),
    setDailyMessage: protectedProcedure
      .input(z.object({ enabled: z.boolean() }))
      .mutation(async ({ ctx, input }) => {
        try {
          return await setDailyMessageEnabled(ctx.user.id, input.enabled);
        } catch (error) {
          asTrpc(error);
        }
      }),
    setWeeklyReport: protectedProcedure
      .input(z.object({ enabled: z.boolean() }))
      .mutation(async ({ ctx, input }) => {
        try {
          return await setWeeklyReportEnabled(ctx.user.id, input.enabled);
        } catch (error) {
          asTrpc(error);
        }
      }),
    unlink: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        return await unlinkTelegram(ctx.user.id);
      } catch (error) {
        asTrpc(error);
      }
    }),
  }),

  // Student side of the ticket box. Creating a ticket is not an admin action.
  support: router({
    createTicket: protectedProcedure
      .input(supportTicketInput)
      .mutation(async ({ ctx, input }) => {
        try {
          return await createSupportTicket({ userId: ctx.user.id, ...input });
        } catch (error) {
          asTrpc(error);
        }
      }),
    myTickets: protectedProcedure.query(({ ctx }) => listMySupportTickets(ctx.user.id)),
  }),
  admin: router({
    overview: adminProcedure.query(() => getUnifiedBusinessOverview()),
    users: adminProcedure
      .input(adminUserListInput)
      .query(({ input }) => listBusinessUsers(input.search, input.limit)),
    savePlan: adminProcedure
      .input(businessPlanInput)
      .mutation(({ ctx, input }) =>
        saveBusinessPlan({ actorUserId: ctx.user.id, ...input })
      ),
    grantAccess: adminProcedure
      .input(accessGrantInput)
      .mutation(({ ctx, input }) =>
        saveAccessGrant({ actorUserId: ctx.user.id, ...input })
      ),
    revokeAccess: adminProcedure
      .input(revokeAccessInput)
      .mutation(({ ctx, input }) => revokeAccessGrant(ctx.user.id, input.id)),
    savePaymentMethod: adminProcedure
      .input(businessPaymentMethodInput)
      .mutation(async ({ ctx, input }) => {
        try {
          return await saveBusinessPaymentMethod({ actorUserId: ctx.user.id, ...input });
        } catch (error) {
          asTrpc(error);
        }
      }),
    saveDiscount: adminProcedure
      .input(businessDiscountInput)
      .mutation(({ ctx, input }) =>
        saveBusinessDiscount({ actorUserId: ctx.user.id, ...input })
      ),
    reviewOrder: adminProcedure
      .input(reviewOrderInput)
      .mutation(async ({ ctx, input }) => {
        try {
          return await reviewSubscriptionOrder({ actorUserId: ctx.user.id, ...input });
        } catch (error) {
          asTrpc(error);
        }
      }),
    exportNotice: adminProcedure.query(() => exportLaunchNoticeAudience()),

    // Operator panel reads. adminProcedure already refuses a non-admin with
    // FORBIDDEN, so the check is not repeated per procedure.
    dashboardKpis: adminProcedure.query(() => getDashboardKpis()),
    roomsOverview: adminProcedure.query(() => getRoomsOverview()),
    subscriptionsOverview: adminProcedure.query(() => getSubscriptionsOverview()),
    analytics: adminProcedure
      .input(adminAnalyticsInput)
      .query(({ input }) => getAnalytics(input.days)),
    activityLog: adminProcedure
      .input(adminActivityLogInput)
      .query(({ input }) => getActivityLog(input.limit)),

    ticketCounts: adminProcedure.query(() => countSupportTicketsByStatus()),
    listTickets: adminProcedure
      .input(supportTicketListInput)
      .query(({ input }) => listSupportTickets(input.status)),
    resolveTicket: adminProcedure
      .input(supportTicketResolveInput)
      .mutation(async ({ ctx, input }) => {
        try {
          const ticket = await setSupportTicketStatus({
            id: input.id,
            status: input.status,
            adminNote: input.adminNote ?? null,
            adminId: ctx.user.id,
          });
          // Same audit trail as every other operator action, so the activity
          // feed shows support work beside payments and grants.
          await recordAdminAudit({
            actorUserId: ctx.user.id,
            action: input.status === "resolved" ? "resolve_ticket" : "update_ticket",
            targetType: "support_ticket",
            targetId: ticket.id,
            metadata: { userId: ticket.userId, subject: ticket.subject, status: input.status },
          });
          return ticket;
        } catch (error) {
          asTrpc(error);
        }
      }),
    metrics: adminProcedure
      .input(z.object({ days: z.number().int().min(1).max(90).optional() }).optional())
      .query(({ input }) => loadOperatorMetrics({ days: input?.days })),
    setAdminRole: ownerAdminProcedure
      .input(adminRoleInput)
      .mutation(({ ctx, input }) =>
        setAdminRole({
          actorUserId: ctx.user.id,
          targetUserId: input.userId,
          makeAdmin: input.makeAdmin,
        })
      ),
    issuePasswordResetLink: adminProcedure
      .input(z.object({ userId: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        try {
          return await issueOperatorPasswordResetLink({
            actorUserId: ctx.user.id,
            actorEmail: ctx.user.email,
            targetUserId: input.userId,
          });
        } catch (error) {
          asTrpc(error);
        }
      }),
  }),
});
