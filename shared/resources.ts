// Feature 7: shared room resources.
//
// A resource is a link other students will click, so the URL is a security
// boundary rather than a formatting concern.

export const RESOURCE_TYPES = ["link", "pdf", "video", "note"] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const RESOURCE_TYPE_LABELS: Record<string, string> = {
  link: "رابط",
  pdf: "ملف PDF",
  video: "فيديو",
  note: "ملاحظة",
};

export const RESOURCE_TYPE_ICONS: Record<string, string> = {
  link: "🔗",
  pdf: "📄",
  video: "🎬",
  note: "📝",
};

/**
 * Only http and https.
 *
 * `javascript:` and `data:` are the ones that matter: a member could otherwise
 * post a resource that runs script in another member's session the moment they
 * clicked it. Checked on the server too — this copy exists so the form can
 * say no before a round trip, not instead of the server saying no.
 */
export function isSafeResourceUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** A readable host for the list, without the scheme or a www. */
export function describeResourceHost(value: string): string {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Guesses a type from the URL so the student rarely has to pick one. */
export function guessResourceType(value: string): ResourceType {
  const lower = value.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (/youtube\.com|youtu\.be|vimeo\.com|\.mp4$/.test(lower)) return "video";
  return "link";
}
