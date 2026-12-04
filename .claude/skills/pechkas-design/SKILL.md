---
name: pechkas-design
description: The Pechkas design rules — colours, type, white cards, two-tone icons, layout patterns, motion, words, the small-phone rules, and the location and maps rules (one location service, event-based only, the database decides, never show coordinates) — for the app and the office admin panel alike. Use whenever you create, change or review any screen, component or style in the Pechkas app or admin panel (zaibprops-code/pechkas-app-bidding, apps/mobile and apps/admin), or design anything that should look like it, or touches maps, address pins or a phone's location.
---

# Pechkas design rules

These are the rules every screen of the Pechkas app, and the office panel, follows. They were
worked out screen by screen with the owner, from inDrive's layout and the
pechkas.net colours, and every screen in the app now follows them. Follow them
for any new screen or change, and change this file when a rule changes.

This file has a twin: `.claude/skills/pechkas-design/SKILL.md`, the same
rules as a Claude skill. `npm run check` fails if the two differ, so
change both together (copy this file's text under the skill's header).

## 1. The feeling

- **Laid out like inDrive** (the owner's reference): a light grey screen,
  white rounded cards on it, big bold titles, one yellow thing to tap.
  No tab bar: the ☰ menu on the left of the top.
- **Professional, not decorated.** The owner turned down truck-art and
  ajrak. The app is Pakistani in how it works (voice notes in Urdu, the
  guard at the gate, parts with a shop receipt), never in ornament.
- **Formal English** on every screen. Roman-Urdu phrases read as
  unofficial and were removed.
- **The same pieces everywhere.** A new screen is built from the
  components in section 6, never from new one-off styles. If the
  pieces cannot do it, add a piece and use it everywhere it fits.
- **One step, one thing; the screen changes with the action** (the
  owner's rule, 4 December 2026, A179: "we have all the things on the
  screen … the screens does not change based on the action … alot of the
  information so makes difficult for the user to understand"). A screen
  that follows something happening (a technician coming, a job being
  done) shows only what THIS step needs, and changes when the step does:
  - **One thing to do at a time.** At her door: first **I'm coming to the
    door**, then only his photo to check, then only the start code. Never
    the three together.
  - **What the step does not need is one tap away**, on a page of its own
    (**Job details**: the address, how to pay him, a report, cancelling),
    never further down the same screen.
  - **Nothing twice on one screen.** A second way to the same place (a
    row that opens the chat beside the Chat button) is taken off.
  - **The change is seen.** The sheet glides to the height the step
    needs and the new thing rises into place (transform only; in place
    with "remove animations" on). A step never swaps without movement,
    and never moves for decoration.
  - Safety is never the thing moved away: Emergency stays on the screen
    at every step.
- **Show only what matters now; the app works out the rest** (the
  owner's rule, 29 November 2026: "don't present everything on screen,
  keep some logic in the backend and let it appear in actions"). Think
  like inDrive, whose fare simply starts at its recommended price with no
  label explaining it:
  - **A good default says it without words.** A value starts where the
    data puts it (her price starts at the usual price, which the job's own
    card already showed) instead of a label explaining the figure.
  - **Words appear on an action, not before.** A line shows up when she
    does something that needs it, and goes when it no longer applies: "PKR1,200
    is the lowest for this job" only once − reaches it, the usual
    price only once she has moved away from it, "2 raises left" only once
    she starts to raise.
  - **Explained once.** How Pechkas works (pay after the work, the
    guarantee, how offers work) is for the first time; after her first job
    it is gone from the screen and lives in Help.
  - **Never say what the screen already says.** The button's own label,
    an earlier step, a row she can tap, the job's picture and name: none is
    repeated in words. A row that cannot change and that she has no choice
    about ("As soon as possible" when every job is) is not drawn; it
    appears only when it differs ("Tomorrow morning" after 9pm).
  - **What the rules require is said quietly, never dropped.** A promise
    the app must make before an action (the visit fee before every post)
    is one small line beside that action, not a box.
  - Every screen is checked for this before it is finished (section 14):
    for each line, would she miss it if it were gone right now?
- **Every design must still work with more kinds of work and more jobs**
  (the owner's rule, 3 December 2026: "make sure each time the design you
  suggest should be scalable to more categories, more jobs"). Pechkas will
  keep adding both. So a screen that lists kinds of work, groups or jobs is
  never laid out for today's number: it follows a rule by count (a short
  list is shown at once, a long one in groups; a group of one is the job
  itself), never a list written by hand for one kind of work. Before a
  design is shown to the owner, try it with twice as many kinds of work and
  twice as many jobs as there are today, and say where it stops working
  and what happens then.
  The numbers are in `packages/shared/src/work.ts` (A167): a kind of work
  with `SHORT_WORK_JOBS` (6) jobs or fewer shows them at once, more than
  that in groups; a group of one job is that job's own tile; a group, or a
  kind of work with no groups, holds `GROUP_JOBS_MAX` (10) at most, which
  the tests check; home shows `HOME_KINDS` (24) kinds of work, then the
  first ones and "All kinds of work". A tile never says how many jobs are
  inside it.

## 2. Colours (`packages/shared/src/tokens.ts`)

Always use the names, never a hex code typed in a screen. The colours and the
card shadow live in `packages/shared/src/tokens.ts`; the app reads them
through `apps/mobile/src/theme.ts` and the admin panel as CSS variables
(section 12).

| Name | Use it for |
| --- | --- |
| `colour.canvas` | The screen behind everything (light grey). |
| `colour.white` | Every card. |
| `colour.green` | Trust and "this is you / this is us": the person card in Settings, the technician's side in the mode-switch cover, a done step, "notifications are on", the green call to action. **At most one big green card per screen.** |
| `colour.yellow` | Action and money: the main button, a count, an arrow disc. **Never as text on a light background** (it cannot be read). |
| `colour.softYellow` | The tile behind a two-tone icon; a money card ("Your price", "Pay Bilal in cash", a new price to approve); the current row in the menu. |
| `colour.cream` | Behind a drawing: trade tiles, media tiles (Voice, Video, Photo), the drawing tiles on the "How will you use Pechkas?" cards. Never a whole card on the canvas: cream on `canvas` has no edge you can see. |
| `colour.brick` | Warnings, danger and emergencies **only**: Emergency, Delete my account, a refusal, the emergency numbers. |
| `colour.softBrick` | The tile behind the one row that cannot be undone. |
| `colour.greenSoft` | Small "good" chips: Done, On, a tick. |
| `colour.ink` / `inkSoft` / `steel` | Text: titles / body / quieter lines. |
| `colour.rule` | The thin line between rows. |

Every text and background pair is at least 4.5:1.

## 3. Type (`font` in `theme.ts`)

Plus Jakarta Sans for everything people read. Never write a family name in
a screen; use the token.

| What | Font | Size |
| --- | --- | --- |
| Screen title (the `Hero`) | `font.display` | as `Hero` draws it |
| Section heading on a screen ("Offers", "Earlier", "Common questions") | `font.display` | 19 |
| Card title (a `Panel`) | `font.display` | 18 |
| Row label | `font.bodySemi` | 15.5 |
| Row value / hint under it | `font.body` | 13, `steel` |
| Body text | `font.body` | 14–15 |
| Big money figure | `font.display` | 20–40 |
| Codes, job numbers | `font.mono` | — |
| The word "Pechkas" beside the logo, only | `font.brand` | — |

## 4. Shape, space and touch

- Cards: radius **24**, padding **16**, the one shadow `shadow.card`.
  Things inside a card (a tile, a grey box): radius 16–22.
- Buttons and chips are pills. Primary button: yellow, full width, an
  arrow after the words when it moves you on.
- Screen side margin 12–20; space between cards 14.
- **Every tap target is at least 44 × 44** (`TAP`). List rows are at least
  60–68 high.
- Cards never have borders, only the shadow. Rows inside a card are split
  by a `colour.rule` line, never by gaps.

## 5. Icons and pictures

- **Two-tone icons (`DuoIcon.tsx`)** for anything that names a section, a
  row or a tile: ink outline, yellow fill on the part that matters, on a
  `softYellow` tile 36–56 square (36 in the menu). Their shapes are data in
  `packages/shared/src/duo-icons.ts`, drawn by the app's `DuoIcon` and the
  admin panel's `Duo`; add a new one there, in the same 24-unit grid and
  style, and both get it. **Drawn to stay clear at 22 points** (the owner
  found a busier set "collapsed" in the menu): everything inside 3–21 so
  nothing touches the tile's edge, one clear shape with at most two
  details, yellow on ONE main part, a white knock-out (`white` paint) for
  a door, a clip or a hole. Safety is in the same black and yellow as the
  rest, not brick.
- **Line icons (`Icon.tsx`)** only inside buttons, chevrons, ticks and small
  status discs.
- **Drawings (`Art.tsx`)** for trades: objects, never people, over a yellow
  sweep, on a `cream` tile. `artFor(trade)` picks one.
- **Pictures with people (the owner's decision, 26 November 2026, A120)**:
  drawn people are allowed where a picture acts out its words — never a
  photograph, never a real person. They follow one system: black outline,
  white, Pechkas yellow, green only for ticks, local dress (a dupatta, a
  kameez, a Pechkas cap and shirt), the yellow screw-head circle behind
  each person, cut out so it stands on the screen's own colour (no frame,
  no box). The words and the picture must never say different things. The
  welcome pages are the first (`assets/welcome/`); they were made with
  Figma's image tool, so each new one is checked closely (hands, faces,
  the drawn phone screens) before it goes in.
- **Pictures of the work (the owner's decision, 26 November 2026, A121)**:
  where a name alone may not be understood, the work is shown as a
  picture of the thing or the problem as the customer sees it at home (a
  tap dripping into a puddle, a blocked drain) — objects only, in the same
  system as the people pictures: black outline, white, Pechkas yellow,
  light blue for water, the yellow screw-head circle behind, cut out. The
  name is always written under or beside it; the picture helps, it never
  replaces the words. `WorkArt` (`components/WorkArt.tsx`) draws the
  picture where `JOB_PICTURES` / `ART_PICTURES` (packages/shared work.ts)
  name one, else the line drawing. A job list shows pictures only when
  every job in it has its own — the same picture four times says nothing.
  Every trade and every job has one now, and home (its tiles, and the
  job card on top) and search use them too; on home a "More work" tile
  is the picture, large, above the name and nothing else, three in a row
  (A167). A picture is
  drawn larger than a line drawing, and every new one is checked by eye.
  Every picture is cut out of its Figma background with
  `scripts/cutout.py`, never at a fixed colour level: that left a green or
  olive rim round all of them once. Look at each on yellow, white and dark.
  Everywhere a job or a kind of work is shown — My jobs, the job's screen,
  a finished or cancelled job, Past, notifications, the technician's job
  page, his job card and his finished rows —
  it is `TradeTile job={title}` or `WorkArt` with `pictureOf(trade, title)`;
  `npm run design:check` fails if a screen draws `<TradeArt>` itself.
- **A group of jobs is its own page, never a sheet (A124, 28 November
  2026)**: a sheet from the bottom showed each picture at thumbnail size and
  people could not tell the jobs apart. `app/group.tsx` opens from the
  group's tile with a back button; jobs everywhere (a group's page, a trade
  without groups) are `WideJobCard`s — the picture large on the left (118,
  80 under 360 wide), the name, one short line (`JOB_LINES`, what the job
  covers in her words, never a price, a time or a promise) and the usual
  price. A new job needs its line in `JOB_LINES` the same day, or
  `jobs.test.mjs` fails.
- **Every card in a list is the same height (A136, 28 November 2026)**:
  cards of different sizes look unprofessional. A `WideJobCard` always has
  room for a two-line name, a two-line short line and the price, and every
  name and short line fits two lines in the narrowest card (320 wide, 174
  points of words): `packages/shared/test/job-lines.test.ts` measures them
  with the app's own letter widths and fails on a third line. A new job's
  name and line are written short enough the same day.
- **3D pictures, trade by trade (the owner's decision, 27 November 2026,
  A123)**: the pictures of the work move from flat drawings to soft 3D
  objects — realistic light from the upper left, soft shadows, real chrome
  and ceramic — still on the bright yellow screw-head circle, still objects
  only. Every trade is done (Masonry and tiles, Garden, Welding and
  Helper last, on 28 November 2026);
  a new trade or job gets its 3D picture the same way before it ships, so
  no trade is ever half drawings and half 3D.
  `scripts/oncircle.py` counts anything much darker than a shadow as the
  object (a black battery once came out see-through); check every picture on
  a bright pink background, where any see-through part shows. A yellowish
  or beige part (a damp stain, an old faded wall) passes for the pale
  yellow backdrop, so draw that picture on pale blue (#DCE8F5) instead; a
  grey or white part passes for a shadow on blue, so those stay on yellow.
  A light grey face in shade (the front of a stone step) passes for a
  shadow even on yellow: leave the steps out, or ask for medium grey
  concrete. Shrinking a picture inside its backdrop does not make room
  round a wide object: `oncircle.py` crops to the object first.
  A boxy object (a room corner, a house) hides the circle: give it
  `--circle 1.3`. A gauge set comes with a yellow hose unless the prompt
  says "hoses in blue and red only, no yellow hose" ("nothing yellow"
  alone did not stop it, three times). A dark object's pale grey top
  (a computer tower) passes for a shadow and shows through: ask for
  "every surface deep matte black", seen at eye level. Ask for dark
  walnut wood (light wood's lit tops cut out like the backdrop; if they
  still do, use pale blue) and "silver chrome, no brass" for hinges and
  handles. The circle is drawn inside the source picture, so a big
  `--circle` on a tall or large object runs off it and shows flat edges:
  doors keep the default, wall pieces 1.0 to 1.2. Ask for
  real product-photo realism (real materials, accurate proportions), and
  check what a picture shows is Pakistani where it shows a place (a CCTV
  view of an Islamabad house, not a European one); nothing yellow on the
  object itself, or it vanishes into the circle. Each picture
  is made on its own in Figma's image tool at 1024 × 1024 on a flat pale
  yellow (#FFF1C7) backdrop (never a sheet of several: a sheet's pictures
  are too small and came out rough), then `scripts/oncircle.py` lifts the
  object off the backdrop, keeps its shadow and puts the yellow circle
  behind it. They are WebP (about 35 KB each; PNG was five times larger),
  at most 420 px. A trade's own page may open with a wide 3D picture
  filling its yellow top (`topOf()` in `WorkArt.tsx`, `YellowTop picture`):
  the object on the right, the name on the left, its backdrop the same
  yellow; widen its plain yellow on the right if the object sits near the
  edge, because a 320-wide phone crops the sides, or rebuild the top with
  the object smaller and further up, its backdrop extended from the
  picture's own plain side so no seam shows (Wi-Fi's top was made so). Look at every new one on white and on the cream boxes, at 390
  and 320 wide, before it goes in.
- No emoji. No stock photographs of strangers, and no realistic pictures of
  people that read as photographs.
- **A picture must say it to somebody who cannot read** (the owner, 29
  November 2026: nearly half of the people Pechkas serves cannot read).
  Where a picture stands for a choice or a problem, show a person doing the
  thing, or the problem itself plainly — water pouring over a sink, a
  repairman with his toolbox — never an object that needs its words to make
  sense. "How will you use Pechkas?" (`app/choose.tsx`) is the example: two
  big coloured cards, a soft 3D picture on the right half, the words on the
  empty left half, one tap.
- The logo is `Mark` (`src/components/Mark.tsx`); its shapes come from the
  website and nobody draws it by hand.

## 6. The building blocks

| Piece | File | Use it for |
| --- | --- | --- |
| `Screen` + `hero` | `components/ui.tsx` | Every ordinary screen: a round back or ☰ button, a big title, an optional line under it. It also handles Android's bars and the slide-in. |
| `MenuButton` | `components/Menu.tsx` | The ☰ at the top of a screen you arrive at from the menu. |
| `Panel` | `components/Panel.tsx` | A white card headed by a two-tone icon, a title and a hint. `tone="money"` makes it soft yellow. Without a title it is a plain white card. |
| `RowCard` + `DuoRow` | `components/Rows.tsx` | Settings-style lists: icon tile, label, value under it, chevron. `danger` for the one row that cannot be undone. |
| `Action` | `components/Panel.tsx` | A row of square buttons (Call / Chat / Family / Report). |
| `Button` | `components/ui.tsx` | `yellow` (main), `green`, `outline`, `soft`, `danger`, `ink`. |
| `Field`, `Chip` | `components/ui.tsx` | Text boxes and choices. |
| `TradeTile`, `Steps` | `customer/bits.tsx` | A trade's drawing on cream; the four steps of a visit. |
| `EmergencyTiles` | `components/EmergencyTiles.tsx` | The four emergency numbers, two by two. |
| `Notice` / `MessageCard` | `components/ui.tsx`, `Toast.tsx` | Every message (error, warning, success, info). |
| `Trouble` | `components/Trouble.tsx` | No internet, not answering, crash, missing page, update, paused. |
| `ScrewSpinner` | `components/ScrewSpinner.tsx` | Anything working. There is no other spinner. |
| `Sheet` | `components/Sheet.tsx` | A choice that slides up from the bottom. |
| `MediaPick` | `components/MediaPick.tsx` | Photos (and a short video where asked) for a claim, a "not finished yet" or an appeal: Take a photo / From gallery / Video tiles on cream, uploaded the moment they are taken, thumbnails above; a tile goes once the limit is reached. |
| `VisitFeeNote` / `FeeCard` | `customer/VisitFee.tsx` | The visit fee, said before she chooses (a white note: the one sentence, then three ticks; `compact` above the offers) and, once a job stopped, what she owes on soft yellow (soft brick while unpaid) with **I have paid him** and **I disagree with this fee**. The technician's side is `FeeState` in `pro/OnTheJob.tsx`: the fee's state and **I was paid** / **Not paid**. |
| `CancelPanel` / `LateCard` | `customer/Cancel.tsx` | Cancelling: the reasons as `Chip`s, the one sentence from `cancel_kind_now` saying what it will be recorded as (always "It is free"), words optional, **Yes, cancel it** (danger) over **No, keep it**. `LateCard` is the soft-yellow card when he is more than 30 minutes late: a clock on a white tile, "Bilal has not arrived", **Cancel free** over **Keep waiting**. His record is `RecordCard` in `pro/Record.tsx`: counts, then one ruled row per record with its status and **This is wrong**. |
| `AtDoorCard` / `NotHomeEnded` | `customer/NotHome.tsx` | He cannot get in: a soft-yellow card with a two-tone icon on a white tile, "Bilal is at your door", the deadline on Pakistan's clock, **I am coming** (yellow) over **Cancel the job**. After his report, the same card says what happened, that nothing is charged, and offers **I was home** for 24 hours. His side is `CantGetIn` in `pro/OnTheJob.tsx`: a soft-yellow box under the start code with the countdown, **Nobody is answering** / **The guard will not let me in**, then the gate photo and **Report: nobody home**. |
| `PriceRangeCard` | `components/PriceRange.tsx` | Where a price sits against what recent jobs of its kind went for: a dot and one verdict first (in line / below / above) with a line of what it means, then a bar with the middle half in green, a yellow marker for the price being set and the two ends written under it, then how many jobs it comes from. White on a coloured card; `onWhite` makes it grey on a white sheet. Shown only when the database sends a range. |

A green call-to-action card (My jobs' "Post a new job") is: green card,
white title, one line, a yellow disc with an arrow on the right. Home has
none: there the kinds of work are the way in.

Finding the work is three steps, each in one place: home (a kind of work,
or the search box), a kind of work's page or Search (the jobs, each with
its usual price), then Post a job with that job chosen. A drawing of a kind
of work is `TradeArt` (`components/TradeArt.tsx`), in the sign-in screens'
style; what it covers and how its jobs are grouped is
`packages/shared/src/work.ts`. Never put a second way to the same screen on
home.

## 7. How screens are laid out

- **Top: who or what this is.** A person card, a status card, or the
  search. Then the content, then the rare and the dangerous at the foot
  (cancel, block, delete, sign out), where nobody taps them by mistake.
- **No group headings in menus and settings lists.** The owner asked for a
  better design, not categories. Separate cards are enough.
- **The side menu is the one plain list** (the owner, 24 November 2026):
  the app's yellow top (the same lit yellow as home, `Glow`) with the mark,
  the × and the person — a customer's initial in yellow on an ink disc, a
  technician's own photo (a technician is always shown by his photo, never a
  letter: `Face`, A174), name, number,
  a white chip saying Customer or Technician; then rows straight on white,
  **no cards, no lines, no groups**, one order (your pages, Settings, Help
  with Pechkas Support inside it, Safety, Legal, Tell a friend), 44 tall — the tightest a finger
  can safely tap. Each row: icon on a 36 soft-yellow tile, the words, a
  light chevron; the current one on soft yellow with its tile full yellow.
  At the foot one crisp yellow button, "⇆ Technician mode", one line, no
  second line, no arrow; the version under it.
  A **section heading** is used only where the content changes kind
  ("Happening now" / "Earlier", "Offers" / "Your job", "Common questions").
- **One yellow main action per screen**, plus at most one yellow pill per
  card when there is something to do there ("Choose a technician",
  "Answer the new price").
- **Say what is happening in words read from the data**: the job's own
  status, step and counts. Nothing estimated, no "usually replies in".
- **Long things open one at a time** (Help's questions), so a page never
  becomes a wall of words. **Help is topics, then answers**: the topics as
  rows with how many answers each holds, a topic on its own page (never a
  pop-up), a search across every answer, and the office as the last row.
- **A list that grows is two tabs, then one box** (My jobs, the owner's
  design): what is happening now opens first, the history is the other
  tab. The history has ONE search box with a filter button at its end;
  the filters are a full page of rows, each opening its own page — never a
  drop-down, which breaks at thirty choices. A long list of choices gets a
  search box, the most used first, then A to Z, each with its count, and
  only choices that would find something. Dates are a calendar: any two
  days, quick choices above it, dots on days with something, the month's
  name opens every month. The page's button says how many will show.
  Filters on are green tags with ✕.
- **Documents are a list, then a reader** (the owner's reference app):
  `app/legal/index.tsx` lists every legal page as one white card — icon
  tile, the page's own title and one-line summary (never typed in the
  screen), a chevron — and each opens in `app/legal/[doc].tsx`, with its
  section headings in green and **Last updated** pinned at the foot. When
  more than one legal page is open, a round × beside the title closes them
  all at once.
- **An address is a pin first**, the way ride apps take one: on Post a
  job the map fills the screen, the pin stays in the middle and lifts while
  the map moves, and what was read from it is said in big words in the
  card at the foot ("Street 34, Sector F‑11"), then **Confirm this spot**.
  Only what a pin cannot know is typed: the house or flat number. Saved
  places are the first thing the search box shows. Outside the area
  Pechkas serves, the card says so plainly and offers no way on.
- **A long form is steps, one thing each** (Post a job, the owner's
  design): a step bar ("1 of 3") on the yellow top, one big thing on each
  screen, one black button at the foot that stays pale until it can act,
  Back one step back. The last step lists what is being sent as rows that
  open their step.
- **No day to pick and no time to type** (A110, A116): every job is as
  soon as possible (the owner: "a fast service app, not a delayed one").
  Google Maps says how far a technician is; once she chooses him the job
  says "Due by 3:40pm". Older jobs with a window still use `whenLabel()`.
- **Waiting and him coming are a map with a sheet** (the owner's approved
  mocks, `Waiting.tsx`, `Choose.tsx`, `Coming.tsx`): the map fills the top
  with soft waves from her home, the technicians near her as briefcase
  dots, a white pill ("× Cancel job", or a round back button) on the map
  and a chip at its foot ("Searching within 4 km"); a line of who is
  looking with first-letter discs; then a white sheet with a handle — one
  big line of where things are (a countdown, "5 min away", "He has
  arrived"), the one money control, the one main button. Questions the
  person must answer ("Still looking?", "No offer yet", "Cancel this
  job?") are sheets with the main answer first and "Cancel this job" in
  brick at the foot. An offer drops in from the top as a white card with
  See. Choosing is a page of short cards: the price and minutes big, then
  who, then No thanks / Choose side by side. Choose shows the offer's
  time: a darker yellow growing from the right and a soft light crossing
  it, and nothing else: no time in figures on the button, no line about
  time under the heading, no line on the card the mock does not have
  (A177). The time is the short one an offer has once it is on her
  screen (A176), by the database's clock, never the phone's; his profile
  page counts the same time on its own Choose button.
- **A person is a page before a choice** (A142): his name on an offer
  opens his profile page — his face and name on the yellow top, one white
  strip of three figures, ticked checks, quoted words — with the same
  Choose button as the offer fixed at its foot.
- **A popup only for a quick choice; everything else is a page** (A142):
  a `Sheet` is for a yes or no, picking how to add something, a short
  question, one box or a short explanation. A lot to read, a form to
  fill, a photo to take or a list that grows is a page of its own (the
  side's coloured top with a back button, white cards, the main button at
  the foot), and the phone's Back goes back one page. Changing a choice
  made on pages (the job on Post a job) goes back through the same pages,
  never a list in a sheet. The technician's job from his list is a page
  too (A143): the job on his green top, her words, her offer and what he
  keeps, the steps to ask for more, and Accept fixed at the foot.
- **One answer first, then the detail.** A card that helps somebody
  decide leads with a single plain verdict ("In line with most jobs like
  this"), then the picture, then where it comes from. Never the same
  figure twice on one screen, and fine print as a few ticked lines, not
  paragraphs.
- **A step that needs the other side's answer says whose turn it is and
  what happens if nobody answers**: "Is it working?" with Yes, it works /
  Not finished yet, and "If you do nothing, it counts as finished on Mon
  2 Nov, 3:42pm". An open guarantee claim is the first card on its job.
- **A figure from real jobs always says where it came from**: "The middle
  half of 15 finished jobs in the last 90 days". A range is never shown
  without its count, and nothing is shown when the database has too few
  jobs to say — never a placeholder range.
- **Two choices never look alike.** "How will you use Pechkas?" once
  showed two cream cards with the same layout, and they read as one block.
  Now the customer's is a white card and the technician's the screen's one
  green card, each with its own icon and its side named ("Customer",
  "Technician"), and an "or" between them.
- **Empty is a card, not a blank**: an icon on a soft tile, one line, and
  the button that fills it.
- **A list of what happened is an inbox, not a description** (Notifications):
  newest first under Today / Yesterday / the day, each row the job's
  drawing on a cream tile with a small white badge for what happened, the
  same words the lock screen showed, the time on the right, unread rows on
  cream with a green dot, and a grey or yellow tag for what became of it
  since. Repeats merge into one row. A long list loads 30 more with a
  button at its foot, never by itself. The description of what may be
  sent waits behind one row at the foot.
- **A page about something that is over is two cards and two buttons**
  (a finished job, `PastJob.tsx`): the money card, the visit card, then
  the two things she may want next side by side, then rows for help,
  safety and blocking. Each fact once — the date at the top only; times
  inside the cards are clocks ("done at 5:41pm"); the full record waits
  behind "See every step". Buttons and rows on such a page are **56**
  tall: it is read later, often by somebody older, and nothing on it is
  urgent enough to excuse a small target.
- A screen whose first load fails shows `Trouble` under its own header;
  once something is on screen, a failed refresh is only the top banner.

## 8. Movement

- **Only `transform` moves.** Never ease a colour: halfway through, text
  and background can be the same grey.
- Things snap (switch colours, a chevron turning). Sheets and banners
  slide by transform. The screw turns its slot only, clockwise, resting on
  whole turns.
- **Switching mode is one movement** (`SwitchCover.tsx`): the new side's
  colour (green for technician, yellow for customer) grows from the tapped
  button, the screw turns with the side's name rising under it while the
  database switches, and the cover lifts off the new side's first screen.
  The screens and the account change only under the full colour. A refusal
  shrinks it back into the button.
- With "remove animations" on, everything stands still.

## 9. Words on screens

- Formal English. Short sentences. Say which button.
- **Money is "PKR2,800"**: "PKR", the figure, no space, as inDrive
  writes it (A178). Never "Rs". Always through `rupees()`; a box that
  asks for an amount says "(PKR)".
- **The app never mentions the website** (the owner's decision). A guide
  price is "the usual Pechkas price" or "Usual price", never "website
  price"; nothing on a screen sends people to pechkas.net or says what it
  says. Only the legal pages may name the website, where the law needs it.
- **Never invent** a price, rating, count or statistic. A new technician is
  "New". Unknown values are a visible `[PLACEHOLDER]`.
- A number that can change or is still undecided (credit limit, visit fee,
  guarantee length) is never written into a screen's text: point to the
  screen that shows the real figure.
- Safety advice and emergency numbers are never reworded for the look.
- Nothing says "coming soon", and no button does nothing.
- **Every built feature is shown, switched on or not** (the owner's rule,
  30 November 2026: "if I don't see the buttons, how would I know something
  has been built?"). A button, step or row whose outside service or setting
  is not set up yet (Google sign-in, the identity check, the rules quiz, the
  Play Store link, a phone's Urdu voice) is drawn all the same; a tap on it
  shows `notSetUp()` (`src/message.ts`): a yellow warning titled "… is not
  switched on yet", one plain sentence on what to do instead, and the exact
  switch behind **Show details**. A row that is off is grey with a dashed
  disc and a **Why?** button, and never counts as a step left to do. Nothing
  is hidden while it waits for its set-up; the app goes public only once the
  owner has switched each one on. The one exception is a rule outside
  Pechkas: Google sign-in stays off the iPhone (Apple 4.8).

## 10. Small phones (check 320 and 412 wide)

Every screen is checked at **412** and **320** wide before it ships.

- **Nothing important beside a long name.** A price or label in a column on
  the right squeezed "Something else, or not sure" into "Somethin / g else".
  Put it under the name instead, or move it under the title below 360.
- Long button labels drop the price or a word below 360
  ("Choose Bilal" instead of "Choose Bilal · PKR4,500").
- Two side-by-side buttons stack below 360.
- Never break inside a code: sectors and job numbers use a non-breaking
  hyphen (`F‑11`, `PK‑1001`, `'‑'`), phone numbers a non-breaking
  space. An email address stays on one line, shortened in the middle.
- A typing box keeps one text size, whatever is typed: a long address
  slides sideways while it is typed and shows from its start once the box
  is left (`AuthField`). Never shrink or wrap the words to fit; mixed
  sizes look unprofessional.
- Grids keep two columns and shrink their gaps rather than cutting a word.
- Nothing scrolls sideways.

## 11. Android's bars

The app is drawn edge to edge. Every scrolling screen draws `SystemBars`
and ends with `insets.bottom` of room (`useScrollEnd()`); `Screen` does
both. A fixed top bar (chat, the technician's bar) covers the clock itself.

## 12. The office panel (`apps/admin`)

The admin panel is a website for the office, and it follows the same rules
in a browser's terms, so the office and the phones look like one business.

- **The same colours, fonts and icons, from the same files.** `look.ts`
  turns `packages/shared/src/tokens.ts` into CSS variables (`--green`,
  `--soft-yellow`, `--shadow-card` …) and loads the app's own font files
  (Plus Jakarta Sans, Bricolage for the word "Pechkas", IBM Plex Mono for
  codes); `Duo.tsx` draws the shared two-tone icons. **`admin.css` never
  types a colour** — `npm run design:check` fails if a hex code appears in
  it.
- **The menu is the app's menu**: on the left, the Pechkas mark, the
  person on a green card, then one plain list of rows (two-tone icon on a
  soft tile, the words, a chevron, the current one on soft yellow) and
  Sign out at the foot. On a phone (under 900 px wide) it is a drawer
  behind a round ☰ button, and while closed it cannot be reached with Tab.
- **Each section opens with its icon and its title** (`Head` in
  `Duo.tsx`), the same icon as its row in the menu.
- **White cards, radius 24, the one shadow, no borders**; boxes inside a
  card are grey or soft and rounded. Buttons are pills; filters are chips,
  the chosen one green. Sign-in is one white card in the middle.
- **Nothing scrolls sideways on a phone.** Cards and form boxes are
  `minmax(0, 1fr)` grids and fields may shrink, because a long name in a
  drop-down once pushed a whole job card past the edge. Wide tables scroll
  inside their own box (`.scroll`).
- Checked at **1280** and **390** wide.

## 13. Location and maps

The owner's rules for anything that touches a map, an address pin or where
a phone is (decided 11 November 2026, when arrival checks were built).
Every later feature — matching by distance, guarantee visits, the office's
dashboards — follows them instead of starting its own.

- **One location service, never a second one.** A phone's position is
  judged in exactly one place, `check_location()` in the database, and
  distance has one formula, `distance_m()`. The phone has one way to take a
  reading, `fixNow()` in `components/Map.tsx` (and its browser stand-in).
  A new feature that needs "is he there?" adds an event to
  `location_checks`, never its own maths, radius or thresholds.
- **The database decides, the phone only reports.** No screen ever says
  "verified" because the phone thinks so. The phone sends a fresh reading
  (its accuracy, when it was taken, when it was sent, whether Android says
  it was faked); the database answers one result — verified, too far,
  poor accuracy, stale, faked, no pin, no location, outside Pakistan — and
  the screen says that result in words.
- **Only at a moment the person chose, never in the background.** A
  reading is taken when a button is pressed (I have arrived, a nobody-home
  report, the emergency button, Use my location) and at no other time.
  Background location stays switched off in `app.json`. Before the first
  reading the screen says, in one line under the button, what is checked
  and why.
- **A failed check is never guilt, and never blocks the person.** The tap
  is always recorded; the screen says plainly what went wrong ("you seem to
  be 2.0 km from the customer's pin", "your phone's location was not
  precise enough"), offers **Check my location again**, and says that
  nothing happens automatically. The office reviews; only a person decides.
- **A tap is not proof.** Keep "he pressed the button" (`arrived_at`) apart
  from "it was verified" (`arrival_verified_at`) and from the office's or
  the start code's word (`arrival_review_status`). Anything that relies on
  an arrival reads `arrival_at()`, never `arrived_at`.
- **Say "verified" only when it was, and never say where somebody is.**
  The customer sees "Technician arrival verified near your registered
  service address. No exact technician coordinates are shared." only on a
  verified result, on a soft green card with the shield icon. A technician
  sees his own result and distance, never coordinates. Only the office sees
  coordinates, as **Open in Google Maps** links, not an embedded map. No
  notification ever carries a coordinate, a distance or an address.
- **Distances as a person says them**: "40 m", "2.0 km". Times on
  Pakistan's clock (`pkClock()`), never the phone's time zone.
- **Exact coordinates are kept 90 days at most** (`location_keep_days`),
  then erased by the database every night; the distance, accuracy, times
  and result stay. Everything goes earlier with its job or account.
- **Maps are shown only through `components/Map.tsx`**: Google's map on
  Android (only with the key, otherwise the drawn street plan), Apple's on
  iPhone. Directions open the Google Maps app through a link. **No paid map
  service** (directions, road distance, a web map in the office panel) is
  added without a separate proposal that says what it costs and what the
  free alternative is.
- **Test it on the street, not only in a browser.** A browser can pretend
  to be anywhere; a phone at an apartment entrance cannot. Any change to
  the radius, the accuracy or the checks is tried on real Android phones in
  Islamabad (`docs/OWNER.md` has the checklist) before it is trusted.

## 14. Before a screen is finished

1. Built from the pieces in section 6, colours and fonts by name.
2. Looked at in the browser at 412 and 320 wide: no cut word, no sideways
   scroll, nothing behind the bars, every tap target 44.
3. `npm run check`, and `npx expo export` for Android and iOS.
4. `CLAUDE.md` and `docs/OWNER.md` say what changed, in plain words.
5. Every line on it passes section 1's test: she would miss it if it were
   gone right now. Anything else waits for the action that needs it, or
   is not drawn.
