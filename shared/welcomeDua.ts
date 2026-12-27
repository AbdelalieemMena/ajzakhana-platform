// Authentic prophetic prayers & warm welcome copy for new Ajzakhana users.
// Used both in the in-app mascot WelcomeDuaModal and when a user links Telegram.

export type WelcomeDua = {
  id: string;
  text: string;
  note: string;
  source: string;
};

export const WELCOME_DUAS: readonly WelcomeDua[] = [
  {
    id: "useful-knowledge",
    text: "«اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا»",
    note: "بداية مباركة في كل يوم… علم ينفعك، ورزق طيب، وعمل يتقبله الله.",
    source: "من أدعية النبي ﷺ بعد الفجر",
  },
  {
    id: "benefit-me",
    text: "«اللَّهُمَّ انْفَعْنِي بِمَا عَلَّمْتَنِي، وَعَلِّمْنِي مَا يَنْفَعُنِي، وَزِدْنِي عِلْمًا»",
    note: "يارب يجعل كل دقيقة مذاكرة أو شغل في ميزانك ويزيدك فهمًا وبركة.",
    source: "رواه الترمذي وابن ماجه",
  },
  {
    id: "make-easy",
    text: "«اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا»",
    note: "مهما كان اليوم تقيل أو الامتحان صعب… مع ربنا كل عسير بيسهل.",
    source: "رواه ابن حبان",
  },
  {
    id: "help-remember",
    text: "«اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ»",
    note: "ربنا يبارك لك في وقتك ويثبتك على طاعته وسط زحمة الدراسة والشغل.",
    source: "وصية النبي ﷺ لمعاذ بن جبل",
  },
  {
    id: "bless-time",
    text: "«اللَّهُمَّ بَارِكْ لِأُمَّتِي فِي بُكُورِهَا»",
    note: "خطوتك الصغيرة بدري كل يوم… ربنا يحط فيها بركة تفرحك.",
    source: "رواه أبو داود والترمذي",
  },
] as const;

export function pickWelcomeDua(userId?: number | null, offset = 0): WelcomeDua {
  const base = typeof userId === "number" && Number.isFinite(userId) ? Math.abs(Math.trunc(userId)) : 0;
  const idx = Math.abs(base + Math.trunc(offset)) % WELCOME_DUAS.length;
  return WELCOME_DUAS[idx];
}

export const WELCOME_DUA_SEEN_KEY = "ajzakhana-welcome-dua-seen-v1";
