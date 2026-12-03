import { buildListUrl, mapAd, shouldContinue, PAGE_SIZE } from './core.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function fetchJson(url, { fetchImpl = fetch, retries = 3, log = console } = {}) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetchImpl(url, { headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 (compatible; chotot-listing-scraper)' } });
    } catch (err) {
      if (attempt >= retries) throw err;
    }
    if (res?.ok) return res.json();
    const retryable = !res || res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= retries) throw new Error(`HTTP ${res.status} for ${url}`);
    const wait = 1000 * 2 ** attempt;
    (log.warning || log.warn).call(log, `${res ? `HTTP ${res.status}` : 'Network error'}, retrying in ${wait} ms`);
    await sleep(wait);
  }
}

// Yields mapped records page by page until maxItems or the end of results.
export async function* scrapeListings(opts, { fetchImpl, delayMs = 500, log } = {}) {
  const { maxItems, includeDescription } = opts;
  const seen = new Set();
  let offset = 0;
  let fetched = 0;
  for (;;) {
    const limit = Math.min(PAGE_SIZE, maxItems - fetched);
    const data = await fetchJson(buildListUrl({ ...opts, offset, limit }), { fetchImpl, log });
    const ads = Array.isArray(data.ads) ? data.ads : [];
    for (const ad of ads) {
      if (fetched >= maxItems) break;
      if (seen.has(ad.list_id)) continue;
      seen.add(ad.list_id);
      fetched++;
      yield mapAd(ad, { includeDescription });
    }
    offset += ads.length;
    if (!shouldContinue({ fetched, maxItems, pageCount: ads.length, total: data.total, offset })) return;
    if (delayMs) await sleep(delayMs);
  }
}
