import test from 'node:test';
import assert from 'node:assert/strict';
import { buildArchiveFixture } from './postevent-fixture.mjs';
import { join } from 'node:path';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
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

test('POSTEVENT-002/003 isolated Astro fixture renders approved media only, in display order', async () => {
  const work = await buildArchiveFixture();
  try {
    const html = readFileSync(join(work, path), 'utf8');
    assert.ok(html.indexOf('data-photo-caption="Grand Finale · Fixture shape A"') > 0);
    assert.ok(html.indexOf('data-photo-caption="Grand Finale · Fixture shape B"') > html.indexOf('data-photo-caption="Grand Finale · Fixture shape A"'));
    assert.match(html, /Moments from AEGYTHON 2026/);
    assert.ok(html.indexOf('id="results"') < html.indexOf('id="event-photos"'));
    assert.ok(html.indexOf('id="event-photos"') < html.indexOf('id="recordings"'));
    assert.match(html, /data-preview-count="4"/);
    assert.match(html, />View All Photos<\/a>/);
    assert.equal((html.match(/<dialog id="aegython-photo-viewer"/g) ?? []).length, 1);
    assert.equal((html.match(/class="sp-photo" data-photo-id=/g) ?? []).length, 5);
    assert.match(html, /data-photo-id="shape-e" hidden/);
    assert.match(html, /<noscript>.*Fixture shape E.*<\/noscript>/s);
    for (const link of html.matchAll(/href="(\/_astro\/shape-[a-e]\.[^"]+\.png)"[^>]*data-speaking-photo/g)) {
      const file = readFileSync(join(work, 'dist', link[1]));
      assert.equal(file.subarray(1, 4).toString(), 'PNG');
    }
    assert.equal((html.match(/\.png" data-speaking-photo/g) ?? []).length, 5);
    assert.match(html, /data-speaking-lightbox/);
    assert.match(html, /data-event-gallery-init/);
    assert.match(html, /Fixture geometry/);
    assert.match(html, /First Place — Winner/);
    assert.match(html, /<a href="https:\/\/example\.org\/fixture-project">Fixture project/);
    assert.match(html, /<a href="https:\/\/example\.org\/fixture-coverage"[^>]*>Fixture coverage/);
    const publicFiles = readdirSync(join(work, 'dist'), { recursive: true }).map(String);
    assert.ok(!publicFiles.some(file => /not-bundled|unregistered-photo|AEGYTHON_Hero|QNA talk|aegython_expert_qa/.test(file)));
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

test('POSTEVENT-005A renders only the approved results between the introduction and media', () => {
  const results = archive.match(/<section id="results"[\s\S]*?<\/section>/)?.[0];
  assert.ok(results);
  assert.ok(archive.indexOf('id="project-submissions"') < archive.indexOf(results));
  assert.ok(archive.indexOf(results) < archive.indexOf('id="recordings"'));
  assert.match(results, /Winners &amp; Runners-Up/);
  const cards = [...results.matchAll(/<li data-result-id="([^"]+)" data-placement="([^"]+)">([\s\S]*?)<\/li>/g)];
  assert.deepEqual(cards.map(card => card.slice(1, 3)), [
    ['team-fiducia', '1'], ['krypto-etox', '2'], ['coding-ninjas', '3'],
  ]);
  assert.match(cards[0][3], /First Place — Winner.*Team Fiducia.*Fiduciary WealthTech.*Achyut Pandey/s);
  assert.match(cards[1][3], /Second Place — Runner-Up.*Krypto Etox.*LensQL AI — Autonomous Surveillance Intelligence &amp; Natural-Language Video Query Engine.*Prince Kumar Prajapati/s);
  assert.match(cards[2][3], /Third Place — Second Runner-Up.*Coding Ninjas.*EduNova/s);
  assert.doesNotMatch(cards[2][3], /Representative:|Sahebrao/);
  assert.doesNotMatch(results, /<a\b|<img\b|<script\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[ ().-]*){10,}/i);
});

test('POSTEVENT-005B omits the gallery when no photos are approved', async () => {
  const work = await buildArchiveFixture({ emptyPhotos: true });
  try {
    assert.doesNotMatch(readFileSync(join(work, path), 'utf8'), /id="event-photos"|data-event-gallery-init|data-event-gallery-action|id="aegython-photo-viewer"/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

test('POSTEVENT-005B publishes five redacted collages without the removed Event Sessions section', () => {
  const section = archive.match(/<section id="event-photos"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  assert.doesNotMatch(archive, /id="event-sessions"|Event Sessions|aegython_expert_qa_v3/);
  assert.equal((section.match(/data-speaking-photo /g) ?? []).length, 5);
  assert.match(section, /data-preview-count="4"/);
  assert.equal((archive.match(/<dialog id="aegython-photo-viewer"/g) ?? []).length, 1);
  assert.doesNotMatch(section, /expert_qa/);
  assert.deepEqual(
    [...section.matchAll(/href="(\/_astro\/grand-finale-(\d)-public\.[^"]+\.webp)" data-speaking-photo/g)].map(([,url,i]) => {
      assert.deepEqual(readFileSync('dist'+url), readFileSync(`src/assets/hackathons/aegython-2026/grand-finale-${i}-public.webp`));
      return Number(i);
    }),
    [1, 2, 3, 4, 5]
  );
  assert.ok(!readdirSync('dist', { recursive: true }).some(file => /AEGYTHON_Hero|QNA talk|aegython_expert_qa_v3/.test(String(file))));
});

test('POSTEVENT-005D registers only six unique AEGYTHON recordings with local thumbnails', () => {
  const section = archive.match(/<section id="recordings"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  assert.match(section, /Watch the Event/);
  const ids = [...section.matchAll(/data-recording-id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(ids, ['MSEtaGedtxU', 'VGZLCaIqUSg', 'mXZp_LtcJ0k', 'Uw6hD61RqNM', 'OLASKGI-aFw', 'tn5RhKbzRcw']);
  assert.equal((section.match(/class="sp-video-slide"/g) ?? []).length, ids.length);
  assert.equal((section.match(/<div data-video-carousel /g) ?? []).length, 1);
  assert.equal((section.match(/data-video-thumbnail/g) ?? []).length, ids.length);
  for (const id of ids) {
    assert.match(section, new RegExp(`data-video-embed="https://www\\.youtube-nocookie\\.com/embed/${id}"`));
    const watchUrl = `https://www.youtube.com/watch?v=${id}${id === 'VGZLCaIqUSg' ? '&amp;t=3797s' : ''}`;
    assert.equal(section.split(`href="${watchUrl}"`).length - 1, 2);
  }
  assert.doesNotMatch(section, /<iframe\b|CEEVv2PYkfg|i\.ytimg\.com/);
});

test('POSTEVENT-005C renders 11 approved judges from tracked public data', () => {
  const section = archive.match(/<section id="event-judges"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  assert.equal((section.match(/<article\b/g) ?? []).length, 11);
  assert.equal((section.match(/<img\b/g) ?? []).length, 11);
  assert.doesNotMatch(section, /class="hx-judge-initials"/);
  for (const id of ['srikanth-dandyala', 'devenyadav']) {
    assert.ok(section.includes(`/images/aegython-2026-judges/${id}.webp`));
  }
  assert.deepEqual([...section.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map(match => match[1]), [
    'Rohit Kumar', 'Mahim Hingorani', 'Zarjish Bashar', 'DevenYadav', 'Saiprasad Charudatta Shrikhande',
    'Praveen Kumar Reddy Kothur', 'Aditya Ranjan', 'Sayak De', 'Sundeep Dayalan', 'Simhadri Podala Narasimha', 'Srikanth Dandyala',
  ]);
  assert.doesNotMatch(section, /mailto:|tel:|linkedin\.com|Certificate ID|Date of Issue/);
});

test('POSTEVENT-005C renders all 11 synthetic confirmed judges and excludes pending, invited and unrelated records', async () => {
  const work = await buildArchiveFixture({ judges: true, keepWinners: true });
  try {
    const html = readFileSync(join(work, path), 'utf8');
    const judges = html.match(/<section id="event-judges"[\s\S]*?<\/section>/)?.[0];
    assert.ok(judges);
    assert.ok(html.indexOf('id="recordings"') < html.indexOf(judges));
    assert.ok(html.indexOf(judges) < html.indexOf('id="archive-heading"'));
    assert.equal((judges.match(/<h3\b[^>]*>Fictional Judge /g) ?? []).length, 11);
    assert.equal((judges.match(/role="listitem"/g) ?? []).length, 11);
    assert.match(judges, /data-judge-prev[\s\S]*data-judge-next/);
    assert.match(judges, /View All Judges/);
    assert.equal((judges.match(/class="hx-judge-initials"/g) ?? []).length, 10);
    assert.match(judges, /src="\/images\/aeglysai-social.png" alt="Synthetic QA brand artwork"/);
    assert.match(judges, /https:\/\/www\.linkedin\.com\/in\/example\//);
    assert.doesNotMatch(html, /PRIVATE_JUDGE_CANARY|Fixture invited listing/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

test('POSTEVENT-005E renders two publisher citations and only the authorized newspaper thumbnail', () => {
  const section = archive.match(/<section id="event-coverage"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  assert.match(section, /AEGYTHON IN THE NEWS/);
  assert.deepEqual([...section.matchAll(/data-coverage-id="([^"]+)"/g)].map(m=>m[1]), ['purvanchal-surya-grand-finale','news-monitor-grand-finale']);
  assert.match(section, /News Monitor · Online · <time datetime="2026-11-28">/);
  const original = 'https://newsmonitor.in/practical-headlines-a-grand-conclave-of-ai-in-ranchi-competition-among-132-teams-from-4-countries/';
  assert.deepEqual([...section.matchAll(/href="([^"]+)"/g)].map(m=>m[1]), [original, original, original]);
  assert.match(section, /132 teams from 54 colleges across four countries.*publisher-reported/);
  assert.match(section, /Purvanchal Surya · Print · <time datetime="2026-12-04">[^<]+<\/time> · Page 2/);
  assert.equal((section.match(/lang="hi"/g) ?? []).length, 2);
  assert.equal((section.match(/data-event-media-thumbnail/g) ?? []).length, 2);
  assert.equal((section.match(/data-editorial-fallback-icon/g) ?? []).length, 2);
  assert.equal((section.match(/data-approved-editorial-thumbnail/g) ?? []).length, 2);
  assert.match(section, /src="\/images\/aegython-news-monitor-hero4.webp"/);
  assert.match(section, /src="\/images\/aegython-purvanchal-surya.webp"/);
  assert.doesNotMatch(section, /AEGYTHON_Hero4_Banner|purvanchal-supplied-thumbnail-qa/);
  assert.doesNotMatch(section, /View Clipping|<iframe\b|<object\b|href="[^"]*\.pdf/);
});
