import { describe, expect, it } from "vitest";
import { CMS_PAGES, getCmsDefault } from "../shared/cmsCatalog";
import { mergeCmsPage, toPublicCmsPage } from "../shared/cmsMerge";
import { verifyCmsPassword } from "./cms/cms.auth";
import { cmsAdminEmail, LOCAL_CMS_PASSWORD } from "./cms/cms.constants";
import { normalizeCmsViewPath, shouldRecordCmsView } from "./cms/cms.store";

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
    expect(CMS_PAGES.map(item => item.key)).toEqual(["home", "pricing", "rooms", "ajzakhantak", "notfound"]);
  });

  it("accepts only the super admin email and studio password", async () => {
    expect(await verifyCmsPassword(cmsAdminEmail(), LOCAL_CMS_PASSWORD)).toBe(true);
    expect(await verifyCmsPassword("someone@example.com", LOCAL_CMS_PASSWORD)).toBe(false);
    expect(await verifyCmsPassword(cmsAdminEmail(), "wrong")).toBe(false);
    // A blank submission must not satisfy the gate when no roster is set.
    expect(await verifyCmsPassword("", LOCAL_CMS_PASSWORD)).toBe(false);
    expect(await verifyCmsPassword("   ", LOCAL_CMS_PASSWORD)).toBe(false);
  });

  it("treats the app super admin session as a studio operator", async () => {
    const { operatorFromAppUser } = await import("./cms/cms.auth");
    expect(operatorFromAppUser({ role: "admin", email: "staff@example.com" })).toEqual({
      email: "staff@example.com",
      role: "super-admin",
    });
    expect(operatorFromAppUser({ role: "user", email: cmsAdminEmail() })?.email).toBe(cmsAdminEmail());
    expect(operatorFromAppUser({ role: "user", email: "student@example.com" })).toBeNull();
  });

  it("does not record operator or app-shell visits in CMS analytics", () => {
    expect(shouldRecordCmsView(normalizeCmsViewPath("https://example.com/admin"))).toBe(false);
    expect(shouldRecordCmsView("/studio/home")).toBe(false);
    expect(shouldRecordCmsView("/today")).toBe(false);
    expect(shouldRecordCmsView("/")).toBe(true);
    expect(shouldRecordCmsView("/pricing")).toBe(true);
  });

  it("blanks hidden fields in the public CMS payload", () => {
    const page = mergeCmsPage("pricing", [{ fieldKey: "grant.title", value: "مسودة سرية", visible: false }]);
    expect(page?.fields.find(field => field.key === "grant.title")?.value).toBe("مسودة سرية");
    expect(toPublicCmsPage(page)?.fields.find(field => field.key === "grant.title")).toEqual(
      expect.objectContaining({ visible: false, value: "" })
    );
  });
});
