import { ROOT_ADMIN_EMAIL } from "../../shared/rootAdmin.js";

export const CMS_COOKIE = "ajzakhana_cms";
export const CMS_VISITOR_COOKIE = "ajzakhana_vid";
export const CMS_ADMIN_EMAIL = ROOT_ADMIN_EMAIL;
export const LOCAL_CMS_PASSWORD = "Abmena333";

export function cmsPasswordFromEnv() {
  return process.env.CMS_ADMIN_PASSWORD?.trim() || "";
}

export function cmsPasswordHashFromEnv() {
  return process.env.CMS_ADMIN_PASSWORD_HASH?.trim() || "";
}
