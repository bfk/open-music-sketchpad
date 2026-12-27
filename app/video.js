/* The piece's video, above the score. The sound keeps the time and the picture follows it. */
let videoFor = null, // the place the clips below came from, or null when a piece has just been opened
  videoOpen = false,
  openAtFirst = /[?&]video\b/.test(location.search), // a link can ask for the video to be open
  wordsHidden = false,
  videoWanted = false, // nothing is downloaded until someone presses Play
  shots = []; // what's on screen, oldest first. Usually one, or two while they cross
const clipFiles = new Map();

const sizeText = n => (n > 1e6 ? Math.round(n / 1e6) + ' MB' : Math.ceil(n / 1e3) + ' KB');
const videoOn = () => !!Clips.place(piece.video) && videoOpen && !atHome;
const sayVideo = t => {
  $('v-say').textContent = t;
  $('v-say').hidden = !t;
};
const clearShots = () => {
  for (const s of shots) s.end();
  shots = [];
};
const forgetClips = () => {
  clearShots();
  for (const f of clipFiles.values()) f.drop();
  clipFiles.clear();
};
/* What's in the piece's folder on GitHub: [{file, size}], or null if there's no folder there yet. Asked once, unless told to look again. */
let folderFor = '',
  folderAsked = null;
const videoFolder = (again = false) => {
  const at = Clips.place(piece.video);
  if (!at) return Promise.resolve(null);
  if (!folderAsked || folderFor !== piece.video || again) {
    folderFor = piece.video;
    const from = at.repo === REPO ? github : Repo.make(at.repo, askGitHub, () => '');
    folderAsked = from.clips(at.folder);
    folderAsked.catch(() => (folderAsked = null));
  }
  return folderAsked;
};
/* GitHub sends clips as plain data, so a player won't take the address. Fetched whole, they can be told they're video, and seeking never waits. */
const clipFile = (name, after) => {
  if (clipFiles.has(name)) return clipFiles.get(name);
  const stop = new AbortController(),
    f = { url: '', failed: false, why: '' };
  f.drop = () => {
    stop.abort();
    if (f.url) URL.revokeObjectURL(f.url);
  };
  f.ready = Promise.resolve(after)
    .then(async () => {
      if (stop.signal.aborted) return;
      const r = await fetch(Clips.address(Clips.place(piece.video), name), { signal: stop.signal });
      if (!r.ok)
        throw Error(
          r.status === 429
            ? 'GitHub is busy. Try again in a few minutes.'
            : r.status === 404
              ? `${name} isn't at ${piece.video}.`
              : `${name} won't load.`,
        );
      const data = await r.arrayBuffer();
      if (!stop.signal.aborted) f.url = URL.createObjectURL(new Blob([data], { type: 'video/mp4' }));
    })
    .catch(e => {
      if (stop.signal.aborted) return;
      console.warn(e);
      f.failed = true;
      f.why = e instanceof TypeError ? "The video couldn't be reached." : e.message;
      if (Clips.cueAt(piece.ev, playhead)?.clip.file === name) sayVideo(f.why);
    });
  clipFiles.set(name, f);
  return f;
};
/* This clip and the next two, because some sections are only seconds long. Others are let go. */
const keepClips = t => {
  const all = Clips.cues(piece.ev),
    now = Clips.cueAt(piece.ev, t),
    i = now ? all.indexOf(now) : -1,
    near = new Set(all.slice(Math.max(0, i), i + 3).map(e => e.clip.file));
  for (const s of shots) near.add(s.name);
  for (const [n, f] of clipFiles)
    if (!near.has(n) || (f.failed && !playing)) {
      f.drop();
      clipFiles.delete(n);
    }
  let before; // one at a time, so the clip that's needed first comes first
  for (const n of near) before = clipFile(n, before).ready;
};

/* Keep one copy of a clip at the right place. A jump stops the picture for as long as the device needs to make it, which can be
   most of a second. Jumping whenever it's a little out would never end, so small gaps close by playing slightly fast or slow.
   A jump aims ahead by as long as the last one took, and the next has to wait. */
let jumpTakes = 0.2;
const JUMP_IF_OUT = 1,
  JUMP_AGAIN_AFTER = 3000;
const follow = (v, at) => {
  if (v.readyState < 1) return;
  if (v.duration) at = Math.min(at, v.duration - 0.04);
  at = Math.max(0, at);
  if (!playing) {
    if (!v.paused) v.pause();
    if (!v.seeking && Math.abs(v.currentTime - at) > 0.05 && v.aim !== at) v.currentTime = v.aim = at;
    return;
  }
  v.aim = null;
  if (v.paused && !v.ended) v.play().catch(() => {});
  if (v.seeking) return;
  const out = at - v.currentTime,
    now = performance.now();
  if (Math.abs(out) > JUMP_IF_OUT && now - (v.jumped ?? -Infinity) > JUMP_AGAIN_AFTER) {
    v.jumped = now;
    v.addEventListener('seeked', () => (jumpTakes = clamp((performance.now() - now) / 1000, 0, 2)), { once: true });
    v.currentTime = at + jumpTakes;
  } else v.playbackRate = Math.abs(out) < 0.06 ? 1 : 1 + clamp(out * 0.6, -0.3, 0.3);
};

/* One cue's clip. If it loops, a second copy starts again from the beginning of the loop as the first runs out. */
const shotKey = cue => JSON.stringify([cue.id, cue.t, cue.clip]);
const makeShot = (cue, f, fade) => {
  const copy = () => {
    const v = document.createElement('video');
    v.muted = v.playsInline = true;
    v.preload = 'auto';
    v.src = f.url;
    v.style.opacity = 0;
    v.onloadeddata = v.onseeked = () => !playing && followVideo();
    return v;
  };
  let c = cue.clip,
    began = playhead,
    v = copy(),
    twin = null,
    lap = 0;
  $('v-picture').append(v);
  return {
    key: shotKey(cue),
    name: cue.clip.file,
    get full() {
      return +v.style.opacity >= 1;
    },
    get ready() {
      return v.readyState >= 2 && !v.seeking && +v.style.opacity > 0;
    },
    show: () => {
      if (v.readyState < 1) return;
      c = Clips.fit(cue.clip, v.duration);
      const since = playhead - cue.t,
        span = Clips.loops(c) ? c.to - c.from : 0;
      if (playhead < began) began = -Infinity; // moved back
      if (span && (since - lap * span < (lap ? c.from : 0) || since - lap * span > c.to + 1.5 * Clips.OVERLAP))
        lap = Clips.laps(c, since);
      const at = since - lap * span,
        over = span ? at - c.to : -Infinity;
      if (over > -4 && !twin) v.after((twin = copy()));
      if (twin && over < 0) {
        twin.style.opacity = 0;
        if (!twin.paused) twin.pause();
        if (twin.readyState && !twin.seeking && Math.abs(twin.currentTime - c.from) > 0.05 && twin.aim !== c.from)
          twin.currentTime = twin.aim = c.from;
      } else if (twin) {
        follow(twin, at - span);
        twin.style.opacity = v.style.opacity * clamp(over / Clips.OVERLAP, 0, 1);
        if (over >= Clips.OVERLAP) {
          remove(v);
          v = twin;
          v.style.opacity = 1;
          twin = null;
          lap++;
          return;
        }
      }
      follow(v, at);
      if (v.readyState >= 2 && !v.seeking) v.style.opacity = fade ? clamp((playhead - began) / fade, 0.001, 1) : 1;
    },
    end: () => [v, twin].forEach(q => q && remove(q)),
  };
};
const remove = v => {
  v.pause();
  v.removeAttribute('src');
  v.load();
  v.remove();
};

/* The poem, over the picture, because the sketchpad can't speak it */
const showWords = () => {
  const h =
    videoWanted && !wordsHidden
      ? Clips.wordsAt(piece, playhead)
          .map(q => `<p>${q.who && `<b>${esc(q.who)}</b> `}<span>${esc(q.text)}</span></p>`)
          .join('')
      : '';
  if ($('v-words').dataset.now === h) return;
  $('v-words').dataset.now = h;
  $('v-words').innerHTML = h;
};
/* Called on every frame while playing, and when the playhead is moved */
const followVideo = () => {
  if (!videoOn() || !videoWanted) return;
  showWords();
  const cue = Clips.cueAt(piece.ev, playhead),
    top = shots.at(-1);
  if (!cue) clearShots();
  else if (top?.key !== shotKey(cue)) {
    keepClips(playhead);
    const f = clipFile(cue.clip.file);
    if (f.url) {
      sayVideo('');
      /* a clip fades in when it's reached by playing. After a jump it just appears */
      const reached = playing && (playhead - cue.t < 1 || playhead - playedFrom > 1);
      if (!reached) clearShots();
      shots.push(makeShot(cue, f, reached ? cue.clip.fade || 0 : 0));
    } else if (f.failed) sayVideo(f.why);
    else if (!playing) f.ready.then(() => !playing && f.url && followVideo());
  }
  for (const s of shots) s.show();
  if (shots.length > 1 && shots.at(-1).full) for (const s of shots.splice(0, shots.length - 1)) s.end();
};
/* Before the sound starts: have the picture there and in its place, but don't wait for ever */
const readyVideo = async t => {
  if (!videoOn()) return;
  videoWanted = true;
  keepClips(t);
  const cue = Clips.cueAt(piece.ev, t),
    f = cue && clipFile(cue.clip.file);
  if (!f || f.failed) return;
  const pause = ms => new Promise(ok => setTimeout(ok, ms)),
    mine = playRequest;
  if (!f.url) {
    sayVideo('Loading the video');
    await Promise.race([f.ready, pause(30000)]);
  }
  for (let i = 0; i < 80 && mine === playRequest && f.url && videoOn(); i++) {
    followVideo();
    if (shots.at(-1)?.ready) return;
    await pause(50);
  }
};
const restVideo = () => {
  for (const s of shots) s.show();
};

const inviteToPlay = () => {
  const cues = Clips.cues(piece.ev),
    invite = 'Press Play to watch this with the music.';
  if (!cues.length) return sayVideo('No clips yet. Tap a section to choose the clip it starts with.');
  sayVideo(invite);
  const place = videoFor;
  videoFolder()
    .then(list => {
      if (!list || place !== videoFor || videoWanted || $('v-say').textContent !== invite) return;
      const used = new Set(cues.map(e => e.clip.file)),
        size = list.reduce((a, q) => a + (used.has(q.file) ? q.size : 0), 0);
      if (size) sayVideo(`${invite} The whole video is ${sizeText(size)}, downloaded as it goes.`);
    })
    .catch(() => {}); // only the size is missing
};
/* Part of every redraw: the piece may have changed, or been given a video */
const showVideo = () => {
  const place = Clips.place(piece.video) ? piece.video : '';
  if (place !== videoFor) {
    forgetClips();
    videoOpen = !!place && (videoFor === null ? openAtFirst : videoOpen);
    if (place) openAtFirst = false;
    videoFor = place;
    videoWanted = false;
  }
  if (videoOn() && !videoWanted) inviteToPlay();
  $('video').hidden = !place;
  $('v-box').hidden = $('v-full').hidden = !videoOn();
  $('v-poem').hidden = !videoOn() || !piece.ev.some(e => e.type === 'poem');
  $('v-open').setAttribute('aria-expanded', videoOn());
  if (videoWanted && !playing) followVideo();
  showWords();
};
const bigVideo = on => {
  $('v-box').classList.toggle('big', on);
  if (on)
    $('v-box')
      .requestFullscreen?.()
      .catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen();
};
$('v-full').onclick = () => bigVideo(true);
$('v-leave').onclick = () => bigVideo(false);
$('v-poem').onclick = () => {
  wordsHidden = !wordsHidden;
  $('v-poem').textContent = wordsHidden ? 'Show words' : 'Hide words';
  showWords();
};
/* Opening it while the music plays doesn't stop the music. The picture joins in when it's ready. */
$('v-open').onclick = () => {
  videoOpen = !videoOpen;
  if (!videoOpen) clearShots();
  else if (playing) {
    videoWanted = true;
    sayVideo('Loading the video');
  }
  redraw();
};
$('v-picture').onclick = () => $('play').click();
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) bigVideo(false);
});
