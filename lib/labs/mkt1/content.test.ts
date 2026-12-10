import test from 'node:test';
import assert from 'node:assert/strict';
import { MKT_STAGES, PLAN_CHANNELS } from './content';
import { EMPTY_PLAN, checkPlan, gradeClassify, gradeNumeric, parseNumber, type PlanDraft } from './grading';

test('content is well formed', () => {
  const ids = new Set<string>();
  for (const st of MKT_STAGES) {
    assert.ok(st.tasks.length >= 5, `stage ${st.id} has enough tasks`);
    for (const t of st.tasks) {
      const k = `${st.id}:${t.id}`;
      assert.ok(!ids.has(k), `duplicate ${k}`);
      ids.add(k);
      if (t.kind === 'choice') assert.ok(t.options.some((o) => o.id === t.correct), k);
      if (t.kind === 'classify') {
        const buckets = new Set(t.buckets.map((b) => b.id));
        for (const it of t.items) assert.ok(buckets.has(it.bucket), `${k}:${it.id}`);
      }
    }
  }
});

test('every numeric answer matches its own data', () => {
  const n = (id: string) => {
    const t = MKT_STAGES.flatMap((s) => s.tasks).find((x) => x.id === id);
    assert.ok(t && t.kind === 'numeric', id);
    return t;
  };
  assert.ok(gradeNumeric(n('sam'), String(60_000 * 120 * 0.25)).correct);
  assert.ok(gradeNumeric(n('som'), String(1_800_000 * 0.02)).correct);
  assert.ok(gradeNumeric(n('matrix'), String(7 * 0.25 + 8 * 0.35 + 7 * 0.25 + 6 * 0.15)).correct);
  assert.ok(gradeNumeric(n('nps'), String(((110 - 40) / 200) * 100)).correct);
  assert.ok(gradeNumeric(n('ab-uplift'), String(((4 - 3) / 3) * 100)).correct);
  assert.ok(gradeNumeric(n('margin'), String(((7 - 4) / 7) * 100)).correct);
  assert.ok(gradeNumeric(n('discount'), String((800 * 3 - 1500 + 1500) / (5.6 - 4))).correct);
  assert.ok(gradeNumeric(n('cpc'), '0.17').correct);
  assert.ok(gradeNumeric(n('cpa'), String(300 / 54)).correct);
  assert.ok(gradeNumeric(n('roas'), String((54 * 12) / 300)).correct);
  // every channel's ROAS is consistent with a 12 JOD order
  for (const c of PLAN_CHANNELS) assert.ok(Math.abs(12 / c.cpa - c.roas) < 0.01, c.id);
});

test('numbers typed the way students type them', () => {
  assert.equal(parseNumber('١٬٨٠٠٬٠٠٠'.replace(/٬/g, ',')), 1_800_000);
  assert.equal(parseNumber('1,800,000 د.أ'), 1_800_000);
  assert.equal(parseNumber('42٫9%'), 42.9);
  assert.equal(parseNumber(' 4 % '), 4);
  assert.equal(parseNumber('abc'), null);
  assert.equal(parseNumber(''), null);
});

test('classify reports the wrong items', () => {
  const t = MKT_STAGES[0].tasks.find((x) => x.id === 'swot');
  assert.ok(t && t.kind === 'classify');
  const right = Object.fromEntries(t.items.map((i) => [i.id, i.bucket]));
  assert.deepEqual(gradeClassify(t, right), { correct: true, wrong: [] });
  assert.deepEqual(gradeClassify(t, { ...right, roaster: 'O' }).wrong, ['roaster']);
});

const good: PlanDraft = {
  metric: 'orders',
  target: '240',
  months: '3',
  segment: 'offices',
  price: '7',
  budget: { instagram: '140', tiktok: '0', google: '360', whatsapp: '100' },
  kpis: ['roas', 'cpa', 'cr'],
};

test('a sound plan passes', () => {
  const r = checkPlan(good);
  assert.ok(r.passed, JSON.stringify(r.checks.filter((c) => !c.ok)));
  assert.ok(r.forecast.totalOrders >= 240);
});

test('plan mistakes are caught with a reason', () => {
  const fail = (p: Partial<PlanDraft>, id: string) => {
    const r = checkPlan({ ...good, ...p });
    assert.equal(r.passed, false);
    assert.equal(r.checks.find((c) => c.id === id)?.ok, false, id);
  };
  fail({ metric: 'followers' }, 'goal');
  fail({ target: '100' }, 'goal');
  fail({ months: '' }, 'goal');
  fail({ segment: 'students' }, 'segment');
  fail({ price: '5.5' }, 'price');
  fail({ price: '12' }, 'price');
  fail({ budget: { instagram: '100', tiktok: '0', google: '360', whatsapp: '100' } }, 'budget');
  fail({ budget: { instagram: '0', tiktok: '200', google: '300', whatsapp: '100' } }, 'budget');
  fail({ budget: { instagram: '0', tiktok: '0', google: '400', whatsapp: '200' } }, 'budget');
  fail({ kpis: ['roas', 'likes', 'cpa'] }, 'kpis');
  fail({ target: '300' }, 'forecast');
  assert.equal(checkPlan(EMPTY_PLAN).passed, false);
});
