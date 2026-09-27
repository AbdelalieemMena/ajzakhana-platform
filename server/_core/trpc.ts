import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '../../shared/const.js';
import { canAccessAdmin } from "../../shared/rootAdmin.js";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context.js";
import { GENERIC_ERROR_MESSAGE, isUserFacingMessage } from "./errors.js";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
  // A plain Error thrown from a procedure reaches the client as an
  // INTERNAL_SERVER_ERROR carrying its own message. In production that message
  // is only kept when it is copy written for the user (see ./errors.ts); a
  // database error or an internal English message becomes the generic line.
  // The original is logged by the adapter's onError (server/_core/app.ts).
  errorFormatter({ shape, error }) {
    if (
      process.env.NODE_ENV === "production" &&
      error.code === "INTERNAL_SERVER_ERROR" &&
      !(error.cause instanceof TRPCError) &&
      error.cause !== undefined &&
      !isUserFacingMessage(error.cause, error.message)
    ) {
      return { ...shape, message: GENERIC_ERROR_MESSAGE };
    }
    return shape;
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || !canAccessAdmin(ctx.user)) {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
);
