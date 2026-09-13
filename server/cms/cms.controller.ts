import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Get,
  Injectable,
  Param,
  Post,
  Put,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { CMS_PAGES } from "../../shared/cmsCatalog";
import { CMS_ADMIN_EMAIL, CMS_COOKIE, CMS_VISITOR_COOKIE } from "./cms.constants";
import { readCmsSession, signCmsSession, verifyCmsPassword } from "./cms.auth";
import {
  readCmsAnalytics,
  readCmsCatalog,
  readCmsPage,
  recordCmsView,
  saveCmsFields,
  saveCmsSeo,
} from "./cms.store";

function readCookies(header?: string) {
  const out: Record<string, string> = {};
  for (const part of (header ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (!key) continue;
    out[key] = decodeURIComponent(rest.join("="));
  }
  return out;
}

function cookieOptions(req: Request) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: req.protocol === "https" || req.headers["x-forwarded-proto"] === "https",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  };
}

@Injectable()
export class CmsAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<Request>();
    const session = await readCmsSession(readCookies(req.headers.cookie)[CMS_COOKIE]);
    if (!session) throw new UnauthorizedException("هذه اللوحة للسوبر أدمن فقط");
    (req as Request & { cmsUser?: typeof session }).cmsUser = session;
    return true;
  }
}

@Controller()
export class CmsController {
  @Post("auth/login")
  async login(
    @Body() body: { email?: string; password?: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ) {
    const ok = await verifyCmsPassword(body.email ?? "", body.password ?? "");
    if (!ok) throw new UnauthorizedException("البريد أو كلمة المرور غير صحيحة");
    res.cookie(CMS_COOKIE, await signCmsSession(), cookieOptions(req));
    return { email: CMS_ADMIN_EMAIL, role: "super-admin" };
  }

  @Post("auth/logout")
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    res.clearCookie(CMS_COOKIE, { ...cookieOptions(req), maxAge: 0 });
    return { success: true };
  }

  @Get("auth/me")
  @UseGuards(CmsAuthGuard)
  me() {
    return { email: CMS_ADMIN_EMAIL, role: "super-admin" };
  }

  @Get("pages")
  @UseGuards(CmsAuthGuard)
  pages() {
    return readCmsCatalog();
  }

  @Get("pages/:key")
  @UseGuards(CmsAuthGuard)
  page(@Param("key") key: string) {
    return readCmsPage(key);
  }

  @Put("pages/:key/fields")
  @UseGuards(CmsAuthGuard)
  saveFields(
    @Param("key") key: string,
    @Body() body: { fields?: Array<{ key: string; value: string; visible: boolean }> }
  ) {
    return saveCmsFields(key, body.fields ?? []);
  }

  @Put("pages/:key/seo")
  @UseGuards(CmsAuthGuard)
  saveSeo(
    @Param("key") key: string,
    @Body() body: { title?: string; description?: string; keywords?: string }
  ) {
    return saveCmsSeo(key, {
      title: body.title ?? "",
      description: body.description ?? "",
      keywords: body.keywords ?? "",
    });
  }

  @Get("analytics")
  @UseGuards(CmsAuthGuard)
  analytics() {
    return readCmsAnalytics();
  }

  @Get("public/pages/:key")
  publicPage(@Param("key") key: string) {
    return readCmsPage(key);
  }

  @Get("public/sitemap")
  sitemap() {
    return CMS_PAGES.map(page => ({ path: page.path, key: page.key, title: page.seo.title }));
  }

  @Post("public/collect")
  async collect(
    @Body() body: { path?: string; referrer?: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ) {
    const cookies = readCookies(req.headers.cookie);
    const visitorId = cookies[CMS_VISITOR_COOKIE] || randomUUID();
    if (!cookies[CMS_VISITOR_COOKIE]) {
      res.cookie(CMS_VISITOR_COOKIE, visitorId, { ...cookieOptions(req), httpOnly: false });
    }
    return recordCmsView({
      path: body.path || req.headers.referer || "/",
      visitorId,
      referrer: body.referrer ?? null,
    });
  }
}
