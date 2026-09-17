import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

(globalThis as { React?: typeof React }).React = React;
import { describe, expect, it, vi } from "vitest";
import {
  NOVEMBER_BANNER_BODY,
  NOVEMBER_BANNER_CTA,
  NOVEMBER_BANNER_DISMISS,
  NOVEMBER_BANNER_HEADING,
  shouldShowNovemberBanner,
} from "../shared/saasPlans";

const auth = vi.hoisted(() => ({
  user: { id: 7, name: "طالب أجزخانة" } as { id: number; name: string } | null,
}));

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => ({ user: auth.user }),
}));

vi.mock("wouter", () => ({
  Link: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: string;
    className?: string;
  }) => createElement("a", { href, className }, children),
}));

import { NovemberBanner } from "../client/src/components/NovemberBanner";

describe("shouldShowNovemberBanner", () => {
  it("shows before 1 November, hides for a week after dismiss, then returns", () => {
    const before = new Date("2026-10-15T12:00:00+02:00");
    const dismissed = new Date("2026-10-15T12:00:00+02:00").toISOString();
    expect(shouldShowNovemberBanner(before, null)).toBe(true);
    expect(shouldShowNovemberBanner(new Date("2026-10-21T11:00:00+02:00"), dismissed)).toBe(false);
    expect(shouldShowNovemberBanner(new Date("2026-10-22T12:00:00+02:00"), dismissed)).toBe(true);
    expect(shouldShowNovemberBanner(before, "not-a-date")).toBe(true);
  });

  it("stops entirely once paid rooms begin in Africa/Cairo", () => {
    expect(shouldShowNovemberBanner(new Date("2026-11-01T00:00:00+02:00"), null)).toBe(false);
    expect(shouldShowNovemberBanner(new Date("2026-11-02T08:00:00+02:00"), null)).toBe(false);
  });
});

describe("NovemberBanner", () => {
  it("announces the 1 November change in Arabic with a pricing link", () => {
    auth.user = { id: 7, name: "طالب أجزخانة" };
    const html = renderToStaticMarkup(
      createElement(NovemberBanner, { now: new Date("2026-10-15T12:00:00+02:00") })
    );
    expect(html).toContain(NOVEMBER_BANNER_HEADING);
    expect(html).toContain(NOVEMBER_BANNER_BODY);
    expect(html).toContain(NOVEMBER_BANNER_CTA);
    expect(html).toContain(NOVEMBER_BANNER_DISMISS);
    expect(html).toContain('href="/pricing"');
    expect(html).toContain("font-display");
    expect(html).toContain("#371931");
    expect(html).toContain("#fff3e5");
    expect(html).toContain("#9b7b3d");
    expect(NOVEMBER_BANNER_HEADING + NOVEMBER_BANNER_BODY + NOVEMBER_BANNER_CTA + NOVEMBER_BANNER_DISMISS).not.toMatch(/[A-Za-z]/);
    expect(html).not.toContain("urgent");
    expect(html).not.toContain("Subscribe");
  });

  it("does not render for a visitor or after 1 November", () => {
    auth.user = null;
    expect(
      renderToStaticMarkup(
        createElement(NovemberBanner, { now: new Date("2026-10-15T12:00:00+02:00") })
      )
    ).toBe("");

    auth.user = { id: 7, name: "طالب أجزخانة" };
    expect(
      renderToStaticMarkup(
        createElement(NovemberBanner, { now: new Date("2026-11-01T00:00:00+02:00") })
      )
    ).toBe("");
  });

  it("lives on the student shell only and does not duplicate the old notice", async () => {
    const fs = await import("node:fs/promises");
    const app = await fs.readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
    const layout = await fs.readFile(
      new URL("../client/src/components/DashboardLayout.tsx", import.meta.url),
      "utf8"
    );
    expect(app).toContain("<NovemberBanner />");
    expect(app).toContain("!operator ?");
    expect(layout).not.toContain("NovemberBanner");
    expect(layout).not.toContain("SubscriptionNotice");
  });
});
