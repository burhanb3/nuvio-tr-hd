'use strict';
const { safeUrl } = require('./util.cjs');
const { createScheduler } = require('./scheduler.cjs');

function createHttp({ fetchImpl, allowHttp = false, timeoutMs = 4500, deadline = Date.now() + 30000, scheduler, onEvent = () => {} }) {
  const fetcher = fetchImpl || globalThis.fetch;
  const clock = scheduler || createScheduler();
  const failures = new Map(), rateLimited = new Map(), denied = new Set(), failedHosts = new Set();
  const controllers = new Set();
  // Per-search circuit breaker. Some networks refuse a whole shared-hosting
  // suffix (e.g. *.workers.dev via SNI) with an immediate transport error, and
  // some origins answer every request with 5xx. Without any successful
  // response in this search, stop sending further requests there. A slow
  // timeout is not counted: it may be the overall network, not the host.
  const health = new Map();
  const familyOf = host => { const shared = host.match(/\.(workers\.dev|pages\.dev|r2\.dev)$/); return shared ? '*.' + shared[1] : host; };
  const stats = key => { let value = health.get(key); if (!value) health.set(key, value = { ok: 0, network: 0, server: 0 }); return value; };
  // A service can answer its catalogue path and fail every download path
  // (e.g. /subtitles/... 200, /subtitle/... 502), so 5xx is also tracked
  // per first path segment, beside the whole origin.
  const serverKeys = target => { const parsed = new URL(target); return ['o:' + parsed.origin, 'p:' + parsed.origin + '/' + parsed.pathname.split('/')[1]]; };
  const blockedReason = (parsed) => {
    const family = health.get('f:' + familyOf(parsed.hostname));
    if (family && family.ok === 0 && family.network >= 2) return 'host_unreachable';
    const o = health.get('o:' + parsed.origin);
    if (o && o.ok === 0 && o.server >= 3) return 'server_unavailable';
    const p = health.get('p:' + parsed.origin + '/' + parsed.pathname.split('/')[1]);
    if (p && p.ok === 0 && p.server >= 3) return 'server_unavailable';
    return null;
  };
  const unavailable = target => { try { const url = safeUrl(target, undefined, allowHttp); return !!url && !!blockedReason(new URL(url)); } catch { return false; } };
  const hostFailed = target => { try { return failedHosts.has(new URL(target).hostname); } catch { return false; } };
  const isRateLimited = target => { try { return (rateLimited.get(new URL(target).origin) || 0) > Date.now(); } catch { return false; } };
  let closed = false;
  const expired = () => closed || Date.now() >= deadline;
  const networkPools = { 'subtitle-body': { limit:4, active:0, waiting:[] }, 'subtitle-body-en': { limit:1, active:0, waiting:[] }, 'media-probe': { limit:3, active:0, waiting:[] } };
  async function fetchNetwork(url, options, group, end) {
    const pool = networkPools[group];
    if(!pool)return fetcher(url,options);
    if(pool.active>=pool.limit)await new Promise(resolve=>pool.waiting.push(resolve));else pool.active++;
    // Keep the lease until the underlying native fetch actually settles.
    // A logical JS timeout does not cancel Nuvio iOS networking.
    try{return expired()||Date.now()>=end?null:group==='subtitle-body-en'?await fetchNetwork(url,options,'subtitle-body',end):await fetcher(url,options);}
    finally{if(pool.waiting.length)pool.waiting.shift()();else pool.active--;}
  }
  const emit = event => { try { onEvent(event); } catch {} };
  async function bounded(work, end, controller) {
    let timer;
    try {
      return await Promise.race([work, new Promise(resolve => {
        timer = clock.schedule(() => { controller?.abort(); resolve(null); }, Math.max(1, end - Date.now()));
      })]);
    } catch { return null; }
    finally { clock.cancel(timer); }
  }
  async function request(rawUrl, options = {}) {
    const { timeoutMs: localTimeout, nativeGroup, publicCookieRedirectOrigin, ...fetchOptions } = options;
    let url = safeUrl(rawUrl, undefined, allowHttp);
    if (!url || expired()) return null;
    // A form POST is denied per body: one rejected source index must not
    // block the same endpoint for another index.
    const hdrKeys = options.headers ? Object.keys(options.headers) : null;
    const denialKey = (!hdrKeys || !hdrKeys.length) && typeof options.body !== 'string'
      ? `${options.method || 'GET'}|${url}`
      : JSON.stringify([options.method || 'GET', url, hdrKeys ? Object.entries(options.headers).sort() : [], typeof options.body === 'string' ? options.body : '']);
    if (denied.has(denialKey)) return null;
    const started = Date.now();
    const requestedTimeout = Number.isFinite(localTimeout) ? Math.max(1, Math.min(localTimeout, 20000)) : timeoutMs;
    const end = Math.min(deadline, started + requestedTimeout);
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    if (controller) controllers.add(controller);
    let skipped = null, transportError = false;
    const work = (async () => {
      for (let redirects = 0; redirects <= 3; redirects++) {
        const parsed = new URL(url);
        if (expired() || Date.now() >= end || (rateLimited.get(parsed.origin) || 0) > Date.now()) return null;
        if ((skipped = blockedReason(parsed))) return null;
        let response;
        try {
          response = await fetchNetwork(url, { ...fetchOptions, ...(controller ? { signal: controller.signal } : {}), redirect: 'manual' }, nativeGroup, end);
        } catch (error) {
          // Our own abort (deadline/close) is not evidence against the host.
          if (!controller?.signal.aborted && !expired()) { const host = parsed.hostname; stats('f:' + familyOf(host)).network++; failedHosts.add(host); transportError = true; }
          throw error;
        }
        if (!response) return null;
        const host = parsed.hostname;
        stats('f:' + familyOf(host)).ok++;
        const segKey = 'p:' + parsed.origin + '/' + parsed.pathname.split('/')[1];
        if (response.status >= 500) { stats('o:' + parsed.origin).server++; stats(segKey).server++; }
        else { stats('o:' + parsed.origin).ok++; stats(segKey).ok++; }
        emit({ stage: 'http', host, status: response.status, method: options.method || 'GET' });
        if ([301, 302, 303, 307, 308].includes(response.status)) {
          const next = safeUrl(response.headers.get('location'), url, allowHttp);
          if (!next || redirects === 3) return null;
          // Avoid leaking Authorization/Cookie to a different redirect origin.
          const nextOrigin = new URL(next).origin;
          if (nextOrigin !== parsed.origin && fetchOptions.headers && Object.keys(fetchOptions.headers).some(k => /authorization|cookie/i.test(k))) {
            // Opt-in is only for fresh anonymous publisher sessions. Never
            // forward their cookie to the explicitly allowed public player.
            if (Object.keys(fetchOptions.headers).some(k=>/authorization/i.test(k)) || nextOrigin!==publicCookieRedirectOrigin) return null;
            fetchOptions.headers=Object.fromEntries(Object.entries(fetchOptions.headers).filter(([key])=>!/cookie/i.test(key)));
          }
          url = next;
          continue;
        }
        const finalUrl = safeUrl(response.url || url, undefined, allowHttp);
        if (!finalUrl || !response.ok) {
          failures.set(rawUrl, { status: response.status });
          if([401,403,404,410].includes(response.status))denied.add(denialKey);
          if (response.status === 429) {
            const retry = Number(response.headers.get('retry-after'));
            const rlOrigin = finalUrl && finalUrl !== url ? new URL(finalUrl).origin : parsed.origin;
            rateLimited.set(rlOrigin, Date.now() + Math.max(1000, Math.min(60000, (retry || 30) * 1000)));
          }
          return null;
        }
        // Bound body consumption too. Nuvio buffers bodies in fetch; browser/
        // Node transports may resolve headers and then stall indefinitely.
        const wrapped = { ok: response.ok, status: response.status, url: response.url, headers: response.headers,
          text: async () => (await bounded(Promise.resolve().then(() => response.text()), end, controller)) ?? '',
          arrayBuffer: async () => (await bounded(Promise.resolve().then(() => response.arrayBuffer()), end, controller)) ?? new ArrayBuffer(0) };
        return { response: wrapped, url: finalUrl };
      }
      return null;
    })();
    const result = await bounded(work, end, controller);
    if (!result && !failures.has(rawUrl)) {
      const reason = skipped || 'timeout_or_network';
      // `network` marks a transport error (DNS/TLS/refused) as opposed to a
      // slow answer; the reason string itself stays as callers expect.
      failures.set(rawUrl,transportError ? {reason,network:true} : {reason});
      emit({ stage: 'http', host: new URL(skipped ? url : rawUrl).hostname, reason });
    }
    return result;
  }

  async function json(url, options = {}) {
    const result = await request(url, { ...options, headers: { Accept: 'application/json', ...options.headers } });
    if (!result) return null;
    const mime = (result.response.headers.get('content-type') || '').toLowerCase();
    if (/html|video\//.test(mime)) return null;
    const text = await result.response.text();
    if (!text || text.length > 700000 || text.endsWith('...[truncated]')) return null;
    try { return JSON.parse(text); } catch { return null; }
  }

  async function text(url, options = {}) {
    const { maxChars = 700000, ...requestOptions } = options;
    const result = await request(url, requestOptions);
    if (!result) return null;
    const text = await result.response.text();
    if (!text || text.length > Math.min(1000000, Math.max(1, maxChars)) || text.endsWith('...[truncated]')) return null;
    return { text, url: result.url };
  }

  async function bytes(url, headers, start = 0, end = 131071, options = {}) {
    const limit = end - start + 1;
    if (limit <= 0 || limit > 262144) return null;
    const result = await request(url, { headers: { ...headers, Range: `bytes=${start}-${end}` }, nativeGroup:'media-probe', timeoutMs:options.timeoutMs });
    if (!result) return null;
    const response = result.response;
    const mime = (response.headers.get('content-type') || '').split(';')[0].toLowerCase().trim();
    if (/html|json|xml/.test(mime)) return null;
    const length = Number(response.headers.get('content-length'));
    const range = (response.headers.get('content-range') || '').match(/^bytes (\d+)-(\d+)\/(\d+)$/i);
    let total = null;
    if (response.status === 206) {
      if (!range || Number(range[1]) !== start || Number(range[2]) > end || Number(range[2]) < start || Number(range[3]) <= Number(range[2])) return null;
      total = Number(range[3]);
    } else if (response.status !== 200 || start !== 0 || !Number.isSafeInteger(length) || length <= 0 || length > limit) return null;
    const body = new Uint8Array(await response.arrayBuffer());
    if (body.length === 0 || body.length > limit) return null;
    if (range && body.length !== Number(range[2]) - start + 1) return null;
    if (!range && body.length !== length) return null;
    if (length > 0 && length !== body.length) return null;
    return { bytes: body, url: result.url, mime, total: total || length, etag: response.headers.get('etag') || null };
  }

  function scope(milliseconds) {
    const end=Date.now()+Math.max(1,milliseconds);
    const finished=()=>expired()||Date.now()>=end;
    const options=value=>({...value,timeoutMs:Math.max(1,Math.min(end-Date.now(),value?.timeoutMs||timeoutMs))});
    // Share the actual network pools and failure state. A provider's budget
    // prevents starting its next hop; it never releases an unfinished native
    // request or changes the deadline for another provider.
    return {expired:finished,note:emit,failureFor:url=>failures.get(url),unavailable,hostFailed,isRateLimited,
      request:(url,value)=>finished()?Promise.resolve(null):request(url,options(value)),
      json:(url,value)=>finished()?Promise.resolve(null):json(url,options(value)),
      text:(url,value)=>finished()?Promise.resolve(null):text(url,options(value)),
      bytes:(url,headers,start,end,value)=>finished()?Promise.resolve(null):bytes(url,headers,start,end,options(value))};
  }
  return { request, json, text, bytes, expired, scope, note: emit, failureFor: url => failures.get(url), unavailable, hostFailed, isRateLimited,
    shortenDeadline: end => { deadline = Math.min(deadline, end); },
    close: () => {
      closed = true;
      for (const controller of controllers) controller.abort();
      controllers.clear();
      if (!scheduler) clock.close();
    } };
}
module.exports = { createHttp };
