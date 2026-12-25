'use strict';
const { safeUrl, normalizeTitle, mapLimit } = require('./util.cjs');
const { subtitleLanguage } = require('./subtitles.cjs');
const { matchesEpisode } = require('./matching.cjs');
const { isSplitSubtitle, parseSubtitleFps } = require('./subtitle-sync.cjs');

const SUBTITLE_SERVICES = [
  'https://opensubtitles.stremio.homes/tr/ai-translated=false%7Cfrom=all%7Cauto-adjustment=false',
  'https://opensubtitles-v3.strem.io'
];
const SUBSENSE_TR_SERVICE = 'https://subsense.nepiraw.com/eyJsYW5ndWFnZXMiOlsidHIiXX0';
const GESTDOWN_API = 'https://api.gestdown.info';
const TURKISH_SUBTITLE_SERVICES = ['https://altyazidb.online', SUBSENSE_TR_SERVICE];
const ENGLISH_SUBTITLE_SERVICES = ['https://opensubtitles.stremio.homes/en/ai-translated=false%7Cfrom=all%7Cauto-adjustment=false'];
// A normalized name that starts with a release tag makes no title claim.
const RELEASE_TAG = /^(?:(?:2160|1080|720|576|480)p|4k|uhd|blu ?ray|bd ?(?:rip|remux)|br ?rip|remux|web ?(?:dl|rip)|hdtv|hdrip|dvd ?rip|x26[45]|h 26[45]|hevc|amzn|nf|dsnp|hmax|atvp)\b/;
const DETAIL_TOKEN = /\b(?:bluray|brrip|bdrip|bdremux|remux|webdl|webrip|web|hdtv|hdrip|dvdrip|hddvd|x26[45]|h26[45]|hevc|av1|xvid|aac|dts|ac3|ddp|atmos|yify|yts|rarbg|tigole|chd|ctrlhd|anoxmous|ntb|flux|tepes|successfulcrab|framestor|epsilon|don|hangover|pmp|r00t)\b/i;

// Forced/foreign-parts tracks translate only a few lines; never offer them as
// the Turkish subtitle of a full film.
function forcedSubtitle(sub, target) {
  if (sub.foreign_parts_only === true || sub.forced === true || sub.forced === 'true') return true;
  const names = [sub.releaseName, sub.movieReleaseName, sub.title, sub.subtitleFileName, sub.name, sub.label].map(v => normalizeTitle(String(v || ''))).join(' ');
  return /\b(?:forced|foreign parts?(?: only)?)\b/.test(names) && !/\bforced\b/.test(normalizeTitle(target.originalTitle || ''));
}
function releaseKey(value) {
  return normalizeTitle(String(value || '').split('/').pop().replace(/\.(mkv|mp4|srt|vtt)$/i, '')
    .replace(/[._ -](tr|tur|turkish|en|eng|english|sdh|forced|cc)$/i, ''));
}
function sourceFamily(value) {
  const text = String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (/bluray|brrip|bdrip/.test(text)) return 'bluray';
  if (/webdl|webrip/.test(text)) return 'web';
  if (/hdtv/.test(text)) return 'hdtv';
  if (/hddvd/.test(text)) return 'hddvd';
  if (/dvdrip|dvd/.test(text)) return 'dvd';
  return null;
}
function cutSignature(value) {
  const text = normalizeTitle(value).replace(/ /g, '');
  return ['extended', 'directorscut', 'unrated', 'theatrical', 'uncut'].filter(t => text.includes(t)).join('|');
}
function canonicalRelease(value, target, allowAliases) {
  const key = releaseKey(value), title = normalizeTitle(target.originalTitle);
  if (!allowAliases) return key;
  const aliases = [...new Set((target.searchTitles || []).map(normalizeTitle))].filter(Boolean).sort((a, b) => b.length - a.length);
  const alias = aliases.find(a => key === a || key.startsWith(a + ' '));
  return alias ? title + key.slice(alias.length) : key;
}
function fpsAdjustment(sub, video) {
  const vFps = Number(video?.fps);
  const sFps = parseSubtitleFps(sub);
  if (!(vFps >= 15 && vFps <= 65) || !(sFps >= 15 && sFps <= 65)) return 0;
  const diff = Math.abs(vFps - sFps);
  if (diff <= 0.02) return 4;
  if (diff <= 0.1) return 1;
  if (diff >= 0.8) return -22;
  return -6;
}
function scoreSubtitle(sub, candidate, video, target, allowLoose = false) {
  if (!subtitleLanguage(sub.language || sub.lang || sub.lang_code) || sub.ai_translated === true || sub.ai_translated === 'true' || forcedSubtitle(sub, target)) return null;
  if (sub._scope !== 'paired' && isSplitSubtitle(sub, target)) return null;
  if ((sub.imdbId || sub.imdb_id) && (sub.imdbId || sub.imdb_id) !== target.imdbId) return null;
  if (sub.tmdbId != null && Number(sub.tmdbId) !== target.tmdbId) return null;
  if (target.type === 'tv' && ((Number(sub.season) > 0 && Number(sub.season) !== target.season) ||
    (Number(sub.episode) > 0 && Number(sub.episode) !== target.episode))) return null;
  const name = String(sub.releaseName || sub.movieReleaseName || sub.title || sub.subtitleFileName || '');
  const file = candidate.filename || decodeFilename(candidate.url);
  const a = canonicalRelease(file, target, true), b = canonicalRelease(name, target, sub._identityBound === true);
  if (target.type === 'tv' && /\bs\d+[ ._-]*e\d+\b|\b\d+x\d+\b/i.test(name) && !matchesEpisode(name, target)) return null;
  const years = b.match(/\b(?:19|20)\d{2}\b/g);
  const releaseYears = target.type === 'movie' && (sub._identityBound === true || (sub._scope === 'paired' && candidate.identityImdbBound === true)) ?
    [target.year, ...(target.releaseYears || [])] : [target.year];
  if (years?.some(y => !releaseYears.includes(Number(y))) && !(target.type === 'tv' && sub._identityBound === true &&
    years.every(y => Number(y) >= target.year && Number(y) <= new Date().getFullYear() + 1))) return null;
  const hash = String(sub.moviehash || sub.videoHash || '').toLowerCase();
  if ((video.videoHash && hash === video.videoHash.toLowerCase()) || (sub._hashMatched === true && video.videoHash)) {
    return { score: 100, label: 'Dosya hash eşleşmesi' };
  }
  if (cutSignature(file) !== cutSignature(name) && sub._scope !== 'paired') return null;
  const fpsAdj = fpsAdjustment(sub, video);
  const nameYear = Number(years?.[0]);
  const titleYear = `${normalizeTitle(target.originalTitle)} ${releaseYears.includes(nameYear) ? nameYear : target.year}`;
  const detailSuffix = a.startsWith(titleYear + ' ') ? a.slice(titleYear.length + 1).trim() : '';
  const detailWords = detailSuffix.split(' ').filter(Boolean);
  // A bare resolution tag like "Title 1984 1080p" (truncated Archive filename)
  // is not a specific release; require at least two tokens or a release/source tag.
  const hasReleaseDetail = detailSuffix.length > 4 && (detailWords.length >= 2 || DETAIL_TOKEN.test(detailSuffix));
  const exactEpisodeRelease = target.type === 'tv' && sub._identityBound === true && matchesEpisode(file, target) && matchesEpisode(name, target) &&
    a.startsWith(normalizeTitle(target.originalTitle) + ' ') && a === b;
  if (!candidate.filenameSynthetic && !sub._releaseNotesOnly && b && ((hasReleaseDetail && (a === b || (' ' + b + ' ').includes(' ' + a + ' '))) || exactEpisodeRelease)) {
    return { score: 95 + (fpsAdj < -10 ? -15 : 0), label: 'Tam sürüm eşleşmesi' };
  }
  if (!sub._scope || sub._scope === 'paired') return { score: 90, label: 'Kaynakla eşlenmiş' };
  const title = normalizeTitle(target.originalTitle);
  // A looser release match must still be this film. The title-scoped IMDb
  // request is not permission to merge an explicitly different title/year.
  if (b !== title && b !== titleYear && !b.startsWith(titleYear + ' ') &&
      !(target.type === 'tv' && sub._identityBound === true && b.startsWith(title + ' ') && matchesEpisode(name, target))) return null;
  const family = sourceFamily(file);
  if (family && family === sourceFamily(name)) {
    const ignore = new Set((title + ' ' + releaseYears.join(' ')).split(' '));
    const words = value => new Set(value.split(' ').filter(w => w.length >= 3 && !ignore.has(w)));
    const x = words(a), y = words(b);
    const common = [...x].filter(w => y.has(w)).length;
    if (common >= 2) return { score: Math.max(40, Math.min(88, 70 + common * 2 + fpsAdj)), label: 'Sürüm benzerliği; senkron kontrolü önerilir' };
  }
  if (video.duration > 60 && video.durationSource !== 'tmdb') return { score: Math.max(20, 50 + fpsAdj), fpsAdjust: fpsAdj, label: 'Film eşleşmesi; süre kontrolü bekleniyor', requireDuration: true, ...(allowLoose ? { allowFilmFallback: true } : {}) };
  return allowLoose ? { score: Math.max(10, 35 + fpsAdj), label: 'Film eşleşmesi; senkron belirsiz' } : null;
}
function decodeFilename(url) {
  try { return decodeURIComponent(String(url).split(/[?#]/)[0].split('/').pop()); } catch { return ''; }
}

function createSubtitleDiscovery(http, target, settings) {
  const cache = new Map();
  const hashRequests = { tr: 0, en: 0, v3: 0 };
  const customBases = !!settings.subtitleUrls;
  const bases = customBases ? String(settings.subtitleUrls).split(/\s+/)
    .map(url => safeUrl(url, undefined, settings.allowHttp === true)?.replace(/\/manifest\.json(?:\?.*)?$/, '').replace(/\/$/, '')).filter(Boolean).slice(0, 3) :
    [...TURKISH_SUBTITLE_SERVICES, SUBTITLE_SERVICES[1], SUBTITLE_SERVICES[0], ...ENGLISH_SUBTITLE_SERVICES];
  const type = target.type === 'tv' ? 'series' : 'movie';
  const id = target.imdbId + (target.type === 'tv' ? `:${target.season}:${target.episode}` : '');
  function lookup(url, timeoutMs = 4500) {
    if (!cache.has(url)) cache.set(url, http.json(url, { timeoutMs }));
    return cache.get(url);
  }
  function normalize(data, base, isHashQuery = false) {
    const counts = { tr: 0, en: 0 };
    const isSubSense = base === SUBSENSE_TR_SERVICE;
    return Array.isArray(data?.subtitles) ? data.subtitles.filter(s => {
      if (!s) return false;
      const language = subtitleLanguage(s.lang || s.language || s.lang_code);
      if (!language) return false;
      if (isSubSense) {
        // Never accept machine translations (SubtitleCat) or X-Ray metadata cards.
        const rawLabel = String(s.label || s.id || '');
        if (/subtitlecat|xray|x-ray/i.test(rawLabel)) return false;
        // Prefer YTS-Subs UTF-8 proxy and clean SRT links; skip raw .sub (MicroDVD)
        if (/\[SUB\]/i.test(rawLabel) || /\.sub(?:$|\?)/i.test(String(s.url || ''))) return false;
      }
      return counts[language]++ < 100;
    })
      .map(s => {
        let release = String(s.releaseName || s.title || s.name || s.label || '');
        let provider = base === 'https://altyazidb.online' ? 'AltyazıDB' : 'OpenSubtitles';
        if (isSubSense) {
          const parts = release.split(/\s*·\s*/);
          const subSrc = String(s.source || parts[0] || s.label || '');
          provider = /yts-subs/i.test(subSrc) ? 'YTS-Subs' : /subdl/i.test(subSrc) ? 'SubDL' : /subsource/i.test(subSrc) ? 'SubSource' : 'SubSense';
          if (parts.length >= 3) release = parts.slice(2).join(' · ');
        }
        const title = normalizeTitle(target.originalTitle), key = normalizeTitle(release);
        // AltyaziDB returns release notes without a movie title; OpenSubtitles
        // (stremio.homes) and SubSense sometimes list only a release tag such as
        // "Blu-ray.Remux.1080p...". The exact IMDb(+episode) route supplies
        // identity, never a full release/hash match. A note naming any year
        // may name another film, so it is not given this title.
        const notesOnly = !key.startsWith(title + ' ') && !/\b(?:19|20)\d{2}\b/.test(key) &&
          (base === 'https://altyazidb.online' || isSubSense || (/^https:\/\/opensubtitles\.stremio\.homes\//.test(base) && RELEASE_TAG.test(key)));
        const named = notesOnly ? `${target.originalTitle}.${target.year}.${release}` : release;
        const hashMatched = isHashQuery && s.m === 'h';
        return { ...s, language: subtitleLanguage(s.lang || s.language || s.lang_code), releaseName: named, _scope: 'title',
          _identityBound: true, _releaseNotesOnly: named !== release, ...(hashMatched ? { _hashMatched: true } : {}),
          _subtitleProvider: provider, identity: target };
      }) : [];
  }
  // Gestdown (Addic7ed index): keyless JSON with exact TMDB show ID binding
  // and plain SRT downloads. Adds TV Turkish subtitles + release-tagged English
  // references for episode sync.
  let gestdownJob = null;
  function lookupGestdown(languages) {
    if (customBases || target.type !== 'tv' || !target.tmdbId || !(target.season > 0 && target.episode > 0) || http.expired()) {
      return Promise.resolve([]);
    }
    if (!gestdownJob) {
      gestdownJob = (async () => {
        const search = await lookup(`${GESTDOWN_API}/shows/search/${encodeURIComponent(target.originalTitle)}`, 3500);
        const show = Array.isArray(search?.shows) ? search.shows.find(s => Number(s?.tmdbId) === target.tmdbId && typeof s.id === 'string') : null;
        if (!show || http.expired()) return [];
        const langs = ['tur', 'eng'];
        const lists = await Promise.all(langs.map(async code => {
          const data = await lookup(`${GESTDOWN_API}/subtitles/get/${encodeURIComponent(show.id)}/${target.season}/${target.episode}/${code}`, 3500);
          const rows = Array.isArray(data?.matchingSubtitles) ? data.matchingSubtitles : [];
          const lang = code === 'tur' ? 'tr' : 'en';
          const epTag = `S${String(target.season).padStart(2, '0')}E${String(target.episode).padStart(2, '0')}`;
          return rows.slice(0, 12).map(r => {
            const dl = typeof r?.downloadUri === 'string' && r.downloadUri.startsWith('/subtitles/download/') ? GESTDOWN_API + r.downloadUri : null;
            if (!dl) return null;
            const ver = String(r.version || '').trim();
            return {
              url: dl, language: lang,
              releaseName: `${target.originalTitle}.${epTag}${ver ? '.' + ver : ''}`,
              _scope: 'title', _identityBound: true, _releaseNotesOnly: !ver,
              _subtitleProvider: 'Addic7ed', identity: target
            };
          }).filter(Boolean);
        }));
        return lists.flat();
      })().catch(() => []);
    }
    return gestdownJob.then(rows => rows.filter(r => languages.includes(r.language)));
  }
  let prefetched = null;
  function prefetch() {
    if (settings.autoSubtitles === false || !target.imdbId || http.expired()) return Promise.resolve([]);
    if (!prefetched) {
      const jobs = [
        mapLimit(bases, 4, async base => normalize(await lookup(`${base}/subtitles/${type}/${encodeURIComponent(id)}.json`, 4500), base)),
        ...(target.type === 'tv' && !customBases ? [lookupGestdown(['tr', 'en'])] : [])
      ];
      prefetched = Promise.all(jobs).catch(() => []);
    }
    return prefetched;
  }
  const discover = async (candidate, video, options = {}) => {
    if (settings.autoSubtitles === false || !target.imdbId || http.expired()) return [];
    const filename = candidate.filename || decodeFilename(video.url);
    const extras = [`filename=${encodeURIComponent(filename)}`, `videoSize=${video.size || 0}`];
    if (video.videoHash) extras.push(`videoHash=${video.videoHash}`);
    // Share title requests first. Do not fan out hash queries to a service
    // whose catalogue request already failed; native iOS jobs cannot reliably
    // be cancelled after the logical deadline.
    const languages = options.languages || ['tr', 'en'];
    const relevant = base => !(/stremio\.homes\/tr\//.test(base) && !languages.includes('tr')) && !(/stremio\.homes\/en\//.test(base) && !languages.includes('en')) &&
      !(TURKISH_SUBTITLE_SERVICES.includes(base) && !languages.includes('tr'));
    const titleResults = bases.filter(relevant).map(base => lookup(`${base}/subtitles/${type}/${encodeURIComponent(id)}.json`, 4500).then(data => normalize(data, base)));
    if (target.type === 'tv' && !customBases) titleResults.push(lookupGestdown(languages));
    const hashResults = [];
    // A title lookup is shared across alternatives. Request hash-aware results
    // only where a real hash exists, without losing the fast title response.
    for (const language of languages) {
      const hashBase = bases.find(base => base.includes(`opensubtitles.stremio.homes/${language}/`));
      if (settings.hashLookups !== false && video.videoHash && hashBase && !http.expired()) {
        const hashUrl = `${hashBase}/subtitles/${type}/${encodeURIComponent(id)}/${extras.join('&')}.json`;
        // Avoid a burst of one hash query per mirror/quality. The shared title
        // lookup still covers every file; cached hash results remain reusable.
        hashResults.push(lookup(`${hashBase}/subtitles/${type}/${encodeURIComponent(id)}.json`).then(async titleData => {
          if (!Array.isArray(titleData?.subtitles) || http.expired() || http.isRateLimited?.(hashBase)) return [];
          if (!cache.has(hashUrl) && hashRequests[language] >= 3) return [];
          if (!cache.has(hashUrl)) hashRequests[language]++;
          return normalize(await lookup(hashUrl, 3000), hashBase, true);
        }));
      }
    }
    const groups = await Promise.all([...titleResults, ...hashResults].map(async job => {
      const rows = (await job).filter(s => languages.includes(s.language));
      if (rows.length && options.onBatch) await options.onBatch(rows);
      return rows;
    }));
    return groups.flat();
  };
  discover.prefetch = prefetch;
  return discover;
}
module.exports = { createSubtitleDiscovery, scoreSubtitle, releaseKey, decodeFilename, SUBTITLE_SERVICES, TURKISH_SUBTITLE_SERVICES, ENGLISH_SUBTITLE_SERVICES, SUBSENSE_TR_SERVICE, GESTDOWN_API };
