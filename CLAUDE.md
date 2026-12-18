# Stagehand

A two window presentation tool, served by GitHub Pages at
https://rantbot.github.io/stagehand/ straight from this repository's root. `index.html` is the start page, where people drop or paste Markdown, pick
a design and present, with the Claude prompts and the writing guide below it.
The demo deck at `demo.html` is also the reference example. `README.md` is the
authoring guide for teammates and for Claude, and `skill/` is the Claude skill.

It is listed in thoughtbot's experiments catalog, whose `content/stagehand/`
folder holds only the card (experiment.json and hero.png) pointing here.

## Where it came from

Extracted from Ran's lightning talk "The American Dive Bar" in October 2026,
after he found himself wanting the same setup for other talks. The talk's own
content (slides, photos, field recordings, narration) stays in his dive-bars
repository and is not part of this experiment.

## History and decisions

- **One HTML file per deck, no build step.** Slides are `section` elements, the
  script is each slide's `aside`. That shape is easy to hand to Claude, and easy
  to fix by hand without tooling.
- **Two windows over a BroadcastChannel.** The shared window carries no controls
  at all, so screen sharing never shows the script. Both windows must be in the
  same browser. The channel name comes from the page path, so two decks open at
  once do not talk to each other.
- **One click on the shared window is required.** Browsers block sound and full
  screen until the page itself is clicked, and allow one of those two per click.
  If the presenter window is already open, the first click does both sound and
  full screen. The presenter window shows a banner until the shared one is armed.
- **Fixed 1920 by 1080 canvas.** Pixel sizes mean the same thing everywhere.
- **Never write to element.style on slide content.** It rewrites the style
  attribute and broke attribute-based layout rules in the original. Animation
  delays go through `rise-N` classes instead.
- **Reveals are `.reveal` in document order; `.only` hides after its own step.**
  `(click)` in the aside renders as a numbered button in the presenter window.
- **Script edits live in localStorage, keyed by page path.** "Copy edits" is how
  they get back into the file.
- **Themes are CSS variables, nothing more.** A deck restyles itself by setting
  `--sh-*` on `:root` in its own `style` tag. The templates (Paper and Signal,
  added in 1.1.0) show the range. The presenter window uses its own `--pv-*`
  palette so a light deck never makes your notes unreadable.
- **Markdown decks pick layouts by rule, in the browser.** `markdown.js` has no
  dependencies and no model behind it. Each slide's layout follows from its
  content, documented in the README table. Anything smarter, like cutting words
  or choosing between layouts, belongs to the Claude skill in `skill/`, which
  writes Markdown in the same format so both paths meet in one place.
- **The start page replaced make.html in October 2026.** Ran wanted the front
  door to feel like a landing page for the tool, with the demo one click away
  and Markdown, pasting, our designs and Claude as equal ways in. `make.html`
  redirects there, and the demo moved from `index.html` to `demo.html`.
  `md.html?view=cover&n=` draws one slide for the page's pictures.
- **Open source under MIT, October 2026.** Ran wanted it clear that anyone can
  contribute. `LICENSE` and `CONTRIBUTING.md` are at the root, and the start page
  has a Contribute section and says so under the hero.
- **Ideas from Hype, October 2026.** After reading DHH's Hype, Ran asked for
  three of its ideas. `checkMarkdown` in markdown.js finds problems by slide and
  line, and the preview adds what only layout can show (slides `fitSlides`
  could not fit, pictures that fail). Front matter `accent`, `background`,
  `text`, `font` and `body-font` become a `<style class="sh-brand">` ahead of
  the deck, so a brand works on any theme without Claude. Save as PDF is
  `md.html?view=print`, one 1920 by 1080 page per slide and the print dialog.
  `format.md` is the one current copy of the format, and the skill reads it
  first so it stops drifting from markdown.js.
- **Cleaned up for other developers, October 2026.** The start page's script
  moved to `start.js` and md.html's to `md.js`. Prettier and ESLint configs,
  `npm test` (node:test, no installs) and a GitHub check run on every push.
  CONTRIBUTING.md has the tour. Behavior did not change, checked by comparing
  a two window run and the example deck's HTML before and after.
- **Ideas from other slide tools, October 2026.** Ran looked at open-slide,
  Slidev and reveal.js and asked for three things, not PowerPoint export.
  Code steps (```` ```js {1|3-4} ````) are hidden `.code-step.reveal` markers
  inside the `pre`, so they use the ordinary click budget, and
  `highlightCode` in stagehand.js lights the lines of the latest one showing.
  Carrying over (`carryOver`) matches headings, labels, section numbers and
  pictures between the old and new slide, swaps the slides at once and moves
  the matches with the Web Animations API, so no style attribute is written.
  Carried elements keep `.sh-carried` until their slide is out of sight, or
  their rise animation restarts. Notes for Claude live on the start page: md.js
  posts `stagehand-pick` when a preview slide is clicked, and start.js bundles
  the notes with the whole deck in one fenced block.
- **Dropped files stay in the browser.** The start page keeps the Markdown in
  localStorage under a hash and opens md.html?id=… so both windows can read it.
  Nothing is uploaded.
- **Moved to rantbot/stagehand in October 2026.** It lived in
  thoughtbot/experiments under `content/stagehand/app/` until then. Ran wanted
  it on his own account. Decks made before the move load their styles from the
  old address, which no longer exists, so they need their links pointed here.
- **YouTube clips, December 2026.** Ran needed several clips of one talk,
  each from a start to an end time, for a management offsite. A YouTube
  address on its own line becomes a `video-slide` (`videoHTML` in
  markdown.js) whose one reveal is the clip, so the presenter's Next plays it
  and Back never replays it. `video.js` runs only in the shared window. It
  cues the player out of sight on arrival, fades it in on the reveal, fades
  the sound over the last moments and stops at `end` itself (the embed's own
  end shows YouTube's suggestions), then the poster and card come back. Its
  state goes on `.sh-video` as `data-state`, and to the presenter window as
  `clip` messages, which drive Pause, Restart and the time left. The card's
  lines rise one by one, since a rise animation on the card would pin its
  opacity and keep it over the playing clip. If Chrome refuses sound, the clip
  plays muted and the next click on the shared window unmutes it. Clips start
  `clip-lead` seconds (2 by default) before `start`, since Ran's first try
  cut off the speaker's opening words, and the presenter window counts down
  the time left in large type over Now (`.pv-clipover`). The space bar never
  moves the deck, as Ran asked. On a clip slide it plays, pauses, resumes or
  replays the clip. The arrow keys, Page Down and clickers move on.
- **The file stays connected, December 2026.** Choosing the same file name
  again did nothing, since a file input only reports a change. The input is
  now cleared after each read, and in Chrome the start page keeps a
  FileSystemFileHandle (from the picker or the drop), rereads it when it
  changes, and offers Reconnect after a reload from the handle kept in
  IndexedDB.
- **The start page as an editor, December 2026.** Ran wanted to fix slide
  words and notes by hand, take a deck out of Stagehand, and find the slide a
  check names. The second tab reads Edit the Markdown once a deck is in, and
  in Chrome edits save back to the file 700ms after typing stops (write
  permission is asked on the first key press, which counts as a click). The
  watcher skips a read while edits wait to save. Reload and Reconnect buttons
  were dropped: saving updates the deck, and after a page reload one click on
  the drop zone reconnects. Remove from Stagehand asks twice, then clears every
  `stagehand:md:` and `stagehand:md-` key, the notes and the file handle. The
  preview numbers each slide as the checks count them (`data-n`), outlines
  slides with problems, and a problem's link scrolls to its slide. A slide's
  note form has Edit it yourself, which selects its first line.
- **Clip times from the presenter window, December 2026.** Starts and Ends
  under Now take a typed time, a one second nudge, or Use now from the last
  reported playhead. They're kept per slide under `KEY:clip:k` like script
  edits, applied to `.sh-video` in both windows (a `clipTimes` message), and
  the card's time line follows. An end before the start is refused. Copy edits
  writes each changed clip as the full YouTube line for the Markdown. The
  script header was redone at the same time so the title wraps to two lines
  instead of being cut off, with an Edited tag and one-line buttons.
- **Each clip shows its own first frame, December 2026.** YouTube gives one
  still per video, so every clip of one talk looked the same. On arrival the
  shared window plays the clip muted until YouTube reports playing, pauses,
  seeks to `data-start`, and adds `.has-still`, which shows the paused player
  behind the card instead of the poster (`showStill` in video.js). It goes back
  to that frame after a clip ends and when its times are edited. The frame
  took a second or two to appear, so the next slide's clip loads ahead
  (`show(slide, step, nextSlide)`): only the clip showing and the next one
  keep a player. Ran checked that the paused frame shows clean, with no
  YouTube buttons, in the presentation window. The still is taken where playback will
  start, lead-in included, and Next unpauses it without seeking, since a seek
  makes YouTube buffer and flash its still (Ran saw still, frame, still, clip;
  tested in Chrome, unpausing reached playing in about 20ms, a seek buffered
  for over two seconds). The presenter
  window and the start page have no player, so they still show the poster.
- **Black around a playing clip, December 2026.** A window that isn't 16 by 9
  showed bars in the theme's color around a clip, light on Paper. The
  viewport goes black (`.clip-on`) while a clip plays or is paused.
- **A small presenter window keeps the script beside the slides, December
  2026.** It used to stack under 960px, which put the notes below the fold.
  Under 1100px it tightens, under 560px tall it drops the next slide, and only
  under 620px wide does it stack, with a small slide over the script.
- **Layouts that fit their words, December 2026.** A question on its own
  (`ask`) and a one sentence statement are sized short, mid or long by word
  count, and a short list alone under its heading is `roomy`. Before this,
  a long question took the 150px section size and ran off the slide.
- **Pacing, December 2026.** Ran wanted to know how long to spend on each
  slide without watching the clock. A `Time:` line on a slide becomes
  `data-time` in seconds (`duration` in markdown.js). The presenter window
  plans each slide from its own time, then a clip's length plus 20 seconds,
  and shares what is left of `length` among the rest. Under the clock it shows
  time on this slide against its plan, and On pace or minutes ahead or behind
  once the drift passes a minute, so it stays quiet when things are fine. The
  clock reads hours past 60 minutes, since 135:00 looked alarming.
- **The crossfade holds the outgoing slide still** (`.leaving`) so nothing dips
  to black or snaps back mid fade.

## Tracking

`experiments-web.js` with slug `stagehand`, reporting to the experiments
catalog's Supabase project. Copies of the folder keep
reporting to the same slug, which counts the tool's use rather than one deck.
- **A deck's accent reaches Signal's loud slides, December 2026.** Signal
  floods section and question slides with its own orange, which no front
  matter could change, so a thoughtbot red deck still had orange slides.
  `accent` now also sets `--sh-flood`, and Signal's loud slides use it, with
  the orange as the fallback. Decks without an accent look the same.
- **End ends the talk, December 2026.** On the last slide the presenter's
  button said End and did nothing, since Next only moved on when there was
  another slide. End now fades the shared window to a blank screen in the
  deck's background (`.sh-end`), stops the presenter's clock, and says the
  talk has ended. Back, a dot, or Start over leaves it. The two windows keep
  it in step with an `end` message, like the title card.
- **A logo on the title card, December 2026.** Ran wanted the thoughtbot
  Meetings lockup on his Ralphapalooza deck instead of the title in type.
  `logo` in the front matter (a path, an https address, or a data URI) shows
  that picture in place of the title's words, with the title as its alt
  text, in both windows (`logoOf` in markdown.js, `h1.logo`).
- **Script edits save to the deck, December 2026.** Ran wanted edits made in
  the presenter's window to show up everywhere right away, not wait for Copy
  edits. For a deck opened from the start page (`md.html?id=`), md.js sets
  `data-saves-script`, and stagehand.js then rewrites the slide's `aside` in
  both windows (a `script` message) instead of keeping a separate edit. md.js
  writes the change into the stored Markdown with `withScript` in
  markdown.js, which replaces only that slide's Notes and keeps its Time and
  labeled lines, and posts it on the `stagehand:script` BroadcastChannel. The
  start page takes it for decks it opened, updates the editor and preview, and
  saves to the connected file. Write permission is asked when Present is
  pressed, since a save from another tab has no click to ask with. HTML decks
  keep the old edits and Copy edits.
