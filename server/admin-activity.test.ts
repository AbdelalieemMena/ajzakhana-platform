// Operator-panel rendering rules. Pure, so CI runs them without Postgres —
// the same reason room-cohort.test.ts is written this way.
//
// The failure these guard against is quiet: a feed that renders `confirm_order`
// to an Arabic-speaking operator, or an expiry warning that never fires, both
// look like working screens.
import { describe, expect, it } from "vitest";

import {
  describeAuditAction,
  describeAuditTarget,
  EXPIRY_WARNING_DAYS,
  isExpiringSoon,
  shortDate,
  sparkHeight,
  SPARK_MAX_PX,
  TICKET_STATUS_LABELS,
  TICKET_STATUS_ORDER,
  ticketStatusTone,
  timeAgo,
} from "../shared/adminActivity";

describe("audit action labels", () => {
  it("translates every verb the audit trail actually writes", () => {
    // These are the exact strings business.db.ts passes to writeAudit. If one
    // is renamed there and not here, the feed silently prints the identifier.
    const written = [
      "confirm_order", "reject_order",
      "grant_access", "grant_scholarship", "revoke_access",
      "create_plan", "update_plan",
      "create_discount", "update_discount",
      "promote_admin", "revoke_admin",
      "issue_password_reset",
      "invite_org_member",
      "resolve_ticket", "update_ticket",
    ];
    for (const action of written) {
      const label = describeAuditAction(action);
      expect(label, action).not.toBe(action);
      expect(label).toMatch(/[؀-ۿ]/);
    }
  });

  it("returns the raw key for an unmapped action rather than inventing a label", () => {
    // An operator seeing `archive_room` learns an unlabelled action exists;
    // a generic "إجراء" would hide it.
    expect(describeAuditAction("archive_room")).toBe("archive_room");
  });

  it("labels targets and appends the id when there is one", () => {
    expect(describeAuditTarget("subscription_order", 4574)).toBe("تحويل 4574");
    expect(describeAuditTarget("support_ticket", 12)).toBe("تذكرة 12");
    expect(describeAuditTarget("user_access_grant", null)).toBe("وصول");
    expect(describeAuditTarget("unknown_thing", 3)).toBe("unknown_thing 3");
  });
});

describe("time ago", () => {
  const now = new Date("2026-09-25T12:00:00Z");

  it("reads in Arabic at each scale", () => {
    expect(timeAgo(new Date("2026-09-25T11:59:30Z"), now)).toBe("الآن");
    expect(timeAgo(new Date("2026-09-25T11:30:00Z"), now)).toBe("منذ 30 دقيقة");
    expect(timeAgo(new Date("2026-09-25T09:00:00Z"), now)).toBe("منذ 3 ساعة");
    expect(timeAgo(new Date("2026-09-22T12:00:00Z"), now)).toBe("منذ 3 يومًا");
    expect(timeAgo(new Date("2026-07-25T12:00:00Z"), now)).toBe("منذ 2 شهرًا");
    expect(timeAgo(new Date("2024-09-25T12:00:00Z"), now)).toBe("منذ 2 سنة");
  });

  it("never prints a negative age when the client clock runs behind the server", () => {
    expect(timeAgo(new Date("2026-09-25T12:05:00Z"), now)).toBe("الآن");
  });

  it("returns a dash for an unparseable timestamp", () => {
    expect(timeAgo("not a date", now)).toBe("—");
  });
});

describe("subscription expiry warning", () => {
  it("flags a grant inside the warning window, and the boundary day itself", () => {
    expect(isExpiringSoon(0)).toBe(true);
    expect(isExpiringSoon(1)).toBe(true);
    expect(isExpiringSoon(EXPIRY_WARNING_DAYS)).toBe(true);
  });

  it("leaves anything past the window unflagged", () => {
    expect(isExpiringSoon(EXPIRY_WARNING_DAYS + 1)).toBe(false);
    expect(isExpiringSoon(365)).toBe(false);
  });
});

describe("sparkline bars", () => {
  it("scales to the tallest day and never exceeds the cap", () => {
    expect(sparkHeight(10, 10)).toBe(SPARK_MAX_PX);
    expect(sparkHeight(5, 10)).toBe(Math.round(SPARK_MAX_PX / 2));
    expect(sparkHeight(10, 10)).toBeLessThanOrEqual(SPARK_MAX_PX);
  });

  it("gives a zero day a visible stub, so it reads as a real zero not missing data", () => {
    expect(sparkHeight(0, 10)).toBe(2);
  });

  it("survives an all-zero window without dividing by zero", () => {
    expect(sparkHeight(0, 0)).toBe(2);
    expect(Number.isFinite(sparkHeight(3, 0))).toBe(true);
  });
});

describe("ticket status", () => {
  it("covers every status the tabs offer", () => {
    for (const status of TICKET_STATUS_ORDER) {
      expect(TICKET_STATUS_LABELS[status]).toMatch(/[؀-ۿ]/);
      expect(ticketStatusTone(status)).not.toBe("neutral");
    }
  });

  it("opens on the tab that needs attention", () => {
    expect(TICKET_STATUS_ORDER[0]).toBe("open");
  });

  it("falls back to neutral for an unknown status", () => {
    expect(ticketStatusTone("archived")).toBe("neutral");
  });
});

describe("short date", () => {
  it("formats in Arabic and refuses an invalid value", () => {
    expect(shortDate(new Date("2026-09-25T12:00:00Z"))).toMatch(/[؀-ۿ\d]/);
    expect(shortDate("nonsense")).toBe("—");
  });
});
