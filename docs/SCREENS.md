# The screens gallery: always the app as it is now

**The owner's standing rule (29 November 2026): every picture of the app that he
sees shows the app as the current code draws it, and he never has to ask for
the screens to be updated.** The gallery (https://claude.ai/artifact/Cwq32rcn2JGAbbbYan9yMD)
and the decision map's **App screens** (https://claude.ai/artifact/YBZXKEJ1QUo39BNK4k8Ha4,
`#screens`) are the same pictures, `shots/*.jpg`, and are retaken and republished
in the same round as any change a person would see on a screen.

## When

In the same round as, and before telling the owner about, any change that alters
what a screen shows: a screen's code, words, pictures or layout; a migration that
changes what a screen says or how long something takes; a new screen or one
removed. Retake the parts that change (`all.mjs <out> job`), or all of them when
unsure. The clickable demo and the map's copy of it are refreshed in the same
round too (CLAUDE.md, "Which copy is which").

## How

1. Build and serve the demo from the code being pushed:
   ```bash
   bash scripts/demo/build.sh /tmp/pechkas-demo
   node scripts/demo/serve.mjs /tmp/pechkas-demo/site 8901 &
   ```
2. Take the pictures (every part, or only the ones named):
   ```bash
   node scripts/shots/all.mjs /tmp/pechkas-shots
   node scripts/shots/all.mjs /tmp/pechkas-shots job onjob
   ```
   `scripts/shots/parts/<id>.mjs` reaches each screen and names it; `all.mjs`
   writes `shots/*.jpg`, each part's captions (`<id>.json`) and the gallery page
   (`index.html`, from `gallery-page.mjs` and `gallery-template.html`). A part run
   alone keeps the other parts' `.json` already in the folder, so the page stays
   whole: download the published `shots/` and `.json` first, or run every part.
3. Look at every new picture before publishing. A screen must look as it does on
   the owner's phone: the status bar, the real street map (tile.openstreetmap.org
   is allowed in the cloud environment), no demo bar or help, nothing half-loaded.
4. Publish the gallery: its `index.html` with the changed `shots/` files (and
   `null` for a file no longer in the set). Publish the map with the same `shots/`
   files and its **App screens** section brought in line with the gallery's
   groups and captions. Both pages must be read in full first (the Artifact tool
   refuses otherwise); a helper agent can do the map, whose page is large.

## Adding a screen

A new screen goes into its part's file in the same commit as the screen: reach it
(tap through, or move the data along with `rpc()` / `advance()` from `lib.mjs`),
`take(p, '<number>-<name>', '<caption>')`, or `takeLong(...)` for a screen taller
than the phone. A screen that is gone is taken out of its part. Captions are the
owner's plain words for what the screen is.

## The parts

| Part | Group in the gallery |
| --- | --- |
| `before` | Before signing in |
| `cust` | Customer: everyday screens |
| `post` | Customer: posting a job |
| `job` | Customer: a job from offer to guarantee |
| `tech` | Technician: everyday screens |
| `onjob` | Technician: during a job |
| `new` | New technician applying |
