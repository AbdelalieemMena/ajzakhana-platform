import { CMS_PAGES, getCmsPage, type CmsPageDefinition } from "./cmsCatalog.js";

export type CmsFieldState = {
  key: string;
  label: string;
  value: string;
  visible: boolean;
  type: "text" | "textarea";
};

export type CmsSeoState = {
  title: string;
  description: string;
  keywords: string;
};

export type CmsPageState = {
  key: string;
  title: string;
  path: string;
  description: string;
  seo: CmsSeoState;
  fields: CmsFieldState[];
};

export type CmsFieldOverride = {
  fieldKey: string;
  value?: string | null;
  visible?: boolean | null;
};

export function mergeCmsPage(
  pageKey: string,
  overrides: CmsFieldOverride[] = [],
  seo?: Partial<CmsSeoState> | null
): CmsPageState | null {
  const page = getCmsPage(pageKey);
  if (!page) return null;
  const byKey = new Map(overrides.map(item => [item.fieldKey, item]));
  return {
    key: page.key,
    title: page.title,
    path: page.path,
    description: page.description,
    seo: {
      title: seo?.title?.trim() || page.seo.title,
      description: seo?.description?.trim() || page.seo.description,
      keywords: seo?.keywords?.trim() || page.seo.keywords,
    },
    fields: page.fields.map(field => {
      const override = byKey.get(field.key);
      return {
        key: field.key,
        label: field.label,
        type: field.type ?? "text",
        value: override?.value?.trim() ? override.value : field.defaultValue,
        visible: override?.visible ?? true,
      };
    }),
  };
}

export function toPublicCmsPage(page: CmsPageState | null): CmsPageState | null {
  if (!page) return null;
  return {
    ...page,
    fields: page.fields.map(field => (field.visible ? field : { ...field, value: "" })),
  };
}

export function cmsFieldMap(page: CmsPageState) {
  return Object.fromEntries(page.fields.map(field => [field.key, field]));
}

export function listCmsPages(): CmsPageDefinition[] {
  return CMS_PAGES;
}
