import { FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { useLocation, useRoute } from "wouter";
import {
  BarChart3,
  Eye,
  EyeOff,
  FileText,
  LayoutDashboard,
  LogOut,
  Save,
  Search,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import type { CmsPageState } from "@shared/cmsMerge";
import { BrandWordmark } from "@/components/BrandWordmark";
import { cmsApi } from "@/lib/cmsApi";

type StudioUser = { email: string; role: string };

export default function Studio() {
  const [, params] = useRoute("/studio/:pageKey");
  const [location, setLocation] = useLocation();
  const pageKey = params?.pageKey;
  const [user, setUser] = useState<StudioUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    void cmsApi
      .me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fff3e5] font-[Ajzakhana_Lyon] text-[#705466]" dir="rtl">
        جارٍ فتح الاستوديو…
      </div>
    );
  }

  if (!user) {
    return <StudioLogin onReady={setUser} />;
  }

  return (
    <div className="min-h-screen bg-[#fff3e5] text-[#371931]" dir="rtl">
      <aside className="fixed inset-y-0 right-0 z-20 hidden w-64 flex-col bg-[#371931] text-[#fff3e5] md:flex">
        <div className="border-b border-white/10 px-5 py-6">
          <BrandWordmark imageClassName="h-10 w-[9.5rem] brightness-0 invert" />
          <p className="mt-3 text-xs font-bold text-[#9b7b3d]">استوديو المحتوى</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3 text-sm">
          <StudioLink href="/studio" active={location === "/studio"} icon={<LayoutDashboard className="h-4 w-4" />}>
            الأرقام
          </StudioLink>
          <StudioLink href="/studio/home" active={Boolean(pageKey)} icon={<FileText className="h-4 w-4" />}>
            الصفحات
          </StudioLink>
        </nav>
        <div className="border-t border-white/10 p-4 text-xs text-[#ead9dd]">
          <p className="flex items-center gap-2 font-bold text-[#9b7b3d]">
            <ShieldCheck className="h-4 w-4" /> سوبر أدمن
          </p>
          <p className="mt-1" dir="ltr">
            {user.email}
          </p>
          <button
            type="button"
            className="mt-4 inline-flex items-center gap-2 text-[#ead9dd]"
            onClick={() => {
              void cmsApi.logout().then(() => {
                setUser(null);
                setLocation("/studio");
              });
            }}
          >
            <LogOut className="h-4 w-4" /> خروج
          </button>
        </div>
      </aside>
      <main className="md:pr-64">
        {pageKey ? <StudioEditor pageKey={pageKey} /> : <StudioOverview />}
      </main>
    </div>
  );
}

function StudioLink({
  href,
  active,
  icon,
  children,
}: {
  href: string;
  active: boolean;
  icon: ReactNode;
  children: ReactNode;
}) {
  const [, setLocation] = useLocation();
  return (
    <button
      type="button"
      onClick={() => setLocation(href)}
      className={`flex items-center gap-2 rounded-2xl px-3 py-2.5 text-right ${active ? "bg-[#5b334f] text-[#fff3e5]" : "text-[#ead9dd] hover:bg-white/5"}`}
    >
      {icon}
      {children}
    </button>
  );
}

function StudioLogin({ onReady }: { onReady: (user: StudioUser) => void }) {
  const [email, setEmail] = useState("abmena333@gmail.com");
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
    <main className="flex min-h-screen items-center justify-center bg-[#fff3e5] px-5" dir="rtl">
      <form onSubmit={submit} className="w-full max-w-md rounded-[2rem] bg-[#371931] p-8 text-[#fff3e5]">
        <p className="text-sm font-bold text-[#9b7b3d]">استوديو أجزخانة</p>
        <h1 className="mt-2 font-display text-4xl">لوحة المحتوى</h1>
        <p className="mt-3 text-sm leading-7 text-[#ead9dd]">
          للسوبر أدمن فقط. غيّر أي سطر في الصفحات، أخفِ ما لا تريد، وراقب الزيارات.
        </p>
        <label className="mt-6 block text-sm font-bold">
          البريد
          <input
            value={email}
            onChange={event => setEmail(event.target.value)}
            className="mt-2 w-full rounded-xl bg-[#fff3e5] px-3 py-3 text-[#371931]"
            autoComplete="username"
          />
        </label>
        <label className="mt-4 block text-sm font-bold">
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
          className="mt-6 w-full rounded-full bg-[#9b7b3d] py-3 font-bold text-[#371931]"
        >
          {pending ? "جارٍ الدخول…" : "ادخل الاستوديو"}
        </button>
      </form>
    </main>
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
    <div className="mx-auto max-w-6xl space-y-8 px-5 py-8">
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
    void cmsApi
      .page(pageKey)
      .then(setPage)
      .catch(() => toast.error("تعذر فتح الصفحة"));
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
    <div className="mx-auto max-w-5xl space-y-6 px-5 py-8">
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
