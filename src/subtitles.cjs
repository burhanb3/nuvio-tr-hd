'use strict';
const { safeUrl, cleanHeaders, mapLimit } = require('./util.cjs');
const { matchesIdentity } = require('./matching.cjs');
const { parseCues, cueAnchors, sameTimingCluster } = require('./subtitle-sync.cjs');

const HEX = Array.from({ length: 256 }, (_, i) => '%' + i.toString(16).padStart(2, '0'));
const UTF8_DECODER = typeof TextDecoder === 'function' ? (() => {
  try { return new TextDecoder('utf-8', { fatal: true }); } catch { return null; }
})() : null;

function isBlockedSubtitleUrl(url) {
  const value = String(url || '');
  if (!/\.(zip|ass|ssa|rar)(?:\/?$|[?#])/i.test(value)) return false;
  // SubSense's SubDL/SubSource proxy unzips archives server-side and serves
  // plain text/plain UTF-8 SRT. fetchSubtitlePayload still rejects binary ZIPs.
  return !/^https:\/\/subsense\.nepiraw\.com\/api\/[a-z0-9-]+\/proxy\//i.test(value);
}
function isTurkish(language) {
  return subtitleLanguage(language) === 'tr';
}
function subtitleLanguage(value) {
  const language=String(value||'').trim();
  if(/^(tr|tur|turkish|türkçe|turkce)(?:[-_].*)?$/i.test(language))return 'tr';
  return /^(en|eng|english|ingilizce|İngilizce)(?:[-_].*)?$/i.test(language) ? 'en' : null;
}
function subtitleKey(track) {
  return track.url+JSON.stringify(Object.entries(cleanHeaders(track.headers)).sort());
}
function selectSubtitles(tracks, perLanguage = 4) {
  const seen = new Set(), contents = new Set(), syntheticCounts = { tr: 0, en: 0 };
  const sorted = tracks.slice().sort((a, b) =>
    (subtitleLanguage(a.language) === 'en' ? 1 : 0) - (subtitleLanguage(b.language) === 'en' ? 1 : 0) || (b._score || 0) - (a._score || 0));
  const byLang = { tr: [], en: [] }, synth = { tr: [], en: [] };
  for (const track of sorted) {
    const language = subtitleLanguage(track.language);
    const key = subtitleKey(track);
    if (!language || seen.has(key) || (track._contentKey && contents.has(track._contentKey))) continue;
    seen.add(key);
    if (track._contentKey) contents.add(track._contentKey);
    if (track._syntheticSync) {
      if (syntheticCounts[language] >= 1) continue;
      syntheticCounts[language]++;
      synth[language].push(track);
    } else {
      byLang[language].push(track);
    }
  }
  const pickDiverse = list => {
    if (list.length <= perLanguage) return list;
    const chosen = [], deferred = [];
    for (const track of list) {
      if (chosen.length >= perLanguage) break;
      // Slot 1 is always the top-scored track; subsequent slots prefer distinct
      // timing clusters so offline downloads cover multiple release timings.
      if (chosen.length > 0 && chosen.some(c => sameTimingCluster(c, track))) {
        deferred.push(track);
        continue;
      }
      chosen.push(track);
    }
    for (const track of deferred) {
      if (chosen.length >= perLanguage) break;
      chosen.push(track);
    }
    return chosen;
  };
  return [...synth.tr, ...pickDiverse(byLang.tr), ...synth.en, ...pickDiverse(byLang.en)];
}
function embeddedSubtitleLanguages(video, candidate = {}) {
  // A selected HLS profile's groups are authoritative; a master-level flag
  // must not leak a language from another profile's subtitle group.
  if(Array.isArray(video.subtitleLanguages))return [...new Set(video.subtitleLanguages.map(subtitleLanguage).filter(Boolean))];
  return [...new Set([...(video.subtitleTracks||[]).map(t=>subtitleLanguage(t.language)),
    video.embeddedTurkish||candidate.embeddedTurkish?'tr':null,video.embeddedEnglish||candidate.embeddedEnglish?'en':null].filter(Boolean))];
}
function subtitleFormat(text) {
  const clean = text.replace(/^\uFEFF/, '').trimStart();
  if (/^WEBVTT(?:[ \t\r\n]|$)/.test(clean) && /(?:\d{2}:)?\d{2}:\d{2}\.\d{3}\s+-->\s+(?:\d{2}:)?\d{2}:\d{2}\.\d{3}/.test(clean)) return 'vtt';
  if (/(?:^|\n)\s*\d+\s*\r?\n\d{2}:\d{2}:\d{2},\d{3}\s+-->\s+\d{2}:\d{2}:\d{2},\d{3}/.test(clean)) return 'srt';
  return null;
}

function lastCueSeconds(text) {
  let last = 0;
  for (const match of text.matchAll(/-->\s*(?:(\d{1,2}):)?(\d{2}):(\d{2})[.,](\d{3})/g)) {
    last = Math.max(last, Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000);
  }
  return last;
}

async function subtitleSlot(http, task, language) {
  const key=language==='en'?'subtitleEnglishPool':'subtitlePool',limit=language==='en'?1:4;
  const pool=http[key]||(http[key]={active:0,waiting:[]});
  if(pool.active>=limit)await new Promise(resolve=>pool.waiting.push(resolve));else pool.active++;
  try{return http.expired()?null:language==='en'?await subtitleSlot(http,task):await task();}
  finally{if(pool.waiting.length)pool.waiting.shift()();else pool.active--;}
}

async function fetchSubtitlePayload(http, url, headers, language, options = {}) {
  const key = url + JSON.stringify(headers);
  if (!http.subtitleCache) http.subtitleCache = new Map();
  if (!http.subtitleCache.has(key)) http.subtitleCache.set(key, subtitleSlot(http, async () => {
    const result = await http.request(url, { headers, timeoutMs: options.timeoutMs || 9000, nativeGroup: language === 'en' ? 'subtitle-body-en' : 'subtitle-body' });
    if (!result || /html|zip|gzip|json/.test(result.response.headers.get('content-type') || '')) return null;
    const bytes = new Uint8Array(await result.response.arrayBuffer());
    if (!bytes.length || bytes.length > 262144) return null;
    // Decode/inspect a shared body once per search, rather than once for
    // every video mirror. Diagnostics contain counts/flags, never cue text.
    const text = decodeUtf8(bytes), format = text && subtitleFormat(text);
    http.note?.({ stage: 'subtitle_text', invalidUtf8: text === null,
      turkishCharacters: /[şŞğĞıİçÇöÖüÜ]/.test(text || ''), combiningCharacters: /[\u0300-\u036f]/.test(text || ''),
      inlineFont: /<font\b|font-family\s*:|\{\\fn/i.test(text || ''), mojibake: /Å[ŸžŞş]|Ä[±°Ÿž]|Ã[¶¼§–œ‡]/.test(text || '') });
    // Nuvio downloads the original URL again. We cannot repair its remote
    // bytes here, but can skip broken encodings in favour of clean tracks.
    const corrupted = /\uFFFD|Å[ŸžŞş]|Ä[±°Ÿž]|Ã[¶¼§–œ‡]/.test(text || '');
    if (!format || corrupted) return null;
    let fingerprint = 2166136261;
    for (let i = 0; i < bytes.length; i++) fingerprint = Math.imul(fingerprint ^ bytes[i], 16777619) >>> 0;
    // Parse compact cue timings once so alignment/retiming can reuse them without re-fetching.
    const cues = parseCues(text);
    const anchors = cueAnchors(cues);
    const firstCue = anchors.length ? anchors[0] : 0;
    const lastCue = cues.length ? cues[cues.length - 1].end : lastCueSeconds(text);
    const lastAnchor = anchors.length ? anchors[anchors.length - 1] : lastCue;
    const span = anchors.length >= 2 ? Math.max(0, lastAnchor - firstCue) : 0;
    return { url: result.url, format, firstCue, lastCue, lastAnchor, span, contentKey: bytes.length + ':' + fingerprint, anchors, cues };
  }, language));
  return http.subtitleCache.get(key);
}

async function loadSubtitles(http, candidate, target, allowHttp, options = {}) {
  const seen = new Set();
  const entries = candidate.subtitles.slice(0, 240).filter(sub => {
    if (!sub || !subtitleLanguage(sub.language || sub.lang || sub.lang_code)) return false;
    if (sub.identity && !matchesIdentity(sub.identity, target)) return false;
    const url = safeUrl(sub.url, candidate.subtitleBase, allowHttp);
    const key = subtitleKey({ ...sub, url });
    if (!url || seen.has(key) || isBlockedSubtitleUrl(url)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => (subtitleLanguage(a.language || a.lang || a.lang_code) === 'en' ? 1 : 0) - (subtitleLanguage(b.language || b.lang || b.lang_code) === 'en' ? 1 : 0));
  const limits = { tr: 12, en: 8 }, ordinals = { tr: 0, en: 0 };
  const selected = entries.filter(sub => --limits[subtitleLanguage(sub.language || sub.lang || sub.lang_code)] >= 0)
    .map(sub => ({ ...sub, _ordinal: ++ordinals[subtitleLanguage(sub.language || sub.lang || sub.lang_code)] }));
  const loadTrack = async (sub, index) => {
    if (http.expired()) return null;
    const url = safeUrl(sub.url, candidate.subtitleBase, allowHttp);
    // Subtitle credentials are explicit; video credentials never cross over.
    const headers = cleanHeaders(sub.headers);
    const language = subtitleLanguage(sub.language || sub.lang || sub.lang_code);
    const result = await fetchSubtitlePayload(http, url, headers, language);
    if (!result) return null;
    // Nuvio decodes UTF-8; reject compressed/HTML bodies and malformed cues.
    const { format } = result;
    let match = sub._match;
    // Reject obvious half-film / split-CD subtitles even when only TMDB runtime is available.
    const tmdbDur = Number(options.tmdbDuration);
    if (!match?.exactOverride && sub._scope !== 'paired' && !(match?.score >= 95) && tmdbDur > 1800 && result.lastCue > 0 && result.lastCue < tmdbDur * 0.60) {
      return null;
    }
    if (match?.requireDuration) {
      const last = result.lastCue, duration = options.videoDuration;
      const close = duration > 0 && last / duration >= 0.9 && last / duration <= 1.01 && Math.abs(duration - last) <= 420;
      if (close) match = { score: 65 + Math.max(0, 4 - Math.floor(Math.abs(duration - last) / 60)) + (match.fpsAdjust || 0), label: 'Süre uyumu; senkron doğrulanmadı' };
      else if (match.allowFilmFallback && duration > 0 && last / duration >= 0.75 && last / duration <= 1.03)
        match = { score: 35 + (match.fpsAdjust || 0), label: 'Aynı film; sürüm/senkron belirsiz' };
      else return null;
    }
    const label = match ? ` · ${match.label}` : '';
    const release = String(sub.releaseName || sub.subtitleFileName || sub.title || sub.movieReleaseName || sub.name || 'Alternatif altyazı')
      .replace(/[\r\n\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').slice(0, 130);
    const fps = Number(sub.fpsMilli) > 0 ? ` · ${(Number(sub.fpsMilli) / 1000).toFixed(3)} fps` : '';
    const provider = sub._subtitleProvider ? ` · ${sub._subtitleProvider}` : '';
    const languageName = language === 'tr' ? 'Türkçe' : 'İngilizce';
    return { url: result.url, language, name: `${languageName} · ${format.toUpperCase()}${provider} · ${String(sub._ordinal || index + 1).padStart(2, '0')} · ${release}${fps}${label}`,
      _contentKey: result.contentKey,
      ...(options.keepMeta ? { _payloadKey: url + JSON.stringify(headers), _scope: sub._scope, _subtitleProvider: sub._subtitleProvider, _release: release, _firstCue: result.firstCue, _lastCue: result.lastCue, _lastAnchor: result.lastAnchor, _span: result.span, _fps: Number(sub.fpsMilli) > 0 ? Number(sub.fpsMilli) / 1000 : null } : {}),
      ...(options.keepScore ? { _score: match?.score || 90 } : {}), ...(Object.keys(headers).length ? { headers } : {}) };
  };
  const tracks = [], collected = new Set(), langCounts = { tr: 0, en: 0 };
  const langLimit = lang => lang === 'tr' ? (Number(options.maxTr) || 4) : 4;
  const maxTotal = langLimit('tr') + 4;
  const acceptTrack = track => {
    if (!track || collected.has(track._contentKey) || langCounts[track.language] >= langLimit(track.language)) return;
    collected.add(track._contentKey); langCounts[track.language]++; tracks.push(track);
    // Keep a validated fast track even if another body in the same batch stalls.
    if (options.onTrack) options.onTrack(track);
  };
  // Try later alternatives when an earlier URL is broken. Stop after four
  // distinct valid bodies per language (or maxTr for sync pool), instead of waiting on every subtitle in a release.
  for (let offset = 0; offset < selected.length && tracks.length < maxTotal && !http.expired(); offset += 3) {
    const batch = selected.slice(offset, offset + 3).filter(sub => langCounts[subtitleLanguage(sub.language || sub.lang || sub.lang_code)] < langLimit(subtitleLanguage(sub.language || sub.lang || sub.lang_code)));
    if (!batch.length) continue;
    await mapLimit(batch, 3, async (sub, index) => acceptTrack(await loadTrack(sub, offset + index)));
  }
  // Same payload mirrored at two URLs is one subtitle, not two choices.
  const contents = new Set();
  return selectSubtitles(tracks.filter(t => { if (!t || contents.has(t._contentKey)) return false; contents.add(t._contentKey); return true; }))
    .map(({ _contentKey, ...track }) => track);
}

function decodeUtf8(bytes) {
  if (UTF8_DECODER) {
    try { return UTF8_DECODER.decode(bytes); } catch { return null; }
  }
  try {
    // Fast chunked percent-encoding fallback when TextDecoder is unavailable.
    const len = bytes.length;
    const chunks = [];
    for (let i = 0; i < len; i += 4096) {
      const end = Math.min(len, i + 4096);
      let part = '';
      for (let j = i; j < end; j++) part += HEX[bytes[j]];
      chunks.push(part);
    }
    return decodeURIComponent(chunks.join(''));
  } catch { return null; }
}
module.exports = { isTurkish, isBlockedSubtitleUrl, subtitleLanguage, subtitleKey, selectSubtitles, embeddedSubtitleLanguages, subtitleFormat, loadSubtitles, fetchSubtitlePayload, decodeUtf8, lastCueSeconds };
