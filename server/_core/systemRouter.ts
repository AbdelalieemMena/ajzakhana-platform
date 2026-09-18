import { z } from "zod";
import { adminProcedure, publicProcedure, router } from "./trpc.js";

export const systemRouter = router({
  health: publicProcedure
    .input(
      z.object({
        timestamp: z.number().min(0, "timestamp cannot be negative"),
      })
    )
    .query(() => ({
      ok: true,
    })),

  // notifyOwner is gone with the provider that delivered it. There is no mail or
  // push channel in scope (NFR-CST-01), so the operator reads the dashboard
  // rather than being pushed to.
});
