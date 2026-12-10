import { postUrl } from '@/lib/blog';
import { listAllPosts } from '@/lib/server/blog-feed';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seftlab.com';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function GET() {
  const items = (await listAllPosts())
    .map(
      (p) => `<item><title>${esc(p.title)}</title><link>${postUrl(p.slug)}</link><guid>${postUrl(p.slug)}</guid><pubDate>${new Date(`${p.publishedAt}T08:00:00Z`).toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`
    )
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>مدونة SEFT Lab</title><link>${BASE_URL}/blog</link><description>شروحات محاسبة وتسويق وأخبار مبادرة SEFT Lab</description><language>ar</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
