# Aircheck Diary

Compare Canadian television schedules on the local station clock, search a full month of titles and inspect the source rows for an airing. [Open Aircheck Diary](https://coolcode.ca/aircheckdiary/)

<!-- coolcode:guide -->
Play Who watched more commercials? with two local broadcasts of Dragons’ Den. Guess which station logged more ad time, then scrub the hour and tap a readout for the original line. Only COM seconds count. Change the stations or shuffle to try another evening. To see the CTV listings trade places, compare Password and Jeopardy! Masters at 8 and 10 p.m. on September 1, 2026. In Across the Dial, The Littlest Hobo had 832 distinct starts on 31 reporting codes in October 2026. A shared feed can appear on many codes.
<!-- /coolcode:guide -->

## Who watched more commercials?

[Play the challenge](https://coolcode.ca/aircheckdiary/?a=CBHT&b=CBUT&date=2026-10-01&t=72000&view=ads&quiz=1) or [open the answer](https://coolcode.ca/aircheckdiary/?a=CBHT&b=CBUT&date=2026-10-01&t=72000&view=ads). The CBC logs list Dragons’ Den episode 21-03 from 8 to 9 p.m. on October 1, 2026, on each city's clock. Halifax logged two more 15-second ads and one fewer 30-second ad. The total commercial time was identical. Both stations also logged 2 minutes 55 seconds of promotions.

| Station | 10 s | 15 s | 30 s | Commercials | Ad time | COM lines within the original file |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Halifax CBHT | 4 | 21 | 14 | 39 | 12m 55s | 462–509 in `CBHT_202610_101121134.log` |
| Vancouver CBUT | 4 | 19 | 15 | 38 | 12m 55s | 465–511 in `CBUT_202610_113259242.log` |

These ranges include intervening promos. Open the station’s log below the replay for the individual records and their physical line numbers in the [October ZIP](https://applications.crtc.gc.ca/OpenData/Television%20Logs/STAR2/2026/2026-10.zip). The local capture was retrieved December 19, 2026. Filings show what each station reported. They cannot measure who watched, how many people saw an ad or which programs they skipped.

- Tap either timeline, drag the slider or move one second with the arrow keys. Play compresses one hour into 60 seconds. The Ad buttons jump between commercial starts on either station. Select a readout to pause and open that exact record.
- Compare any pair of the four local stations on a retained date. A replay needs a full hour within both reporting days. Shuffle hour keeps the stations and picks another archived evening.
- Copy challenge shares the puzzle without the result. Copy result includes the current second. Both links include station codes, reporting date and start time. The browser fetches the usual station files from the site. Guesses stay in memory. The replay fetches no video or audio.

The calculations use a half-open interval starting at the selected second and ending 3,600 seconds later. A spot counts when any part falls inside. The receipt groups the clipped lengths by second. For spots, we use the filed start and duration. For program and segment rows, the end clock takes precedence when present. Commercials (COM) appear above promotions (PRC and PRO), then other records, then the underlying program or segment (including paid programs). The timeline leaves uncovered seconds unfilled. Overlapping spot rows trigger a warning. Each second counts only once, with commercials first. Title search and the national index retain their original definitions.

## Across the Dial

[National title search](https://coolcode.ca/aircheckdiary/across-the-dial/) uses all 218 log files in the [October 2026 CRTC ZIP](https://applications.crtc.gc.ca/OpenData/Television%20Logs/STAR2/2026/2026-10.zip). Of 5,343,856 rows, 309,821 PGR records yield 309,766 distinct title starts. The key is the trimmed, case-sensitive title (columns 37–86), reporting code (7–12), date (13–18) and start (19–24). Search ignores accents and case. Duplicates keep all original lines, including the source file and one-based line number. Counts describe filings only. Segmented shows and paid-program codes are outside this index.

The September national capture retrieved December 24 contains 277 logs. The earlier four-station snapshot remains intact, with a different ZIP digest and 221 logs at retrieval. The distinct snapshots have their own manifest, retrieval date and digest. CRTC can revise its downloads.

The existing monthly job indexes new months alongside the local edition. Read UTF-16 with BOM, UTF-8 or Windows-1252 and retain compact gzip files by title under snapshots/YYYY-MM/national. For an isolated review run `python scripts/national.py 2026-10 /path/to/2026-10.zip /tmp/review-national` with a fresh output folder. Compare manifests before considering a replacement. Rebuild and run `python tests/check_expansion.py` after the regular browser check. Keep older captures. Search input stays local. A selected title changes the URL fragment and fetches one same-site shard.

## Try a comparison

The page opens at 8 p.m. on the first date of the latest archived month. Use the arrows beside the date to move through available reporting days, including across months. Swap the two stations without losing the date or local time. The evening guide shows the programs covering each hour from 6 through 11 p.m. Select any row to see both programs, their actual start and end times and the source records. The time menu also includes program starts outside those hours.

| Local clock on September 1 | Halifax | Vancouver |
| --- | --- | --- |
| [8 p.m. on CTV](https://coolcode.ca/aircheckdiary/?a=CJCH&b=CIVT&date=2026-09-01&t=72000) | Password | Jeopardy! Masters |
| [10 p.m. on CTV](https://coolcode.ca/aircheckdiary/?a=CJCH&b=CIVT&date=2026-09-01&t=79200) | Jeopardy! Masters | Password |
| [6 a.m. on CBC](https://coolcode.ca/aircheckdiary/?a=CBHT&b=CBUT&date=2026-09-01&t=21600) | Information Morning Nova Scotia | The Early Edition (Vancouver) |
| [8 p.m. on CBC](https://coolcode.ca/aircheckdiary/?a=CBHT&b=CBUT&date=2026-09-01&t=72000) | Still Standing | Still Standing |

The before and after buttons select the neighbouring program and update both cards. The title search covers all four stations for the selected month, including distinct segment titles. Select an airing to open the parent program. Open the full schedules to jump to any logged start or copy the comparison link to share the stations, date and time. Search terms stay in the browser. The site fetches public day files and the title index from its own host.

## What the archive covers

Each edition covers a month. The source panel and search follow the selected date. The [archive inventory](https://coolcode.ca/aircheckdiary/data/archive.json) lists available dates and source files for every month. For the original examples above, select September 1, 2026.

The September 2026 CRTC archive contained 221 log files and 74,225,335 bytes. The four selected stations filed 128,048 nonblank records across 120 station-days. They include 5,749 program starts. The original reporting dates run from September 1 through September 30. The archive was retrieved November 19, 2026.

These are licensees’ filed accounts of broadcasts. Titles, misspellings, clocks, durations, record codes and the other fixed-width fields appear as submitted. Opening a source entry gives its original text, physical line number and station filename. The checked-in compressed extracts retain the original station files byte for byte. The inventory also records the ZIP digest.

[Original September ZIP](https://applications.crtc.gc.ca/OpenData/Television%20Logs/STAR2/2026/2026-09.zip) · [Federal data catalogue](https://open.canada.ca/data/en/dataset/800106c1-0b08-401e-8be2-ac45d62e662e) · [CRTC logging guide](https://crtc.gc.ca/eng/5000/tv14.htm) · [Program categories](https://crtc.gc.ca/canrec/eng/tvcat.htm) · [Site inventory](https://coolcode.ca/aircheckdiary/data/archive.json)

## Reading the time and record codes

Both cards use the selected local clock and reporting date. Halifax uses Atlantic time and Vancouver uses Pacific time. In September, 8 p.m. local in the two cities occurs four hours apart. The reporting clock rolls over at 5 a.m. for the two CTV logs and 6 a.m. for the two CBC logs. After midnight, the original reporting date stays on each row. “Next day” means the following civil date. A comparison outside a selected station’s reporting interval displays a gap.

PGR (program), PFS (first segment) and PGI (paid program) start a slot. Consecutive SEG continuation records extend a PFS to its last filed segment end. Each spot is attached to the slot containing its local start. The start and end boundaries define the slot. Adding commercial durations would count the same airtime twice. The interface retains COM, NRN, PRC, PRO and any other filed types. Rows outside a slot remain accessible in the full schedule. Some stations leave the filed end clock blank for spots. The original blank and the filed duration remain visible.

## Build and refresh

Run `python3 scripts/build.py` to build the site from checked-in snapshots without network access. Serve `dist/` with `python3 -m http.server --directory dist`. The build writes one gzip JSON file for each station and reporting date plus one searchable title index per month. Modern browsers open the compressed records on demand.

Run `python3 -m unittest discover -s tests -v` and `node --test tests/*.test.mjs` for the importer and comparison checks. CI also exercises the published layout at a project subpath with Playwright.

The monthly workflow checks the official federal catalogue before importing the next consecutive month, validates every station and builds the edition before saving it. If the next month has not been published, the check succeeds with `awaiting_publication`; the retained data and their retrieval dates remain unchanged. A listed archive that cannot be downloaded still fails. `data/check.json` exposes the actual catalogue check time separately from `data/archive.json` and its archive retrieval dates. Earlier months remain selectable. If an upstream file is missing or changes format, the previous edition stays available. Run `python3 scripts/refresh.py --month YYYY-MM` to retrieve a specified ZIP, or add `--zip /path/to/month.zip --retrieved YYYY-MM-DD` to use a downloaded archive. The workflow supports manual backfills and revised editions.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. The independent scheduler on our Linux server triggers overdue refreshes and checks published freshness; its code and current target list live in [the hub repository](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog). The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->
