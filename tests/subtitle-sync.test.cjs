'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  isSplitSubtitle,
  parseSubtitleFps,
  parseCues,
  cueAnchors,
  alignTimelines,
  mapTime,
  retimeSrt,
  describeAlignment,
  computeNormalSpan,
  sameTimingCluster,
} = require('../src/subtitle-sync.cjs');
const { selectSubtitles } = require('../src/subtitles.cjs');
const { scoreSubtitle, createSubtitleDiscovery } = require('../src/subtitle-discovery.cjs');
const { createHttp } = require('../src/http.cjs');
const { inspectContainer } = require('../src/media/containers.cjs');
const { createProvider } = require('../src/index.cjs');
const { target, makeFixture, fixtureFetch, mp4 } = require('./helpers.cjs');

function makeSrt(times, texts) {
  const fmt = s => {
    const ms = Math.round(Math.max(0, s) * 1000);
    const rem = ms % 1000;
    const sec = Math.floor(ms / 1000) % 60;
    const min = Math.floor(ms / 60000) % 60;
    const hr = Math.floor(ms / 3600000);
    return `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(rem).padStart(3, '0')}`;
  };
  return times.map((t, i) => `${i + 1}\n${fmt(t)} --> ${fmt(t + 2.1)}\n${(texts && texts[i]) || `Türkçe diyalog satırı #${i + 1} (ğüşıöç)`}\n`).join('\n');
}

function dialogueTimes(count = 160, duration = 6400) {
  // Deterministic non-uniform speech rhythm (clusters + pauses) like real movie dialogue.
  const out = [];
  let t = 45;
  for (let i = 0; i < count; i++) {
    const gap = (i % 7 === 0) ? 95 + (i * 13) % 45 : (i % 3 === 0) ? 14 + (i * 7) % 11 : 3.4 + ((i * 17) % 19) * 0.25;
    t += gap;
    if (t > duration) break;
    out.push(Number(t.toFixed(3)));
  }
  return out;
}

test('isSplitSubtitle rejects CD1/CD2/700+678MB and Part1 on normal movies, allows Part in real movie titles', () => {
  const paris = { originalTitle: 'Paris, Texas', title: 'Paris, Texas' };
  const dune2 = { originalTitle: 'Dune: Part Two', title: 'Dune: Part Two', searchTitles: ['Dune: Çöl Gezegeni Bölüm İki'] };
  assert.equal(isSplitSubtitle({ releaseName: 'Paris.Texas.1984.CD1.DVDRip.srt' }, paris), true);
  assert.equal(isSplitSubtitle({ releaseName: 'Paris.Texas.1984.700+678 MB.srt' }, paris), true);
  assert.equal(isSplitSubtitle({ releaseName: 'Paris.Texas.1984.Part1.XviD.srt' }, paris), true);
  assert.equal(isSplitSubtitle({ releaseName: 'Paris.Texas.1984.1080p.BluRay.Tigole.srt' }, paris), false);
  // Movie whose own title has "Part" must NOT be rejected.
  assert.equal(isSplitSubtitle({ releaseName: 'Dune.Part.2.2024.1080p.WEB-DL.srt' }, dune2), false);
  assert.equal(isSplitSubtitle({ releaseName: 'Dune.Part.2.2024.CD1.srt' }, dune2), true);
});

test('parseSubtitleFps reads fpsMilli, numeric fps, and release-tag FPS values', () => {
  assert.equal(parseSubtitleFps({ fpsMilli: 23976 }), 23.976);
  assert.equal(parseSubtitleFps({ fps: 25 }), 25);
  assert.equal(parseSubtitleFps({ releaseName: 'Paris, Texas.1984.Tigole • 23.976' }), 23.976);
  assert.equal(parseSubtitleFps({ subtitleFileName: 'Film.2020.24.000 fps.srt' }), 24);
  assert.equal(parseSubtitleFps({ releaseName: 'No fps listed here' }), null);
});

test('alignTimelines recovers >60s constant offset (+85s) and retimes UTF-8 Turkish SRT accurately', () => {
  const refStarts = dialogueTimes(140, 7200);
  const ref = cueAnchors(parseCues(makeSrt(refStarts)));
  // Turkish track is 85s early (needs +85s shift) with realistic ±180ms human jitter and 10% dropped cues.
  const srcTimes = refStarts.filter((_, i) => i % 10 !== 3).map((t, i) => Math.max(1, t - 85 + ((i % 5) - 2) * 0.08));
  const srt = `1\n00:00:01,000 --> 00:00:04,000\nSubtitles by OpenSubtitles.org\n\n` + makeSrt(srcTimes);
  const cues = parseCues(srt);
  const anchors = cueAnchors(cues);
  const fit = alignTimelines(anchors, ref);
  assert.equal(fit.confident, true);
  assert.equal(fit.alreadySynced, false);
  assert.ok(Math.abs(fit.offset - 85) < 0.35, `expected offset ~85s, got ${fit.offset}`);
  assert.ok(Math.abs(fit.scale - 1) < 0.002, `expected scale ~1, got ${fit.scale}`);
  assert.match(describeAlignment(fit), /\+85,\d sn/);

  const retimed = retimeSrt(cues, fit);
  assert.ok(retimed && retimed.includes('ğüşıöç'));
  assert.equal(/OpenSubtitles\.org/i.test(retimed), false, 'leading advert cue should be stripped');
  const retimedCues = parseCues(retimed);
  // First dialogue cue should now align with refStarts[0] within 0.3s
  assert.ok(Math.abs(retimedCues[0].start - refStarts[0]) < 0.3, `expected ~${refStarts[0]}, got ${retimedCues[0].start}`);
});

test('alignTimelines recovers 25fps -> 23.976fps speed mismatch plus offset', () => {
  const ref = dialogueTimes(160, 8200);
  const ratio = 23.976 / 25; // src plays faster (PAL 25fps), so timestamps are compressed
  const srcTimes = ref.map((t, i) => t * ratio + 18.5 + ((i % 3) - 1) * 0.07);
  const fit = alignTimelines(srcTimes, ref);
  assert.equal(fit.confident, true);
  assert.equal(fit.alreadySynced, false);
  assert.ok(Math.abs(fit.scale - (25 / 23.976)) < 0.0025, `expected scale ~1.0427, got ${fit.scale}`);
  assert.match(describeAlignment(fit), /FPS/);
  // Verify end-of-movie accuracy
  const lastRef = ref[ref.length - 1];
  const lastMapped = mapTime(srcTimes[srcTimes.length - 1], fit);
  assert.ok(Math.abs(lastMapped - lastRef) < 0.8, `expected end error <0.8s, got ${Math.abs(lastMapped - lastRef)}`);
});

test('alignTimelines detects subtle 23.976 vs 24fps quarter drift instead of marking alreadySynced', () => {
  const ref = dialogueTimes(160, 8500);
  const ratio = 23.976 / 24; // ~0.1% speed difference -> ~8.5s drift by end of film
  const srcTimes = ref.map(t => t * ratio);
  const fit = alignTimelines(srcTimes, ref);
  assert.equal(fit.confident, true);
  assert.equal(fit.alreadySynced, false, '8.5s end drift must NOT be treated as already synced');
  const lastMapped = mapTime(srcTimes[srcTimes.length - 1], fit);
  assert.ok(Math.abs(lastMapped - ref[ref.length - 1]) < 0.5);
});

test('alignTimelines handles piecewise scene cut jump (+10s main body, +16s final act)', () => {
  const ref = dialogueTimes(180, 7200);
  const cut = ref[Math.floor(ref.length * 0.75)];
  // Main 75% shifted +10s, final 25% jumps by extra +6s (+16s total after a scene cut/commercial break)
  const srcTimes = ref.map(t => (t < cut ? t - 10 : t - 16));
  const fit = alignTimelines(srcTimes, ref);
  assert.equal(fit.confident, true);
  assert.equal(fit.alreadySynced, false);
  assert.ok(Array.isArray(fit.segments) && fit.segments.length >= 2, 'piecewise segments must be fitted');
  assert.ok(Math.abs(mapTime(srcTimes[5], fit) - ref[5]) < 0.8);
  assert.ok(Math.abs(mapTime(srcTimes[srcTimes.length - 5], fit) - ref[ref.length - 5]) < 0.8);
});

test('alignTimelines marks already-synced subtitle as alreadySynced and rejects unrelated dialogue', () => {
  const ref = dialogueTimes(140, 6000);
  const near = ref.map((t, i) => t + ((i % 3) - 1) * 0.12);
  const okFit = alignTimelines(near, ref);
  assert.equal(okFit.confident, true);
  assert.equal(okFit.alreadySynced, true);
  assert.equal(describeAlignment(okFit), 'Senkron doğrulandı');

  // Unrelated dense dialogue with completely different rhythm
  const unrelated = Array.from({ length: 140 }, (_, i) => 20 + i * 27.3 + ((i * 37) % 19));
  const badFit = alignTimelines(unrelated, ref);
  assert.equal(badFit.confident, false, 'unrelated dialogue must fail Poisson lift check');
});

test('containers extract MP4 video FPS from mdhd+stts and MKV FPS from DefaultDuration', () => {
  // Build minimal MP4 with vide trak -> mdhd (timescale=24000) + stts (delta=1001) -> 23.976 fps
  const box = (type, payload) => {
    const b = Buffer.alloc(8 + payload.length);
    b.writeUInt32BE(b.length, 0);
    b.write(type, 4, 4, 'ascii');
    payload.copy(b, 8);
    return b;
  };
  const hdlr = box('hdlr', Buffer.concat([Buffer.alloc(8), Buffer.from('vide', 'ascii'), Buffer.alloc(12)]));
  const mdhdPayload = Buffer.alloc(24);
  mdhdPayload.writeUInt32BE(24000, 12); // timescale
  mdhdPayload.writeUInt32BE(24000 * 600, 16); // duration
  const mdhd = box('mdhd', mdhdPayload);
  const sttsPayload = Buffer.alloc(16);
  sttsPayload.writeUInt32BE(1, 4); // entry count
  sttsPayload.writeUInt32BE(14400, 8); // sample count
  sttsPayload.writeUInt32BE(1001, 12); // sample delta -> 24000/1001 = 23.976
  const stts = box('stts', sttsPayload);
  const ftyp = box('ftyp', Buffer.from('isom\0\0\0\0isommp42', 'binary'));
  const tkhdPayload = Buffer.alloc(84);
  tkhdPayload.writeUInt32BE(1920 << 16, 76);
  tkhdPayload.writeUInt32BE(1080 << 16, 80);
  const tkhd = box('tkhd', tkhdPayload);
  const mp4Buf = Buffer.concat([ftyp, box('moov', box('trak', Buffer.concat([tkhd, box('mdia', Buffer.concat([mdhd, hdlr, box('minf', box('stbl', stts))]))])))]);
  const info = inspectContainer(new Uint8Array(mp4Buf));
  assert.ok(info && info.fps && Math.abs(info.fps - 23.976) < 0.005, `expected MP4 fps 23.976, got ${info && info.fps}`);

  // MKV DefaultDuration 41708333 ns -> 23.976 fps
  // EBML Header with DocType "matroska" + Segment + Tracks + Video TrackEntry with DefaultDuration
  const mkvBytes = new Uint8Array([
    0x1a, 0x45, 0xdf, 0xa3, 0x8b, // EBML header (11 bytes)
    0x42, 0x82, 0x88, 0x6d, 0x61, 0x74, 0x72, 0x6f, 0x73, 0x6b, 0x61, // DocType = "matroska"
    0x18, 0x53, 0x80, 0x67, 0x9c, // Segment (28 bytes)
    0x16, 0x54, 0xae, 0x6b, 0x97, // Tracks (23 bytes)
    0xae, 0x95, // TrackEntry (21 bytes)
    0x83, 0x81, 0x01, // TrackType=1 (video)
    0x23, 0xe3, 0x83, 0x84, 0x02, 0x7c, 0x6c, 0x2d, // DefaultDuration=41708333ns
    0xe0, 0x88, 0xb0, 0x82, 0x07, 0x80, 0xba, 0x82, 0x04, 0x38, // 1920x1080
  ]);
  const mkv = inspectContainer(mkvBytes);
  assert.ok(mkv && mkv.fps && Math.abs(mkv.fps - 23.976) < 0.01, `expected MKV fps ~23.976, got ${mkv && mkv.fps}`);
});

test('scoreSubtitle applies FPS match/mismatch, rejects CD1, and avoids false 95 on truncated filenames', () => {
  const paris = { type: 'movie', tmdbId: 655, imdbId: 'tt0087884', year: 1984, originalTitle: 'Paris, Texas', title: 'Paris, Texas' };
  const truncCand = { filename: 'Paris,.Texas.1984.1080p....mp4', source: 'Internet Archive' };
  const video = { fps: 23.976, duration: 8756 };
  const sub23 = { url: 'https://s.test/a.srt', language: 'tr', _scope: 'service', _identityBound: true, releaseName: 'Paris.Texas.1984.1080p.BluRay.YIFY • 23.976' };
  const sub25 = { url: 'https://s.test/b.srt', language: 'tr', _scope: 'service', _identityBound: true, releaseName: 'Paris.Texas.1984.1080p.BluRay.YIFY • 25.000' };
  const subCd1 = { url: 'https://s.test/cd1.srt', language: 'tr', _scope: 'service', _identityBound: true, releaseName: 'Paris.Texas.1984.CD1.DVDRip' };
  const m23 = scoreSubtitle(sub23, truncCand, video, paris, true);
  const m25 = scoreSubtitle(sub25, truncCand, video, paris, true);
  const mCd1 = scoreSubtitle(subCd1, truncCand, video, paris, true);
  assert.equal(mCd1, null, 'CD1 split subtitle must be rejected');
  assert.ok(m23.score < 95, `truncated filename must not produce false 95 full-release match (got ${m23.score})`);
  assert.ok(m23.score > m25.score + 15, `23.976 (${m23.score}) must strongly outrank 25fps (${m25.score}) on 23.976 video`);
});

test('SubSense filters SubtitleCat/Xray and accepts UTF-8 YTS-Subs; Gestdown binds TV strictly by TMDB id', async () => {
  const tvTarget = { type: 'tv', tmdbId: 1396, imdbId: 'tt0903747', year: 2008, season: 1, episode: 1, originalTitle: 'Breaking Bad', title: 'Breaking Bad' };
  const subsenseBase = 'https://subsense.nepiraw.com/eyJsYW5ndWFnZXMiOlsidHIiXX0/subtitles/series/tt0903747%3A1%3A1.json';
  const fetchImpl = async url => {
    if (url === subsenseBase || decodeURIComponent(url) === decodeURIComponent(subsenseBase)) {
      return {
        ok: true, status: 200, url,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify({
          subtitles: [
            { id: '1', url: 'https://subsense.nepiraw.com/sub/1.srt', lang: 'tur', label: 'YTS-Subs - Breaking.Bad.S01E01.BluRay.srt' },
            { id: '2', url: 'https://subsense.nepiraw.com/sub/2.srt', lang: 'tur', label: 'SubtitleCat - Breaking.Bad.S01E01.srt' },
            { id: '3', url: 'https://subsense.nepiraw.com/sub/3.sub', lang: 'tur', label: 'OpenSubtitles - MicroDVD.sub' },
            { id: '4', url: 'https://subsense.nepiraw.com/sub/4.srt', lang: 'tur', label: 'Xray - Bad.srt' },
          ],
        }),
      };
    }
    if (url === 'https://api.gestdown.info/shows/search/Breaking%20Bad') {
      return {
        ok: true, status: 200, url,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify({
          shows: [
            { id: 'wrong-id', name: 'Breaking Bad Clone', tmdbId: 999999 },
            { id: 'bb-guid', name: 'Breaking Bad', tmdbId: 1396 },
          ],
        }),
      };
    }
    if (url === 'https://api.gestdown.info/subtitles/get/bb-guid/1/1/tur') {
      return {
        ok: true, status: 200, url,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify({
          matchingSubtitles: [
            { subtitleId: 'tr-1', version: 'NTb.WEB-DL', completed: true, downloadUri: '/subtitles/download/tr-1' },
          ],
        }),
      };
    }
    if (url === 'https://api.gestdown.info/subtitles/get/bb-guid/1/1/eng') {
      return {
        ok: true, status: 200, url,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify({
          matchingSubtitles: [
            { subtitleId: 'en-1', version: 'NTb.WEB-DL', completed: true, downloadUri: '/subtitles/download/en-1' },
          ],
        }),
      };
    }
    return { ok: false, status: 404, url, headers: { get: () => 'text/plain' }, text: async () => '' };
  };
  const http = createHttp({ fetchImpl, budgetMs: 4000 });
  const discover = createSubtitleDiscovery(http, tvTarget, {});
  const found = [];
  await discover({ source: 'Test', filename: 'Breaking.Bad.S01E01.mp4' }, { duration: 3480 }, {
    languages: ['tr', 'en'],
    onBatch: rows => found.push(...rows),
  });
  const subSenseRows = found.filter(r => r._subtitleProvider === 'YTS-Subs' || r._subtitleProvider === 'SubSense');
  assert.equal(subSenseRows.length, 1, 'SubtitleCat, Xray, and .sub must be filtered out');
  assert.equal(subSenseRows[0]._subtitleProvider, 'YTS-Subs');
  assert.match(subSenseRows[0].url, /\/sub\/1\.srt$/);
  const gestRows = found.filter(r => r._subtitleProvider === 'Addic7ed');
  assert.equal(gestRows.length, 2, 'Gestdown must return TMDB-verified TR and EN episode subtitles');
  assert.ok(gestRows.some(r => r.language === 'tr' && r.url.endsWith('/subtitles/download/tr-1')));
  assert.ok(gestRows.some(r => r.language === 'en' && r.url.endsWith('/subtitles/download/en-1')));
});

test('createProvider inserts 1 memory:// SENKRON track on >60s shifted TR while preserving 4 HTTP TR tracks, respects autoSyncSubtitles toggle', async () => {
  const ref = dialogueTimes(120, 5600);
  const enSrt = makeSrt(ref, ref.map((_, i) => `English reference line #${i + 1}`));
  // 4 shifted Turkish HTTP subtitles (+92s, +94s, +96s, +98s — all > 60s Nuvio manual cap)
  const trSrts = [92, 94, 96, 98].map((shift, idx) =>
    makeSrt(ref.map(t => Math.max(1, t - shift)), ref.map((_, i) => `Türkçe çeviri ${idx + 1} satır ${i + 1} şğüöçı`)));
  const videoUrl = 'https://cdn.test/the-matrix-1999.mp4';
  const enUrl = 'https://cdn.test/paired-en.srt';
  const trUrls = trSrts.map((_, i) => `https://subs.test/tr-${i + 1}.srt`);

  const fixture = makeFixture({
    items: [],
    extra: {
      [videoUrl]: { body: mp4({ durationSec: 5800 }) },
      [enUrl]: { body: enSrt, contentType: 'text/plain; charset=utf-8' },
      [trUrls[0]]: { body: trSrts[0], contentType: 'text/plain; charset=utf-8' },
      [trUrls[1]]: { body: trSrts[1], contentType: 'text/plain; charset=utf-8' },
      [trUrls[2]]: { body: trSrts[2], contentType: 'text/plain; charset=utf-8' },
      [trUrls[3]]: { body: trSrts[3], contentType: 'text/plain; charset=utf-8' },
    },
  });
  const baseCand = () => ({
    url: videoUrl,
    source: 'TestDirect',
    headers: {},
    identity: target,
    identityConfidence: 100,
    filename: 'The.Matrix.1999.1080p.mp4',
    subtitles: [
      { url: enUrl, language: 'en', title: 'English', _scope: 'paired', identity: target, _subtitleProvider: 'TestDirect' },
      ...trUrls.map((u, i) => ({ url: u, language: 'tr', _scope: 'service', _identityBound: true, releaseName: `The.Matrix.1999.Rel${i + 1}`, identity: target, _subtitleProvider: 'AltyazıDB' })),
    ],
  });

  // 1. Default (autoSyncSubtitles: true) -> 1 memory:// SENKRON + 4 regular HTTP TR tracks
  const pOn = createProvider({
    tmdbKey: 'test',
    fetchImpl: fixtureFetch(fixture),
    settings: { autoDiscover: false, autoSubtitles: false, catalogUrls: 'https://library.test/catalog.json' },
    sourceFactories: [{ name: 'TestDirect', run: async () => [baseCand()] }],
  });
  const streamsOn = await pOn.getStreams(603, 'movie');
  assert.equal(streamsOn.length, 1);
  const trOn = streamsOn[0].subtitles.filter(s => s.language === 'tr');
  assert.equal(trOn.length, 5, '1 memory:// SENKRON track + 4 HTTP tracks');
  assert.ok(trOn[0].url.startsWith('memory://'), 'first TR track must be retimed memory://');
  assert.match(trOn[0].name, /SENKRON.*\+9[2468],\d sn/);
  assert.equal(trOn.slice(1).every(s => s.url.startsWith('https://')), true, 'all 4 original HTTP tracks preserved');
  // Ensure no internal _* properties leak into Nuvio stream payload
  assert.equal(Object.keys(trOn[0]).some(k => k.startsWith('_')), false);
  // Check retimed memory:// SRT content actually aligned to ref[0]
  const parsedMem = parseCues(trOn[0].url.slice('memory://'.length));
  assert.ok(Math.abs(parsedMem[0].start - ref[0]) < 0.35);

  // 2. autoSyncSubtitles: false -> 0 memory:// tracks, 4 HTTP tracks intact
  const pOff = createProvider({
    tmdbKey: 'test',
    fetchImpl: fixtureFetch(fixture),
    settings: { autoDiscover: false, autoSubtitles: false, autoSyncSubtitles: false, catalogUrls: 'https://library.test/catalog.json' },
    sourceFactories: [{ name: 'TestDirect', run: async () => [baseCand()] }],
  });
  const streamsOff = await pOff.getStreams(603, 'movie');
  const trOff = streamsOff[0].subtitles.filter(s => s.language === 'tr');
  assert.equal(trOff.length, 4);
  assert.equal(trOff.some(s => s.url.startsWith('memory://')), false);
});

test('computeNormalSpan isolates 23.976/24fps span from unlabeled 25fps and truncated spans; selectSubtitles diversifies 4 HTTP timing clusters', () => {
  // 4 normal 23.976/24fps (~8189s), 3 unlabeled 25fps (~7852s), 1 truncated (~8090s)
  const normal = computeNormalSpan([7850, 7852, 7854, 8090, 8180, 8189, 8190, 8196], 23.976);
  assert.ok(normal && Math.abs(normal - 8189.5) < 5, `expected ~8189.5s, got ${normal}`);

  assert.equal(sameTimingCluster({ _firstCue: 299.4, _lastCue: 8489.3 }, { _firstCue: 299.8, _lastCue: 8489.0 }), true);
  assert.equal(sameTimingCluster({ _firstCue: 299.4, _lastCue: 8489.3 }, { _firstCue: 359.4, _lastCue: 8540.3 }), false);
  // Ad/credit cue at end inflates raw _lastCue, but _lastAnchor keeps same timing cluster deduplicated.
  assert.equal(sameTimingCluster(
    { _firstCue: 386.7, _lastCue: 8580.0, _lastAnchor: 8477.5 },
    { _firstCue: 386.7, _lastCue: 8477.9, _lastAnchor: 8477.5 }
  ), true);

  // 6 Turkish tracks: 3 duplicates in cluster A (299s), plus clusters B (316s), C (359s), D (390s)
  const picked = selectSubtitles([
    { url: 'https://s.test/a1.srt', language: 'tr', _score: 90, _firstCue: 299.4, _lastCue: 8489.3 },
    { url: 'https://s.test/a2.srt', language: 'tr', _score: 89, _firstCue: 299.6, _lastCue: 8489.5 },
    { url: 'https://s.test/a3.srt', language: 'tr', _score: 88, _firstCue: 299.9, _lastCue: 8489.1 },
    { url: 'https://s.test/b1.srt', language: 'tr', _score: 70, _firstCue: 316.4, _lastCue: 8506.3 },
    { url: 'https://s.test/c1.srt', language: 'tr', _score: 68, _firstCue: 359.4, _lastCue: 8540.3 },
    { url: 'https://s.test/d1.srt', language: 'tr', _score: 65, _firstCue: 390.4, _lastCue: 8569.8 },
  ], 4);
  assert.equal(picked.length, 4);
  assert.deepEqual(picked.map(x => x.url), [
    'https://s.test/a1.srt',
    'https://s.test/b1.srt',
    'https://s.test/c1.srt',
    'https://s.test/d1.srt',
  ]);
});

test('syncPairSubtitles promotes near-synced HTTP track (-0.6s) to HTTP #1 above badly shifted (+9.4s) tracks', async () => {
  const ref = dialogueTimes(260, 7800);
  const enSrt = makeSrt(ref);
  const shiftedSrt = makeSrt(ref.map(t => t - 9.4));
  const nearSrt = makeSrt(ref.map(t => t + 0.6));
  const videoUrl = 'https://video.test/ep.mp4';
  const fixture = {
    'https://api.themoviedb.org/3/movie/603?api_key=test&append_to_response=external_ids,release_dates': {
      json: { id: 603, original_title: 'The Matrix', title: 'The Matrix', release_date: '1999-03-31', runtime: 136, external_ids: { imdb_id: 'tt0133093' } },
    },
    [videoUrl]: { body: mp4({ durationSec: Math.round(ref[ref.length - 1] + 150) }), mime: 'video/mp4' },
    'https://subs.test/en.srt': { body: enSrt, mime: 'text/plain' },
    'https://subs.test/bad1.srt': { body: shiftedSrt, mime: 'text/plain' },
    'https://subs.test/near.srt': { body: nearSrt, mime: 'text/plain' },
  };
  const cand = {
    url: videoUrl,
    filename: 'The.Matrix.1999.1080p.BluRay.x264-GROUP.mp4',
    headers: {},
    source: 'TestDirect',
    identity: { tmdbId: 603, type: 'movie', originalTitle: 'The Matrix', year: 1999, imdbId: 'tt0133093' },
    identityConfidence: 95,
    subtitles: [
      { url: 'https://subs.test/en.srt', language: 'en', _scope: 'paired', releaseName: 'Paired EN' },
      // Shifted track has higher filename similarity, near track has generic name; measured sync must put near track at HTTP #1.
      { url: 'https://subs.test/bad1.srt', language: 'tr', _scope: 'service', _identityBound: true, releaseName: 'The.Matrix.1999.1080p.BluRay.x264-GROUP.srt' },
      { url: 'https://subs.test/near.srt', language: 'tr', _scope: 'service', _identityBound: true, releaseName: 'The.Matrix.1999.srt' },
    ],
  };
  const p = createProvider({
    tmdbKey: 'test',
    fetchImpl: fixtureFetch(fixture),
    settings: { autoDiscover: false, autoSubtitles: false, autoSyncSubtitles: true, catalogUrls: 'https://library.test/catalog.json' },
    sourceFactories: [{ name: 'TestDirect', run: async () => [cand] }],
  });
  const streams = await p.getStreams(603, 'movie');
  const tr = streams[0].subtitles.filter(s => s.language === 'tr');
  assert.equal(tr[0].url.startsWith('memory://'), true, 'SENKRON memory:// track should be #0 for online MPV');
  assert.equal(tr[1].url, 'https://subs.test/near.srt', 'near-synced (-0.6s) HTTP track must be HTTP #1 for offline downloads');
  assert.match(tr[1].name, /Yakın senkron/);
  assert.equal(tr[2].url, 'https://subs.test/bad1.srt');
});

test('isBlockedSubtitleUrl allows SubSense SubDL plain-SRT proxy while blocking arbitrary zip/rar/ass URLs', () => {
  const { isBlockedSubtitleUrl } = require('../src/subtitles.cjs');
  assert.equal(isBlockedSubtitleUrl('https://subsense.nepiraw.com/api/subdl/proxy/subtitle%2F3905246-8833012.zip?season=1&episode=1'), false);
  assert.equal(isBlockedSubtitleUrl('https://other.test/subtitle.zip?season=1'), true);
  assert.equal(isBlockedSubtitleUrl('https://other.test/subtitle.rar'), true);
  assert.equal(isBlockedSubtitleUrl('https://other.test/subtitle.ass'), true);
  assert.equal(isBlockedSubtitleUrl('https://other.test/subtitle.srt'), false);
});
