// Feature 9: the public parent page.
//
// The only route in this app that answers without a session. It is a plain
// server-rendered HTML page rather than a client route, so the token is
// resolved once on the server and never reaches a bundle, an analytics call
// or the browser history of a shared device beyond the URL itself.
import type { Express, Request, Response } from "express";

import { getParentSnapshot } from "./parentView.db.js";
import { escapeHtml, renderParentPage } from "../shared/parentPage.js";

export const PARENT_VIEW_PATH = "/parent/:token";

export function registerParentViewRoutes(app: Express) {
  app.get(PARENT_VIEW_PATH, async (req: Request, res: Response) => {
    const token = String(req.params.token ?? "");

    // No-store: this page is handed to a parent on a device the student does
    // not control, and a cached copy would outlive a revoked link.
    res.setHeader("Cache-Control", "no-store, max-age=0");
    // It shows one student's activity and must never be indexed.
    res.setHeader("X-Robots-Tag", "noindex, nofollow");

    let snapshot = null;
    try {
      snapshot = await getParentSnapshot(token);
    } catch (error) {
      console.error("[ParentView] snapshot failed", error);
      res.status(503).type("html").send(renderParentPage(null, "unavailable"));
      return;
    }

    if (!snapshot) {
      // The same answer for a revoked link and a guessed one: a different
      // response would confirm that a token had once existed.
      res.status(404).type("html").send(renderParentPage(null, "missing"));
      return;
    }

    res.status(200).type("html").send(renderParentPage(snapshot, "ok"));
  });
}

export { escapeHtml };
