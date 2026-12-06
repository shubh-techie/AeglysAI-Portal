# AEGYTHON 2026 archive review

Recorded 2026-12-05. Local candidate only. Upstream `main` was verified via
`git ls-remote` and fetched at `ffa88060168d3bec0b056ca8faa024c1f3867751`.
Started clean on the prior fix branch at `7612304`, whose tree matched this
merge. The archive work is uncommitted on
`feat/AEGLYSAI-PORTAL-HACK-2026-postevent-archive`. The old branch and ignored
QA evidence were preserved. Port 4321 was not used to start a server or stopped.

## Task 1 — completion and consolidation

Default outline:

1. Original hero and interactive network.
2. Completed-event announcement and Grand Finale / Challenges actions.
3. Event navigation and six challenge cards with unchanged diagrams.
4. Event archive with six native disclosures.

The disclosures contain mission, activities and tracks; registration and
qualification; schedule, proposed awards and certificates; team, submission
and judging rules; people information; and resources, FAQs and conduct.
The USD 300 proposal, eligibility/approval conditions, separate two-round
rubrics, required evidence and Model D boundary remain accessible. Removed the
participation sales pitch from the default view and retired six form/invite
destinations from this landing. External listings, Discord, GitHub, historical
rules and sponsors links were retained. This change does not close remote forms
or update the existing companion rules, community and submission routes, which
still contain pre-event intake copy.

The before and Task 1 screenshots are in the ignored
`.community-drafts/postevent/browser-1796529294693/` and
`.community-drafts/postevent/browser-1796529387896/` directories in both themes.
Default height at 1440 px dropped from 21,806 to 4,553 px (79%). At 390 px it
dropped from 38,552 to 9,332 px (76%). The hero's HTML and all existing IDs are
preserved. Chrome verified all 70 event fragments in both JS modes, including
the archive disclosures, and verified keyboard activation and focus styling.
Node 24.22.1, Astro check, 28-route build and 188/188 automated tests passed.

## Task 2 — results, photos and recordings

Approved content: one recording, **AEGYTHON 2026 Grand Finale**, on AeglysAI's
YouTube channel. YouTube oEmbed returned HTTP 200 with matching event and
channel. The owner-supplied URL is the sole recording entry. Its 480×360 JPEG
is cached locally in `src/assets/speaking-videos/MSEtaGedtxU.jpg`, with an
optimized local WebP in the build. Initial HTML has no iframe, autoplay, or
external image requests. Native playback links remain available without JS;
activation creates one `youtube-nocookie.com` iframe.

Pending: no approved winner, finalist, placement, participant photo or
additional recording was supplied. No judging data or placeholder results were
published. The two optional archive sections render only approved records.
There are no production images of participants in this archive.

Node 24, Astro check, 28-route build, 189/189 automated tests, and the Chrome
responsive/anchor/player checkpoint passed. The Task 2 screenshots are in
`.community-drafts/postevent/browser-1796529726470/`.

## Task 3 — media, event people and final QA

The final page adds **Recordings** between the event navigation and Challenges.
Winners/finalists, Photos, Media and community, and Judges and event contributors
appear only when approved records exist. Articles and LinkedIn posts use
ordinary links. No approved articles, LinkedIn posts, judges, organizers,
mentors or partners were available for the archive. The approved-profile
pipeline is reused, with an additional event-role verification gate keyed by
approved registry record ID. Invitations are not treated as participation and
affiliations are not treated as sponsorship.

Maintain records in `src/data/aegython2026.ts`, photos under
`src/assets/hackathons/aegython-2026/`, and thumbnails in
`src/assets/speaking-videos/`. Keep private evidence, scores, contact details,
unapproved assets and consent records outside the repository. Rebuild for new
approved content. Archive-specific behavior is tested against raw HTML and an
isolated fixture. Historical byte pins reconstruct only the reviewed pre-archive
delta and exclude the configuration-driven highlights block. The legacy
reporting guards validate the current UTC month before comparing historical
bytes. Synthetic registry integration approval expiry follows the test clock;
production approval behavior is unchanged.

### Final validation

- Astro check passed with 239 files and zero diagnostics on Node 24.22.1.
  Production build generated all 28 routes. Full automated suite passed
  190/190 with no skips.
- Chrome passed 32 responsive cases across 320, 375, 390, 430, 768, 1024,
  1280 and 1440 px, light/dark preference and JS/no-JS. No horizontal overflow,
  missing local responses, uncaught page errors or external initial requests
  were observed. Network node selection and reset passed via keyboard with
  ordinary motion preference. All 70 legacy fragments resolved in each JS
  mode. Challenges navigation, disclosure focus and toggle passed by keyboard.
- The isolated build admitted two approved synthetic illustrations and withheld
  unapproved photo, result and coverage canaries. Chrome verified local gallery
  links without JS and opening, focus, Next via ArrowRight, Escape and focus
  return with JS. No production participant photo was used in the tests.
- The single recording had one thumbnail, no duplicate entry and no initial
  iframe. Chrome intercepted one privacy-enhanced request after activation
  and verified focus transfer. Real video decoding, captions and playback
  quality were not verified. Direct YouTube and eight other HTTPS destinations
  linked from the landing returned 200. No forms were submitted or communities joined.
- Compared static trees against the verified baseline build. The other 27 HTML
  routes and 62 existing non-HTML outputs (excluding Finder metadata) are
  byte-identical. Only `hackathons/index.html` changed and one cached video
  WebP was added. No dependency or Pages configuration changed.
- Scoped checks found no private paths, credentials or unapproved personal
  records in archive output. This was a pattern scan and publication-gate
  test, not an exhaustive security assessment. HTTP cache and Magicast findings
  remain **OPEN**.
- Safari, Firefox, physical devices and manual screen-reader coverage were not
  verified. Chrome's native disclosure behavior was verified without JavaScript;
  support in other engines is not asserted.

Final screenshot evidence is under
`.community-drafts/postevent/browser-1796530139905/`. Final default heights
are 5,146 px at 1440 px width (76% shorter than baseline) and 9,930 px at 390 px
(74% shorter). The reduction reflects moving long historical material behind
disclosures, not removing eligibility or technical policy.

Baseline and candidate screenshots, fixture evidence and logs are ignored local
artifacts. No stage, commit, push, PR, merge or deployment was performed. Owner
approval is required before Git delivery.

### Canonical diff

Sort changed paths lexically. For tracked files concatenate their per-path
`git diff --binary --full-index --no-ext-diff --no-color HEAD -- <path>` output.
For new files use `git diff --no-index --binary --full-index --no-ext-diff --no-color /dev/null <path>`.
Concatenate in path order, with no separators. Hash the bytes with SHA-256.
This report is included. The hash and patch are stored separately under
`.community-drafts/postevent/` to avoid self-reference.

### Exact changed-file inventory

- `docs/DEVELOPMENT_LOG.md`
- `docs/qa/HACK-2026-POSTEVENT-REVIEW.md`
- `docs/specs/HACKATHON_EXPERIENCE_SPEC.md`
- `scripts/community/brand001.test.mjs`
- `scripts/community/design002.test.mjs`
- `scripts/community/event-registry.test.mjs`
- `scripts/community/fixtures/postevent-preservation.json`
- `scripts/community/hackathon-design.test.mjs`
- `scripts/community/hackathon-ops.test.mjs`
- `scripts/community/phase2-preservation.mjs`
- `scripts/community/phase2.test.mjs`
- `scripts/community/postevent-fixture.mjs`
- `scripts/community/postevent-preservation.mjs`
- `scripts/community/postevent.browser.mjs`
- `scripts/community/postevent.test.mjs`
- `scripts/community/speaking-showcase.test.mjs`
- `scripts/community/time001a.test.mjs`
- `scripts/site.test.mjs`
- `src/assets/hackathons/aegython-2026/README.md`
- `src/assets/speaking-videos/MSEtaGedtxU.jpg`
- `src/components/HackathonPersonCard.astro`
- `src/components/hackathons/PeopleSection.astro`
- `src/components/hackathons/RegistrationChannels.astro`
- `src/components/hackathons/landing/ArchiveHighlights.astro`
- `src/components/hackathons/landing/CompetitionRules.astro`
- `src/components/hackathons/landing/CompetitionTimeline.astro`
- `src/components/hackathons/landing/EventNav.astro`
- `src/components/hackathons/landing/QualificationJourney.astro`
- `src/components/hackathons/landing/landing-interactions.js`
- `src/components/speaking/showcase/PhotoGallery.astro`
- `src/data/aegython2026.ts`
- `src/pages/hackathons/index.astro`
