/*
 * md.js
 *
 * Runs md.html, which shows a Markdown file as a Stagehand deck. The address
 * says which file and how to show it:
 *
 *   md.html?src=talk.md               a file on the same site
 *   md.html?src=talk.md&theme=paper   with a theme, overriding the file's own
 *   md.html?id=…                      a file dropped or pasted on the start page,
 *                                     kept in this browser's localStorage
 *   md.html?…&view=grid               every slide at once, for the start page preview
 *   md.html?…&view=cover&n=3          one slide filling the frame, n counts from 0
 *   md.html?…&view=print              every slide full size, one per page, then
 *                                     the print dialog, for saving a PDF
 *
 * With no view it presents the deck, by loading stagehand.js.
 */

import { markdownToDeck, fitSlides, THEMES, withScript } from './markdown.js';

const SLIDE_WIDTH = 1920;
const SLIDE_HEIGHT = 1080;

const params = new URLSearchParams(location.search);
const view = params.get('view') || 'present';

const source = await readSource(params);

if (source.text == null) {
  showMissing();
} else {
  const { html, meta } = markdownToDeck(source.text);
  const theme = (params.get('theme') || meta.theme || 'classic').toLowerCase();
  if (THEMES[theme]) document.getElementById('theme').href = `themes/${theme}.css`;

  document.title = meta.title;
  document.body.insertAdjacentHTML('afterbegin', html);
  const deck = document.querySelector('.deck');
  // stagehand.js keys saved script edits and the two windows' channel by this.
  deck.dataset.key = `${source.key}:${theme}`;

  await themeLoaded();
  await document.fonts.ready;
  const fit = shrinkCrowdedSlides(deck);

  if (view === 'present') {
    // A deck from the start page saves script edits made in the presenter's window
    // back into its Markdown, and the start page saves them to the file.
    if (params.get('id')) {
      deck.dataset.savesScript = 'markdown';
      saveScriptEdits(params.get('id'));
    }
    await import('./stagehand.js');
  } else {
    const wrap = layOutThumbnails(deck, view, meta);
    if (view === 'print') {
      await printEverySlide(wrap, meta);
    } else {
      reportToStartPage(wrap, meta, fit);
      if (view === 'grid') letStartPagePickSlides(wrap);
    }
  }
}

/* ---------- saving script edits ---------- */

// stagehand.js sends stagehand:script while the presenter types. A moment after
// they stop, the slide's new script goes into this deck's Markdown in this
// browser, and out to the start page, which saves it to the file if one is connected.
function saveScriptEdits(id) {
  const key = `stagehand:md:${id}`;
  const LAST_DECK_KEY = 'stagehand:make:last';
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('stagehand:script') : null;
  const waiting = new Map();
  addEventListener('stagehand:script', event => {
    const { slide, script } = event.detail;
    clearTimeout(waiting.get(slide));
    waiting.set(
      slide,
      setTimeout(() => {
        waiting.delete(slide);
        try {
          const text = localStorage.getItem(key);
          if (text != null) localStorage.setItem(key, withScript(text, slide, script));
          const last = JSON.parse(localStorage.getItem(LAST_DECK_KEY) || 'null');
          if (last && last.md) {
            last.md = withScript(last.md, slide, script);
            localStorage.setItem(LAST_DECK_KEY, JSON.stringify(last));
          }
        } catch {
          // Storage can be full or refused. The start page still hears about it below.
        }
        channel?.postMessage({ id, slide, script });
      }, 400),
    );
  });
}

/* ---------- reading the file ---------- */

// Returns the Markdown and a key that names this deck, or text: null when it is missing.
async function readSource(params) {
  try {
    const id = params.get('id');
    if (id) return { key: `md-${id}`, text: localStorage.getItem(`stagehand:md:${id}`) };
    const src = params.get('src') || 'example.md';
    const response = await fetch(src);
    return { key: src, text: response.ok ? await response.text() : null };
  } catch {
    return { key: 'missing', text: null };
  }
}

function showMissing() {
  document.body.innerHTML = `
    <div class="sh-missing">
      <p>That deck is not here. Decks you drop or paste are kept in the browser you used,
      so open it there, or add the file again.</p>
      <p><a style="color:#E2B866" href="./">Go to Stagehand</a></p>
    </div>`;
}

// Waits for the theme's stylesheet, or a second and a half if it never says.
function themeLoaded() {
  const link = document.getElementById('theme');
  return new Promise(resolve => {
    if (link.sheet) return resolve();
    link.addEventListener('load', resolve, { once: true });
    setTimeout(resolve, 1500);
  });
}

// Lays the slides out once, at full size and off screen, so fitSlides can
// measure them and shrink the type on any that run past the bottom.
function shrinkCrowdedSlides(deck) {
  const sections = deck.querySelectorAll(':scope > section');
  deck.style.cssText = `position:absolute;left:-99999px;top:0;width:${SLIDE_WIDTH}px;height:${SLIDE_HEIGHT}px`;
  sections.forEach(section => (section.style.visibility = 'visible'));
  const fit = fitSlides(deck);
  sections.forEach(section => (section.style.visibility = ''));
  deck.removeAttribute('style');
  return fit;
}

/* ---------- the grid, cover and print views ---------- */

// Takes every slide out of the running deck and puts each in its own frame.
// Slides keep a data-i with their place in the deck, counted from 0, so
// problems found here can be traced back to them.
function layOutThumbnails(deck, view, meta) {
  document.body.classList.add('grid', view);
  const frames = [];

  const card = deck.querySelector(':scope > .title-card');
  if (card) {
    const cardFrame = element('div', 'sh-cardthumb');
    cardFrame.innerHTML = card.innerHTML;
    frames.push(cardFrame);
  }

  deck.querySelectorAll(':scope > section').forEach((section, i) => {
    const holder = element('div', 'deck');
    holder.dataset.i = i;
    holder.appendChild(section);
    frames.push(holder);
  });

  const which = clamp(Number(params.get('n')) || 0, 0, frames.length - 1);
  const shown = view === 'cover' ? [frames[which]] : frames;

  const wrap = element('div', 'sh-gridwrap');
  // Each slide is numbered the way the start page's checks count them, in file
  // order, with a title card counted only when the file's first slide is one.
  const first = meta.firstIsCard ? 1 : 0;
  for (const frame of shown) {
    const thumb = element('div', 'sh-thumb');
    thumb.appendChild(frame);
    if (view === 'grid') {
      const i = frame.dataset.i;
      const label = element('span', 'sh-thumbnum');
      label.textContent = i == null ? (first ? '1' : 'Title') : String(Number(i) + 1 + first);
      thumb.dataset.n = label.textContent;
      thumb.appendChild(label);
    }
    wrap.appendChild(thumb);
  }
  deck.remove();
  document.body.appendChild(wrap);
  return wrap;
}

async function printEverySlide(wrap, meta) {
  document.title = `${meta.title} (PDF)`;
  const note = element('p', 'sh-printnote');
  note.textContent =
    'Choose Save as PDF in the print window. Turn on background graphics if your slides look blank.';
  document.body.appendChild(note);
  await picturesSettled(wrap);
  await document.fonts.ready;
  setTimeout(() => window.print(), 300);
}

// Scales each slide down to its frame, then tells the start page, which shows
// this page in an iframe, how tall it is and what went wrong. It reports twice,
// once now and again when every picture has loaded or failed.
function reportToStartPage(wrap, meta, fit) {
  const scaleToFrames = () =>
    wrap.querySelectorAll('.sh-thumb').forEach(thumb => {
      thumb.firstChild.style.transform = `scale(${thumb.clientWidth / SLIDE_WIDTH})`;
    });
  scaleToFrames();
  addEventListener('resize', scaleToFrames);

  const report = () =>
    parent.postMessage(
      {
        type: 'stagehand-grid',
        height: document.documentElement.scrollHeight,
        slides: meta.slides,
        fit,
        broken: brokenPictures(wrap),
      },
      '*',
    );
  report();
  picturesSettled(wrap).then(report);
}

// Clicking a slide in the preview tells the start page, which opens a note for
// Claude about it. The start page sends back which slides have notes, to mark them.
// A slide's index is its data-i, or -1 for the title card.
function letStartPagePickSlides(wrap) {
  const indexOf = thumb => Number(thumb.querySelector('[data-i]')?.dataset.i ?? -1);
  wrap.addEventListener('click', event => {
    const thumb = event.target.closest('.sh-thumb');
    if (!thumb) return;
    wrap.querySelectorAll('.picked').forEach(t => t.classList.remove('picked'));
    thumb.classList.add('picked');
    const heading = ['h1', 'h2', '.quote', 'p'].map(sel => thumb.querySelector(sel)).find(Boolean);
    parent.postMessage(
      {
        type: 'stagehand-pick',
        i: indexOf(thumb),
        title: heading ? heading.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : '',
      },
      '*',
    );
  });
  addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'stagehand-noted') return;
    const noted = new Set(event.data.indices);
    wrap
      .querySelectorAll('.sh-thumb')
      .forEach(t => t.classList.toggle('noted', noted.has(indexOf(t))));
  });
}

/* ---------- small helpers ---------- */

function picturesSettled(root) {
  const pending = [...root.querySelectorAll('img')].filter(img => !img.complete);
  return Promise.all(
    pending.map(img => new Promise(resolve => (img.onload = img.onerror = resolve))),
  );
}

function brokenPictures(root) {
  // A clip's poster is YouTube's own still, so a miss there is not the deck's.
  return [...root.querySelectorAll('.deck[data-i] img:not(.sh-poster)')]
    .filter(img => img.complete && !img.naturalWidth)
    .map(img => ({ i: Number(img.closest('[data-i]').dataset.i), src: img.getAttribute('src') }));
}

function element(tag, className) {
  const el = document.createElement(tag);
  el.className = className;
  return el;
}

function clamp(n, min, max) {
  return Math.min(Math.max(n, min), max);
}
