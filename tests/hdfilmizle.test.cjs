'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scanHdFilmIzle, searchRows, watchSources, vidmolyCandidate } = require('../src/providers/hdfilmizle.cjs');
const { createHttp } = require('../src/http.cjs');
const { createProvider } = require('../src/index.cjs');
const { target, makeFixture, fixtureFetch } = require('./helpers.cjs');

const ORIGIN = 'https://hdfilmizle.biz';

test('HDFilmIzle searchRows matches title/original + exact year and rejects wrong year or slug', () => {
  const rows = searchRows([
    { t: 'Başlangıç', o: 'Inception', y: 2010, u: '/film/inception' },
    { t: 'Başlangıç Eski', o: 'Inception', y: 2005, u: '/film/inception-2005' },
    { t: 'Başka Film', o: 'Other Movie', y: 2010, u: '/film/other' },
    { t: 'Başlangıç', o: 'Inception', y: 2010, u: '/dizi/inception' },
  ], { originalTitle: 'Inception', title: 'Başlangıç', year: 2010 });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].slug, 'inception');
});

test('HDFilmIzle watchSources parses dynamic window.__* object and caps server count', () => {
  const html = '<script>window.__xyz99={"dublaj":[{"p":"S1"},{"p":"S2"},{"p":"S3"}],"altyazi":[{"p":"S1"}],"fragman":[{"p":"F"}]};</script>';
  assert.deepEqual(watchSources(html), { dublaj: 2, altyazi: 1 });
  assert.deepEqual(watchSources('<html>no sources</html>'), { dublaj: 0, altyazi: 0 });
});

test('HDFilmIzle vidmolyCandidate verifies IMDb + year, rejects mismatched cut (Kill Bill Vol 1 on Whole Bloody Affair)', () => {
  const t = { type: 'movie', imdbId: 'tt1375666', year: 2010, originalTitle: 'Inception', originalLanguage: 'en' };
  const okHtml = '<title>tt1375666 Baslangic 2010 1080p TRSub</title><script>sources:[{file:"https://cdn.vmpx.online/hls2/master.m3u8?t=abc"}]</script>';
  const cand = vidmolyCandidate(okHtml, 'https://vidmoly.biz/embed-abc123.html', 'altyazi', t);
  assert.ok(cand);
  assert.equal(cand.source, 'HDFilmIzle');
  assert.equal(cand.url, 'https://cdn.vmpx.online/hls2/master.m3u8?t=abc');
  assert.equal(cand.headers.Referer, 'https://vidmoly.biz/');
  assert.equal(cand.burnedSubtitleLanguage, 'tr');
  assert.equal(cand.burnedSubtitleBasis, 'site-label');

  // Dublaj must reject TRSub title
  assert.equal(vidmolyCandidate(okHtml, 'https://vidmoly.biz/embed-abc123.html', 'dublaj', t), null);

  // Wrong IMDb (e.g., Kill Bill Vol 1 uploaded on Whole Bloody Affair page) must be rejected
  const wrongImdbHtml = '<title>tt0266697 Kill Bill Vol 1 2003 1080p TR</title><script>file:"https://cdn.vmpx.online/master.m3u8"</script>';
  assert.equal(vidmolyCandidate(wrongImdbHtml, 'https://vidmoly.biz/embed-kb.html', 'dublaj',
    { type: 'movie', imdbId: 'tt6019206', year: 2011, originalTitle: 'Kill Bill: The Whole Bloody Affair', originalLanguage: 'en' }), null);

  // Non-VidMoly host (e.g. hd.player.rest) must return null so loop falls back to server 1
  assert.equal(vidmolyCandidate(okHtml, 'https://hd.player.rest/oynat?v=123', 'altyazi', t), null);
});

test('HDFilmIzle resolves dublaj + altyazi via server fallback and works in fastOnline lane', async () => {
  const masterDub = 'https://cdn.vmpx.online/hls2/dub/master.m3u8';
  const masterSub = 'https://cdn.vmpx.online/hls2/sub/master.m3u8';
  const childDub = 'https://cdn.vmpx.online/hls2/dub/720.m3u8';
  const childSub = 'https://cdn.vmpx.online/hls2/sub/720.m3u8';
  const fixture = makeFixture({
    extra: {
      [ORIGIN + '/ara?q=The%20Matrix']: { json: [{ t: 'Matrix', o: 'The Matrix', y: 1999, u: '/film/the-matrix' }] },
      [ORIGIN + '/izle/the-matrix']: {
        body: '<script>window.__a1b2={"dublaj":[{"p":"S1"}],"altyazi":[{"p":"S1"},{"p":"S2"}]};</script>',
      },
      [ORIGIN + '/go?m=the-matrix&s=dublaj&i=0']: {
        status: 302,
        headers: { location: 'https://vidmoly.biz/embed-dub1.html' },
      },
      ['https://vidmoly.biz/embed-dub1.html']: {
        body: `<title>tt0133093 The Matrix 1999 1080p TR</title><script>sources:[{file:"${masterDub}"}]</script>`,
      },
      // Altyazi server 0 lands on hd.player.rest -> skipped; server 1 lands on VidMoly -> accepted!
      [ORIGIN + '/go?m=the-matrix&s=altyazi&i=0']: {
        status: 302,
        headers: { location: 'https://hd.player.rest/oynat?v=xyz' },
      },
      ['https://hd.player.rest/oynat?v=xyz']: {
        body: '<title>Oynatıcı</title>',
      },
      [ORIGIN + '/go?m=the-matrix&s=altyazi&i=1']: {
        status: 302,
        headers: { location: 'https://vidmoly.biz/embed-sub2.html' },
      },
      ['https://vidmoly.biz/embed-sub2.html']: {
        body: `<title>tt0133093 The Matrix 1999 1080p TRSub</title><script>sources:[{file:"${masterSub}"}]</script>`,
      },
      [masterDub]: { body: `#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1500000,RESOLUTION=1280x720\n${childDub}\n` },
      [masterSub]: { body: `#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1600000,RESOLUTION=1280x720\n${childSub}\n` },
      [childDub]: { body: '#EXTM3U\n#EXTINF:10.0,\nseg1.ts\n#EXT-X-ENDLIST\n' },
      [childSub]: { body: '#EXTM3U\n#EXTINF:10.0,\nseg1.ts\n#EXT-X-ENDLIST\n' },
    },
  });
  const provider = createProvider({
    lane: 'fastOnline',
    tmdbKey: 'test',
    fetchImpl: fixtureFetch(fixture),
    settings: {
      autoSubtitles: false,
      hdfilmdelisiEnabled: false,
      dizibalEnabled: false,
      purstreamEnabled: false,
      filmekseniEnabled: false,
      kultfilmlerEnabled: false,
      diziboxEnabled: false,
    },
  });
  const streams = await provider.getStreams(603, 'movie');
  assert.equal(streams.length, 2);
  assert.ok(streams.every(s => /HDFilmIzle/.test(s.name)));
  assert.ok(streams.some(s => /Ses: TR/.test(s.title)));
  assert.ok(streams.some(s => /Sitede Türkçe altyazılı/.test(s.title)));

  // TV requests must short-circuit with zero HTTP calls
  let calls = 0;
  const http = createHttp({ fetchImpl: async () => { calls++; return { ok: false, status: 404, headers: { get: () => null }, text: async () => '' }; }, budgetMs: 2000 });
  const tvOut = await scanHdFilmIzle(http, { ...target, type: 'tv', season: 1, episode: 1 });
  assert.deepEqual(tvOut, []);
  assert.equal(calls, 0);
});
