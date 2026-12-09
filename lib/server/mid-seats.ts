/**
 * توزيع قاعات امتحان الميد: محاسبة 1، شعبة 1.
 * يُستخدم من السيرفر فقط (app/api/public/mid-seat). لا تستورده من أي ملف 'use client':
 * القائمة الكاملة ما لازم توصل للمتصفح، الطالب بيوصله بس رقمه وقاعته.
 */

export interface SeatRow {
  serial: number;
  hall: string;
  name: string;
  /** الاسم الأول لما يكون مركّب (عبد الله، بهاء الدين ...) */
  first?: string;
}

export const SEAT_EXAM = { course: 'محاسبة 1', section: '1', title: 'امتحان الميد' };

const H201 = '201';
const H202 = '202';

export const SEATS: SeatRow[] = [
  { serial: 1, hall: H201, name: 'راشد فليح سعود الخريبيش' },
  { serial: 2, hall: H201, name: 'بهاء الدين طارق عصام الدويك', first: 'بهاء الدين' },
  { serial: 3, hall: H201, name: 'لين محمد حسين قطش' },
  { serial: 4, hall: H201, name: 'راشد رياض فالح الحسن' },
  { serial: 5, hall: H201, name: 'احمد خالد احمد الموسى' },
  { serial: 6, hall: H201, name: 'فيصل محمد ايوب قطاوى' },
  { serial: 7, hall: H201, name: 'محمد وليد احمد الطوباسي' },
  { serial: 8, hall: H201, name: 'صهيب جاسم علو المحمد الحمد' },
  { serial: 9, hall: H201, name: 'محمود عمر حسن المحروق' },
  { serial: 10, hall: H201, name: 'رامي ايمن عمر حسن' },
  { serial: 11, hall: H201, name: 'اسيد سائد سمير ابو جاموس' },
  { serial: 12, hall: H201, name: 'عبد الله عاطف محمد الهربيشي', first: 'عبد الله' },
  { serial: 13, hall: H201, name: 'لين محمد ناصر اديب شعبان' },
  { serial: 14, hall: H201, name: 'ضياء لؤي وليد ناصر' },
  { serial: 15, hall: H201, name: 'عيسى عوده جميل العوابده' },
  { serial: 16, hall: H201, name: 'محمد يعقوب خالد الناظر' },
  { serial: 17, hall: H201, name: 'رغد خضر عبد العزيز حميد' },
  { serial: 18, hall: H201, name: 'اميلي يعقوب حنا نينو' },
  { serial: 19, hall: H201, name: 'نرمين عطا فرح اندراوس' },
  { serial: 20, hall: H201, name: 'يزن زياد احمد ابو ديه' },
  { serial: 21, hall: H201, name: 'اسامه احمد عبد القادر داود' },
  { serial: 22, hall: H201, name: 'ميرفت محمد عبد المجيد دعنا' },
  { serial: 23, hall: H201, name: 'محمد عبد الكريم نعمان عبد ربه' },
  { serial: 24, hall: H201, name: 'اوس سعيد اسحق الوتواتي' },
  { serial: 25, hall: H201, name: 'ميريام نبيل إبراهيم حمو' },
  { serial: 26, hall: H201, name: 'هيثم سليم قبلان الحنيطي' },
  { serial: 27, hall: H201, name: 'جوليا فيصل يوسف محمد' },
  { serial: 28, hall: H201, name: 'هبه ياسر محمود شحاده' },
  { serial: 29, hall: H201, name: 'محمد مجدي علي عكبراوي' },
  { serial: 30, hall: H201, name: 'نور نضال كمال الطوافشه' },
  { serial: 31, hall: H201, name: 'عبد الرحمن محمود رجاء الجبور', first: 'عبد الرحمن' },
  { serial: 32, hall: H201, name: 'بتول هايل محمد صطيفي' },
  { serial: 33, hall: H202, name: 'محمد احمد فتحي العطاري' },
  { serial: 34, hall: H202, name: 'عارف محمد عارف الخلايله' },
  { serial: 35, hall: H202, name: 'احمد ابراهيم طاهر النمر' },
  { serial: 36, hall: H202, name: 'رنيم رياض عبدالله عديلي' },
  { serial: 37, hall: H202, name: 'ميار احمد منير ابو شعله' },
  { serial: 38, hall: H202, name: 'حلا عزات عبد الجبار العجارمه' },
  { serial: 39, hall: H202, name: 'دعاء محمود صادق مسعده' },
  { serial: 40, hall: H202, name: 'بسام اسامه صلاح الدهيم' },
  { serial: 41, hall: H202, name: 'محمد جميل محمد خضير' },
  { serial: 42, hall: H202, name: 'زينب سعد احمد الهنداوي' },
  { serial: 43, hall: H202, name: 'جنى ماهر علي عقاب اليوسف' },
  { serial: 44, hall: H202, name: 'حمزه كامل محمد الخضر' },
  { serial: 45, hall: H202, name: 'غزل اسحاق عبد بدر' },
  { serial: 46, hall: H202, name: 'دالا احمد عصام هنداوى' },
  { serial: 47, hall: H202, name: 'حياه حسن عبد الله نهنوش' },
  { serial: 48, hall: H202, name: 'محمود فايق سلامه معمر' },
  { serial: 49, hall: H202, name: 'زيد خالد يعقوب يعقوب' },
  { serial: 50, hall: H202, name: 'جمال سمير جمال جرار' },
  { serial: 51, hall: H202, name: 'عبدالله محمود حسين ابو خليل', first: 'عبدالله' },
  { serial: 52, hall: H202, name: 'حسن عبد الرحمن عبد الكريم العرجان' },
  { serial: 53, hall: H202, name: 'محمد يحيى سليمان البص' },
  { serial: 54, hall: H202, name: 'وليد مراد علي الربيحات' },
  { serial: 55, hall: H202, name: 'عائشه عبد الحكيم ابراهيم القاسم' },
  { serial: 56, hall: H202, name: 'عمر اسامه نظمي رباع' },
  { serial: 57, hall: H202, name: 'مي محمد محمد عبد الوهاب' },
  { serial: 58, hall: H202, name: 'حلا سمير زهدي حسن' },
  { serial: 59, hall: H202, name: 'رهف محمد عبد العزيز زبن' },
  { serial: 60, hall: H202, name: 'رنيم حسام خميس بالي' },
  { serial: 61, hall: H202, name: 'رنيم محمود سليمان الشلبي' },
  { serial: 62, hall: H202, name: 'محمود محمد سلامة خريشة' },
  { serial: 63, hall: H202, name: 'فهد فراس محمود تراب' },
];

/** توحيد الكتابة: همزات، تاء مربوطة، ألف مقصورة، تشكيل، ومسافات. */
export function normalizeArabic(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^ء-يa-z0-9 ]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const tight = (s: string) => normalizeArabic(s).replace(/ /g, '');

export type SeatLookup =
  | { status: 'found'; firstName: string; serial: number; hall: string }
  | { status: 'ambiguous' }
  | { status: 'not_found' };

function firstOf(row: SeatRow) {
  return row.first ?? row.name.split(' ')[0];
}

/**
 * - اسم أول بس: لو طالب واحد بهالاسم بيطلع رقمه وقاعته، ولو أكثر من واحد بنطلب الاسم الأول + اسم العيلة.
 * - اسم أول + عيلة (أو الاسم كامل): لازم الاسم الأول يطابق، والباقي يكون آخر الاسم
 *   (عيلة، أو أب + ... + عيلة)، أو كلماته موجودة بالترتيب داخل الاسم.
 */
export function lookupSeat(query: string): SeatLookup {
  const q = tight(query);
  if (q.length < 2) return { status: 'not_found' };

  const byFirst = SEATS.filter((r) => q.startsWith(tight(firstOf(r))));
  // الأطول أولاً عشان «عبد الرحمن» ما ينحسب «عبد» بس
  const exactFirst = byFirst.filter((r) => tight(firstOf(r)) === q);
  if (exactFirst.length === 1) return found(exactFirst[0]);
  if (exactFirst.length > 1) return { status: 'ambiguous' };

  const qTokens = normalizeArabic(query).split(' ');
  const hits = byFirst.filter((r) => {
    const rest = q.slice(tight(firstOf(r)).length);
    if (rest.length < 2) return false;
    const full = tight(r.name);
    if (full.endsWith(rest)) return true;
    // كلمات بالترتيب (مثلاً: محمد احمد العطاري)
    const nameTokens = normalizeArabic(r.name).split(' ');
    const firstLen = normalizeArabic(firstOf(r)).split(' ').length;
    let i = firstLen;
    for (const t of qTokens.slice(firstLen)) {
      while (i < nameTokens.length && nameTokens[i] !== t) i += 1;
      if (i >= nameTokens.length) return false;
      i += 1;
    }
    return qTokens.length > firstLen;
  });
  if (hits.length === 1) return found(hits[0]);
  if (hits.length > 1) return { status: 'ambiguous' };
  return { status: 'not_found' };
}

function found(r: SeatRow): SeatLookup {
  return { status: 'found', firstName: firstOf(r), serial: r.serial, hall: r.hall };
}
