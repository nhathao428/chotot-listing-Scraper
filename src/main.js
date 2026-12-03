import { Actor, log } from 'apify';
import { validateInput } from './core.js';
import { scrapeListings } from './scrape.js';

await Actor.init();
try {
  const input = validateInput((await Actor.getInput()) ?? {});
  log.info('Starting Chotot scrape', input);
  let n = 0;
  for await (const rec of scrapeListings(input, { log })) {
    await Actor.pushData(rec);
    n++;
  }
  log.info(`Done. Saved ${n} listings.`);
} catch (err) {
  log.exception(err, 'Scrape failed');
  await Actor.fail(String(err.message || err));
}
await Actor.exit();
