import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLOG_POSTS } from './posts';
import { getPost, listPosts, readingMinutes, relatedPosts } from './index';

test('posts are well-formed for search engines', () => {
  const slugs = new Set<string>();
  for (const p of BLOG_POSTS) {
    assert.match(p.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, p.slug);
    assert.ok(!slugs.has(p.slug), `duplicate slug ${p.slug}`);
    slugs.add(p.slug);
    assert.ok(p.title.length >= 20 && p.title.length <= 80, `title length ${p.slug}: ${p.title.length}`);
    assert.ok(p.description.length >= 100 && p.description.length <= 170, `description length ${p.slug}: ${p.description.length}`);
    assert.match(p.publishedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(p.blocks.some((b) => b.t === 'h2'), `${p.slug} needs subheadings`);
    for (const b of p.blocks) if (b.t === 'table') for (const r of b.rows) assert.equal(r.length, b.head.length, p.slug);
  }
});

test('lookup, ordering and related posts', () => {
  assert.equal(getPost('break-even-point')?.category, 'accounting');
  assert.equal(getPost('nope'), undefined);
  const list = listPosts();
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].publishedAt >= list[i].publishedAt);
  const post = getPost('roas-cpa-ctr-explained')!;
  const rel = relatedPosts(post);
  assert.equal(rel.length, 3);
  assert.ok(!rel.some((p) => p.slug === post.slug));
  assert.ok(readingMinutes(post) >= 1);
});
