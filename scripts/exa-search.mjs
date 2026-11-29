// exa-search.mjs: search the web with Exa and get back the pages that answer, with highlights.
//   node scripts/exa-search.mjs "query" [numResults=5] [--json]
// Needs EXA_API_KEY, read from the environment (a local, git-ignored .env also works).
import Exa from 'exa-js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* no local .env: the environment supplies the key */ }

let client;
function exa() {
  const key = process.env.EXA_API_KEY?.trim();
  if (!key) throw new Error('EXA_API_KEY is not set. Copy .env.example to .env and paste a key from https://dashboard.exa.ai/api-keys');
  return (client ??= new Exa(key));
}

/** Search the web with Exa; returns the top pages with the excerpts most relevant to the query. */
export async function searchWeb(query, { numResults = 5, type = 'auto', ...options } = {}) {
  if (!query || !query.trim()) throw new Error('searchWeb needs a search query');
  const { results } = await exa().search(query, {
    ...options,
    type,
    numResults,
    contents: { highlights: true, ...options.contents },
  });
  return results.map((r) => ({
    title: r.title || r.url,
    url: r.url,
    publishedDate: r.publishedDate || null,
    highlights: r.highlights || [],
  }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [query, count = '5', ...flags] = process.argv.slice(2);
  if (!query || query === '-h' || query === '--help') {
    console.log('usage: node scripts/exa-search.mjs "query" [numResults=5] [--json]');
    process.exit(query ? 0 : 1);
  }
  try {
    const results = await searchWeb(query, { numResults: Number(count) || 5 });
    if (flags.includes('--json')) console.log(JSON.stringify(results, null, 2));
    else if (!results.length) console.log('No results.');
    else results.forEach((r, i) => {
      console.log(`\n${i + 1}. ${r.title}\n   ${r.url}${r.publishedDate ? '  (' + String(r.publishedDate).slice(0, 10) + ')' : ''}`);
      r.highlights.forEach((h) => console.log(`   - ${h}`));
    });
  } catch (err) {
    console.error('exa search failed:', err.message);
    process.exit(1);
  }
}