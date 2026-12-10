import { Lightbulb } from 'lucide-react';
import type { BlogBlock } from '@/lib/blog/types';

export function BlogBody({ blocks }: { blocks: BlogBlock[] }) {
  return (
    <div className="text-[15px] leading-[2] text-[#334155] dark:text-[#CBD5E1]">
      {blocks.map((b, i) => (
        <BlogBlockView key={i} b={b} />
      ))}
    </div>
  );
}

export function BlogBlockView({ b }: { b: BlogBlock }) {
  switch (b.t) {
    case 'h2':
      return <h2 className="mt-8 text-xl font-extrabold text-[#0A1630] dark:text-white">{b.text}</h2>;
    case 'p':
      return <p className="mt-4">{b.text}</p>;
    case 'list': {
      const Tag = b.ordered ? 'ol' : 'ul';
      return (
        <Tag className={`mt-4 space-y-2 ps-6 ${b.ordered ? 'list-decimal' : 'list-disc'}`}>
          {b.items.map((it) => (
            <li key={it}>{it}</li>
          ))}
        </Tag>
      );
    }
    case 'formula':
      return (
        <p className="mt-4 rounded-[12px] border border-[#2F6BFF]/30 bg-[#2F6BFF]/5 px-4 py-3 text-center font-bold text-[#0A1630] dark:text-white">
          {b.text}
        </p>
      );
    case 'table':
      return (
        <div className="mt-4 overflow-x-auto rounded-[12px] border border-[#E2E8F0] dark:border-[#1E325C]">
          <table className="w-full text-start text-sm">
            <thead className="bg-[#F1F5F9] dark:bg-[#0F1E3E]">
              <tr>
                {b.head.map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 text-start font-bold text-[#0A1630] dark:text-white">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r) => (
                <tr key={r.join('|')} className="border-t border-[#E2E8F0] dark:border-[#1E325C]">
                  {r.map((c, i) => (
                    <td key={i} className="px-3 py-2">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'img':
      return (
        <figure className="mt-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- صور خارجية بروابط الكتّاب */}
          <img src={b.src} alt={b.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="w-full rounded-[14px] border border-[#E2E8F0] dark:border-[#1E325C]" />
          {b.alt && <figcaption className="mt-2 text-center text-xs text-[#64748B]">{b.alt}</figcaption>}
        </figure>
      );
    case 'tip':
      return (
        <aside className="mt-5 flex gap-2 rounded-[12px] bg-[#FEF9C3]/60 p-4 text-[14px] dark:bg-[#422006]/40">
          <Lightbulb className="mt-1 h-4 w-4 shrink-0 text-[#CA8A04]" aria-hidden="true" />
          <p>{b.text}</p>
        </aside>
      );
  }
}

