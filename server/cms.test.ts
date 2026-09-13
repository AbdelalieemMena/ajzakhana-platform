import { describe, expect, it } from "vitest";
import { CMS_PAGES, getCmsDefault } from "../shared/cmsCatalog";
import { mergeCmsPage } from "../shared/cmsMerge";
import { verifyCmsPassword } from "./cms/cms.auth";
import { CMS_ADMIN_EMAIL } from "./cms/cms.constants";

describe("cms studio", () => {
  it("keeps the locked home marketing lines as defaults", () => {
    expect(getCmsDefault("home", "hero.title")).toBe("يومك له شكلٌ أجمل");
    expect(getCmsDefault("home", "hero.eyebrow")).toBe("مساحة واحدة تلمّ يومك على مهل");
    expect(mergeCmsPage("home")?.fields.find(field => field.key === "hero.audience")?.value).toContain("طالب الجامعة");
  });

  it("lets overrides change copy and hide a line without dropping the catalog", () => {
    const page = mergeCmsPage("pricing", [
      { fieldKey: "headline", value: "عنوان جديد للدفعة", visible: true },
      { fieldKey: "grant.title", value: "منحة أجزخانة", visible: false },
    ]);
    expect(page?.fields.find(field => field.key === "headline")?.value).toBe("عنوان جديد للدفعة");
    expect(page?.fields.find(field => field.key === "grant.title")?.visible).toBe(false);
    expect(CMS_PAGES.map(item => item.key)).toEqual(["home", "pricing", "rooms", "notfound"]);
  });

  it("accepts only the super admin email and studio password", async () => {
    expect(await verifyCmsPassword(CMS_ADMIN_EMAIL, "Abmena333")).toBe(true);
    expect(await verifyCmsPassword("someone@example.com", "Abmena333")).toBe(false);
    expect(await verifyCmsPassword(CMS_ADMIN_EMAIL, "wrong")).toBe(false);
  });
});
