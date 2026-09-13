import type { Express } from "express";
import { createCmsRouter } from "./cms.express";

export function registerCms(app: Express) {
  app.use("/api/cms", createCmsRouter());
}
