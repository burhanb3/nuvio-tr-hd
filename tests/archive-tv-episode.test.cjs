'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { scanArchive, archiveTvQuery, tvEpisodeProof } = require('../src/providers/archive.cjs');
const { resolveSeasonDetails } = require('../src/matching.cjs');
const { createHttp } = require('../src/http.cjs');
const { probe } = require('../src/media/probe.cjs');
const { fixtureFetch, box, moov } = require('./helpers.cjs');

function videoBody(seconds) {
  const clock = Buffer.alloc(24);
  clock.writeUInt32BE(1000, 12);
  clock.writeUInt32BE(seconds * 1000, 16);
  return Buffer.concat([
    box('ftyp', Buffer.from('isom\0\0\0\0isommp42', 'binary')),
    box('mdat', Buffer.alloc(180000)),
    box('moov', box('mvhd', clock), moov(640, 480).subarray(8)),
  ]);
}

const sfuBase = {
  tmdbId: 1274, type: 'tv', originalTitle: 'Six Feet Under', year: 2001,
  imdbId: 'tt0248654', season: 1, episode: 1, runtimeMinutes: 55,
};

test('resolveSeasonDetails: sezon yılı, bölüm yılı, süre, bölüm adı ve sezon listesini döner; bozuk veriyi eler', async () => {
  const url = 'https://api.themoviedb.org/3/tv/1274/season/5?api_key=test';
  const payload = () => ({
    season_number: 5, air_date: '2005-06-06',
    episodes: [
      { show_id: 1274, season_number: 5, episode_number: 11, name: 'Static', air_date: '2005-08-14', runtime: 53 },
      { show_id: 1274, season_number: 5, episode_number: 12, name: "Everyone's Waiting", air_date: '2005-08-21', runtime: 72 },
    ],
  });
  const target = { ...sfuBase, season: 5, episode: 12 };
  const http = createHttp({ fetchImpl: fixtureFetch({ [url]: { json: payload() } }) });
  try {
    const details = await resolveSeasonDetails(http, target, 'test');
    assert.equal(details.seasonReleaseYear, 2005);
    assert.equal(details.episodeAirYear, 2005);
    assert.equal(details.runtimeMinutes, 72);
    assert.equal(details.episodeTitle, "Everyone's Waiting");
    assert.equal(details.seasonEpisodes.length, 2);
  } finally { http.close(); }

  const bad = payload();
  bad.episodes[1].show_id = 9999;
  const http2 = createHttp({ fetchImpl: fixtureFetch({ [url]: { json: bad } }) });
  try { assert.equal(await resolveSeasonDetails(http2, target, 'test'), null); } finally { http2.close(); }
});

test('Archive TV: yılsız/IMDb’siz seri kaydı TMDB bölüm adı+yıl ve sezon listesiyle doğrulanır; 5. sezon ve önekli adlar çalışır', async () => {
  const files = [
    { name: 'Six Feet Under - S01E01 - Pilot (June 3, 2001).mkv', size: '512000000', length: '3763.4', height: '476' },
    { name: 'Six Feet Under - S01E01 - Pilot (June 3, 2001).mp4', size: '365000000', length: '3763.4', height: '476' },
    { name: 'Six Feet Under - S01E02 - The Will (June 10, 2001).mp4', size: '301000000', length: '3111.5', height: '476' },
    { name: "Six Feet Under - S05E12 - Everyone's Waiting (August 21, 2005).mp4", size: '405000000', length: '4126.1', height: '336' },
  ];
  const s1Season = {
    seasonReleaseYear: 2001, episodeAirYear: 2001, runtimeMinutes: 63, episodeTitle: 'Pilot',
    seasonEpisodes: [
      { number: 1, name: 'Pilot', airYear: 2001 },
      { number: 2, name: 'The Will', airYear: 2001 },
    ],
  };
  const s5Season = {
    seasonReleaseYear: 2005, episodeAirYear: 2005, runtimeMinutes: 72, episodeTitle: "Everyone's Waiting",
    seasonEpisodes: [{ number: 12, name: "Everyone's Waiting", airYear: 2005 }],
  };
  const fixture = {
    [archiveTvQuery(sfuBase)]: { json: { response: { docs: [{ identifier: 'sfu-pack', title: 'Six Feet Under' }] } } },
    'https://archive.org/metadata/sfu-pack': { json: { metadata: { title: 'Six Feet Under' }, files } },
  };
  const http = createHttp({ fetchImpl: fixtureFetch(fixture) });
  try {
    // Without loadSeason, yearless/IMDb-less TV item must stay rejected.
    assert.deepEqual(await scanArchive(http, sfuBase), []);

    // S01E01 ("Pilot" + 2001 air year + season roster) returns both small MP4 and MKV.
    const s1 = await scanArchive(http, sfuBase, { loadSeason: async () => s1Season });
    assert.equal(s1.length, 2);
    assert.equal(s1[0].releaseYearBasis, 'exact-tmdb-episode');
    assert.equal(s1[0].identity.runtimeMinutes, 63);
    assert.equal(s1[0].identity.runtimeBasis, 'episode');
    fixture[s1[0].url] = { body: videoBody(3763), mime: 'video/mp4' };
    const probed = await probe(http, s1[0]);
    assert.ok(probed);
    assert.equal(probed.downloadable, true);

    // S05E12 (2005 air year != 2001 series year) binds cleanly using episodeAirYear + title + 72 min runtime.
    const s5Target = { ...sfuBase, season: 5, episode: 12 };
    fixture[archiveTvQuery(s5Target)] = fixture[archiveTvQuery(sfuBase)];
    const s5 = await scanArchive(http, s5Target, { loadSeason: async () => s5Season });
    assert.equal(s5.length, 1);
    assert.match(s5[0].filename, /S05E12/);
    assert.equal(s5[0].identity.runtimeMinutes, 72);
  } finally { http.close(); }
});

test('Archive TV: tam başlık kaydında .S01E01.<BölümAdı> dosyası kabul edilir; başka dizi ön eki ve yanlış remake elenir', async () => {
  // Chernobyl (.S01E01.1.23.45.1080.mp4)
  const chernobyl = { tmdbId: 87108, type: 'tv', originalTitle: 'Chernobyl', year: 2019, imdbId: 'tt7366338', season: 1, episode: 1, runtimeMinutes: 60 };
  const chFiles = [
    { name: '.S01E01.1.23.45.1080.mp4', size: '361000000', length: '3611' },
    { name: 'OtherShow.S01E01.1.23.45.1080.mp4', size: '361000000', length: '3611' },
  ];
  const chProof = tvEpisodeProof(chFiles, chernobyl, { seasonReleaseYear: 2019, episodeAirYear: 2019, runtimeMinutes: 59, episodeTitle: '1:23:45', seasonEpisodes: [] }, 'chernobyl', true);
  assert.equal(chProof.matchedFiles.length, 1);
  assert.equal(chProof.matchedFiles[0].name, '.S01E01.1.23.45.1080.mp4');

  // Remake protection: The Office US (2005) vs The Office UK (2001)
  const officeFiles = [{ name: 'The.Office.S01E02.Diversity.Day.mp4', size: '133000000', length: '1279' }];
  const officeUS = { tmdbId: 2316, type: 'tv', originalTitle: 'The Office', year: 2005, season: 1, episode: 2, runtimeMinutes: 22 };
  const officeUK = { tmdbId: 2996, type: 'tv', originalTitle: 'The Office', year: 2001, season: 1, episode: 2, runtimeMinutes: 29 };
  assert.equal(tvEpisodeProof(officeFiles, officeUS, { seasonReleaseYear: 2005, episodeAirYear: 2005, runtimeMinutes: 22, episodeTitle: 'Diversity Day', seasonEpisodes: [] }, 'the office', false).matchedFiles.length, 1);
  assert.equal(tvEpisodeProof(officeFiles, officeUK, { seasonReleaseYear: 2001, episodeAirYear: 2001, runtimeMinutes: 29, episodeTitle: 'Work Experience', seasonEpisodes: [] }, 'the office', false).matchedFiles.length, 0);

  // Conflicting year in filename must be rejected even if episode title matches
  const badYear = [{ name: 'The.Office.2001.S01E02.Diversity.Day.mp4', size: '133000000', length: '1279' }];
  assert.equal(tvEpisodeProof(badYear, officeUS, { seasonReleaseYear: 2005, episodeAirYear: 2005, runtimeMinutes: 22, episodeTitle: 'Diversity Day', seasonEpisodes: [] }, 'the office', false).matchedFiles.length, 0);

  // Bare generic "Pilot" with no air year and no sibling episodes must be rejected
  const barePilot = [{ name: 'The.Office.S01E01.Pilot.mp4', size: '133000000', length: '1279' }];
  assert.equal(tvEpisodeProof(barePilot, { ...officeUS, episode: 1 }, { seasonReleaseYear: 2005, episodeAirYear: 2005, runtimeMinutes: 22, episodeTitle: 'Pilot', seasonEpisodes: [{ number: 1, name: 'Pilot', airYear: 2005 }] }, 'the office', true).matchedFiles.length, 0);
});
