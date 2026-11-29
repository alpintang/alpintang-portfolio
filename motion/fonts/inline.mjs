// Turn the Google Fonts CSS into one stylesheet with latin woff2 embedded as base64.
import fs from 'node:fs';

const dir = 'motion/fonts';
const css = fs.readFileSync(`${dir}/gf.css`, 'utf8');
const blocks = css.split('@font-face').slice(1).map((b) => b.slice(0, b.indexOf('}') + 1));

const kept = blocks.filter((b) => b.includes('U+0000-00FF') || !b.includes('unicode-range'));
const cache = new Map();
let out = '';
let bytes = 0;

for (const block of kept) {
  const url = block.match(/url\((https:[^)]+)\)/)?.[1];
  if (!url) continue;
  if (!cache.has(url)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    bytes += buf.length;
    cache.set(url, `data:font/woff2;base64,${buf.toString('base64')}`);
  }
  out += '@font-face' + block.replace(/url\(https:[^)]+\)/, `url(${cache.get(url)})`).replace(/\s+/g, ' ');
}

fs.writeFileSync(`${dir}/fonts.css`, out);
console.log(`fonts: ${kept.length} faces, ${(bytes / 1024).toFixed(0)} KB woff2, ${(out.length / 1024).toFixed(0)} KB inlined`);
