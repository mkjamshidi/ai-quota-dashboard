const assert = require('assert');
const B = require('../web/buckets.js');

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log('PASS:', name);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.log('FAIL:', name, '->', err.message);
    process.exitCode = 1;
  }
}

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

// --- Original 6 tests (preserved verbatim) ---
test('1. 4w + 2d expiry -> 4 full weekly + 1 partial 2-day', () => {
  const now = '2026-12-27T00:00:00Z';
  const validUntil = new Date(new Date(now).getTime() + (4 * 7 + 2) * DAY).toISOString();
  const r = B.computeBuckets({ now, windowKind: 'weekly', resetAt: null, validUntil, remainingPercent: 79 });
  assert.strictEqual(r.fullCount, 4);
  assert.strictEqual(r.partialCount, 1);
  assert.strictEqual(r.partialDurationMs, 2 * DAY);
  assert.strictEqual(r.buckets.length, 5);
  assert.strictEqual(r.buckets[4].kind, 'partial');
});

test('2. Nested 5h-in-weekly (time refills + honest unknown conversion)', () => {
  const r = B.computeNested5hInWeekly({
    now: '2026-12-27T09:30:00-05:00',
    reset5hAt: '2026-12-27T10:50:00-05:00',
    resetWeeklyAt: '2027-01-02T20:54:00-05:00',
    validUntil: null,
    fiveHourPercent: 0,
    weeklyPercent: 69
  });
  assert.strictEqual(r.refillsBeforeWeeklyReset, 31);
  assert.strictEqual(r.conversionKnown, false);
  assert.strictEqual(r.fullSessionsFromQuota, null);
  assert.strictEqual(r.canEmptyIn3Sessions, null);
  const r2 = B.computeNested5hInWeekly({
    now: '2026-12-27T09:30:00-05:00',
    reset5hAt: '2026-12-27T10:50:00-05:00',
    resetWeeklyAt: '2027-01-02T20:54:00-05:00',
    fiveHourPercent: 0,
    weeklyPercent: 69,
    ratioPct: 25
  });
  assert.strictEqual(r2.conversionKnown, true);
  assert.strictEqual(r2.fullSessionsFromQuota, 2);
  assert.strictEqual(r2.canEmptyIn3Sessions, true);
});

test('3. Partial first bucket (now mid-window: 3d until reset, 10d until expiry)', () => {
  const now = '2026-12-27T00:00:00Z';
  const resetAt = new Date(new Date(now).getTime() + 3 * DAY).toISOString();
  const validUntil = new Date(new Date(now).getTime() + 10 * DAY).toISOString();
  const r = B.computeBuckets({ now, windowKind: 'weekly', resetAt, validUntil, remainingPercent: 50 });
  assert.strictEqual(r.currentBucket.isPartial, true);
  assert.strictEqual(r.currentBucket.durationMs, 3 * DAY);
  assert.strictEqual(r.fullCount, 1);
  assert.strictEqual(r.partialCount, 1);
  assert.strictEqual(r.refillsBeforeExpiry, 1);
});

test('4. Expiry before next reset (clipped current bucket, 0 refills)', () => {
  const now = '2026-12-27T00:00:00Z';
  const resetAt = new Date(new Date(now).getTime() + 5 * DAY).toISOString();
  const validUntil = new Date(new Date(now).getTime() + 2 * DAY).toISOString();
  const r = B.computeBuckets({ now, windowKind: 'weekly', resetAt, validUntil, remainingPercent: 40 });
  assert.strictEqual(r.expiryBeforeReset, true);
  assert.strictEqual(r.fullCount, 0);
  assert.strictEqual(r.partialCount, 1);
  assert.strictEqual(r.partialDurationMs, 2 * DAY);
  assert.strictEqual(r.refillsBeforeExpiry, 0);
});

test('5. 0% exhausted & 100% full edge cases', () => {
  const r0 = B.computeBuckets({ now: '2026-12-27T09:30:00-05:00', windowKind: '5h', resetAt: '2026-12-27T10:50:00-05:00', validUntil: null, remainingPercent: 0 });
  assert.strictEqual(r0.exhausted, true);
  assert.strictEqual(r0.full, false);
  const r100 = B.computeBuckets({ now: '2026-12-27T09:30:00-05:00', windowKind: 'daily', resetAt: '2026-12-28T00:00:00-05:00', validUntil: null, remainingPercent: 100 });
  assert.strictEqual(r100.exhausted, false);
  assert.strictEqual(r100.full, true);
});

test('6. null reset and null expiry degrade gracefully', () => {
  const r = B.computeBuckets({ now: '2026-12-27T09:30:00-05:00', windowKind: 'monthly', resetAt: null, validUntil: null, remainingPercent: 98 });
  assert.strictEqual(r.resetUnknown, true);
  assert.strictEqual(r.expiryUnknown, true);
  assert.strictEqual(r.fullCount, null);
  assert.strictEqual(r.partialCount, null);
  assert.strictEqual(r.refillsBeforeExpiry, null);
  assert.strictEqual(r.currentBucket.remainingPercent, 98);
});

// --- Extended v1.2.0 tests ---
test('7. one-time non-refilling bucket (v0 credit)', () => {
  const r = B.computeBuckets({ now: '2026-12-27T09:30:00-05:00', windowKind: 'one-time', resetAt: null, validUntil: null, remainingPercent: 79.4 });
  assert.strictEqual(r.noRenew, true);
  assert.strictEqual(r.refillsBeforeExpiry, 0);
  assert.strictEqual(r.remainingPercent, 79.4);
  assert.strictEqual(r.fullCount, 1);
});

test('8. unknown window type (Claude free)', () => {
  const r = B.computeBuckets({ now: '2026-12-27T09:30:00-05:00', windowKind: 'unknown', resetAt: null, validUntil: null, remainingPercent: null });
  assert.strictEqual(r.remainingPercent, null);
  assert.strictEqual(r.resetUnknown, true);
  assert.strictEqual(r.refillsBeforeExpiry, null);
});

test('9. minute nested inside daily (OpenRouter / AI Studio)', () => {
  const r = B.computeNested({
    now: '2026-12-27T09:30:00-05:00',
    innerKind: 'minute',
    outerKind: 'daily',
    resetInnerAt: '2026-12-27T09:31:00-05:00',
    resetOuterAt: '2026-12-27T19:00:00-05:00',
    innerPercent: null,
    outerPercent: null
  });
  // 09:31 to 19:00 = 569 minutes -> 569 refills
  assert.strictEqual(r.refillsBeforeOuterReset, 569);
  assert.strictEqual(r.conversionKnown, false);
});

test('10. daily nested inside monthly (Lovable / Replit / Figma)', () => {
  const models = B.buildServiceBucketModels({
    id: 'lovable',
    name: 'Lovable',
    windows: [
      { kind: 'daily', label: 'روزانه', percent: 100, reset_at: '2026-12-28T00:00:00-05:00' },
      { kind: 'monthly', label: 'ماهانه', percent: 60, reset_at: null }
    ]
  }, '2026-12-27T09:30:00-05:00');
  assert.strictEqual(models.length, 2);
  assert.strictEqual(models[0].bucketType, 'nested');
  assert.strictEqual(models[1].bucketType, 'nested');
  assert.strictEqual(models[0].nestedInfo.innerKind, 'daily');
  assert.strictEqual(models[0].nestedInfo.outerKind, 'monthly');
});

test('11. monthly single bucket with unknown reset (Copilot / Canva)', () => {
  const models = B.buildServiceBucketModels({
    id: 'copilot',
    name: 'GitHub Copilot',
    windows: [
      { kind: 'monthly', label: 'پیشنهاد درون‌خطی', percent: 98, reset_at: null },
      { kind: 'monthly', label: 'اعتبار شامل‌شده', percent: 91, reset_at: null }
    ]
  }, '2026-12-27T09:30:00-05:00');
  assert.strictEqual(models.length, 2);
  assert.strictEqual(models[0].bucketType, 'single');
  assert.strictEqual(models[1].bucketType, 'single');
  assert.strictEqual(models[0].refillKnown, false);
});

const passed = results.filter(x => x.ok).length;
console.log(`\nSUMMARY: ${passed}/${results.length} tests passed`);
