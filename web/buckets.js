(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QuotaBuckets = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const MIN = 60 * 1000;
  const HOUR = 3600 * 1000;
  const DAY = 24 * HOUR;
  const WINDOW_MS = {
    minute: MIN,
    '5h': 5 * HOUR,
    daily: DAY,
    weekly: 7 * DAY,
    monthly: 30 * DAY
  };

  /**
   * Nesting hierarchy (inner -> outer). Only used when a service actually provides both windows.
   */
  const NEST_PAIRS = [
    ['minute', 'daily'],
    ['5h', 'weekly'],
    ['daily', 'monthly'],
    ['weekly', 'monthly']
  ];

  /**
   * Configurable conversion ratio: how many percentage points of the outer quota
   * correspond to 1 full inner quota bucket.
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
    if (windowKind === 'one-time' || windowKind === 'unknown') {
      const pct = opts.remainingPercent == null ? null : Math.max(0, Math.min(100, Number(opts.remainingPercent)));
      return {
        windowKind,
        windowMs: null,
        now: new Date(nowMs).toISOString(),
        resetAt: toMs(opts.resetAt) != null ? new Date(toMs(opts.resetAt)).toISOString() : null,
        validUntil: toMs(opts.validUntil) != null ? new Date(toMs(opts.validUntil)).toISOString() : null,
        remainingPercent: pct,
        exhausted: pct === 0,
        full: pct === 100,
        resetUnknown: true,
        expiryUnknown: toMs(opts.validUntil) == null,
        expired: false,
        resetPassed: false,
        expiryBeforeReset: false,
        noRenew: windowKind === 'one-time',
        currentBucket: {
          index: 0,
          kind: windowKind,
          isPartial: null,
          start: new Date(nowMs).toISOString(),
          end: toMs(opts.validUntil) != null ? new Date(toMs(opts.validUntil)).toISOString() : null,
          durationMs: null,
          remainingPercent: pct
        },
        buckets: [],
        fullCount: windowKind === 'one-time' ? (pct > 0 ? 1 : 0) : null,
        partialCount: null,
        partialDurationMs: 0,
        refillsBeforeExpiry: windowKind === 'one-time' ? 0 : null
      };
    }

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
      noRenew: false,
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

    if (resetMs <= nowMs) {
      return computeBuckets({
        now: result.now,
        windowKind,
        resetAt: null,
        validUntil: result.validUntil,
        remainingPercent: pct
      });
    }

    if (expiryMs < resetMs) {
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

  function computeNested(opts) {
    const nowMs = toMs(opts.now) ?? Date.now();
    const innerKind = opts.innerKind || '5h';
    const outerKind = opts.outerKind || 'weekly';
    const innerMs = WINDOW_MS[innerKind];
    const rInMs = toMs(opts.resetInnerAt);
    const rOutMs = toMs(opts.resetOuterAt);
    const expMs = toMs(opts.validUntil);
    const pctIn = opts.innerPercent == null ? null : Math.max(0, Math.min(100, Number(opts.innerPercent)));
    const pctOut = opts.outerPercent == null ? null : Math.max(0, Math.min(100, Number(opts.outerPercent)));
    const ratioPct = opts.ratioPct === undefined ? DEFAULT_5H_TO_WEEKLY_RATIO_PCT : opts.ratioPct;

    let effectiveEndMs = null;
    if (rOutMs != null && expMs != null) effectiveEndMs = Math.min(rOutMs, expMs);
    else if (rOutMs != null) effectiveEndMs = rOutMs;
    else if (expMs != null) effectiveEndMs = expMs;

    const nested = computeBuckets({
      now: new Date(nowMs).toISOString(),
      windowKind: innerKind,
      resetAt: rInMs != null ? new Date(rInMs).toISOString() : null,
      validUntil: effectiveEndMs != null ? new Date(effectiveEndMs).toISOString() : null,
      remainingPercent: pctIn
    });

    const untilExpiryInner = expMs != null ? computeBuckets({
      now: new Date(nowMs).toISOString(),
      windowKind: innerKind,
      resetAt: rInMs != null ? new Date(rInMs).toISOString() : null,
      validUntil: new Date(expMs).toISOString(),
      remainingPercent: pctIn
    }) : null;

    let refillsBeforeOuterReset = null;
    if (rInMs != null && rOutMs != null && innerMs) {
      if (rInMs <= nowMs) {
        refillsBeforeOuterReset = null;
      } else if (rInMs >= rOutMs) {
        refillsBeforeOuterReset = 0;
      } else {
        refillsBeforeOuterReset = 1 + Math.floor((rOutMs - rInMs - 1) / innerMs);
      }
    }

    const conversionKnown = typeof ratioPct === 'number' && ratioPct > 0;
    const fullSessionsFromQuota = (conversionKnown && pctOut != null)
      ? Math.floor(pctOut / ratioPct)
      : null;
    const canEmptyIn3Sessions = (conversionKnown && pctOut != null)
      ? pctOut <= 3 * ratioPct
      : null;

    return {
      innerKind,
      outerKind,
      outerPercent: pctOut,
      innerPercent: pctIn,
      outerResetAt: rOutMs != null ? new Date(rOutMs).toISOString() : null,
      innerResetAt: rInMs != null ? new Date(rInMs).toISOString() : null,
      validUntil: expMs != null ? new Date(expMs).toISOString() : null,
      nestedInnerBuckets: nested.buckets,
      nestedFullCount: nested.fullCount,
      nestedPartialCount: nested.partialCount,
      nestedPartialDurationMs: nested.partialDurationMs,
      refillsBeforeOuterReset,
      refillsBeforeExpiry: untilExpiryInner ? untilExpiryInner.refillsBeforeExpiry : null,
      conversionKnown,
      ratioPctUsed: conversionKnown ? ratioPct : null,
      fullSessionsFromQuota,
      canEmptyIn3Sessions,
      formulaNote: conversionKnown
        ? `نسبت تبدیل تنظیم‌شده: هر پنجره کامل ${innerKind} = ${ratioPct}٪ از سهمیه ${outerKind}`
        : `نسبت تبدیل ${innerKind} به ${outerKind} از روی درصد به‌تنهایی قابل محاسبه نیست (ثابت: null).`
    };
  }

  /**
   * Backwards-compatible helper for 5h nested inside weekly (v1.1.0 tests).
   */
  function computeNested5hInWeekly(opts) {
    const r = computeNested({
      now: opts.now,
      innerKind: '5h',
      outerKind: 'weekly',
      resetInnerAt: opts.reset5hAt,
      resetOuterAt: opts.resetWeeklyAt,
      validUntil: opts.validUntil,
      innerPercent: opts.fiveHourPercent,
      outerPercent: opts.weeklyPercent,
      ratioPct: opts.ratioPct
    });
    return {
      weeklyPercent: r.outerPercent,
      fiveHourPercent: r.innerPercent,
      weeklyResetAt: r.outerResetAt,
      fiveHourResetAt: r.innerResetAt,
      validUntil: r.validUntil,
      nested5hBuckets: r.nestedInnerBuckets,
      nestedFullCount: r.nestedFullCount,
      nestedPartialCount: r.nestedPartialCount,
      nestedPartialDurationMs: r.nestedPartialDurationMs,
      refillsBeforeWeeklyReset: r.refillsBeforeOuterReset,
      refillsBeforeExpiry: r.refillsBeforeExpiry,
      conversionKnown: r.conversionKnown,
      ratioPctUsed: r.ratioPctUsed,
      fullSessionsFromQuota: r.fullSessionsFromQuota,
      canEmptyIn3Sessions: r.canEmptyIn3Sessions,
      formulaNote: r.formulaNote
    };
  }

  /**
   * Build a universal bucket model for EVERY window in a service.
   * Zero omissions guaranteed: every window gets a bucketType in {nested, single, one-time, unknown}.
   */
  function buildServiceBucketModels(service, nowIso) {
    const now = nowIso || new Date().toISOString();
    const windows = service.windows || [];
    const byKind = new Map();
    windows.forEach(w => {
      if (!byKind.has(w.kind)) byKind.set(w.kind, w);
    });

    // Identify nesting pairs present on this service
    const nestedOuterKinds = new Set();
    const nestedInnerKinds = new Set();
    const pairForKind = new Map();
    for (const [innerK, outerK] of NEST_PAIRS) {
      if (byKind.has(innerK) && byKind.has(outerK)) {
        nestedInnerKinds.add(innerK);
        nestedOuterKinds.add(outerK);
        pairForKind.set(outerK, [byKind.get(innerK), byKind.get(outerK)]);
        pairForKind.set(innerK, [byKind.get(innerK), byKind.get(outerK)]);
      }
    }

    return windows.map((w, idx) => {
      const kind = w.kind || 'unknown';
      const hasReset = !!w.reset_at;
      const hasExpiry = !!service.valid_until;
      let bucketType = 'single';
      let nestedInfo = null;

      if (kind === 'one-time') {
        bucketType = 'one-time';
      } else if (kind === 'unknown' || (w.percent == null && !hasReset && !pairForKind.has(kind))) {
        bucketType = 'unknown';
      } else if (pairForKind.has(kind)) {
        bucketType = 'nested';
        const [inW, outW] = pairForKind.get(kind);
        nestedInfo = computeNested({
          now,
          innerKind: inW.kind,
          outerKind: outW.kind,
          resetInnerAt: inW.reset_at || null,
          resetOuterAt: outW.reset_at || null,
          validUntil: service.valid_until || null,
          innerPercent: inW.percent,
          outerPercent: outW.percent
        });
      }

      const single = computeBuckets({
        now,
        windowKind: (WINDOW_MS[kind] || kind === 'one-time' || kind === 'unknown') ? kind : 'unknown',
        resetAt: w.reset_at || null,
        validUntil: service.valid_until || null,
        remainingPercent: w.percent
      });

      return {
        serviceId: service.id,
        serviceName: service.name,
        windowIndex: idx,
        windowKind: kind,
        windowLabel: w.label || kind,
        bucketType,
        percent: w.percent == null ? null : w.percent,
        remainingText: w.remaining || (w.percent == null ? 'نامشخص' : `${w.percent}%`),
        resetAt: w.reset_at || null,
        resetText: w.reset_text || null,
        validUntil: service.valid_until || null,
        refillKnown: hasReset,
        expiryKnown: hasExpiry,
        isOuter: nestedOuterKinds.has(kind),
        isInner: nestedInnerKinds.has(kind),
        single,
        nestedInfo
      };
    });
  }

  /**
   * Build a universal bucket model for each of the 35 Google detail items.
   */
  function buildGoogleItemBucketModel(item, groupTitle, nowIso) {
    const now = nowIso || new Date().toISOString();
    const fill = item.fillClass || 'unknown';
    const isExpanded = fill === 'expanded';
    const isLive = !isExpanded && fill !== 'unknown';
    const labelStr = (item.label || '').trim();
    let kind = 'unknown';
    if (labelStr.includes('۵') || labelStr.includes('5')) kind = '5h';
    else if (labelStr.includes('روزانه')) kind = 'daily';
    else if (labelStr.includes('هفتگی')) kind = 'weekly';
    else if (labelStr.includes('ماهانه')) kind = 'monthly';
    else if (labelStr.includes('فضا')) kind = 'one-time';

    let pct = null;
    if (item.style && /width:([0-9.]+)%/.test(item.style) && isLive) {
      pct = parseFloat(RegExp.$1);
    }

    const bucketType = isLive
      ? (kind === 'one-time' ? 'one-time' : 'single')
      : 'unknown';

    const hasReset = !!item.resetAt;
    const single = computeBuckets({
      now,
      windowKind: (WINDOW_MS[kind] || kind === 'one-time') ? kind : 'unknown',
      resetAt: item.resetAt || null,
      validUntil: null,
      remainingPercent: pct
    });

    return {
      groupTitle: groupTitle || '',
      serviceId: 'google-detail',
      serviceName: item.name,
      windowKind: kind,
      windowLabel: item.label || kind,
      bucketType,
      fillClass: fill,
      percent: pct,
      pctText: item.pctText || '؟',
      valueText: item.value || '',
      resetAt: item.resetAt || null,
      resetText: item.endText || 'نامشخص',
      refillKnown: hasReset,
      expiryKnown: false,
      single,
      isExpanded
    };
  }

  return {
    WINDOW_MS,
    NEST_PAIRS,
    DEFAULT_5H_TO_WEEKLY_RATIO_PCT,
    formatDurationFa,
    computeBuckets,
    computeNested,
    computeNested5hInWeekly,
    buildServiceBucketModels,
    buildGoogleItemBucketModel
  };
});
