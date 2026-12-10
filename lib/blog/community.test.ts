import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromDoc, isSafeImageUrl, parseBody, parseTags, seoChecks, slugify, toBlogPost, validateSubmission } from './community';

const body = `## ما هي نقطة التعادل
نقطة التعادل هي عدد الوحدات اللي بيغطي كل التكاليف. ${'شرح إضافي مفيد للطالب. '.repeat(80)}

## العناصر
- التكاليف الثابتة
- التكاليف المتغيرة

1. احسب الهامش
2. اقسم الثابتة عليه

> نصيحة: احسب قبل أي خصم.

![رسم بياني](https://images.example.com/chart.png)
![سيء](http://evil.test/x.png)
<script>alert(1)</script>`;

test('parseBody builds safe blocks and drops unsafe images', () => {
  const b = parseBody(body);
  assert.deepEqual(b.map((x) => x.t), ['h2', 'p', 'h2', 'list', 'list', 'tip', 'img', 'p']);
  assert.equal((b[4] as { ordered?: boolean }).ordered, true);
  assert.equal((b[6] as { src: string }).src, 'https://images.example.com/chart.png');
  // HTML stays plain text (React escapes it)
  assert.equal((b[7] as { text: string }).text, '<script>alert(1)</script>');
});

test('image urls: https public hosts only', () => {
  assert.ok(isSafeImageUrl('https://i.imgur.com/a.jpg'));
  for (const bad of ['http://a.com/x.jpg', 'javascript:alert(1)', 'https://localhost/x', 'https://127.0.0.1/x', 'https://u:p@a.com/x', 'data:image/png;base64,AA'])
    assert.ok(!isSafeImageUrl(bad), bad);
});

test('tags and slugs', () => {
  assert.deepEqual(parseTags('#نقطة التعادل, محاسبة، #محاسبة\n<b>x</b>'), ['نقطة_التعادل', 'محاسبة', 'bxb']);
  assert.equal(slugify('كيف تحسب نقطة التعادل؟ شرح بسيط'), 'كيف-تحسب-نقطة-التعادل-شرح-بسيط');
  assert.equal(slugify('Break-Even  Point!!'), 'break-even-point');
});

test('validation catches bad input and accepts good input', () => {
  const bad = validateSubmission({ title: 'قصير', description: 'x', category: 'hack', tags: 'a', body: 'x', coverImage: 'http://x.com/a.png' });
  assert.equal(bad.ok, false);
  if (!bad.ok) for (const k of ['title', 'description', 'category', 'tags', 'body', 'coverImage']) assert.ok(k in bad.errors, k);

  const good = validateSubmission({
    title: 'نقطة التعادل: كيف تحسبها لمشروعك الصغير',
    description: 'شرح نقطة التعادل خطوة بخطوة بمثال محلول لمشروع صغير، مع أثر الخصم على عدد الوحدات اللي لازم تبيعها كل شهر لتغطية التكاليف.',
    category: 'accounting',
    tags: 'نقطة التعادل، محاسبة إدارية، مشاريع صغيرة',
    body,
    coverImage: 'https://images.example.com/cover.jpg',
    coverAlt: 'رسم يوضح نقطة التعادل',
  });
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.value.slug, 'نقطة-التعادل-كيف-تحسبها-لمشروعك-الصغير');
    const seo = seoChecks({ ...good.value, tags: good.value.tags.join(',') });
    assert.ok(seo.score >= 80, JSON.stringify(seo.checks.filter((c) => !c.ok)));
    const post = toBlogPost(fromDoc(good.value.slug, { ...good.value, status: 'published', authorName: 'سارة', publishedAt: '2026-12-11T10:00:00Z' }));
    assert.equal(post.publishedAt, '2026-12-11');
    assert.equal(post.author?.name, 'سارة');
    assert.equal(post.cover?.src, 'https://images.example.com/cover.jpg');
    assert.deepEqual(post.tags, ['نقطة التعادل', 'محاسبة إدارية', 'مشاريع صغيرة']);
  }
});

test('fromDoc sanitises stored data', () => {
  const p = fromDoc('x', { title: 'T', status: 'weird', category: 'nope', tags: ['a', 3], coverImage: 'javascript:alert(1)' });
  assert.equal(p.status, 'pending');
  assert.equal(p.category, 'news');
  assert.deepEqual(p.tags, ['a']);
  assert.equal(p.coverImage, '');
});
