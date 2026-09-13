import type { CmsPageState } from "@shared/cmsMerge";
import { mergeCmsPage } from "@shared/cmsMerge";

async function cmsFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/cms${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const data = (await response.json().catch(() => ({}))) as T & { message?: string };
  if (!response.ok) {
    throw new Error(data.message || "تعذر إتمام العملية");
  }
  return data;
}

export function fallbackCmsPage(pageKey: string) {
  return mergeCmsPage(pageKey);
}

export const cmsApi = {
  login: (email: string, password: string) =>
    cmsFetch<{ email: string; role: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => cmsFetch("/auth/logout", { method: "POST" }),
  me: () => cmsFetch<{ email: string; role: string }>("/auth/me"),
  pages: () => cmsFetch<Array<CmsPageState | null>>("/pages"),
  page: (key: string) => cmsFetch<CmsPageState | null>(`/pages/${key}`),
  publicPage: (key: string) => cmsFetch<CmsPageState | null>(`/public/pages/${key}`),
  saveFields: (key: string, fields: Array<{ key: string; value: string; visible: boolean }>) =>
    cmsFetch<CmsPageState | null>(`/pages/${key}/fields`, {
      method: "PUT",
      body: JSON.stringify({ fields }),
    }),
  saveSeo: (key: string, seo: { title: string; description: string; keywords: string }) =>
    cmsFetch<CmsPageState | null>(`/pages/${key}/seo`, {
      method: "PUT",
      body: JSON.stringify(seo),
    }),
  analytics: () =>
    cmsFetch<{
      totalViews: number;
      uniqueVisitors: number;
      views7d: number;
      visitors7d: number;
      topPages: Array<{ path: string; views: number }>;
    }>("/analytics"),
  collect: (path: string, referrer?: string) =>
    cmsFetch("/public/collect", {
      method: "POST",
      body: JSON.stringify({ path, referrer }),
    }).catch(() => undefined),
};
