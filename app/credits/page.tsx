import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'المصادر والتراخيص',
  description:
    'المصادر المفتوحة والتراخيص التي يعتمد عليها المختبر التشريحي في SEFT Lab: أسماء ومعرّفات BodyParts3D بترخيص CC BY 4.0، ومصطلحات ويكي بيانات CC0، ومكتبات three.js. المجسّم نفسه مبني بالكود.',
  alternates: { canonical: '/credits' },
};

interface Credit {
  name: string;
  what: string;
  by: string;
  license: string;
  licenseUrl: string;
  url: string;
  notice?: string;
  changes?: string;
}

const CREDITS: Credit[] = [
  {
    name: 'BodyParts3D 4.0',
    what: 'الأسماء الإنجليزية ومعرّفات FMA لمعظم التراكيب في المختبر التشريحي، من جداول أسماء الأجزاء (parts lists). لا نستخدم أي مجسّم من مجسّماتها.',
    by: 'The Database Center for Life Science (DBCLS)',
    license: 'Creative Commons Attribution 4.0 International (CC BY 4.0)',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    url: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html',
    notice: 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International',
    changes:
      'نقلنا الأسماء والمعرّفات كما هي. للتراكيب التي ليس لها مفهوم مستقل للجهة اليمنى أو اليسرى، أضفنا الجهة إلى الاسم العام (مثل right deltoid) وعلّمناها بأنها مشتقة.',
  },
  {
    name: 'Wikidata',
    what: 'الأسماء العربية واللاتينية والأوصاف القصيرة، بمطابقة معرّف FMA (الخاصية P1402)، ومعرّفات FMA لبعض العضلات والأعضاء غير الموجودة في جداول BodyParts3D. كل اسم عربي معروض بانتظار مراجعة مختص.',
    by: 'Wikidata contributors',
    license: 'CC0 1.0 (Public Domain Dedication)',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    url: 'https://www.wikidata.org/',
  },
  {
    name: 'three.js',
    what: 'محرك العرض ثلاثي الأبعاد في المتصفح.',
    by: 'three.js authors',
    license: 'MIT',
    licenseUrl: 'https://github.com/mrdoob/three.js/blob/dev/LICENSE',
    url: 'https://threejs.org/',
  },
  {
    name: 'React Three Fiber و drei',
    what: 'ربط three.js مع React، وأدوات التحكم بالكاميرا.',
    by: 'Poimandres',
    license: 'MIT',
    licenseUrl: 'https://github.com/pmndrs/react-three-fiber/blob/master/LICENSE',
    url: 'https://github.com/pmndrs/react-three-fiber',
  },
];

export default function CreditsPage() {
  return (
    <main dir="rtl" className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <Link href="/lab/anatomy" className="text-sm font-semibold text-[#2F6BFF] hover:underline">
        → العودة إلى المختبر التشريحي
      </Link>
      <h1 className="mt-4 text-2xl font-bold text-[#0A1630] sm:text-3xl dark:text-white">المصادر والتراخيص</h1>
      <p className="mt-3 text-sm leading-[1.9] text-[#475569] dark:text-[#CBD5E1]">
        SEFT Lab مبادرة تطوعية مجانية، والمختبر التشريحي مبني كاملاً على بيانات وأدوات مفتوحة المصدر، والمجسّم نفسه من عملنا. هذه الصفحة تذكر كل مصدر
        وترخيصه وما عدّلناه عليه، كما تشترط التراخيص.
      </p>

      <p
        role="note"
        className="mt-5 rounded-[14px] bg-amber-50 p-4 text-sm leading-[1.9] text-amber-900 dark:bg-amber-500/10 dark:text-amber-200"
      >
        المحتوى التشريحي للتعليم فقط، ولا يُعدّ استشارة طبية أو أداة تشخيص. الجسم ثلاثي الأبعاد نموذج توضيحي مبسّط بنيناه بالكود
        (أشكال هندسية تتولّد على جهازك)، فالأشكال والمقاسات والمواضع تقريبية وليست قياسات من جسم حقيقي.
      </p>

      <ul className="mt-8 space-y-4">
        {CREDITS.map((c) => (
          <li key={c.name} className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
            <h2 className="text-base font-bold text-[#0A1630] dark:text-white">
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="hover:text-[#2F6BFF] hover:underline">
                <bdi dir="ltr">{c.name}</bdi>
              </a>
            </h2>
            <p className="mt-2 text-sm leading-[1.9] text-[#475569] dark:text-[#CBD5E1]">{c.what}</p>
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex flex-wrap gap-2">
                <dt className="text-[#94A3B8]">الجهة:</dt>
                <dd className="text-[#0A1630] dark:text-white"><bdi dir="ltr">{c.by}</bdi></dd>
              </div>
              <div className="flex flex-wrap gap-2">
                <dt className="text-[#94A3B8]">الترخيص:</dt>
                <dd>
                  <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer" className="text-[#2F6BFF] hover:underline">
                    <bdi dir="ltr">{c.license}</bdi>
                  </a>
                </dd>
              </div>
            </dl>
            {c.notice && (
              <p className="mt-3 rounded-[10px] bg-[#F1F5F9] p-3 text-xs dark:bg-[#1E325C]/50">
                <span className="text-[#64748B]">نص الإسناد المطلوب: </span>
                <bdi dir="ltr" className="text-[#0A1630] dark:text-white">{c.notice}</bdi>
              </p>
            )}
            {c.changes && <p className="mt-2 text-xs leading-[1.8] text-[#64748B] dark:text-[#94A3B8]">{c.changes}</p>}
          </li>
        ))}
      </ul>

      <p className="mt-8 text-xs leading-[1.9] text-[#64748B] dark:text-[#94A3B8]">
        المختبر لا يستخدم أي أصول أو أسماء أو واجهات من منتجات تشريح تجارية، ولا يحمّل أي ملف مجسّمات: كل الأشكال مكتوبة في كود
        المختبر نفسه. لاحظت خطأً في مصطلح؟ راسلنا من صفحة{' '}
        <Link href="/about" className="text-[#2F6BFF] hover:underline">
          عن المنصة
        </Link>
        .
      </p>
    </main>
  );
}
