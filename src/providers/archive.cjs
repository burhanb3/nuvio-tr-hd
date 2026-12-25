'use strict';
const { safeUrl, normalizeTitle, mapLimit } = require('../util.cjs');
const { filenameIdentity } = require('./directory.cjs');
const { verifiedArchiveRecords, verifiedMetadataFile } = require('./archive-verified.cjs');
const { matchesEpisode } = require('../matching.cjs');
const { subtitleLanguage } = require('../subtitles.cjs');

function archiveNames(target,titles=[]){
  const original=normalizeTitle(target.originalTitle),names=[...new Set([target.originalTitle,...(target.searchTitles||[]),...titles].map(normalizeTitle).filter(Boolean))].slice(0,8);
  if(target.type!=='movie')return [original];
  // Some release headings contain both official names, for example the
  // localized title followed by the original. Neither half may be guessed.
  return [...new Set([...names,...names.filter(n=>n!==original).flatMap(n=>[n+' '+original,original+' '+n])])].sort((a,b)=>b.length-a.length);
}
function bilingualHint(value,target){
  if(target.type!=='movie')return false;
  const title=' '+normalizeTitle(value)+' ',original=' '+normalizeTitle(target.originalTitle)+' ',at=title.indexOf(original);
  if(at<0||at>200)return false;
  const tail=title.slice(at+original.length),yearAt=tail.indexOf(' '+target.year+' ');
  return at>0&&tail.startsWith(target.year+' ')||at===0&&yearAt>0&&yearAt<121;
}
function bilingualFileNames(files,target){
  if(target.type!=='movie')return [];
  const original=normalizeTitle(target.originalTitle),out=[];
  for(const file of files.slice(0,200)){
    if(typeof file?.name!=='string'||file.private==='true'||!/\.(mkv|mp4)$/i.test(file.name))continue;
    const parts=file.name.split('/').pop().split(/\s+[-–—]\s+/);
    if(parts.length!==2)continue;
    const originalFirst=normalizeTitle(parts[0])===original;
    const localized=originalFirst?parts[1].match(/^(.{1,120}?)\s*\(\s*(\d{4})\s*\)/):null;
    const prefix=originalFirst?localized?.[1]:parts[0];
    if(!prefix||prefix.length>120||/[\r\n\x00-\x1f]/.test(prefix)||
      /\b(?:19|20)\d{2}\b|\b(?:collection|anthology|trailer|review|documentary|sample|workprints?|fanedit|fan edit|recap|commentary|interview)\b/.test(normalizeTitle(prefix))||
      (originalFirst?Number(localized[2])!==target.year:!filenameIdentity(parts[1],target)))continue;
    // The prefix is a release label, not a newly asserted TMDB translation.
    // Accept only the combined heading; every video must still supply the
    // exact original title/year and pass the real duration/container probe.
    const name=originalFirst?original+' '+normalizeTitle(prefix):normalizeTitle(prefix)+' '+original;
    if(!out.includes(name))out.push(name);if(out.length===4)break;
  }
  return out;
}
function titleBinding(value,target,names){
  const full=normalizeTitle(value),actual=normalizeTitle(String(value).replace(/\s*\(\s*\d{4}\s*\)\s*$/,''));
  const name=names.find(n=>actual===n||actual.startsWith(n+' ')),suffix=name&&actual.startsWith(name+' ')?actual.slice(name.length+1):'';
  const release=suffix&&new RegExp(`^(?:${target.year}|1080p|720p|2160p|remastered|restored)\\b`).test(suffix)&&
    !/\b(trailer|commercial|review|opening|teaser|documentary)\b/.test(suffix);
  const titleYear=!!name&&(full===name+' '+target.year||full.startsWith(name+' '+target.year+' '));
  const languageRelease=!!name&&/^(?:turkce dublaj|turkish dubbed|dual audio|tr eng dual|dual tr eng)$/.test(suffix);
  return {actual,name,suffix,release,titleYear,languageRelease,exact:!!name&&actual===name,localized:!!name&&name!==normalizeTitle(target.originalTitle)};
}

function archiveSearchNames(target){
  // Both values come from the same canonical TMDB record, not source labels.
  // Keep TV on its original series title and keep the same two search jobs.
  const out=[],seen=new Set();
  for(const value of[target.originalTitle,...(target.type==='movie'?(target.searchTitles||[]):[])]){
    if(typeof value!=='string'||!value.trim())continue;
    const title=value.replace(/["\\]/g,' ').trim(),key=normalizeTitle(title);
    if(key&&!seen.has(key)){seen.add(key);out.push(title);}if(out.length===2)break;
  }
  return out;
}
function archiveQuery(target, preferHd = false, titleYear = target.type === 'movie' || !preferHd) {
  const titles=archiveSearchNames(target),title=titles[0];
  const exclusions = ['sample','trailer','featurette','review','podcast','commercial','teaser']
    .filter(word => !titles.some(t=>normalizeTitle(t).split(' ').includes(word)));
  const titleSearch=titles.length>1?'('+titles.map(t=>`title:"${t}"`).join(' OR ')+')':`title:"${title}"`;
  // Prefix wildcards stay bounded by the full canonical name/year. Leading
  // wildcards cause slow catalogue scans and are deliberately not used.
  const identifierPrefixes=target.type==='movie'?titles.map(normalizeTitle).filter(t=>/^[a-z0-9 ]+$/.test(t))
    .flatMap(t=>['.','-'].map(separator=>'identifier:'+t.replace(/ /g,separator)+separator+target.year+'*')):[];
  const hd='(title:(1080p OR 720p OR 2160p OR remastered) OR description:1080p)';
  const binding = target.type === 'tv' && preferHd && /^tt\d+$/.test(target.imdbId || '') ? `(title:"${title}" AND imdb_id:${target.imdbId})` :
    titleSearch+' AND ' + (preferHd&&target.type==='movie'?`(((year:${target.year} OR title:${target.year}) AND ${hd})${identifierPrefixes.length?' OR ('+identifierPrefixes.join(' OR ')+')':''})`:
      titleYear ? `(year:${target.year} OR title:${target.year})` : `year:${target.year}`);
  const q = `mediatype:movies AND ${binding}` +
    (titleYear && exclusions.length ? ` AND NOT title:(${exclusions.join(' OR ')})` : '');
  return `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=year&rows=12&sort[]=downloads%20desc&output=json`;
}
const GENERIC_EPISODE_TITLE = /^(?:pilot|episode \d+|part \d+|chapter \d+|premiere|finale|untitled)$/i;
const SERIES_SUFFIX = /^(?:season|sezon|s ?\d|complete|all seasons|\d{1,2}x ?\d)\b/;
function archiveTvQuery(target) {
  const titles = archiveSearchNames(target), title = titles[0];
  const exclusions = ['sample','trailer','featurette','review','podcast','commercial','teaser']
    .filter(word => !titles.some(t => normalizeTitle(t).split(' ').includes(word)));
  const q = `mediatype:movies AND title:"${title}"` +
    (exclusions.length ? ` AND NOT title:(${exclusions.join(' OR ')})` : '');
  return `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=year&rows=12&sort[]=downloads%20desc&output=json`;
}
function episodeTitleMatches(filename, epTitle) {
  const normEp = normalizeTitle(epTitle);
  if (!normEp) return false;
  const base = normalizeTitle(String(filename || '').split('/').pop().replace(/\.(?:mp4|mkv)$/i, ''));
  return (' ' + base + ' ').includes(' ' + normEp + ' ');
}
function isSpecificEpisodeTitle(epTitle) {
  const norm = normalizeTitle(epTitle);
  return !!norm && !GENERIC_EPISODE_TITLE.test(norm) && (norm.length >= 6 || norm.split(' ').length >= 2);
}
function tvFileMatchesShow(filename, expectedTitle, exactItemTitle) {
  const base = normalizeTitle(String(filename || '').split('/').pop());
  if (base.startsWith(expectedTitle + ' ')) return true;
  return exactItemTitle && /^(?:s\d{1,3} ?e\d{1,3}|\d{1,2}x\d{1,3})\b/.test(base);
}
function tvEpisodeProof(files, target, seasonInfo, expectedTitle, exactItemTitle) {
  if (!seasonInfo || typeof seasonInfo !== 'object') return { matchedFiles: [], rosterMatches: 0 };
  const allowedYears = [target.year, seasonInfo.seasonReleaseYear, seasonInfo.episodeAirYear].filter(y => Number.isInteger(y) && y >= 1900);
  const videoFiles = files.filter(f => /\.(mp4|mkv)$/i.test(f.name) &&
    !/\b(sample|trailer|commercial|teaser)\b/.test(normalizeTitle(f.name).replace(expectedTitle, '')) &&
    tvFileMatchesShow(f.name, expectedTitle, exactItemTitle));
  const noBadYear = name => {
    const years = normalizeTitle(String(name).split('/').pop()).match(/\b(?:19|20)\d{2}\b/g);
    return !years || years.every(y => allowedYears.includes(Number(y)));
  };
  let rosterMatches = 0;
  for (const ep of Array.isArray(seasonInfo.seasonEpisodes) ? seasonInfo.seasonEpisodes : []) {
    const norm = normalizeTitle(ep?.name);
    if (!norm || norm.length < 4 || /^(?:episode \d+|part \d+|chapter \d+|untitled)$/i.test(norm)) continue;
    if (videoFiles.some(f => matchesEpisode(f.name, { season: target.season, episode: ep.number }) && noBadYear(f.name) && episodeTitleMatches(f.name, ep.name)))
      rosterMatches++;
  }
  const matchedFiles = videoFiles.filter(f => {
    if (!matchesEpisode(f.name, target) || !noBadYear(f.name)) return false;
    const base = normalizeTitle(f.name.split('/').pop());
    const hasAirYear = Number.isInteger(seasonInfo.episodeAirYear) && (' ' + base + ' ').includes(' ' + seasonInfo.episodeAirYear + ' ');
    const hasEpTitle = !!seasonInfo.episodeTitle && episodeTitleMatches(f.name, seasonInfo.episodeTitle);
    return (hasEpTitle && (isSpecificEpisodeTitle(seasonInfo.episodeTitle) || hasAirYear)) || rosterMatches >= 2;
  });
  return { matchedFiles, rosterMatches };
}
async function scanArchive(http, target, options = {}) {
  // General TV search requires an exact episode plus independent series
  // title/year, explicit IMDb, or canonical TMDB episode/roster proof.
  const verifiedRecords = verifiedArchiveRecords(target);
  const expected = normalizeTitle(target.originalTitle);
  const aliasLookup=archiveSearchNames(target).some(name=>normalizeTitle(name)!==expected);
  let names=archiveNames(target),titleJob,seasonJob;
  async function localizedNames(){
    if(!titleJob)titleJob=Promise.resolve().then(()=>options.loadTitles?options.loadTitles():[]).catch(()=>[]);
    const titles=await titleJob;names=archiveNames(target,Array.isArray(titles)?titles:[]);return names;
  }
  function loadSeason(){
    if(!seasonJob)seasonJob=Promise.resolve().then(()=>options.loadSeason?options.loadSeason():null).catch(()=>null);
    return seasonJob;
  }
  const searchUrls = [archiveQuery(target, true), archiveQuery(target),
    ...(target.type === 'tv' && typeof options.loadSeason === 'function' ? [archiveTvQuery(target)] : [])];
  const searches = Promise.all(searchUrls.map(url => http.json(url, { timeoutMs: 4500 })));
  // Existing exact repairs are checked while the general search is in flight.
  // A stalled search must not delay a known file's own metadata/probe work.
  const pinnedWork = mapLimit(verifiedRecords.map(r=>({identifier:r.item})),2,loadDoc);
  const results = await searches;
  const priority = doc => {
    if (!doc.title) return 1; // Older/custom search fixtures may omit this field.
    const title = normalizeTitle(String(doc.title));
    if (names.some(name=>title===name+' '+target.year||title.startsWith(name+' '+target.year+' '))) return 3;
    if (names.some(name=>title===name||new RegExp(`^(?:1080p|720p|2160p|remastered|restored)\\b`).test(title.startsWith(name+' ')?title.slice(name.length+1):''))) return 2;
    if(target.type==='movie'&&titleBinding(doc.title,target,names).languageRelease)return 1;
    if (target.type === 'tv' && title.startsWith(expected+' ') && SERIES_SUFFIX.test(title.slice(expected.length+1))) return 1;
    if(bilingualHint(doc.title,target))return 1; // Lookup hint; metadata and exact file identity must still bind.
    return 0;
  };
  const docs = [...new Map(results.flatMap(r => Array.isArray(r?.response?.docs) ? r.response.docs : []).map(d => [d.identifier, d])).values()]
    .filter(d=>!verifiedRecords.some(r=>r.item===d.identifier))
    .filter(d => priority(d) > 0 && !/\b(sample|trailer|featurette|review|podcast|commercial|teaser)\b/.test(names.reduce((text,name)=>text.replace(name,''),normalizeTitle(d.title||''))))
    .sort((a,b) => priority(b) - priority(a));
  const groups = await mapLimit(docs.slice(0, Math.max(0,(options.onCandidates ? 12 : 8)-verifiedRecords.length)),3,loadDoc);
  const pinned = await pinnedWork;
  return [...pinned,...groups].flat().filter(x=>x.url);
  async function loadDoc(doc) {
    if (typeof doc.identifier !== 'string' || !/^[\w.-]+$/.test(doc.identifier)) return [];
    const data = await http.json(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`, { timeoutMs: 4500 });
    const meta = data?.metadata;
    if (!meta || !Array.isArray(data.files) || meta.is_dark || meta.access_restricted === 'true') return [];
    const verifiedRecord = verifiedRecords.find(r => r.item === doc.identifier);
    const pinnedFiles = data.files.filter(f => verifiedMetadataFile(verifiedRecord,f));
    const pinnedItem = pinnedFiles.length > 0;
    if (verifiedRecord && !pinnedItem) return [];
    const rawTitle = String(meta.original_title || meta.title || '');
    const explicitYear = Number(String(meta.year || '').slice(0, 4));
    const datedYear = Number(String(meta.date || '').slice(0, 4));
    if (explicitYear && explicitYear !== target.year) return [];
    if (meta.tmdb_id != null && Number(meta.tmdb_id) !== target.tmdbId) return [];
    if (meta.imdb_id && target.imdbId) {
      const ids = String(meta.imdb_id).match(/tt\d+/g) || [];
      if (!ids.length || ids.some(id => id !== target.imdbId)) return [];
    }
    const fileNames=bilingualHint(rawTitle,target)?bilingualFileNames(data.files,target):[];
    const localNames=[...new Set([...names,...fileNames])].sort((a,b)=>b.length-a.length);
    let binding=titleBinding(rawTitle,target,localNames);
    if(!pinnedItem&&!binding.exact&&!binding.release&&!binding.titleYear&&bilingualHint(rawTitle,target)&&options.loadTitles)
      binding=titleBinding(rawTitle,target,[...await localizedNames(),...fileNames].sort((a,b)=>b.length-a.length));
    const fileIdentityNames=[...new Set([...names,...fileNames])];
    const actualTitle=binding.actual,expectedTitle=normalizeTitle(target.originalTitle),releaseSuffix=binding.suffix;
    // A missing release-year field is not an upload-year match. This fallback
    // needs an exact canonical name/year in BOTH identifier and each filename,
    // a plain canonical/language-only heading and an actual feature duration.
    const identifierYearBound=target.type==='movie'&&!explicitYear&&datedYear!==target.year&&
      (binding.exact||binding.languageRelease)&&target.runtimeMinutes>0&&
      fileIdentityNames.some(name=>filenameIdentity(doc.identifier+'.mkv',{...target,originalTitle:name}))&&
      !(normalizeTitle(doc.identifier).match(/\b(?:19|20)\d{2}\b/g)||[]).some(year=>Number(year)!==target.year);
    const yearFromTitle = !explicitYear && datedYear !== target.year && binding.titleYear;
    const seriesImdbBound = target.type === 'tv' && target.imdbId && String(meta.imdb_id || '').trim() === target.imdbId;
    const exactItemTitle = actualTitle === expectedTitle;
    const seriesTitle = target.type === 'tv' && (exactItemTitle || actualTitle.startsWith(expectedTitle+' ') && SERIES_SUFFIX.test(releaseSuffix));
    const files = data.files.filter(f => typeof f.name === 'string' && f.private !== 'true');
    let seasonInfo = null, episodeProof = null, seriesEpisodeBound = false;
    if (!pinnedItem && target.type === 'tv' && seriesTitle && !seriesImdbBound && !explicitYear && datedYear !== target.year && !yearFromTitle &&
      !(datedYear > 0 && datedYear < target.year) && typeof options.loadSeason === 'function' &&
      files.some(f => /\.(mp4|mkv)$/i.test(f.name) && matchesEpisode(f.name, target) && tvFileMatchesShow(f.name, expectedTitle, exactItemTitle))) {
      seasonInfo = await loadSeason();
      episodeProof = tvEpisodeProof(files, target, seasonInfo, expectedTitle, exactItemTitle);
      seriesEpisodeBound = episodeProof.matchedFiles.length > 0;
    }
    if (!pinnedItem && yearFromTitle && !(target.runtimeMinutes > 0)) return [];
    if (!pinnedItem && (yearFromTitle||identifierYearBound) && datedYear > 0 && datedYear < target.year) return [];
    if (!pinnedItem && ((!binding.exact && !binding.release && !binding.titleYear && !seriesTitle && !identifierYearBound) ||
      (!explicitYear && datedYear !== target.year && !yearFromTitle && !seriesImdbBound && !identifierYearBound && !seriesEpisodeBound))) return [];
    // A canonically bound English item may store only a Turkish filename.
    // Look up names from that SAME TMDB record only for files that miss the
    // names already known. The shared promise opens at most one
    // translations request; it does not relax the filename/year requirement.
    if(!pinnedItem&&target.type==='movie'&&(yearFromTitle||binding.localized||identifierYearBound)&&options.loadTitles){
      const possible=files.filter(f=>/\.(mp4|mkv)$/i.test(f.name)&&(' '+normalizeTitle(f.name)+' ').includes(' '+target.year+' ')&&!/\b(sample|trailer|commercial|teaser)\b/.test(normalizeTitle(f.name))&&
        (!(Number(f.length)>0)||!(target.runtimeMinutes>0)||Number(f.length)>=target.runtimeMinutes*60*0.9&&Number(f.length)<=target.runtimeMinutes*60*1.1));
      if(possible.some(f=>!fileIdentityNames.some(name=>filenameIdentity(f.name.split('/').pop(),{...target,originalTitle:name}))))
        for(const name of await localizedNames())if(!fileIdentityNames.includes(name))fileIdentityNames.push(name);
    }
    const directory = typeof data.dir === 'string' && /^\/\d+\/items\/[\w.-]+$/.test(data.dir) && data.dir.endsWith('/items/' + doc.identifier) ? data.dir : null;
    // These are Archive's generated replica fields, not uploader-provided
    // arbitrary URLs. Avoid the extra front-door redirect on every range.
    const servers = [...new Set([data.d1, ...(Array.isArray(data.workable_servers) ? data.workable_servers : []), data.d2])]
      .filter(host => typeof host === 'string' && /^[a-z]{2}\d{4,8}\.(?:us|eu|ca)\.archive\.org$/.test(host)).slice(0,2);
    const urlsFor = name => {
      const path = name.split('/').map(encodeURIComponent).join('/');
      return directory && servers.length ? servers.map(host => safeUrl(`https://${host}${directory}/${path}`)).filter(Boolean) :
        [safeUrl(`https://archive.org/download/${encodeURIComponent(doc.identifier)}/${path}`)].filter(Boolean);
    };
    const urlFor = name => urlsFor(name)[0];
    const subtitles = files.filter(f => /\.(srt|vtt)$/i.test(f.name)).map(f => {
      const extra=normalizeTitle(f.name).replace(expectedTitle,'');
      const language=subtitleLanguage(f.language)||subtitleLanguage(extra.match(/\b(tr|tur|turkish|en|eng|english)\b/)?.[1]);
      return language ? { url:urlFor(f.name),language,releaseName:f.name,_scope:'release' } : null;
    }).filter(Boolean);
    const episodeMatchedSet = seriesEpisodeBound ? new Set(episodeProof.matchedFiles) : null;
    const expectedMinutes = (seriesEpisodeBound && seasonInfo?.runtimeMinutes) || target.runtimeMinutes;
    const videos = files.filter(f => {
      if (pinnedItem && !verifiedMetadataFile(verifiedRecord,f)) return false;
      const extraName = normalizeTitle(f.name).replace(expectedTitle, '');
      if (!/\.(mp4|mkv)$/i.test(f.name) || /\b(sample|trailer|commercial|teaser)\b/.test(extraName)) return false;
      if (episodeMatchedSet) {
        if (!episodeMatchedSet.has(f)) return false;
      } else {
        if (!pinnedItem && target.type === 'tv' && (!matchesEpisode(f.name,target) ||
          !normalizeTitle(f.name.split('/').pop()).startsWith(expectedTitle+' ') ||
          !seriesImdbBound && !filenameIdentity(f.name.split('/').pop(),target))) return false;
        // Missing release-year metadata is filled only by both the exact item
        // title/year AND an exact filename/year. An upload date is not a release
        // year. The real container duration is required again during probing.
        if (!pinnedItem && (yearFromTitle||binding.localized||identifierYearBound) && !fileIdentityNames.some(name=>filenameIdentity(f.name.split('/').pop(),{...target,originalTitle:name}))) return false;
        if(identifierYearBound&&(normalizeTitle(f.name).match(/\b(?:19|20)\d{2}\b/g)||[]).some(year=>Number(year)!==target.year))return false;
      }
      // Archive item titles alone also match trailers. A feature must have a
      // plausible full length, not just the same title/year and a video header.
      const duration = Number(f.length);
      if (expectedMinutes && duration > 0 && (duration < expectedMinutes * 60 * 0.7 || duration > expectedMinutes * 60 * 1.35)) return false;
      return true;
    });
    // Preserve HD originals, but also inspect smaller derivatives instead of
    // spending every slot on six large encodes of the same item.
    const small = videos.slice().sort((a,b) => (Number(a.size) || Infinity) - (Number(b.size) || Infinity)).slice(0,3);
    const hd = videos.slice().sort((a,b) => (Number(b.height) || 0) - (Number(a.height) || 0)).slice(0,3);
    const identity = seriesEpisodeBound && seasonInfo?.runtimeMinutes
      ? { ...target, runtimeMinutes: seasonInfo.runtimeMinutes, runtimeBasis: 'episode' } : target;
    const candidates = [...new Map([...small,...hd].map(f => [f.name,f])).values()]
      .map(f => ({ url: urlFor(f.name), filename: String(f.original || f.name).split('/').pop(), headers: {}, subtitles, subtitleBase: 'https://archive.org/',
        alternateUrls: urlsFor(f.name).slice(1),
        getOnly: true,rejectHindiOnly:true,mediaFamily:doc.identifier+'|'+(typeof f.original==='string'&&files.some(parent=>parent.name===f.original)?f.original:f.name),
        ...(pinnedItem ? { expectedFile: verifiedMetadataFile(verifiedRecord,f) } : {}),
        ...(pinnedItem && verifiedRecord.burnedSubtitleLanguage ? { burnedSubtitleLanguage: verifiedRecord.burnedSubtitleLanguage } : {}),
        sourceItemId: doc.identifier, mediaFilename: f.name, releaseYearBasis: pinnedItem ? 'content-sample-pinned-file' : seriesEpisodeBound ? 'exact-tmdb-episode' : yearFromTitle ? 'exact-title-and-filename' : identifierYearBound?'exact-identifier-and-filename':'metadata',
        ...(yearFromTitle||binding.localized||aliasLookup||identifierYearBound ? { durationTolerance: 0.1, strictShowRuntime: true } : {}),
        requireDuration: pinnedItem || seriesEpisodeBound || yearFromTitle || binding.localized || aliasLookup || identifierYearBound || expectedMinutes > 0 && !(Number(f.length) > 0),
        source: 'Internet Archive', identity, identityConfidence: meta.tmdb_id ? 100 : 90 }));
    if (candidates.length && options.onCandidates && !http.expired()) await options.onCandidates(candidates);
    return candidates;
  }
}
module.exports = { scanArchive, archiveQuery,archiveTvQuery,tvEpisodeProof,archiveSearchNames,archiveNames,bilingualHint,titleBinding,bilingualFileNames };
