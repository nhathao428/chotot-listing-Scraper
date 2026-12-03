// Pure logic: URL building, record mapping, privacy filtering, pagination.
// No network or Apify imports here, so it is fully unit-testable.

export const API_BASE = 'https://gateway.chotot.com/v1/public/ad-listing';
export const PAGE_SIZE = 50;

// Vietnamese phone numbers: 0xxxxxxxxx / +84xxxxxxxxx, with spaces, dots or dashes
// between digits (including spaced separators like "0909 - 123 -- 456").
// "84" counts as a country code only with "+" or when glued to the next digit,
// so prices such as "84.500.000.000" are left alone.
const PHONE_RE = /(?<![\d.])(?:\+84|84(?=\d)|0)(?:[\s.\-]{0,4}\d){8,10}(?!\d)/g;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/g;

export function buildListUrl({ categoryId, regionId, searchQuery, offset = 0, limit = PAGE_SIZE }) {
  const p = new URLSearchParams();
  if (categoryId) p.set('cg', String(categoryId));
  if (regionId) p.set('region_v2', String(regionId));
  if (searchQuery) p.set('q', searchQuery);
  p.set('limit', String(limit));
  p.set('o', String(offset));
  return `${API_BASE}?${p}`;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Removes emails, phone numbers and the seller's own display names from free text.
export function scrubContacts(text, names = []) {
  if (!text) return text;
  let out = text.replace(EMAIL_RE, '[email removed]').replace(PHONE_RE, '[phone removed]');
  for (const n of new Set(names.filter((x) => typeof x === 'string' && x.trim().length >= 2))) {
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(n.trim())}(?![\\p{L}\\p{N}])`, 'gu'), '[name removed]');
  }
  return out;
}

const sellerNames = (ad) => [ad.full_name, ad.account_name, ad.seller_info?.full_name];

// Map a raw ad to a public listing record. Seller identity (name, account ids,
// avatar, ratings), phone numbers and exact coordinates are deliberately dropped.
export function mapAd(ad, { includeDescription = true } = {}) {
  const rec = {
    listId: ad.list_id,
    url: `https://www.chotot.com/${ad.list_id}.htm`,
    title: scrubContacts(ad.subject ?? null, sellerNames(ad)),
    price: ad.price ?? null,
    priceText: ad.price_string ?? null,
    category: ad.category_name ?? null,
    categoryId: ad.category ?? null,
    region: ad.region_name ?? null,
    district: ad.area_name ?? null,
    ward: ad.ward_name ?? null,
    street: ad.street_name ?? null,
    sizeM2: ad.size ?? null,
    rooms: ad.rooms ?? null,
    toilets: ad.toilets ?? null,
    floors: ad.floors ?? null,
    imageCount: ad.number_of_images ?? (ad.images ? ad.images.length : 0),
    images: ad.images ?? [],
    postedAt: ad.list_time ? new Date(ad.list_time).toISOString() : null,
    isShop: Boolean(ad.is_shop_verified) || ad.type === 's',
  };
  if (includeDescription) rec.description = scrubContacts(ad.body ?? null, sellerNames(ad));
  return rec;
}

export function shouldContinue({ fetched, maxItems, pageCount, total, offset }) {
  if (pageCount === 0) return false;
  if (maxItems && fetched >= maxItems) return false;
  if (typeof total === 'number' && offset >= total) return false;
  return true;
}

export function validateInput(input = {}) {
  const out = {
    searchQuery: (input.searchQuery || '').trim() || undefined,
    categoryId: input.categoryId ? Number(input.categoryId) : undefined,
    regionId: input.regionId ? Number(input.regionId) : undefined,
    maxItems: Number.isFinite(Number(input.maxItems)) ? Math.max(1, Number(input.maxItems)) : 100,
    includeDescription: input.includeDescription !== false,
  };
  if (out.categoryId !== undefined && !Number.isInteger(out.categoryId)) throw new Error('categoryId must be an integer');
  if (out.regionId !== undefined && !Number.isInteger(out.regionId)) throw new Error('regionId must be an integer');
  return out;
}
