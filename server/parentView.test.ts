// Features 7 and 9: the two places in this sprint where a string from one user
// is handed to another. Both are security boundaries, so both are tested as
// such rather than as formatting.
import { describe, expect, it } from "vitest";

import {
  describeResourceHost,
  guessResourceType,
  isSafeResourceUrl,
  RESOURCE_TYPES,
} from "../shared/resources";
import { describeLastActive, escapeHtml, renderParentPage } from "../shared/parentPage";

describe("resource URLs", () => {
  it("accepts http and https", () => {
    expect(isSafeResourceUrl("https://example.com/notes.pdf")).toBe(true);
    expect(isSafeResourceUrl("http://example.com")).toBe(true);
    expect(isSafeResourceUrl("  https://example.com  ")).toBe(true);
  });

  it("refuses the schemes that would run code in another member's session", () => {
    // This is the whole point of the check: a room resource is a link other
    // students click.
    expect(isSafeResourceUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeResourceUrl("JavaScript:alert(1)")).toBe(false);
    expect(isSafeResourceUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeResourceUrl("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeResourceUrl("file:///etc/passwd")).toBe(false);
  });

  it("refuses what is not a URL at all", () => {
    expect(isSafeResourceUrl("")).toBe(false);
    expect(isSafeResourceUrl("   ")).toBe(false);
    expect(isSafeResourceUrl("example.com")).toBe(false);
  });

  it("shows a readable host and guesses a type", () => {
    expect(describeResourceHost("https://www.example.com/a/b")).toBe("example.com");
    expect(describeResourceHost("not a url")).toBe("");
    expect(guessResourceType("https://x.com/notes.PDF")).toBe("pdf");
    expect(guessResourceType("https://youtu.be/abc")).toBe("video");
    expect(guessResourceType("https://example.com")).toBe("link");
    expect(RESOURCE_TYPES).toContain(guessResourceType("https://example.com"));
  });
});

describe("parent page escaping", () => {
  it("escapes the characters that would break out of HTML", () => {
    expect(escapeHtml('<script>')).toBe("&lt;script&gt;");
    expect(escapeHtml('" onload="x')).toBe("&quot; onload=&quot;x");
    expect(escapeHtml("it's")).toBe("it&#39;s");
    // Ampersand first, or the other escapes get double-encoded.
    expect(escapeHtml("a & <b>")).toBe("a &amp; &lt;b&gt;");
  });

  it("neutralises a display name that is a script tag", () => {
    // The page interpolates a name into raw HTML rather than going through
    // React, so this is an injection rather than a typo if it is wrong. The
    // attacker here is a student who renamed themselves and sent the link to
    // a parent.
    const html = renderParentPage(
      {
        firstName: '<img src=x onerror="alert(1)">',
        streak: 3,
        tasksThisWeek: 5,
        studyHoursThisWeek: 4.5,
        roomCount: 2,
        lastActiveDate: "2026-09-25",
      },
      "ok"
    );
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x");
    expect(html).not.toContain('onerror="alert(1)"');
  });

  it("shows the four counts and nothing more personal", () => {
    const html = renderParentPage(
      {
        firstName: "سارة",
        streak: 7,
        tasksThisWeek: 12,
        studyHoursThisWeek: 9.5,
        roomCount: 3,
        lastActiveDate: "2026-09-25",
      },
      "ok"
    );
    expect(html).toContain("سارة");
    expect(html).toContain("7");
    expect(html).toContain("12");
    expect(html).toContain("9.5");
    // No contact details, and a robots directive so it is never indexed.
    expect(html).not.toContain("@");
    expect(html).toContain("noindex");
    expect(html).toContain('dir="rtl"');
  });

  it("gives a revoked link and a guessed one the same page", () => {
    // A different answer would confirm that a token had once existed.
    const missing = renderParentPage(null, "missing");
    expect(missing).toContain("مش شغّال");
    expect(missing).not.toContain('class="stat"');
    expect(missing).not.toContain('class="grid"');
  });

  it("says so plainly when the read failed, rather than showing zeros", () => {
    const unavailable = renderParentPage(null, "unavailable");
    expect(unavailable).toContain("تعذّر");
    expect(unavailable).not.toContain('class="stat"');
  });

  it("handles a student who has never been active", () => {
    expect(describeLastActive(null)).toBe("لسه ما بدأش");
    expect(describeLastActive("2026-09-25")).toMatch(/[؀-ۿ\d]/);
  });
});
