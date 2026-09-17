import { useEffect } from "react";
import { useLocation } from "wouter";
import { CMS_PAGES } from "@shared/cmsCatalog";
import { useCmsPage } from "@/hooks/useCmsPage";
import { isOperatorPath } from "@shared/operator";

function pageKeyFromPath(path: string) {
  const clean = path.split("?")[0] || "/";
  if (clean === "/") return "home";
  if (clean.startsWith("/pricing")) return "pricing";
  if (clean.startsWith("/rooms")) return "rooms";
  if (clean.startsWith("/404")) return "notfound";
  return CMS_PAGES.find(page => page.path === clean)?.key ?? "home";
}

function upsertMeta(name: string, content: string, attr: "name" | "property" = "name") {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, name);
    document.head.appendChild(tag);
  }
  tag.content = content;
}

export default function CmsSeo() {
  const [location] = useLocation();
  const pageKey = isOperatorPath(location) ? "" : pageKeyFromPath(location);
  const { seo } = useCmsPage(pageKey || "home");

  useEffect(() => {
    if (isOperatorPath(location) || !seo) return;
    document.title = seo.title;
    upsertMeta("description", seo.description);
    upsertMeta("keywords", seo.keywords);
    upsertMeta("og:title", seo.title, "property");
    upsertMeta("og:description", seo.description, "property");
    upsertMeta("og:locale", "ar_EG", "property");
    upsertMeta("twitter:title", seo.title);
    upsertMeta("twitter:description", seo.description);
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = `${window.location.origin}${CMS_PAGES.find(page => page.key === pageKey)?.path ?? location}`;
    let jsonLd = document.getElementById("ajzakhana-jsonld");
    if (!jsonLd) {
      jsonLd = document.createElement("script");
      jsonLd.id = "ajzakhana-jsonld";
      (jsonLd as HTMLScriptElement).type = "application/ld+json";
      document.head.appendChild(jsonLd);
    }
    jsonLd.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "أجزخانة",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "ar",
      audience: "طلاب الجامعات أولًا، ثم الثانوية وما بعد التخرج",
      description: seo.description,
      url: window.location.origin,
    });
  }, [location, pageKey, seo]);

  return null;
}
