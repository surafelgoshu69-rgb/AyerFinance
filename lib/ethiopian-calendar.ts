export interface EthiopianDate {
  year: number;
  month: number;
  day: number;
  monthNameEn: string;
  monthNameAm: string;
  weekdayShortEn: string;
  weekdayAm: string;
}

export const ETHIOPIAN_MONTHS = [
  { index: 1, en: "Meskerem", am: "መስከረም" },
  { index: 2, en: "Tikimt", am: "ጥቅምት" },
  { index: 3, en: "Hidar", am: "ኅዳር" },
  { index: 4, en: "Tahsas", am: "ታኅሣሥ" },
  { index: 5, en: "Tir", am: "ጥር" },
  { index: 6, en: "Yekatit", am: "የካቲት" },
  { index: 7, en: "Megabit", am: "መጋቢት" },
  { index: 8, en: "Miazia", am: "ሚያዝያ" },
  { index: 9, en: "Ginbot", am: "ግንቦት" },
  { index: 10, en: "Sene", am: "ሰኔ" },
  { index: 11, en: "Hamle", am: "ሐምሌ" },
  { index: 12, en: "Nehase", am: "ነሐሴ" },
  { index: 13, en: "Pagume", am: "ጳጉሜን" },
] as const;

const WEEKDAYS = [
  { shortEn: "Sun", am: "እሑድ" },
  { shortEn: "Mon", am: "ሰኞ" },
  { shortEn: "Tue", am: "ማክሰኞ" },
  { shortEn: "Wed", am: "ረቡዕ" },
  { shortEn: "Thu", am: "ሐሙስ" },
  { shortEn: "Fri", am: "ዓርብ" },
  { shortEn: "Sat", am: "ቅዳሜ" },
];

const G_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ETHIOPIC_JDN_OFFSET = 1723856;

export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function toEthiopianDate(input: Date | string): EthiopianDate {
  const date = typeof input === "string" ? new Date(input) : input;
  const jdn = gregorianToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const r = (jdn - ETHIOPIC_JDN_OFFSET) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year =
    4 * Math.floor((jdn - ETHIOPIC_JDN_OFFSET) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;

  const mInfo = ETHIOPIAN_MONTHS[month - 1] ?? ETHIOPIAN_MONTHS[0];
  const wd = WEEKDAYS[date.getDay()] ?? WEEKDAYS[0];

  return {
    year,
    month,
    day,
    monthNameEn: mInfo.en,
    monthNameAm: mInfo.am,
    weekdayShortEn: wd.shortEn,
    weekdayAm: wd.am,
  };
}

export function formatDualDatePill(input: Date | string, lang: "en" | "am" = "en"): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const eth = toEthiopianDate(date);
  const gm = G_MONTHS[date.getMonth()];
  const gd = date.getDate();
  return lang === "am"
    ? `${eth.day} ${eth.monthNameAm} ${eth.year} · ${eth.weekdayAm} · ${gm} ${gd}`
    : `${eth.day} ${eth.monthNameEn} ${eth.year} · ${eth.monthNameAm} · ${eth.weekdayShortEn}, ${gm} ${gd}`;
}

export function formatShortDualDate(input: Date | string, lang: "en" | "am" = "en"): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const eth = toEthiopianDate(date);
  const gm = G_MONTHS[date.getMonth()];
  const gd = date.getDate();
  return lang === "am"
    ? `${eth.day} ${eth.monthNameAm} ${eth.year} · ${gm} ${gd}`
    : `${eth.day} ${eth.monthNameEn} ${eth.year} · ${gm} ${gd}`;
}

export function getEthiopianMonthLabel(
  year: number,
  month: number,
  lang: "en" | "am" = "en",
  includeYear = false
): string {
  const info = ETHIOPIAN_MONTHS[month - 1] ?? ETHIOPIAN_MONTHS[0];
  const name = lang === "am" ? info.am : info.en;
  return includeYear ? `${name} ${year}` : name;
}

export function stepEthiopianMonth(
  year: number,
  month: number,
  delta: number
): { year: number; month: number } {
  let y = year;
  let m = month === 13 ? 12 : month;
  m += delta;
  while (m < 1) {
    m += 12;
    y -= 1;
  }
  while (m > 12) {
    m -= 12;
    y += 1;
  }
  return { year: y, month: m };
}

export function daysBetweenDates(from: Date | string, to: Date | string): number {
  const a = typeof from === "string" ? new Date(from) : from;
  const b = typeof to === "string" ? new Date(to) : to;
  return (
    gregorianToJdn(b.getFullYear(), b.getMonth() + 1, b.getDate()) -
    gregorianToJdn(a.getFullYear(), a.getMonth() + 1, a.getDate())
  );
}
