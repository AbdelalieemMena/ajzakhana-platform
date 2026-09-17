import { describe, expect, it } from "vitest";

describe("ci probe", () => {
  it("fails on purpose so the Test suite job must go red", () => {
    expect(true).toBe(false);
  });
});
