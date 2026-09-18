import { count, desc, eq, gte, like, not, and, sql } from "drizzle-orm";
import { cmsFieldOverrides, cmsPageSeo, cmsPageViews } from "../../drizzle/schema.js";
import { listCmsPages, mergeCmsPage } from "../../shared/cmsMerge.js";
import { isOperatorPath } from "../../shared/operator.js";
import { getDb } from "../db.js";

export async function readCmsPage(pageKey: string) {
  const db = await getDb();
  if (!db) return mergeCmsPage(pageKey);
  try {
    const [fields, seo] = await Promise.all([
      db.select().from(cmsFieldOverrides).where(eq(cmsFieldOverrides.pageKey, pageKey)),
      db.select().from(cmsPageSeo).where(eq(cmsPageSeo.pageKey, pageKey)).limit(1),
    ]);
    return mergeCmsPage(pageKey, fields, seo[0] ?? null);
  } catch (error) {
    console.warn("[cms] falling back to catalog defaults", error);
    return mergeCmsPage(pageKey);
  }
}

export async function readCmsCatalog() {
  const pages = listCmsPages();
  return Promise.all(pages.map(page => readCmsPage(page.key)));
}

export async function saveCmsFields(
  pageKey: string,
  fields: Array<{ key: string; value: string; visible: boolean }>
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const page = mergeCmsPage(pageKey);
  if (!page) throw new Error("Unknown page");
  for (const field of fields) {
    if (!page.fields.some(item => item.key === field.key)) continue;
    await db
      .insert(cmsFieldOverrides)
      .values({
        pageKey,
        fieldKey: field.key,
        value: field.value,
        visible: field.visible,
      })
      .onConflictDoUpdate({ target: [cmsFieldOverrides.pageKey, cmsFieldOverrides.fieldKey],
        set: { value: field.value, visible: field.visible },
      });
  }
  return readCmsPage(pageKey);
}

export async function saveCmsSeo(
  pageKey: string,
  seo: { title: string; description: string; keywords: string }
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (!mergeCmsPage(pageKey)) throw new Error("Unknown page");
  await db
    .insert(cmsPageSeo)
    .values({ pageKey, ...seo })
    .onConflictDoUpdate({ target: cmsPageSeo.pageKey, set: seo });
  return readCmsPage(pageKey);
}

export function normalizeCmsViewPath(raw: string) {
  let value = (raw || "/").trim();
  try {
    if (/^https?:\/\//i.test(value)) value = new URL(value).pathname;
  } catch {
    /* keep the original string */
  }
  value = (value.split("?")[0] || "/").split("#")[0] || "/";
  if (!value.startsWith("/")) value = `/${value}`;
  return value.slice(0, 240);
}

export function shouldRecordCmsView(path: string) {
  if (isOperatorPath(path) || path.startsWith("/api")) return false;
  return listCmsPages().some(page => path === page.path || (page.path !== "/" && path.startsWith(`${page.path}/`)));
}

export async function recordCmsView(input: { path: string; visitorId: string; referrer?: string | null }) {
  const db = await getDb();
  if (!db) return { recorded: false };
  const path = normalizeCmsViewPath(input.path);
  if (!shouldRecordCmsView(path)) return { recorded: false };
  try {
    await db.insert(cmsPageViews).values({
      path,
      visitorId: input.visitorId.slice(0, 64),
      referrer: input.referrer?.slice(0, 320) || null,
    });
    return { recorded: true };
  } catch (error) {
    console.warn("[cms] skip visit write", error);
    return { recorded: false };
  }
}

export async function readCmsAnalytics() {
  const db = await getDb();
  if (!db) {
    return {
      totalViews: 0,
      uniqueVisitors: 0,
      views7d: 0,
      visitors7d: 0,
      topPages: [] as Array<{ path: string; views: number }>,
    };
  }
  const publicOnly = and(
    not(like(cmsPageViews.path, "/admin%")),
    not(like(cmsPageViews.path, "/studio%")),
    not(like(cmsPageViews.path, "/api%")),
    not(like(cmsPageViews.path, "/today%"))
  );
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [totals, unique, weekViews, weekVisitors, top] = await Promise.all([
    db.select({ value: count() }).from(cmsPageViews).where(publicOnly),
    db.select({ value: sql<number>`count(distinct ${cmsPageViews.visitorId})` }).from(cmsPageViews).where(publicOnly),
    db.select({ value: count() }).from(cmsPageViews).where(and(publicOnly, gte(cmsPageViews.createdAt, weekAgo))),
    db
      .select({ value: sql<number>`count(distinct ${cmsPageViews.visitorId})` })
      .from(cmsPageViews)
      .where(and(publicOnly, gte(cmsPageViews.createdAt, weekAgo))),
    db
      .select({ path: cmsPageViews.path, views: count() })
      .from(cmsPageViews)
      .where(publicOnly)
      .groupBy(cmsPageViews.path)
      .orderBy(desc(count()))
      .limit(8),
  ]);
  return {
    totalViews: Number(totals[0]?.value ?? 0),
    uniqueVisitors: Number(unique[0]?.value ?? 0),
    views7d: Number(weekViews[0]?.value ?? 0),
    visitors7d: Number(weekVisitors[0]?.value ?? 0),
    topPages: top.map(row => ({ path: row.path, views: Number(row.views) })),
  };
}
