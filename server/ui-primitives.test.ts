// The shared design primitives.
//
// These guard the things that were actually wrong before the primitives
// existed: a badge palette with a failing tone, a switch that moved the wrong
// way in RTL, and a card painted the same colour as the page it sits on. All
// three looked fine and none of them announced itself.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Login reaches for wouter's router, which wants a browser location. Stubbed
// rather than rendered inside a router: what this asserts is the composition,
// not the navigation.
vi.mock("wouter", () => ({ useLocation: () => ["/login", vi.fn()] }));
vi.mock("@/lib/trpc", () => ({ trpc: { useUtils: () => ({ auth: { me: { invalidate: vi.fn() } } }) } }));

import {
  IconTile,
  SectionGroup,
  SettingToggle,
  StatusPill,
  Surface,
  surfaceCard,
} from "../client/src/components/ui/surface";
import { StatusBadge } from "../client/src/pages/super-admin/widgets";
import Login from "../client/src/pages/Login";

describe("card surface", () => {
  it("is lighter than the page rather than the same colour as it", () => {
    // #fff3e5 IS the page background. A card painted with it measures 1.00:1
    // against the canvas and is readable only by its border.
    expect(surfaceCard).toContain("bg-white/70");
    expect(surfaceCard).not.toContain("bg-[#fff3e5]");
  });

  it("carries the radius, border and the dark ring", () => {
    const html = renderToStaticMarkup(createElement(Surface, null, "x"));
    for (const token of [
      "rounded-2xl",
      "border-[#ead9dd]",
      "shadow-sm",
      "dark:bg-[#2a1525]",
      "dark:ring-1",
    ]) {
      expect(html).toContain(token);
    }
  });
});

describe("status pills", () => {
  it("gives every tone a dark variant", () => {
    // The operator panel's old badge map had none, so a tone that worked on
    // white had nothing to fall back to anywhere else.
    for (const tone of ["success", "warning", "danger", "info", "neutral", "teal"] as const) {
      const html = renderToStaticMarkup(createElement(StatusPill, { tone }, "حالة"));
      expect(html, tone).toContain("dark:");
    }
  });

  it("no longer uses the pairing that measured 3.69:1", () => {
    // #B86A1E on #FFF1DE was the "قيد المراجعة" pill on the payments queue.
    const html = renderToStaticMarkup(createElement(StatusPill, { tone: "warning" }, "قيد المراجعة"));
    expect(html).not.toContain("#B86A1E");
    expect(html).not.toContain("#FFF1DE");
  });

  it("keeps the dark teal text lifted off its own wash", () => {
    // #4a9d91 on a 20% wash of itself over #2a1525 is 4.05:1; #7fc4b8 is 6.51.
    const html = renderToStaticMarkup(createElement(StatusPill, { tone: "teal" }, "نشط"));
    expect(html).toContain("dark:text-[#7fc4b8]");
  });

  it("is the same component the operator panel badge renders", () => {
    const badge = renderToStaticMarkup(createElement(StatusBadge, { label: "مؤكد", tone: "success" }));
    const pill = renderToStaticMarkup(createElement(StatusPill, { tone: "success" }, "مؤكد"));
    expect(badge).toBe(pill);
  });
});

describe("setting toggle", () => {
  const render = (checked: boolean) =>
    renderToStaticMarkup(
      createElement(SettingToggle, {
        checked,
        onChange: () => undefined,
        title: "تفعيل الأصوات",
        description: "نغمة هادئة عند اكتمال الجلسة.",
      })
    );

  it("is a real checkbox, so it stays keyboard-operable", () => {
    expect(render(false)).toContain('type="checkbox"');
  });

  it("moves the knob away from the start edge when on", () => {
    // RTL: off rests where reading begins (the start/right edge) and the knob
    // travels toward the end as it turns on. The reverse is the mirror image
    // of the gesture a switch should make.
    expect(render(false)).toContain("start-0.5");
    expect(render(true)).toContain("start-[1.375rem]");
  });

  it("shows its label and description", () => {
    const html = render(true);
    expect(html).toContain("تفعيل الأصوات");
    expect(html).toContain("نغمة هادئة عند اكتمال الجلسة.");
  });
});

describe("grouping", () => {
  it("renders the group title as a real heading", () => {
    const html = renderToStaticMarkup(
      createElement(SectionGroup, { label: "مساحتك", title: "الإعدادات" }, "x")
    );
    expect(html).toContain("<h2");
    expect(html).toContain("section-kicker");
  });

  it("tints the icon tile rather than filling it, so one tile suits any ground", () => {
    const html = renderToStaticMarkup(createElement(IconTile, { tone: "teal" }, "i"));
    expect(html).toMatch(/bg-ajzakhana-teal\/\d+/);
  });
});

describe("sign-in screen", () => {
  it("stands on the same photograph as the splash, with the app mark", async () => {
    const html = renderToStaticMarkup(createElement(Login));
    expect(html).toContain("auth-photo");
    expect(html).toContain("auth-scrim");
    expect(html).toContain("/logos/favicon-dark.png");

    // The header sits on the photo, so it is cream — not the plum it used to
    // be on a cream page. Cream over the scrim is 9.19:1 at its worst, where
    // the photo is brightest.
    expect(html).toContain("text-[#fff3e5]");

    const css = await import("node:fs/promises").then(fs =>
      fs.readFile(new URL("../client/src/index.css", import.meta.url), "utf8")
    );
    // Same file as the splash, served from this repo rather than hotlinked.
    expect(css).toContain("/images/splash-books.jpg");
    expect(css).not.toContain("images.pexels.com/photos/31679271");
  });
});
