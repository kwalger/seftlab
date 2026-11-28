import {
  buildAdjusting,
  buildBank,
  buildClosing,
  buildCycle,
  buildDepreciation,
  buildInventory,
  buildMerch,
  buildPetty,
  buildReceivables,
} from './cases-a1';
import { buildBonds, buildCashflow, buildCorporation, buildPartnership, buildRatios } from './cases-a2';
import type { CaseId, CaseMeta, PracticeCase } from './types';

export const PRACTICE_DISCLAIMER =
  'مختبر تدريبي مبني على مبادئ المحاسبة المتعارف عليها ومعايير IFRS/IAS ذات الصلة. ليس اعتماداً رسمياً ولا بديلاً عن مناهج جامعتك أو شهادات ACCA/CPA.';

export const CASES: CaseMeta[] = [
  { id: 'a1-cycle', unit: 1, title: 'الدورة المحاسبية لمنشأة خدمية', topic: 'القيود والترحيل وميزان المراجعة', summary: '9 معاملات → ميزان مراجعة → قائمة دخل', minutes: 15, build: buildCycle },
  { id: 'a1-adjusting', unit: 1, title: 'قيود التسوية', topic: 'المستحقات والمقدمات والإهلاك', summary: '6 قيود تسوية → جدول الأرصدة المعدلة', ref: 'الإطار المفاهيمي: أساس الاستحقاق', minutes: 15, build: buildAdjusting },
  { id: 'a1-merch', unit: 1, title: 'المشتريات والمبيعات', topic: 'الجرد المستمر والخصومات والمردودات', summary: '6 قيود → مجمل الربح', ref: 'IAS 2', minutes: 15, build: buildMerch },
  { id: 'a1-closing', unit: 1, title: 'قيود الإقفال', topic: 'ملخص الدخل ورأس المال', summary: '4 قيود إقفال → رصيد رأس المال', minutes: 10, build: buildClosing },
  { id: 'a1-bank', unit: 1, title: 'مذكرة تسوية البنك', topic: 'الضبط الداخلي للنقدية', summary: 'جدولان + 3 قيود', minutes: 12, build: buildBank },
  { id: 'a1-receivables', unit: 1, title: 'المدينون ومخصص الديون', topic: 'الشطب والاسترداد والتقدير', summary: '4 قيود + جدول المخصص', ref: 'IFRS 9: الخسائر الائتمانية المتوقعة', minutes: 15, build: buildReceivables },
  { id: 'a1-depreciation', unit: 1, title: 'إهلاك الأصول الثابتة', topic: 'القسط الثابت والمتناقص والإنتاج', summary: 'جدولان + قيد', ref: 'IAS 16', minutes: 12, build: buildDepreciation },
  { id: 'a1-inventory', unit: 1, title: 'تسعير المخزون', topic: 'FIFO والمتوسط المرجح وLIFO', summary: 'جدول مقارنة من 10 خلايا', ref: 'IAS 2', minutes: 12, build: buildInventory },
  { id: 'a1-petty', unit: 1, title: 'صندوق المصاريف النثرية', topic: 'العهدة الثابتة والتغذية', summary: 'قيدان + حصر الصندوق', minutes: 8, build: buildPetty },
  { id: 'a2-partnership', unit: 2, title: 'الشركات التضامنية', topic: 'التأسيس وتوزيع الأرباح', summary: 'قيدان + جدول توزيع', minutes: 15, build: buildPartnership },
  { id: 'a2-corporation', unit: 2, title: 'شركات المساهمة', topic: 'إصدار الأسهم والتوزيعات', summary: '4 قيود + حقوق المساهمين', minutes: 15, build: buildCorporation },
  { id: 'a2-bonds', unit: 2, title: 'السندات', topic: 'الإصدار بخصم أو علاوة والإطفاء', summary: 'قيدان + جدول إطفاء', ref: 'IFRS 9', minutes: 18, build: buildBonds },
  { id: 'a2-cashflow', unit: 2, title: 'قائمة التدفقات النقدية', topic: 'الطريقة غير المباشرة', summary: 'قائمة كاملة من 14 سطراً', ref: 'IAS 7', minutes: 15, build: buildCashflow },
  { id: 'a2-ratios', unit: 2, title: 'التحليل المالي بالنسب', topic: 'السيولة والمديونية والربحية', summary: '7 نسب مالية', ref: 'IAS 1', minutes: 10, build: buildRatios },
];

export const getCaseMeta = (id: CaseId): CaseMeta => {
  const m = CASES.find((c) => c.id === id);
  if (!m) throw new Error(`حالة غير معروفة: ${id}`);
  return m;
};

export function buildCase(id: CaseId, seed: number): PracticeCase {
  return getCaseMeta(id).build(seed);
}
