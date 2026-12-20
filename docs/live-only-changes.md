# Live-only changes on whitefield.sssihms.org

Changes applied directly to the live database that are **not** reflected in
`design-handoff-v2/` or the `divi-export` import pack. Re-importing an affected page
reverts them.

## 21-Sep-2026 — patient-access pass

Applied directly to the live site because the pages involved are either Theme Builder
layouts (outside the import pipeline entirely) or the home page, which must not be
re-imported — see the warning at the bottom.

| What | Where | In the prototype? |
|---|---|---|
| Header helpline corrected from `080-471004600` (one digit too many) to `080-4710 4600`, now a `tel:` link | Theme Builder header **54939** | n/a — outside the pipeline |
| Footer rebuilt with address, Help Desk + hours, general enquiries, patient/HR/registrar emails, Google Maps link, "How to reach us"; Help Desk and Contact Us added to Quick Links | Theme Builder footer **54940** | n/a — outside the pipeline |
| `Contact` added to the primary nav (menu term **116** → page **71**) | menu | n/a |
| Helpline printed in the home hero; Book Appointment card now carries the number and hours | page **54830** | **no — drifted** |
| Expired 19-Jun-2026 B.Sc Nursing deadline removed from the three places advertising admissions as open | page **54830** | **no — drifted** |
| "Walk-in OPD" removed — OP consultations are by prior appointment only | page **54969** | **no — drifted** |
| Stale COVID RT-PCR requirement deleted | page **735** | **no — drifted** |
| Help Desk page now prints the number it describes | page **52858** | **no — drifted** |
| Patient-enquiry email corrected to `helpdeskblr@sssihms.org.in` | pages **71** (Yoast metadesc), **1214**, **39190**; footer | n/a |

The prototype still carries the superseded copy in four parallel files
(`design-source/sssihms-data.jsx`, `design-handoff-v2/sssihms-data.jsx`,
`design-handoff/sssihms-website/project/sssihms-data.jsx`, `src/sssihms-data.js`).
They need reconciling before any of these pages is regenerated.

## Do not re-import the home page

`scripts/regen-page-json.py` decides whether a section becomes an `et_pb_code` module or an
`et_pb_text` module using the GRID regex:

```
class="[^"]*(auto-grid|faculty-grid|gallery-grid|stat-grid|table-wrap|subnav)
```

The home page's sections (`hero`, `admit-section`, and plain `section`) do not match, so
they are emitted as **text** modules. WordPress applies `wpautop` to text modules but not to
code modules, and it injects stray `<p>`/`</p>` into hand-written markup — which is what
broke the card layouts on 19-Sep-2026. The importer compounds it: it de-duplicates admin
labels by appending "(2)" rather than matching the existing module, so the hero was
*appended* instead of replaced and rendered twice.

Until the regex is widened to cover those classes, or the home page is excluded from the
pack, **the live home page is the source of truth**.

## The `52.148.87.145` migration damage

A past migration replaced `sssihms.org` with the server's IP throughout the database,
producing addresses that look plausible but bounce, and asset URLs pointing at a dead
`webhostbox.net` host.

### Fixed, 21-Sep-2026 — page content

`@52.148.87.145.in` → `@sssihms.org.in` across 24 non-revision rows of `sai_4_posts`
(`sacred@`, `hrblr@`, `radiologyblr@`, `anaesthesiablr@`, `neurosurgeryblr@`,
`registrarblr@`, `shravankumar.m@`). The match was anchored on `@` so it could not touch
the asset URLs, which contain the same IP string but no `@`. Two malformed spellings were
repaired by hand (`...org.inwith` → `...org.in with`, `...org.in/Ph:` → `...org.in / Ph:`).

The Divi **contact form on the Contact Us page (post 71) was delivering to
`hostmaster@52.148.87.145.in`**, so every enquiry submitted through "Write to Us" was
being sent to a non-existent mailbox. It now goes to `helpdeskblr@sssihms.org.in`.

Deliberately **not** rewritten, because they are records of what was actually sent rather
than content: 287 post revisions, 1 `postman_sent_mail` row, and 416 `sai_4_postmeta` rows
of mail logs (`to_header`, `original_to`, `from_header`, `original_message`). Rewriting a
log would falsify it. The 12 `_application` rows were left for the same reason.

### Fixed, 21-Sep-2026 — mail configuration

Six `sai_4_options` rows held the bad domain inside **PHP-serialized** values, where a
string replace corrupts the data: the `s:<len>:` byte-length prefix stops matching and the
option no longer unserialises. `scripts/fix-option-emails.php` instead unserialises, walks
the structure, and lets WordPress re-serialize, refusing to write anything that fails a
round-trip first. Repaired: `wp_mail_smtp` and `postman_options` (sender address on all
site email), `_caldera_forms` and `CF5667d73741237` (form notification recipients),
`itsec-storage` (security alert recipients), `auto_core_update_notified`.

All six verified afterwards as still unserialising to arrays of the expected size.

### Fixed, 21-Sep-2026 — asset URLs

`http://52.148.87.145.in.md-in-25.webhostbox.net/wfd/wp-content/uploads/` →
`https://whitefield.sssihms.org/wp-content/uploads/sites/4/`, with a second rule mapping
the bare `/wfd` prefix (used by `wp-admin` and `wp-login.php` links in the Events Manager
email templates) onto the site root. Applied to 42 non-revision post rows, four `dbem_*`
option templates, and `theme_mods_Divi` — which held the `custom-background` image that
every page requested from the dead host on load.

The target was established empirically, not assumed: uploads for blog 4 live under
`sites/4/`, and the non-`sites` path returns 404.

74 of the 105 distinct referenced files exist at the new location. The other 31 are listed
in [missing-upload-assets.md](missing-upload-assets.md) — they 404 now as they 404ed
before, since the host they pointed at is dead; the rewrite removed a third-party request
rather than recovering a file.

Left alone: 745 revision rows, and `sm_status` (a Google Sitemap Generator status object
that regenerates on the next build).

## 21-Sep-2026 — Phase 2

| What | Where | Status |
|---|---|---|
| `Hospital` JSON-LD on the front page — address, geo, telephone, email, opening hours, `priceRange: Free`, `isAcceptingNewPatients`, specialties, parent Trust | mu-plugin | live |
| Meta descriptions written for the seven key pages that had none (home, For Patients, Help Desk, Get Involved, Sevadal, Departments, Academics) | Yoast postmeta | live |
| "How to Reach the Hospital" — distances, BMTC routes, Gate No. 2, embedded map | page **735**, as a **code** module | live |
| "Patient Stories" — three real published accounts, linked | page **54830** | live |
| "The People You Would Be Serving" — links Get Involved to the patient stories | page **52837** | live |
| Support the Mission (donate) | page **55654** | **draft** |
| Emergency Care | page **55655** | **draft** |
| Coming From Outside Bengaluru | page **55656** | **draft** |

The schema values are all taken from the hospital's own published pages; the geo coordinates
are the ones already in the Contact Us map pin.

### Published 21-Sep-2026

**Support the Mission** (`/donate/`, page 55654) and **Emergency Care** (`/emergency/`,
page 55655) are live, and wired in:

- primary menu — Emergency Care leads *For Patients*; the existing *Donations* entry under
  *Get Involved* was repointed at `/donate/` rather than adding a second near-identical item
- footer Quick Links — both added
- home page — the "Emergency Care — 24/7" card now goes to `/emergency/` instead of the
  generic For Patients page, and "Support the Mission" to `/donate/`
- Get Involved — its two off-site links to the Trust's generic page now go to `/donate/`

**Coming From Outside Bengaluru** (`/outstation-patients/`, page 55656) is live. The
answer on accommodation turned out to be a warning rather than a detail: it is provided
**only for the attendants of admitted in-patients**, so an outpatient travelling for a
consultation must arrange their own stay or plan to return the same day. The page says that
plainly, because someone travelling from West Bengal on the assumption that the hospital
would house them is the person this page exists for.

All three pages are built entirely from `et_pb_code` modules, so `wpautop` cannot reach them.

## 21-Sep-2026 — Phase 3

| # | What | Where | State |
|---|---|---|---|
| 14 | Site search in the header top bar, with an sr-only label | header **54939** | live |
| 15 | Essential Information for Patients in Kannada, Hindi, Telugu and Bengali | pages **55667–55670** | live |
| 16 | Transparency — registrations plus all 15 Trust annual reports, 2010-11 to 2024-25 | page **55664** | live |
| 17 | Our Impact — page shell naming the figures still needed | page **55676** | **draft** |
| 18 | WCAG 2.1 AA pass — contrast, focus, skip link, touch targets, reduced motion | mu-plugin + footer **54940** | live |

### Languages

Rather than translating eight long pages into four languages badly, each language gets
**one** page carrying what a patient must actually know: care is free, nobody should ever
be paid, OP is by appointment with the number and hours, what to bring, where to report,
that emergency needs no call and no appointment, admission timing, revisit rule and
visiting hours. Every heading and paragraph carries a `lang` attribute, and each page links
to the other three and to the English pages.

Reachable from the header top bar on every page, and from the For Patients menu.

A script-contamination check runs over the source strings (the same failure mode as the
discourse transcripts — Devanagari characters landing inside Telugu). It caught one real
case, `सारांశం` for `సారాంశం`, before publishing. U+0964/U+0965 danda are whitelisted as
shared Indic punctuation.

These were published without native-speaker review, at the user's explicit instruction
after that risk was raised. A review by Kannada, Hindi, Telugu and Bengali speakers at the
hospital is still worth doing.

### Accessibility

Contrast was measured with a checker that composites alpha layers and reads gradient stops,
not by eye. The first pass found 19 genuine failures; all are fixed, and a re-run across
nine pages (home, For Patients, Appointments, Donate, Emergency, Transparency, Kannada,
Bengali, Help Desk) reports **zero**.

The interesting part was that the fix is not one colour. `--primary` `#c8813a` fails on
light backgrounds (2.90:1 on paper) but *passes* on the dark panels (5.28:1), so darkening
it globally broke `.quote-attr` and the `.section-dark` eyebrows. The rules are therefore
context-scoped: `#96591a` on light, `#c8813a` retained inside `.section-dark`, `#a4581f`
behind white text, ink on the pale pill, and the admissions gradient restarted at `#a4581f`
because white body text over its light end was 3.15:1.

Also added: a skip link as the first focusable element on every page, `:focus-visible`
outlines (Divi suppresses them in several places), 44px minimum touch targets under 980px,
and `prefers-reduced-motion` support. The a11y CSS loads on `wp_footer` because the shared
page stylesheet is emitted inside the page body and would otherwise win on source order.

### Still outstanding

- **Our Impact** (55676) needs per-procedure costs, state-wise and country-wise patient
  counts, and whichever outcome figures the hospital will publish. The page names each ask
  and states the rules for supplying them — aggregate only, with period, source and
  denominator, and nothing estimated.
- **Coming From Outside Bengaluru** (55656) still needs the attendant accommodation detail.
- Search results pages show the author and a full-page text dump as the excerpt. Functional
  but ugly; worth a template pass.

## 21-Sep-2026 — Search results

The stock Divi/WordPress search had three faults. All are fixed in the mu-plugin.

**No relevance ranking.** WordPress orders search results by date, so "cardiology"
returned a 2019 CME notice and never the Cardiology department page. A `posts_orderby`
filter now ranks an exact title match first, then titles containing the term, then
everything else. Search is also limited to pages and posts, ten per page.

**Excerpts were the whole page flattened to text.** Divi's `truncate_post()` strips tags
but not shortcodes, so every result read
"Home›Departments · CardiologyCardiologyOutpatient, inpatient…". Results are now rewritten
to show the hand-written SEO description where one exists, otherwise a cleaned 32-word
summary with the breadcrumb trail and the repeated banner title peeled off. Descriptions
were added for the main department and service pages, which is the real fix — the
heuristic is only the fallback.

**Author bylines and post dates on every result**, which mean nothing to a patient looking
for a phone number. Removed, and each result now shows its URL path instead.

Also added: a "Search results — N results for X" heading with a search-again box, and a
no-results state that points at appointments, emergency, departments, donating and contact,
and gives the Help Desk number.

### Two things worth knowing for future work here

`$q->is_main_query()` is **unreliable inside the `the_posts` filter** — WordPress assigns
`$wp_the_query` only after `get_posts()` has run its filters, so the main search query
reports false. Test the query object's own `is_search()` instead.

Mutating `post_content` on the objects in `$wp_query->posts`, or on the object handed to
the `the_post` action, **does not change what Divi prints**: `truncate_post()` re-reads the
post through `get_post()`, which returns the cached `WP_Post` instance, a different object.
Both approaches were tried and neither worked. The result markup is therefore rewritten in
an output buffer started on `template_redirect`, which is also the only way to place the
heading, since `loop_start` never fires when nothing matched and Divi's search template
offers no hook that covers both cases.

One trap in that buffer: the idempotency guard must look for the `<div class="…">` element,
not the bare class name, or it matches the class name inside the injected stylesheet and
silently skips the injection every time.

## 21-Sep-2026 — Outstation page completed

`/outstation-patients/` is published and in the For Patients menu. Accommodation is
provided only for attendants of admitted in-patients; the page states that outpatients have
no on-campus accommodation and should arrange their own stay or return the same day.

**Attendant accommodation** is dormitory accommodation in the **Sai Salarpuria block** at
**₹20 per day**. On the day of admission the attendant pays the charge at the
administration area and then goes to the block. The page gives this as two numbered steps.

**Meals** are split three ways, because they work differently for each: food for the
admitted patient is free, along with consultation, investigations, medicines, surgery and
intensive care; **attendants eat at the canteen**; and the canteen also serves outpatients.

### The one place on this site where something is not free

The ₹20 dormitory charge is the only charge named anywhere on the site, so it is stated
precisely and immediately qualified — "for the attendant's dormitory bed only. The
patient's treatment, medicines, surgery, intensive care and food remain entirely free."

A sentence written here a few hours earlier, "There is nothing to pay, and no billing
counter to pay it at", was true of the patient but wrong once the attendant charge was
known. It has been narrowed to the patient. Anything that generalises "everything is free"
beyond medical care and the patient's own food is now inaccurate, and the claim is worth
checking before it is repeated on another page.

## 21-Sep-2026 — Bhagawan menu: Songs & Poems, and the Vahini readers

### Songs & Poems rendered nothing

`/poems/` and its three children — Divine Poetry, Sai Compositions, Padya Sudha — were
banner-only shells. Each held the 37 KB shared stylesheet plus a page banner and nothing
else, about 1.5 KB of real content.

The content was never missing. It had been deployed all along as static payloads at
`/static/poetry-pages/` (divine-poetry 1.2 MB, sai-compositions 1.8 MB, padya-sudha
6.9 MB) — the Divi pages simply never linked to them, and the `/poems/` hub pointed at the
empty shells instead. Fixed by repointing the hub at the static files and giving each shell
an "Open the collection" card, with the file size shown, since Padya Sudha is 6.9 MB and
that matters on mobile data.

### The Vahini readers worked; their navigation did not

The 16 readers render correctly — *Prema Vahini* alone is 190,000 characters with chapter
navigation, and the dc-component runtime and `support.js` are all present and working. The
fault was narrower: the two header links, **← SSSIHMS** and **Bhagawan**, pointed at
`../SSSIHMS%20Website.html#vahinis` and `#bhagawan` — the local prototype file, which
404s on the server. A reader who opened a book had no way back into the site.

Only two files carried it, `Reader.dc.html` (shared by all 16 books) and `Library.dc.html`,
two occurrences each. Rewritten to `/vahinis/` and `/about-hospital/bhagawan/`.

`/static/` sends no `Cache-Control`, so browsers revalidate against `Last-Modified` and
ETag; returning visitors pick the fix up on their next revalidation.

### The deploy script now prevents the regression

`scripts/deploy-static.sh` rewrites those prototype links in `dist/` at deploy time, so the
source keeps working in local preview, and then **fails the deploy** if any reference to
`SSSIHMS Website.html` survives — the same shape as the existing guard against shipping
stats pages still pointed at the CDN. Without this the next deploy would have quietly
restored both 404s.

It also deletes `.DS_Store` before shipping. One was already live under `/static/vahinis/`
and has been removed; they leak directory contents and should never be served.

## 21-Sep-2026 — Poetry pages: the contents lists were inert

The three poetry collections opened and read fine, but **no poem could be reached**.

Each page renders a contents list — 132 entries for Divine Poetry, 51 for Sai Compositions,
**717 for Padya Sudha** — and every poem carries an `id` (`dp-p-1` … `dp-p-718`). But the
entries were drawn by the bundled prototype component as
`<a class="dp-toc-link" data-n="7" data-i="6">` with **no `href` and no click handler**.
`document.querySelectorAll('a[href]')` returned zero on all three pages. The index looked
complete and did nothing; a reader could only scroll, through 6.9 MB in Padya Sudha's case.

`src/poetry-pages/toc-nav.js` wires them up. It sets a real `href` rather than scrolling
from JS, so entries stay keyboard focusable, middle-clickable and copyable and the browser
does the scrolling, and it tracks the current poem with an `IntersectionObserver` so the
list stays in step with the reader.

Numbering cannot be assumed: Padya Sudha lists 717 poems but its ids run to `dp-p-718`, so
the script resolves `data-n` to an id first and falls back to `data-i` as a position. All
717 wire up, none unwired, and the final entry `#dp-p-718` resolves.

The script is in `src/poetry-pages/`, which `build.mjs:83` copies wholesale, and the three
source HTML files now load it. `deploy-static.sh` fails the deploy if any poetry page ships
without it, since the failure is silent — the page looks right and the index just does
nothing.

## 21-Sep-2026 — Clickable cards, and a fix to the TOC script

### Whole-card click targets

On `/poems/` the card headings were not clickable; only the small "Open →" was. The four
cards are now marked `.card-clickable` with their single anchor marked `.card-link`, and the
mu-plugin stretches that one link across the card with an `::after` overlay.

Deliberately **not** done by wrapping each card in an `<a>`: that makes a screen reader
announce the heading, the description and the button as one long link. The overlay keeps one
link per card, leaves the heading a heading, and keyboard focus still lands on the link —
with `:focus-within` outlining the whole card so the focus ring is visible. Anything else
inside a card is lifted above the overlay with `z-index` so it stays clickable.

The styling is opt-in on `.card-clickable`, so the identical `.info-card` grids elsewhere
(For Patients, Get Involved, home) are untouched until the class is added.

### The TOC script gave up too early

The first version of `toc-nav.js` polled 60 times at 250 ms — a 15-second window. Divine
Poetry and Sai Compositions wire up well inside that, but **Padya Sudha's 717 poems can
take longer**, and when they do the script gave up and left the index dead. Exactly the
bug it was written to fix, on the one page where it matters most.

Replaced with a `MutationObserver`, which also handles the bundle re-rendering and dropping
the hrefs again. Padya Sudha now reports 717 of 717 wired immediately.

## 21-Sep-2026 — The three poetry menu links led to dead-end shells

`/divine-poetry/`, `/songs-baba/` and `/sai_padhyam/` all returned 200, so a link crawl
called them healthy. They were dead ends: a banner and a link onward, nothing more. Earlier
today those shells were given an "Open the collection" card, which made them *usable* but
still an extra, pointless hop from the menu.

The three menu items now point **straight at the content**, and the three slugs 301 to the
same place so old links, bookmarks and search results land on the collection rather than a
shell.

### Why not an iframe

The established pattern for these payloads is a Divi page embedding the static file — the
statistics pages do exactly that (`<div class="dash-frame"><iframe src="/static/stats-pages/…">`),
and the poetry pages already `postMessage` an `ssdash-height` for a parent to size them by,
which is clearly what was intended.

It was the wrong fit here. These are long documents with a sticky contents sidebar, and
Padya Sudha holds 717 poems: an iframe either double-scrolls or grows to a height that
breaks the sticky positioning. So they are linked directly, as the Vahini readers are.

### Which reintroduced the Vahini problem, so it is fixed the same way

Linking straight to a static page means arriving somewhere with no site chrome, and these
pages had **no links at all** — the exact stranding this morning's Vahini fix addressed.
`toc-nav.js` now also prepends a slim sticky bar with **← SSSIHMS**, **Bhagawan** and
**Songs & Poems**, plus the current collection's name.

Two bugs of my own on the way, both now guarded:

- the bar silently never appeared, because the `MutationObserver` fires while the document
  is still parsing, when `document.body` is null — `insertBefore` threw and, being the
  first call in `run()`, took the contents-list wiring down with it on that pass;
- so `run()` now wraps each half in its own `try`, and the bar checks for a body first.
  The bar is a convenience and must never be able to break the index.

## 21-Sep-2026 — Vahini series, checked the same way

### The hub had two faults

**15 cards displayed literal `<em>` tags.** The italic markup in every volume's subtitle was
double-escaped, so visitors read `<em>Stream of Love</em> — Short, urgent chapters…` with
the angle brackets showing. Unescaped; 16 italics now render properly and 0 literal tags
remain.

**The cards were not clickable** beyond the small "Read →", the same as the poetry cards.
All 15 now carry `.card-clickable` / `.card-link`.

### The readers' Contents panel was inert

This is the poetry-index bug again, in a different place. Each reader has a Contents panel
of chapter buttons — 73 in Prema Vahini, 42 in Bhagavatha Vahini — and every chapter sits
in the document with an id (`ch-1` … `ch-73`). Clicking a chapter **closed the panel and
did nothing else**, on a page 92,000px tall. Chapter 73 was reachable only by scrolling to
it.

`src/vahinis/reader-nav.js` wires the buttons to their chapters. Notes on two things that
had to be got right:

- **Instant, not smooth.** A `behavior: 'smooth'` jump across Bhagavatha Vahini's 204,000px
  never practically arrives. A chapter jump has to behave like an ordinary anchor.
- **The landing drifts.** These books keep growing as images and later chapters lay out, so
  the target moves *after* the jump — the bigger the book, the further out you land. The
  script re-seats at intervals up to 7s, and only while the target is more than 4px off.
  That took Bhagavatha Vahini's worst case from ~204,000px out to a few thousand.

Residual drift on the largest books is a few screens rather than exact. Landing in the
right region beats not moving at all, but it is not finished work.

### Verified clean

All 15 stubs resolve to an existing data file (74 KB–757 KB) with no orphans, the Library
lists 16 links with none broken and no unrendered templates, and every reader's header
links (**← SSSIHMS**, **Bhagawan**, **Reading Library**) return 200.

`deploy-static.sh` fails if a reader ships without `reader-nav.js`.

### A menu item I broke and fixed

Repointing the three poetry menu items at the static collections converted them from
`post_type` to `custom` links. A `post_type` item inherits its label from the page; a
`custom` one needs `post_title` set — and item 55212's was empty, so **Divine Poetry
vanished from the menu** while the other two, which had explicit titles, stayed. Title set,
and the leftover `_menu_item_object` values tidied from `page` to `custom`.

## 25-Sep-2026 — Old home pages set to noindex

The previous front page and a 2015 leftover were still published and indexable, so search
engines could show visitors the old home page with pre-21-Sep contact details.

| Page | ID | Change |
|---|---|---|
| `/home/` — previous front page (2015–Aug 2026, 268 revisions) | **37** | Yoast `_yoast_wpseo_meta-robots-noindex = 1` |
| `/home-2/` — "Home 2", actually a 2015 Cardiology header/slider stub | **442** | same |

Both stay **published** so they remain reachable for comparison; both now emit
`noindex, follow` (verified), and the live front page (54830) still emits `index, follow`.
Reverting to the old front page remains a one-setting change (`page_on_front` 37).

## 25-Sep-2026 — Fellowship 2026 admissions notice, RGUHS notification, new stipends

Source: RGUHS notification RGUHS/FELLOW/COE/69316/2026-27 dated 22-Sep-2026, and the two
department flyers (Interventional Cardiology; Cardio Vascular Anaesthesia), 2026-27.

| What | Where | State |
|---|---|---|
| Static notice in the home hero, between the free-care band and Vision/Mission: "FELLOWSHIP 2026 ADMISSIONS … Application window 05 October 2026 – 19 October 2026", linking to `/academics/fellowship/#fellowship-admissions`. Static, not scrolling (WCAG 2.2.2). | home **54830**, hero code module | live |
| PDFs uploaded: RGUHS notification **55692**, IC flyer **55693**, CVA flyer **55694** (`uploads/sites/4/2026/09/`) | media | live |
| "Application Status and Contact" (still said Aug-2025, closed) replaced with Fellowship 2026 Admissions: window, RGUHS calendar of events, ₹22,400 RGUHS admission fee, the three downloads, existing contact line. Divi `module_id="fellowship-admissions"`. | Fellowship **255** | live |
| Stipends: CTV Anaesthesia Rs 85,000 → **Rs 1,02,000/- per month**; Interventional Cardiology Rs 1,00,000 → **Rs 1,20,000/- per month** | Fellowship **255**, "Applications and Stipends" | live |
| Anchor fallback script `#fa-anchor-fix`: Divi's on-load hash scroll did not fire; the script scrolls to the section only if the page is still >200px away 1.5 s after load | Fellowship **255** | live |

**Remove or change the home notice after 19-Oct-2026** — it has no expiry.

## 25-Sep-2026 — Follow-ups

| What | Where | State |
|---|---|---|
| ANES-Fellowship: stipend "as per RGUHS guidelines" → **Rs 1,02,000/- per month** (prose + card); "Admission session: July/August" → 2026–27 window 05–19 Oct 2026, classes 02 Nov 2026, link to the RGUHS notification | **681** | live |
| Eyebrow above the stipend cards: "Fellowship in Pediatric Cardiac Surgery" → "Fellowship Programmes 2026–27" | Fellowship **255** | live |
| "No Tuition Fees" pill removed from the B.Sc Nursing card — no tuition fee applies to every course, and the section subtitle already says so | home **54830**, Building Future Healers | live |
| Nursing-only "No tuition fees" removed in three more places: Nursing card, B.Sc Nursing Programme section, "Latest from SSSIHMS" news card. Only the all-programmes subtitle mention remains. | home **54830** | live |
| Interventional Cardiology prose: "Stipend at par with senior residents in this institute" → "a stipend of Rs 1,20,000/- per month" | Fellowship **255** | live |

## 25-Sep-2026 — Header: Trust line into the logo, top bar trimmed

Header Theme Builder layout **54939** (every page):

| What | State |
|---|---|
| Logo image module replaced by a code module: same logo image plus "A Unit of Sri Sathya Sai Central Trust" as text inside the white logo box (`.sssi-logo`, `.sssi-logo-trust`, #7a4a2e on white) | live |
| Separate "A Unit of Sri Sathya Sai Central Trust" text removed from the top bar | live |
| Telemedicine and Blog links removed from the top bar | live |
| Language links (ಕನ್ನಡ हिन्दी తెలుగు বাংলা) moved to the right end of the top bar, where the Trust line was; `lang` attributes added | live |

Pre-change content is kept as a revision of 54939.
| Main menu: "Blog" (page 1458, `/sssihms-blog/`) added as the last item under About Hospital — it lost its only site-wide link when the top-bar link was removed | menu **116**, item **55704** | live |

## 25-Sep-2026 — Logo went black in mobile dark mode

Users reported the logo showing fully black on phones in dark mode. Cause: the logo PNG is
76% transparent pixels with black text, and the site declared no colour scheme, so
Android forced-dark modes (Chrome auto-dark, Samsung Internet) darkened the white box
behind it while the text stayed black.

| What | Where | State |
|---|---|---|
| Logo flattened onto an opaque white background (`Website-full-length-logo-white.png`, media **55705**); original kept | header **54939**, footer **54940** | live |
| `<meta name="color-scheme" content="only light">` + `:root{color-scheme:only light}` — the site has no dark theme, so forced darkening is opted out of | mu-plugin `sssihms_wfd_color_scheme()` | live |

The mu-plugin was backed up on the server before the edit (`/tmp/mu-backup-*.php`).

## 25-Sep-2026 — Home: patient actions section, "We Are Here for You" moved up

Home **54830**. Responds to the patient-centric heuristic evaluation (patient tasks buried
10.6 screens down on mobile).

| What | State |
|---|---|
| New code module "Patient Actions — Your First Visit" directly after Service in Numbers: "How can we help you today?", four steps — call the Help Desk (+91 80 4710 4600, 10 AM–4 PM Mon–Fri) and take an appointment → receive an SMS with date and time → show the SMS to Security at Gate No. 2 at the appointment time → proceed to the Screening / Reception block. Then buttons: Call Help Desk, Emergency, How to reach us (/contact-us/), What to bring (/appointments-admission/), Coming from outside Bengaluru (/outstation-patients/). | live |
| "We Are Here for You" moved from after Building Future Healers to directly below the new section | live |

Process per Praveen 25-Sep-2026; Gate No. 2 and the Screening / Reception block are from the live Appointments page (735).
Mobile position (375 px): "How can we help" 3.4 screens, "We Are Here for You" 10.6 → 5.1 screens.
Section backgrounds still alternate (section / alt / section / alt).

## 25-Sep-2026 — Facility Management Services page; Go Green pages updated

Sources: FMS summary (Admin Office, 24-Sep-2026); Sustainability master report; Solid Waste,
Water, Tree Plantation and Electrical notes; "Water Management" and "Water Conservation
Award Nomination" decks; one photo; OWC and STP videos.

**Figure decisions (Praveen, 25-Sep-2026), where sources conflicted:**
- Aerators: **1,648 aerators + 1,691 taps replaced** (FluxGen), not "1,691 aerators" (FMS email).
- Recharge: **120 percolation wells** (FMS email), not "3 borewell units + 5 pits → 19 → 50"
  (nomination). The nomination's 19/50 roadmap is therefore omitted.
- Water: **FluxGen measured** 17.98% / 17,289 KL (Apr 2025–Apr 2026, baseline 7,396 m³/month);
  the "300 → 280 KLD" figure is not used.
- Trees: live figures kept (108 transplanted, 25 Rudraksha); only "1,000+ plants" added.

**Not used, deliberately:** solar "~1,000 units/day" (conflicts with 3,16,831 kWh in 2025 ≈ 868/day);
"₹9 lakh more per annum" from dry waste (doesn't match the deck's own table); borewell count (7 vs 9);
the water award as a win (it is a nomination); the master report PDF (internal/archival); the
pipe-and-filter image (possibly AI-enhanced — awaiting confirmation); staff email addresses;
the BSWML ₹12/kg arrangement.

| What | Where | State |
|---|---|---|
| New page **Facility Management Services** — intro, six impact cards, five service areas, commitment; linked to Go Green | page **55711**, `/facility-management-services/`; menu item **55712** under About Hospital after About the Trust | live |
| "Sustainability in Numbers" stats + Awards and Recognition; five initiative cards refreshed (solar 280 kW, LED/BLDC/VFD chiller, 120 wells, aerators, H.E.L.P. award) | Go Green **52084** | live |
| "Solar Power Today" — 280 kW, 3,16,831 kWh in 2025, ~10% of electricity, −9.45% consumption | Solar **52658** | live |
| "Eco-Friendly Energy" — LED 5,500, BLDC 550, VFD chiller, pump 50→35 kW, 8,000 L solar water heaters; BLDC fan photo (media **55708**, GPS stripped) | Power Conservation **52973** | live |
| "Water, Measured. Water, Saved." (AquaGen, aerators, before/after table, ₹30/KL caveat) + "All Wastewater Treated and Reused" (300 KLD STP, 150 KLD sullage, KSPCB table); STP video (media **55710**) | Water Use **52966** | live |
| "120 Percolation Wells" — construction and capacity | Rain Water Harvesting **52712** | live |
| "Waste Management Today" (wet/BMW/dry/mixed/Bintix/sewage) + 2024 results table, reduction steps, awards; OWC video (media **55709**) | Waste Management **52680** | live |
| "Prema Taru — Growing a Greener Tomorrow" (1,000+ plants) | Trees **52721** | live |

All seven Go Green pages were checked against their exported copy before writing, and a
pre-change revision saved. Verified: no shortcode leakage, no horizontal scroll at 375 px.
| FMS menu item **55712** moved from About Hospital to **Departments › Services** (last, after HMIS); page breadcrumb changed to Home › Departments › Services › Facility Management Services | menu **116**, page **55711** | live |

## 2026-09-26 — Fellowship flyers withdrawn (corrections pending)
- Page 255 (Fellowship): removed the two flyer entries from the Fellowship 2026 Admissions → Downloads list; only the RGUHS notification (55692) remains.
- Page 681 (ANES-Fellowship): link text "RGUHS notification & flyer →" → "RGUHS notification →".
- Page 54830 (home): notice link text "Details, RGUHS notification & flyers →" → "Details & RGUHS notification →".
- Media 55693 / 55694 left in the library (not deleted); replace when corrected flyers arrive.

## 2026-09-26 — Biomedical waste menu → BMW Tracker plugin pages
Requested via the BMW Tracker plugin session. Plugin pages 54787 (`/bmw-tracker/`) and 54788 (`/biomedical-waste-management/`) not edited.
- Menu 116, item **55204** (Go Green): repointed from page 51982 "Biomedical Waste Report" to page **54788** "Biomedical Waste Management".
- Menu 116, new item **55716** "BMW Staff Login" → page 54787, child of FMS item 55712 (Departments › Services › Facility Management Services).
- Page **51982** `/biomedical-waste-report/` set to draft (not deleted).
- mu-plugin `sssihms-wfd-patient-access.php`: added `sssihms_wfd_bmw_redirect` — 301 `/biomedical-waste-report/` → `/biomedical-waste-management/`. Pre-change backup kept on the server.
- The seven Go Green pages already linked to `/biomedical-waste-management/`; no content changes needed.

## 2026-09-26 — FMS submenu: staff and booking links
Requested by Praveen (also relayed from the Facility Management WordPress session). No page content changed.
- Menu 116, under FMS item 55712 (Departments › Services › Facility Management Services), in order:
  **55719** Dashboard → page 54778 `/maintenance-staff-portal/`; **55720** Guest House Booking → page 55718 `/guest-house-booking/`;
  **55721** Staff Login → custom `/login/` (Theme My Login route, not a page); **55722** Fleet → custom `/fleet/` (separate Apache app);
  then the existing **55716** BMW Staff Login.
- Page cache purged. Server backups kept outside the web root (home directory), per the shared-host rule.

## 2026-09-27 — College of Nursing page: content from the SSSIHC display deck
Source: "College of Nursing - SSSIHC Display.pptx". Page **259** `/academics/nursing-and-allied-health/`; revision saved first; four `et_pb_text` modules inserted before "B.Sc Nursing — 2026–27". Existing modules untouched.
- **Vision & Mission** (deck slide 3, verbatim).
- **Milestones, 2008–2025** — all 30 entries from the deck's four timeline images (slides 4–7), grouped by year. Confirms 1 Sep 2008 = start of College, 4 Oct 2008 = formal inauguration.
- **Sri Sathya Sai Education in Human Values** — programme text, AWR 100–700 curriculum, eight SSSEHV teachers (names only), Counselling the SAI Way, Moral Class (slides 13–19).
- **Classrooms & Laboratories / Life at the College** — lab list + two 6-photo grids.
- Media **55723–55735** (13 photos, re-encoded ≤1600 px, EXIF/GPS stripped; 12 used, library photo unused). Photos with unclear subject not captioned or not used; teacher portraits not used (name-to-photo mapping unverified).
- Not changed: "no tuition fees" mentions (home-page removal of 26-Sep did not cover this page); bottom CTA still reads "Admissions Open 2026–27 … apply by 19th June 2026" — awaiting instruction.

## 2026-09-27 — Nursing: student batches added, admissions marked closed
- Page **259**: new "Our Students — Batches of the College" grid: I Semester (**55736**), III Semester (**55737**), V Semester (55735, moved from Life at the College), IV Year (**55738**). Labels mapped from slide 12 layout; unlabelled centre photo (appears to be faculty) not used. Teacher portraits not used, per instruction.
- Admissions closed: page 259 "Apply Online" button removed; bottom banner on pages **259**, **63** (Academics) and **1458** (Blog) → "Admissions 2026–27 Closed", "Applications … closed on 20th June 2026", enquiry numbers, button → tel:+918028004763. Revisions saved.
- Left as dated notices: Blog 1458 news card "Applications Now Open … Deadline 19th June 2026" (still links the form) and home 54830 "Latest" card (already past tense).

## 2026-09-27 — Department pages: content from the SSSIHC display decks
Same approach as the Nursing page: new `et_pb_text` modules built from the shared stylesheet classes, inserted without editing existing modules (except where noted); revision saved before every write; section backgrounds kept alternating. Photos re-encoded ≤1600 px with EXIF/GPS stripped. **Not used anywhere:** doctor/teacher portraits, patient or caregiver photos, intra-operative images, case studies (consent not confirmed), and any deck figure that conflicts with a figure already on the site.

| Department | Pages | Added | Media |
|---|---|---|---|
| Cardiac Surgery (CTVS) | 116 Faculty, 112 Infrastructure, 590 Achievements | Heads of Department (8); 4 visiting-surgeon legends; theatre/ICU equipment; DNB gold medals, BSc Perfusion ranks, awards; 7 publications + Dafodil valve study; 2021 talks, papers, conferences; outcomes database, COVID masterclass, CPR drive, Healing Little Hearts | — |
| Neurosurgery | 87, 122 Infrastructure, 669 Achievements | Milestones 2001–2022 + early trajectory; Dr. A. S. Hegde; HODs 2001–present; 4 international faculty; wards/OT/equipment; honours; research highlights (NEJM, Radiology, SSSIHMS-model papers); DNB programme | 3 photos |
| Lab & Blood Bank | 412, 1247 Infrastructure, 1256 BSc MLT | Milestones 2001–2025 (deck timeline images); blood bank facts + 3 test-volume trend charts (images); doctors by section; research & CMEs; gallery; equipment by section; MLT graduates & visiting faculty. **1247: placeholder "(Class __ and Class __)" removed.** | 13 |
| OBGYN | 53292 | Chronicles 1976–2025, key expertise, infrastructure photos; legends, HODs, 10 honorary consultants; conferences & presentations, initiatives, conclave photos | 8 |
| Dental | 53304 | Chronicle 1971–2023; scope, infrastructure, yearly department totals 2016–2024; academics, outreach, plans | 4 |
| Physiotherapy | 206 | Chronicles & clinical work (4,28,750 patients Jan 2001–Mar 2025); equipment + photos; former heads, internship, presentations, proposed neuro-rehab centre. Existing textbook sections left in place. | 9 |
| Counselling | 210 | Three-stage process, tools, BRMC beneficiaries Jan–May 2025 (charts); academic model, Dr. Mia Leijssen, Norwich/Mayo/INSEAD/Springer; origins 1976/2001, gratitude, team & training photos | 9 |
| CSSD | **new draft page 55801** `/cssd/` | Generic CSSD functions, process, QC and safety from the deck's 13 teaching posters; poster gallery. Deck has no department-specific facts — left as **draft**, not in menu. | 13 |

Discrepancies found and deliberately not reconciled (awaiting departments): CTVS total 28,362 (deck, to FY 2024–25) vs 30,837 (site); Neurosurgery 34,761 vs 41,185; OBGYN "established 1976" (site) vs department formed 2012 (deck); OBGYN "50–60 deliveries/month" vs 554 newborns in 2024; spellings Vijendra/Vijayendra, Nikhita/Nikita (site spelling used), Ravi/Ravindra Goyal (neurosurgery main page now shows both).

## 2026-09-27 — Poetry pages: contents list on mobile, sticky-bar overlap
`/static/poetry-pages/` (Divine Poetry, Sai Compositions, Padya Sudha) — static files outside WordPress, shared script `toc-nav.js`.
- The bundled page stylesheet hides `.dp-toc-list` below 880 px with no way to open it, so phones had no index. `toc-nav.js` now turns the "Contents" heading into a Show/Hide toggle below 880 px (role=button, keyboard operable, aria-expanded); the list opens in a 60vh scroll box and closes when a poem is tapped. Desktop sidebar unchanged.
- The site bar injected by `toc-nav.js` (sticky, top 0) was covering the page's own sticky toolbar and hiding the search box after scrolling, at all widths. The toolbar is now pinned below the bar, and poem jump offset / desktop TOC top are computed from the real bar heights.
- `toc-nav.js` is served with a 1-year Cache-Control, so the three HTML files' script tag became `toc-nav.js?v=20260927` (only change to those files). Bump the version on any future edit to the script.
- Backups on the VM: `~/toc-nav.js.bak-20260927`, `~/poetry-pages.bak-20260927/`.

## 2026-09-27 — Poetry pages: fixes from an independent code audit
Same three pages. Script now `toc-nav.js?v=20260927b`.
- TOC taps are handled by `toc-nav.js` in the capture phase: one scroll that clears both sticky bars (previously the bundle's smooth scroll and the browser's #anchor jump ran together). Focus moves to the poem, the URL hash is updated, Ctrl/Cmd/middle-click still open a new tab, reduced-motion is respected.
- Toggle, keyboard and link handling are delegated from the document (no per-element wiring to leak or lose on a re-render); the heading carries `aria-controls`; a second copy of the script exits immediately.
- Sticky offsets re-measure through a ResizeObserver (border box) and once per frame on resize, so a late font load or re-wrapping site bar no longer leaves the toolbar under it.
- On a phone the list opens at the current poem and is capped to the space under the bars (`dvh`, `vh` fallback); the page scrolls the heading up under the bars if the list would run off screen. Desktop TOC height also uses `dvh`.
- Removed the script's own IntersectionObserver highlight; it disagreed with the bundle's scroll handler. The bundle's handler (inside each page's base64 bundle) now measures from the toolbar's bottom edge instead of its height, so it allows for the site bar: `var off=(tb?tb.getBoundingClientRect().bottom:0)+30;` — the only change inside the bundles (base64 round-trip verified byte-identical before editing).
- Backups on the VM: `~/poetry-pages.bak-20260927b/` (all four files as they were before this change).

## 2026-09-27 — Poetry pages: fixes from the second audit
Same three pages; `toc-nav.js` only (HTML files changed only in the script tag, now `?v=20260927c`).
- History: a new entry only when the poem changes (re-tapping the same poem no longer adds Back steps); a refused `pushState` falls back to setting the hash.
- Back/Forward between poems moves keyboard focus to the poem now showing (`popstate`).
- Focus on a poem after a jump shows a saffron ring when it came from the keyboard (`:focus-visible`), none after a tap.
- Focus is moved after the smooth scroll ends (`scrollend`, 1 s fallback) — iOS Safari before 15.5 ignored `preventScroll` and jumped mid-scroll.
- With the list open on a phone, the highlighted entry is kept in view inside the list as the page scrolls.
- Removed the list's 120 px minimum height (it overflowed short landscape screens); the open-list page scroll measures the visual viewport.
- Backups on the VM: `~/poetry-pages.bak-20260927c/`.

## 2026-09-27 — Poetry pages: highlight after a search
`toc-nav.js` only; script tag now `?v=20260927d`.
- The bundle's search hides non-matching poems but re-picks the highlighted contents entry only on the next scroll, so a search that did not move the page (e.g. at the top) left a hidden poem lit. After each search input or Clear, `toc-nav.js` fires a synthetic `scroll` so the bundle's own handler re-picks among the poems still showing. No bundle change.
- Backups on the VM: `~/poetry-pages.bak-20260927d/`.

## 2026-09-28 — Faces blurred in four archive photos (History-GH, Dental)
Faces blurred at the hospital's request (the person had been marked out in black on screenshots): `opd-inauguration-1.jpg`, `ganesha-1.jpg`, `ganesha-3.jpg` (History page, 53322) and `dental-inauguration-1.jpg` (Dental page, 53304). Pixelate + Gaussian blur with a feathered edge over the marked area; nothing else in the photos changed.
- Every copy was replaced: the WordPress originals (attachments 55593, 55582, 55584, 55579) with all sizes regenerated from them, `uploads/sssihms-assets/sssgh/`, the higher-resolution copies served by wfd.sssihms.org (`/srv/www/wfd/assets/sssgh/`), and `src/assets/sssgh/` in this repo.
- Site-wide check: all ~23,500 images under `/srv/www` were compared (same-shape candidates, 32×32 greyscale match) — these four photos exist only in those locations. Related event photos were checked by eye for the Dental person; no other appearance found. Different photos of the same person cannot be found automatically (no face recognition).
- Images are served with a 1-year cache, so the page image URLs now carry `?v=20260928` (History: 3 URLs, Dental: 1). wfd.sssihms.org sends no long cache header and its HTML was left unchanged.
- Backups on the VM: `~/history-gh-faceblur-bak-20260928/`, `~/faceblur-bak-20260928/`.
- The unblurred versions remain in this repo's git history (commits before this one).


## 2026-09-28 — Home: multi-specialty surgeries stat 1,700+ → 3,300+
Home page (54830), "Service in Numbers": "Multi-Specialty Surgeries per Year" changed from 1,700+ to 3,300+ at the hospital's request. Only that one value changed.
- Same change made on "Support the Mission" (55654, /donate/) and the draft "Our Impact" (55676) — the only other places the figure appeared.
- Backup on the VM: `~/home-stat-bak-20260928/`.

## 2026-09-28 — Home: second Swami photo replaced
The home page (54830) showed `Swami-with-stethoscope-e1487392181378.jpg` twice — beside the 2003 quote and in "The Guiding Light" portrait. The portrait now uses `2026/09/baba-12.jpg` (attachment 55578: close portrait, orange robe, blessing hand). The quote photo is unchanged.
- Backup on the VM: `~/home-photo-bak-20260928/`.

## 2026-09-28 — About Hospital: trustees and executive committee restored
"More About the Hospital" (page 2) had been migrated as loose paragraphs: the name column of the old Board of Trustees and Hospital Executive Committee tables was lost, several role lines were cut at "Dr."/"Sr.", the Vision/Mission labels were dropped, and the old side-image captions ("Ariel View of Hospital Diwali View") came through as a stray line.
- Rebuilt from the last pre-redesign revision (54281, 23-Jul-2025): Vision and Mission labels restored; both groups shown as name + roles cards (2 columns, 1 on phones), styles scoped with an `ah-` prefix inside the module. The stray caption line was removed (those photos are already in the Campus section).
- Text is as in 54281 except missing spaces fixed ("of Commercial", "Research Foundation", "High Court of") and trailing commas dropped. Membership is as of July 2025 — not re-verified.
- Backup on the VM: `~/about-hospital-bak-20260928/`.

## 2026-09-28 — Genesis: chandelier photo added
The chandelier section of Genesis (page 587) had no photo — none of its revisions back to 2015, nor the wfd prototype, ever had one. Added `2017/09/Onam-2017-with-chandelier-681x1024.jpg` (attachment 10087, from the Whitefield post "Onam 2017 at SSSIHMS": the chandelier in the dome above the atrium pookalam) beside the text, using the page's existing `intro-grid` + `prose-figure` pattern. The image has inline `height:auto;max-height:none` so the 460 px `prose-figure` cap doesn't crop the chandelier out of the portrait photo.
- Backup on the VM: `~/genesis-chandelier-bak-20260928/`.

## 2026-09-28 — Manohriday: 2020 cover restored
The 2020 cover on Manohriday (page 625) had an empty `src`. Set to `2020/01/Manohriday-2020-cover-page-213x300.jpg` (attachment 33805), as in the pre-redesign revision 54635.
- Backup on the VM: `~/manohriday-bak-20260928/`.

## 2026-09-28 — Cardiology: Cathlab Facilities photo
The "Cathlab Facilities" section of Cardiology (page 81) showed `2022/11/ROTABLATOR.jpg`. Replaced with `2026/09/cardio-equip-siemens-biplane-cathlab.jpg` (attachment 55535, the empty Siemens biplane lab; not used elsewhere on the page), alt and caption "Siemens Biplane Cathlab". The Rotablator photo no longer appears on the page.
- Backup on the VM: `~/cardiology-cathlab-bak-20260928/`.

## 2026-09-28 — Cardiology Faculty: photo cards no longer crop faces
On Cardiology › Faculty (page 108) the Honorary and Visiting photo cards used the shared full-width 280 px photo band inside 2-column cards (560×280, `object-position: center top`). Most photos are portrait headshots, so heads and chins were cut off.
- Those two grids now carry a `fac-side` class; a scoped `<style>` in the Honorary module lays photo cards out as a 150×188 portrait beside the text (112×140 on phones ≤480 px), matching the initials cards. The shared stylesheet and the Consultants cards are unchanged.
- Each of the 18 photos has an inline `object-position` computed from its face box (macOS Vision, `sai-photo-band/scripts/detect_faces.swift`) so the face is centred in the frame.
- Backup on the VM: `~/cardio-faculty-bak-20260928/`.

## 2026-09-28 — Cardiology Infrastructure: ATHMA and MedDream PACS
On Cardiology › Infrastructure (page 104) the "e-HIS, PACS and Echo View Sai" section (heading and module label) is now "ATHMA and MedDream PACS", at the hospital's request. Two paragraphs describe ATHMA (replacing e-HIS) and MedDream PACS (replacing Fuji PACS and Echo View Sai), using only facts already on the HMIS page (212), plus a "More about HMIS →" button to `/hmis/`. "Echo" was added to the list of images archived on MedDream, since Echo View Sai is replaced.
- Not changed: the HMIS page's own "The System in Detail" section still describes the old Dedalus EM system.
- Backup on the VM: `~/cardio-infra-bak-20260928/`.

## 2026-09-28 — MSc Echocardiography: Programme Details rebuilt
The "Programme Details" module on MSc Echo (page 54169) was an unformatted dump of the old page: sub-headings dropped, lists flattened into paragraphs, sentence starts lost ("…Echocardiography programme are well-positioned for roles in:", "in Echocardiography at SSSIHMS is…"), four of five career roles missing, and text from sections that were disabled on the old page mixed in.
- Rebuilt from the last pre-redesign revision (54358, 03-Nov-2025), visible sections only: Programme Overview, Key Highlights (11, bold labels), What We Expect from the Student (6), What the Student Can Expect (8), Career Opportunities (intro + 5), closing paragraph. Scoped `pd-` styles inside the module. Wording is the original.
- The old "CLICK HERE TO APPLY M.Sc ECHOCARDIOGRAPHY ACADEMIC YEAR 2025-26" line (a 2025 edumerge form; its link had already been lost) was not carried over — the page's "Join the MSc Echocardiography Programme" section covers applications.
- Backup on the VM: `~/msecho-bak-20260928/`.

## 2026-09-28 — Cardiology Faculty: 15 visiting-faculty photos added, 4 affiliations updated
At the hospital's request, official profile headshots were sourced from each doctor's employer (or, for Patel/Nannapaneni, society/CME faculty pages) and added to page 108 as attachments 55831–55845 (`2026/09/cardio-visiting-<name>.jpg`, resized ≤600 px): Abhiram Prasad, Arvin Narula, Brahmajee Nallamothu, Collin Cowley, David Nykanen, Eric Nordsieck, Hari Chaliki, Jon Donnelly, Krishna Rao, Madhu Reddy, Mehul Patel, Nischala Nannapaneni, Sanket Shah, Satish Goel, Scott Wall. Same `fac-side` card layout; `object-position` from Vision face boxes. Photos are the employers' copyright — consent from the faculty is advisable.
- Affiliations updated from current official pages: Nordsieck → Mercy Clinic, St. Louis; Tisma-Dupanovic → Director of EP Services, Nemours Children's Hospital, Orlando; "Sunil Agarwal" → Dr. Suneil Aggarwal, Barts Heart Centre, London (Cromwell Hospital bio: formerly Liverpool, trained in Puttaparthi); Airey → MercyOne North Iowa Heart Center, Mason City (LinkedIn/directories; no official profile found).
- Not changed: Mehul Patel (left Methodist Le Bonheur; current post unconfirmed), and the uncertain / not-found photos (Dhanekula, Airey, Nayak, Aggarwal; Park, Wijetunga, Tisma-Dupanovic, Swarna).
- Backup on the VM: `~/cardio-faculty-bak-20260928b/`; source files in `~/visiting-photos-20260928/`.

## 2026-09-28 — Cardiac Surgery Faculty: page stylesheet repaired
Cardiac Surgery › Faculty (page 116) rendered as raw text with the CSS printed on the page (and 1826 px wide). The 22-Sep-2026 save (revision 55689, consistent with a Divi visual-builder save) had stripped the `<style>`/`</style>` tags from the "Page Stylesheet" code module and HTML-escaped its contents (`>` → `&gt;` ×6, `&` → `&amp;` ×4 in the Google Fonts URL), which also broke the faculty-card text padding and some nav dropdown rules.
- Fix: re-wrapped the module in `<style>…</style>` and unescaped `&gt;`/`&amp;` inside it only. All content added in that save (Heads of Department, Legends, gallery) kept as is.
- Checked all 390 pages/posts on the site with a Page Stylesheet module: no other page has the problem.
- **Avoid opening these pages in the Divi visual builder** — it rewrites the code modules this way.
- Backup on the VM: `~/ctvs-faculty-bak-20260928/`.

## 2026-09-28 — Neurosurgery Events: "Events in Detail" removed
At the hospital's request, removed the "Events in Detail" text module from NESU Events (page 671) — stale 2022 CME notes (venue, fee, KMC credits, registration dates) carried over from the old page. The rest of the page is unchanged.
- Backup on the VM: `~/nesu-events-bak-20260928/`.

## 2026-09-28 — Anaesthesiology Events: "Events in Detail" removed
Removed the "Events in Detail" text module from Anes Events (page 687): a migration leftover whose event names had been lost (only descriptions remained) and which still carried an old goo.gl registration form link. The "Academic Events" cards are unchanged.
- Backup on the VM: `~/anes-events-bak-20260928/`.

## 2026-09-28 — Radiology SACRED: "About SACRED" removed
At the hospital's request, removed the "About SACRED" text module from Radiology › SACRED (page 547) — old delegate notes (registration mail, Gate-2 entry, breakfast coupons, hotels) carried over from the old page. "A Decade of Radiology Teaching" and "The SACRED Archive" are unchanged.
- Backup on the VM: `~/sacred-bak-20260928/`.

## 2026-09-28 — History-GH: "The Story in Full" rebuilt; Ganesha photo rotated
- "The Story in Full" (page 53322) was a fragment dump. Rebuilt from the last pre-redesign revision (54220, 02-Jun-2025): Introduction (Sathya Sai Speaks vol. 13 quote + 6 paragraphs), Early Days, Excerpts from the Inauguration Discourse, An Excerpt from the Discourse of 10 June 2001 (7 paragraphs), The Move to the SSSIHMS Campus, 2016 (3 paragraphs). Scoped `sf-` styles. Discourse text verbatim; fixed only "event eth least" → "even the least" and "This was clinic was donated" → "This clinic was donated". The old departments list and statistics were not repeated (already in their own sections).
- `ganesha-3.jpg` (attachment 55584, the face-blurred file) was sideways: rotated 90° clockwise (now 1800×1240), sizes regenerated, page URL now `?v=20260928b`. The copies in `sssihms-assets/sssgh/`, wfd.sssihms.org and this repo's `src/assets/sssgh/` were not rotated.
- Backup on the VM: `~/history-gh-rotate-bak-20260928/`.

## 2026-09-28 — SSSGH: "The General Hospital in Detail" removed
The module on /sssgh/ (page 53243) was fragments of the *old* page's content, which was a copy of the SSSIHMS home-page teasers (Cardiology, Neurology, CTVS, Anaesthesia with the old "1700 multi-speciality" figure, Neurosurgery, Radiology, DNB, Nursing, Fellowships) plus a broken 2003 quote — nothing about the General Hospital. Removed; the designed SSSGH sections are unchanged.
- Backup on the VM: `~/sssgh-bak-20260928/`.

## 2026-09-28 — OBGYN: cardiotocography photo rotated
`2022/12/obg-cardiotocography.jpg` (attachment 55764) was sideways; rotated 90° clockwise (now 1138×924), sizes regenerated, OBGYN page (53292) URL now `?v=20260928`.
- Backup on the VM: `~/obg-ctg-rotate-bak-20260928/`.

## 2026-09-28 — Orthopedics: hero photo crop
The hero (`Dr.-Sundaresh-with-Swami.jpg`, 2049×1423 in a 1144×560 `cover` frame) was centre-cropped, cutting off the top of Dr. Sundaresh's head. Added inline `object-position:50% 4%` on that img (page 53288) — both heads in frame; phones already showed the whole photo.
- Backup on the VM: `~/ortho-hero-bak-20260928/`.

## 2026-09-28 — General Medicine: Late Dr. Ramkumar; Dr. Swapna HOD
At the hospital's request (page 53280): Dr. Ramkumar G has passed away and Dr. Swapna is now HOD.
- Hero caption "Dr. Ramkumar G, HOD" → "Late Dr. Ramkumar G — a legend who carried the department for several decades" (photo kept; alt updated).
- His card removed from "The Department Team"; Dr. Swapna (was spelled "Dr. Sapna", Consultant) now "Dr. Swapna", HOD. Archive photo "Bhagawan with Dr. Ramkumar" unchanged.
- The "Dr Ramkumar, KMC, Manipal" on Anesthesiology Achievements (685) is a different person — unchanged.
- Backup on the VM: `~/genmed-bak-20260928/`.

## 2026-09-28 — Dental: second inauguration photo rotated
`2026/09/dental-inauguration-2.jpg` (attachment 55580) was sideways; rotated 90° clockwise (1800×1275), sizes regenerated, Dental page (53304) URL now `?v=20260928`. Backup: `~/dental-rotate-bak-20260928/`.

## 2026-09-28 — Stat grids no longer overflow phones (mu-plugin)
The 2-column mobile `.stats-grid` used `1fr` columns, which cannot shrink below the widest number, so pages with large figures ("1,43,500+", "29.9 Lakh+") scrolled sideways (About Hospital, History-GH, …). Added `sssihms_wfd_stats_css()` to the server-only mu-plugin `sssihms-wfd-patient-access.php` (footer CSS, blog 4 only): `minmax(0,1fr)` columns ≤768 px; smaller value font, gap and padding ≤480 px. (Earlier note blaming the sub-nav bar was wrong — `.subnav-inner` scrolls within itself.) Backup: `~/muplugin-bak-20260928/`.

## 2026-09-28 — Migration "dump" sections: 17 pages fixed
Text modules appended at the bottom of redesigned pages that were dumps of the old page (headings dropped, lists flattened, sentences cut, unrelated/hidden text mixed in). Each compared with the page's last pre-redesign revision; rebuilt with original headings/lists/quotes (scoped `rb-` styles) where the content is real and not shown elsewhere, removed where stale, unrelated or duplicated. Wording from the old pages only (typo fixes).
- **Rebuilt:** Genesis (587) ×3 interviews (Nayak; Rajan Sood Q/R; Ravi Shankar Q/R) · Treatment (733) ×4 (Valve & Vessel Procedures; How Each Group Is Managed; Cranial Surgery Procedures; Paediatric Tumours & Developmental Disorders) · Physiotherapy (206) · DNB (257) · Blood Donation Information (52021) · Sevadal (52845) · Help Desk (52858) · Volunteer Expertise (52990, now the Nishkama Karma quotes) · Careers (65; ~2023 vacancies/pay dropped) · Cardiac Surgery (85) · Neurosurgery (87) · Anesthesiology (89).
- **Removed:** Treatment "Further Detail" · HMIS "The System in Detail" (old Dedalus/Fuji/IMS text) · BSc MIT "Programme Details" · Specialities / Services "… in Detail" (home-page teaser blurbs) · Facilities "Facilities in Detail" (all already shown).
- Checked live on desktop and 390 px: no CSS-as-text, no horizontal scroll.
- **For the departments to confirm** (from the old pages, not re-verified): Blood Bank — 3-month (men) / 4-month (women) gap vs the page's "every 90 days", and 080-28004715; Treatment — AVBD sentence ("pulmonary" dropped as apparently wrong), "handful of centres" and acoustic-tumour claims, in-house psychiatrist; Neurosurgery — 158 beds/38 ICU, "first Neuro Navigation in India", Dr. Ravi vs Ravindra Goyal; Anesthesiology — 6 vs 3 ICUs; Help Desk volumes; Careers WhatsApp 080-28004641 (also listed as HR landline); Genesis "Srivatsan/Srivathsan" and "presently CEO, Vidal Health". External Google-Form links on Volunteer/Careers were not carried over.
- Backups: `~/bulk-20260928/` (`<id>.cur` = before, `new/<id>.new` = after).

## 2026-09-28 — Header menu: duplicate Radiology removed
Menu 116 had Radiology twice — under Departments (55160, with sub-items) and under Services (55177). Deleted item 55177 at the hospital's request. Details saved in `~/menu-bak-20260928/` (item: parent 55176 "Services", position 69, object page 202).

## 2026-09-28 — Physiotherapy: PM lamp-lighting photo removed
At the hospital's request, removed the gallery figure "Sri Atal Behari Vajpayee, PM Lighting the Lamp" (`cdn.sssihms.org/…/2015/05/lighting-lamp-close-up.jpg`) and its caption from Physiotherapy (page 206). Other gallery photos unchanged. Backup: `~/physio-photo-bak-20260928/`.

## 2026-09-28 — Physiotherapy: Advanced Rehabilitation (06-Dec-2025) added
From the hospital's write-up "Inauguration of Advanced Rehabilitation Facility" (file dated 2026-12-06; the text says 06 December 2025, used here). Page 206:
- New module "Advanced Rehabilitation" after "Chronicles & Clinical Work": ₹53.47 lakh suite; six equipment cards (Rehametrics VR, Dyaco 7.0T MED treadmill, Rymo Mobi-L upper/lower-limb robotics, Arjo Maxi Sky 8 m unweighing track, Moto Life cycle-ergometer, recumbent bike); aims; inauguration by Sri R. J. Rathnakar with Padma Shri Dr. V. Mohan, Sri Ramesh Kumar and Dr. Sundaresh D. C.; tour led by Ms. Deepika Rani K.
- Milestones: "6 Dec 2025 — Advanced rehabilitation suite inaugurated…".
- Our Team: added "Head of the Department — Ms. Deepika Rani K, Head of Physiotherapy and Rehabilitation"; "Proposed: Neuro Rehabilitation Centre" card replaced by "Neuro Rehabilitation — Now Open".
- Not used here (other departments): GE MAC 5 ECGs, Appasamy visual field analyzer, PulzCAD demo, SAI SPARSH launch.
- Backup: `~/physio-rehab-bak-20260928/`.

## 2026-09-28 — AntharDhwani archive restored
Counseling › AntharDhwani (page 18101) had been overwritten on 25-Sep-2026 16:19–16:21 by a staff account (revisions 55700–55702) with an old-style block showing only Vol I (Jan 2019) — apparently an attempt to add the missing Vol I cover in the classic editor. Restored the 18-Sep redesign (revision 55394: all 15 issues, Vol I Jan 2019 – Vol XV Jan 2026) and fixed two covers: Vol I now `2019/01/AntharDwani-Jan2019-cover-page-222x300.jpg` (was empty), Vol II now `2019/07/AntharDhwani-II-226x300.jpg` (was showing Vol III's cover). Verified 15 covers, none broken, desktop and phone.
- The 25-Sep version is kept at `~/anthardhwani-bak-20260928/18101.guna-20260925.html`.

## 2026-09-29 — Site Updates tool for staff
Added the mu-plugin `wordpress/mu-plugins/sssihms-wfd-site-updates.php` (deployed): wp-admin › **Site Updates** lets staff add a newsletter issue, a faculty member, an event or photos to an existing section without opening the Divi builder. It detects 93 sections (3 newsletter, 24 faculty, 3 event, 63 photo grids). Tested on draft copies of AntharDhwani, Cardiology Faculty, Radiology Faculty, NESU Events and Physiotherapy (trashed after): each save changed only the inserted card, the count went up by one, text was escaped, and a save against a page that had changed was refused. The browser upload step itself has not yet been run by a logged-in user.

## 2026-09-29 — Site Updates: Remove item
Added a **Remove item** tab to Site Updates: pick a section, tick the items, confirm; only those cards are removed, saved as a revision, and logged as "Removed …" in Recent changes. Media files are kept. Tested on draft copies of AntharDhwani, Cardiology Faculty, NESU Events and Physiotherapy (trashed after): the result equalled the original minus exactly the two ticked cards, removing every item in a section was refused, a stale form was refused, and adding still worked afterwards. The item parser finds all 441 cards in the 93 sections, matching the per-section counts.

## 2026-09-29 — Treatment: Neurology hidden
Neurology services are paused for lack of staff, so the two Neurology sections of Treatment (page 733) — "Neurological Conditions Evaluated and Treated Routinely" and "Neurology in Detail" — were switched off with Divi's `disabled="on"` module attribute. Divi then omits them from the page entirely; the content is untouched and they show greyed out in the builder. **To restore:** re-enable the two modules in the builder, or delete ` disabled="on"` from the two `[et_pb_text` tags. Before-copy: `~/treatment-bak-20260929/733.before.html`; revision 55897. No menu item or separate page offered Neurology.

## 2026-09-29 — Site Updates: fix saves on pages with the missing template
135 pages (34 of the tool's 93 sections) still name `page-template-fullwidth.php`, which the current Divi theme does not have. `wp_update_post` saved the content and then returned "Invalid page template" before creating the revision or running the save hooks, so the tool would have shown an error for a change that had in fact been made, with no revision to undo it. Reproduced on a draft carrying that template, then fixed by passing an empty `page_template` so the check is skipped and the template meta is left alone; the same draft then saved with one new revision. `wp post update` from WP-CLI has the same failure on these pages.

## 2026-09-29 — Appointments & Admission: Metro route
Added a "By Metro" card, first in the How to Reach the Hospital grid on Appointments & Admission (page 735): Namma Metro Purple Line to Sri Sathya Sai Hospital Metro Station (wording from the hospital; no distance or walking time given). Revision 55898; before-copy `~/appt-bak-20260929/735.before.html`.
- Same day, expanded (revision 55899): "close to the hospital. From Majestic (Nadaprabhu Kempegowda station), take a train towards Whitefield (Kadugodi) and get off at the stop after Nallurhalli. Use the exit on the hospital side." Sources: Wikipedia's station article (Purple Line, adjacent stations Nallurhalli / Pattandur Agrahara, an exit towards the hospital). No walking distance added — none found in a reliable source.

## 2026-09-29 — Facilities: Metro route
Facilities (page 734) had no Metro information. Added the same Metro wording as the first point of "Getting to the Hospital". Revision 55900; before-copy `~/fac-bak-20260929/734.before.html`.

## 2026-09-29 — Header menu: Career Opportunities removed from Academics
Deleted menu item 55193 (Academics › Career Opportunities → /careers/) from the header menu (menu 116). Career Opportunities stays under Opportunities (item 55227), so /careers/ is still reachable. Menu backup before the change: `~/menu116-bak-20260929.json`.

## 2026-09-29 — Rain Water Harvesting: percolation well photos
Added two photos from the Water Conservation Award nomination deck (slides 2 and 8) under "120 Percolation Wells" on Rain Water Harvesting (page 52712): a finished well (media 55901) and the joint inauguration with community partners and the OBD team (media 55902, the deck's own caption). Both re-encoded at 2000 px with all EXIF removed — the originals carried GPS. Also added one line from the deck: well sites are chosen using GIS, contour and hydrology studies. The 25-Sep figure decision stands: 120 wells kept, the deck's 3 units + 5 pits → 19 → 50 roadmap not used. Photo height is set by a scoped `.gg-pw` rule (440 px desktop, natural height under 700 px). Revision 55905; before-copy `~/rwh-bak-20260929/52712.before.html`.

## 2026-09-29 — Contact Us rebuilt in the site design
Contact Us (page 71) was still the March-2023 blue Divi layout (old cdn.sssihms.org photo, Google+ link, no Metro). Rebuilt with the shared page stylesheet and sssi-mod modules:
- **Contact Details** — six cards: Patient Help Desk (+91 80 4710 4600, 10 AM–4 PM Mon–Fri, helpdeskblr@), Emergency (come straight in, 24 h — wording from /emergency/), General Enquiries (+91 80 2800 4600, +91 82 9600 4600), HR & Academics (080 2800 4640 / 4641, hrblr@, registrarblr@), College of Nursing (080 2800 4763), Address + Gate No. 2. Every number and address is one the site already publishes (footer 54940, Appointments 735, Emergency, Help Desk); all are `tel:`/`mailto:` links.
- **How to Reach the Hospital** — Metro (same wording as Appointments/Facilities), airports, city stations, the two bus-route tables and "where to get off" carried over from the old page unchanged, plus the map embed from Appointments. Added a line asking visitors to confirm routes with BMTC: the route list has not been re-verified.
- **Write to Us** — the original Divi contact form module kept (still delivers to helpdeskblr@sssihms.org.in), restyled via `module_class="sssi-contact"`; its intro says appointments are by phone.
- **Follow** — Facebook, X (Twitter), YouTube; the defunct Google+ link dropped.
Page-scoped CSS lets the bus tables wrap under 480 px (the shared `.data-tbl tbody td{white-space:nowrap}` pushed the Platform column off-screen). Checked at 1400 and 390 px: no horizontal scroll, no shortcode leakage, one form. The form was not test-submitted, as that would email the Help Desk. Revision 55908; before-copy `~/contact-bak-20260929/71.before.html`.
- Same day (revision 55909): HR & Academics email on Contact Us changed from registrarblr@sssihms.org.in to **academicblr@sssihms.org.in**, at Praveen's request, on this page only. The site footer (Theme Builder 54940) still shows registrarblr@.
- Same day (revision 55910): footer (Theme Builder layout 54940) HR & Academics email also changed registrarblr@ → **academicblr@sssihms.org.in**, link and text. Checked on Home, Contact Us and Emergency. Still mentioning registrarblr@, not changed: library layout 1214, pages 546 (BSc MIT), 679 (Anes DNB), 222 (private), post 1619. Footer before-copy `~/footer-bak-20260929/54940.before.html`.

## 2026-09-29 — Login security: XML-RPC off, usernames hidden, two-factor for admins
Kadence Security logs (network-wide, 30 days): ~20,000 failed logins, 608 lockouts, 2,535 banned IPs; attackers used real usernames (saiadmin, sundaresh, user IDs 1/8/9/18). On 29-Sep alone, 627 wp-login and 3,112 XML-RPC login POSTs. The maths captcha keeps no counters and does not cover XML-RPC. Changes, approved by Praveen:
- **XML-RPC disabled** (Kadence › WordPress Tweaks, network-wide). Checked first: only Whitefield is Jetpack-connected (site 192977901), Automattic servers called xmlrpc ~5 times in a week, and Jetpack Social has no connected social accounts; most XML-RPC "Jetpack" traffic was bots spoofing the user agent. All five live sites: home 200, wp-login 200, xmlrpc 403.
- **Username enumeration blocked** on Whitefield: `?author=N` and `/author/<login>/` now 301 to the home page; author links point home. Added to `sssihms-wfd-patient-access.php`, whose repo copy was first synced with the server (it lacked the colour-scheme, BMW redirect and stats-CSS functions).
- **Two-factor required for all 11 administrator / super-admin accounts** via the new network mu-plugin `sssihms-admin-two-factor.php` and the Kadence two-factor module (activated; app, email and backup codes). Verified each admin reports the requirement and an editor does not. Login email delivery tested first (wp_mail → praveen@ arrived in seconds; every admin's mail domain has MX records). Each admin gets the set-up screen at next login; until they add an authenticator app, a code is emailed.
- Not changed: the captcha plugin (it bundles an admin-only advert/installer for another plugin, "image-optimizer-x" — consider replacing it); an old Administrator account on sssihms.org worth reviewing (done 16-Oct-2026: it now has no role anywhere).
Backups: `~/security-bak-20260929/` (itsec-storage, active modules, previous patient-access plugin).

## 2026-09-30 — Maths captcha plugin removed
At Praveen's request, `wp-advanced-math-captcha` 2.1.9.1 was network-deactivated and its folder moved out of WordPress to `~/removed-plugins-20260930/` (restorable by moving it back and re-activating; its settings row is kept). Reason: it bundled an admin-area advert/installer for another plugin ("image-optimizer-x"), kept no block counters, and did not cover XML-RPC. Login protection now rests on Kadence Security (brute-force lockouts, IP bans), XML-RPC disabled and mandatory two-factor for administrators. Verified on all five sites: home and wp-login 200, no captcha field on the login form. Side effect: the PHP "Undefined array key woocommerce_login…" warnings it printed on every WP-CLI call are gone.

## 2026-10-02 — Website content corrections (from the knowledge-base review)
At Praveen's request, 23 text corrections on 14 Whitefield posts, each an exact string replacement saved with `sssihms_up_save` (revisions created):
- B.Sc Nursing 2026–27 shown as closed (home news card, blog page, Academics card); AHS "admissions paused for 2026–27" added to the home and Academics cards.
- Fellowship page: CTVA description stipend corrected to Rs 1,02,000 (the course box already said so; Rs 1,20,000 is the Interventional Cardiology stipend).
- Telemedicine Bhubaneswar nodal centre PIN 769 010 → 751 001 (Telemedicine and Appointments pages); "Orissa" → "Odisha".
- HMIS described as ATHMA / MedDream / Dynamics NAV on Services and About (was Dedalus / Fuji Synapse / in-house inventory); About trustee "Vijay J. Kelkar" → "Vijay L. Kelkar".
- Typos and wording: "Septemberember" (Bhagawan), AVBD "into the pulmonary valve" → aortic, garbled PTSMA sentence, "Fibrotic" → "Fibreoptic" bronchoscopes, ICD "normal 120 bpm" → "normal resting rate of 60–100 bpm" (Services-Cardiology, Treatment), pericarditis "infection" → "inflammation and thickening" (Treatment, layout 1094).
- Blood donation: interval stated as 3 months for men, 4 months for women throughout.
- BMW tracker plugin public tile label "beds in service" → "occupied beds" (plugin repo commit cb5bf3b); 333 remains the total bed count elsewhere.
Neurology wording left unchanged on instruction (functions part-time). Backups: `~/websitefix-bak-20261002/` (pre-change content of each post + the old plugin file).

## 2026-10-02 — Home page Neurology card
At Praveen's request the Neurology card on the home page (post 54830) now reads "Part-time evening clinic" instead of "Temporarily closed". Backup: `~/websitefix-bak-20261002/54830-pre-neurology.html`.

## 2026-10-02 — Help Desk Answers (staff text bot, search only)
New mu-plugin `sssihms-wfd-helpdesk-answers.php` (in this repo) adds a wp-admin "Help Desk Answers" page on Whitefield. The knowledge-base Markdown files (27, excluding README and the website-issues list) were placed at `/srv/www/kb/whitefield/` outside the web root. These files are kept out of this public repo. 435 passages indexed. No AI service, no data leaves the server, questions are not logged.

## 2026-10-05 — Fellowship 2026–27 flyers and online application form
At Praveen's request:
- Two flyers uploaded to the Whitefield media library as JPG (media 55974 Interventional Cardiology, 55975 Cardio Vascular Anaesthesia; the supplied WebP files are not an allowed upload type on this multisite).
- Fellowship page (post 255), admissions section: "Apply online →" button to the Google Form `https://forms.gle/rT41PUBEWy1aTgQo6` below the application window, and a "Flyers" block (both flyers side by side, each opening full size) above Downloads.
- Home page (post 54830) notice band: "Apply online →" link to the same form, and the existing link renamed "Flyers, details & RGUHS notification →".
The form returned HTTP 401 to an anonymous request on 05-Oct-2026 (form may be restricted to signed-in domain users). Backups: `~/fellowship-flyers-bak-20261005/`.
- Same day, at Praveen's request: form link on both pages changed to `https://forms.gle/fCzCRjNHRFbQDKSL6` (it resolves to the same Google Form as the earlier link; still 401 without sign-in).

## 2026-10-05 — Fellowship application form on the website (replaces the Google Form)
At Praveen's request, new mu-plugin `sssihms-wfd-fellowship-application.php` (in this repo) and a new page **Fellowship Application 2026–27** (post 55980, `/academics/fellowship/apply/`, child of the Fellowship page, same stylesheet and banner) holding the shortcode `[sssihms_fellowship_application]`.
- Same 4 sections and 21 questions as the Google Form "FELLOWSHIP APPLICATION ACADEMIC YEAR 2026-27" (email; courses; photo + personal details; education + CV), plus a declaration/consent checkbox. Text is sent in capitals, as the Google Form asked.
- Each application is emailed to `academicblr@sssihms.org.in` (HTML table of answers, photo and CV attached, Reply-To the applicant, reference `FA26-MMDD-XXXX`); the applicant gets a plain-text acknowledgement. Nothing is stored on the server — uploads go to a private temp folder and are deleted once the email is handed off. Photo JPG/PNG ≤ 2 MB, CV PDF/DOC/DOCX ≤ 5 MB (content type checked).
- Spam: hidden honeypot field and at most 5 submissions per hour per connection (hashed key). The form closes itself after 19-Oct-2026 23:59 IST.
- Text inputs are posted as `fa_<key>`: a field literally named `name` is a WordPress query var and made the page 404 on validation errors.
- The "Apply online" links on the Fellowship page and the home notice band now point to `/academics/fellowship/apply/` (were the Google Form short links).
Tested end to end with mail temporarily redirected to praveen@ (two test applications, attachments and acknowledgements arrived; redirect removed afterwards). Mail is sent from the site's configured sender, cardiacconference@sssihms.org.in.
- Same day: the blank row in the Fellowship page admissions table (post 255) now reads "Entrance exam — 22-Oct-2026 (Thu) Interventional Cardiology; 23-Oct-2026 (Fri) Cardio Vascular Anaesthesia", dates from the official flyers. Backup `bak-255-exam.txt` in the same folder.

## 2026-10-05 — Procedure lists brought in line with the department registers (Jul-2023 to Jun-2026)
At Praveen's request, the treatment and procedure lists were checked against the registers in `~/Documents/Nesu` (cath, CTVS, NESU and multi-specialty classification tables, 01-Jul-2023 to 30-Jun-2026; aggregate counts only) and edited on 9 Whitefield pages: Treatments (733), Cardiology (81), Cardiac Surgery (85), Neurosurgery Services (559), Ophthalmology (53300), OBGYN (53292), Orthopedics (53288), General Surgery (53276), ENT (53284). 57 exact replacements, each matched once against a downloaded copy; each page saved only if unchanged since download.
Rule used: an item stays if the register shows at least one case in the three years; items added are those with 5 or more cases. Outpatient/medical services (refractive errors, medical retina, lasers, dental, paediatrics, neurology) are not in the operation registers and were left as they were.
- **Removed (no case in three years):** PDA coil closure (PDA is closed by device), SAM balloon dilatation, tricuspid balloon dilatation, balloon atrial septostomy; aortic root replacement, aortic aneurysm repair with conduits/grafts, pericardiectomy; giant-aneurysm clipping under cardiopulmonary bypass / circulatory arrest, spinal AVM, ALIF, ulnar nerve release; trabeculectomy / glaucoma surgery, strabismus surgery, intraocular foreign-body removal; pelvic/acetabular trauma, neglected trauma, benign bone tumours, ankle/elbow/hip/wrist arthroscopy; intestinal perforation; Caesarean hysterectomy, assisted breech and twin deliveries, EUA, cervical-tear suturing (OBG text rewritten).
- **Added (done, previously not listed):** ASD/VSD/PDA/RSOV device closure, MAPCA coiling, peripheral/carotid/renal stenting and TEVAR/EVAR, coarctation stenting, CRT-D, conduction-system pacing, battery replacement/lead revision; Ebstein repair, epicardial pacing leads, RVOT reconstruction, pericardial effusion drainage, lung wedge resection/bullectomy (replaces "lung resection"); STA-MCA bypass/EDAS, awake craniotomy, PLIF/TLIF incl. minimally invasive TLIF; pterygium surgery; ENT "Common operations" card; General Surgery list from the register; Urology card on the Treatments page ("Two More Departments" → "Three More Departments"); "TVAR/EVAR" typo → "TEVAR/EVAR" on Cardiology.
- Treatments page banner now states the lists cover July 2023 – June 2026.
Not changed: the old unlinked pages Services – Cardiology (650) and Services Cardiac Surgery (523); the Neurosurgery milestones (history); the disabled Neurology modules.
Caveat: some register rows are unnamed or unclassified (CTVS 418, NESU about 200, cath 187), so a rare operation could sit among them. Backups: `~/procedures-update-bak-20261005/`.
- Same day, at Praveen's request: the two old unlinked pages **Services – Cardiology (650)** and **Services Cardiac Surgery (523)** were moved to the WordPress trash (restorable from Pages › Trash). Menu item 599 "Services" in the unassigned "Cardiac Surgery" menu (29, used by old layouts and the CTVS Blog page) pointed at 523; it now points to the Treatments page (733).

## 2026-10-07 — Fellowship applications kept on the server, Excel/ZIP export, Google Drive copy
At Praveen's request, `sssihms-wfd-fellowship-application.php` now also **keeps** each application (until 06-Oct it emailed and stored nothing):
- Answers saved as a private post of type `sssihms_fa_app` (title = reference); photo and CV in `/srv/www/fellowship-applications/<reference>/` (www-data, 0750, outside every web root). Uploads are staged in `.incoming-*` inside that folder because Apache runs with PrivateTmp, so a /tmp folder could not be renamed into it.
- The email to academicblr@ is unchanged. If the email fails but the application was stored, the applicant still sees "Application received" (it is in wp-admin).
- New wp-admin menu **Fellowship Applications** (editors and administrators): list with photo/CV download links, **Download Excel (.xlsx)** (one row per application, every answer, bold frozen header, filter; all cells are text so nothing typed becomes a formula) and **Download all photos & CVs (.zip)** (one folder per application).
- **Google Drive (not yet connected):** `wordpress/apps-script/fellowship-drive.gs` is a Google Apps Script web app that saves each application's files in a Drive sub-folder and adds a row to a "Fellowship applications 2026-27" Google Sheet. Administrators paste its /exec URL on the admin page; a shared secret generated by the plugin (wp_option `sssihms_fa_drive`, not in this repo) authenticates the calls. New applications are copied by WP-Cron about a minute after arriving; a button copies pending/failed ones.
- Applications made between 05-Oct and 07-Oct-2026 exist only in the academicblr@ mailbox.
Tested with one synthetic application with mail suppressed (stored, Excel opens in openpyxl and LibreOffice, ZIP correct, anonymous request refused); the test record was set to draft and its files moved to the backup folder. Backup: `~/fellowship-storage-bak-20261007/`.
- Same day: **Google Drive connected.** Apps Script project "SSSIHMS Fellowship applications to Drive" created with clasp in **humanresourcesblr@sssihms.org.in** (Praveen's choice), deployed as a web app (execute as owner, anyone may call; calls without the secret are rejected). `setup()` was run there once; it created the folder "Fellowship applications 2026-27" in that account's My Drive with the spreadsheet inside. The /exec URL is saved in wp_option `sssihms_fa_drive` (not in this repo). Fix: Apps Script replies with a 302 that must be fetched with GET; WordPress re-POSTed it (HTTP 400), so the plugin now follows that redirect itself. One synthetic application (FA26-1007-8MFQ, "ZZTEST DELETE ME") went through to Drive; its server record was set to draft, but its Drive sub-folder and spreadsheet row remain for Praveen to delete. `wordpress/apps-script/` also has the `appsscript.json` manifest; to change the script, edit the repo copy, fill in SECRET in a scratch copy, `clasp push`, then `clasp deploy -i <deployment id>` so the URL stays the same.

## 2026-10-08 — Online job application form (Career Opportunities)
At Praveen's request, new mu-plugin `sssihms-wfd-job-application.php` (in this repo) and page **Apply Online** (post 55998, `/careers/apply/`, child of Career Opportunities 65, same stylesheet; own banner) with shortcode `[sssihms_job_application]`.
- One form for four categories (Nursing; Doctors; Technicians & Allied Health; Administrative & Support). Common sections: position, personal details, languages, education, experience including **current monthly salary**, availability (joining date, shifts, accommodation), **service in the Sri Sathya Sai Organisation** (Yes/No + details) and **how long they would like to serve if selected**; then CV (required), certificates PDF and photograph (optional). Each category adds its own questions (registration numbers, specialty, field, computer skills…), shown only for the chosen category; other categories' answers are ignored by the server.
- Open all year. Each application is emailed to **humanresourcesblr@sssihms.org.in** with the files attached (reference `HR<yymmdd>-XXXX`); the applicant gets an acknowledgement. Not asked: Aadhaar/PAN/bank, religion, caste, marital status, parents' names.
- Kept on the server (private post type `sssihms_ja_app`, files in `/srv/www/job-applications/`). wp-admin **Job Applications**: filter by category, status per application (New / Shortlisted / Selected / Not selected), Excel with one sheet per category, ZIP of files, Drive retry.
- Copied to Google Drive folder **"Job applications"** (humanresourcesblr's My Drive, created on first use) with its own spreadsheet, through the same Apps Script web app (now version 2: `form: "jobs"` routes to the jobs folder; nothing is ever deleted by the script).
- **Retention:** a daily WP-Cron job deletes applications **not marked Selected** from the server 6 months after they arrive. At Praveen's instruction the **Drive copies are not deleted**.
- Careers page (65): "Apply online →" button and one sentence added above the existing postal/email instructions ("To apply, send…" → "You can also apply by sending…"). Backup `bak-65.txt` in `~/job-application-bak-20261008/`.
Tested with one synthetic nursing application (mail suppressed): validation, storage, Excel (4 sheets), Drive copy, and retention (record back-dated 7 months → removed from the server). Its Drive sub-folder "HR261008-C5ZM - ZZTEST DELETE ME" and spreadsheet row remain for deletion by hand.
- Same day, from HR's marked-up `Careers.docx` (Part 1, Career Opportunities page 65), at Praveen's request: banner tagline "Serve with purpose…" removed; "Who We Seek / A Calling, Not Just a Job" block (six values) removed; "Working at SSSIHMS" now reads "To apply, send your resume to hrblr@sssihms.org.in and upload your details through the application form below:" with an **Application Form →** button to `/careers/apply/` (HR's document linked a Google Form, `forms.gle/43ZLdcm9QhtfhZmT7`; Praveen asked to keep the website form instead); Postal Address removed; Contact HR "WhatsApp: 080-28004641" → "Landline: 080-28004641 / 080-28004640" (HR wrote "/40"). Backup `bak-65-careers-docx.txt` in `~/job-application-bak-20261008/`.
  Not changed: the separate Opportunities page (1159, `/opportunities/`), whose vacancy notice HR deleted in Part 2 of the same document.
- Same day: **Vacancies module.** wp-admin › Job Applications › **Vacancies** (private post type `sssihms_vacancy`): HR adds/edits/closes/trashes vacancies (position, category, department, number of posts, qualification, experience, other details, optional last date) with an optional flyer (JPG/PNG/PDF ≤ 5 MB, saved to the media library). Shortcode `[sssihms_vacancies]` in a new code module on the Careers page (65), above "Working at SSSIHMS", shows open vacancies as cards (flyer image, facts, "Apply for this post →" to `/careers/apply/?vacancy=<id>`, which pre-fills position and category) and outputs nothing when none are open. Vacancies past their last date are hidden automatically; the Careers page cache is flushed on every change and daily at 00:05 IST.
  New role **HR Recruitment** (`sssihms_hr`: read, upload_files, sssihms_hr) sees only Job Applications and Vacancies; administrators and editors were given the `sssihms_hr` capability (the Job Applications screens now check it instead of edit_others_pages). Tested with a synthetic vacancy via WP-CLI (card, pre-fill, expiry); trashed after. Flyer upload through the browser not yet exercised. Backups `bak-65-vacancies.txt` and the previous plugin in `~/job-application-bak-20261008/`.
- Same day, at Praveen's request: **/opportunities/ (page 1159) now 301-redirects to /careers/** (`sssihms_wfd_opportunities_redirect()` in `sssihms-wfd-patient-access.php`). HR had withdrawn its undated Cardiology vacancy notice and Google Form in their review. The page itself and the "Opportunities" menu item are unchanged; the menu item now lands on Careers through the redirect. Backup of the previous plugin in `~/job-application-bak-20261008/`.

## 2026-10-08 — Content from the Ideal Healthcare conference presentations (Jun-2025)
At Praveen's request, from the presentations at the "Global Conference on Sri Sathya Sai Ideal Healthcare" (June 2025). Photos extracted to `~/Documents/Presentation-Photos_2026-10-08/` (local only; 321 images, one folder per presentation).
- **Neurosurgery (87)** — new "Illustrative Cases" module (Dr Sumit Thakar's four case slides: brain abscess in cyanotic CHD, ruptured ACoA aneurysm, intramedullary spinal cord tumour, endovascular basilar aneurysm / CCF; ages kept, no names; three scans checked for burned-in identifiers — none) before "Education in Neurosurgery"; team-strength line under "Neurosurgery at Scale"; team photo above "Heads of Department". The page's register figure (41,185 procedures since 2001) was kept; the presentation's 34,761 (Jun-2025) was not used. The patient-and-family photo on the case slide was not used.
- **Neurosurgery Infrastructure (122)** — new "Neuro-rehabilitation Centre" module (equipment by category) with the equipment collage.
- **DNB Neurosurgery (562)** — training free with stipend; 14 graduates, 5 in training (Jun-2025).
- **HMIS (212)** — two new modules from Subramaniyan M's talk: "Using Data to Improve Care" (clinical and resource dashboards, predictive tools, NABH quality indicators) and "Standards and the Road Ahead" (HL7/FHIR, DICOM, SNOMED/ICD, ABDM; IT Act/SPDI, EHR Standards, DPDP; AADI & NAMAH, InSAIghts; IT timeline 1991–2025). The dashboard screenshots were not used (patient-level rows).
- **Telemedicine (214)** — cost-effectiveness finding for post-neurosurgical follow-up.
- **Counselling (210)** — "about 50,000 patients in its first 23 years" (Umesh Rao).
- **GH Statistics (53326)** — cumulative figures moved from Aug 1976–2022 to Aug 1976–2024 using Dr Geetanjali's charts (three periods summed): OP 38.3 lakh+, admissions 71,216, deliveries 20,731, surgeries 48,271; OBG 8,296 (+3,667 caesareans, 1,318 sterilisations), ophthalmology 9,442, general surgery 7,952, ENT 7,519, orthopaedics 5,626, urology 2,407, plastic 2,044. Plastic surgery and sterilisation totals match the previous page exactly. Caveat: the implied 2023–24 increments (≈1.5 lakh OP and ≈4,200 admissions a year) are higher than the 2017–24 averages in the same charts (≈1.05 lakh, ≈3,000), so the previous "to 2022" figures may have run to an earlier date; to be confirmed with the General Hospital.
Media 56007–56011. Backups: `~/presentations-content-bak-20261008/`.
- 09-Oct-2026, at Praveen's request: **Hospital Overview (post 2)** — new "International Collaborations" code module before "More About the Hospital": the two MoUs signed in Tokyo on 20-Jun-2025 (Institute of Science Tokyo, Department of Cardiovascular Surgery; University of Chicago Medicine, Heart and Vascular Center), with signatories and witness, purpose, and the five forms of cooperation as worded in both MoUs (including "collaborative study in medical robotics"). The MoUs name SSSIHMS Prasanthigram; Praveen confirmed they cover both hospitals. Images are crops of the two logos only (media 56023, 56024); the signature pages were not published. Backup `bak-2-mou.txt` in `~/presentations-content-bak-20261008/`.
- 09-Oct-2026: five fellowship CVs received by email before the website form existed were copied to the Drive folder "Fellowship applications 2026-27" through the Apps Script (references FA26-EMAIL-01…05; only name and course in the spreadsheet). They are not in wp-admin.

## 2026-10-09 — Job application form: HR's feedback
At Praveen's request (HR feedback forwarded in chat), `sssihms-wfd-job-application.php`:
- Removed: "Position applied for", "Department preferred", "How did you hear about us?", section 6 Availability (joining date, shifts, accommodation) and section 7 Service (seva yes/no + details, how long they would serve) — HR: these are for the in-person discussion after shortlisting. Section 1 is now "Category".
- "Full name" → "Full name (as per Aadhaar)".
- Registration moved to Education: "Council registration number" and "Registered with (council)", required for Doctors and Nursing only (server check + form script); the separate nursing/doctor/technician registration questions were removed.
- An application started from a vacancy card records the vacancy (hidden field → "Vacancy" column); the email subject uses the vacancy or "General application". Admin list column "Position" → "Vacancy" (falls back to the old "Position applied for" answer).
- Excel export keeps answers to removed questions as extra columns, so the six applications received on 08/09-Oct keep every answer.
- Apps Script v3 (same deployment): rows are matched to spreadsheet columns by name, adding columns for new questions, so changed questions no longer shift the Drive spreadsheet.
Tested with two synthetic applications (mail and Drive blocked by a temporary guard): registration required for a doctor, not for an administrative applicant.
**Incident during clean-up:** the clean-up command set every stored application to draft — including three real ones (HR261008-UMVU, HR261008-DO3F, HR261009-31YW) — and moved HR261009-31YW's files into the backup folder. All three were restored within minutes (status, reference, original post dates incl. GMT for the 6-month retention, Drive links, files). HR261008-DO3F's Drive copy, which had timed out on 08-Oct, was retried and succeeded; all six real applications are now in Drive. Test records 56026/56027 remain as drafts. Backup of the previous plugin: `~/job-form-hr-feedback-bak-20261009/`.

## 2026-10-11 — sssihms.org (blog 1) homepage rebuilt in the Prasanthigram web brand
Not Whitefield: this is the network's root site, **blog 1, page 31** (`--url=sssihms.org`). Source of truth is
`portal/build.py`; the page is one `et_pb_code` module, so it is not visually editable in Divi.
- Copy carried over verbatim (the build asserts it), except, at Praveen's request: four spelling fixes, "free" →
  "no charge" (4 places), and the "24/7 Emergency Care" panel dropped. Added the settled strip line "Tertiary care,
  provided at no charge to the patient." and a **Sister hospitals** section (SSSGH Puttaparthi, SSSGH Whitefield,
  Sri Sathya Sai Mobile Hospital), each fact sourced from that hospital's own site (sources listed in build.py).
- Media **371–373** uploaded to blog 1 (`uploads/2026/10/`): the three sister-hospital photos from sssgh.org's library.
- Page meta changed: `_wp_page_template` default → `page-template-blank.php` (hides the Divi header/footer; the page
  carries its own), `_et_pb_page_layout` `et_right_sidebar` → `et_full_width_page`.
- The page links its own Playfair Display/Lato stylesheet — blog 1's theme loads only Open Sans.
- Written with `--user=praveen` (super admin) so kses does not strip the `<style>` block; stored content verified
  byte-identical to the payload. Caches purged: `et-cache/1/1` and `cache/page_enhanced/sssihms.org` only.
- Backup of the previous content and meta: `~/sssihms-org-bak-20261011/` (also `portal/backups/`, not committed).
- Open: sssmh.org.in's TLS certificate expired 05-Oct-2026, so its "Visit site" link shows a browser warning.

## 2026-10-11 — Fixes from the website audit (Codex, 11-Oct-2026)
At Praveen's request, the items the web team could fix without a hospital decision (`output/pdf/SSSIHMS_Whitefield_Website_Audit_2026-10-11.pdf`):
- **Homepage (54830)** — card links go straight to their pages: Book Appointment → `/appointments-admission/` ("How to Book (by phone) →"), Telemedicine → `/telemedicine/`, Sevadal → `/sevadal/` ("About Sevadal"), Volunteer Expertise → `/volunteer-expertise/`. Card text unchanged.
- **Header layout (54939)** — "Staff Services" link in the utility bar, before the language links, to `/facility-management-services/` (dashboard, guest house, staff login, fleet and BMW tracker links already there).
- **Contact (71)** — the "Write to Us" form title was a second `<h1>`; now `title_level="h2"`.
- **Combined statistics (55368)** — collapsible "Text summary of this dashboard" under the iframe: the four department totals, periods and second measure, the 1,95,100 total, and the dashboard's own caveats (compiled 18-Jun-2026, 2026 partial, sessions vs procedure records, 2020 classification change). Figures copied from the dashboard's data; the four totals sum to 1,95,100.
- **Yoast meta descriptions** for 11 pages that had none: 55980, 663, 590, 55667–55670 (in the page's own language, built from phrases on the page), 54788, 55998, 55368, 52990.
- **Patient-access mu-plugin** — `sssihms_wfd_page_lang()`: Kannada/Hindi/Telugu/Bengali pages declare `lang="kn|hi|te|bn"` on `<html>`, with the Divi header and footer marked `lang="en"`.
Not changed: the Biomedical Waste page's second `<h1>` comes from the `sssihms-bmw-tracker` plugin (separate source tree). Privacy notices for the job and fellowship forms are drafted in the emails to HR and the academic office, not published.
Backups: `~/website-audit-fixes-bak-20261011/`.

## 2026-10-12 — CIS Tokyo 2026 and Dr. Sola's faculty profile
At Praveen's request (GE HealthCare's thank-you email of 12-Oct-2026 to the Director, and Dr. Sola's CV dated Jun-2026):
- **Events — Cardiology (713)** — "International" block at the end of "Conferences & Teaching Programmes": Collaboration & Innovation Summit (CIS) 2026, Tokyo, organised by GE HealthCare; Dr. Srikanth Sola and Dr. Prayaag Kini as key speakers. Three photos from GE (media 56046–56048). Only the "Heart Fat & Coronary Risk" photo names its speaker (Dr. Sola, matched to his portrait and to his GE epicardial-fat project); the risk-scoring talk photo is captioned without a name. Date (19-Sep-2026), the summit description and Dr. Sola's topic (cardiac fat as a CT imaging biomarker for CAD) added from GE's invitation letter to the Director; Dr. Kini's topic in that letter was tentative and does not match the risk-scoring slide, so his talk is described only as part of "cardiac CT and echocardiography". Later the same day Praveen gave Dr. Kini's talk title, added: "Generating Excellence through Genuine Echocardiography". Praveen confirmed the risk-scoring photo is Dr. Kini; caption now "Dr. Prayaag Kini presenting at CIS 2026".
- **Faculty — Cardiology (108)** — Dr. Sola's honorary card: new portrait (media 56049, cropped 4:5 from the photo supplied), role "MD FACC · Honorary Senior Consultant Cardiologist", current post "Chief Cardiologist, Dr. Sola's Heart Clinic, Bengaluru", and a collapsible "Profile" written only from the CV (SSSIHMS 2008–18 and honorary since 2018; Louisville, Stanford, Duke, Emory; Cleveland Clinic; ABIM; imaging work, 45 peer-reviewed papers; EchoSai.org; IAE/IACVI executive committees; GE HealthCare AI epicardial-fat project since 2025). First faculty card on the site with a profile.
Backups: `~/cis-tokyo-sola-bak-20261012/`.

## 2026-10-12 — Cardiac Surgery Infrastructure showing CSS as text; shared page stylesheet moved into the mu-plugin
- **Incident:** at 16:43 and 16:45 the department account `ctvsblr` (editor) saved Cardiac Surgery Infrastructure (112) in the Divi builder (caption "Cardiac surgery in progress" → "Cardiac ICU - Paediatric Patient"). Editors lack `unfiltered_html` on this multisite, so kses stripped the `<style>` tags from the "Page Stylesheet — shared, do not edit" code module and the whole stylesheet printed as text. Restored from revision 55741 with the department's edits kept. It was the only page affected.
- **Fix (Praveen chose the long-term option):** the stylesheet is now `wp-content/mu-plugins/sssihms-wfd-assets/page.css`, linked by `sssihms_wfd_page_css()` (patient-access mu-plugin) on `et_before_main_content`, where the module sat, so it still loads after Divi's head CSS. It loads only on posts with meta `_sssihms_page_css = 1`.
- All 126 copies of the module (119 plain, 7 stored with Divi line-break holders) were checked identical to `page.css` after whitespace normalisation, then removed from the content and each post flagged (121 published, 5 drafts). Checked afterwards: all 118 published pages that render load `page.css` and show no CSS text; the other 3 (divine-poetry, sai_padhyam, songs-baba) 301 to static pages.
- **New pages:** a page built from scratch, or copied from a page's content without its meta, needs `_sssihms_page_css = 1` to get the styles (`wp post meta update <id> _sssihms_page_css 1`).
- **Still exposed to editor saves (not changed):** 26 pages have their own `<style>` blocks in other code modules, 17 have `<iframe>`s (statistics dashboards, maps) and the fellowship page has a `<script>`; an editor saving one of those pages in the builder strips them.
Backups: `~/ctvs-infra-style-bak-20261012/`, `~/page-css-move-bak-20261012/` (previous mu-plugin + `pages/bak-<id>.txt` for all 126).
- **Same day, the rest of the editor-save exposure** (at Praveen's request), patient-access mu-plugin + 43 pages:
  - **Component `<style>` blocks** (26 pages, e.g. `.rb-h` ×17, `.gg-stats` ×7, faculty `.fac-side`, contact `.ct-tel`) moved from code modules to post meta `_sssihms_page_css_extra`, printed as `<style id="sssihms-page-css-extra">` right after `page.css` (same hook, priority 2), in original order.
  - **`<iframe>`s** (17 pages: 12 statistics dashboards, 3 poetry embeds, 2 Google Maps) replaced by `[sssihms_embed src=… title=… style=… width=… height=… loading=… referrerpolicy=…]`. It renders only same-site paths and `maps.google.com/maps?` / `google.com/maps/embed?`. Checked: a kses pass keeps the shortcode, and it renders the same iframe.
  - **Fellowship (255)** `fa-anchor-fix` script removed from the content; printed by the mu-plugin in `wp_footer` on page 255.
  - **Inline `style` attributes:** `safe_style_css` gains list-style, overflow-x/-y, animation-delay, font-variant-numeric, word-break; `safecss_filter_attr_allow_css` allows declarations whose only parentheses are rgb/rgba/hsl/hsla colours (these were dropped on 14+ pages' boxes and borders by an editor save).
  - Checked afterwards against the backups: all 40 published pages that render carry every original CSS block, iframe src and the script; no raw shortcode or CSS text. The 3 poetry pages 301 as before.
  - Not touched: drafts 54748 and 54458 (old prototypes with Tailwind/Chart.js/YouTube code, unpublished).
  Backups: `~/page-css-move-bak-20261012/embeds-styles/` (43 pages) and `sssihms-wfd-patient-access.before-embeds.php`.

## 2026-10-12 — Academics department review (tracked changes in 01-Academics-Overview, 02-DNB-Programmes, 03-Fellowship-Courses .docx)
Applied as marked; nursing college review still pending. Tidied only punctuation/hyphens into prose and the official name "National Board of Examinations in Medical Sciences (NBEMS)".
- **Academics (63):** banner tagline and "Learn & Train" heading removed (section title now "Programmes"); DNB/DrNB card (Cardiology; CTVS Direct 6 years; Neurosurgery Direct 6 years; Anesthesiology Diploma and PG degree); Fellowship card (affiliated to RGUHS: Interventional Cardiology 12 months, Paediatric Cardiac Surgery 18 months, Cardio Vascular Anaesthesia 18 months — radiology dropped); Nursing card "B.Sc Nursing, affiliated to RGUHS" (allied health dropped); Research, Conferences & CME and Spirit of Service cards removed; the B.Sc Nursing "Admissions closed" band reduced to the academic enquiries line and call button. **Kept although struck in the doc:** the three card buttons (DNB, Fellowships, Nursing) — navigation, not content.
- **DNB (257):** banner line and accreditation name; "DNB Programmes Offered" heading removed; cards renamed DrNB with durations, eligibility reduced to the qualification (CET, seats and years removed); NBEMS counselling; DNB=MCh/DM equivalence sentence removed; "Stipend as per the policy of the Government." added; new "Achievements" sub-heading: ten trainees with gold medals across all specialties (was three); Training paragraphs trimmed as marked; Quality goal ends "…high quality care is provided." (the doc deleted "in a cost effective manner" leaving "in a"); three goals added (Holistic Patient Care, Evidence-Based Practice, Emergency & Life Support), "[1]" citation marks dropped. **Kept although struck:** the page title H1 "DNB/DrNB Postgraduate Programmes" (a page needs one).
- **Fellowship (255):** banner line lists the three fellowships incl. Pediatric Cardiac Surgery; "within", DM/DrNB, "Anaesthesia"; "Four Components"/"Three Components" goal headings removed; CTVA stipend sentence removed from the description (the Applications & Stipends box, not marked, still shows Rs 1,02,000); CTVA side photo removed; "research/dissertation" → "research"; new section "Fellowship in Pediatric Cardiac Surgery — Goals" (four goals as written) before Applications & Stipends.
- **Contact (71):** academic office comment "Not to put these HR and academics contact number in the contact list" — the Academics (080 2800 4640) and HR (080 2800 4641) numbers removed from the "HR & Academics" card; the two email addresses and the Careers button kept.
Backups: `~/academics-review-bak-20261012/`.

## 2026-10-13 — CIS Tokyo 2026: three more photos
- **Events — Cardiology (713)**, CIS 2026 block: three more photos from GE added after the "Dr. Prayaag Kini presenting at CIS 2026" figure (media 56241–56243). Dr. Sola's photo was kept at its supplied size (719×775), not upscaled.
Backup: `/tmp/bak-713-tokyo2.txt` on the server, and `~/cis-tokyo-sola-bak-20261012/`.

## 2026-10-13 — Conference proceedings pages and the "Sri Sathya Sai Ideal Healthcare" book
At Praveen's request (handoffs from the conference and book sessions):
- **New shortcode `[sssihms_proceedings slug=…]`** (patient-access mu-plugin) prints `sssihms-wfd-assets/proceedings/<slug>.html` and enqueues its `.css`/`.js` and Google Fonts on that page only. The files come from each conference's standalone `index.html` via `wordpress/tools/proceedings_to_wp.py` (masthead and footer dropped, CSS scoped under `.sssihms-proc`, inline base64 photos written out to `<slug>/`). To update a page, rebuild the conference's `index.html` with its own `build.py`, rerun the tool and upload the files; the page content itself does not change.
- **Global Cardiovascular Conference & World Heart Day 2025 — Proceedings** (page 56245, `/conferences/global-cardiovascular-conference-2025/`, slug `gcc-2025`).
- **Global Conference on Sri Sathya Sai Ideal Healthcare 2025 — Proceedings** (page 56248, `/conferences/ideal-healthcare-conference-2025/`, slug `ideal-healthcare-2025`, 43 sessions, 45 photos). The source file had the photos inline (4.6 MB); the page HTML is now 356 KB.
- **Book "Sri Sathya Sai Ideal Healthcare" (100 Years of Sri Sathya Sai)**: static folder `/srv/www/wordpress/ideal-healthcare/` (index.html + 273 photos in two sizes, 59 MB), served directly by Apache, not WordPress. Not in this repo; source and build script are in Praveen's "Ideal Healthcare Web" folder. Praveen confirmed publication of the Divine Discourses (pp. 49–114). A top bar and footer link back to the hospital site were added in the book's template. As a folder in the shared web root it also opens on the other sites' domains. Source-document errors in the p8/p14/p37 tables are kept as printed.
- **Header menu (116)**, under About Hospital: "Conferences" (→ Conferences & CME Archive, 54956) with the two proceedings pages under it (menu items 56246, 56247, 56249); "Publications" (custom link to the book, no Publications page exists yet) with "Sri Sathya Sai Ideal Healthcare (Book)" under it (56250, 56251).
- Checked at 375 px: no horizontal scroll on any of the three; videos play (Day 3 of GCC starts at 31:30 as set); search and the sticky toolbar work (the site header is not sticky, so `top:0` is clear).
Backups: `~/proceedings-gcc2025-bak-20261013/` (previous mu-plugin, menu 116 CSV).

## 2026-10-14 — Upcoming CMEs: SPEED 2026 and Cardiac Anaesthesia CME 2026

- Media library: `speed-2026-brochure.pdf`, `cardiac-anaesthesia-cme-2026-brochure.pdf` (uploads/sites/4/2026/10/).
- Homepage (54830): new code module "Upcoming CMEs & Conferences" (news-grid) before "Latest from SSSIHMS".
  SPEED shows "Registration closed" and a brochure link only; the anaesthesia CME has Register (ConfHub) and Brochure.
- /conferences/ (54956): title, H1 and breadcrumb "CME & Conferences" (was "Conference(s) & CME Archive"),
  subtitle updated, new "Upcoming Events" module before "Recurring CME Series", and GCC 2025 /
  Ideal Healthcare 2025 proceedings cards at the start of "Past Conferences & Courses". Slug unchanged.
- /anes-events/ (687): new "Upcoming Events" module with the anaesthesia CME card, before "Academic Events".
- Menu 116 item 55192 (Academics) renamed "CME & Conferences".
- ConfHub: speed-2026 status set to closed (direct DB update, not via the admin PATCH, so no audit-log row).
- Backups on the VM: /tmp/bak-54830-cme.txt, /tmp/bak-54956-cme.txt, /tmp/bak-687-cme.txt.

## 2026-10-14 — Inauguration 2001 / First Anniversary 2002 proceedings; Publications menu

- Assets `inauguration-2001.*`, `first-anniversary-2002.*` in mu-plugins/sssihms-wfd-assets/proceedings/, built from
  ~/Documents/Anniversary and Inauguration/*.html (already scoped under .sssihms-proc; masthead band and body rule
  dropped, Telugu/Devanagari fonts @imported).
- Pages 56266 /conferences/inauguration-2001/ and 56268 /conferences/first-anniversary-2002/ ([sssihms_proceedings]).
- Menu 116, About Hospital -> Publications (56250): Book, GCC 2025, IHC 2025, Inauguration 2001, First Anniversary 2002.
  The "Conferences" item (56246) under About Hospital was removed; /conferences/ stays under Academics.

## 2026-10-14 — CTVS Achievements (590): Dr. Dipika K gold medal

- Added Dr. Dipika K (C. S. Sadasivan Gold Medal, 23rd NBEMS Convocation, 23-May-2026) to "DNB CTVS — Gold Medals",
  with photo (attachment 56270). Removed the "now working at…" clauses from the three earlier entries, at the
  department's request. Backup on the VM: /tmp/bak-590-dipika.txt.

## 2026-10-15 — Fellowship in Arthroplasty 2026–27
At Praveen's request, from the department flyer (1-year in-house programme, 01-Dec-2026 to 30-Nov-2027; last date to apply 15-Nov-2026; applications/enquiries to HR):
- Flyer uploaded as JPG, media **56273** (landed in `uploads/sites/4/2015/04/` because it is attached to the 2015 Fellowship page).
- Fellowship (**255**): banner line adds "In-house Fellowship in Arthroplasty."; new module "Fellowship in Arthroplasty" (`module_id="arthroplasty-fellowship"`) before the "Where Fellows Train" gallery — dates, eligibility, last date, the three highlights as on the flyer, the flyer, contact 080-28004640/41 and humanresourcesblr@sssihms.org.in. No stipend shown (the flyer gives none).
- Home (**54830**): second line in the notice band linking to `/academics/fellowship/#arthroplasty-fellowship`; Academics "Fellowship Courses" card adds Arthroplasty.
- `sssihms-wfd-patient-access.php`: the Fellowship page anchor-scroll fix now also handles `#arthroplasty-fellowship`.
Backups on the VM: `/tmp/bak-255-arthro.txt`, `/tmp/bak-54830-arthro.txt`, `/tmp/bak-patient-access-arthro.php`.
- Same day, at Praveen's request: Arthroplasty applicants use the website fellowship form.
  - `sssihms-wfd-fellowship-application.php`: single `SSSIHMS_FA_CLOSES` replaced by per-course last dates (`sssihms_fa_closes()`: ic/ctva 19-Oct-2026, arth 15-Nov-2026); course "Fellowship in Arthroplasty" added; the form lists only courses still open, each with its last date, and closes when none is open; acknowledgement email gives the RGUHS exam line only to IC/CTVA applicants and the programme dates to Arthroplasty applicants; MD/DNB fields shown as "MD/MS/DNB" on the form only (stored labels and Excel columns unchanged). Applications still go to academicblr@.
  - Apply page (**55980**) banner mentions Arthroplasty and both last dates; Fellowship (**255**) Arthroplasty section gets an "Apply online →" button; home notice Arthroplasty line gets "Apply online →".
  - Home Academics "Fellowship Courses" card: Radiology removed.
  - Backups on the VM: `/tmp/bak-{55980,255,54830}-arthro2.txt`, `/tmp/bak-fa-arthro.php`.

## 2026-10-15 — RGUHS Revised Notification 1: fellowship admissions dates replaced
Source: RGUHS/FELLOW/COE/69316/2026-27 Revised Notification 1, dated 12-Oct-2026 (supersedes the earlier calendar), and the two `_redesign` department flyers. Requested by Academics via Praveen.
- Uploaded: revised notification PDF **56279**, IC flyer **56280**, CVA flyer **56281** (`uploads/sites/4/2026/10/`, JPG 1414×1999 from the redesign PDFs).
- Fellowship (**255**): "Application window 05–19 Oct" → "Last date to apply: 18-Nov-2026" + supersession note; calendar table → 11-Nov notification, 18-Nov last date, 20-Nov (Fri) exam + provisional merit list (both programmes), 25-Nov joining, 30-Nov classes; flyers swapped to 56280/56281; download link → 56279.
- Home (**54830**) notice, ANES-Fellowship (**681**) card, Apply page (**55980**) banner/exam line + Yoast description: old dates replaced with 18-Nov / 20-Nov / 30-Nov.
- `sssihms-wfd-fellowship-application.php`: ic/ctva last date 2026-11-18 23:59:59; acknowledgement email exam line updated.
- Old media 55692 (notification), 55693/55694 (flyer PDFs), 55974/55975 (flyer JPGs) deleted by Praveen in wp-admin on 15-Oct-2026; their URLs now 404 and no files or thumbnails remain on the server.
Backups on the VM: `/tmp/bak-{255,54830,681,55980}-rev1.txt`, `/tmp/bak-fa-rev1.php`.
- 15-Oct-2026: HR's Canva design "ARTHROPLASTY FELLOWSHIP" (DAGGBpw-jpc) now carries "Apply online: whitefield.sssihms.org/academics/fellowship/apply" (linked), approved by Praveen; the website flyer (media 56273) was overwritten in place with the Canva export and thumbnails regenerated. Previous file: `/tmp/bak-arth-flyer-v1.jpg` on the VM.
- 15-Oct-2026, at Praveen's request: `sssihms-wfd-patient-access.php` schedules a one-off WP-Cron event `sssihms_wfd_rguhs_notice_off` for 19-Nov-2026 00:00 IST that removes the RGUHS fellowship line (constant `SSSIHMS_WFD_RGUHS_NOTICE`, exact text) from the home notice band (54830) and flushes the W3TC page cache for it; the Arthroplasty line stays. Done-marker: wp_option `sssihms_wfd_rguhs_notice_off`. If the notice text is edited before then, the exact match fails and nothing is removed.

## 15-Oct-2026 — IC/CVA application form held until 11-Nov-2026

`sssihms-wfd-fellowship-application.php`: new `sssihms_fa_opens()` gives IC and CVA a first day to
apply of 11-Nov-2026 00:00 IST (RGUHS fellowships circular: admission notification issued that day).
Until then the form lists only Arthroplasty, with a note that IC/CVA open on 11-Nov-2026; the POST
handler rejects IC/CVA through the same `sssihms_fa_open_courses()` check. No cron needed — the
courses reappear by date. Server backup: /tmp/bak-fa-opens.php.

## 15-Oct-2026 — IC/CVA page wording held until 11-Nov-2026

Home notice (54830) and fellowship page (255) now say IC/CVA applications open on 11-Nov-2026;
the IC/CVA "Apply online" link/button is replaced by that line (Arthroplasty links unchanged).
`sssihms-wfd-patient-access.php` → `sssihms_wfd_fa_wording()` holds the open/held text pairs;
one-off WP-Cron `sssihms_wfd_fa_wording_open` (11-Nov-2026 00:00 IST) restores the open wording,
exact single match per pair, and records the per-pair result in option `sssihms_wfd_fa_wording_open`.
The restored home line equals `SSSIHMS_WFD_RGUHS_NOTICE`, so the 19-Nov removal still matches.
Server backups: /tmp/bak-pa-fawording.php, /tmp/bak-content-{54830,255}-fawording.txt.

## 2026-10-15 — Nursing XV Anniversary souvenir and Manohriday January 2026 pages
- Assets `nursing-college-xv-anniversary-2023.*` and `manohriday-2026-01.*` (+ image folders, 660 and 129 files, no EXIF)
  in mu-plugins/sssihms-wfd-assets/proceedings/, built from ~/Documents/Anniversary and Inauguration/*.html the same way
  as the 2001/2002 pages (masthead band with its cross-page menu dropped; `<name>_images/` paths made absolute).
- Pages 56292 /academics/nursing-and-allied-health/nursing-college-xv-anniversary-2023/ and
  56294 /about-hospital/manohriday/manohriday-2026-01/ ([sssihms_proceedings]).
- Menu 116, About Hospital -> Publications: added both after First Anniversary 2002 (items 56293, 56295).
- The live 2001/2002 pages were not rebuilt (their local copies changed today only in the dropped menu band).

## 2026-10-15 — Manohriday 2016–2026 and Anthar Dhwani I–XVI read-online pages
- 27 issue pages built from ~/Documents/Anniversary and Inauguration/{manohriday,anthar-dhwani}/ (same build as the
  Jan 2026 page; Previous/Next links rewritten to the live URLs), assets in mu-plugins/sssihms-wfd-assets/proceedings/.
  - Manohriday, children of 625: manohriday-2016-01 … manohriday-2025-01, manohriday-2026-01-19-commemorative
    (pages 56296, 56298–56304, 56320–56322).
  - Anthar Dhwani, children of 18101: anthar-dhwani-01-2019-01 … anthar-dhwani-16-2026-07 (pages 56297, 56305–56319).
- Listing pages 625 and 18101: each mapped tile wrapped in a flex column with a "Read online →" link below it
  (Manohriday 12, incl. the Jan 2026 regular issue page; AntharDhwani 16). Tiles, PDF links and PDFs unchanged;
  Manohriday 2015 and 2012–2013 tiles untouched (no pages). Backups: /tmp/bak-content-{625,18101}-readonline.txt.
- Same day: Manohriday 2016/2017/2018 tiles now link to their existing PDFs (uploads/sites/4/2018/01/Jan16_issue.pdf,
  2015/05/manohriday_Jan17_lowres-1.pdf, 2015/05/manohriday_Jan18_lowres-website.pdf) instead of the cover image.
  Backup: /tmp/bak-content-625-pdf1618.txt.

## 2026-10-15 — Nursing XV souvenir re-uploaded (names as photo captions)
- nursing-college-xv-anniversary-2023.{html,css,js} rebuilt from the corrected source (names moved under their photos);
  image folder unchanged. Previous files: /tmp/bak-souv/ on the VM.

## 2026-10-15 — Magazine pages rebuilt (photos in place); Manohriday Apr–Jun 2013; Swiss Med 2005
- All 27 issue pages rebuilt from the refreshed sources (photos placed in the text where printed, name captions,
  sign-offs). manohriday-2026-01 not touched.
- New: manohriday-2013-04 (page 56326, child of 625); prev none, next 2016-01 (2016-01 Previous now → 2013-04).
  PDF media **56327** `2026/10/manohriday-april-june-2013.pdf` (unmodified, from Praveen's email archive). Tile
  "Manohriday Apr-Jun 2013" on 625 now opens that PDF (was the cover jpg) + "Read online →". Backup /tmp/bak-content-625-tile2013.txt.
- New: Swiss Med 27 (2005) No. 1 — page 56330 /about-hospital/swiss-med-2005-01/ (child of About Hospital, 2), PDF media
  **56328** `2026/10/swiss-med-2005-journal.pdf` (unmodified), "Download PDF" link added in the hero (`p.pn`).
  Menu 116 → Publications: "Swiss Med 2005" (item 56331) after "Manohriday, January 2026". Published by Verlag
  Dr. Felix Wüst AG (Switzerland); Praveen was told and asked for it to be published.
- Same day: Menu 116 → Publications: "Manohriday" (item 56332 → page 625) and "Anthar Dhwani" (56333 → 18101) added
  just before "Swiss Med 2005". "Manohriday, January 2026" (56295) kept.
- Same day: "Manohriday, January 2026" menu item (56295) removed at Praveen's request; its page (56294) stays live.

## 2026-10-15 — Nursing XV souvenir: even portrait grids
- nursing-college-xv-anniversary-2023.{html,css} re-uploaded: the 8 College of Nursing teachers and the 9 Editorial
  Committee members are now `.figs.people` grids (same-size 4:5 frames, tops and names aligned). Images and JS
  unchanged. Previous files: /tmp/bak-souv/*.pre-people on the VM.
- Same day: HTML re-uploaded with caption joins fixed (a wrapped printed line now joins with a space, not "·"):
  two teacher names and three course captions, in figcaption/data-cap/alt. Previous file: /tmp/bak-souv/*.pre-capjoin.

## 2026-10-16 — Admin login hardening (network-wide)
- 132 password-reset requests (mostly 15-Oct-2026, 18:00–23:00 UTC, a handful of IPs) against the first admin
  account, whose login `?author=1` exposed on every site except Whitefield.
- User 1 login renamed to a new name (not recorded here — public repo; direct `user_login` update; ID, email, posts, password and 2FA
  unchanged); network `site_admins` updated to match, so it is still a super admin. Old sessions are logged out.
- User 2 (last login May 2021; login name and email not recorded here, public repo) removed from sssihms.org (was administrator) and
  Whitefield (was subscriber); sessions destroyed. Account kept, no role anywhere.
- New network mu-plugin `sssihms-admin-reset-lock.php`: no reset emails for anyone who is admin anywhere (the form
  shows the normal "check your email" screen); `?author=N` and author archives redirect home on all sites.
  Locked-out admin → reset with WP-CLI. Depends on `sssihms-admin-two-factor.php`.
- Backup of sai_users / sai_usermeta / sai_sitemeta before the change: ~/security-bak-20261016/ on the VM.

## 2026-10-16 — Statistics pages made private, menu links removed
- At Praveen's request (pages to be revised): 14 statistics pages set to private — 53091 Statistics, 55368 Combined
  Hospital, 54908 Cardiology, 54959–54968 department pages, 53326 Statistics-GH. Logged-in editors still see and edit
  them; the public gets 404.
- 19 menu items deleted: menu 116 (header) 55119 "Statistics" with its 12 children (55370, 55215–55225) and the
  department "Statistics" items 55133, 55139, 55147, 55167; menu 2 items 53102, 53434.
- In-page links to these pages remain on 32 published pages (department sub-navigation tabs) and now lead to 404.
- Before-state (menu JSON + page statuses): ~/stats-private-20261016/ on the VM.

## 2026-10-17 — Manohriday Oct–Dec 2012 page and PDF
- New: manohriday-2012-10 (page 56340, child of 625), same build as manohriday-2013-04; prev none, next 2013-04.
  manohriday-2013-04.html re-uploaded with only its Previous link (top and bottom) added → 2012-10; images unchanged.
  Previous file /tmp/bak-manohriday-2013-04.html on the VM.
- PDF media **56341** `2026/10/manohriday-october-december-2012.pdf` (43.7 MB, unmodified, sha1 matches the source).
  Imported with WP-CLI; the wp-admin browser upload limit (PHP 20 MB) would have refused it.
- Tile "Manohriday Oct-Dec 2012" on 625 now opens that PDF (was the cover jpg on cdn.sssihms.org) + "Read online →".
  Backup /tmp/bak-content-625-tile2012.txt.

## 2026-10-17 — Salarpuria ₹40/day; Help Desk Monday–Saturday; external heuristic review fixes
Praveen's instructions: Salarpuria block is Rs. 40 per day across the website; the Help Desk works Saturdays too
(same 10 AM – 4 PM) and volunteers call back missed callers; publish the September 2026 call figures; make the
review's changes that need no policy change. Not done (policy or facts pending): non-voice channel, menu restructure
(Bhagawan / Go Green), Find a Doctor, homepage section order (kept by choice), gate names, "only for PATIENT ENTRY"
wording, Neurology card, FAQ, accessibility statement, per-service icons.
- **Salarpuria**: 734 Facilities "Rs. 40/- per day", 55656 Coming From Outside Bengaluru "₹40 per day". 734 carries an
  old-theme template meta (page-template-fullwidth.php) that wp_update_post rejects *after* saving; content saved, meta left.
- **Hours "Monday to Saturday"** (10 AM – 4 PM unchanged): footer layout 54940, 71 Contact, 52858 Help Desk, 54830 Home
  (3), 55656, language pages 55667–55670 (ಶನಿವಾರ / शनिवार / శనివారం / শনিবার), mobile call bar, schema.org opening hours.
- **52858 Help Desk**: busy-line call-back note, call-recording note and emergency pointer under the number; new section
  "September 2026" (#help-desk-numbers): 33,543 completed calls; 19,329 incoming (773/working day); 14,214 call-backs
  (474/day, all 30 days); 100+ volunteers; 327 s / 207 s average; 2,500+ hours. Source: Praveen's Exotel pivot sheets.
- **Header 54939**: Help Desk number as +91 80 4710 4600; red "Emergency 24/7" link; "English" in the language links.
  **Mobile call bar** (patient-access plugin): Call Help Desk · Emergency (red) · Contact.
- **Home 54830**: hero "How to Book (by phone)"; card "Book by Phone"; "Emergency Care →" / "Ways to Support →" in place
  of "Learn More"; "What to bring" → /appointments-admission/#what-to-bring; Nursing "Programme Details →" now
  /academics/nursing-and-allied-health/ (was tinyurl → closed 2026–27 edumerge form); quote mark aria-hidden; card
  "Anaesthesiology". The 11-Nov / 19-Nov scheduled notice swaps are untouched (their strings still match once).
- **735 Appointments**: "On this page" chips + section ids (before-you-come … contact); telemedicine programme sections
  removed; "Care After You Return Home" shortened to the post-op consultation facts + link to /telemedicine/#nodal-centres;
  Help Desk number format. 1,851 → 1,308 words. **214 Telemedicine** received the parts that were only on 735:
  "Need for…" paragraph, "Scaling the Network", "What the Network Must Still Solve", the post-op sentence; id nodal-centres.
- **For Patients tab strip** (733, 734, 735): "Conditions & Treatments" … + Emergency Care + Coming From Outside Bengaluru.
- **Spelling** (Indian/British) in menu labels, page titles, H1s, tab labels and breadcrumbs only — body text and URLs
  unchanged: Anaesthesiology/Anaesthesia (89 132 134 140 677 679 681 683 685 687), Orthopaedics 53288, Paediatrics 53296,
  SSSGH tab strips (53243–53322), Counselling 210, 733 title "Conditions & Treatments", footer label.
- **Menu 116**: 11 items moved (not deleted) to new menu 117 "Header removals 17-Oct-2026": Facility Management
  Services + Dashboard, Guest House Booking, Staff Login, Fleet, BMW Tracker (top-bar "Staff Services" still links there);
  Get Involved › Help Desk; the four language links under For Patients. 121 → 110 items.
- **Plugin**: statistics tabs whose target page is not published are dropped for visitors (32 pages; they return when
  the pages are published); custom 404 with patient links; ✓ list markers drawn as a neutral dot (page.css) and the glyph
  removed for screen readers.
- **Help Desk Answers KB** (/srv/www/kb/whitefield/): hours, call-backs, September numbers, Salarpuria ₹40, fellowship dates
  (RGUHS Revised Notification 1; Arthroplasty added). Before-state kb-before.tgz.
- Backups: ~/heval-bak-20261017/ (content-*.txt, title-*.txt, pre-*.txt per save, menu116.csv, plugin, page.css).

## 2026-10-17 — Weekly knowledge-base check (Help Desk Answers)
- `sssihms-wfd-helpdesk-answers.php` (repo copy deployed): WP-Cron `sssihms_kb_check`, weekly, Mondays 06:00 IST, blog 4 only.
  Every date, rupee amount, phone number, weekday range and time range in a KB file must appear on one of the pages its
  "Source:" line names (or in the Divi header/footer); the site's own shortcodes are rendered (live BMW figures), Divi
  layout shortcodes stripped. Files with no website source (procedure volumes) and "To verify" sections are skipped.
- Report stored in option `sssihms_kb_check`; shown at the top of wp-admin › Help Desk Answers, and any answer holding a
  missing fact carries "May be out of date". Administrators get a "Run the check now" button.
- First run: 180 facts, 4 missing (all real) + 4 source problems. KB fixed (go-green BMW totals now point to the live
  page; Bhagawan and Telemedicine pages added to sources; two dead /services-* sources removed). Now 179 facts, 0
  missing; the 2 private statistics pages remain listed until they are republished.
- Previous plugin: ~/heval-bak-20261017/helpdesk-answers.php.orig.

## 2026-10-17 — Manohriday Jan–Mar 2013, Jul–Sep 2013 and January 2015 PDFs
- PDFs from ~/Documents/Manohriday, uploaded unmodified (sha1 matches the source), imported with WP-CLI:
  media **56366** `2026/10/manohriday-january-march-2013.pdf` (61.5 MB, 26 pp.),
  **56367** `2026/10/manohriday-july-september-2013.pdf` (4.1 MB, 20 pp.),
  **56368** `2026/10/manohriday-january-2015.pdf` (4.0 MB, 36 pp., 14th Anniversary Commemorative Issue).
- Tiles "Manohriday Jan-Mar 2013", "Manohriday Jul-Sep 2013" and "Manohriday 2015" on 625 now open those PDFs (were the
  cover jpgs on cdn.sssihms.org). No read-online pages for these three. All 17 tiles on 625 now open a PDF.
  Backup /tmp/bak-content-625-tiles-2013-2015.txt.
- Same day, at Praveen's request: 56366 replaced in place by a lighter copy (Ghostscript pdfwrite /ebook, 150 dpi
  images; text stays vector; 26 pp.) — 61.5 MB → 3.5 MB, same URL. Original (sha1 cede98b1…) kept at
  ~/manohriday-bak-20261017/ on the VM and in ~/Documents/Manohriday.

## 2026-10-17 — cdn.sssihms.org retired: all media moved to whitefield.sssihms.org
Praveen: "copy all media out of cdn and we can close that". cdn.sssihms.org was GitHub Pages (CNAME →
webmaster-sssihms.github.io, repo webmaster-sssihms/sssihms, last commit 08-Nov-2024): an old W3TC mirror of the
Whitefield uploads plus core/theme/plugin static files.
- Full copy of the repo (with history): ~/Documents/cdn-sssihms-backup/repo on Praveen's Mac (not in this repo).
- Of its 3,391 upload files, 3,368 were already on the VM at the same path under uploads/sites/4/ (same size); the
  23 that were not (2015/05, Swami-PM-* and lighting-lamp-close-up-* sizes) + 19 site-icon sizes from its top-level
  2017/05 and 2020/07 folders were copied in (list: copied-files.txt in the backup folder below).
- Whitefield DB (sai_4_* tables only, guid column skipped): `wp search-replace`
  `http(s)://cdn.sssihms.org/sssihms/wp-content/uploads/` → `https://whitefield.sssihms.org/wp-content/uploads/sites/4/`
  — 2,121 rows (posts incl. revisions, postmeta serialized-safe, Yoast indexable/links, events, wysija). 0 left.
  No other live site referenced the CDN (only orphan tables of deleted blogs 2 and 3).
- 40 linked files were on neither the CDN nor the VM (already broken before); 7 of them appear on live pages:
  gallery (2 Swami photos), 15th-anniversary post (3 photos), IACTA 2018 and SCORE 2019 brochures. Unchanged.
- anthar-dhwani-01-2019-01.html: the printed link (truncated "…2017-9.1.1" on the CDN) now opens
  uploads/sites/4/2015/04/Department-of-Counselling-Graphs-2017-9.1.18.pdf; the printed text is left as printed.
- wfd.sssihms.org (/srv/www/wfd, August prototype build): 91 CDN links in 19 HTML files rewritten in place to the
  same Whitefield URLs (all 58 return 200); not rebuilt. design-handoff-v2/*.jsx and src/*.js changed the same way,
  so a fresh build has no CDN links. The GitHub Pages prototype is not redeployed.
- Crawl after purge: 367 published pages, 1,591 media URLs, only the 7 known-broken fail; no page loads anything from
  the CDN. Divi CSS cache is `et-cache/1/4` (CLAUDE.md and wordpress/README.md said `et-cache/*/whitefield…`).
- Backups on the VM: ~/cdn-migration-20261017/ (sai_4 tables before, /srv/www/wfd before, original
  anthar-dhwani-01-2019-01.html).

## 2026-10-17 — Manohriday Jan–Mar 2013, Jul–Sep 2013, Jan 2015 reading pages; Apr–Jun 2013 rebuilt; PDFs swapped
Pages built in the magazine session from ~/Documents/"Anniversary and Inauguration "/manohriday/ (relayed Praveen
approval), published with the same route as 2012-10 (build.py → proceedings assets, deploy.php):
- New, children of 625: **56370** manohriday-2013-01 (102 files, 39 MB), **56371** manohriday-2013-07 (78 files),
  **56372** manohriday-2015-01 (130 files). Chain 2012-10 → 2013-01 → 2013-04 → 2013-07 → 2015-01 → 2016-01.
- manohriday-2013-04 rebuilt from the final 24-Sep-2013 edition (html/css/js + whole image folder replaced);
  2012-10 and 2016-01: only their Next/Previous links changed. Previous server files:
  ~/manohriday-bak-20261017/proceedings-before-pages.tgz.
- 625: "Read online →" under the Jan-Mar 2013, Jul-Sep 2013 and 2015 tiles (17 in all). Backup /tmp/bak-content-625-readonline3.txt.
- PDFs replaced in place (same media and URL), Ghostscript pdfwrite /ebook, previous live files kept in the backup folder:
  - 56327 manohriday-april-june-2013.pdf: 1.3 MB 4-Sep-2013 draft → final 24-Sep-2013 edition
    (~/Documents/Manohriday/manohriday_April-June_13.pdf, 17.5 MB) at 3.2 MB, 21 pp. (relayed Praveen approval).
  - 56341 manohriday-october-december-2012.pdf: 43.7 MB Affinity re-export of the 16-Nov-2012 draft → the printed
    21-Dec-2012 edition (~/Documents/Manohriday/mano_hriday_Oct-Dec_12.pdf, 15.7 MB) at 4.8 MB, 22 pp., images forced
    to 150 ppi (they sat just under /ebook's downsample threshold). Praveen's choice: follow the printed issue.
- Checked (Playwright, 1280 and 375 px): all six reading pages and 625 return 200, every image loads, no sideways scroll.
- Known: manohriday-2013-01 has a broken auto-link `http://media` (printed URL split across lines) — reported to the
  magazine session to fix in its source.
- Same day: manohriday-2012-10 (56340) rebuilt by the magazine session from the printed 21-Dec-2012 edition (the same
  edition as media 56341): html/css/js + whole image folder replaced (54 files). Editorial, full Case-Based Neurology
  text, 7-Jun-2008 photo, hall/altar photo with printed Contents, workshop group photo and back-cover details added;
  draft-only items (HR Initiatives, HCIT notice, water body, "75 doctors attended") gone. manohriday-2013-01 (56370):
  the broken `http://media` link is now one working link to the radiosai.org article (html/css only).
  Previous server files: ~/manohriday-bak-20261017/proceedings-before-2012rebuild.tgz.

## 2026-10-17 — Manohriday page (625) redesigned: reading pages first
Praveen approved the mock-up (~/Documents/Manohriday/manohriday-page-mockup.html).
- Modules "Read Manohriday" + "Earlier Quarterly Issues" replaced by "Latest Issues" (two featured January 2026 cards:
  Read online button + Download PDF with size) and "All Issues" (h2 groups "Annual issues 2015 – 2025" and "Quarterly
  newsletter 2012 – 2013"; each `article.mh-card`: cover → reading page, "Read online" button, "PDF · size" link).
  All 34 previous links kept, none added. PDF sizes are written into the markup — update them if a PDF is replaced.
- CSS in post meta `_sssihms_page_css_extra` (was empty), no `<style>` in content. Phone: two covers per row.
- Backup of the previous content: ~/manohriday-bak-20261017/bak-content-625-redesign.txt.
- sssihms-wfd-site-updates.php: new "Magazine issue" type (child `<article class="mh-card"`) for the two archive grids.
  Before, the 15-Oct "Read online" wrappers made the Newsletter tab offer every single tile as its own section
  (17 on 625, 16 on Anthar Dhwani 18101) — a new issue would have gone inside a tile. 625 now offers just the two
  grids; 18101 still has the wrapper problem (not changed). Previous plugin file in the backup folder above.
- Featured "Latest issues" is static: when the 2027 issue arrives it must be changed by hand (the form adds to the archive).
- Checked: 200, 17/17 images, no sideways scroll at 1280 and 375 px, 17 reading pages live.

## 2026-10-17 — AntharDhwani page (18101) redesigned the same way
At Praveen's request ("do the same for the Anthar Dhwani page").
- Module "Read AntharDhwani" replaced by "Latest Issues" (Vol. XVI Guru Purnima Edition, July 2026 and Vol. XV Hospital
  25th Anniversary Special Edition, 19 January 2026 — Read online + Download PDF with size) and "All Issues" (one grid,
  "Volumes I – XIV, 2019 – 2025", `article.mh-card`: cover → reading page, edition name under the label where the issue
  has one, Read online, PDF · size). Titles and edition names from the issue pages' titles. All 32 links kept, none added.
- CSS (same as 625 + `.cover-note` line) in `_sssihms_page_css_extra` (was empty). Both pages: `.mh-card-actions{margin-top:auto}`
  so the buttons in a row line up.
- Site Updates: the Newsletter tab now offers no sections anywhere (both its pages moved to the Magazine issue tab, which
  offers 3 grids: 625 ×2, 18101 ×1). Backup: ~/manohriday-bak-20261017/bak-content-18101-redesign.txt.
- Checked: 200, 16/16 images, no sideways scroll at 1280 and 375 px, no dead links, buttons aligned on both pages.

## 2026-10-19 — Biomedical Waste page: single H1 (BMW Tracker 0.11.3)
Follows up the 11-Oct audit item left as "Not changed". Plugin change only (`sssihms-bmw-tracker` 0.11.2 → 0.11.3,
committed in the plugin repo); no page content, menu, database or other plugin touched.
- **Biomedical Waste Management (54788)** — the plugin's "Biomedical Waste Management Disclosure" hero heading was a
  second `<h1>` under the theme's page title; now `<h2 class="bmw-public-title">`, styled by the same CSS rule, so it looks
  the same. The section headings below it were already `<h2>` and were not shifted.
- **BMW Staff Portal (54787)** — the login card's "Biomedical Waste Tracker" heading (and the "Access not assigned" card)
  had the same defect; now `<h2 class="bmw-login-title">`. Screens shown after staff sign in still carry their own `<h1>`
  (shared with wp-admin; not changed).
- Four plugin files replaced; the server copy matched the plugin repo exactly beforehand. Previous files backed up on
  the server with suffix `.bak-2026-10-19`.
- Checked: one `<h1>` on each page, both 200, plugin CSS served as `ver=0.11.3`, headings' computed styles identical at
  1280 and 375 px, no new PHP errors. Neither page is in the page cache (served no-cache).

## 2026-10-19 — Accessibility contrast fixes (axe scan)
Follows the axe-core 4.12.1 scan of 19-Oct-2026 (WCAG 2.2 AA tags, 1366 px and 390 px). One new footer function
`sssihms_wfd_a11y_contrast_css()` in mu-plugin `sssihms-wfd-patient-access.php` (gated on blog 4 like the rest); no page
content, database or other plugin touched. Ratios are WCAG relative-luminance values, computed, not estimated.
- **Muted body text in beige sections** — `#7a6a55` on `--bg-alt #f0e8d6` was 4.28:1. `--tm` is redefined to `#6e604c`
  inside `.section-alt` only (5.00:1 on beige, 6.10:1 on white) — the tone rule 1e already uses for `.section-sub`.
  Muted text on white/paper sections is unchanged; `.theme-b` sections keep their own `--tm`.
- **Mobile call bar captions** ("10 AM – 4 PM, Mon–Sat", "& directions") — `opacity:.85` rendered them `#f1e6dd` on
  `#a4581f` (4.28:1); now opaque white, 5.26:1. Bar colour unchanged.
- **Saffron text on white/cards** (`.ct-mail`, `.vac-pdf`, active `.subnav-link`, inline `color:var(--primary)` links in
  `.prose-p`) — `#c8813a` was 3.15/3.07:1; now `#96591a`, 5.61/5.48:1.
- **White on saffron** (`.free-band`, Divi contact-form Submit) — 3.15:1 on `#c8813a`; background now `#a4581f`, 5.26:1
  (as rule 1c).
- **404 page help links** — Divi default `#2ea3f2` (2.74:1); now `#96591a`, underlined.
- **link-in-text-block** — Contact Us help-desk phone link (`.ct-mail[href^="tel:"]`) underlined.
- **target-size** — Achievements (Cardiology) fold-out headings (`.ach-group > summary`) were 23.1 px tall; min-height 26 px.
- Footer CSS prints at `wp_footer` priority 6, before the call bar's own `<style>` (priority 99), so the caption rule
  uses `.sssihms-callbar a small` to win on specificity.
- Result (28 pages that had failures, both viewports): 293 → 8 failing nodes (251 → 8 on 200-status pages);
  color-contrast 280 → 8, target-size 10 → 0, link-in-text-block 2 → 0. **Left:** the 8 remaining are all on Biomedical
  Waste Management (Divi default blue on the BMW plugin's report links and the phone links in that page) — the BMW plugin
  is being changed separately. scrollable-region-focusable (BMW table) also 1 → 0 from that work.
- Server copy matched the repo before editing; previous file backup kept on the server. `php -l` clean; no new PHP errors
  from the mu-plugin; page cache purged.

## 2026-10-19 — Biomedical Waste page: monthly table reachable by keyboard (BMW Tracker 0.11.4)
- The monthly category-wise waste table, which scrolls sideways on phones, now has `tabindex="0"`, `role="region"` and an
  accessible name, so it can be reached and scrolled by keyboard (WCAG 2.1.1, axe `scrollable-region-focusable`).
- BMW Tracker plugin 0.11.3 → 0.11.4 (plugin repo); three plugin files deployed, server copies verified unchanged
  beforehand and backed up on the server. axe re-run at mobile and desktop widths: rule cleared.
- Remaining on this page: Divi-blue (#2ea3f2) phone and report links fail contrast (8 elements) — not yet changed.

## 2026-10-19 — Magazine reading pages: larger, more readable text
At Praveen's request ("the text in the publication is too small to read").
- All 33 reading pages (Manohriday 2012-10 … 2026-01, Anthar Dhwani 01 … 16): one marked block ("readability 2026-10-19")
  appended to each issue's CSS in mu-plugins/sssihms-wfd-assets/proceedings/. Body 16px → 17px phone / 19px desktop
  (clamp, rem), line length ~95 → ~75 characters (34em), captions 13–14px → 15px, contents/tables +1px. Sizes only.
- Checked (Playwright, 390 and 1366 px): all 33 return 200, no sideways scroll, all images load.
  Previous CSS files backed up on the server, outside the web root.
- Repo copies of the 33 .css files synced from the server (each = previous repo copy + the block). The magazine build
  scripts now add readable.css last, so a rebuild keeps the change.
- Not changed: Swiss Med 2005, conference and souvenir pages (same stylesheet pattern; not in scope).


## 2026-10-20 — One HR email address: humanresourcesblr@ only
At Praveen's instruction ("keep only humanresourcesblr"). `hrblr@sssihms.org.in` → `humanresourcesblr@sssihms.org.in`
(link text and `mailto:`) in the post content of 11 Whitefield (blog 4) entries: footer layout 54940 (every page),
pages Home 37, Careers 65, Contact Us 71, Opportunities 1159 (redirects to /careers/), Volunteer Expertise 52990, Divi
library layout 1166, and the old vacancy posts 7286, 7315, 52111, 53787. 18 occurrences; 0 left in published content. No
page showed both addresses before, so none now shows the same address twice. Divi's `_et_pb_truncate_post` excerpt cache
updated the same way on 9 posts. Written with `$wpdb->update` (string swap only, no kses pass, no revision); page cache
flushed. Live check: Home, Careers, Contact Us, Volunteer Expertise, Opportunities, HOD Radiology, General Surgeon show
only humanresourcesblr@.
- **Backups** `~/hr-email-bak-20261020/` on the server (20 files). The first write of these failed (the path did not
  reach the PHP process), so they were rebuilt from the updated content by the exact reverse swap; this is lossless
  because none of these entries contained `humanresourcesblr@` beforehand (checked before the change).
- **Not changed:** expired/private `job_listing` posts and their `_application` meta (not public), draft page 51401, the
  Post SMTP mail log, and the design-handoff/mockup sources in this repo.
- **sssihms.org (blog 1), same day, at Praveen's request:** homepage page 31 — the Whitefield campus card's
  "hrblr@sssihms.org.in (for employment queries)" (link and text) → humanresourcesblr@. `portal/build.py` records it as a
  REWORD, so a rebuild keeps it; the rebuilt `page-31.divi.txt` differs from the previous build only in that line, the
  live content matched the previous build beforehand and matches the new one after (sha256). `_et_pb_truncate_post`
  updated the same way; backups `blog1-bak-*-31.txt` in the same server folder (written and verified before the
  update); page cache flushed. Live homepage shows only humanresourcesblr@.

## 2026-10-20 — Biomedical Waste page: links meet contrast (BMW Tracker 0.11.5)
- The last 8 failing nodes of the 19-Oct scan (4 per viewport): the two phone links and the Form IV "View annual report"
  / "Download CSV" links fell through to Divi's `#2ea3f2` (2.75:1). The plugin's public stylesheet now gives links inside
  `.bmw-public-disclosure` its own `--bmw-blue #1a5276` (8.36:1), underlined. Plugin repo, DECISIONS.md entry.
- Two plugin files deployed after confirming the server copies matched the previous release; backups on the server in
  `~/bmw-backups/link-contrast-2026-10-20/`. axe-core 4.12.1 after deploy: no violations at 390 or 1366 px.

## 2026-10-20 — /emergency-care/ redirects to /emergency/
- New `sssihms_wfd_emergency_alias()` in mu-plugin `sssihms-wfd-patient-access.php`: a 404 at `/emergency-care/` sends a
  301 to `/emergency/` (Emergency Care, page 55655). Only on a 404, so a real page at that slug would take over.

## 2026-10-20 — External links marked (audit F15)
- New `sssihms_wfd_external_links()` (wp_footer priority 7, blog 4 only) in the same mu-plugin. Every `http(s)` link to a
  host other than whitefield.sssihms.org gets class `sssihms-ext`, a small arrow icon after the text (`aria-hidden`, CSS
  mask, `currentColor`) and a visually hidden "(opens another website)" — "… in a new tab" for `target=_blank`, which
  also gains `rel=noopener`. Links with an `aria-label` get the note in the label; links without text (images, icons) get
  the spoken note only. `mailto:`/`tel:` and same-site links untouched. Covers page content, header, menu and footer.
- Tested by injection first, then live (390 and 1366 px) on Home, Contact Us, Transparency, Donate, Emergency, Biomedical
  Waste and Careers: 5–21 links marked per page (Google Maps, srisathyasai.org menu items and annual reports, SBI Collect,
  social links), no sideways scroll, no script errors, axe-core 4.12.1 no violations.
- mu-plugin: server copy matched the repo before upload; previous file in `~/a11y-backups-2026-10-20/` on the server;
  `php -l` clean; page cache flushed.

## 2026-10-20 — Swiss Med, conference and souvenir reading pages: larger, more readable text
Follow-on to the 19-Oct magazine change, for the 6 reading pages it did not cover.
- swiss-med-2005-01, nursing-college-xv-anniversary-2023, gcc-2025, ideal-healthcare-2025, inauguration-2001,
  first-anniversary-2002: one marked block ("readability 2026-10-20") appended to each page's CSS in
  mu-plugins/sssihms-wfd-assets/proceedings/. Same targets as the magazines: body (speeches, discourse, video
  transcripts) 15.5–16.5px → 17px phone / 19px desktop (clamp, rem), line length ~100–110 → ~75 characters (34em),
  captions, video notes and speaker lists 13–14.5px → 15px. Swiss Med and the Nursing souvenir use the magazine
  stylesheet and take readable.css unchanged; the conference and 2001/2002 pages have selectors adapted to their
  own layout. Sizes only.
- Checked (Playwright, 390 and 1366 px): all 6 return 200, no sideways scroll, all images load, videos, QR codes
  and transcripts unchanged. Server files matched the repo beforehand; previous CSS backed up on the server in
  `~/publication-backups-2026-10-20/proceedings/`. Page cache purged.
- Repo copies synced from the server (each = previous repo copy + the block). proceedings_to_wp.py now appends
  the conference block, and the souvenir build script adds readable.css last; Swiss Med's build already did.
  Inauguration 2001 / First Anniversary 2002 have no build script — re-add the block by hand if they are reconverted.

## 2026-10-20 — Keyboard use and link names (keyboard/link-text check)
Read-only check first (25 pages, full Tab walks at 390 and 1366 px, axe-core 4.12.1): no axe violations, no vague or
empty link text, no traps, every stop has a visible focus ring. Fixed the menu-independent findings:
- **mu-plugin** `sssihms-wfd-patient-access.php`, new `sssihms_wfd_keyboard_nav()` (wp_footer priority 8, blog 4 only):
  - Skip link now moves focus to `#main-content` (Divi's smooth-scroll handler had cancelled the jump and left focus on
    the link, so the next Tab returned to the header — all 25 pages). After the fix the next Tab is the page's first link.
  - Desktop menu: submenus open while focus is inside their parent (`:focus-within`), so the 101 submenu links are
    reachable by Tab (were 0); parents have `aria-haspopup`/`aria-expanded`; Escape closes the open submenu and returns
    focus to its parent. Menu content and order unchanged (restructuring waits for D1). The skip link bypasses the
    longer header.
  - Mobile menu button (`.mobile_menu_bar`, a span) is now a focusable button named "Menu" with `aria-expanded`;
    Enter/Space toggle it, Escape in the open menu closes it and returns focus to it.
  - Phones: `scroll-padding-bottom:80px` so the fixed call bar no longer hides focused links (Cardiology: 7 → 1 of 52).
  - `sssihms_wfd_external_links()` also gives same-site `target=_blank` links (PDF brochures, flyers) a spoken
    "(opens in a new tab)".
- **Page content** (aria-label added to the existing link, visible text unchanged, label contains the visible text):
  Home 54830 the two "Brochure (PDF)" buttons → "SPEED 2026 Brochure (PDF)" / "Cardiac Anaesthesia CME 2026 Brochure
  (PDF)"; Kannada/Hindi/Telugu/Bengali 55667–55670 in-content "English" → "For Patients (English)"; Appointments 735
  in-page "Contact" → "Contact details on this page"; Donate 55654 the two "289703" phone links → "Call 08555 289703".
  Written with `$wpdb->update` after checking every expected match count; backups `bak-content-<id>-linknames.txt` (7)
  and the previous mu-plugin (`…bak-2026-10-20-keyboard`) in `~/a11y-backups-2026-10-20/` on the server; cache flushed.
- Tested by injection, then live: skip link, Tab into submenus (all visible), Escape, mobile button (Tab, Enter, Space,
  Escape), names above; axe no violations on the 9 changed pages at both widths; no script errors.
- **Waits for D1 (menu decision):** the header is now ~110 Tab stops on desktop and the open mobile menu 110; the
  length belongs to the menu restructure.

## 2026-10-21 — Lab & Blood Bank pages from the department brochure
Source: the department's brochure text (Aug 2025), its `graphs.doc` and seven photos. Written with `$wpdb->update` after
checking every expected match count and the pre-write hash; no revisions; cache flushed. Backups
`bak-content-412.txt`, `bak-content-1247.txt` in `~/labbb-backups-20261021/` on the server.
- **Lab & Blood Bank (412)**, 1,164 → 1,526 words:
  - Overview: the department's vision statement.
  - "What the Laboratory Covers" cards: daily workload line (`info-card-meta`, "Each day (2025): …") on Biochemistry
    (240 samples, 1,400 tests), Microbiology (12–15 culture samples), Haematology & Clinical Pathology (80 clinical
    pathology samples), Histopathology (10 samples), Blood Bank (80 investigations, 40 units crossmatched); scope
    sentences (biochemistry test menu, round the clock; serology; clinical pathology specimens; FNAC, PAP, fluid and
    liquid-based cytology, frozen sections). **Headings renamed:** Microbiology → "Microbiology & Serology",
    Histopathology → "Histopathology & Cytopathology". ◆ icon + `info-card-head` order unchanged on all 9 cards.
  - Outsourced card and QA list: "accredited" → "NABL-accredited". QA list +5 (pre-analytical QC, internal QC +
    EQA in every section, LIS since 2001 with delta/reflex/duplicate checks, 24×7 cross-trained technicians, equipment
    upkeep); new sub-block "Infection Control and Hospital Committees" (HICC chaired by the Director, Microbiologist
    as Secretary; outbreak protocols per CDC; antibiotic escalation/de-escalation; Ethics Committee) inside the same
    section, so background alternation is unchanged.
  - Blood Bank list +2: families need not arrange blood; licensed by the Drugs Control Department of India.
  - BSc MLT card: four-year programme under RGUHS; alumni destinations.
  - "The Laboratory at Work" gallery +2: media **56389** `2026/10/wfd-lab-biochemistry.jpg` (caption "Biochemistry
    analysers"), **56390** `2026/10/wfd-lab-histopathology.jpg` ("Histopathology — microtome and cryostat").
    Re-encoded 1600 px, q82, EXIF/GPS stripped (colour profile kept).
- **Lab Infrastructure (1247)**, 615 → 633 words: SD Biosensor F100 (biochemistry), Tulip fully automated ELISA
  processor (microbiology; brochure model name "Euphoriea" not used, unverified), Nikon E200 microscope, Eziprep
  liquid-based cytology (pathology).
- Unchanged: /services/ card (61), menu items, Blood Donation (52021); brochure does not contradict them.
- **Photos not used:** Haematology (analyser screen shows a legible sample ID and a full blood-count result); both
  blood-donation photos (donors identifiable). The single-donor photo is the same image already live in the 412
  gallery as `2015/04/lab-blood-donation.jpg` — left in place, flagged for Praveen. Microbiology and Blood Bank photos
  are already live (`lab-microbiology.jpg`, `lab-blood-bank.jpg`); not re-uploaded.
- **graphs.doc:** five charts, no text — the three test-volume trend charts already on 412, plus Blood Bank
  "components prepared" and "discard %" (2003–2025). Nothing new used: the components chart's title and series name
  disagree on what it counts; the discard figures already on the page match it.
- **Conflicts left for the department (live value kept):** department name "Laboratory Medicine" (site) vs "Laboratory
  Diagnostics" (brochure); growth hormone added 2011 (site milestone) vs 2004; procalcitonin 2024 vs 2025; component
  separation "97%" vs "> 97%"; "Leica microtomes" (plural) vs one Leica RM2125RTS; discard rate "1.8% in 2025" comes
  from a file saved 12-Aug-2025, so 2025 is a part year.

## 2026-10-21 — Cardiology pages from the department brochure (Aug 2025 condensed write-up)
Source: `Department of Cardiology-Condensed version.docx` + 4 photos. Most of the write-up was already live
(overview, CCU 36 beds, cathlabs, academic record, publications); only the gaps were added. Live facts were kept
where they differ (OPD and cathlab volumes).
- **Overview 81** (/cardiology/), words 1067 → 1111:
  - "Individual Attention, Customized Evaluation": new paragraph — intravascular imaging, fractional flow reserve
    (FFR) and AI-assisted echocardiography.
  - "Procedures Performed" grid: 4 new items after Coronary Angioplasty (Intravascular Imaging-guided Coronary
    Angioplasty; Rotablation, Intravascular Lithotripsy (IVL) and Calcium Modification; Fractional Flow Reserve
    (FFR) Assessment; Alcohol Septal Ablation). Two existing items extended: "Radiofrequency Ablation (2D and 3D
    mapping)", "Conduction System Pacing, including Left Bundle Branch Area Pacing".
- **Infrastructure 104** (/cardiology/infrastructure/), words 552 → 592:
  - Cardiology OPD: new paragraph — GE Vivid Ultra E95 and Philips EPIC CVx v11 with AI-assisted analysis (no counts).
  - Cathlabs and CCU: CCU sentence — special support for paediatric patients and complex emergencies.
  - "Diagnostic Equipment in the OPD" grid: 6th photo — existing media **52786** (IMG_5808, 1024×768 size; byte-identical
    to the brochure's "Dr. Barooah -scaled.jpg"), alt "Dr. Barooah performing a paediatric echocardiogram on a Philips iE33".
    No new media imported.
- No change: Faculty 108, Achievements 663, Events 713 (brochure has nothing new for them). No drafts, no new cards.
- Photos held back: Cath procedure in progress (patient name + WS MRN on the cathlab monitor); Dr. Reeta with patients
  and Prayag Kini with patient (recognisable faces of a child / accompanying person). **Both of the latter are already
  live as faculty photos on 108 (media 52758, 52762)** — left unchanged, flagged to the owner.
- Written with `$wpdb->update` after checking each expected match count was 1; `clean_post_cache`; W3TC flushed.
  Backups: `~/brochure-backups-20261021/cardiology/post-81-before.html`, `post-104-before.html` on the server.
- Checked live: both pages 200, new text present, subnav/feature items/photo cells intact (28 feature items on 81,
  20 photo cells on 104), all 24 + 32 image URLs 200.

## 2026-10-21 — Cardiac Surgery (CTVS) pages from the department brochure
Source: `CTVS Brochure writeup.docx` (13-Aug-2025) and 26 photos. Written with `$wpdb->update` after checking every
expected match count (all 1) and that each page's sha256 still matched the backup; no revisions; `clean_post_cache`;
W3TC flushed. Backups `post-85.html`, `post-112.html`, `post-590.html` + `manifest.tsv` (sha256) in
`~/brochure-backups-20261021/ctvs/` on the server.
- **Infrastructure — CTVS (112)**, 327 → 654 words:
  - "Four Theatres" text: + laminar airflow and HEPA filtration in all four cardiac theatre suites.
  - "A 19-Bed, Fully Monitored ICU" text: + paragraph on Siemens/GE ventilators for adult, paediatric and neonatal
    patients, Nihon Kohden Life Scope continuous haemodynamic monitoring, infection-control and life-support facilities.
    Bed count left at 19 (brochure says 18; see conflicts).
  - "Theatres and Intensive Care" gallery +2: **56442** `2026/10/ctvs-operating-theatre.jpg` ("A cardiac surgery
    operating theatre"), **56444** `2026/10/ctvs-surgery-in-progress.jpg` ("Open-heart surgery in progress").
  - New code module "Equipment in Pictures" (section "Our Equipment", plain `section` after the `section-alt`
    equipment list) — 18 `info-card-img` photo cards, `aspect-ratio:1/1` on the figure and `object-fit:contain` on the
    img (inline) so portrait equipment shots are not cropped; group headings `h3.rb-h`. No ◆ icon on photo cards
    (follows the photo-card pattern on Patient Speak, 1218).
    - Operating Theatre: Schaerer Axis OT Table (56407), Dr. Mach LED Operating Lights (56410), GE Avance CS2
      Anaesthesia Machine (56412), Valleylab Force FX Diathermy Machine (56414), Luxtec Surgeon's Headlight (56416),
      Surgical Instruments (56418)
    - Perfusion: Stöckert S5 Heart-Lung Machine (56419), Mercury Heater-Cooler Unit (56421), Dideco Compact Advanced
      Autotransfusion System (56424), Medtronic ACT II Machine (56426), Maquet CS100 Intra-Aortic Balloon Pump (56427)
    - Intensive Care Unit: GE Carescape R860 Ventilator (56429), Siemens Servo 300 Ventilator (56431), Smiths Medical
      Graseby 2100 Syringe Pump (56433), CodeMaster Defibrillator (56435)
    - Imaging and Monitoring: Philips EPIQ Colour Doppler (56436), Nihon Kohden Life Scope Patient Monitor (56438),
      Techno Medica GASTAT-720 Blood Gas Analyser (56440)
  - Existing equipment-list cards ("Operating Theatres", "Intensive Care") unchanged.
- **Cardiac Surgery overview (85)**, 1,068 → 1,283 words:
  - Intro: + all ages (newborns to elderly); "an average of 1,200 surgeries a year" (brochure figure, not reconciled
    against the register); referrals from across India and abroad.
  - New code module "Surgical Services" (`section-alt`, between Faculty and Common Open-Heart Procedures), 6 cards
    with ◆ icon: Adult Cardiac Surgery, Paediatric Cardiac Surgery, Vascular Surgery, Thoracic Surgery, Minimally
    Invasive Surgery, Post-operative Rehabilitation (Sai Rehabilitation Program, SRP).
  - "Training in Cardiac Surgery": grid `--cols:3` → `--cols:2`; BSc Perfusion card + "three years of study followed
    by a one-year internship, under RGUHS"; new card "CME and Workshops" (◆ icon, link to /achievements-ctvs/).
- **Achievements — Cardiac Surgery (590)**, 1,281 → 1,352 words: "Beyond the Operating Theatre" +2 cards (◆ icon):
  "International Collaborations", "Alumni Across India and Abroad".
- **Faculty — CTVS (116):** unchanged — the brochure has no faculty content.
- **Media:** 20 imports, IDs 56407–56444 (2026/10/ctvs-*.jpg), re-encoded ≤1600 px, q82, auto-oriented, EXIF/GPS
  stripped (ImageMagick; three originals carried a rotate-90 orientation tag). Two crops: R860 ventilator (left third
  removed — an ICU patient's face was in frame); Stöckert S5 (bottom strip removed — a perfusion chart with a patient
  label, MRN and barcode was in frame). Several photos carry a burned-in camera date stamp (2025/08/13).
- **Photos held back:** `CTVS ICU.jpg`, `CTVS ICU (2).jpg`, `CTVS ICU.jpeg` (patients' faces visible);
  `Hill-Rom ICU Patient Bed.jpg` (occupied bed, patient's face visible); `CTVS OT (2).jpg` (OT whiteboard shows a
  patient name, date, blood group and height). `CTVS OT.jpg` is clean but was not used (gallery kept to 4).
- **Conflicts left for the department (live value kept):** ICU 19 beds (site) vs 18 Hill-Rom beds (brochure);
  heart-lung machines "LivaNova Sorin S5 PRO & Essenz" (site) vs "Stocker/Stockhert S5" (brochure; console reads
  Stöckert S5); fellowships — site lists Paediatric Cardiac Surgery only, brochure adds adult cardiac surgery;
  BSc Perfusion on 590 "a three-year allied-health degree" vs brochure and /bsc-perfusion/ "3 years + 1-year
  internship"; masterclass reach "55+ countries" (site) vs "over 50" (brochure); defibrillator labelled Agilent in
  the brochure, unit carries the Hewlett-Packard logo (caption neutral "CodeMaster").

## 2026-10-21 — College of Nursing: brochure material (Aug 2025) → page 259 + draft child page 56422
Source: `~/Downloads/CON - BROCHURE/` (`ACADEMIC CONTENT FOR DRAFT BROCHURE ABRIDGED.docx` + 7 photo folders, 82 photos,
all viewed). The docx is Institute-wide (all UG/PG/DNB/fellowship programmes); its nursing-specific facts are few.
- **Page 259** (`/academics/nursing-and-allied-health/`): one paragraph added at the end of "Born of Bhagawan's Call",
  after "…no tuition fees are charged.": the 4-year programme includes a mandatory internship period, is fully
  residential (community living; growth of body, mind and spirit), and students have consistently won gold medals and
  state ranks. Written with `$wpdb->update` (single-occurrence check, content hash checked against the backup first),
  `clean_post_cache`. 1,417 → 1,460 words. No other section, card, admissions text or link touched.
- **New draft page 56422** "College of Nursing" (`college-of-nursing`, parent 259, `post_status=draft`, not in any
  menu): banner, Bhagawan's "purpose of education" quote from the brochure, "Education for Body, Mind and Spirit" intro
  (with a button back to page 259), then six photo sections: Body — Sports, Fitness and Service; Mind — Yoga and
  Meditation; Spirit — Prayer and Devotion; EHV — Values, Brought to Life; Co-curricular — Learning Beyond the Syllabus;
  Extra-curricular — Celebrations and Campus Life. Builder meta copied from 259 (`_et_pb_use_builder=on`, default
  template, `et_right_sidebar`, `_sssihms_page_css=1`), Yoast metadesc set. 404 words, 16 photos. Preview:
  `https://whitefield.sssihms.org/?page_id=56422&preview=true` (logged in). Page 259 does not link to it yet; add a link
  when it is published.
- **Media** (blog 4, `2026/10/`, resized ≤1600 px, q82, EXIF/XMP/GPS stripped, alt text set): 56391 con-kho-kho,
  56392 con-table-tennis, 56393 con-sports-meet-2025, 56394 con-yoga, 56395 con-yoga-day, 56396 con-suprabhatam,
  56397 con-nagarasankeerthanam, 56398 con-gratitude-programme-brindavan, 56399 con-ehv-programme-1 (600 px source),
  56400 con-ehv-programme-2 (583 px source), 56401 con-lamp-lighting-2025, 56402 con-cne-2025,
  56403 con-world-water-day, 56404 con-onam, 56406 con-independence-day, 56409 con-annual-day-2025. All used only on
  draft 56422.
- **Backups** `~/brochure-backups-20261021/con/` on the server: `259-post_content.txt` (sha256 `accb037d…07ff3`,
  matched the DB) and `259-post.json` (post + meta).
- **Not changed:** the souvenir 56292, the home-page B.Sc Nursing notice (brochure has nothing newer), admissions /
  fees / seats / eligibility / affiliation text, the AHS cards, menus. W3TC flushed; page 259 200 with all 13 existing
  sections, all 34 image URLs 200.

## 21-Oct-2026 — support-department brochures (FMS, HMIS, Admin, Finance & Accounts)

Applied directly to the live database with `$wpdb->update` + `clean_post_cache` (no kses, no revision).
Each write was gated on the sha256 of the content it was built from. Source: the Aug-2025 brochure
material (`FMS Brochure.docx`, `HMIS Profile for Brochure.docx`,
`Finance And Accounts Brochure Basic 13082025.docx`, `Admin brochure/` photos).
Backups: `~/brochure-backups-20261021/support/` on the server (`post-212*`, `post-55711*`: content + JSON of row and meta).

| What | Where | In the prototype? |
|---|---|---|
| New `et_pb_code` section "Department by Department" (18 cards, 16 with photos) and a gallery "Around the Campus" (8 photos), inserted before "Service Beyond Infrastructure". 517 → 1,473 words. Page stays out of all menus. | page **55711** `/facility-management-services/` | **no — drifted** |
| Three paragraphs added to the ATHMA, MedDream and NAV text modules; new `et_pb_code` section "Systems for Staff and Services" (4 cards) inserted before "Using Data to Improve Care". 1,036 → 1,344 words | page **212** `/hmis/` | **no — drifted** |
| **Draft** "Hospital Administration" (`hospital-administration`), sibling of /hmis/ with the same Divi meta, `_sssihms_page_css`, banner and Services tab strip. The intro says text is still needed from the department, plus an 11-photo gallery | page **56465** (draft) | n/a |
| **Draft** "Finance & Accounts" (`finance-accounts`), the same skeleton: Core Philosophy (3 cards), Governance and Transparency (2 cards), and a link to /transparency/ | page **56466** (draft) | n/a |

New card headings: FMS: Electrical · HVAC · Utilities and Maintenance · Biomedical Engineering ·
Central Sterile Services Department (CSSD) · Laundry · Telephone and Communication · Landscaping ·
Transport · Housekeeping · Estate Office · Audio-Visual Services · Security · CCTV Surveillance ·
Fire and Safety · Organic Waste Converter · Water Treatment and Recycling · Seva Dal.
HMIS: Attendance, Leave and Payroll · Secure Entry · Service Desk · One IT Team for the Trust’s Hospitals.
Finance draft: No Billing Counter · Funded by Donations · Research and CSR Support ·
Collective Decision-Making · Due Diligence. All use the `◆` placeholder icon.

Media imported (blog 4, `2026/10/`, EXIF stripped, ≤1600 px, q82): **56405–56462** (35 attachments;
the IDs in between belong to other agents): 24 `fms-*.jpg` on page 55711 and 11 `admin-*.jpg` on draft 56465.
Three FMS images (`fms-audio-visual-mixer`, `fms-owc-compost-centre`, `fms-stp-unit`) come from the
images embedded in `FMS Brochure.docx` and are at their native size (464–693 px), not upscaled.

Deliberately not published:
- the HMIS hosting and infrastructure section of the brochure (cloud provider, virtualisation and SAN, VPN, product versions, attendance, payroll, access-control and ticketing product names)
- the Finance "Annual Expenditure ₹500+ Million" figure
- the CCTV camera count
- the Seva Dal headcount, which conflicts with /sevadal/

Server housekeeping: `chmod 755 ~` was run by mistake during media staging, then set to
`750` (the `HOME_MODE` in `/etc/login.defs`). The original mode was not recorded.

## 21-Oct-2026 — Neurosciences brochure (Aug 2025) → Neurosurgery pages; Neurology draft

Source: `~/Downloads/Neurosciences Brochure, photos 2025/` (Neuro_Sciences_Brochure_Centenary2025.docx,
Neurology_Department_Brochure  final.docx, 9 photos). Applied with `$wpdb->update` + `clean_post_cache` (no kses, no
revision); each write was gated on the DB sha256 still matching the backup. All edits are pure insertions, apart from
one grid column count. Backups: server `~/brochure-backups-20261021/neuro/` (post-<id>.html + db-sha.txt).
W3TC flushed; all six pages 200, existing sections intact, all 20 image URLs 200.

- **Neurosurgery overview (87)**, 977 → 1,140 words: the "Advanced Neurosciences" section gets one new paragraph
  (the motto "Healing Hands, Enlightened Minds", the brochure's "Legacy of Excellence" mission line, and end-to-end
  care from routine to complex). New text module **"Our Care Pathway"** (section-alt, before the free-of-charge band):
  5 pathway ticks; sub-heading "Our Promise to Every Patient" with 5 cards (*Completely Free of Charge, Holistic Care,
  Collaborative Expertise, Cutting-Edge Technology, Compassionate Service*); Bhagawan quote "In the service of
  humanity lies the true worship of the Divine."
- **Services (559)**, 1,673 → 1,745 words: new code module **"Centres of Expertise"** (section-alt, first after the
  banner), 6 cards: *Complex Brain & Spinal Tumours, Vascular Neurosurgery, Minimally Invasive Spine Surgery,
  Endoscopic Skull Base Surgery, Endovascular Neurosurgery, Paediatric Neurosurgery*.
- **Faculty (126)**, 102 → 124 words: Visiting Faculty, Dr Ravi Goyal + detail line "ICU and ward nurse training";
  new faculty card **Alpa Uchil** — Nurse Practitioner, Johns Hopkins School of Nursing, Maryland, USA; ICU and ward
  nurse training. Existing names and designations unchanged.
- **Infrastructure (122)**, 380 → 397 words: "In the Operating Theatre" gallery + second row (`photo-grid pg-2`,
  2 cols): media **56468** `2026/10/www-nesu-medtronic-neuro-navigation.jpg` (alt "Medtronic StealthStation
  neuro-navigation system in use in a neurosurgery operating theatre"; caption "Medtronic neuro-navigation in use"),
  **56469** `2026/10/www-nesu-leica-microscope-theatre.jpg` (alt "Leica operating microscope in use during
  neurosurgery"; caption "Operating under the Leica microscope"). EXIF rotation applied, then re-encoded at 1600 px,
  q82, with EXIF/GPS stripped (colour profile kept). New card **"Support Services"** (high-definition imaging, advanced
  laboratories, telemedicine follow-ups) in the "Wards, Theatres and Equipment" grid (third card in a 2-col grid).
- **Achievements (669)**, 5,036 → 5,069 words: new card **"Nursing Excellence"** in "Standing & Contributions"
  (ICU/ward nurse training by Dr Ravi Goyal and Alpa Uchil; 190 nurses certified 2016–2025). That grid changed from
  `--cols:3` to `--cols:2` so the four cards sit 2×2.
- **Events (671)**, 89 → 104 words: new text module **"In the Community"** (section-alt): stroke awareness
  programmes, rural health camps, public education on neurological health.
- **Neurology draft 56481** (new, `post_status=draft`, slug `neurology`, 409 words), modelled on 87: same
  section/row/column wrapper, banner with `2022/11/Neurology.png`, in-page subnav (#overview/#services/#faculty/
  #infrastructure), meta copied from 87 (`_wp_page_template` fullwidth, `_et_pb_use_builder` on, Divi layout flags,
  `_sssihms_page_css`=1). Sections: "Healing Beyond Boundaries"; "Our Clinical Spectrum", 5 cards (*Acute Neurological
  Emergencies, Chronic Neurological Disorders, Neuromuscular & Movement Disorders, Headache & Migraine Clinics,
  Neuro-rehabilitation*); "Faculty", 2 cards (*Our Neurologists; Learning, Research & Sharing Knowledge*) plus a visible
  `[Draft: faculty names and designations to be supplied by the department before publication.]` note; "Tools for
  Precision", 4 cards (*Neuroimaging, Neurophysiology Laboratories, Stroke Unit, Neurocritical Care*); "In the Spirit of
  Service"; free-of-charge band. No photos. Not published, not linked from the /specialties/ card (59 untouched),
  in no menu (`nav_menu_options.auto_add` is empty). Preview: `https://whitefield.sssihms.org/?page_id=56481&preview=true`.
  Waits on decision D3.
- **Photos held back (7):** Neuro ward (seated patient's face and wristband, other patients in beds); Neuro ICU
  (ventilated child's face, bed number 132); Neuro OPD front desk (waiting room full of identifiable patients and a
  child); Neurology EEG, Neurology NCV, Neurology OPD 1, Neurology OPD 2 (patients' faces; OPD 1 also has patient
  paperwork on the desk). All four Neurology photos failed, so the draft has no images.
- **Not used / conflicts (live value kept):** "70 neuro beds — 50-bed ward + 20-bed Neuro ICU" (infrastructure 122
  already says 50 + 20; overview 87 "Department in Detail" says a 158-bed neurosciences facility with a 38-bed ICU);
  "1,500–1,800 neurosurgical procedures annually" (the register on the statistics dashboard gives 1,726 / 1,819 /
  1,880 / 2,016 for 2022–2025); Dr Ravi Goyal "Retired Neurosurgeon, Florida" + "MD, FRCS, FRCS, FACS" (faculty 126:
  "Consultant Neurosurgeon, USA"; overview 87: "Dr. Ravindra Goyal — McLaren-Flint Hospital, USA"; FRCS duplicated in
  the source, so qualifications not added). Neuro ICU kit, OT equipment, DNB and research bullets are already live, so
  they were not duplicated. "Centenary 2025" appears only in the source file name; there is no centenary wording on
  the pages.

## 2026-10-21 — Dietary Services published; Patient Welfare Services and Library drafts (department brochures)
Source: `Dietary Write-up.docx` and 29 photos (Aug 2025); `Patient Welfare Services Brochure Writeup.docx` and
`Patient_Welfare_Services_OnePager.docx`; `Library Brochure.docx` and 13 photos. Pages written with `$wpdb->update` after
checking the pre-write sha256 and every expected anchor count; no revisions; W3TC flushed. Backups in
`~/brochure-backups-20261021/dietary-pws-library/` on the server: `bak-content-52894.txt`, `bak-content-61.txt`,
`bak-post-*.json`, `bak-meta-*.json`, `bak-menu-116.csv` (all 110 items before the add),
`bak-content-52894-heldback.txt`, `bak-content-56492-heldback.txt`.
- **Dietary (52894, `/dietary/`, top-level like `/physiotherapy/`)**: the existing 2022 Divi page (blue slider) was rebuilt
  in the Physiotherapy layout, 89 → 851 words (797 before the held-back photos), and renamed "Dietary" → "Dietary Services". Meta now matches 206:
  `page-template-fullwidth.php`, `_sssihms_page_css=1`, builder 4.27.0. Banner + Services subnav (with a "Dietary"
  tab, on this page only), then: Food That Is Medicine (the live facts kept: the only department inaugurated by
  Bhagawan, 21-Dec-2000; "the food … will be medicine"), Meals Through the Day (6 cards), Therapeutic Diets (diet
  list), How Meals Reach Patients (4 cards), Food Safety and Quality, Diet Counselling at Discharge, Seva in the Kitchen,
  and the "Every Service Here Is Free of Charge" band.
  New card headings: Three Main Meals, Snacks, Night-time Milk, Nutritional Supplements, Linked to the HMIS, For
  Attendants of Children, Prepared in Our Kitchen, Plated and Sent to Every Ward, Served on Safe Tableware, Washed and
  Dried by Machine.
- **Services (61)**: new 7th card "Dietary Services" after Physiotherapy, with a `btn btn-outline` link to `/dietary/`.
  281 → 308 words.
- **Menu 116**: item **56490** "Dietary Services" → page 52894, parent 55176 (Services), position 65, between
  Physiotherapy (64) and Telemedicine (now 66). WP-CLI shifted every later item by +1 (110 → 111 items).
- **Drafts (not published, not in menus)**: **56491** "Patient Welfare Services" (`patient-welfare-services`, top-level,
  modelled on Facilities 734, For Patients subnav, 576 words); **56492** "Library" (`academics/library`, parent 63,
  modelled on Fellowship 255, 197 words, 6 photos).
- **Media, first pass**: 56470–56480, 56482–56489 (19). The tray shots were cropped to drop the name and bed labels. The
  salt-restricted tray also had a handwritten slip behind its "1 g salt" tag, which was blurred.
- **Media, held-back pass** (Praveen: "post the photos you held back"; faces left as they are, text identifiers
  blurred on the full-resolution originals): 56493–56503 on Dietary, 56504 on the Library draft. All 1600 px max,
  q82, EXIF/GPS stripped. Not uploaded twice; no duplicates were in the library.
- Reused existing media 1540 `2015/06/Swami-blessing-dietary-exhibits.jpg` in the Seva gallery.
- Not changed: "Types of Diets" (236, published, empty content), the other Services pages' subnavs.

## 2026-10-21 — Held-back brochure photos: Cardiology, Lab & Blood Bank, Cardiac Surgery
Praveen asked for the photos held back earlier on 21-Oct to be posted, faces included. Text identifiers were blurred
on the full-resolution original before upload (ImageMagick `-region … -blur`), each region was re-checked at full
size, and the photos were re-encoded at 1600 px, q82, with EXIF/GPS stripped. Pages were written with `$wpdb->update`
(WHERE ID + old content), after checking every expected anchor count; no revisions; `clean_post_cache`; W3TC flushed.
Backups (`post-<id>.before.html` / `.after.html`) are in `~/brochure-backups-20261021/heldback-a/` on the server.

- **Cardiology overview (81)**, 1,215 → 1,244 words: new gallery module "Care in Practice" (eyebrow "In the
  Department", `photo-grid pg-3`, plain `section`) inserted after "What Sets the Department Apart":
  - **56512** `2026/10/cardiology-cath-procedure-in-progress.jpg`, "A procedure in progress in the cathlab".
    Redacted: the cathlab monitor's patient name (three places) and the MRN / DOB / date block.
  - **52758** (existing 2022 upload, byte-identical to the brochure file, no EXIF) `2022/11/Dr.-Reeta-with-patients-1024x768.jpg`,
    "Dr. Reeta Varyani with patients in the Cardiology OPD". Not redacted: the only legible text is the doctor's door
    plate and a furniture asset tag.
  - **56513** `2026/10/cardiology-consultation-dr-prayaag-kini.jpg`, "Dr. Prayaag Kini examining a young patient"
    (spelling "Prayaag" as on the faculty page). Redacted: a handwritten note on a desk leaflet (a person's name and
    phone number) and a handwritten number on a second leaflet.
- **Cardiology infrastructure (104)**: not changed. The cath photo went to the overview, which the brief allowed.
- **Lab & Blood Bank (412)**, 1,526 → 1,537 words, "The Laboratory at Work" gallery has 11 → 13 photos:
  - **56514** `2026/10/lab-haematology-sysmex-xq-320.jpg`, "Haematology — Sysmex XQ-320 analyser", placed after
    Histopathology. Redacted: the whole analyser screen (sample ID, date, full blood-count result, barcode) and the
    sample-tube barcodes in the rack.
  - **56515** `2026/10/blood-bank-donors-donating.jpg`, "Voluntary donors in the donation room", placed after the
    existing "Voluntary blood donation". Not redacted: the only text is the wall protocol notice and furniture asset tags.
  - `2015/04/lab-blood-donation.jpg` was kept.
- **Cardiac Surgery infrastructure (112)**, 655 → 688 words:
  - "Theatres and Intensive Care" gallery (`pg-2`) has 4 → 8 photos: **56519** `ctvs-ot-surgery-team` "The surgical
    team at work"; **56518** `ctvs-ot-surgery-anaesthesia-station` "Anaesthesia and monitoring during open-heart
    surgery" (redacted: the whole whiteboard, which showed date, name, age/sex, IP no., diagnosis, blood group,
    height and weight, plus the anaesthesia chart with its barcode and handwritten patient fields); **56516**
    `ctvs-icu-nursing-care-2` "Nursing care in the cardiac surgery ICU"; **56517** `ctvs-icu-ward-view` "The cardiac
    surgery ICU". The ICU photos and OT team photo needed no redaction: the monitors, charts and slips are not legible.
  - "Intensive Care Unit" equipment group: new card **"Hill-Rom ICU Patient Bed"** (same markup as the sibling cards,
    no ◆ icon), **56520** `ctvs-icu-hill-rom-patient-bed-768x576.jpg`. Redacted: the burned-in camera timestamp.
    The bed's Hill-Rom equipment label was left as it is.
  - "18-bed" ICU and "LivaNova Sorin S5" were not touched.
- **Not posted:** `Blood donation.JPG` is the same frame as the live `2015/04/lab-blood-donation.jpg`, so it would
  have been a duplicate. `CTVS ICU.jpg` is a near-duplicate of `CTVS ICU (2).jpg` (same scene, seconds apart).
  The redacted-ready copies are in the scratchpad `heldback-a/final/` folder.
- **Flag (not my page):** the Cardiology faculty page (108) already uses the unredacted 2022 original
  `2022/11/Prayag-Kini-with-patient.jpg` (media 52762). The desk leaflet in it carries a handwritten name and phone
  number, and the file still has iPhone EXIF.

## 21-Oct-2026 — held-back brochure photos published (College of Nursing, FMS, Hospital Administration)

Praveen asked for the photos held back earlier on 21-Oct to be published; faces of students, patients and visitors
are his decision. The only redaction was blurring live CCTV feeds. Written with `$wpdb->update` + `clean_post_cache`
(no kses, no revision). Each write was gated on the sha256 of the backed-up content. W3TC flushed.
Backups: `~/brochure-backups-20261021/heldback-b/` on the server (`<id>-post_content.txt` + `<id>-post.json` for
56422, 55711, 56465).

| What | Where | In the prototype? |
|---|---|---|
| 11 photos: +3 in "Sports, Fitness and Service" (chess, carrom, blood donation drive), +3 in "Prayer and Devotion" (Gratitude Programme, two Crystal Anniversary), new "Community Health" sub-grid (`h3.split-title` + 2-col `photo-grid`, 4 photos) under "Learning Beyond the Syllabus", one `prose-figure` (Adult Health Nursing lab) under the intro button. 436 → 498 words | page **56422** `/academics/nursing-and-allied-health/college-of-nursing/` | **no — drifted** |
| 4 photos: CCTV Surveillance card gets an `info-card-img`; "Around the Campus" gallery +3 (Estate Office, GE CT scanner, hospital car). 1,439 → 1,458 words | page **55711** `/facility-management-services/` | **no — drifted** |
| 5 photos added to the "Campus and Amenities" gallery (Food Court ×2, Student Food Court, Patient Attender Dormitory, Patient Attenders' Block). Still `draft` | page **56465** (draft) | n/a |

Media (blog 4, `2026/10/`, ≤1600 px, q82, APP1–15 metadata stripped, never upscaled; alt text set):
56521 con-chess · 56522 con-carrom · 56523 con-blood-donation (583 px source, Word shadow trimmed) ·
56524 con-gratitude-programme · 56525 con-crystal-anniversary · 56526 con-crystal-anniversary-kulwant-hall (1080 px source) ·
56527 con-chn-health-education (862 px source, shadow trimmed) · 56528 con-community-postings · 56529 con-diabetes-day ·
56530 con-immunisation-week · 56531 con-adult-health-nursing-lab · 56532 fms-cctv-monitoring · 56533 fms-estate-office-cctv ·
56534 fms-biomedical-ct-scanner · 56535 fms-transport-staff-car · 56536 admin-food-court-serving ·
56537 admin-food-court-dining-hall · 56538 admin-student-food-court · 56539 admin-attender-dormitory · 56540 admin-attenders-block.

Redactions (originals untouched; redacted masters in `scratchpad/heldback-b/work/`):
- `CCTV MONITORING.JPG` → 56532: all 16 camera tiles blurred, and the partly visible camera IP address in the device list.
- `ESTATE OFFICE.jpg` → 56533: the wall-mounted CCTV display blurred (polygon mask; monitor bezel, desk and staff left sharp).

No card headings added or renamed. Word counts here are of the stripped text and are not comparable with the
earlier agents' counts. Skipped as instructed: DSC08182 (blurred), the near-duplicates (incl. "Copy of" files by sha256),
the fire montage. Not in this brief and not posted: DSC08201 (a second telephone-console-room shot; screens and a
handwritten register on the desk).

## 21-Oct-2026 — Held-back Neurosciences brochure photos published (owner decision)

Praveen asked for the photos held back on 21-Oct ("post the photos you held back"). Faces of patients and the
public are his call and were left as they are; only text identifiers were redacted. Source:
`~/Downloads/Neurosciences Brochure, photos 2025/` (originals untouched). Redaction: ImageMagick `-region … -blur 0x16`
on auto-oriented full-resolution copies; every region re-checked at full resolution as unreadable. Then 1600 px,
q82, EXIF/GPS stripped (the three Display P3 photos converted to sRGB first). Edits via `$wpdb->update` +
`clean_post_cache` (no kses, no revision), gated on the DB sha256 matching the backup and on each anchor occurring
exactly once. Pure insertions. Backups: server `~/brochure-backups-20261021/heldback-neuro/` (post-122.html,
post-56481.html, db-sha.txt). W3TC flushed; 122 returns 200 with all existing sections intact, and all 19 image
URLs on it return 200; served files byte-identical to the redacted finals.

| What | Where | In the prototype? |
|---|---|---|
| 3-photo gallery (`photo-grid pg-3`) appended to "Wards, Theatres and Equipment": **56505** `2026/10/www-nesu-neuro-ward.jpg` ("Neurosurgery ward"), **56506** `www-nesu-neuro-icu.jpg` ("Neuro ICU"), **56507** `www-nesu-opd-front-desk.jpg` ("Registration at the Neuro OPD front desk") | page **122** (/neurosurgery/infrastructure/), 535 → 543 words | **no — drifted** |
| 2-photo grid (`pg-2`) in overview "Healing Beyond Boundaries": **56510** `www-neurology-opd-1.jpg` ("Examination in the Neurology OPD"), **56511** `www-neurology-opd-2.jpg` ("Consultation in the Neurology OPD") | draft **56481** (still `draft`), 611 → 628 words | n/a — draft |
| 2-photo grid (`pg-2`) in "Tools for Precision": **56508** `www-neurology-eeg.jpg` ("EEG recording in the neurophysiology laboratory"), **56509** `www-neurology-ncv.jpg` ("Nerve conduction (NCV) study") | draft **56481** | n/a — draft |

Word counts: `str_word_count(wp_strip_all_tags())`, which differs from the method used in the earlier neuro entry.

Redactions:
- **OPD 1:** referral letter, emergency case sheet with barcode, and billing slip on the desk. These were legible, so blurring was required.
- **OPD 2:** handwritten medicine envelopes and the referral form under them.
- **Precautionary** (not legible, but patient records or ID fields):
  - Ward: the case-sheet stack on the trolley.
  - ICU: the monitor's patient/bed header strip.
  - OPD front desk: a registration slip held in the waiting area, the case files and papers on the desk, a file label, and two handwritten wall papers.
  - NCV: the results screen and a form on the desk.
- **Not redacted:**
  - ICU bed number "132".
  - Ward sign "BEDS 61-66 / WARD L".
  - The wristband, which has no visible print.
  - The EEG screen, which shows the program menu with no patient data.
  - Asset tags such as "WS/FU/SC01/19", which are furniture codes, not MRNs.

No photos skipped. No other pages touched; no menu changes.

## 2026-10-21 — Service-card icons (audit F10) and follow-ups to the brochure updates
- **Card icons (plugin, repo copy deployed):** every `info-card-icon` / `acad-icon` / `pat-icon` / `inv-icon` glyph (◆ ◈ ◇ ✦ ⬡ ❤ ✚)
  is swapped by a `the_content` filter (priority 23) for the icon named after the card's h3 in
  `sssihms-wfd-assets/card-icons.php` (Lucide, ISC; chest X-ray and lungs drawn for the site). Unlisted headings keep
  their glyph; glyphs and icons are `aria-hidden`. Curled apostrophes are matched as straight ones. Styles printed in
  `wp_head` (page.css is not loaded on every page). 133 cards on 29 pages at launch, then the headings added by today's
  brochure updates (190 headings, 106 icons). Backups: ~/a11y-backups-2026-10-21/.
- **College of Nursing 56422:** intro paragraphs `max-width:none` (they sat in a 580 px column); published at
  /academics/nursing-and-allied-health/college-of-nursing/; page 259 links to it ("Life at the College: Body, Mind and
  Spirit →").
- **Cardiac Surgery (owner decisions):** ICU 19 → 18 beds (85, 112); equipment card and media 56419 alt "Stöckert S5" →
  "LivaNova Sorin S5" (the page's own name for the machine); gallery captions/alts of DSC08263 (surgery) and DSC08273
  (paediatric ICU) were swapped on 112 and are corrected. The infant ICU photo stays (owner decision). The Statistics
  tab is already hidden from visitors by `sssihms_wfd_hide_private_stats_tabs`.
- **Cardiology faculty 108:** Dr. Kini's photo now uses the redacted copy (media 56513; a handwritten name and phone
  number on a desk leaflet blurred) instead of the 2022 original 52762, same photo and 4:3 framing.
- **Photo rule (owner, 21-Oct):** faces of patients, donors, students and visitors may be published; legible names,
  MRNs, barcodes, results, wristbands, whiteboards, papers and CCTV feeds are blurred before upload.
- Backups: ~/brochure-backups-20261021/{con,ctvs,heldback-a}/.

## 2026-10-21 — OBGYN: department's tracked-change review applied, faculty and honorary consultant photo cards
Source: `obg website content.docx` (the 08-Oct-2026 review export of /obgyn/, returned with tracked changes by the department on 14 and 19-Oct-2026) plus the department's photo folders (`dept photos/`, `Faculty SSSIHMS OBG/`, `Honourary consultants OBG/`). Page **53292** only, edited with `$wpdb->update` + `clean_post_cache` (no revision, no kses), each replacement matched exactly once. Hash checked before each write. Two writes; the second only set the photo focal point on two cards.
- **Spectrum of Services:** added "advanced laparoscopic surgeries for endometriosis, laparoscopic tubal recanalisation, myomectomy, laparoscopic fertility preservation surgeries for prolapse"; removed "tubectomy in certain cases" (both department edits).
- **Beds, Theatres and Volumes:** spelling only ("Operation Theatre", "Gynaecology"). Figures unchanged; the docx gives no period for them.
- **The Department Team (Faculty):** four photo cards (cols 4) with designation, qualifications and interests from the docx faculty table: Dr. Sharmila Nagendran (HOD and **Additional Senior** Consultant, was "HOD and Consultant"), Dr. **Neekita** Pradhan (was "Nikhita", initials avatar), Dr. Kavya Kshatriya and Dr. Rachitha M. Prasad (Junior Consultants, new). Below them, a 2-photo grid: the four consultants, and the department's doctors and nurses.
- **Present Infrastructure:** +2 photos (labour room with two delivery tables; Phoenix radiant warmer, whiteboard blurred).
- **Legends & Honorary Consultants:** Dr. Rajalakshmi removed (department deletion); the honorary-consultant text list was replaced in place by nine photo cards (cols 3): "Honorary Consultant / Since YEAR", names and years unchanged. Dr. Sushila Shetty and Dr. Praveena Shenoy have inline `object-position:50% 60%` (tight close-ups).
- **Conferences and Presentations:** Dr. Sharmila Nagendran +2 (Gnanavarsha 2025; Endogyn 2026 video), card heading "Dr. Nikhita Pradhan" → "Dr. Neekita Pradhan" +1 (AICOG 2026), Dr. Kavya Kshatriya +1 (SLCOG 2026), new card **"Dr. Rachitha M. Prasad"** (Endogyn 2026 poster), Special Initiatives + "HPV vaccination drive for staff and students of SSSIHMS".
- Media **56541–56557** (17, `uploads/sites/4/2026/10/obg-*.jpg`): headshots cropped 4:5 and never upscaled (≤800×1000; small sources kept at native size, e.g. Sita Rajan 205×256); dept photos ≤1600 px; quality 82; EXIF/GPS stripped. Dr. Shivakumar's circular frame was filled with the sampled backdrop colour before cropping.
- Not used: two dept photos are re-encodes of images already on the page (`obg-gynaec-ot-laparoscopy.jpg` 55766, `obg-labour-room.jpg` 55767). The old `Sharmila-obg.jpg` (53391) stays in the library, no longer on the page.
- Words (rendered main area): 730 → 953.
- Backup on the VM: `~/brochure-backups-20261021/obg/` (`content-53292-before.txt`, sha256 5ee3dfd3…; `content-53292-after.txt`, sha256 cb53a8a5…).
- Still open (unchanged by the department): "established 1976" banner vs "2012 — Formation of the OBG department"; "50–60 deliveries per month" (no period) vs 554 newborns in 2024.
- **Services drafts (owner, 21-Oct):** Finance & Accounts 56466, Patient Welfare Services 56491 and Library 56492 sit
  under Services: Services tab strip (Dietary's) plus their own tab, breadcrumb "Departments · Services · …"; Library
  parent 63 → 0 (/library/). Still drafts for the owner's review. Neurology 56481 stays a draft; Hospital
  Administration 56465 stays a draft until the department sends text. Backups: ~/brochure-backups-20261021/services-drafts/.

## 2026-10-21 — Dietary photos fill their frames; AHA life-support training on Anaesthesiology Events
- **Dietary 52894:** the 23 gallery images carry inline `height:300px;object-fit:cover` (420 px for the therapeutic-diet
  tray grid) instead of the shared 240 px `contain`, so tall phone photos no longer sit in beige bars. Crop point
  `50% 50%`, except the attendant photo (`50% 30%`) and "Swami blessing dietary exhibits" (`50% 0%`). Page only;
  page.css unchanged.
- **Anaesthesiology Events 687:** new code module "AHA Life Support Training" after Academic Events, from text the
  owner supplied: AHA-affiliated CPR courses since 2012; BLS and ACLS at the AHA International Training Site with the
  Phoenix Institute of Defibrillation & Research Education (Dr. Ashok Garg, annual inspection); instructors Dr. Kolli S.
  Chalam and Mrs. Hemanjali; 2021: 44 full BLS courses and 56 renewals; 800 certified to 31-Dec-2021. Four
  info-cards without icon divs, like the page's other cards.
- Backups: ~/brochure-backups-20261021/{dietary-pws-library,anaes}/.
- **Dietary 52894, top photos (owner, 21-Oct):** the intro image is now two photos of Bhagawan in the Dietary department on
  21-Dec-2000 (media 56558, 56559), from the owner's archive scans `34.tif` and `36.tif`. 36 was scanned sideways and is
  rotated upright; film edges trimmed; 1600 px, sRGB, metadata stripped. They sit side by side (flex 3:2, height
  `clamp(260px,38vw,460px)`) and stack on phones. Caption "Bhagawan Sri Sathya Sai Baba in the Dietary department,
  21-Dec-2000". The kitchen photo moved to the top of "How Meals Reach Patients".
- **Dietary 52894, therapeutic-diet trays (owner, 21-Oct):** all eight trays are now landscape and whole. The six
  upright shots were rotated 90° anticlockwise, so their handwritten labels read along the bottom. Each is cropped to
  7:5 centred on the tray (1260×900, made from the already-redacted uploads), as new media 56560–56567 (old 56471–56475,
  56500–56502 kept in the library). The grid's 9 images use `aspect-ratio:7/5;object-fit:cover`, the tube-feed photo
  included.

## 2026-10-21 — Site Health follow-up: WordPress 7.1.3, plugins off, updates (network-wide)
- **Backup first** (server, root-only folder ~/wp-update-backup-20261021/): full network database dump (895 tables,
  187 MB gz) and code archive of /srv/www/wordpress without uploads and caches (446 MB); both verified readable.
- **WordPress 7.0.7 → 7.1.3** (`wp core update`, `core update-db --network`: 6/6 sites), core checksums verify.
- **Network-deactivated** (not deleted): `wp-file-manager` 8.0.3 (unused since Apr-2026; full file access from any
  admin account), `jetpack-social` 10.0.0 (its only connection was a 2017 LinkedIn link; it needs XML-RPC, which the
  site blocks with 403, hence Site Health's "requests from WordPress.com are blocked").
- **Updated:** wpforms-lite 1.10.1.1 → 2.0.2.2 (active on Whitefield, no forms exist); inactive default themes
  Twenty Twenty-Two/-Four/-Five.
- **Kept:** Social Media Feather (its share-button code loads on both sites; sssihms.org also loads ShareThis). Its
  ShareThis terms prompt is the owner's to accept. No persistent object cache (page cache in place; no Redis).
- **Checks after update:** 20 Whitefield pages + sssihms.org return 200 (deliberate 404 test returns 404); card icons
  and the call bar render; 0 PHP errors in apache2 error.log / wfd-error.log since the update (15:39 UTC). Older
  "esc_html_x" fatals come from bots requesting twentytwentythree/patterns/*.php directly; they predate the update.
- **Azure Backup:** the owner says it is run from the ERPNext session. This VM has no Azure VM-snapshot extension
  (only RunCommandLinux), so the VM has not yet been backed up by Azure Backup, or the backup covers another machine.
  Asked the ERPNext session to confirm.

## 2026-10-22 — ACLS Instructor eCard on Anaesthesiology Events
- **Anaesthesiology Events 687, AHA Life Support Training:** a captioned figure below the four cards shows the front of
  Dr. Kolli S. Chalam's AHA ACLS Instructor eCard (issued 30-Jul-2026, renew by Jul-2028), from the owner's eCard PDF.
  Media 56568, 1016×640 JPEG rendered from the PDF at 300 dpi. The eCard code, QR code and "scan this QR code" line
  are removed (the code text erased with a morphological close so the watermark stays), and the back half (training
  centre and instructor IDs) is not used. Backup: ~/brochure-backups-20261021/acls-ecard-20261022/.

## 2026-10-22 — Emergency: road accidents and major injuries
- **Emergency 55655:** new code module "Road Accidents" (`#road-accidents`) between "Come Straight In" and "What to
  Expect", text as approved by the owner: specialist heart and brain hospital, no round-the-clock general-speciality
  cover, road-accident / major trauma cases not admitted, call 108 (ambulance) or 112 and go to a trauma centre;
  anyone brought in is given first aid, stabilised and helped to transfer (owner: "we stabilise and refer").
- "Come Straight to the Hospital": "Every patient who reaches our Emergency Department is attended to" now reads "For a
  heart or brain emergency which is not due to trauma, every patient … is attended to. For road accidents and major
  injuries, see below" (link to the new section).
- Backup: ~/brochure-backups-20261021/emergency-roadaccidents-20261022/.

## 2026-10-23 — Staff Services page; Facility Management back under Services
- **New page 56574 "Staff Services"** (`/staff-services/`): banner + four link cards — Staff Login (`/login/`),
  Maintenance Dashboard (`/maintenance-staff-portal/`), Guest House Booking (`/guest-house-booking/`), BMW Tracker
  (`/bmw-tracker/`). Same Divi meta as FMS 55711 (`_et_pb_use_builder`, `et_no_sidebar`, `_sssihms_page_css`). Not in
  any menu. Fleet left out: `/fleet/` returns 404 (the Apache alias is gone; prototype backup dated 01-Oct-2026).
- **Header layout 54939:** top-bar "Staff Services" now links to `/staff-services/` instead of
  `/facility-management-services/`.
- **Menu 116:** FMS item **55712** moved back from menu 117 to Departments › Services, last after HMIS
  (menu_order 112). Its old staff-link children (55716, 55719–55722) stay parked in menu 117.
- Backup: ~/brochure-backups-20261021/staffservices-20261023/ (header content, menu item terms + meta).
- Same day: two more cards on **56574**, after Guest House Booking — **Sai Salarpuria Attendants Block**
  (`/maintenance-staff-portal/?hem_tab=attendants`) and **Transport** (`?hem_tab=fleet`, the portal's Fleet tab:
  transport requests, vehicle/driver assignment, trips). Signed-out visitors go to `/login/` with the tab kept in
  `redirect_to`; a user without that tab's role lands on their default portal tab. Backup `page-56574.txt` in the
  same folder.

## 2026-10-23 — Cardiology overview hero: the two 2001 Swami cathlab photos
- **Page 81** (`/cardiology/`): the `intro-hero-media` image changed from `2015/05/Biplane-Cathlab.jpg` (caption "Siemens
  Artis Zee Biplane Cathlab") to the two 2001 photos side by side — `2026/09/cardio-swami-cathlab-2001-a.jpg` and
  `-b.jpg`. Caption is now "Bhagawan blessing the cathlab, 2001". The layout is set with inline styles (grid
  `auto-fit minmax(280px,1fr)`, 3:2 crop), so the photos stack on phones. The department group photo was left out by
  owner choice. The biplane photo is still used on Cardiology Infrastructure (104). The 2001 gallery section further
  down the page is unchanged.
- Backup: ~/brochure-backups-20261021/cardiohero-20261023/page-81.txt.
- Same day: a third hero photo, **media 56621** `2026/10/cardio-swami-fd10-cathlab-2010.jpg` (owner-supplied, resized to
  1600 px, no metadata), Bhagawan at the inauguration of the Philips FD10 cathlab, 2010. It sits after the two 2001
  photos, three across on desktop and stacked on phones. Caption is now "Bhagawan blessing the cathlab, 2001, and
  inaugurating the Philips FD10 cathlab, 2010". Backup: ~/brochure-backups-20261021/cardio-hero-fd10/page-81.txt.
- Same day: the lower gallery on 81 ("2001 · Bhagawan Blesses the Cathlab") no longer repeats the two 2001 hero photos.
  Only `2026/09/cardio-department-staff.jpg` was left, so the section is retitled "Our Team · The Cardiology
  Department" (Divi admin label too). It is now a single centred figure, using `pg-2` sizing with inline
  `--cols:1;grid-template-columns:1fr;max-width:760px;margin:0 auto`. Backup:
  ~/brochure-backups-20261021/cardio-gallery-trim/page-81.txt.
- Same day: a fourth hero photo, **media 56623** `2026/10/cardio-swami-team-walk.jpg`. It is owner-supplied, alt
  "Bhagawan walking with doctors and staff of the hospital". The original is only 439×366: a 2 px dark edge was
  trimmed, it was cropped to 3:2 (435×290) keeping the heads, and metadata was stripped. Year and occasion are not
  known, so the caption is unchanged. The grid minimum went from 280px to 150px: four across on desktop, 2×2 on phones.
  Backup: ~/brochure-backups-20261021/cardio-hero-4th/page-81.txt (taken before both edits).
- 24-Oct-2026: the fourth photo was removed again. The owner said it belongs to Neurosurgery, not Cardiology.
  It is the same picture as `2015/04/neurosurgery-bhagawan-with-team.jpg`, already in the team gallery on Neurosurgery
  (page 87, "Bhagawan with the neurosurgical team"), so page 87 was not changed. Page 81 is byte-identical to the
  cardio-hero-4th backup: three hero photos, grid minimum back to 280px. Media 56623 stays in the library, unused.
  Backup of the state before: ~/brochure-backups-20261021/cardio-hero-unshift/page-81.txt.

## 2026-10-24 — Neurosurgery overview hero
- Page 87 (/neurosurgery/): the "Advanced Neurosciences" intro is now an `intro-hero` with the owner's photo,
  `2015/04/neurosurgery-bhagawan-with-team.jpg` (439×366), captioned "Bhagawan with the neurosurgical team". Because the
  file is small, the media box is inline `max-width:640px` and the image is shown whole (`height:auto;max-height:none;
  object-fit:contain`) rather than full-width and cropped: 640×534 on desktop, 319×266 on phones. The text sits in
  `intro-hero-text` (900px max), as on Cardiology. The same photo was removed from the team gallery lower down, which
  is now two photos with `--cols:2`. Backup: ~/brochure-backups-20261021/nesu-hero/page-87.txt.

## 2026-10-24 — Patient ticketing pages made private
At Praveen's request ("make the patient ticketing form private"), pages **54798** "Submit Your Reports" (/submit-your-reports/) and **54799** "Check Your Report Status" (/check-your-status/) changed from publish to **private**; both now return 404 to visitors. No menu item or page linked to either. The `patient-ticketing` plugin was already **inactive**, so both pages had been showing the raw `[patient_report_submit]` / `[patient_ticket_status]` shortcode text, and neither page could send mail (the plugin's table holds 2 tickets, last 11-Sep-2026). Not changed: the Divi "Write to Us" form on Contact Us (page 71), which still delivers to helpdeskblr@ (Apache logs show 1–5 submissions a day, 10–24 Oct), and the Frappe `/submit-report` pages on erp. and care.sssihms.org (0 tickets; no notification email set). To undo: `wp post update 54798 54799 --post_status=publish`.

## 2026-10-24 — helpdeskblr@ removed from the website; Contact Us form turned off
At Praveen's request (junk reaching helpdeskblr@), the address was removed everywhere it appeared on whitefield.sssihms.org, and the "Write to Us" form was taken off Contact Us:
- **Contact Us (page 71):** the email line under the Patient Help Desk card removed (phone and hours kept); the "Write to Us / Send a Message" intro code module and the Divi `et_pb_contact_form` module (which had `captcha="off"` and delivered to helpdeskblr@) removed, 2,364 bytes. Yoast meta description: "Patient queries: helpdeskblr@sssihms.org.in." dropped.
- **Footer (Theme Builder 54940):** the "Patient Queries" block removed.
- **Tele-consultations (39190):** "Patient Enquiry : helpdeskblr@..." line removed from the map pin.
- **Library layout 1214** (/contact-us-2/, not used on any page): the email line removed.
- **mu-plugin `sssihms-wfd-patient-access.php`:** both `email` entries removed from the Hospital JSON-LD (telephone kept).
- **Help Desk Answers KB** (`patients/help-desk-and-telemedicine.md`, `patients/contact-and-directions.md`): email removed; the bot now says the Help Desk is reached by phone and that the site has no message form.
Checked live: /, /contact-us/, /help-desk/, /appointments-admission/, /emergency/, /telemedicine/tele-consultations/ all 200 with no `helpdeskblr`; the only `<form>` on Contact Us is site search. Not changed: the `pt_settings` option of the inactive patient-ticketing plugin (not displayed), mail logs and revisions (records). Backups: ~/brochure-backups-20261021/helpdesk-email/ (page-71, 54940, 39190, 1214, the Yoast description, and the mu-plugin before). To turn the form back on, restore page 71 from that backup.

## 2026-10-24 — Patient Feedback form on the website (replaces the Google Form)
At Praveen's request ("we need to create a form on website not the google form"):
- **mu-plugin `sssihms-wfd-patient-feedback.php`** (new): shortcode `[sssihms_patient_feedback]`, blog 4 only. Same questions as the Google Form "SSSIHMS-WFD Patient Feedback" (feedback type, comments, suggestions, Patient ID, patient name, attendant name, contact number, email). A **10-digit contact number or an email address is required** (Praveen). Each submission is stored as private post type `sssihms_pf`, listed in **wp-admin → Patient Feedback** (status New / Contacted / Closed, Excel export) and emailed to **helpdeskblr@sssihms.org.in** (recipient only; the address is not shown on the page). No acknowledgement email is sent, so the form cannot be used to mail third parties. Spam guards: honeypot, minimum 3 s on the page (form script), 5 submissions/hour per IP, at most one web link. Role **Patient Welfare Services** (`sssihms_pws`) sees only this screen; administrators and editors have the capability too. No automatic deletion yet.
- **Page 56628** /patient-feedback/ (published): page banner + form, `_sssihms_page_css` 1, and `_sssihms_page_css_extra` `.sssi .et_pb_column_4_4{width:100%}` (Divi's dynamic CSS sets no width on the floated 4_4 column, so a short-content page shrank to its content width).
- Checked: desktop 1400 and mobile 390 px, no horizontal scroll; browser and server validation (no contact, 9-digit phone, missing fields, honeypot); a full submission simulated in WP-CLI with `pre_wp_mail` intercepting the email (nothing sent), stored, listed in admin, then deleted.
- The Google Form was set to **not accepting responses**, with a closed message pointing to /patient-feedback/. The QR poster was regenerated for https://whitefield.sssihms.org/patient-feedback/ and re-sent to ea.directorwfd@ and subramaniayan.m@ (12:36 IST), replacing the 12:01 email that pointed to the Google Form.

## 2026-10-24 — Patient Welfare Services published under Services
Praveen: "patient welfare services does not seem to figure any where. can it put under services". Backups in
`~/brochure-backups-20261021/pws-publish/` on the server (content-56491/61-before, post/meta-56491-before, menu-116-before.csv).
Pages written with `$wpdb->update` (WHERE ID + old content) after a dry pass (each anchor once, div balance unchanged);
Divi static CSS cleared for both; W3TC flushed.
- **56491 `/patient-welfare-services/`**: draft → published (`wp_publish_post`, date set to 24-Oct-2026). One change to the
  21-Oct draft: the Grievance Management card now ends "<a href="/patient-feedback/">Patient Feedback form</a> →"
  (same pattern as the Sevadal card). Yoast description added (it had none). 559 words rendered.
- **Services (61)**: 8th card "Patient Welfare Services" after HMIS, `btn btn-outline` link. 6,092 → 6,523 bytes.
- **Menu 116 (live header)**: item **56633** "Patient Welfare Services" → 56491, parent 55176 (Services), position 69, after
  HMIS. Later items shifted +1 (Facility Management Services 102 → 103); 113 items.
- Checked: 200 on desktop and mobile, page.css loads, banner full width, no horizontal scroll on mobile, all 13 internal links 200.
- Not changed: the other Services pages' subnavs (only Dietary and this page carry the Patient Welfare tab); Finance & Accounts 56466 and Library 56492 stay drafts.
- Open: the Help Desk section says patients can "upload previous medical reports through a secure link"; the public
  report-upload pages (54798/54799) were made private on 24-Oct-2026, so the department should confirm how that link is given.

## 2026-10-24 — Finance & Accounts and Library published under Services
Praveen: "publish finance and library too". Backups in `~/brochure-backups-20261021/finance-library-publish/` on the server
(post/meta JSON for 56466 and 56492, content-61-before, menu-116-before.csv). Same method as Patient Welfare Services
(dry pass, anchor once, div balance unchanged, `$wpdb->update` WHERE ID + old content, Divi static CSS cleared, W3TC flushed).
- **56466 `/finance-accounts/`** and **56492 `/library/`**: draft → published, dated 24-Oct-2026, content unchanged from the
  21-Oct drafts. Yoast description added to Library (Finance already had one). 198 and 212 words rendered; no sidebar,
  all 7 Library photos load (56484–56489, 56504).
- **Services (61)**: cards 9 and 10, "Finance & Accounts" and "Library", after Patient Welfare Services, each with a
  `btn btn-outline` link. 6,523 → 7,313 bytes.
- **Menu 116**: items **56636** "Finance & Accounts" (→ 56466, position 70) and **56637** "Library" (→ 56492, position 71),
  parent 55176 (Services), after Patient Welfare Services. 115 items.
- Checked: 200 on desktop and mobile, no horizontal scroll on mobile, all internal links 200 (including /transparency/).
- Not changed: the Services tab strips still differ from page to page (Finance's has no Dietary tab; none lists all three new pages).

## 2026-10-24 — One Services tab strip on every Services page; Dietary text edits
**Tab strip** (Praveen: "make the tab strip consistent on all services pages"). Every page whose strip links to `/services/`
now carries the same 11 tabs: Overview, Radiology, Lab & Blood Bank, Physiotherapy, Dietary, Telemedicine, Counselling,
HMIS, Patient Welfare, Finance & Accounts, Library; the current page's tab has `subnav-link active` (the CSS already existed).
- Pages: 61, 206, 212, 214, 52894, 56491, 56466, 56492 (published) and drafts 55801 CSSD, 56465 Hospital Administration
  (no own tab yet; add it when they are published). Each strip matched once, div and anchor balance unchanged.
- Not changed: Radiology (202, 218, 220, 546), Lab & Blood Bank (412) and Counselling (210) keep their own department tab
  strips (sub-pages). Facility Management Services (55711, in the Services menu) has no strip and is not a tab.
- Backups `~/brochure-backups-20261021/services-tabstrip/`: `before-<id>.txt` were rebuilt by exact reversal of the
  unique new strip (the www-data write into the home folder failed); `after-<id>.txt`; `page.css.before`.
- **page.css**: `.subnav-link` side padding 14px → 11px so 11 tabs fit the 1,200 px wrap (strip was 1,257 px). Affects
  every tab strip on the site. Deployed (md5 f40c1270…).
**Dietary 52894** (Praveen's edits): "Therapeutic Diets" lost its eyebrow "Prescribed by Doctors" and its paragraph was
replaced with Praveen's text (daily dietitian rounds, coordination with the Medical and Nursing teams); eyebrow "From
Kitchen to Ward" → "From Diet Planning to Meal Delivery"; card "Prepared in Our Kitchen" → "Prepared with Care, Served
with Devotion"; eyebrow "Selfless Service" → "Seva in Action" (heading "Seva in the Kitchen" kept). Backups in
`~/brochure-backups-20261021/dietary-edits-20261024/`.

## 2026-12-11 — Anniversary 2027 staff registration: plugin deployed, private test page

- **New mu-plugin** `sssihms-wfd-staff-registration.php` with `sssihms-wfd-assets/staff-registration.js` (code in the
  private server repo, which documents it). On first load it created `sai_4_sssihms_sr_staff`, `_resp` and `_otp`,
  the role "Anniversary registration (HR)" and the capability `sssihms_sr_manage` (also given to administrators).
  wp-admin gains an **Anniversary 2027** menu.
- **New private page 57121** "Anniversary Registration (test)" (`/anniversary-registration-test/`), Divi layout copied
  from the feedback portal's test page 56664 (banner code module + form code module), shortcode
  `[sssihms_staff_registration test="1"]`. Visitors get 404. Not in any menu. Responses from it are marked TEST.
- **No SMS goes out yet.** The OTP text is not registered on DLT; until its template ID is entered under Anniversary
  2027 → Settings, no OTP SMS is sent, and on the test page HR users always see the code on screen instead.
- The staff list is empty, so nobody can register until HR uploads it.
- Caches purged (whitefield directories only). To undo: delete page 57121, remove the two files, drop the three tables
  and the options `sssihms_sr_db`, `sssihms_sr_settings`, `sssihms_sr_last_upload`.

## 2026-12-11 — Anniversary 2027 staff registration: public page

- **New public page 57122** "Anniversary Registration" (`/anniversary-registration/`), same layout as test page 57121,
  shortcode `[sssihms_staff_registration]` (no test flag: real OTP SMS, responses not marked TEST). Not in any menu;
  the link is sent to staff by HR.
- OTP text changed to the generic `Sairam, your SSSIHMS-WFD verification OTP is {#var#}. - SSSIHMS-WFD`, submitted on
  DLT as template "Verification-OTP" (ID 1077379680035339992), approved the same day and entered under Anniversary
  2027 → Settings, so the public page now sends real OTP SMS. The test page still shows the code on screen.
- HR IDs now match without leading zeros after the letters (WFD033 = WFD33), because HR stores WFD33.
- Caches purged (whitefield directories only). To undo the page: delete page 57122.
- HR's jobs login (an Editor account) was given the extra role "Anniversary registration (HR)", so it sees
  wp-admin → Anniversary 2027 (responses, staff list, settings, export). Given to that one user only, not to the
  Editor role, because the other editors must not see staff names and mobiles. To undo:
  `wp user remove-role <id> sssihms_sr_hr`.

## 2026-12-13 — Anniversary 2027: staff list loaded, upload reads the "Staff" sheet

- The plugin's upload read the first worksheet, but the template sent to HR has "Instructions" first and the list on
  "Staff", so HR's file was rejected for a missing header. The reader now takes the sheet named "Staff", else the
  first one. Deployed.
- HR's list (from the email thread, 12-Dec) loaded through the plugin's own checks: 725 rows read, 722 stored,
  3 rejected for a missing or invalid mobile (HR asked to correct them), 74 without a date of joining (the form asks
  them). The copy on the server was deleted after loading; the list is not in any repository.
- Real OTP SMS confirmed end to end on the public page with a staff ID.

## 2026-12-15 — Anniversary 2027: changes agreed by DV and HR

- Third answer "No, but my family will attend" (same questions as Yes; the count then excludes the staff member).
  Totals count those family members; the responses page shows them in their own column.
- Staff with no date of joining now count as non-2026 joinees (17-Jan only); the "Did you join in 2026?" question
  is gone. None of the 2 responses so far had used it.
- Confirmation SMS after each submission, sent only once its DLT template ID is entered in Settings. Template
  "Registration-Confirmation" submitted on Airtel DLT the same day, pending with the registrar (Service Implicit, Health, two alphanumeric
  variables); no confirmation SMS goes out until it is approved and its ID entered.
- Registration closes 31-Dec-2026 11:59 pm (Settings), and the form now says so. Caches purged (whitefield only).

## 2026-12-16 — Neurosurgery Faculty: three junior consultants

Requested by the Neurosciences manager by email on 14-Dec (names first, qualifications in a second email that day).

- **14-Dec (logged late):** Dr. Pooja Choudhary, Dr. V. Parvathi and Dr. Muhammed Khizar Mohiuddin, each "Jr. Consultant",
  added after Dr. Sanjay H.M on **Faculty (126)** and the **Neurosurgery overview (87)**, as initials cards (no photos
  yet). Backups on the VM: `~/nesu-faculty-126.bak-20261214`, `~/neurosurgery-87.bak-20261214`.
- **16-Dec, Faculty (126) only:** Dr. Choudhary's role is now "MCh, Jr. Consultant"; the other two get a detail line
  "Six-year Direct DrNB programme in Neurosurgery" (the email's wording). The overview's cards show designation only,
  so 87 was not changed. Written with `$wpdb->update`, gated on the backup's sha256. Backup:
  `~/nesu-faculty-126.bak-20261216`. Caches purged (whitefield directories only).
- **Intro (126), same day, at Praveen's request:** "all holding the MCh in Neurosurgery" → "holding the MCh or trained
  through the Direct DrNB programme in Neurosurgery", to fit the two DrNB entries. Backup:
  `~/nesu-faculty-126.bak-20261216b`. Caches purged again.
- The prototype (`src/`) does not have these three and still lists Dr. Sauradeep Sarkar, whose cards were removed from
  126 and 87 on 10-Dec. Do not re-import either page from it.

## 2026-12-19 — Anniversary 2027: editable departure and return dates

- DV asked on 15-Dec for the dates to be filled in by default and open to change; this had been missed when
  Guna's earlier "travel dates" point was dropped. The form now has Departure and Return drop-downs (Fri 15-Jan
  to Mon 18-Jan 2027), pre-filled with the group's plan (2026 joinees 16 → 17 Jan, everyone else 17 → 17 Jan),
  for "Yes" and "No, but my family will attend", by bus or self. Return cannot be before departure.
- Stored in two new columns of the responses table (plugin DB version 2; upgraded on first load). The 2 responses
  saved before this have no dates: HR's new "People by travel dates" table and the export (new columns Departure,
  Return, Dates) assume the group's dates for them and label them so. The confirmation SMS text is unchanged.
- Tested on the local copy (12 server checks, both groups in the browser), then deployed; backup of the previous
  files on the VM in `~/sr-bak-20261219/`. Caches purged (whitefield directories only).

## 2026-12-20 — Padya Sudha page replaced (751 entries, 12 scripts, 12 translations)

- `/static/poetry-pages/padya-sudha.html` is now built from the Swami Poems data package by
  `scripts/build-padya-sudha.mjs` (template `scripts/padya-sudha.template.html`, page script
  `scripts/padya-sudha.page.js`). 750 poems plus the closing end matter (key `717b`, shown as a summary);
  64 old units that held several verses are split (`3a`, `3b`, ...). Old `#dp-p-N` links are redirected to
  `N`a by the page script. Japanese is not on the site.
- Script (12) and translation (12) files load on demand from `padya-sudha-data/` (same origin, `?v=20261220`).
  The Telugu verses are copied verbatim; English meanings and all translations are machine-generated and
  unreviewed by native readers or a Telugu scholar, and the page says so in a banner, by the translation
  selector, in each translation block and at the foot of the page. Do not remove that wording until review
  has actually happened.
- The old lazy files `padya-sudha.scripts.{kannada,tamil,malayalam}.json` are gone from the server (404);
  the new page does not use them. The Tamil transliteration is the new style (no superscript digits).
- **Repo had drifted from live, and was synced before deploying.** The live `divine-poetry.html`,
  `sai-compositions.html`, their `*.scripts.*.json` files and `toc-nav.js` were newer than `src/poetry-pages/`
  (lazy script files, the mobile contents toggle, stacked sticky bars). `deploy-static.sh` replaces the whole
  tree, so those live files were copied into `src/` first; the deploy then left them byte-identical.
  (The `src/` copy of the old `padya-sudha.html` was a 6.9 MB eager-loading version, not what was live.)
- Backup of the entire live `static/` tree taken before the deploy, kept on the Mac outside the repo in
  `~/Documents/SSSIHMS-Backups/static-2026-12-20/` (`static-live-before.tgz`, extracted copy, `ROLLBACK.sh`).
  Rollback: run `~/Documents/SSSIHMS-Backups/static-2026-12-20/ROLLBACK.sh`, then purge both caches.
- Caches purged (Divi `et-cache/1/4` and the whitefield WP Super Cache directories only).
