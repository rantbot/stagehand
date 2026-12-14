---
title: Rebuilding onboarding
subtitle: What eight weeks of interviews taught us
author: Your name · Your team
event: Project retro · Fall 2026
theme: paper
length: 6
---

# Rebuilding onboarding

Notes: This whole deck is one Markdown file. Each slide is separated by a line with three dashes. The figures are placeholders.

---

### Today
## Three things to cover

1. Where new customers were getting stuck
2. What we changed, and what it did
3. What we would keep for next time

Time: 1

Notes: A numbered list becomes numbered points. The small heading above the title is the eyebrow.

A Time line says how many minutes you plan for a slide. Your window shows whether you're ahead or behind, and the line never shows on the slide.

---

# 1. Where people stuck

Notes: A slide with just a # heading opens a section. Starting it with a number adds the big number.

---

### The problem
## New customers stalled on *step three*

They connected an account, then stopped, and most never came back.

Notes: A short line under a heading reads as a lede. Words in single asterisks pick up the accent color.

---

> I connected my account and then I didn't know what I was supposed to do next.
> — Customer interview, number four

Notes: A quote on its own becomes a pull quote. A last line starting with a dash credits it.

---

### What changed
## Eight weeks later

- **68%** finish setup, up from 41%
- **1.1** days to a first project, down from 3.2
- **5** steps, down from 12

Notes: A list where every line starts with a number becomes big stats.

(click) Two thirds of people finish setup now. (click) They reach a first project in about a day. (click) And twelve steps became five.

---

## Small team, short loops

![A placeholder picture](sample.svg)

- **Team**: Two developers, one designer
- **Length**: Eight weeks
- **Rhythm**: Interview Monday, ship Friday

Notes: A picture next to other things sits on the right. Lines shaped like Label: value line up in two columns.

---

## Keep, change, next

### Keep
Talking to one customer a week kept the backlog honest.

### Change
We waited three weeks for numbers we could have had on day one.

### Next
Most new teams stall again when the second person joins.

<!-- Small headings, each with something under it, become cards. Comments like this one are notes too, the way Marp writes them. (click) Keep. (click) Change. (click) Next. -->

---

## What we measured

| Step | Before | After |
| --- | --- | --- |
| Signed up | 100% | 100% |
| Connected an account | 72% | 81% |
| Finished setup | 41% | 68% |

Notes: Tables work too.

---

## The check that mattered

```js {2|3-4}
function nextStep(account) {
  if (!account.connected) return 'connect';
  if (!account.project) return 'first-project';
  return 'done';
}
```

Notes: Code works too, and steps after the language light up lines one click at a time. (click) First, are they connected? (click) Then, have they made something?

---

Ask what someone is trying to do, then get out of the way.

Notes: A slide that is only a sentence becomes a big statement.

---

### thoughtbot on YouTube
## T3 Code and AI coding agents

https://www.youtube.com/watch?v=BqEdAScQpRM&start=0:00&end=1:00

Notes: A YouTube address on its own line becomes a video slide. Next plays the clip from start to end, then the slide comes back. Your window counts down the time left, and the space bar pauses it.

---

### Your turn
## What would you keep for your next project?

Notes: A question on its own gets a slide of its own, set to fit its length.

---

# Thank you

Questions · your.name@example.com

Notes: Happy to take questions.
