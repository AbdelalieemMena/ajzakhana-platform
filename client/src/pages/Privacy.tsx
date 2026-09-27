import { Link } from "wouter";
import { BrandWordmark } from "@/components/BrandWordmark";
import { Calligraphy } from "@/components/Calligraphy";

export default function Privacy() {
  return (
    <main dir="rtl" className="relative isolate min-h-screen overflow-x-clip bg-[#fff3e5] px-5 py-10 text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]">
      <div aria-hidden className="home-glow pointer-events-none fixed inset-0 -z-10" />
      <Calligraphy variant="header" drift={20} />
      <div className="mx-auto max-w-3xl space-y-6">
        <BrandWordmark imageClassName="h-10 w-[9.5rem]" />
        <p className="text-sm font-bold text-[#9b7b3d]">بيان الخصوصية</p>
        <h1 className="font-display text-4xl">ماذا نجمع، ولماذا</h1>
        <p className="leading-8 text-[#705466] dark:text-[#ead9dd]">
          يصف هذا النص ما يفعله برنامج أجزخانة اليوم. ما لم يُنفَّذ بعد — مثل مدة الاحتفاظ أو زر حذف الحساب — مذكور صراحة في سجل القرارات، ولا نعد به هنا.
        </p>
        <section className="space-y-3 rounded-3xl bg-white/80 p-6 dark:bg-white/5">
          <h2 className="font-display text-2xl">حسابك ودراستك</h2>
          <p className="leading-8 text-[#705466] dark:text-[#ead9dd]">
            نحتفظ باسمك وبريدك وطريقة الدخول لتشغيل الجلسة، وموادك ومهامك وجلسات التركيز وغرفك التي تنضم إليها. الوصول على الخادم مقيّد بحسابك.
          </p>
        </section>
        <section className="space-y-3 rounded-3xl bg-white/80 p-6 dark:bg-white/5">
          <h2 className="font-display text-2xl">العبادة سجل حسّاس</h2>
          <p className="leading-8 text-[#705466] dark:text-[#ead9dd]">
            صلواتك ووردك لا تُشارك مع أحد، ولا تُستخدم للاستهداف الإعلاني، ولا تظهر في شارة إنجاز عامة. المشاركة العامة تعرض عنوان الشارة ووصفها واسمك الظاهر فقط.
          </p>
        </section>
        <section className="space-y-3 rounded-3xl bg-white/80 p-6 dark:bg-white/5">
          <h2 className="font-display text-2xl">التحويل والاشتراك</h2>
          <p className="leading-8 text-[#705466] dark:text-[#ead9dd]">
            رقم العملية الذي ترسله يُحفظ لمراجعة المشغّل. أرقام الحسابات تُعرض من إعداد التشغيل لا من نص ثابت في الواجهة العامة قدر الإمكان. لا بوابة دفع خارجية.
          </p>
        </section>
        <section className="space-y-3 rounded-3xl bg-white/80 p-6 dark:bg-white/5">
          <h2 className="font-display text-2xl">ما لم يُنفَّذ بعد</h2>
          <p className="leading-8 text-[#705466] dark:text-[#ead9dd]">
            لا نحدد هنا مدة احتفاظ ولا مسار حذف ذاتي للحساب، لأن ذلك غير موجود في البرنامج بعد (قرار D-08).
          </p>
        </section>
        <p className="flex gap-4 text-sm font-bold">
          <Link href="/settings">الإعدادات</Link>
          <Link href="/pricing">الخطط</Link>
        </p>
      </div>
    </main>
  );
}
