# Chotot Vietnam Listing Scraper (Privacy-Safe)

Scrape public listings from [Chotot.com](https://www.chotot.com), Vietnam's largest classifieds marketplace: real estate, rentals, cars, motorbikes, phones, laptops and more. Get prices, categories and locations as clean JSON, CSV or Excel.

**Seller names, phone numbers and emails are removed from every record.** You get market data, not a contact list.

## What you can use it for

- Track rental and property prices by district in Ho Chi Minh City or Hanoi
- Monitor used phone, laptop or car prices for pricing research
- Build datasets of listings per category or region for analysis

## Input

| Field | Description |
|---|---|
| `searchQuery` | Optional keyword, e.g. `iphone 13`, `căn hộ quận 7` |
| `categoryId` | Category, e.g. Phones, Cars, Rooms for rent, Apartments. Empty = all |
| `regionId` | City/province, e.g. Ho Chi Minh City, Hanoi, Da Nang. Empty = all of Vietnam |
| `maxItems` | Stop after this many listings (default 100) |
| `includeDescription` | Include the listing text, with contact details removed (default true) |

Example:

```json
{ "searchQuery": "iphone", "categoryId": "5010", "regionId": "13000", "maxItems": 200 }
```

## Output

```json
{
  "listId": 136191000,
  "url": "https://www.chotot.com/136191000.htm",
  "title": "Chính chủ cho thuê nhà 1 trệt 1 lầu Linh Trung Thủ Đức",
  "price": 9000000,
  "priceText": "9 triệu/tháng",
  "category": "Nhà ở",
  "categoryId": 1020,
  "region": "Tp Hồ Chí Minh",
  "district": "Thành phố Thủ Đức",
  "ward": "Phường Linh Trung",
  "street": "Đường số 16",
  "sizeM2": 50,
  "rooms": 2,
  "toilets": 2,
  "floors": 2,
  "imageCount": 9,
  "images": ["https://cdn.chotot.com/..."],
  "postedAt": "2026-12-03T11:12:54.213Z",
  "isShop": false,
  "description": "Cần cho thuê nhà nguyên căn... Liên hệ xem nhà trực tiếp: [name removed] - [phone removed]"
}
```

Prices are in VND. Fields that don't apply to a category (e.g. `rooms` for a phone) are `null`.

## Privacy

This Actor is built for market data, not lead generation:

- Seller account IDs, names, avatars and ratings are never output.
- Exact map coordinates are dropped; only region, district, ward and street name are kept.
- Phone numbers (all common Vietnamese formats), emails and the seller's display name are replaced in titles and descriptions.

Free text can still mention other people's names. Set `includeDescription` to `false` if you don't need the text.

## Limits

- Uses Chotot's public listing endpoint (the same one the website uses). It is unofficial and can change without notice.
- Chotot returns at most about 10,000 results per search. Narrow by category, region or keyword for more coverage.
- Requests are paced (about 2 per second) with retries on rate limits and server errors.

## Run locally

```bash
npm install
npm test          # unit tests, no network needed
npx apify-cli run # needs Apify CLI; reads input from storage/key_value_stores/default/INPUT.json
```

Source code is public. Issues and suggestions are welcome.
