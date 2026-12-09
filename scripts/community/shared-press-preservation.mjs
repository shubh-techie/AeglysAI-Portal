/** Restore only the exact reviewed shared-coverage delta for earlier byte pins. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const pins = JSON.parse(readFileSync(new URL('./fixtures/shared-press-preservation.json', import.meta.url), 'utf8'));
const sha = value => createHash('sha256').update(value).digest('hex');

export function beforeSharedPress(path, value) {
  const pin = pins[String(path).replace(/^\.\//, '')];
  if (!pin || sha(value) !== pin.afterSHA256) return value;
  const text = String(value);
  const restored = text.slice(0, pin.start) + pin.original + text.slice(pin.end);
  if (sha(restored) !== pin.beforeSHA256) throw new Error('Shared press historical bytes differ');
  return Buffer.isBuffer(value) ? Buffer.from(restored) : restored;
}
