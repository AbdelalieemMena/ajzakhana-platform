import React, { useMemo, useState } from "react";
import { Check, RotateCcw, Volume2, VolumeX } from "lucide-react";

export const dhikrOptions = [
  { key: "subhanallah", label: "سبحان الله", hint: "تنزيه وطمأنينة", defaultTarget: 33 },
  { key: "alhamdulillah", label: "الحمد لله", hint: "امتنان وحضور", defaultTarget: 33 },
  { key: "allahu_akbar", label: "الله أكبر", hint: "قوة ويقين", defaultTarget: 33 },
  { key: "istighfar", label: "أستغفر الله", hint: "رجوع وسكينة", defaultTarget: 100 },
  { key: "salawat", label: "اللهم صل وسلم", hint: "محبة وبركة", defaultTarget: 100 },
] as const;

export function nextTasbihCount(current: number, target: number) {
  return Math.min(Math.max(current + 1, 0), Math.max(target, 1));
}

export function playTasbihTone(enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;
  const AudioContextClass = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(660, context.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(520, context.currentTime + 0.08);
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.07, context.currentTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.13);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.14);
  window.setTimeout(() => void context.close(), 220);
}

export default function Tasbih() {
  const [dhikrKey, setDhikrKey] = useState<(typeof dhikrOptions)[number]["key"]>("subhanallah");
  const [target, setTarget] = useState(33);
  const [count, setCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const selected = useMemo(() => dhikrOptions.find((option) => option.key === dhikrKey) ?? dhikrOptions[0], [dhikrKey]);
  const progress = Math.round((count / Math.max(target, 1)) * 100);
  const completed = count >= target;

  const changeDhikr = (value: (typeof dhikrOptions)[number]["key"]) => {
    const option = dhikrOptions.find((item) => item.key === value) ?? dhikrOptions[0];
    setDhikrKey(value);
    setTarget(option.defaultTarget);
    setCount(0);
  };
  const increment = () => {
    if (completed) return;
    setCount((current) => nextTasbihCount(current, target));
    playTasbihTone(soundEnabled);
  };

  return <section className="relative overflow-hidden rounded-[2rem] border border-[#9b7b3d]/35 bg-[linear-gradient(145deg,#371931,#5b334f)] p-6 text-[#fff3e5] shadow-[0_24px_70px_rgba(55,25,49,.22)]" dir="rtl">
    <div className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full border border-[#9b7b3d]/20" /><div className="pointer-events-none absolute -bottom-24 -right-16 h-56 w-56 rounded-full border border-[#5b334f]/30" />
    <div className="relative"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold tracking-wide text-[#9b7b3d]">ورد اللسان</p><h2 className="mt-2 font-display text-3xl">مسبحتي</h2><p className="mt-1 text-sm leading-6 text-[#fff3e5]">ذكرٌ هادئ، وعدٌّ واضح، وخطوة لا تحتاج شاشة مزدحمة.</p></div><button type="button" onClick={() => setSoundEnabled((value) => !value)} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/10 text-[#9b7b3d]" aria-label={soundEnabled ? "كتم صوت المسبحة" : "تشغيل صوت المسبحة"}>{soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]"><label className="space-y-2 text-xs font-bold text-[#fff3e5]"><span>اختر الذكر</span><select value={dhikrKey} onChange={(event) => changeDhikr(event.target.value as (typeof dhikrOptions)[number]["key"])} className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-3 text-sm text-[#fff3e5] outline-none"><option className="text-[#371931]" value="subhanallah">سبحان الله</option><option className="text-[#371931]" value="alhamdulillah">الحمد لله</option><option className="text-[#371931]" value="allahu_akbar">الله أكبر</option><option className="text-[#371931]" value="istighfar">أستغفر الله</option><option className="text-[#371931]" value="salawat">اللهم صل وسلم</option></select></label><label className="space-y-2 text-xs font-bold text-[#fff3e5]"><span>الهدف</span><select value={target} onChange={(event) => { setTarget(Number(event.target.value)); setCount(0); }} className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-3 text-sm text-[#fff3e5] outline-none"><option className="text-[#371931]" value="33">33</option><option className="text-[#371931]" value="100">100</option><option className="text-[#371931]" value="300">300</option></select></label></div>
      <div className="mt-6 grid place-items-center"><button type="button" onClick={increment} disabled={completed} className="relative grid h-48 w-48 place-items-center rounded-full border-[10px] border-[#9b7b3d]/25 bg-[#371931] shadow-[0_0_0_8px_rgba(155,123,61,.08),0_20px_45px_rgba(0,0,0,.2)] transition active:scale-95 disabled:cursor-default" style={{ background: `conic-gradient(#9b7b3d ${progress}%, rgba(255,243,229,.08) ${progress}% 100%)` }} aria-label="عد التسبيح"><span className="grid h-36 w-36 place-items-center rounded-full bg-[#371931] text-center"><span><strong className="block font-display text-5xl text-[#fff3e5]">{count}</strong><small className="mt-1 block text-xs text-[#9b7b3d]">من {target}</small></span></span></button></div>
      <div className="mt-5 flex items-center justify-between gap-3"><div><p className="text-lg font-bold text-[#fff3e5]">{selected.label}</p><p className="text-xs text-[#fff3e5]">{completed ? "اكتمل وردك؛ تقبّل الله." : selected.hint}</p></div><button type="button" onClick={() => setCount(0)} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 text-xs font-bold text-[#fff3e5] transition hover:bg-white/10"><RotateCcw className="h-3.5 w-3.5" /> إعادة</button></div>{completed ? <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#9b7b3d]/15 px-3 py-2 text-xs font-bold text-[#fff3e5]"><Check className="h-4 w-4" /> أتممت الهدف المختار</p> : null}</div>
  </section>;
}
