'use strict';
const VERSION = typeof __NUVIO_TR_HD_VERSION__ === 'string' ? __NUVIO_TR_HD_VERSION__ : 'dev';

function effectiveTmdbKey(settings, injectedKey) {
  return typeof settings.tmdbApiKey === 'string' && settings.tmdbApiKey.trim() ? settings.tmdbApiKey.trim() :
    typeof injectedKey === 'string' ? injectedKey.trim() : '';
}
function configuration(settings = {}, injectedKey) {
  return { version: VERSION, tmdbKeyPresent: !!effectiveTmdbKey(settings, injectedKey),
    autoDiscover: settings.autoDiscover !== false, includeHls: settings.includeHls !== false,
    playImdbEnabled: settings.playImdbEnabled !== false, vixsrcEnabled: settings.vixsrcEnabled !== false,
    hdhubEnabled: settings.hdhubEnabled !== false, archiveEnabled: settings.archiveEnabled !== false,
    waploadedEnabled: settings.waploadedEnabled !== false,
    rarefilmmEnabled: settings.rarefilmmEnabled !== false,
    goojaraEnabled: settings.goojaraEnabled !== false,
    diziyouOptInEnabled: settings.diziyouOptInEnabled === true,
    animomOptInEnabled: settings.animomOptInEnabled === true,
    anizoneOptInEnabled: settings.anizoneOptInEnabled === true,
    fzmoviesEnabled: settings.fzmoviesEnabled !== false,
    jetfilmizleEnabled: settings.jetfilmizleEnabled !== false,
    kultfilmlerEnabled: settings.kultfilmlerEnabled !== false, hdfilmizleEnabled: settings.hdfilmizleEnabled !== false, diziboxEnabled: settings.diziboxEnabled !== false,
    fztvseriesEnabled: settings.fztvseriesEnabled !== false,
    hdrezkaEnabled: settings.hdrezkaEnabled !== false,
    hdfilmdelisiEnabled:settings.hdfilmdelisiEnabled!==false,
    dizibalEnabled:settings.dizibalEnabled!==false,
    purstreamEnabled:settings.purstreamEnabled!==false,
    moviesdriveEnabled:settings.moviesdriveEnabled!==false,
    cizgimaxEnabled:settings.cizgimaxEnabled!==false,
    cizgimaxOnlineEnabled:settings.cizgimaxOnlineEnabled!==false,
    autoSubtitles: settings.autoSubtitles !== false, autoSyncSubtitles: settings.autoSyncSubtitles !== false, subtitleRequired: settings.subtitlePolicy === 'require',
    detailedHlsMetadata: settings.detailedHlsMetadata === true,
    minimumQuality: [0,480,720,1080].includes(Number(settings.minimumQuality || 0)) ? Number(settings.minimumQuality || 0) : 0,
    maxResults: Math.max(3, Math.min(20, Number(settings.maxResults) || 20)) };
}
function configurationLabel(settings, injectedKey) {
  const c = configuration(settings, injectedKey), state = value => value ? 'açık' : 'kapalı';
  return `Tanı · ${c.version} · TMDB anahtarı: ${c.tmdbKeyPresent ? 'var' : 'yok'} · Tarama: ${state(c.autoDiscover)} · HLS: ${state(c.includeHls)} · Play: ${state(c.playImdbEnabled)} · Vix: ${state(c.vixsrcEnabled)} · HDHub: ${state(c.hdhubEnabled)} · Archive: ${state(c.archiveEnabled)} · TR arama: ${state(c.autoSubtitles)} · TR zorunlu: ${c.subtitleRequired ? 'evet' : 'hayır'} · En az: ${c.minimumQuality || 'tümü'} · Liste: ${c.maxResults}`;
}
function writeDiagnostic(report, enabled) {
  if (enabled && typeof globalThis.console?.info === 'function') {
    try { globalThis.console.info('[Nuvio TR HD] ' + JSON.stringify(report)); } catch {}
  }
}
module.exports = { configuration, configurationLabel, effectiveTmdbKey, writeDiagnostic };
