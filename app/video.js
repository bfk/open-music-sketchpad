/* The piece's video, above the score. The sound keeps the time and the picture follows it. */
let videoFor = '', // the place the list below came from
  clipList = null,
  videoHidden = false,
  wordsHidden = false,
  videoWanted = false, // nothing is downloaded until someone presses Play
  videoError = '',
  shots = []; // what's on screen, oldest first. Usually one, or two while they cross
const clipFiles = new Map();

const sizeText = n => (n > 1e6 ? Math.round(n / 1e6) + ' MB' : Math.ceil(n / 1e3) + ' KB');
const videoOn = () => !!Clips.place(piece.video) && !videoHidden && !atHome;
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
const loadClipList = () => {
  const at = Clips.place(piece.video),
    want = piece.video;
  if (!at) return Promise.resolve(null);
  clipList ??= fetch(Clips.address(at, 'clips.json'))
    .then(r => {
      if (!r.ok) throw Error(r.status === 404 ? `There are no clips at ${want}.` : `GitHub answered ${r.status}.`);
      return r.json();
    })
    .then(q => {
      const o = Clips.problems(q);
      if (o.length) throw Error('The list of clips has a mistake. ' + o[0]);
      return q.clips;
    })
    .catch(e => {
      console.warn(e);
      if (videoFor === want) {
        clipList = null;
        videoError = e instanceof TypeError ? "The video couldn't be reached." : e.message;
        sayVideo(videoError);
      }
      return null;
    });
  return clipList;
};
/* GitHub sends clips as plain data, so a player won't take the address. Fetched whole, they can be told they're video, and seeking never waits. */
const clipFile = (name, after) => {
  if (clipFiles.has(name)) return clipFiles.get(name);
  const stop = new AbortController(),
    f = { url: '', clip: null, failed: false };
  f.drop = () => {
    stop.abort();
    if (f.url) URL.revokeObjectURL(f.url);
  };
  f.ready = Promise.resolve(after)
    .then(loadClipList)
    .then(async list => {
      if (stop.signal.aborted) return;
      f.clip = list?.[name];
      if (!f.clip) throw Error(list ? `There's no clip called ${name}.` : videoError);
      const r = await fetch(Clips.address(Clips.place(piece.video), f.clip.file), { signal: stop.signal });
      if (!r.ok)
        throw Error(r.status === 429 ? 'GitHub is busy. Try again in a few minutes.' : `The clip ${name} won't load.`);
      const data = await r.arrayBuffer();
      if (!stop.signal.aborted) f.url = URL.createObjectURL(new Blob([data], { type: 'video/mp4' }));
    })
    .catch(e => {
      if (stop.signal.aborted) return;
      console.warn(e);
      f.failed = true;
      sayVideo(e instanceof TypeError ? "The video couldn't be reached." : e.message);
    });
  clipFiles.set(name, f);
  return f;
};
/* This clip and the next two, because some sections are only seconds long. Others are let go. */
const keepClips = t => {
  const all = Clips.cues(piece.ev),
    now = Clips.cueAt(piece.ev, t),
    i = now ? all.indexOf(now) : -1,
    near = new Set(all.slice(Math.max(0, i), i + 3).map(e => e.clip));
  for (const s of shots) near.add(s.name);
  for (const [n, f] of clipFiles)
    if (!near.has(n) || (f.failed && !playing)) {
      f.drop();
      clipFiles.delete(n);
    }
  let before; // one at a time, so the clip that's needed first comes first
  for (const n of near) before = clipFile(n, before).ready;
};

/* One cue's clip. While it holds, a second copy starts the loop again underneath the end of the first. */
const makeShot = (cue, f, fade) => {
  const c = f.clip,
    span = c.to - c.from;
  const copy = () => {
    const v = document.createElement('video');
    v.muted = v.playsInline = true;
    v.preload = 'auto';
    v.src = f.url;
    v.style.opacity = 0;
    v.onloadeddata = v.onseeked = () => !playing && followVideo();
    return v;
  };
  let began = playhead,
    v = copy(),
    twin = null,
    lap = Clips.laps(c, playhead - cue.t);
  $('v-picture').append(v);
  const follow = (v, at) => {
    if (v.readyState && !v.seeking && Math.abs(v.currentTime - at) > (playing ? 0.25 : 0.04))
      v.currentTime = Math.max(0, at);
    if (playing && v.paused && !v.ended) v.play().catch(() => {});
    if (!playing && !v.paused) v.pause();
  };
  return {
    cue: cue.id,
    name: cue.clip,
    get full() {
      return +v.style.opacity >= 1;
    },
    show: () => {
      const since = playhead - cue.t;
      if (playhead < began) began = -Infinity; // moved back
      if (since - lap * span < (lap ? c.from : 0) || since - lap * span > c.to + 1.5 * Clips.OVERLAP)
        lap = Clips.laps(c, since);
      const at = since - lap * span,
        over = at - c.to;
      if (over > -4 && !twin) v.after((twin = copy()));
      if (twin && over < 0) {
        twin.style.opacity = 0;
        twin.pause();
        if (twin.readyState && !twin.seeking && Math.abs(twin.currentTime - c.from) > 0.04) twin.currentTime = c.from;
      } else if (twin) {
        follow(twin, at - span);
        twin.style.opacity = v.style.opacity * clamp(over / Clips.OVERLAP, 0, 1);
        if (over >= Clips.OVERLAP) {
          remove(v);
          v = twin;
          twin = null;
          lap++;
          return;
        }
      }
      follow(v, at);
      if (v.readyState >= 2) v.style.opacity = fade ? clamp((playhead - began) / fade, 0.001, 1) : 1;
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
  else if (top?.cue !== cue.id) {
    keepClips(playhead);
    const f = clipFile(cue.clip);
    if (f.url) {
      sayVideo('');
      /* a clip fades in when it's reached by playing. After a jump it just appears */
      const reached = playing && (playhead - cue.t < 1 || playhead - playedFrom > 1);
      if (!reached) clearShots();
      shots.push(makeShot(cue, f, reached ? f.clip.fade : 0));
    } else if (!playing) f.ready.then(() => !playing && f.url && followVideo());
  }
  for (const s of shots) s.show();
  if (shots.length > 1 && shots.at(-1).full) for (const s of shots.splice(0, shots.length - 1)) s.end();
};
/* Before the sound starts: wait for the picture, but not for ever */
const readyVideo = async t => {
  if (!videoOn()) return;
  videoWanted = true;
  if (!Clips.cues(piece.ev).length) return;
  keepClips(t);
  const cue = Clips.cueAt(piece.ev, t),
    f = cue && clipFile(cue.clip);
  if (!f || f.url || f.failed) return;
  sayVideo('Loading the video');
  await Promise.race([f.ready, new Promise(ok => setTimeout(ok, 30000))]);
};
const restVideo = () => {
  for (const s of shots) s.show();
};

/* Part of every redraw: the piece may have changed, or been given a video */
const showVideo = () => {
  const place = Clips.place(piece.video) ? piece.video : '';
  if (place !== videoFor) {
    forgetClips();
    videoFor = place;
    clipList = null;
    videoError = '';
    videoWanted = videoHidden = false;
    if (place) {
      sayVideo('Press Play to watch this with the music.');
      loadClipList().then(list => {
        if (!list || videoFor !== place || videoWanted) return;
        const size = Object.values(list).reduce((a, c) => a + (c.bytes || 0), 0);
        if (size)
          sayVideo(
            `Press Play to watch this with the music. The whole video is ${sizeText(size)}, downloaded as it goes.`,
          );
      });
    }
  }
  $('video').hidden = !videoOn();
  $('v-poem').hidden = !piece.ev.some(e => e.type === 'poem');
  showWords();
  $('v-back').hidden = !place || !videoHidden;
  document.body.classList.toggle('with-video', videoOn());
};
const bigVideo = on => {
  $('video').classList.toggle('big', on);
  $('v-full').textContent = on ? 'Leave full screen' : 'Full screen';
  if (on)
    $('video')
      .requestFullscreen?.()
      .catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen();
};
$('v-full').onclick = () => bigVideo(!$('video').classList.contains('big'));
$('v-poem').onclick = () => {
  wordsHidden = !wordsHidden;
  $('v-poem').textContent = wordsHidden ? 'Show words' : 'Hide words';
  showWords();
};
$('v-hide').onclick = () => {
  bigVideo(false);
  videoHidden = true;
  clearShots();
  redraw();
};
$('v-back').onclick = () => {
  videoHidden = false;
  redraw();
  if (playing) startPlaying(playhead);
  else followVideo();
};
$('v-picture').onclick = () => $('play').click();
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) bigVideo(false);
});
