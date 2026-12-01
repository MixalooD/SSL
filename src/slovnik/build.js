import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSlovnikHtml } from './template.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const indexPath = path.join(rootDir, 'index.html');

const START_MARKER = '/* SSL_SLOV_START */';
const END_MARKER = '/* SSL_SLOV_END */';

export function buildSlovnikIntoIndex() {
  const slovHtml = renderSlovnikHtml();
  const escaped = JSON.stringify(slovHtml).replace(/<\/script/gi, '<\\/script');
  const block = `${START_MARKER}\nconst DOC_SLOV = ${escaped};\n${END_MARKER}`;

  const current = fs.readFileSync(indexPath, 'utf8');
  let updated;
  if (current.includes(START_MARKER) && current.includes(END_MARKER)) {
    const startIdx = current.indexOf(START_MARKER);
    const endIdx = current.indexOf(END_MARKER) + END_MARKER.length;
    updated = current.slice(0, startIdx) + block + current.slice(endIdx);
  } else {
    const anchor = '\n</script>\n<script>\n(function(){';
    const anchorIdx = current.indexOf(anchor);
    if (anchorIdx === -1) {
      throw new Error('Could not find DOC_* script closing anchor in index.html');
    }
    updated = current.slice(0, anchorIdx) + '\n' + block + current.slice(anchorIdx);
  }

  fs.writeFileSync(indexPath, updated, 'utf8');
  return { bytes: Buffer.byteLength(slovHtml, 'utf8') };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const res = buildSlovnikIntoIndex();
  console.log(`Embedded DOC_SLOV into index.html (${res.bytes} bytes)`);
}
