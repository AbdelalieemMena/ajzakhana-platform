import { useEffect, useMemo, useState } from "react";
import type { CmsPageState } from "@shared/cmsMerge";
import { cmsFieldMap } from "@shared/cmsMerge";
import { cmsApi, fallbackCmsPage } from "@/lib/cmsApi";

export function useCmsPage(pageKey: string) {
  const [page, setPage] = useState<CmsPageState | null>(() => (pageKey ? fallbackCmsPage(pageKey) : null));

  useEffect(() => {
    if (!pageKey) {
      setPage(null);
      return;
    }
    let active = true;
    void cmsApi
      .publicPage(pageKey)
      .then(next => {
        // Only accept something shaped like a page; anything else keeps the
        // built-in copy on screen.
        if (active && next && Array.isArray(next.fields)) setPage(next);
      })
      .catch(() => {
        if (active) setPage(fallbackCmsPage(pageKey));
      });
    return () => {
      active = false;
    };
  }, [pageKey]);

  return useMemo(() => {
    const fields = page ? cmsFieldMap(page) : {};
    return {
      page,
      t: (key: string, fallback = "") => fields[key]?.value ?? fallback,
      show: (key: string) => fields[key]?.visible !== false,
      seo: page?.seo,
    };
  }, [page]);
}
