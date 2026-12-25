'use strict';
const { inspectContainer, mp4TailInfo, mp4MetadataOffset, mp4MetadataInfo, mp4NextTrackOffset, mp4TrackAt, mp4PaddedHead, mp4LeadingBoxes, ascii } = require('./containers.cjs');
const { opensubtitlesHash } = require('./hash.cjs');
const { inspectHls } = require('./hls.cjs');
const { languageCode } = require('./languages.cjs');
function sameFile(first, second) {
  return first && second && first.total === second.total && (first.url === second.url ||
    (first.etag && !first.etag.startsWith('W/') && first.etag === second.etag));
}
function nativeExtension(url) {
  // DownloadsRepository strips query/fragment before taking the final suffix.
  // A query ending in .mkv cannot fix an otherwise extensionless Matroska URL.
  const suffix=String(url||'').split(/[?#]/)[0].split('.').pop().toLowerCase().trim();
  return /^[a-z0-9]{2,5}$/.test(suffix)?suffix:'mp4';
}

async function probeOne(http, candidate, includeHls = false, hashEnabled = false, options = {}) {
  const path = candidate.url.split(/[?#]/)[0].toLowerCase();
  if (/\.(mpd|torrent|zip|rar|exe)$/.test(path)) return null;
  const hlsUrl = /\.m3u8(?:$|[?#])/i.test(candidate.url);
  if (hlsUrl && !includeHls) return null;
  if (hlsUrl) {
    // VixSrc and CizgiMax already fetched (and CizgiMax checked) this exact master.
    const cached = ['VixSrc', 'CizgiMax'].includes(candidate.source) && candidate.hlsMaster;
    const playlist = cached && cached.url === candidate.url && typeof cached.text === 'string' ? cached : await http.text(candidate.url, { headers: candidate.headers });
    // Long signed segment names can make a valid feature playlist >128 KiB.
    // Still bounded by http.text and below the native bridge's body limit.
    if (!playlist || playlist.text.length > 700000 || !/\.m3u8(?:$|[?#])/i.test(playlist.url)) return null;
    const text = playlist.text.replace(/^\uFEFF/, '').trimStart();
    if (!text.startsWith('#EXTM3U') || !/#EXT-X-(STREAM-INF|TARGETDURATION):/.test(text)) return null;
    return inspectHls(http, text, playlist.url, candidate, { detailed: options.detailedHls });
  }
  // The range GET already supplies type, size and actual container bytes.
  // A separate HEAD adds a native job and may reject valid signed GET links.
  // Every GET still enforces permissions, ranges, bounded bodies and format.
  // YourUpload performs an extra public CDN redirect. Allow that hop within
  // the existing search deadline; all other sources keep their normal limit.
  let dataUrl = candidate.url;
  const supplemental = ['AniMOM','SeiCode'].includes(candidate.source);
  const bytes = (start, end, timeoutMs) => http.bytes(dataUrl, candidate.headers, start, end,
    supplemental ? { timeoutMs: timeoutMs || (candidate.source==='AniMOM'?7000:4500) } : {});
  const sample = await bytes();
  if (!sample) return null;
  // Read the rest from the exact server that returned the first bytes. A
  // rotating redirect can otherwise send each range to a different replica.
  // This is also the URL we already return for playback/download.
  dataUrl = sample.url;
  const textPrefix = ascii(sample.bytes, 0, Math.min(sample.bytes.length, 2048)).replace(/^\u00ef\u00bb\u00bf/, '').trimStart();
  if (textPrefix.startsWith('#EXTM3U')) {
    // Nuvio's download filter relies on the URL extension. Never expose an
    // extensionless HLS URL that its download UI would mistake for an MP4.
    if (!includeHls || !/\.m3u8(?:$|[?#])/i.test(sample.url) || !/#EXT-X-(STREAM-INF|TARGETDURATION):/.test(textPrefix)) return null;
    return inspectHls(http, textPrefix, sample.url, candidate, { detailed: options.detailedHls });
  }
  let info = inspectContainer(sample.bytes);
  // Opt-in only (CizgiMax): ftyp + padding that runs past the first range.
  // It is kept only if the moov found later has a video track with pixels
  // and a duration; padding alone never becomes a row.
  const paddedHead = !info && candidate.followMp4Boxes === true && mp4PaddedHead(sample.bytes, sample.total);
  if (paddedHead) info = { container: 'mp4', dimensions: null };
  if (!info) return null;
  const expectedDuration = candidate.identity?.runtimeMinutes * 60;
  if (/mpegurl|dash\+xml/.test(sample.mime) || /\.m3u8(?:$|[?#])/i.test(sample.url)) return null;
  const outputUrl = candidate.downloadAlias && nativeExtension(candidate.downloadAlias)===info.container ? candidate.downloadAlias : sample.url;
  // Nuvio writes an extensionless URL with a .mp4 name, but its MPV player
  // detects the real container. Only an explicit, verified source may opt in;
  // keep the actual MKV type and never reinterpret HLS/HTML as a media file.
  const containerSniffing = candidate.allowExtensionlessMkv === true && info.container === 'mkv' &&
    nativeExtension(outputUrl)==='mp4' && !new URL(outputUrl).pathname.split('/').pop().includes('.') &&
    candidate.expectedContainer==='mkv' && candidate.expectedSize===sample.total;
  if (nativeExtension(outputUrl)!==info.container && !containerSniffing) return null;
  if ((candidate.expectedSize && candidate.expectedSize!==sample.total) || (candidate.expectedContainer && candidate.expectedContainer!==info.container)) return null;
  // Do not save MP4 data as .mkv or Matroska data as .mp4 in Nuvio downloads.
  const sampleExtension=nativeExtension(sample.url);
  if (info.container === 'mp4' && sampleExtension==='mkv') return null;
  if (info.container === 'mkv' && /\.mp4$/i.test(sample.url.split(/[?#]/)[0])) return null;
  let tailSample = null;
  let optionalMetadataFailed = false;
  let moovChunk = { bytes: sample.bytes, base: 0 };
  if (info.container === 'mp4' && (!info.dimensions || candidate.requireDuration && !info.duration) && !http.expired()) {
    // Only declared top-level box ends are followed. One jump by default. The
    // opt-in walk allows a second one (padding -> mdat -> moov) and skips
    // complete small boxes in front of moov inside the range (Gravity Falls:
    // a 138-byte mdat before moov). Every range must come from the same file.
    const walk = candidate.followMp4Boxes === true;
    let offset = mp4MetadataOffset(sample.bytes, sample.total);
    for (let hop = 0; offset !== null && hop < (walk ? 2 : 1); hop++) {
      if (hop && http.expired()) break;
      const metadata = await bytes(offset, Math.min(sample.total - 1, offset + 262143),3000);
      if (supplemental && !metadata) optionalMetadataFailed = true;
      if (!sameFile(sample, metadata)) break;
      // Reuse metadata read as tailSample for OpenSubtitles hash when it already reaches EOF.
      if (offset + metadata.bytes.length === sample.total && metadata.bytes.length >= 65536) tailSample = metadata;
      const lead = walk ? mp4LeadingBoxes(metadata.bytes) : 0;
      const chunk = lead ? metadata.bytes.subarray(lead) : metadata.bytes;
      moovChunk = { bytes: chunk, base: offset + lead };
      const extra = mp4MetadataInfo(chunk, sample.total - offset - lead);
      if (extra?.invalidVideo) return null;
      if (extra) {
        if (extra.dimensions) info.dimensions = extra.dimensions;
        if (extra.duration && !info.duration) info.duration = extra.duration;
        if (extra.fps && !info.fps) info.fps = extra.fps;
        if (extra.audioLanguages?.length && !info.audioLanguages?.length) info.audioLanguages = extra.audioLanguages;
        break;
      }
      const next = walk ? mp4MetadataOffset(metadata.bytes, sample.total - offset) : null;
      offset = next === null ? null : offset + next;
    }
  }
  if ((!info.dimensions || (candidate.requireDuration && !info.duration)) && !optionalMetadataFailed && info.container === 'mp4' && sample.total > sample.bytes.length && !http.expired()) {
    const start = Math.max(sample.bytes.length, sample.total - 262144);
    const tail = await bytes(start, sample.total - 1,3000);
    tailSample = tail;
    if (supplemental && !tail) optionalMetadataFailed = true;
    if (sameFile(sample, tail)) {
      const extra = mp4TailInfo(tail.bytes);
      if (extra?.invalidVideo) return null;
      if (extra?.dimensions && !info.dimensions) info.dimensions = extra.dimensions;
      if (extra?.duration && !info.duration) info.duration = extra.duration;
      if (extra?.fps && !info.fps) info.fps = extra.fps;
      if (extra?.audioLanguages?.length && !info.audioLanguages?.length) info.audioLanguages = extra.audioLanguages;
    }
  }
  // Opt-in only: up to two 64 KiB reads at declared trak boundaries. The
  // audio trak's own mdhd is the evidence; a source's dub label is not.
  if (candidate.readAudioTracks === true && info.container === 'mp4' && !info.audioLanguages?.length && !optionalMetadataFailed) {
    let next = mp4NextTrackOffset(moovChunk.bytes, moovChunk.base);
    const found = [];
    for (let reads = 0; next && reads < 2 && next.offset + 8 <= next.moovEnd && next.offset < sample.total && !http.expired(); reads++) {
      const part = await bytes(next.offset, Math.min(sample.total - 1, next.offset + 65535), 3000);
      if (!sameFile(sample, part)) break;
      const track = mp4TrackAt(part.bytes);
      if (!track || !(track.size >= 8)) break;
      if (track.kind === 'soun' && track.language && !found.includes(track.language)) found.push(track.language);
      next = { offset: next.offset + track.size, moovEnd: next.moovEnd };
    }
    if (found.length) info.audioLanguages = found;
  }
  if (paddedHead && !(info.dimensions && info.duration)) return null;
  if (candidate.requireDuration && !info.duration) return null;
  if (candidate.requireVideoDimensions && !info.dimensions) return null;
  if (Array.isArray(candidate.requireAudioAny) && !candidate.requireAudioAny.some(code=>(info.audioLanguages||[]).map(languageCode).includes(code))) return null;
  const audioLanguages=(info.audioLanguages||[]).map(languageCode).filter(Boolean);
  if(candidate.rejectHindiOnly===true&&audioLanguages.length&&audioLanguages.every(code=>code==='hi')){options.onUnwantedAudio?.();return null;}
  // A TV target's runtime is normally the show's usual episode length (TMDB
  // episode_run_time). A pilot or finale can differ from it by more than 10%
  // (a 58-min pilot against a 47-min show value was rejected in a live run with
  // a fixture value), so the strict window needs the episode's own runtime; a
  // show-level value only gets the wide window. A source whose strict window
  // backs a weaker binding (Archive aliases, Waploaded) keeps it with a
  // show-level value through strictShowRuntime.
  const strict = candidate.durationTolerance === 0.1 && (candidate.identity?.type !== 'tv' || candidate.identity?.runtimeBasis === 'episode' || candidate.strictShowRuntime === true);
  const durationTolerance = strict ? { low: 0.9, high: 1.1 } : { low: 0.7, high: 1.35 };
  if (info.duration && expectedDuration > 0 && (info.duration < expectedDuration * durationTolerance.low || info.duration > expectedDuration * durationTolerance.high)) return null;
  let videoHash = null;
  if ((hashEnabled || candidate.expectedFile) && !optionalMetadataFailed && sample.total >= 131072 && !http.expired()) {
    if (!tailSample || tailSample.bytes.length < 65536) tailSample = await bytes(sample.total - 65536, sample.total - 1,3000);
    if (sameFile(sample, tailSample)) videoHash = opensubtitlesHash(sample.bytes, tailSample.bytes, sample.total);
  }
  const pinned = candidate.expectedFile;
  if (pinned && (sample.total !== pinned.size || !videoHash || videoHash !== pinned.hash ||
    info.dimensions?.width !== pinned.width || info.dimensions?.height !== pinned.height ||
    !info.duration || Math.abs(info.duration - pinned.duration) > 0.5)) return null;
  return { ...info, url: outputUrl, size: sample.total, videoHash, downloadable: true,
    ...(containerSniffing ? {nativeStoredExtension:'mp4',containerSniffing:true} : {}) };
}
async function probe(http, candidate, includeHls = false, hashEnabled = false, options = {}) {
  let unwantedAudio=false;
  const attemptOptions={...options,onUnwantedAudio:()=>{unwantedAudio=true;options.onUnwantedAudio?.();}};
  const canUseReplicas = ['Internet Archive','FzTvSeries','FzMovies'].includes(candidate.source) && !Object.keys(candidate.headers || {}).some(k => /^(authorization|cookie)$/i.test(k));
  // FzTvSeries/FzMovies list the same file on sibling servers of one domain;
  // one of them may present a bad certificate (20 and 25 Nov, this PC).
  const parentDomain = host => host.split('.').slice(1).join('.');
  const replicas = canUseReplicas && Array.isArray(candidate.alternateUrls) ? candidate.alternateUrls.filter(url => {
    try { const u=new URL(url),original=new URL(candidate.url);
      const sameHostFamily = candidate.source === 'Internet Archive' ? /^[a-z]{2}\d{4,8}\.(?:us|eu|ca)\.archive\.org$/.test(u.hostname) :
        u.hostname !== original.hostname && parentDomain(u.hostname).includes('.') && parentDomain(u.hostname) === parentDomain(original.hostname);
      return u.protocol==='https:' && sameHostFamily && u.pathname===original.pathname && u.search===original.search; } catch { return false; }
  }).slice(0,candidate.source==='FzMovies'?2:1) : [];
  // The official YourUpload redirect (AniMOM) and Goojara's public wootly
  // /source redirect pick a CDN node per request. Some nodes may be
  // unreachable from one network while the next request lands on another
  // (wootly, 20 Nov, this PC: connect timeout / refused on some nodes).
  const rotating = ['AniMOM','Goojara'].includes(candidate.source);
  const replicaUrls = [...new Set([candidate.url,...replicas])];
  // Prefer sibling replica hosts that have not already failed a transport error
  // in this search (e.g. FzMovies Server A TLS failure on file 1 -> start with
  // Server B on file 2), while keeping failed hosts as a last fallback.
  const orderedReplicas = http.hostFailed ? [...replicaUrls.filter(u => !http.hostFailed(u)), ...replicaUrls.filter(u => http.hostFailed(u))] : replicaUrls;
  const attempts = rotating ? [candidate.url,candidate.url] : orderedReplicas;
  for (const [index,url] of attempts.entries()) {
    if (http.expired()) return null;
    const video = await probeOne(http, { ...candidate, url }, includeHls, hashEnabled, attemptOptions);
    if (video) return video;
    if(unwantedAudio)return null;
    if ([401,403,429].includes(http.failureFor?.(url)?.status)) return null;
    // Refresh a rotating redirect once only after a network failure (for
    // Goojara, only an immediate transport error — never a silent hang timeout
    // that stays stuck natively on iOS), within the same deadline and quota.
    const failure = http.failureFor?.(url);
    if (rotating && index === 0 && (failure?.reason !== 'timeout_or_network' || (candidate.source === 'Goojara' && failure?.network !== true))) return null;
  }
  return null;
}
module.exports = { probe };
