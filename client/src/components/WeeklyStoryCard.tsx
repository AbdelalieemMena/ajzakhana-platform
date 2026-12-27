// Client-side Story-ready weekly achievement image generator (1080x1920 PNG).
// Pure HTML5 Canvas — zero paid services, zero server load, and strictly
// excludes private worship data (only study minutes, active days, and streak).
import React, { useState } from "react";
import { Download, Share2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { brandMascot } from "@/lib/brandAssets";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function WeeklyStoryCard({
  userName,
  studyMinutes,
  activeDays,
  streak,
  isGraduate = false,
}: {
  userName?: string | null;
  studyMinutes: number;
  activeDays: number;
  streak: number;
  isGraduate?: boolean;
}) {
  const [busy, setBusy] = useState(false);

  const renderPngBlob = async (): Promise<Blob | null> => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Background gradient matching Ajzakhana brand
    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, "#371931");
    grad.addColorStop(0.55, "#241021");
    grad.addColorStop(1, "#180a16");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Subtle decorative halos
    const haloTop = ctx.createRadialGradient(540, 560, 40, 540, 560, 380);
    haloTop.addColorStop(0, "rgba(139,194,186,0.28)");
    haloTop.addColorStop(0.6, "rgba(212,175,90,0.12)");
    haloTop.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = haloTop;
    ctx.fillRect(0, 160, 1080, 800);

    // Outer subtle gold border frame
    ctx.strokeStyle = "rgba(212,175,90,0.35)";
    ctx.lineWidth = 4;
    roundRect(ctx, 64, 64, 952, 1792, 64);
    ctx.stroke();

    // Brand label
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.fillStyle = "#d4af5a";
    ctx.font = 'bold 42px "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.fillText("أجزخانة · ملخص الأسبوع", 540, 190);

    // Mascot illustration
    const mascot = (await loadImage(brandMascot.webp)) || (await loadImage(brandMascot.png));
    if (mascot) {
      const targetH = 470;
      const targetW = (mascot.width / mascot.height) * targetH;
      ctx.drawImage(mascot, 540 - targetW / 2, 270, targetW, targetH);
    }

    // Headline
    const firstName = userName?.trim().split(/\s+/)[0] || "بطل أجزخانة";
    ctx.fillStyle = "#fff3e5";
    ctx.font = 'bold 68px "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.fillText(`أسبوع ${firstName}`, 540, 860);

    ctx.fillStyle = "#ead9dd";
    ctx.font = '38px "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.fillText("خطوة صغيرة ثابتة تصنع فرقًا كبيرًا", 540, 930);

    // Stats cards (strictly study/streak — zero worship data)
    const hours = Math.floor(studyMinutes / 60);
    const mins = studyMinutes % 60;
    const studyLabel = hours > 0 ? `${hours} س ${mins} د` : `${studyMinutes} دقيقة`;
    const cards = [
      { label: isGraduate ? "وقت التطوير" : "وقت التركيز", value: studyLabel },
      { label: "أيام نشطة", value: `${activeDays} / 7` },
      { label: "السلسلة الحالية", value: `${streak} يوم` },
    ];

    let y = 1040;
    for (const card of cards) {
      ctx.fillStyle = "rgba(255,243,229,0.08)";
      roundRect(ctx, 140, y, 800, 180, 36);
      ctx.fill();
      ctx.strokeStyle = "rgba(212,175,90,0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#d4af5a";
      ctx.font = 'bold 34px "IBM Plex Sans Arabic", system-ui, sans-serif';
      ctx.fillText(card.label, 540, y + 66);

      ctx.fillStyle = "#fff3e5";
      ctx.font = 'bold 62px "IBM Plex Sans Arabic", system-ui, sans-serif';
      ctx.fillText(card.value, 540, y + 140);
      y += 215;
    }

    // Footer link
    ctx.fillStyle = "#8bc2ba";
    ctx.font = 'bold 34px "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.fillText("ajzakhana-platform.vercel.app", 540, 1775);

    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  };

  const handleDownload = async () => {
    setBusy(true);
    try {
      const blob = await renderPngBlob();
      if (!blob) throw new Error("canvas-failed");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ajzakhana-weekly-story.png";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast.success("اتحمّلت بطاقة إنجازك — جاهزة تنشرها Story!");
    } catch {
      toast.error("تعذر تجهيز البطاقة الآن.");
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    try {
      const blob = await renderPngBlob();
      if (!blob) throw new Error("canvas-failed");
      const file = new File([blob], "ajzakhana-weekly-story.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "أسبوعي في أجزخانة",
          text: "خطوة صغيرة ثابتة كل يوم — أجزخانة",
        });
      } else {
        await handleDownload();
      }
    } catch {
      /* user cancelled share */
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      dir="rtl"
      className="flex flex-col items-start justify-between gap-4 rounded-[2rem] border border-[#d4af5a]/30 bg-[linear-gradient(135deg,#371931_0%,#241021_100%)] p-6 text-[#fff3e5] sm:flex-row sm:items-center"
    >
      <div className="flex items-center gap-4">
        <picture className="hidden shrink-0 sm:block">
          <source srcSet={brandMascot.webp} type="image/webp" />
          <img
            src={brandMascot.png}
            alt="رفيق أجزخانة"
            className="h-16 w-16 object-contain"
          />
        </picture>
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#d4af5a]">
            <Sparkles className="h-3.5 w-3.5" />
            بطاقة Story أسبوعية (خصوصية كاملة)
          </p>
          <h3 className="mt-1 font-display text-2xl">شارك إنجاز أسبوعك</h3>
          <p className="mt-1 text-xs leading-6 text-[#ead9dd]">
            توليد صورة جاهزة لإنستجرام/واتساب بوقت تركيزك وسلسلتك فقط — بدون أي بيانات عبادة.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleShare()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af5a] px-4 py-2.5 text-xs font-bold text-[#241021] transition hover:-translate-y-0.5 disabled:opacity-60"
        >
          <Share2 className="h-3.5 w-3.5" />
          مشاركة
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleDownload()}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2.5 text-xs font-bold text-[#fff3e5] transition hover:bg-white/10 disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          تحميل PNG
        </button>
      </div>
    </section>
  );
}
