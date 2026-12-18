# The Stagehand Markdown format

This is the whole format, kept current with every release. It is written for
people and for Claude alike. The start page at https://rantbot.github.io/stagehand/
reads it, checks it and shows you the result as you type.

## Slides

Put a line with three dashes between slides. Leave them out and every `#` or
`##` heading starts a new slide instead. A `---` inside a code block never
splits a slide.

```markdown
---
title: Rebuilding onboarding
theme: paper
length: 8
---

# Rebuilding onboarding

Notes: What you say while the title card is up.

---

### Today
## Three things to cover

1. Where new customers were getting stuck
2. What we changed, and what it did
3. What we would keep for next time

Notes: Here is the plan. (click) First... (click) Then... (click) And last...
```

## Settings at the top

Optional, between two `---` lines at the very top of the file.

| Setting | What it does |
| --- | --- |
| `title`, `subtitle`, `author`, `event` | Fill in the title card. `event` is the small line above the title. |
| `logo` | A picture for the title card, shown in place of the title's words, like `logo.png` next to the deck or an `https` address. The title becomes its description for screen readers. |
| `theme` | `classic` (dark and warm), `paper` (light and editorial) or `signal` (bold and bright). Classic if you leave it out. |
| `length` | The talk's length in minutes, for the timer in your window. |
| `accent` | Your accent color, like `#FF5A36`. |
| `background` | The slide background, like `#111116`. |
| `text` | The main text color, like `#FFFFFF`. Softer text, lines and card fills follow from it. |
| `font` | The headline font, any name from Google Fonts, like `Space Grotesk`. |
| `body-font` | The font for everything else, also from Google Fonts. |
| `sound` | A sound bed that plays under the deck, a path or URL to an audio file. |
| `numbers: off` | Hides slide numbers. |
| `motion: off` | Turns off carrying headings and pictures between slides. |
| `clip-lead` | How many seconds before its start time a YouTube clip begins, so the first word is never cut. 2 if you leave it out, 0 for none. |

The five color and font settings work on top of any theme. Use only the ones you
need. A client's brand is usually `accent`, `font` and maybe `background`.

## How each slide is laid out

The layout comes from what is on the slide. Write each slide to match one of
these.

| Write this | You get |
| --- | --- |
| The first slide with only `# Title` (and up to two short lines) | The title card. The settings fill in anything missing. |
| A slide with only `# Heading`, or only a heading | A section opener. `# 1. Heading` adds a big section number. |
| `### Label` right above `## Heading` | A small label over the heading. |
| `## Heading` and one short paragraph | The paragraph as a large lede. |
| A list where every item starts with a number, like `- **68%** finish setup` | Two to four big stats side by side. |
| A slide that is only a number and a few words, like `**3x** faster` | One huge stat. |
| `> Quote` with a last line `> — Who said it` | A centered pull quote with its credit. |
| `![Alt text](picture.jpg)` alone, or with a heading | A full bleed photo, the heading over it. |
| A picture plus other things | The picture on the right, everything else on the left. |
| Two to four `### Headings`, each with a line or two under it | Cards in columns. |
| A list of `- **Label**: value` lines | Labels and values lined up in two columns. |
| `1.` numbered or `-` bulleted lists | Numbered points, or points with an accent dash. |
| A table or a fenced code block | A styled table, or a code panel. |
| A slide that is only one sentence | A big centered statement, larger the shorter it is. |
| A slide that is only a question, like `## What stood out to you?` | The question under a short rule, set to fit its length. |
| A YouTube address on its own line, with a heading and label if you like | A video slide. The clip plays on your next click. See Videos below. |

Words in single `*asterisks*` pick up the accent color in headings.

## Code, a few lines at a time

Put steps after a code block's language, in braces, separated by `|`. Each
`(click)` in your script lights up the next group and dims the rest. Before the
first click, all the code shows as usual.

````markdown
```ruby {1|2-3|5}
def greet(name)
  message = "Hello, #{name}"
  puts message
end
greet("Ran")
```

Notes: (click) The method. (click) What it builds. (click) And calling it.
````

A group can be one line, a range like `2-3`, or several like `1,4`.

## Carried between slides

When two slides in a row share a heading, a small label, a section number or a
picture, it moves from where it was to where it is now, instead of fading out
and back in. The rest of the new slide rises in around it. Repeat a heading on
the next slide to build on it. `motion: off` at the top turns this off, and it
is off for anyone whose computer asks for reduced motion.

## Your script

Everything after a `Notes:` line on a slide is your script, shown only in your
window. So is anything in an HTML comment, `<!-- like this -->`.

Press Edit in your window to rewrite a slide's script while you present. In a
deck from the start page, the change is saved into this file as you type.

## Pacing

Add a line like `Time: 5` to a slide for how many minutes you plan to spend
on it. It also takes `Time: 1:30` and `Time: 90s`, and it never shows on the
slide. Clip slides plan their own time from the clip. Slides without a time
share what is left of `length`.

Under the clock, your window shows your time on this slide against its plan,
and On pace, or how many minutes ahead or behind you are, once it is more
than a minute either way. The start page warns you if the times add up to
more than `length`.

## Clicks

Write `(click)` in the script where the next thing should appear. Clicks reveal
a slide's list items, stats, label rows or cards one at a time, in order.

## Videos

Put a YouTube address on its own line, as a plain address, a link or a
picture. Add `start` and `end` to play only part of it. They take seconds, or
times like `2:24` and `1:02:03`.

```markdown
### Globant at Converge
## The Madrid story and the new formula

https://www.youtube.com/watch?v=j6A2peJlrxw&start=2:24&end=6:38

Notes: About four minutes. Next plays it.
```

The slide opens on the clip's first frame, with your heading and how long the
clip runs. Your own window and the start page show YouTube's still for the
video instead. Your next click fades the clip in and plays it from two seconds before
`start`, so the first word is never cut off. Set `clip-lead` at the top to
change that for the whole deck, or add `&lead=1` to one clip's address to
change it for that clip. At `end` the
sound fades, the clip stops, and the still and heading come back. Click again
to move on. Coming back to the slide never starts it by itself.

While it plays, your window counts down the time left in large type over the
slide, and has Pause and Restart beside Now. The space bar plays, pauses and
resumes the clip, and plays it again once it ends. K does the same. The space
bar never moves the deck, so use the arrow keys or a clicker for that. If Chrome plays it without
sound, which can happen when nobody has clicked the presentation window in a
while, your window says so, and one click on the presentation window turns the
sound on.

To fix where a clip starts or ends while you rehearse, use Starts and Ends
under Now in your window. Type a time, nudge it a second with − and +, or press
Use now while the clip plays. The change shows in both windows straight away
and stays in that browser. Copy edits gives you the new YouTube line to paste
into your file.

Clips need an internet connection, and a few videos are not allowed to play
outside YouTube. Your window tells you when that happens. Try each clip once
before the talk.

## Pictures

Pictures are paths relative to where the deck is hosted, or full `https`
addresses. A picture dropped or pasted on the start page only shows there if it
is online. When you save the deck as HTML, keep its pictures in the same folder.

## What the checks look for

The start page checks a deck as you type and points to the slide and line.

- A code block that is never closed.
- A setting it does not understand, like a color that is not a hex value or a
  theme that does not exist.
- A picture that does not load. A YouTube address on its own line is a video, not a picture.
- A slide that runs off the bottom, or had its type shrunk twice to fit.
- More than about 70 words on one slide, a list longer than six items, or a
  heading longer than twelve words.
- More `(click)` cues than things to reveal.
- Code steps naming a line the code does not have.

Slides with too many words get smaller type on their own, but it is better to
cut words, or move them to your script, than to rely on that.

## Notes for Claude

On the start page, click any slide in the preview and write what should change,
like "turn these into three stats." Add as many as you like, then Copy notes for
Claude. It copies your notes, each with its slide and line, and the whole deck,
ready to paste into Claude with the Stagehand skill.

## Sharing it

On the start page, Present opens the deck in a new tab. Save as PDF opens every
slide on its own page, ready for the print window's Save as PDF. Save as HTML
writes one file that loads Stagehand from this site and presents anywhere it is
served from.
