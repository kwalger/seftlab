import test from 'node:test';
import assert from 'node:assert/strict';
import { lookupSeat, SEATS } from './mid-seats';

test('63 students, serials 1..63, halls split at 32/33', () => {
  assert.equal(SEATS.length, 63);
  SEATS.forEach((r, i) => {
    assert.equal(r.serial, i + 1);
    assert.equal(r.hall, r.serial <= 32 ? '201' : '202');
  });
});

test('unique first name returns seat', () => {
  assert.deepEqual(lookupSeat('فهد'), { status: 'found', firstName: 'فهد', serial: 63, hall: '202' });
  assert.deepEqual(lookupSeat('  أسيد '), { status: 'found', firstName: 'اسيد', serial: 11, hall: '201' });
  assert.equal((lookupSeat('عيسي') as { serial: number }).serial, 15);
  assert.equal((lookupSeat('بهاء الدين') as { serial: number }).serial, 2);
  assert.equal((lookupSeat('عبد الرحمن') as { serial: number }).serial, 31);
  assert.equal((lookupSeat('حمزة') as { serial: number }).serial, 44);
});

test('shared first names ask for the family name', () => {
  for (const n of ['محمد', 'راشد', 'لين', 'احمد', 'محمود', 'رنيم', 'حلا', 'عبدالله', 'عبد الله']) {
    assert.equal(lookupSeat(n).status, 'ambiguous', n);
  }
});

test('first + family name resolves', () => {
  const s = (q: string) => (lookupSeat(q) as { serial?: number }).serial;
  assert.equal(s('محمد الطوباسي'), 7);
  assert.equal(s('محمد عبد ربه'), 23);
  assert.equal(s('محمد العطاري'), 33);
  assert.equal(s('محمد احمد العطاري'), 33);
  assert.equal(s('راشد الحسن'), 4);
  assert.equal(s('لين شعبان'), 13);
  assert.equal(s('رنيم الشلبي'), 61);
  assert.equal(s('حلا حسن'), 58);
  assert.equal(s('عبد الله الهربيشي'), 12);
  assert.equal(s('عبدالله ابو خليل'), 51);
  assert.equal(s('محمود خريشه'), 62);
  assert.equal(s('محمد جميل محمد خضير'), 41);
});

test('unknown names are not found', () => {
  assert.equal(lookupSeat('سامي').status, 'not_found');
  assert.equal(lookupSeat('محمد الزعبي').status, 'not_found');
  assert.equal(lookupSeat('م').status, 'not_found');
});
