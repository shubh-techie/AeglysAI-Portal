# AEGYTHON 2026 companion closure review

**Local review only, recorded 2026-12-05.** Continued
`feat/AEGLYSAI-PORTAL-HACK-2026-postevent-archive` at
`ffa88060168d3bec0b056ca8faa024c1f3867751` (`HEAD` and `origin/main`).
Prior archive patch SHA-256
`10a7f70d437fac3a304c5b2aa6d1d5c9f25cd4cba0c8bb39baf1849022237f7c`
reproduced and reverse-applied in check-only mode before changes.
The existing localhost:4321 listener remained PID 59916 throughout verification.

| Route | Before | After |
| --- | --- | --- |
| `/hackathons/events/` | Project submissions announced open, live responder link and registration placeholder. The November 22 cutoff and pending session time read as current guidance. | Completion notice and archive link. Challenge briefs, team requirements, both judging rubrics and dates retained. November 22 end-of-day cutoff is historical and its timezone remains unconfirmed. |
| `/hackathons/community/` | Judge, speaker and guest response links, obsolete registration guidance and proposed roles presented as available. A blanket disclaimer did not acknowledge event completion. | Completion notice and archive link, historical eligibility and qualification link, profile approval rules and historical unfilled slots. No new attendance, affiliation or award claim. |
| `/community/submit/` | Live project form link and qualification phase instructions. The disabled preview pointed to the live submission workflow. | Completion notice and historical submission reference. Existing field IDs, disabled fields, privacy rules, eligibility, reproduction, and publication-consent guidance retained. |
| `/community/` | Event intake described as closed only until a service was supplied, with a preparation CTA. | Existing contribution section links to the completed archive and historical submission instructions. Other community links and cards are unchanged. |

Registration and qualification had closed before this task, so the obsolete
Register labels were placeholders, not working register buttons. The changes
remove five active Google Form links across the companions (one each in Rules
and Submission, three in People & Partners). Remote forms and the underlying
portal form configuration were left untouched. No standalone qualification
route exists. Its existing `/hackathons/#qualification`,
`#qualification-guide` and `#github-workflow` destinations remain intact.
The three retired proposals and the general Sponsors page did not expose
AEGYTHON 2026 participant or project intake and were left unchanged.

## Validation and preservation

- Node 24.22.1. Astro check with zero diagnostics, 28-route production build,
  full automated suite (191/191, zero skips), and `git diff --check` passed.
- Chrome passed 128 viewport cases (four routes × eight widths from 320 to
  1440 px × light/dark × JS/no-JS). Keyboard focus and Enter navigation from
  the completion notice reached the archive with and without scripts. All 66
  existing companion fragments resolved in each JS mode (132 navigations).
- Verified every local link and fragment destination on the companions.
  The three retained external destinations returned HTTP 200 under GET.
  No form was contacted, submitted or changed.
- Compared 91 production files with the prior archive candidate, excluding
  Finder metadata. Exactly four HTML outputs changed. All other 24 routes
  and 63 non-HTML outputs were byte-identical. The main archive SHA-256 before
  and after was
  `a57f9f2bcd4b5217ce9ea7ab504c021141f3439d7cd93cf3373fa4c28ed75bb6`.
  No hero, network, completion banner, challenge, disclosure, playback,
  media config, Hackathon 2027, shared navigation, dependency or deployment
  output change. The existing browser fixtures for video/gallery also ran
  as part of the prior archive review; remote video playback was not rerun.
- A credential and private-path pattern scan of built HTML, JS and CSS
  returned no matches. This is not an exhaustive security audit.
  HTTP cache and Magicast findings remain **OPEN**.
- Safari, Firefox, physical devices, and manual screen-reader coverage were
  not verified. HTTP 200 confirms reachability, not access for every visitor.
  No staging, commit, push, PR, merge or deploy. Owner approval remains required.

## Desktop and mobile screenshots

Chrome, dark preference, 1440 px and 390 px. The browser loaded saved static
builds without changing the existing dev server.

| Route | Before desktop · mobile | After desktop · mobile |
| --- | --- | --- |
| `/community/` | [Desktop](../../.community-drafts/postevent-004/browser-1796533253933/before-community-1440.png) · [Mobile](../../.community-drafts/postevent-004/browser-1796533253933/before-community-390.png) | [Desktop](../../.community-drafts/postevent-004/browser-1796533257115/after-community-1440.png) · [Mobile](../../.community-drafts/postevent-004/browser-1796533257115/after-community-390.png) |
| `/community/submit/` | [Desktop](../../.community-drafts/postevent-004/browser-1796533253933/before-community-submit-1440.png) · [Mobile](../../.community-drafts/postevent-004/browser-1796533253933/before-community-submit-390.png) | [Desktop](../../.community-drafts/postevent-004/browser-1796533257115/after-community-submit-1440.png) · [Mobile](../../.community-drafts/postevent-004/browser-1796533257115/after-community-submit-390.png) |
| `/hackathons/community/` | [Desktop](../../.community-drafts/postevent-004/browser-1796533253933/before-hackathons-community-1440.png) · [Mobile](../../.community-drafts/postevent-004/browser-1796533253933/before-hackathons-community-390.png) | [Desktop](../../.community-drafts/postevent-004/browser-1796533257115/after-hackathons-community-1440.png) · [Mobile](../../.community-drafts/postevent-004/browser-1796533257115/after-hackathons-community-390.png) |
| `/hackathons/events/` | [Desktop](../../.community-drafts/postevent-004/browser-1796533253933/before-hackathons-events-1440.png) · [Mobile](../../.community-drafts/postevent-004/browser-1796533253933/before-hackathons-events-390.png) | [Desktop](../../.community-drafts/postevent-004/browser-1796533257115/after-hackathons-events-1440.png) · [Mobile](../../.community-drafts/postevent-004/browser-1796533257115/after-hackathons-events-390.png) |

## Exact POSTEVENT-004 file inventory

- `docs/DEVELOPMENT_LOG.md`
- `docs/qa/HACK-2026-POSTEVENT-004-REVIEW.md`
- `docs/specs/HACKATHON_EXPERIENCE_SPEC.md`
- `scripts/community/design003.test.mjs`
- `scripts/community/fixtures/postevent-preservation.json`
- `scripts/community/phase2.test.mjs`
- `scripts/community/postevent.browser.mjs`
- `scripts/community/postevent.test.mjs`
- `scripts/community/time001a.test.mjs`
- `scripts/site.test.mjs`
- `src/components/HackathonPersonCard.astro`
- `src/components/hackathons/EventClosureNotice.astro`
- `src/components/hackathons/HackathonRules.astro`
- `src/data/hackathonSeo.ts`
- `src/pages/community/index.astro`
- `src/pages/community/submit.astro`
- `src/pages/hackathons/community.astro`
- `src/pages/hackathons/events.astro`

## Combined archive and closure inventory

- `docs/DEVELOPMENT_LOG.md`
- `docs/qa/HACK-2026-POSTEVENT-004-REVIEW.md`
- `docs/qa/HACK-2026-POSTEVENT-REVIEW.md`
- `docs/specs/HACKATHON_EXPERIENCE_SPEC.md`
- `scripts/community/brand001.test.mjs`
- `scripts/community/design002.test.mjs`
- `scripts/community/design003.test.mjs`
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
- `src/components/hackathons/EventClosureNotice.astro`
- `src/components/hackathons/HackathonRules.astro`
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
- `src/data/hackathonSeo.ts`
- `src/pages/community/index.astro`
- `src/pages/community/submit.astro`
- `src/pages/hackathons/community.astro`
- `src/pages/hackathons/events.astro`
- `src/pages/hackathons/index.astro`

The combined patch uses the per-path binary, full-index canonical procedure in the
[previous archive review](HACK-2026-POSTEVENT-REVIEW.md#canonical-diff). The patch
and SHA-256 are retained separately in `.community-drafts/postevent-004/`.
