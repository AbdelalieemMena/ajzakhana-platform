import { describe, expect, it } from "vitest";
import { createObservabilityState } from "./_core/observability";

describe("observability state", () => {
  it("tracks server errors, oversized payloads, and tRPC latency", () => {
    const state = createObservabilityState();

    state.record({
      method: "GET",
      path: "/api/trpc/today.summary",
      status: 200,
      durationMs: 24,
    });
    state.record({
      method: "POST",
      path: "/api/trpc/space.create",
      status: 500,
      durationMs: 87,
    });
    state.record({
      method: "POST",
      path: "/api/trpc/space.create",
      status: 413,
      durationMs: 3,
    });

    expect(state.snapshot()).toEqual({
      requests: 3,
      errors5xx: 1,
      payloadTooLarge: 1,
      trpcRequests: 3,
      trpcErrorRequests: 2,
      trpcTotalDurationMs: 114,
      trpcMaxDurationMs: 87,
    });
  });

  it("keeps non-tRPC requests out of latency counters", () => {
    const state = createObservabilityState();
    state.record({
      method: "GET",
      path: "/api/health?secret=never-log-this",
      status: 200,
      durationMs: 5,
    });

    expect(state.snapshot()).toEqual({
      requests: 1,
      errors5xx: 0,
      payloadTooLarge: 0,
      trpcRequests: 0,
      trpcErrorRequests: 0,
      trpcTotalDurationMs: 0,
      trpcMaxDurationMs: 0,
    });
  });
});
