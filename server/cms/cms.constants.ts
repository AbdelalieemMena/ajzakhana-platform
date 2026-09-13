import { ROOT_ADMIN_EMAIL } from "../../shared/rootAdmin";

export const CMS_COOKIE = "ajzakhana_cms";
export const CMS_VISITOR_COOKIE = "ajzakhana_vid";
export const CMS_ADMIN_EMAIL = ROOT_ADMIN_EMAIL;
export const CMS_ADMIN_PASSWORD = process.env.CMS_ADMIN_PASSWORD?.trim() || "Abmena333";
export const CMS_PASSWORD_HASH =
  process.env.CMS_ADMIN_PASSWORD_HASH?.trim() ||
  "$2b$10$60gA4fXdm82VwZhJL5SVH.9.xowNcP6F.sonbDo4sorBRsNrFq08C";
