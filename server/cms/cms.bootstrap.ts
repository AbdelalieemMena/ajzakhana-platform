import "reflect-metadata";
import express from "express";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { CmsModule } from "./cms.module";

let cmsApp: express.Express | null = null;
let pending: Promise<express.Express> | null = null;

async function createCmsApp() {
  const instance = express();
  instance.use(express.json({ limit: "1mb" }));
  const nest = await NestFactory.create(CmsModule, new ExpressAdapter(instance), {
    logger: ["error", "warn"],
  });
  nest.enableCors({ origin: true, credentials: true });
  await nest.init();
  return instance;
}

export async function getCmsApp() {
  if (cmsApp) return cmsApp;
  pending ??= createCmsApp().then(app => {
    cmsApp = app;
    return app;
  });
  return pending;
}

export function registerCms(app: express.Express) {
  app.use("/api/cms", (req, res, next) => {
    void getCmsApp()
      .then(cms => cms(req, res, next))
      .catch(next);
  });
}
