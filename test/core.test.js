import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildListUrl, mapAd, scrubContacts, validateInput, shouldContinue } from '../src/core.js';
import { scrapeListings } from '../src/scrape.js';
import { ad1, ad2, page } from './fixture.js';

test('buildListUrl sets filters and paging', () => {
  const u = new URL(buildListUrl({ categoryId: 5010, regionId: 13000, searchQuery: 'iphone x', offset: 50, limit: 20 }));
  assert.equal(u.searchParams.get('cg'), '5010');
  assert.equal(u.searchParams.get('region_v2'), '13000');
  assert.equal(u.searchParams.get('q'), 'iphone x');
  assert.equal(u.searchParams.get('o'), '50');
  assert.equal(u.searchParams.get('limit'), '20');
});

test('buildListUrl omits empty filters', () => {
  const u = new URL(buildListUrl({}));
  assert.equal(u.searchParams.has('cg'), false);
  assert.equal(u.searchParams.has('q'), false);
});

test('scrubContacts removes VN phone formats and emails', () => {
  const s = scrubContacts(ad2.body);
  assert.doesNotMatch(s, /0909|912 345|toan@/);
  assert.match(s, /\[phone removed\].*\[phone removed\]/);
  assert.match(s, /\[email removed\]/);
  assert.equal(scrubContacts('Giá 9.000.000 VNĐ'), 'Giá 9.000.000 VNĐ', 'prices must survive');
  assert.equal(scrubContacts('Năm 2024, 120m2, mã 1020'), 'Năm 2024, 120m2, mã 1020', 'short numbers must survive');
  assert.equal(scrubContacts('📞 0909 - 123 -- 456 anh Khang'), '📞 [phone removed] anh Khang');
  assert.equal(scrubContacts('Giá bán: 1.234.567.890 VND'), 'Giá bán: 1.234.567.890 VND');
  assert.equal(scrubContacts('Xpander 2019 12.345 km'), 'Xpander 2019 12.345 km');
  assert.equal(scrubContacts('Giá 84.500.000.000 đ'), 'Giá 84.500.000.000 đ');
  assert.equal(scrubContacts('ĐT 84912345678'), 'ĐT [phone removed]');
});

test('scrubContacts removes seller names as whole words only', () => {
  assert.equal(scrubContacts('Liên hệ An - nhà An Phú', ['An']), 'Liên hệ [name removed] - nhà [name removed] Phú');
  assert.equal(scrubContacts('Hoàng Anh Gia Lai', ['Hoàng']), '[name removed] Anh Gia Lai');
  assert.equal(scrubContacts('Hoàngg', ['Hoàng']), 'Hoàngg');
});

test('mapAd drops seller identity, phone and coordinates', () => {
  const r = mapAd(ad1);
  const json = JSON.stringify(r);
  for (const bad of ['Hoàng', '454908', '0939266572', 'uac2', '10.861', '106.78']) assert.ok(!json.includes(bad), `leaked ${bad}`);
  assert.equal(r.url, 'https://www.chotot.com/136191000.htm');
  assert.equal(r.price, 9000000);
  assert.equal(r.district, 'Thành phố Thủ Đức');
  assert.equal(r.rooms, 2);
  assert.equal(r.imageCount, 9);
  assert.equal(r.postedAt, new Date(1796297574213).toISOString());
  assert.match(r.description, /9\.000\.000 VNĐ/);
});

test('mapAd handles missing fields and includeDescription=false', () => {
  const r = mapAd({ list_id: 1 }, { includeDescription: false });
  assert.equal(r.title, null);
  assert.equal(r.postedAt, null);
  assert.equal('description' in r, false);
  assert.equal(mapAd(ad2).isShop, true);
});

test('validateInput defaults and errors', () => {
  assert.deepEqual(validateInput({}), { searchQuery: undefined, categoryId: undefined, regionId: undefined, maxItems: 100, includeDescription: true });
  assert.equal(validateInput({ maxItems: 0 }).maxItems, 1);
  assert.throws(() => validateInput({ categoryId: 'abc' }));
});

test('shouldContinue stops on empty page, max, or end', () => {
  assert.equal(shouldContinue({ fetched: 10, maxItems: 100, pageCount: 0, total: 500, offset: 10 }), false);
  assert.equal(shouldContinue({ fetched: 100, maxItems: 100, pageCount: 50, total: 500, offset: 100 }), false);
  assert.equal(shouldContinue({ fetched: 40, maxItems: 100, pageCount: 40, total: 40, offset: 40 }), false);
  assert.equal(shouldContinue({ fetched: 50, maxItems: 100, pageCount: 50, total: 500, offset: 50 }), true);
});

const quietLog = { warning() {}, warn() {}, info() {} };
const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

test('scrapeListings paginates, dedupes and respects maxItems', async () => {
  const pages = [page([ad1, ad2], 10), page([ad2, { ...ad1, list_id: 3 }], 10), page([{ ...ad1, list_id: 4 }], 10)];
  const urls = [];
  const fetchImpl = async (u) => { urls.push(u); return json(pages[urls.length - 1] ?? page([], 10)); };
  const out = [];
  for await (const r of scrapeListings({ maxItems: 3, includeDescription: true }, { fetchImpl, delayMs: 0, log: quietLog })) out.push(r);
  assert.deepEqual(out.map((r) => r.listId), [136191000, 135531721, 3]);
  assert.equal(new URL(urls[1]).searchParams.get('o'), '2');
});

test('scrapeListings stops when API returns no ads', async () => {
  const fetchImpl = async () => json(page([], 0));
  const out = [];
  for await (const r of scrapeListings({ maxItems: 50 }, { fetchImpl, delayMs: 0, log: quietLog })) out.push(r);
  assert.equal(out.length, 0);
});

test('fetch retries on 429 then succeeds; fails fast on 404', async () => {
  let n = 0;
  const flaky = async () => (++n < 2 ? json({}, 429) : json(page([ad1], 1)));
  const out = [];
  for await (const r of scrapeListings({ maxItems: 5 }, { fetchImpl: flaky, delayMs: 0, log: quietLog })) out.push(r);
  assert.equal(out.length, 1);
  let m = 0;
  const dropsOnce = async () => { if (++m === 1) throw new Error('ECONNRESET'); return json(page([ad2], 1)); };
  const out2 = [];
  for await (const r of scrapeListings({ maxItems: 5 }, { fetchImpl: dropsOnce, delayMs: 0, log: quietLog })) out2.push(r);
  assert.equal(out2.length, 1);
  const notFound = async () => json({}, 404);
  await assert.rejects(async () => { for await (const _ of scrapeListings({ maxItems: 5 }, { fetchImpl: notFound, delayMs: 0, log: quietLog })); }, /HTTP 404/);
});
