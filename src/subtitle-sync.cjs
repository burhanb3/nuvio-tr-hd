'use strict';
// Subtitle timing parser, alignment engine, and retimed UTF-8 SRT generator.
// Pure JS (QuickJS compatible, zero Node dependencies).

const ADVERT_RE = /\b(?:opensubtitles(?:\.org|\.com)?|osdb\.link|subscene|addic7ed|podnapisi|yifysubtitles|subdl|turkcealtyazi|altyazidb|divxplanet|subtitles?\s+by|synced\s+(?:and\s+)?corrected|resync(?:ed)?\s+by|translated\s+by|çeviri\s*:|senkron\s*:|hazırlayan\s*:|iyi\s+seyirler|reklamlar[ıi]\s+kald[ıi]r)/i;

const SPLIT_DISC_RE = /(?:^|[\s._\-\(\[\+])(?:cd\s*[12]|disc\s*[12]|disk\s*[12]|2\s*cd|\d{3}\s*\+\s*\d{3}\s*mb)(?:$|[\s._\-\)\]])/i;
const SPLIT_PART_RE = /(?:^|[\s._\-\(\[\+])(?:part\s*[12]|pt\.?\s*[12])(?:$|[\s._\-\)\]])/i;

function isSplitSubtitle(sub, target) {
  const fields = [sub?.releaseName, sub?.movieReleaseName, sub?.subtitleFileName, sub?.title, sub?.name, sub?.label];
  const targetTitles = [target?.originalTitle, target?.title, ...(Array.isArray(target?.searchTitles) ? target.searchTitles : [])]
    .filter(v => typeof v === 'string').join(' ');
  const targetHasPart = /\b(?:part|pt\.?)\b/i.test(targetTitles);
  for (const v of fields) {
    if (typeof v !== 'string') continue;
    if (SPLIT_DISC_RE.test(v)) return true;
    if (!targetHasPart && SPLIT_PART_RE.test(v)) return true;
  }
  return false;
}

function parseSubtitleFps(sub) {
  const milli = Number(sub?.fpsMilli);
  if (milli >= 20000 && milli <= 65000) return milli / 1000;
  const rawFps = Number(sub?.fps);
  if (rawFps >= 20 && rawFps <= 65) return rawFps;
  const text = [sub?.releaseName, sub?.movieReleaseName, sub?.subtitleFileName, sub?.title, sub?.name, sub?.label]
    .filter(v => typeof v === 'string').join(' ');
  const m = text.match(/(?:•|\||@|\b)(23\.976|23\.98|24(?:\.000)?|25(?:\.000)?|29\.97(?:0)?|30(?:\.000)?)\s*(?:fps)?(?=\s|$|[•|\)\],])/i);
  if (m) return Number(m[1]);
  return null;
}

function parseTimestamp(h, m, s, ms) {
  return Number(h || 0) * 3600 + Number(m) * 60 + Number(s) + Number(ms.padEnd(3, '0').slice(0, 3)) / 1000;
}

function formatSrtTime(seconds) {
  const clamped = Math.max(0, Math.min(359999.999, seconds));
  const totalMs = Math.round(clamped * 1000);
  const ms = totalMs % 1000;
  const totalSec = (totalMs - ms) / 1000;
  const sec = totalSec % 60;
  const totalMin = (totalSec - sec) / 60;
  const min = totalMin % 60;
  const hr = (totalMin - min) / 60;
  return String(hr).padStart(2, '0') + ':' + String(min).padStart(2, '0') + ':' +
    String(sec).padStart(2, '0') + ',' + String(ms).padStart(3, '0');
}

function parseCues(text) {
  if (typeof text !== 'string' || !text) return [];
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const blocks = clean.split(/\n{2,}/);
  const cues = [];
  const timeRe = /^\s*(?:(\d{1,2}):)?(\d{2}):(\d{2})[.,](\d{1,3})\s*-->\s*(?:(\d{1,2}):)?(\d{2}):(\d{2})[.,](\d{1,3})(?:[ \t][^\n]*)?$/;
  for (const block of blocks) {
    const lines = block.split('\n');
    let timeIdx = -1, match = null;
    for (let i = 0; i < Math.min(lines.length, 3); i++) {
      const m = lines[i].match(timeRe);
      if (m) { timeIdx = i; match = m; break; }
    }
    if (timeIdx < 0) continue;
    const start = parseTimestamp(match[1], match[2], match[3], match[4]);
    const end = parseTimestamp(match[5], match[6], match[7], match[8]);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end >= 36000) continue;
    const body = lines.slice(timeIdx + 1).join('\n').replace(/\x00/g, '').trim();
    if (!body) continue;
    cues.push({ start, end, text: body });
  }
  cues.sort((a, b) => a.start - b.start || a.end - b.end);
  return cues;
}

// Extract clean dialogue cue midpoints (sorted) for timing alignment.
// Drops obvious ad/credit lines at the edges and ultra-short/long noise.
function cueAnchors(cues) {
  const n = cues.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = cues[i];
    const dur = c.end - c.start;
    if (dur < 0.15 || dur > 25) continue;
    if ((i < 4 || i >= n - 4) && ADVERT_RE.test(c.text)) continue;
    out.push((c.start + c.end) * 0.5);
  }
  return out;
}

function nearestIndex(arr, value) {
  let lo = 0, hi = arr.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  if (lo > 0 && Math.abs(arr[lo - 1] - value) < Math.abs(arr[lo] - value)) return lo - 1;
  return lo;
}

function medianSorted(arr) {
  if (!arr.length) return 0;
  const mid = arr.length >> 1;
  return arr.length & 1 ? arr[mid] : (arr[mid - 1] + arr[mid]) * 0.5;
}

function alignTimelines(srcAnchors, refAnchors, options = {}) {
  const maxOffset = Number(options.maxOffsetSeconds) || 600;
  if (!Array.isArray(srcAnchors) || !Array.isArray(refAnchors) || srcAnchors.length < 25 || refAnchors.length < 25) {
    return null;
  }
  const srcLen = srcAnchors.length, refLen = refAnchors.length;
  // Standard film/TV frame rate ratios + trimmed (10%-90%) span ratio
  const scales = [1, 24 / 23.976, 23.976 / 24, 25 / 23.976, 23.976 / 25, 25 / 24, 24 / 25];
  const s10 = srcAnchors[Math.floor(srcLen * 0.1)], s90 = srcAnchors[Math.floor(srcLen * 0.9)];
  const r10 = refAnchors[Math.floor(refLen * 0.1)], r90 = refAnchors[Math.floor(refLen * 0.9)];
  if (s90 - s10 > 240 && r90 - r10 > 240) {
    const ratio = (r90 - r10) / (s90 - s10);
    if (ratio >= 0.93 && ratio <= 1.08 && !scales.some(s => Math.abs(s - ratio) < 0.0005)) {
      scales.push(ratio);
    }
  }

  // Uniformly sample up to 140 source anchors for fast O(S * window) voting
  const sampleCount = Math.min(140, srcLen);
  const sample = new Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    sample[i] = srcAnchors[Math.floor((i * (srcLen - 1)) / Math.max(1, sampleCount - 1))];
  }

  const evaluate = (scale, offset) => {
    const errs = [];
    let inliers = 0, tight = 0;
    const qCounts = [0, 0, 0, 0], qTotals = [0, 0, 0, 0];
    for (let i = 0; i < sampleCount; i++) {
      const q = Math.min(3, (i * 4) / sampleCount | 0);
      qTotals[q]++;
      const pred = sample[i] * scale + offset;
      const idx = nearestIndex(refAnchors, pred);
      const err = Math.abs(refAnchors[idx] - pred);
      if (err <= 1.0) {
        inliers++;
        qCounts[q]++;
        errs.push(err);
        if (err <= 0.45) tight++;
      }
    }
    errs.sort((a, b) => a - b);
    let quarters = 0;
    for (let q = 0; q < 4; q++) {
      if (qTotals[q] > 0 && qCounts[q] >= Math.max(4, qTotals[q] * 0.42)) quarters++;
    }
    const inlierRatio = inliers / sampleCount;
    const tightRatio = tight / sampleCount;
    const medianErr = errs.length ? medianSorted(errs) : 999;
    // Small tie-breaker bonus for unit scale (1.0) so we do not invent 1.00005 drift
    const unitBonus = Math.abs(scale - 1) < 0.00015 ? 0.005 : 0;
    const score = inlierRatio * 0.55 + tightRatio * 0.35 + (quarters / 4) * 0.1 + unitBonus;
    return { scale, offset, inlierRatio, tightRatio, medianErr, quarters, inliers, score };
  };

  let best = evaluate(1, 0);
  // Refine identity candidate too (small constant offsets like +0.3s)
  {
    let off = 0;
    for (let iter = 0; iter < 3; iter++) {
      const tol = iter === 0 ? 2.5 : iter === 1 ? 1.2 : 0.75;
      const diffs = [];
      for (let i = 0; i < sampleCount; i++) {
        const pred = sample[i] + off;
        const idx = nearestIndex(refAnchors, pred);
        const d = refAnchors[idx] - pred;
        if (Math.abs(d) <= tol) diffs.push(d);
      }
      if (diffs.length < 15) break;
      diffs.sort((a, b) => a - b);
      off += medianSorted(diffs);
    }
    const cand = evaluate(1, off);
    if (cand.score > best.score) best = cand;
  }

  // Two-pointer coarse voting over FULL refAnchors (zero aliasing!)
  for (const scale of scales) {
    const bins = new Map();
    let lo = 0, hi = 0;
    for (let i = 0; i < sampleCount; i++) {
      const st = sample[i] * scale;
      const minRef = st - maxOffset, maxRef = st + maxOffset;
      while (lo < refLen && refAnchors[lo] < minRef) lo++;
      if (hi < lo) hi = lo;
      while (hi < refLen && refAnchors[hi] <= maxRef) hi++;
      for (let j = lo; j < hi; j++) {
        const b = Math.round(refAnchors[j] - st); // 1.0s bin
        bins.set(b, (bins.get(b) || 0) + 1);
      }
    }
    // Aggregate 3-bin neighborhood to avoid bin-boundary splitting
    const peaks = [];
    for (const [b, count] of bins) {
      if (count < 8) continue;
      const neigh = count + (bins.get(b - 1) || 0) + (bins.get(b + 1) || 0);
      peaks.push([b, neigh]);
    }
    peaks.sort((a, b) => b[1] - a[1]);
    // Keep up to 4 well-separated peaks (>4s apart)
    const chosen = [];
    for (const [b] of peaks) {
      if (chosen.some(c => Math.abs(c - b) <= 4)) continue;
      chosen.push(b);
      if (chosen.length >= 4) break;
    }
    for (const peakBin of chosen) {
      let off = peakBin;
      for (let iter = 0; iter < 3; iter++) {
        const tol = iter === 0 ? 2.5 : iter === 1 ? 1.2 : 0.75;
        const diffs = [];
        for (let i = 0; i < sampleCount; i++) {
          const pred = sample[i] * scale + off;
          const idx = nearestIndex(refAnchors, pred);
          const d = refAnchors[idx] - pred;
          if (Math.abs(d) <= tol) diffs.push(d);
        }
        if (diffs.length < 15) break;
        diffs.sort((a, b) => a - b);
        off += medianSorted(diffs);
      }
      if (Math.abs(off) > maxOffset) continue;
      const cand = evaluate(scale, off);
      if (cand.score > best.score) best = cand;
    }
  }

  // Fine weighted least-squares affine refinement on all source anchors
  if (best.inlierRatio >= 0.45 && best.quarters >= 3) {
    let curScale = best.scale, curOff = best.offset;
    for (let pass = 0; pass < 2; pass++) {
      const tol = pass === 0 ? 1.0 : 0.75;
      let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (let i = 0; i < srcLen; i++) {
        const x = srcAnchors[i];
        const pred = x * curScale + curOff;
        const idx = nearestIndex(refAnchors, pred);
        const y = refAnchors[idx];
        if (Math.abs(y - pred) <= tol) {
          n++; sx += x; sy += y; sxx += x * x; sxy += x * y;
        }
      }
      const denom = n * sxx - sx * sx;
      if (n >= 30 && denom > 1) {
        let a = (n * sxy - sx * sy) / denom;
        let b = (sy - a * sx) / n;
        // Snap near-unit scale to exact 1.0 if total drift over span is < 0.8s
        const span = srcAnchors[srcLen - 1] - srcAnchors[0];
        if (Math.abs(a - 1) * span < 0.8) {
          a = 1;
          const diffs = [];
          for (let i = 0; i < srcLen; i++) {
            const x = srcAnchors[i];
            const idx = nearestIndex(refAnchors, x + curOff);
            const d = refAnchors[idx] - x;
            if (Math.abs(d - curOff) <= tol) diffs.push(d);
          }
          if (diffs.length >= 20) { diffs.sort((u, v) => u - v); b = medianSorted(diffs); }
        }
        if (a >= 0.93 && a <= 1.08 && Math.abs(b) <= maxOffset) {
          const refined = evaluate(a, b);
          if (refined.inlierRatio >= best.inlierRatio - 0.015 && refined.medianErr <= best.medianErr + 0.05) {
            best = refined;
            curScale = a; curOff = b;
          }
        }
      }
    }
  }

  const span = srcAnchors[srcLen - 1] - srcAnchors[0];
  const refSpan = Math.max(60, refAnchors[refLen - 1] - refAnchors[0]);
  const refDensity = refLen / refSpan;
  // Poisson background probability that a random cue lands within +/-tol of any reference cue.
  const randInlier = Math.min(0.85, 1 - Math.exp(-2 * 1.0 * refDensity));
  const randTight = Math.min(0.75, 1 - Math.exp(-2 * 0.45 * refDensity));
  const inlierLift = best.inlierRatio - randInlier;
  const tightLift = best.tightRatio - randTight;

  const driftEnd = Math.abs((best.scale - 1) * span);
  const maxShift = Math.max(Math.abs(best.offset), Math.abs((best.scale - 1) * srcAnchors[srcLen - 1] + best.offset));
  const confident = best.inlierRatio >= 0.58 && best.tightRatio >= 0.34 && inlierLift >= 0.26 && tightLift >= 0.19 &&
    best.medianErr <= 0.45 && best.quarters >= 3 && best.inliers >= 25 &&
    best.scale >= 0.94 && best.scale <= 1.07 && Math.abs(best.offset) <= maxOffset;

  // Optional piecewise local correction for mid-movie reel/commercial cuts:
  // Only activate if global fit is confident yet a multi-cue block shows a
  // consistent residual jump (> 0.9s) supported by >= 60% local inliers.
  let segments = null;
  if (confident && srcLen >= 120) {
    const winCount = Math.min(12, Math.max(4, Math.floor(srcLen / 60)));
    const knots = [];
    let anyJump = false;
    for (let w = 0; w < winCount; w++) {
      const a = Math.floor((w * srcLen) / winCount);
      const b = Math.floor(((w + 1) * srcLen) / winCount);
      const midT = srcAnchors[(a + b) >> 1];
      const baseOff = best.offset;
      // Search local residual within ±15s around global affine prediction
      const resBins = new Map();
      for (let i = a; i < b; i++) {
        const pred = srcAnchors[i] * best.scale + baseOff;
        const idx = nearestIndex(refAnchors, pred);
        const r = refAnchors[idx] - pred;
        if (Math.abs(r) <= 15) {
          const bin = Math.round(r * 2); // 0.5s
          resBins.set(bin, (resBins.get(bin) || 0) + 1);
        }
      }
      const top = [...resBins.entries()].sort((u, v) => v[1] - u[1])[0];
      let localDelta = 0, support = 0;
      if (top) {
        const center = top[0] / 2;
        const vals = [];
        for (let i = a; i < b; i++) {
          const pred = srcAnchors[i] * best.scale + baseOff + center;
          const idx = nearestIndex(refAnchors, pred);
          const e = refAnchors[idx] - pred;
          if (Math.abs(e) <= 0.8) vals.push(center + e);
        }
        support = vals.length / Math.max(1, b - a);
        if (support >= 0.60 && vals.length >= 20) {
          vals.sort((u, v) => u - v);
          localDelta = medianSorted(vals);
        }
      }
      if (Math.abs(localDelta) >= 0.9 && support >= 0.60) anyJump = true;
      knots.push({ t: midT, delta: support >= 0.60 ? localDelta : 0 });
    }
    if (anyJump) segments = knots;
  }

  // Check end-to-end quarter drift (Q0 vs Q3) even when global scale snapped to 1.0:
  // catches subtle 23.976 <-> 24.000 fps mismatches (~8s drift on a 2.5h film).
  let quarterDrift = 0;
  if (confident && srcLen >= 80) {
    const qDelta = (startIdx, endIdx) => {
      const ds = [];
      for (let i = startIdx; i < endIdx; i++) {
        const pred = srcAnchors[i] * best.scale + best.offset;
        const idx = nearestIndex(refAnchors, pred);
        const d = refAnchors[idx] - srcAnchors[i];
        if (Math.abs(d - best.offset) <= 12) ds.push(d);
      }
      if (ds.length < 15) return null;
      ds.sort((a, b) => a - b);
      return medianSorted(ds);
    };
    const q0 = qDelta(0, Math.floor(srcLen * 0.25));
    const q3 = qDelta(Math.floor(srcLen * 0.75), srcLen);
    if (q0 !== null && q3 !== null) quarterDrift = Math.abs(q3 - q0);
  }

  const alreadySynced = confident && Math.abs(best.offset) <= 0.45 && driftEnd <= 0.7 && maxShift <= 0.8 && quarterDrift <= 0.9 && !segments;

  return { ...best, driftEnd, maxShift, quarterDrift, inlierLift, tightLift, confident, alreadySynced, segments };
}

function computeNormalSpan(spans, videoFps) {
  const valid = (Array.isArray(spans) ? spans : []).filter(v => Number.isFinite(v) && v > 600).sort((a, b) => a - b);
  if (valid.length < 2) return null;
  // Cluster spans within +/-0.8% and pick the strongest cluster (preferring the
  // longer 23.976/24fps cluster over 25fps when video is ~24fps).
  const clusters = [];
  for (const s of valid) {
    const existing = clusters.find(c => Math.abs(s - c.med) / c.med <= 0.008);
    if (existing) {
      existing.vals.push(s);
      existing.med = medianSorted(existing.vals);
    } else {
      clusters.push({ vals: [s], med: s });
    }
  }
  const is24 = Number(videoFps) >= 23.5 && Number(videoFps) <= 24.5;
  clusters.sort((a, b) => {
    if (is24) {
      const aPal = clusters.some(o => o.vals.length >= 2 && a.med / o.med >= 0.945 && a.med / o.med <= 0.968);
      const bPal = clusters.some(o => o.vals.length >= 2 && b.med / o.med >= 0.945 && b.med / o.med <= 0.968);
      if (aPal !== bPal) return aPal ? 1 : -1;
    }
    return b.vals.length - a.vals.length || b.med - a.med;
  });
  return clusters[0].vals.length >= 2 ? clusters[0].med : null;
}

function sameTimingCluster(a, b) {
  if (!a || !b) return false;
  const aLast = a._lastAnchor > 0 ? a._lastAnchor : a._lastCue;
  const bLast = b._lastAnchor > 0 ? b._lastAnchor : b._lastCue;
  if (!(a._firstCue > 0 && aLast > 0 && b._firstCue > 0 && bLast > 0)) return false;
  return Math.abs(a._firstCue - b._firstCue) < 3.5 && Math.abs(aLast - bLast) < 3.5;
}

function mapTime(t, alignment) {
  let out = t * alignment.scale + alignment.offset;
  if (alignment.segments?.length) {
    const segs = alignment.segments;
    if (t <= segs[0].t) out += segs[0].delta;
    else if (t >= segs[segs.length - 1].t) out += segs[segs.length - 1].delta;
    else {
      for (let i = 0; i < segs.length - 1; i++) {
        if (t >= segs[i].t && t <= segs[i + 1].t) {
          const span = segs[i + 1].t - segs[i].t;
          const frac = span > 0 ? (t - segs[i].t) / span : 0;
          out += segs[i].delta + (segs[i + 1].delta - segs[i].delta) * frac;
          break;
        }
      }
    }
  }
  return Math.max(0, out);
}

function retimeSrt(cues, alignment, maxBytes = 180000) {
  if (!Array.isArray(cues) || !cues.length || !alignment?.confident) return null;
  const parts = [];
  let idx = 0, byteEst = 0;
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    // Strip obvious provider ads at the very start/end of the file
    if ((i < 3 || i >= cues.length - 3) && ADVERT_RE.test(c.text)) continue;
    const start = mapTime(c.start, alignment);
    const dur = Math.max(0.25, (c.end - c.start) * alignment.scale);
    const end = start + dur;
    const cleanText = c.text.replace(/\r/g, '').replace(/\x00/g, '').trim();
    if (!cleanText) continue;
    const entry = `${++idx}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${cleanText}\n\n`;
    byteEst += entry.length * 1.15;
    if (byteEst > maxBytes) break;
    parts.push(entry);
  }
  if (idx < 15) return null;
  return parts.join('');
}

function describeAlignment(alignment) {
  if (!alignment?.confident) return '';
  if (alignment.alreadySynced) return 'Senkron doğrulandı';
  const parts = [];
  if (Math.abs(alignment.offset) >= 0.5) {
    const sign = alignment.offset > 0 ? '+' : '';
    parts.push(`${sign}${alignment.offset.toFixed(1).replace('.', ',')} sn`);
  }
  if (alignment.driftEnd >= 1.5) parts.push('FPS');
  if (alignment.segments) parts.push('bölüm');
  return parts.length ? `Otomatik senkron (${parts.join(' + ')})` : 'Otomatik senkron';
}

module.exports = {
  isSplitSubtitle,
  parseSubtitleFps,
  parseCues,
  cueAnchors,
  alignTimelines,
  retimeSrt,
  describeAlignment,
  formatSrtTime,
  mapTime,
  computeNormalSpan,
  sameTimingCluster,
};
