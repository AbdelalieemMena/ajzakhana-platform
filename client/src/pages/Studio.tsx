import { FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { useLocation, useRoute } from "wouter";
import { BarChart3, Eye, EyeOff, Save, Search } from "lucide-react";
import { toast } from "sonner";
import type { CmsPageState } from "@shared/cmsMerge";
import { useAuth } from "@/_core/hooks/useAuth";
import { cmsApi } from "@/lib/cmsApi";
import { canAccessAdmin } from "@shared/rootAdmin";
import { brandLogos } from "@/lib/brandAssets";
import { OperatorLoginCard } from "./super-admin/OperatorLogin";
import SuperAdminShell from "./super-admin/SuperAdminShell";

type StudioUser = { email: string; role: string };

export default function Studio() {
  const [, params] = useRoute("/studio/:pageKey");
  const [, setLocation] = useLocation();
  const pageKey = params?.pageKey;
  const { user, loading, logout } = useAuth();
  const [cmsUser, setCmsUser] = useState<StudioUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState("آخر 30 يومًا");

  useEffect(() => {
    void cmsApi
      .me()
      .then(setCmsUser)
      .catch(() => setCmsUser(null))
      .finally(() => setChecking(false));
  }, [user?.id]);

  const isOperator = canAccessAdmin(user) || Boolean(cmsUser);

  const leaveOperator = () => {
    void cmsApi.logout().catch(() => undefined);
    void logout().then(() => setLocation("/studio"));
  };

  if (loading || checking) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[#F6F3F5] px-6" dir="rtl">
        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <img src={brandLogos.wordmarkLight} alt="" className="h-16 w-auto object-contain" />
          <p className="text-sm text-[#705466]">جارٍ فتح الاستوديو…</p>
        </div>
      </div>
    );
  }

  if (!isOperator) {
    return <StudioLogin onReady={setCmsUser} />;
  }

  return (
    <SuperAdminShell
      surface="studio"
      section="content"
      onSection={(id) => setLocation(id === "overview" ? "/admin" : `/admin/${id}`)}
      search={search}
      onSearch={setSearch}
      range={range}
      onRange={setRange}
      adminName={user?.name || "سوبر أدمن"}
      adminEmail={user?.email || cmsUser?.email || ""}
      systemLabel="استوديو المحتوى"
      onQuickAction={() => setLocation("/admin")}
      onLogout={leaveOperator}
    >
      {pageKey ? <StudioEditor pageKey={pageKey} /> : <StudioOverview />}
    </SuperAdminShell>
  );
}

function StudioLogin({ onReady }: { onReady: (user: StudioUser) => void }) {
  // Not prefilled: the owner address is configuration on the server, and
  // hardcoding it here would ship it in the public client bundle.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    void cmsApi
      .login(email, password)
      .then(onReady)
      .catch(error => toast.error(error instanceof Error ? error.message : "تعذر الدخول"))
      .finally(() => setPending(false));
  };

  return (
    <div className="grid min-h-screen place-items-center bg-[#F6F3F5] px-4 py-10" dir="rtl">
      <div className="w-full max-w-md space-y-4">
        <OperatorLoginCard
          title="سجّل دخول المشرف"
          text="الاستوديو ولوحة التشغيل لنفس السوبر أدمن. ابدأ الدخول بحساب التشغيل، أو استخدم كلمة مرور الاستوديو إن كانت مضبوطة."
        />
        <form onSubmit={submit} className="rounded-2xl border border-[#371931]/10 bg-white p-6">
          <p className="text-sm font-bold text-[#9b7b3d]">أو كلمة مرور الاستوديو</p>
          <label className="mt-4 block text-sm font-bold text-[#371931]">
            البريد
            <input
              value={email}
              onChange={event => setEmail(event.target.value)}
              type="email"
              placeholder="بريد المشرف"
              className="mt-2 w-full rounded-xl bg-[#fff3e5] px-3 py-3 text-[#371931]"
              autoComplete="username"
            />
          </label>
          <label className="mt-4 block text-sm font-bold text-[#371931]">
            كلمة المرور
            <input
              type="password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              className="mt-2 w-full rounded-xl bg-[#fff3e5] px-3 py-3 text-[#371931]"
              autoComplete="current-password"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="mt-5 w-full rounded-xl bg-[#371931] py-3 text-sm font-bold text-white"
          >
            {pending ? "جارٍ الدخول…" : "ادخل الاستوديو"}
          </button>
        </form>
      </div>
    </div>
  );
}

function StudioOverview() {
  const [, setLocation] = useLocation();
  const [pages, setPages] = useState<Array<CmsPageState | null>>([]);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof cmsApi.analytics>> | null>(null);

  useEffect(() => {
    void cmsApi.pages().then(setPages).catch(() => toast.error("تعذر تحميل الصفحات"));
    void cmsApi.analytics().then(setStats).catch(() => toast.error("تعذر تحميل الأرقام"));
  }, []);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-bold text-[#9b7b3d]">لوحة رقمية</p>
        <h1 className="mt-2 font-display text-5xl">كم زاروا أجزخانة؟</h1>
        <p className="mt-3 max-w-2xl leading-8 text-[#705466]">
          الأرقام هنا من زيارات الموقع. المحتوى تحت تتحكم فيه سطرًا بسطر، بأسلوب أوضح من ووردبريس وأهدأ.
        </p>
      </header>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric icon={<BarChart3 className="h-5 w-5" />} label="كل الزيارات" value={stats?.totalViews ?? 0} />
        <Metric icon={<Search className="h-5 w-5" />} label="زوّار مميزون" value={stats?.uniqueVisitors ?? 0} />
        <Metric icon={<BarChart3 className="h-5 w-5" />} label="زيارات 7 أيام" value={stats?.views7d ?? 0} />
        <Metric icon={<Search className="h-5 w-5" />} label="زوّار الأسبوع" value={stats?.visitors7d ?? 0} />
      </section>
      <section className="rounded-[2rem] bg-white/70 p-6">
        <h2 className="font-display text-3xl">أكثر الصفحات زيارة</h2>
        <div className="mt-4 space-y-2">
          {(stats?.topPages ?? []).map(item => (
            <div key={item.path} className="flex items-center justify-between rounded-2xl bg-[#ead9dd] px-4 py-3">
              <span dir="ltr">{item.path}</span>
              <strong>{item.views}</strong>
            </div>
          ))}
          {!stats?.topPages.length && <p className="text-sm text-[#705466]">ما زالت الزيارات تتجمع بعد فتح الموقع.</p>}
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        {pages.filter(Boolean).map(page => (
          <button
            key={page!.key}
            type="button"
            onClick={() => setLocation(`/studio/${page!.key}`)}
            className="rounded-[2rem] border border-[#371931]/10 bg-white/80 p-6 text-right"
          >
            <p className="text-sm font-bold text-[#9b7b3d]">{page!.path}</p>
            <h2 className="mt-2 font-display text-3xl">{page!.title}</h2>
            <p className="mt-2 text-sm leading-7 text-[#705466]">{page!.description}</p>
            <span className="mt-4 inline-block text-sm font-bold text-[#5b334f]">عدّل كل سطر</span>
          </button>
        ))}
      </section>
    </div>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
  return (
    <article className="rounded-[1.8rem] bg-[#371931] p-5 text-[#fff3e5]">
      <div className="text-[#9b7b3d]">{icon}</div>
      <p className="mt-3 text-sm">{label}</p>
      <p className="mt-1 font-display text-4xl">{value}</p>
    </article>
  );
}

function StudioEditor({ pageKey }: { pageKey: string }) {
  const [, setLocation] = useLocation();
  const [page, setPage] = useState<CmsPageState | null>(null);
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    // Switching pages clears the old one at once, and a slow answer for a page
    // the editor has already left is dropped instead of overwriting the new one.
    let active = true;
    setPage(null);
    void cmsApi
      .page(pageKey)
      .then(next => {
        if (active) setPage(next);
      })
      .catch(() => {
        if (active) toast.error("تعذر فتح الصفحة");
      });
    return () => {
      active = false;
    };
  }, [pageKey]);

  const filtered = useMemo(
    () =>
      (page?.fields ?? []).filter(field =>
        `${field.label} ${field.value} ${field.key}`.includes(query.trim())
      ),
    [page, query]
  );

  const saveContent = () => {
    if (!page) return;
    setPending(true);
    void cmsApi
      .saveFields(page.key, page.fields.map(field => ({ key: field.key, value: field.value, visible: field.visible })))
      .then(next => {
        setPage(next);
        toast.success("انحفظ المحتوى");
      })
      .catch(error => toast.error(error instanceof Error ? error.message : "تعذر الحفظ"))
      .finally(() => setPending(false));
  };

  const saveSeo = () => {
    if (!page) return;
    setPending(true);
    void cmsApi
      .saveSeo(page.key, page.seo)
      .then(next => {
        setPage(next);
        toast.success("انحفظت محركات البحث");
      })
      .catch(error => toast.error(error instanceof Error ? error.message : "تعذر الحفظ"))
      .finally(() => setPending(false));
  };

  if (!page) {
    return <p className="p-8 text-[#705466]">جارٍ تحميل السطور…</p>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button type="button" onClick={() => setLocation("/studio")} className="text-sm font-bold text-[#9b7b3d]">
            كل الصفحات
          </button>
          <h1 className="mt-2 font-display text-5xl">{page.title}</h1>
          <p className="mt-2 text-[#705466]">{page.description}</p>
        </div>
        <button
          type="button"
          onClick={saveContent}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-[#371931] px-5 py-3 text-sm font-bold text-[#fff3e5]"
        >
          <Save className="h-4 w-4" /> {pending ? "جارٍ الحفظ…" : "احفظ السطور"}
        </button>
      </div>

      <section className="rounded-[2rem] bg-[#ead9dd] p-5">
        <h2 className="font-display text-3xl">محركات البحث</h2>
        <div className="mt-4 grid gap-3">
          <label className="text-sm font-bold">
            عنوان التبويب
            <input
              value={page.seo.title}
              onChange={event => setPage({ ...page, seo: { ...page.seo, title: event.target.value } })}
              className="mt-2 w-full rounded-xl bg-[#fff3e5] px-3 py-3"
            />
          </label>
          <label className="text-sm font-bold">
            وصف جوجل
            <textarea
              value={page.seo.description}
              onChange={event => setPage({ ...page, seo: { ...page.seo, description: event.target.value } })}
              className="mt-2 min-h-24 w-full rounded-xl bg-[#fff3e5] px-3 py-3"
            />
          </label>
          <label className="text-sm font-bold">
            كلمات مفتاحية
            <input
              value={page.seo.keywords}
              onChange={event => setPage({ ...page, seo: { ...page.seo, keywords: event.target.value } })}
              className="mt-2 w-full rounded-xl bg-[#fff3e5] px-3 py-3"
            />
          </label>
        </div>
        <button type="button" onClick={saveSeo} className="mt-4 rounded-full bg-[#371931] px-4 py-2 text-sm font-bold text-[#fff3e5]">
          احفظ السيو
        </button>
      </section>

      <label className="relative block">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#705466]" />
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="ابحث عن سطر"
          className="w-full rounded-full border border-[#371931]/10 bg-white py-3 pr-10 pl-4"
        />
      </label>

      <div className="space-y-3">
        {filtered.map(field => (
          <article key={field.key} className="rounded-[1.6rem] border border-[#371931]/10 bg-white/80 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold">{field.label}</p>
                <p className="text-[11px] text-[#705466]" dir="ltr">
                  {field.key}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPage({
                    ...page,
                    fields: page.fields.map(item =>
                      item.key === field.key ? { ...item, visible: !item.visible } : item
                    ),
                  })
                }
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ${field.visible ? "bg-[#ead9dd] text-[#371931]" : "bg-[#705466] text-[#fff3e5]"}`}
              >
                {field.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {field.visible ? "ظاهر" : "مخفي"}
              </button>
            </div>
            {field.type === "textarea" ? (
              <textarea
                value={field.value}
                onChange={event =>
                  setPage({
                    ...page,
                    fields: page.fields.map(item =>
                      item.key === field.key ? { ...item, value: event.target.value } : item
                    ),
                  })
                }
                className="mt-3 min-h-28 w-full rounded-xl bg-[#fff3e5] px-3 py-3"
              />
            ) : (
              <input
                value={field.value}
                onChange={event =>
                  setPage({
                    ...page,
                    fields: page.fields.map(item =>
                      item.key === field.key ? { ...item, value: event.target.value } : item
                    ),
                  })
                }
                className="mt-3 w-full rounded-xl bg-[#fff3e5] px-3 py-3"
              />
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
