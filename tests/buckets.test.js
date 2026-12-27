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

// 1. Worked example: 4 weeks + 2 days expiry (4 full weekly + 1 partial 2-day)
test('1. 4w + 2d expiry -> 4 full weekly + 1 partial 2-day', () => {
  const now = '2026-12-27T00:00:00Z';
  const validUntil = new Date(new Date(now).getTime() + (4 * 7 + 2) * DAY).toISOString();
  const r = B.computeBuckets({
    now,
    windowKind: 'weekly',
    resetAt: null,
    validUntil,
    remainingPercent: 79
  });
  assert.strictEqual(r.fullCount, 4);
  assert.strictEqual(r.partialCount, 1);
  assert.strictEqual(r.partialDurationMs, 2 * DAY);
  assert.strictEqual(r.buckets.length, 5);
  assert.strictEqual(r.buckets[4].kind, 'partial');
});

// 2. Nested 5h-in-weekly (Codex-like: 0% 5h reset in 1h20m, 69% weekly reset in 6d11h)
test('2. Nested 5h-in-weekly (time refills + honest unknown conversion)', () => {
  const r = B.computeNested5hInWeekly({
    now: '2026-12-27T09:30:00-05:00',
    reset5hAt: '2026-12-27T10:50:00-05:00',
    resetWeeklyAt: '2027-01-02T20:54:00-05:00',
    validUntil: null,
    fiveHourPercent: 0,
    weeklyPercent: 69
  });
  // From 10:50 Dec 27 to 20:54 Jan 2 = 154h 4m -> floor((154h4m - 1ms)/5h) + 1 = 30 + 1 = 31 refills
  assert.strictEqual(r.refillsBeforeWeeklyReset, 31);
  assert.strictEqual(r.conversionKnown, false);
  assert.strictEqual(r.fullSessionsFromQuota, null);
  assert.strictEqual(r.canEmptyIn3Sessions, null);
  // Check explicit evidenced ratio constant works when provided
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

// 3. Partial first bucket (now mid-window, next reset sooner than a full 7d window)
test('3. Partial first bucket (now mid-window: 3d until reset, 10d until expiry)', () => {
  const now = '2026-12-27T00:00:00Z';
  const resetAt = new Date(new Date(now).getTime() + 3 * DAY).toISOString();
  const validUntil = new Date(new Date(now).getTime() + 10 * DAY).toISOString();
  const r = B.computeBuckets({
    now,
    windowKind: 'weekly',
    resetAt,
    validUntil,
    remainingPercent: 50
  });
  assert.strictEqual(r.currentBucket.isPartial, true);
  assert.strictEqual(r.currentBucket.durationMs, 3 * DAY);
  assert.strictEqual(r.fullCount, 1);
  assert.strictEqual(r.partialCount, 1);
  assert.strictEqual(r.refillsBeforeExpiry, 1);
  assert.strictEqual(r.buckets.length, 2);
});

// 4. Expiry before next reset
test('4. Expiry before next reset (clipped current bucket, 0 refills)', () => {
  const now = '2026-12-27T00:00:00Z';
  const resetAt = new Date(new Date(now).getTime() + 5 * DAY).toISOString();
  const validUntil = new Date(new Date(now).getTime() + 2 * DAY).toISOString();
  const r = B.computeBuckets({
    now,
    windowKind: 'weekly',
    resetAt,
    validUntil,
    remainingPercent: 40
  });
  assert.strictEqual(r.expiryBeforeReset, true);
  assert.strictEqual(r.fullCount, 0);
  assert.strictEqual(r.partialCount, 1);
  assert.strictEqual(r.partialDurationMs, 2 * DAY);
  assert.strictEqual(r.refillsBeforeExpiry, 0);
});

// 5. 0% and 100% edge cases
test('5. 0% exhausted & 100% full edge cases', () => {
  const r0 = B.computeBuckets({
    now: '2026-12-27T09:30:00-05:00',
    windowKind: '5h',
    resetAt: '2026-12-27T10:50:00-05:00',
    validUntil: null,
    remainingPercent: 0
  });
  assert.strictEqual(r0.exhausted, true);
  assert.strictEqual(r0.full, false);
  const r100 = B.computeBuckets({
    now: '2026-12-27T09:30:00-05:00',
    windowKind: 'daily',
    resetAt: '2026-12-28T00:00:00-05:00',
    validUntil: null,
    remainingPercent: 100
  });
  assert.strictEqual(r100.exhausted, false);
  assert.strictEqual(r100.full, true);
});

// 6. null reset / null expiry graceful degradation
test('6. null reset and null expiry degrade gracefully', () => {
  const r = B.computeBuckets({
    now: '2026-12-27T09:30:00-05:00',
    windowKind: 'monthly',
    resetAt: null,
    validUntil: null,
    remainingPercent: 98
  });
  assert.strictEqual(r.resetUnknown, true);
  assert.strictEqual(r.expiryUnknown, true);
  assert.strictEqual(r.fullCount, null);
  assert.strictEqual(r.partialCount, null);
  assert.strictEqual(r.refillsBeforeExpiry, null);
  assert.strictEqual(r.currentBucket.remainingPercent, 98);
});

const passed = results.filter(x => x.ok).length;
console.log(`\nSUMMARY: ${passed}/${results.length} tests passed`);
