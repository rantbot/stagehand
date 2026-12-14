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
  let player = null;
  let ready = false;
  let state = 'idle';
  let muted = false;
  let wantPlay = false;
  let priming = false; // playing silently just long enough to show the first frame
  let lastSlide = null;
  let lastStep = 0;
  let pollT = null;
  let blockedT = null;

  const clip = () => ({
    start: Math.max(0, (Number(box?.dataset.start) || 0) - leadOf(box, lead)),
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

  function teardown() {
    clearInterval(pollT);
    clearTimeout(blockedT);
    pollT = blockedT = null;
    try {
      player?.destroy();
    } catch {}
    player = null;
    ready = false;
    wantPlay = false;
    muted = false;
    if (box) {
      box.querySelector('.sh-player')?.remove();
      box.classList.remove('has-still');
      delete box.dataset.state;
    }
    priming = false;
    box = null;
    state = 'idle';
  }

  function cue(el) {
    box = el;
    const host = document.createElement('div');
    host.className = 'sh-player';
    const target = document.createElement('div');
    host.appendChild(target);
    box.appendChild(host);
    setState('cued');
    const mine = box;
    loadApi()
      .then(YT => {
        if (box !== mine) return;
        const { start, end } = clip();
        player = new YT.Player(target, {
          width: 1920,
          height: 1080,
          videoId: box.dataset.youtube,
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
              if (box !== mine) return;
              ready = true;
              player.setVolume(100);
              if (wantPlay) play(true);
              else showStill();
            },
            onStateChange: e => box === mine && changed(e.data),
            onError: e => {
              if (box !== mine) return;
              const why =
                e.data === 101 || e.data === 150
                  ? 'The owner of this video does not allow it to play outside YouTube.'
                  : 'YouTube could not play this video.';
              setState('error', { message: why });
            },
          },
        });
      })
      .catch(() => {
        if (box === mine)
          setState('error', { message: 'YouTube could not be reached from this window.' });
      });
  }

  // Every clip of one video shares YouTube's one still, so instead the player
  // plays silently for a moment, pauses, and goes back to the clip's first
  // frame, which then shows behind the card in place of the still.
  function showStill() {
    if (!ready || !box) return;
    priming = true;
    player.mute();
    player.seekTo(clip().start, true);
    player.playVideo();
  }

  function changed(code) {
    // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
    if (priming) {
      if (code !== 1) return;
      priming = false;
      player.pauseVideo();
      player.seekTo(Number(box.dataset.start) || clip().start, true);
      box.classList.add('has-still');
      return;
    }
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
    const { start } = clip();
    priming = false;
    if (fromStart) player.seekTo(start, true);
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
    // Cue it at the start again, quietly, so a replay starts at once.
    setTimeout(() => {
      try {
        if (state === 'ended' && player) {
          player.seekTo(Number(box.dataset.start) || clip().start, true);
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

    // Called after every render. Plays only when the clip's own reveal turns
    // on, so coming back to a clip slide never starts it again by itself.
    show(slide, step) {
      const el = slide && slide.querySelector('.sh-video');
      const same = slide === lastSlide;
      const from = lastStep;
      lastSlide = slide;
      lastStep = step;
      if (!el) {
        if (box) teardown();
        return;
      }
      if (box !== el) {
        teardown();
        cue(el);
      }
      if (same && from === 0 && step >= 1) play(true);
      else if (same && from >= 1 && step === 0) {
        try {
          player?.pauseVideo();
        } catch {}
        clearInterval(pollT);
        wantPlay = false;
        setState('cued');
      }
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
        if (state === 'cued' || state === 'ended') showStill();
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
