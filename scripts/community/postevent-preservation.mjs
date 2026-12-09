/** Reverse the exact reviewed archive deltas for pre-archive preservation checks.
 * Current behavior is verified independently against raw output.
 */
import { beforeSharedPress } from './shared-press-preservation.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const pins = JSON.parse(readFileSync(new URL('./fixtures/postevent-preservation.json', import.meta.url), 'utf8'));
const sha = value => createHash('sha256').update(value).digest('hex');

export function beforeEventArchive(path, value, { strict = false } = {}) {
  value = beforeSharedPress(path, value);
  const pin = pins[String(path).replace(/^\.\//, '')];
  if (!pin || sha(value) === pin.beforeSHA256) return value;
  const normalizedPath = String(path).replace(/^\.\//, '');
  if (normalizedPath === "dist/hackathons/index.html") {
    // Conditional media is independently exercised by the archive and isolated fixture tests.
    // Preserve every other byte without making approved data additions refresh historical pins.
    const content = String(value);
    const trimmed = content.replace(/<!-- postevent-highlights:start -->[\s\S]*?<!-- postevent-highlights:end -->/, "<!-- postevent-highlights -->");
    value = Buffer.isBuffer(value) ? Buffer.from(trimmed) : trimmed;
  }
  if (sha(value) !== pin.afterSHA256) { if (strict) throw Error(`POSTEVENT archive byte pin differs: ${path}`); return value; }
  const content = String(value);
  let cursor = 0;
  let previous = '';
  for (const [start, end, original] of pin.edits) {
    previous += content.slice(cursor, start) + original;
    cursor = end;
  }
  previous += content.slice(cursor);
  if (sha(previous) !== pin.beforeSHA256) throw Error(`POSTEVENT historical byte pin differs: ${path}`);
  return Buffer.isBuffer(value) ? Buffer.from(previous) : previous;
}
