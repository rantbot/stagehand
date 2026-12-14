/*
 * video.js
 *
 * Plays YouTube clips on slides, in the shared window only. A clip slide (see
 * videoHTML in markdown.js) has one reveal, the clip itself:
 *
 *   arrive on the slide     the poster and card show, and the player loads
 *                           out of sight, cued at the clip's start
 *   next (the reveal)       the clip fades in and plays from its start
 *   reaching data-end       the sound fades, the clip stops, and the poster
 *                           and card come back
 *   back, or another slide  the clip stops and the player is removed
 *
 * K pauses and resumes, and the presenter window has the same controls. The
 * player's state goes on .sh-video as data-state, so stagehand.css can fade
 * between the poster and the clip without touching element.style.
 *
 *   const clips = Clips({ onState, lead });   lead: seconds to start early
 *   clips.show(slideElement, step);   after every render, with the step showing
 *   clips.command('toggle' | 'restart' | 'unmute');
 *   clips.preload();                  loads YouTube's player script early
 */

const API = 'https://www.youtube.com/iframe_api';
const FADE_OUT_S = 0.8; // the sound fades over the clip's last moments
const POLL_MS = 200;
const BLOCKED_MS = 2500; // a clip that has not started by now was blocked by the browser

let apiPromise = null;
function loadApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const before = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof before === 'function') before();
      resolve(window.YT);
    };
    const tag = document.createElement('script');
    tag.src = API;
    tag.onerror = () => {
      apiPromise = null;
      reject(new Error('YouTube could not be reached'));
    };
    document.head.appendChild(tag);
  });
  return apiPromise;
}

// Clips start this many seconds before their start time, since a start
// written down from a watch often lands a beat after the first word.
// `clip-lead` in the front matter changes it, and 0 turns it off.
export const DEFAULT_LEAD_S = 2;

// A clip's own `lead` in its address wins over the deck's.
export const leadOf = (box, lead = DEFAULT_LEAD_S) =>
  box?.dataset.lead != null ? Number(box.dataset.lead) : lead;

export function Clips({ onState = () => {}, lead = DEFAULT_LEAD_S } = {}) {
  let box = null; // the .sh-video showing now
  let player = null; // its player, once YouTube has made it
  let ready = false;
  let state = 'idle';
  let muted = false;
  let wantPlay = false;
  let lastSlide = null;
  let lastStep = 0;
  let pollT = null;
  let blockedT = null;
  // Players by their .sh-video: the clip showing now, and the next slide's
  // clip, loaded ahead so its first frame is already there when you arrive.
  const players = new Map();

  const startOf = el => Math.max(0, (Number(el?.dataset.start) || 0) - leadOf(el, lead));
  const clip = () => ({
    start: startOf(box),
    end: box?.dataset.end ? Number(box.dataset.end) : null,
  });

  function report(extra = {}) {
    if (!box) return;
    const { start, end } = clip();
    let t = start;
    try {
      if (ready && player.getCurrentTime) t = player.getCurrentTime();
    } catch {}
    onState({ state, t, start, end, muted, ...extra });
  }

  function setState(next, extra) {
    state = next;
    if (box) box.dataset.state = next;
    report(extra);
  }

  // Makes a player inside a clip's box, out of sight, and shows its first frame.
  function make(el) {
    const entry = { el, player: null, ready: false, priming: false };
    players.set(el, entry);
    const host = document.createElement('div');
    host.className = 'sh-player';
    const target = document.createElement('div');
    host.appendChild(target);
    el.appendChild(host);
    loadApi()
      .then(YT => {
        if (players.get(el) !== entry) return;
        const start = startOf(el);
        const end = el.dataset.end ? Number(el.dataset.end) : null;
        entry.player = new YT.Player(target, {
          width: 1920,
          height: 1080,
          videoId: el.dataset.youtube,
          playerVars: {
            start: Math.floor(start),
            ...(end ? { end: Math.ceil(end) + 2 } : {}),
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: location.origin,
          },
          events: {
            onReady: () => {
              if (players.get(el) !== entry) return;
              entry.ready = true;
              entry.player.setVolume(100);
              if (box === el) {
                player = entry.player;
                ready = true;
                if (wantPlay) return play(true);
              }
              showStill(entry);
            },
            onStateChange: e => {
              if (players.get(el) !== entry) return;
              if (entry.priming) return primed(entry, e.data);
              if (box === el) changed(e.data);
            },
            onError: e => {
              if (box !== el) return;
              const why =
                e.data === 101 || e.data === 150
                  ? 'The owner of this video does not allow it to play outside YouTube.'
                  : 'YouTube could not play this video.';
              setState('error', { message: why });
            },
          },
        });
        if (box === el) player = entry.player;
      })
      .catch(() => {
        if (box === el)
          setState('error', { message: 'YouTube could not be reached from this window.' });
      });
    return entry;
  }

  function drop(el) {
    const entry = players.get(el);
    if (!entry) return;
    players.delete(el);
    try {
      entry.player?.destroy();
    } catch {}
    el.querySelector('.sh-player')?.remove();
    el.classList.remove('has-still');
    delete el.dataset.state;
  }

  // Every clip of one video shares YouTube's one still, so instead the player
  // plays silently for a moment from where the clip will start, lead-in
  // included, and pauses there. That frame shows behind the card, and Next
  // just unpauses it. Seeking would make YouTube buffer and flash its still.
  function showStill(entry) {
    if (!entry || !entry.ready) return;
    entry.priming = true;
    entry.player.mute();
    entry.player.seekTo(startOf(entry.el), true);
    entry.player.playVideo();
  }

  function primed(entry, code) {
    if (code !== 1) return;
    entry.priming = false;
    entry.player.pauseVideo();
    entry.el.classList.add('has-still');
  }

  function teardown() {
    clearInterval(pollT);
    clearTimeout(blockedT);
    pollT = blockedT = null;
    if (box) drop(box);
    player = null;
    ready = false;
    wantPlay = false;
    muted = false;
    box = null;
    state = 'idle';
  }

  // Makes the clip on this slide the one showing, using a player loaded ahead if there is one.
  function cue(el) {
    box = el;
    const entry = players.get(el) || make(el);
    player = entry.player;
    ready = entry.ready;
    setState('cued');
  }

  function changed(code) {
    // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
    if (code === 1) {
      clearTimeout(blockedT);
      if (state !== 'playing') setState('playing');
    } else if (code === 2 && state === 'playing') setState('paused');
    else if (code === 0) finish();
  }

  function play(fromStart) {
    if (!box) return;
    wantPlay = true;
    if (!ready) return;
    const entry = players.get(box);
    if (entry) entry.priming = false;
    const { start } = clip();
    // Already paused at the start, from showStill, so play on without seeking.
    let at = start;
    try {
      at = player.getCurrentTime();
    } catch {}
    if (fromStart && Math.abs(at - start) > 0.6) player.seekTo(start, true);
    player.unMute();
    player.setVolume(100);
    // Chrome sometimes refuses sound in a window nobody has clicked lately.
    // Then the clip plays muted, and the next click on the window unmutes it.
    clearTimeout(blockedT);
    blockedT = setTimeout(() => {
      if (!wantPlay || !player || state === 'playing' || state === 'paused') return;
      player.mute();
      muted = true;
      player.playVideo();
      report();
    }, BLOCKED_MS);
    player.playVideo();
    clearInterval(pollT);
    pollT = setInterval(poll, POLL_MS);
  }

  function poll() {
    if (!ready || !player.getCurrentTime) return;
    const { end } = clip();
    const t = player.getCurrentTime();
    if (end != null) {
      const left = end - t;
      if (left <= 0.05) return finish();
      if (left < FADE_OUT_S && !muted) player.setVolume(Math.max(0, (left / FADE_OUT_S) * 100));
    }
    if (state === 'playing') report();
  }

  function finish() {
    clearInterval(pollT);
    clearTimeout(blockedT);
    pollT = null;
    wantPlay = false;
    try {
      player.pauseVideo();
    } catch {}
    setState('ended');
    // Back to the clip's first frame, quietly, so a replay starts at once.
    setTimeout(() => {
      try {
        if (state === 'ended' && player) {
          player.seekTo(clip().start, true);
          player.pauseVideo();
          player.setVolume(100);
        }
      } catch {}
    }, 900);
  }

  return {
    preload() {
      loadApi().catch(() => {});
    },

    // Called after every render, with the slide after this one so its clip can
    // load ahead. Plays only when the clip's own reveal turns on, so coming
    // back to a clip slide never starts it again by itself.
    show(slide, step, nextSlide = null) {
      const el = slide && slide.querySelector('.sh-video');
      const nextEl = nextSlide && nextSlide.querySelector('.sh-video');
      const same = slide === lastSlide;
      const from = lastStep;
      lastSlide = slide;
      lastStep = step;
      if (box && box !== el) teardown();
      // Only the clip showing and the next one keep a player.
      for (const other of [...players.keys()]) if (other !== el && other !== nextEl) drop(other);
      if (el) {
        if (box !== el) cue(el);
        if (same && from === 0 && step >= 1) play(true);
        else if (same && from >= 1 && step === 0) {
          try {
            player?.pauseVideo();
          } catch {}
          clearInterval(pollT);
          wantPlay = false;
          setState('cued');
        }
      }
      if (nextEl && !players.has(nextEl)) make(nextEl);
    },

    command(act) {
      if (!box) return false;
      if (act === 'unmute') {
        if (!muted || !player) return false;
        player.unMute();
        player.setVolume(100);
        muted = false;
        report();
        return true;
      }
      // The clip's times changed: show its new first frame.
      if (act === 'still') {
        if (state === 'cued' || state === 'ended') showStill(players.get(box));
        return true;
      }
      if (act === 'restart') {
        play(true);
        return true;
      }
      if (act === 'toggle') {
        if (state === 'playing') {
          wantPlay = false;
          player?.pauseVideo();
          setState('paused');
        } else if (state === 'paused') play(false);
        else play(true);
        return true;
      }
      return false;
    },

    get muted() {
      return muted;
    },
    get state() {
      return state;
    },
  };
}
