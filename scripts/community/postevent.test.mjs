import test from 'node:test';
import assert from 'node:assert/strict';
import { buildArchiveFixture } from './postevent-fixture.mjs';
import { join } from 'node:path';
import { readFileSync, rmSync } from 'node:fs';
import { beforeEventArchive } from './postevent-preservation.mjs';

const path = 'dist/hackathons/index.html';
const archive = readFileSync(path, 'utf8');
const original = beforeEventArchive(path, archive, { strict: true });
const hero = html => html.match(/<section class="hx-hero"[\s\S]*?<\/section>/)[0];
const ids = html => [...html.replace(/<script\b[\s\S]*?<\/script>/g, '').matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
const disclosures = html => [...html.matchAll(/<details\b[^>]*\bdata-event-archive[^>]*>/g)].map(match => match[0]);

test('POSTEVENT-001 preserves the exact hero and every existing fragment', () => {
  assert.equal(hero(archive), hero(original));
  const actual = new Set(ids(archive));
  assert.equal(actual.size, ids(archive).length);
  for (const id of ids(original)) assert.ok(actual.has(id), id);
  assert.throws(() => beforeEventArchive(path, archive + 'unexpected', { strict: true }));
});

test('POSTEVENT-001 closes the landing intake and keeps historical rules in native disclosures', () => {
  assert.match(archive, /AEGYTHON 2026 — Completed/);
  assert.match(archive, /concluded with its Grand Finale on November 28, 2026/);
  assert.match(archive, /href="https:\/\/www\.youtube\.com\/watch\?v=MSEtaGedtxU">Watch Grand Finale/);
  assert.match(archive, /href="#challenges">Explore Challenges/);
  assert.doesNotMatch(archive, /PROJECT SUBMISSIONS OPEN|docs\.google\.com\/forms|chat\.whatsapp\.com|drive\.google\.com|mailto:/);
  assert.equal(disclosures(archive).length, 6);
  for (const details of disclosures(archive)) assert.doesNotMatch(details, /\sopen(?:=|\s|>)/);
  for (const id of ['qualification-guide', 'timeline', 'prizes', 'certificates', 'submission', 'judging', 'code-of-conduct']) {
    assert.ok(archive.lastIndexOf('<details data-event-archive', archive.indexOf(`id="${id}"`)) >= 0, id);
  }
});

test('POSTEVENT-002 publishes the Grand Finale once with a local thumbnail', () => {
  assert.equal((archive.match(/data-recording-id="MSEtaGedtxU"/g) ?? []).length, 1);
  const ids = [...archive.matchAll(/data-recording-id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.match(archive, /data-video-embed="https:\/\/www\.youtube-nocookie\.com\/embed\/MSEtaGedtxU"/);
  assert.match(archive, /src="\/_astro\/[^"]+\.webp"[^>]+data-video-thumbnail/);
  assert.doesNotMatch(archive, /<iframe\b|i\.ytimg\.com|autoplay=/);
});

test('POSTEVENT-002/003 isolated Astro fixture renders approved media only, in display order', () => {
  const work = buildArchiveFixture();
  try {
    const html = readFileSync(join(work, path), 'utf8');
    assert.ok(html.indexOf('data-photo-caption="Fixture shape A"') > 0);
    assert.ok(html.indexOf('data-photo-caption="Fixture shape B"') > html.indexOf('data-photo-caption="Fixture shape A"'));
    assert.match(html, /data-speaking-lightbox/);
    assert.match(html, /data-event-gallery-init/);
    assert.match(html, /Fixture geometry/);
    assert.match(html, /Fixture placement/);
    assert.match(html, /<a href="https:\/\/example\.org\/fixture-project">Fixture project/);
    assert.match(html, /<a href="https:\/\/example\.org\/fixture-coverage">Fixture coverage/);
    assert.doesNotMatch(html, /PRIVATE_(?:PHOTO|RESULT|COVERAGE)_CANARY|not-bundled\.png|<iframe\b/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

test('POSTEVENT-004 closes companion intake while retaining anchors and historical rules', () => {
  const routes = ['community', 'community/submit', 'hackathons/events', 'hackathons/community'];
  const elements = (html, tag) => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'g'))].map(m => m[0]);
  for (const route of routes) {
    const file = `dist/${route}/index.html`;
    const html = readFileSync(file, 'utf8');
    const former = beforeEventArchive(file, html, { strict: true });
    assert.notEqual(html, former);
    assert.throws(() => beforeEventArchive(file, html + 'unexpected', { strict: true }));
    assert.match(html, /AEGYTHON 2026 concluded on November 28, 2026/);
    assert.match(html, /href="\/hackathons\/">Explore event highlights and the Grand Finale recording/);
    assert.doesNotMatch(html, /project submission is open|registration is open|intake links remain available|upcoming finale|href="https:\/\/(?:docs\.google\.com\/forms|forms\.gle)/i);
    for (const id of ids(former)) assert.ok(ids(html).includes(id), `${route}#${id}`);
    if (route === 'community/submit' || route === 'hackathons/events') {
      // The canonical checklist and both rubrics did not change.
      for (const list of elements(former, 'ul').filter(list =>
        list.includes('points</li>') || list.includes('No duplicate active team membership') || list.includes('frozen review commit/tag'))) {
        assert.ok(html.includes(list), route);
      }
    }
    if (route === 'community/submit') assert.match(html, /<fieldset disabled[^>]*>\s*<legend[^>]*>Historical field preview — no submissions/);
  }
});
