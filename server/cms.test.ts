import { hash } from "bcryptjs";
import { afterEach, describe, expect, it } from "vitest";
import { CMS_PAGES, getCmsDefault } from "../shared/cmsCatalog";
import { mergeCmsPage, toPublicCmsPage } from "../shared/cmsMerge";
import { verifyCmsPassword } from "./cms/cms.auth";
import { cmsAdminEmail } from "./cms/cms.constants";
import { normalizeCmsViewPath, shouldRecordCmsView } from "./cms/cms.store";

const ORIGINAL_CMS_PASSWORD = process.env.CMS_ADMIN_PASSWORD;
const ORIGINAL_CMS_HASH = process.env.CMS_ADMIN_PASSWORD_HASH;
const ORIGINAL_ROSTER = process.env.ROOT_ADMIN_EMAILS;

afterEach(() => {
  if (ORIGINAL_CMS_PASSWORD === undefined) delete process.env.CMS_ADMIN_PASSWORD;
  else process.env.CMS_ADMIN_PASSWORD = ORIGINAL_CMS_PASSWORD;
  if (ORIGINAL_CMS_HASH === undefined) delete process.env.CMS_ADMIN_PASSWORD_HASH;
  else process.env.CMS_ADMIN_PASSWORD_HASH = ORIGINAL_CMS_HASH;
  if (ORIGINAL_ROSTER === undefined) delete process.env.ROOT_ADMIN_EMAILS;
  else process.env.ROOT_ADMIN_EMAILS = ORIGINAL_ROSTER;
});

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

  it("accepts only the super admin email and configured env password or hash", async () => {
    process.env.ROOT_ADMIN_EMAILS = "owner@example.com";
    delete process.env.CMS_ADMIN_PASSWORD;
    delete process.env.CMS_ADMIN_PASSWORD_HASH;

    // Fails closed when no studio password env var is configured.
    expect(await verifyCmsPassword("owner@example.com", "anything")).toBe(false);

    // Works with plaintext env password (timing-safe).
    process.env.CMS_ADMIN_PASSWORD = "env-test-password-123";
    expect(await verifyCmsPassword("owner@example.com", "env-test-password-123")).toBe(true);
    expect(await verifyCmsPassword("OWNER@example.com", "env-test-password-123")).toBe(true);
    expect(await verifyCmsPassword("someone@example.com", "env-test-password-123")).toBe(false);
    expect(await verifyCmsPassword("owner@example.com", "wrong")).toBe(false);
    expect(await verifyCmsPassword("", "env-test-password-123")).toBe(false);
    expect(await verifyCmsPassword("   ", "env-test-password-123")).toBe(false);

    // Prefers bcrypt hash when configured.
    delete process.env.CMS_ADMIN_PASSWORD;
    process.env.CMS_ADMIN_PASSWORD_HASH = await hash("hashed-test-password-456", 4);
    expect(await verifyCmsPassword("owner@example.com", "hashed-test-password-456")).toBe(true);
    expect(await verifyCmsPassword("owner@example.com", "wrong")).toBe(false);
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
