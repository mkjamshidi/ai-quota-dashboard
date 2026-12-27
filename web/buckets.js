(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QuotaBuckets = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const HOUR = 3600 * 1000;
  const DAY = 24 * HOUR;
  const WINDOW_MS = {
    '5h': 5 * HOUR,
    daily: DAY,
    weekly: 7 * DAY,
    monthly: 30 * DAY
  };

  /**
   * Configurable conversion ratio: how many percentage points of the WEEKLY quota
   * correspond to 1 full 5-hour quota bucket.
   * DEFAULT = null (HONEST UNKNOWN — no evidenced ratio exists in repo/API data).
   * Do NOT fabricate a ratio from percentages alone.
   */
  const DEFAULT_5H_TO_WEEKLY_RATIO_PCT = null;

  function toMs(iso) {
    if (!iso) return null;
    const ms = new Date(iso).getTime();
    return Number.isNaN(ms) ? null : ms;
  }

  function formatDurationFa(ms) {
    const fa = new Intl.NumberFormat('fa-IR');
    if (ms == null || ms < 0) return 'نامشخص';
    if (ms === 0) return '۰ دقیقه';
    const totalMin = Math.floor(ms / 60000);
    const w = Math.floor(totalMin / (7 * 24 * 60));
    const remAfterW = totalMin % (7 * 24 * 60);
    const d = Math.floor(remAfterW / (24 * 60));
    const remAfterD = remAfterW % (24 * 60);
    const h = Math.floor(remAfterD / 60);
    const m = remAfterD % 60;
    const parts = [];
    if (w) parts.push(fa.format(w) + ' هفته');
    if (d) parts.push(fa.format(d) + ' روز');
    if (h) parts.push(fa.format(h) + ' ساعت');
    if (m && !w && !d) parts.push(fa.format(m) + ' دقیقه');
    return parts.length ? parts.join(' و ') : fa.format(Math.max(1, totalMin)) + ' دقیقه';
  }

  /**
   * Partition time interval [now, validUntil] given windowKind and next reset_at.
   * Returns remaining full buckets + at most one partial tail bucket + current bucket metadata.
   */
  function computeBuckets(opts) {
    const nowMs = toMs(opts.now) ?? Date.now();
    const windowKind = opts.windowKind;
    const windowMs = WINDOW_MS[windowKind];
    if (!windowMs) throw new Error('Unsupported windowKind: ' + windowKind);

    const resetMs = toMs(opts.resetAt);
    const expiryMs = toMs(opts.validUntil);
    const pct = opts.remainingPercent == null ? null : Math.max(0, Math.min(100, Number(opts.remainingPercent)));

    const result = {
      windowKind,
      windowMs,
      now: new Date(nowMs).toISOString(),
      resetAt: resetMs != null ? new Date(resetMs).toISOString() : null,
      validUntil: expiryMs != null ? new Date(expiryMs).toISOString() : null,
      remainingPercent: pct,
      exhausted: pct === 0,
      full: pct === 100,
      resetUnknown: resetMs == null,
      expiryUnknown: expiryMs == null,
      expired: false,
      resetPassed: resetMs != null && resetMs <= nowMs,
      expiryBeforeReset: false,
      currentBucket: null,
      buckets: [],
      fullCount: null,
      partialCount: null,
      partialDurationMs: 0,
      refillsBeforeExpiry: null
    };

    if (expiryMs != null && expiryMs <= nowMs) {
      result.expired = true;
      result.fullCount = 0;
      result.partialCount = 0;
      result.refillsBeforeExpiry = 0;
      return result;
    }

    // Case A: Both reset and expiry are unknown
    if (resetMs == null && expiryMs == null) {
      result.currentBucket = {
        index: 0,
        kind: 'current',
        isPartial: null,
        start: result.now,
        end: null,
        durationMs: null,
        remainingPercent: pct
      };
      return result;
    }

    // Case B: resetAt unknown, validUntil known -> partition directly from now to validUntil
    if (resetMs == null && expiryMs != null) {
      const span = expiryMs - nowMs;
      const full = Math.floor(span / windowMs);
      const rem = span % windowMs;
      let cursor = nowMs;
      for (let i = 0; i < full; i++) {
        result.buckets.push({
          index: i,
          kind: 'full',
          isPartial: false,
          start: new Date(cursor).toISOString(),
          end: new Date(cursor + windowMs).toISOString(),
          durationMs: windowMs,
          remainingPercent: i === 0 ? pct : 100
        });
        cursor += windowMs;
      }
      if (rem > 0) {
        result.buckets.push({
          index: full,
          kind: 'partial',
          isPartial: true,
          start: new Date(cursor).toISOString(),
          end: new Date(expiryMs).toISOString(),
          durationMs: rem,
          remainingPercent: full === 0 ? pct : 100
        });
      }
      result.currentBucket = result.buckets[0] || null;
      result.fullCount = full;
      result.partialCount = rem > 0 ? 1 : 0;
      result.partialDurationMs = rem;
      return result;
    }

    // Case C: resetAt known & in future, validUntil unknown
    if (resetMs != null && expiryMs == null) {
      if (resetMs <= nowMs) {
        result.currentBucket = {
          index: 0,
          kind: 'current',
          isPartial: null,
          start: result.now,
          end: result.resetAt,
          durationMs: 0,
          remainingPercent: pct
        };
        return result;
      }
      const curDur = resetMs - nowMs;
      const curPartial = curDur < windowMs;
      result.currentBucket = {
        index: 0,
        kind: curPartial ? 'partial' : 'full',
        isPartial: curPartial,
        start: result.now,
        end: result.resetAt,
        durationMs: curDur,
        remainingPercent: pct
      };
      result.buckets.push(result.currentBucket);
      return result;
    }

    // Case D: Both resetAt and validUntil known
    if (resetMs <= nowMs) {
      // Reset already passed; partition remaining horizon from now to validUntil
      return computeBuckets({
        now: result.now,
        windowKind,
        resetAt: null,
        validUntil: result.validUntil,
        remainingPercent: pct
      });
    }

    if (expiryMs < resetMs) {
      // Expiry arrives BEFORE next reset
      const dur = expiryMs - nowMs;
      const isPartial = dur < windowMs;
      result.expiryBeforeReset = true;
      result.currentBucket = {
        index: 0,
        kind: isPartial ? 'partial' : 'full',
        isPartial,
        start: result.now,
        end: result.validUntil,
        durationMs: dur,
        remainingPercent: pct,
        clippedByExpiry: true
      };
      result.buckets.push(result.currentBucket);
      result.fullCount = isPartial ? 0 : 1;
      result.partialCount = isPartial ? 1 : 0;
      result.partialDurationMs = isPartial ? dur : 0;
      result.refillsBeforeExpiry = 0;
      return result;
    }

    // Normal case: now < resetMs <= expiryMs
    const firstDur = resetMs - nowMs;
    const firstPartial = firstDur < windowMs;
    result.currentBucket = {
      index: 0,
      kind: firstPartial ? 'partial' : 'full',
      isPartial: firstPartial,
      start: result.now,
      end: result.resetAt,
      durationMs: firstDur,
      remainingPercent: pct
    };
    result.buckets.push(result.currentBucket);

    let fullCount = firstPartial ? 0 : 1;
    let partialCount = firstPartial ? 1 : 0;
    let partialDurationMs = firstPartial ? firstDur : 0;
    let refillsBeforeExpiry = 0;

    // Count reset boundary at resetMs if strictly before expiryMs
    if (resetMs < expiryMs) {
      refillsBeforeExpiry += 1;
      const tailSpan = expiryMs - resetMs;
      const fullAfter = Math.floor(tailSpan / windowMs);
      const remAfter = tailSpan % windowMs;
      let cursor = resetMs;
      for (let i = 0; i < fullAfter; i++) {
        result.buckets.push({
          index: result.buckets.length,
          kind: 'full',
          isPartial: false,
          start: new Date(cursor).toISOString(),
          end: new Date(cursor + windowMs).toISOString(),
          durationMs: windowMs,
          remainingPercent: 100
        });
        cursor += windowMs;
        fullCount += 1;
        if (cursor < expiryMs) refillsBeforeExpiry += 1;
      }
      if (remAfter > 0) {
        result.buckets.push({
          index: result.buckets.length,
          kind: 'partial',
          isPartial: true,
          start: new Date(cursor).toISOString(),
          end: result.validUntil,
          durationMs: remAfter,
          remainingPercent: 100
        });
        partialCount += 1;
        partialDurationMs = remAfter;
      }
    }

    result.fullCount = fullCount;
    result.partialCount = partialCount;
    result.partialDurationMs = partialDurationMs;
    result.refillsBeforeExpiry = refillsBeforeExpiry;
    return result;
  }

  /**
   * Nested 5-hour buckets inside the current weekly bucket (plus optional expiry bound).
   * Enforces strict math honesty: never invents a 5h-to-weekly conversion ratio.
   */
  function computeNested5hInWeekly(opts) {
    const nowMs = toMs(opts.now) ?? Date.now();
    const w5Ms = WINDOW_MS['5h'];
    const r5Ms = toMs(opts.reset5hAt);
    const rwMs = toMs(opts.resetWeeklyAt);
    const expMs = toMs(opts.validUntil);
    const pct5 = opts.fiveHourPercent == null ? null : Math.max(0, Math.min(100, Number(opts.fiveHourPercent)));
    const pctW = opts.weeklyPercent == null ? null : Math.max(0, Math.min(100, Number(opts.weeklyPercent)));
    const ratioPct = opts.ratioPct === undefined ? DEFAULT_5H_TO_WEEKLY_RATIO_PCT : opts.ratioPct;

    // Effective end for nested 5h buckets inside the weekly bucket
    let effectiveEndMs = null;
    if (rwMs != null && expMs != null) effectiveEndMs = Math.min(rwMs, expMs);
    else if (rwMs != null) effectiveEndMs = rwMs;
    else if (expMs != null) effectiveEndMs = expMs;

    const nested = computeBuckets({
      now: new Date(nowMs).toISOString(),
      windowKind: '5h',
      resetAt: r5Ms != null ? new Date(r5Ms).toISOString() : null,
      validUntil: effectiveEndMs != null ? new Date(effectiveEndMs).toISOString() : null,
      remainingPercent: pct5
    });

    const untilExpiry5h = expMs != null ? computeBuckets({
      now: new Date(nowMs).toISOString(),
      windowKind: '5h',
      resetAt: r5Ms != null ? new Date(r5Ms).toISOString() : null,
      validUntil: new Date(expMs).toISOString(),
      remainingPercent: pct5
    }) : null;

    // Honest refills count strictly before weekly reset
    let refillsBeforeWeeklyReset = null;
    if (r5Ms != null && rwMs != null) {
      if (r5Ms <= nowMs) {
        refillsBeforeWeeklyReset = null;
      } else if (r5Ms >= rwMs) {
        refillsBeforeWeeklyReset = 0;
      } else {
        refillsBeforeWeeklyReset = 1 + Math.floor((rwMs - r5Ms - 1) / w5Ms);
      }
    }

    // Conversion honesty: ONLY compute session count if an evidenced ratioPct is supplied
    const conversionKnown = typeof ratioPct === 'number' && ratioPct > 0;
    const fullSessionsFromQuota = (conversionKnown && pctW != null)
      ? Math.floor(pctW / ratioPct)
      : null;
    const canEmptyIn3Sessions = (conversionKnown && pctW != null)
      ? pctW <= 3 * ratioPct
      : null;

    return {
      weeklyPercent: pctW,
      fiveHourPercent: pct5,
      weeklyResetAt: rwMs != null ? new Date(rwMs).toISOString() : null,
      fiveHourResetAt: r5Ms != null ? new Date(r5Ms).toISOString() : null,
      validUntil: expMs != null ? new Date(expMs).toISOString() : null,
      nested5hBuckets: nested.buckets,
      nestedFullCount: nested.fullCount,
      nestedPartialCount: nested.partialCount,
      nestedPartialDurationMs: nested.partialDurationMs,
      refillsBeforeWeeklyReset,
      refillsBeforeExpiry: untilExpiry5h ? untilExpiry5h.refillsBeforeExpiry : null,
      conversionKnown,
      ratioPctUsed: conversionKnown ? ratioPct : null,
      fullSessionsFromQuota,
      canEmptyIn3Sessions,
      formulaNote: conversionKnown
        ? `نسبت تبدیل تنظیم‌شده: هر پنجره کامل ۵ ساعته = ${ratioPct}٪ از سهمیه هفتگی`
        : 'نسبت تبدیل سهمیه ۵ ساعته به هفتگی از روی درصد به‌تنهایی قابل محاسبه نیست (ثابت قابل تنظیم: null).'
    };
  }

  return {
    WINDOW_MS,
    DEFAULT_5H_TO_WEEKLY_RATIO_PCT,
    formatDurationFa,
    computeBuckets,
    computeNested5hInWeekly
  };
});
