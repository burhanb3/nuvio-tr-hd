'use strict';
const { safeUrl, mapLimit } = require('../util.cjs');
const { decodeEntities } = require('./directory.cjs');
const { sameName, syntheticFilename } = require('./page-data.cjs');
const { subtitleLanguage } = require('../subtitles.cjs');

// Public Turkish HD movie catalogue with JSON search (/ara) and VidMoly HLS embeds.
// Identity is verified twice: title + exact year on search, then exact IMDb id
// (and year when present) in the VidMoly embed <title>.
const ORIGIN = 'https://hdfilmizle.biz';

function searchRows(data, target) {
  if (!Array.isArray(data)) return [];
  const seen = new Set(), out = [];
  for (const row of data.slice(0, 20)) {
    if (!row || typeof row !== 'object') continue;
    const slug = typeof row.u === 'string' && row.u.match(/^\/film\/([a-z0-9-]{1,180})$/)?.[1];
    if (!slug || seen.has(slug) || Number(row.y) !== target.year) continue;
    const matched = (typeof row.o === 'string' && row.o.trim() && sameName(row.o, target)) ||
      (typeof row.t === 'string' && row.t.trim() && sameName(row.t, target));
    if (!matched) continue;
    seen.add(slug);
    out.push({ slug, title: row.t || row.o || '', original: row.o || '' });
    if (out.length === 2) break;
  }
  return out;
}

function watchSources(html) {
  for (const m of String(html || '').matchAll(/window\.__[a-z0-9_]+\s*=\s*(\{[\s\S]{2,4000}?\})(?=;|<\/script>)/gi)) {
    let data;
    try { data = JSON.parse(m[1]); } catch { continue; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
    if (!Array.isArray(data.dublaj) && !Array.isArray(data.altyazi)) continue;
    return {
      dublaj: Array.isArray(data.dublaj) ? Math.min(data.dublaj.length, 2) : 0,
      altyazi: Array.isArray(data.altyazi) ? Math.min(data.altyazi.length, 2) : 0
    };
  }
  return { dublaj: 0, altyazi: 0 };
}

function vidmolyCandidate(html, finalUrl, mode, target) {
  const embedUrl = safeUrl(finalUrl);
  if (!embedUrl || !/^vidmoly\.[a-z]{2,10}$/i.test(new URL(embedUrl).hostname)) return null;
  const title = decodeEntities(String(html || '').match(/<title\b[^>]*>([\s\S]{1,400}?)<\/title>/i)?.[1] || '').trim();
  const ids = title.match(/tt\d{5,10}/g) || [];
  const years = title.replace(/tt\d{5,10}/g, '').match(/(?:19|20)\d{2}/g) || [];
  if (!target.imdbId || !ids.length || ids.some(id => id !== target.imdbId)) return null;
  if (years.length && years.some(y => Number(y) !== target.year)) return null;
  if (mode === 'dublaj' && /\bTRSub/i.test(title)) return null;
  const m3u8Raw = String(html || '').match(/(?:file\s*:\s*["'])(https?:\/\/[^"'\s<>\\]+\.m3u8[^"'\s<>\\]*)/i)?.[1] ||
    String(html || '').match(/https?:\/\/[^"'\s<>\\]+\.m3u8[^"'\s<>\\]*/i)?.[0];
  const url = safeUrl(m3u8Raw);
  if (!url) return null;
  const headers = { Referer: new URL(embedUrl).origin + '/' };
  const subtitles = [];
  const tracksBlock = String(html || '').match(/tracks\s*:\s*\[([\s\S]{0,4000}?)\]/i)?.[1];
  if (tracksBlock) {
    for (const tm of tracksBlock.matchAll(/\{([^{}]{1,400})\}/g)) {
      const file = tm[1].match(/file\s*:\s*["']([^"']+\.(?:vtt|srt)[^"']*)["']/i)?.[1];
      const label = tm[1].match(/label\s*:\s*["']([^"']+)["']/i)?.[1] || '';
      const kind = tm[1].match(/kind\s*:\s*["']([^"']+)["']/i)?.[1] || '';
      if (/thumbnail/i.test(kind) || /thumb|sprite/i.test(file || '')) continue;
      const address = safeUrl(file, embedUrl);
      const language = subtitleLanguage(label);
      if (address && language) {
        subtitles.push({ url: address, language, title: label, _scope: 'paired', identity: target, headers, _subtitleProvider: 'HDFilmIzle' });
      }
    }
  }
  const extra = mode === 'dublaj'
    ? { claimedAudioLanguages: ['tr'] }
    : {
        claimedAudioLanguages: [target.originalLanguage].filter(Boolean),
        ...(subtitles.some(s => s.language === 'tr') ? {} : { burnedSubtitleLanguage: 'tr', burnedSubtitleBasis: 'site-label' })
      };
  return {
    url,
    headers,
    subtitles,
    source: 'HDFilmIzle',
    identity: target,
    identityConfidence: 100,
    filename: syntheticFilename(target) + '.m3u8',
    filenameSynthetic: true,
    verifyFirstVariant: true,
    ...extra
  };
}

async function scanHdFilmIzle(http, target, { loadTitles } = {}) {
  if (target.type !== 'movie' || !/^tt\d+$/.test(target.imdbId || '')) return [];
  const seenQueries = new Set();
  const trySearch = async query => {
    const clean = typeof query === 'string' ? query.trim() : '';
    if (!clean || seenQueries.has(clean.toLowerCase()) || http.expired()) return { rows: [], failed: false };
    seenQueries.add(clean.toLowerCase());
    const url = ORIGIN + '/ara?q=' + encodeURIComponent(clean);
    const data = await http.json(url, { headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' }, timeoutMs: 3500 });
    const failed = !data && (http.failureFor?.(url)?.reason === 'timeout_or_network' || http.unavailable?.(url) === true);
    return { rows: searchRows(data, target), failed };
  };
  let rows = [];
  for (const query of [target.originalTitle, ...(target.searchTitles || [])].slice(0, 2)) {
    const res = await trySearch(query);
    if (res.rows.length) { rows = res.rows; break; }
    if (res.failed) return [];
  }
  if (!rows.length && loadTitles && !http.expired()) {
    const extra = await loadTitles().catch(() => []);
    for (const title of Array.isArray(extra) ? extra.slice(0, 2) : []) {
      const res = await trySearch(title);
      if (res.rows.length) { rows = res.rows; break; }
      if (res.failed) return [];
    }
  }
  for (const row of rows) {
    if (http.expired()) break;
    const watchUrl = ORIGIN + '/izle/' + row.slug;
    const page = await http.text(watchUrl, { maxChars: 120000, timeoutMs: 3500 });
    if (!page || new URL(page.url).origin !== ORIGIN) continue;
    const counts = watchSources(page.text);
    const modes = ['dublaj', 'altyazi'].filter(m => counts[m] > 0);
    if (!modes.length) continue;
    const found = (await mapLimit(modes, 2, async mode => {
      for (let i = 0; i < counts[mode]; i++) {
        if (http.expired()) return null;
        const goUrl = `${ORIGIN}/go?m=${encodeURIComponent(row.slug)}&s=${mode}&i=${i}`;
        const res = await http.text(goUrl, { headers: { Referer: watchUrl }, maxChars: 160000, timeoutMs: 4000 });
        if (!res) continue;
        const candidate = vidmolyCandidate(res.text, res.url, mode, target);
        if (candidate) return candidate;
      }
      return null;
    })).filter(Boolean);
    if (found.length) return found;
  }
  return [];
}

module.exports = { scanHdFilmIzle, searchRows, watchSources, vidmolyCandidate };
