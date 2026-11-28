import type { Metadata } from 'next';
import { AccountingLabClient } from '@/components/labs/accounting/accounting-lab-client';

export const metadata: Metadata = {
  title: 'مختبر المحاسبة المالية',
  description:
    'تدرّب مجاناً في مختبر المحاسبة المالية على القيود اليومية، الأستاذ العام، ومعادلة الميزانية بتصحيح آلي فوري على الهاتف والكمبيوتر. ابدأ التطبيق الآن.',
  alternates: {
    canonical: '/labs/accounting',
  },
};

export default function AccountingLabPage() {
  return <AccountingLabClient />;
}
