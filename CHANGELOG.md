# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.4.1] - 2026-12-25

### Changed

- Cloudflare serves the site, which stays online when the server is down: the pages of the tested version are kept as files with their headers, compared with the server, and opened in a browser before each release. The image is still published, to be able to go back.
- A visit event over 4 KB is refused, instead of 64 KB on the server.

## [1.4.0] - 2026-12-24

### Security

- A request body over 64 KB is refused before it is read. The server used to keep any body in memory, up to 128 MB each.

### Added

- The 2027 calendar has the last day to add wishes in the additional phase, 7 September, which the official calendar leaves out and the official questions and answers give.
- A closing hour is also given on the clock of a visitor who does not live on Paris time: 23:59 in Paris is 18:59 in Guadeloupe.
- When two phases are open, as in June and July, both are named.
- The address of the calendar can be copied, for the devices where nothing opens the subscription link.
- When the script cannot run, the page says so and gives the day of the phase it shows.

### Changed

- The next deadline and its countdown are on the first screen, on a phone as on a laptop. On a phone of 390 pixels, the countdown was 1,500 pixels down the page.
- On paper, the calendar takes two pages instead of four, without the buttons, and no phase is cut in two.
- The page loads two font files instead of three, 115 kB in all instead of 174 kB. The same font was served twice, by the site and by the DSFR.
- The text no longer moves when the fonts arrive: the font shown before them has the same width.
- A new version only receives visitors once it answers, and one that cannot start leaves the previous one in place: the image now carries a health check. A server silent for more than five minutes is restarted.
- The page is opened in a real browser before a release, on a wide screen and on a small phone, at several dates.
- Dependencies updated: Nuxt 4.7.1 and VueDsfr 9.4.

### Fixed

- An unknown address showed a blank page. It now says so, in French, with a way back to the calendar.
- An hour is always given as the hour of Paris, on the page and in the calendar export.
- A campaign that is over is said to be over, instead of « out of calendar or not confirmed yet ».
- « 1 jour » and « 0 heure » are written in the singular, and « 1er avril » the French way.
- Links that open a new window say so in their title.
- Headings use the real bold of the font, not the regular one thickened by the browser.
- The notice at the top of the page has its place in the outline that screen readers offer.

## [1.3.0] - 2026-12-23

### Changed

- The page is served without Vue. A 8 kB script (visit counter included) shows the chosen campaign and keeps the countdown, the statuses and the progress up to date; the page looks and behaves the same.
- Only the DSFR rules that the page uses are served: 16 kB of compressed styles instead of 49 kB.
- The Content Security Policy refuses every inline script.
- The image is built once, on `main`, after the checks; the release tag publishes that same image without installing, testing or building again.
- `/health` answers with the running version, and a release is confirmed only once production runs it.

## [1.2.2] - 2026-11-18

### Added

- Structured data (WebSite and WebApplication), web app manifest and touch icons.
- The sitemap gives the date of the last calendar update.

### Changed

- Page title and description name the Parcoursup year (« Calendrier Parcoursup 2027 »), and the canonical address matches the sitemap.
- The stylesheet drops the DSFR utility sheet, whose 2,000 inline icons the site does not use: 49 kB compressed instead of 195 kB, same rendering.
- Fonts, icons, the sharing image, the manifest and the calendar files have their own cache lifetime instead of Cloudflare's four hours.

### Fixed

- The calendar progress bar has an accessible name.

## [1.2.1] - 2026-11-15

### Security

- Security headers on every response: Content-Security-Policy, Strict-Transport-Security, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy.
- iCalendar export strips carriage returns from text values.

### Changed

- Dependencies updated (Vue 3.5.45, Nuxt Plausible 4.1.0, Nuxt test utils 4.4.0, Biome 2.6.8, Playwright 1.65.1) along with their transitive security fixes.
- Bun 1.4.4 and Kaniko plugin 2.3.4 in the build and CI.

## [1.2.0] - 2026-11-09

### Added

- Calendar export per campaign at `/agenda/<campagne>.ics`: subscription (`webcal://`) or download, one all-day event per key date, reminder the day before the main deadlines.
- Source link on each phase card.
- Data consistency tests (date order, source references) and iCalendar export tests.

### Changed

- Campaign 2026-2027 switched to the official Parcoursup 2027 calendar published in October 2026: every date is confirmed, with the bac results (6 July 2027) and the ranking of waiting-list wishes (4 to 7 June 2027) added. The "Période indicative" label is gone.
- Campaign 2025-2026: the information and review phases are marked official, their bounds come from the published calendar.
- The campaign start is no longer called "estimated" when its date is official; wording about estimates is shown only when a campaign still has some.
- The data update date in the footer is written in French.
- Sharing image regenerated from the official 2027 calendar.

### Fixed

- The `?campagne=` address now selects the campaign and follows the selector; the page announced shareable links without supporting them.
- Prerendered page: the clock starts from the build time carried by the payload and switches to the real time after mount, so phase status and countdown no longer depend on the build date and hydration matches.
- A single clock drives the page instead of two intervals.
- The countdown no longer announces every second to screen readers.
- Phase cards: the title and description were shown below the dates because of the DSFR card ordering.
- "Hors calendrier" status shown as information instead of error.

## [1.1.4] - 2026-10-22

### Changed

- Refresh the Nuxt, DSFR, test and build dependencies without changing the campaign data.

## [1.1.3] - 2026-10-08

### Fixed

- Analytics: events relayed to Plausible carry the visitor address in `X-Plausible-IP`; Cloudflare was replacing it with the server address.

## [1.1.2] - 2026-10-08

### Fixed

- Analytics: the first-party event path is `/_w` instead of `/_plausible`, which some content blockers list.

## [1.1.1] - 2026-10-02

### Changed

- Analytics events are sent through the site to the self-hosted Plausible instance (Plausible module 4).

## [1.1.0] - 2026-10-02

- Sharing image generated from the latest campaign (phase timeline, estimated dates flagged), replacing the Parcoursup banner. Open Graph and Twitter tags completed with absolute image URL, dimensions and alt text.
- `images:og` script; the sitemap announced in `robots.txt` is added.

## [1.0.0] - 2026-10-02

First release under the shared versioning of the wissem.pro projects.

- Parcoursup calendar: current phase, next deadline with countdown, campaign progress and every phase in order.
- Campaigns from several years, selectable and shareable by URL.
- Estimated dates of future campaigns marked as such, with sources for official dates.
- French interface built on the DSFR, usable on mobile and with a keyboard.
