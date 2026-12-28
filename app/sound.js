/* A rough performance. */
let audio,
  mainBus,
  reverb,
  liveNodes = [],
  playTimer,
  followFrame,
  audioStart = 0,
  playedFrom = 0,
  playUntil = 0,
  playQueue = [],
  playRequest = 0,
  waiting = false, // for the video, before the sound starts
  hearingOne = false, // one event on its own, without the video
  noise;
const sampleBuffers = {};
const startAudio = () => {
  if (audio) return audio;
  audio = new (window.AudioContext || window.webkitAudioContext)();
  const sr = audio.sampleRate,
    c = audio.createDynamicsCompressor();
  c.threshold.value = -20;
  c.ratio.value = 5;
  mainBus = audio.createGain();
  mainBus.gain.value = 0.8;
  mainBus.connect(c);
  c.connect(audio.destination);
  const L = (sr * 3.2) | 0,
    ir = audio.createBuffer(2, L, sr);
  for (let k = 0; k < 2; k++) {
    const d = ir.getChannelData(k);
    for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3;
  }
  reverb = audio.createConvolver();
  reverb.buffer = ir;
  const g = audio.createGain();
  g.gain.value = 0.28;
  reverb.connect(g);
  g.connect(mainBus);
  noise = audio.createBuffer(1, sr * 2, sr);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return audio;
};
/* Start the sound, and say whether it's really going. A phone or tablet can take the sound away (a call, another app, a locked screen) and
   leave a clock that never starts again and never says so. Then the only cure is a new one. */
const clockRuns = async c => {
  const t = c.currentTime;
  c.resume().catch(() => {}); // this may never answer, so watch the clock instead
  for (let i = 0; i < 40; i++) {
    if (c.state === 'running' && c.currentTime > t) return true;
    await new Promise(ok => setTimeout(ok, 15));
  }
  return false;
};
const wakeAudio = async () => {
  const c = startAudio();
  if (await clockRuns(c)) return true;
  if (audio === c) {
    c.close().catch(() => {});
    audio = null;
  }
  return clockRuns(startAudio());
};
const frequency = m => 440 * 2 ** ((m - 69) / 12);
const trackNode = (n, g) => {
  liveNodes.push(n);
  n.onended = () => {
    liveNodes = liveNodes.filter(q => q !== n);
    g?.disconnect();
  };
};
const connectOutput = (g, pan) => {
  if (audio.createStereoPanner) {
    const p = audio.createStereoPanner();
    p.pan.value = pan;
    g.connect(p);
    p.connect(mainBus);
    p.connect(reverb);
  } else {
    g.connect(mainBus);
    g.connect(reverb);
  }
};
const playShort = (w, m, d, v, L, pan, mark) => {
  const g = audio.createGain(),
    sus = L.kind === 'pitch';
  g.gain.setValueAtTime(0, w);
  g.gain.linearRampToValueAtTime(v, w + (sus ? 0.03 : 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, w + d);
  connectOutput(g, pan);
  let n;
  if (L.kind === 'perc' || mark === 'x') {
    n = audio.createBufferSource();
    n.buffer = noise;
    const f = audio.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = frequency(m) * 3;
    f.Q.value = 6;
    n.connect(f);
    f.connect(g);
    g.gain.value = v;
    n.start(w, Math.random());
    n.stop(w + Math.min(d, 0.35));
  } else {
    n = audio.createOscillator();
    n.type = L.kind === 'keys' ? 'triangle' : L.lo < 45 ? 'sawtooth' : 'triangle';
    n.frequency.value = frequency(m);
    const f = audio.createBiquadFilter();
    f.frequency.value = Math.min(5000, frequency(m) * 4);
    n.connect(f);
    f.connect(g);
    n.start(w);
    n.stop(w + d + 0.02);
  }
  trackNode(n, g);
};
const playNote = (w, m, d, v, L) => {
  if (L.kind !== 'pitch' && L.kind !== 'voice') {
    playShort(w, m, Math.max(0.3, d * 1.3), v * 1.3, L, 0);
    return;
  }
  for (let k = 0; k < 2; k++) {
    const n = audio.createOscillator(),
      g = audio.createGain(),
      f = audio.createBiquadFilter();
    n.type = 'sawtooth';
    n.frequency.value = frequency(m);
    n.detune.value = k ? 7 : -7;
    f.frequency.value = Math.min(4500, frequency(m) * 3);
    g.gain.setValueAtTime(0, w);
    g.gain.linearRampToValueAtTime(v * 0.55, w + Math.min(0.06, d / 3));
    g.gain.setValueAtTime(v * 0.5, w + d * 0.85);
    g.gain.linearRampToValueAtTime(0, w + d + 0.04);
    n.connect(f);
    f.connect(g);
    connectOutput(g, k ? 0.3 : -0.3);
    n.start(w);
    n.stop(w + d + 0.06);
    trackNode(n, g);
  }
};
const playLong = (e, L, w, off, pitch, lev = 1) => {
  const d = e.d - off,
    N = 28,
    s = u => sectionAt(e.t + u * e.d, e.lane).s,
    at = u => {
      if (pitch !== undefined) return pitch;
      let y = e.y;
      if (e.type === 'line') y = lineHeightAt(e.pts, u);
      const m = L.lo + (1 - y) * (L.hi - L.lo);
      return e.type === 'hold' || e.steps ? snapToPitches(m, s(u)) : m;
    };
  const vol = u =>
    envelope(e.type === 'line' ? 'swell' : e.shape, u) *
    Math.min(1, (u * e.d) / 0.8 + 0.01, ((1 - u) * e.d) / 0.8 + 0.001);
  for (let k = 0; k < 3; k++) {
    const n = audio.createOscillator(),
      g = audio.createGain(),
      f = audio.createBiquadFilter(),
      peak = (L.kind === 'tape' ? 0.045 : 0.07) * lev;
    n.type = L.kind === 'tape' ? 'sine' : 'sawtooth';
    n.detune.value = (k - 1) * 9;
    f.frequency.value = Math.min(4200, frequency(at(off / e.d)) * (L.kind === 'tape' ? 8 : 2.6));
    n.connect(f);
    f.connect(g);
    connectOutput(g, (k - 1) * 0.5);
    const lag = k * 0.12;
    for (let i = 0; i <= N; i++) {
      const u = (off + (d * i) / N) / e.d,
        x = w + lag + (d * i) / N;
      const q = frequency(at(u)),
        v = vol(clamp(u, 0, 1)) * peak;
      if (!i) {
        n.frequency.setValueAtTime(q, x);
        g.gain.setValueAtTime(0, x);
        g.gain.linearRampToValueAtTime(v, x + 0.05);
      } else {
        e.steps ? n.frequency.setValueAtTime(q, x) : n.frequency.linearRampToValueAtTime(q, x);
        g.gain.linearRampToValueAtTime(i === N ? 0 : v, x);
      }
    }
    n.start(w + lag);
    n.stop(w + lag + d + 0.05);
    trackNode(n, g);
  }
};
const playSample = (e, w, off) => {
  const b = sampleBuffers[e.id],
    n = audio.createBufferSource(),
    g = audio.createGain(),
    d = e.d - off,
    v = e.gain * (b ? 0.9 : 0.12);
  n.buffer = b || noise;
  n.loop = !b;
  g.gain.setValueAtTime(0, w);
  g.gain.linearRampToValueAtTime(v, w + Math.min(d / 3, b ? 0.05 : 4));
  g.gain.setValueAtTime(v, w + d * 0.8);
  g.gain.linearRampToValueAtTime(0, w + d);
  if (b) n.connect(g);
  else {
    const f = audio.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 500;
    n.connect(f);
    f.connect(g);
  }
  connectOutput(g, 0);
  if (b && off >= b.duration) return;
  n.start(w, b ? off : 0);
  n.stop(w + d + 0.05);
  trackNode(n, g);
};
const planPlayback = (from, only) => {
  const q = [];
  for (const e of only ? [only].flat() : piece.ev) {
    const L = partById(e.lane);
    if (!L || (L.mute && !only) || e.t + e.d <= from) continue;
    const p = (t, f) => {
      if (t >= from) q.push({ t, f });
    };
    if (e.type === 'line' || e.type === 'hold' || e.type === 'sample') {
      const o = Math.max(0, from - e.t);
      q.push({ t: Math.max(from, e.t), f: w => (e.type === 'sample' ? playSample(e, w, o) : playLong(e, L, w, o)) });
    }
    if (e.type === 'chord') {
      const o = Math.max(0, from - e.t);
      for (const m of e.notes)
        if (L.kind === 'keys' || L.kind === 'perc') {
          if (!o)
            q.push({ t: e.t, f: w => playShort(w, m, Math.min(e.d * 1.2, 7), 0.2 / Math.sqrt(e.notes.length), L, 0) });
        } else q.push({ t: Math.max(from, e.t), f: w => playLong(e, L, w, o, m, 1 / Math.sqrt(e.notes.length)) });
    }
    if (e.type === 'cloud')
      for (const [u, v, z] of cloudDots(e)) {
        const t = e.t + u * e.d,
          m = snapToPitches(L.lo + (1 - v) * (L.hi - L.lo), sectionAt(t, e.lane).s);
        p(t, w => playShort(w, m, e.mark === 'dash' ? 0.9 : 0.18 + z * 0.6, 0.05 + z * 0.09, L, z * 1.4 - 0.7, e.mark));
      }
    if (e.type === 'loop') {
      const { z, real } = steadyLoop(e);
      for (const n of Phase.notes(z))
        for (const m of asList(e.notes[n.n]))
          p(e.t + real(n.t), w =>
            playShort(
              w,
              L.kind === 'perc'
                ? linesOf(L) > 1
                  ? LINE_PITCHES[linesOf(L)][lineOfPitch(m, linesOf(L))]
                  : 52 + n.g * 9 + n.n * 4
                : m,
              L.kind === 'perc' ? 0.2 : 0.34,
              n.first ? 0.13 : 0.09,
              L,
              e.groups > 1 ? (n.g / (e.groups - 1) - 0.5) * 1.5 : 0,
            ),
          );
    }
    if (e.type === 'staff') {
      const f = tickTimes(e),
        R = roughLines(e, L),
        sq = sectionOf(e).s,
        pit = q =>
          !R
            ? Notation.midi(q)
            : L.kind === 'perc'
              ? LINE_PITCHES[R][Notation.level(q.st, R)]
              : snapToPitches(
                  L.lo + (L.hi - L.lo) * (R > 1 ? 0.17 + (0.66 * Notation.level(q.st, R)) / (R - 1) : 0.5),
                  sq,
                );
      let t = 0,
        hold = [];
      const N = parsedStaff(e).n,
        V = Notation.loudness(N);
      N.forEach((n, i) => {
        const next = [],
          v = V[i] * 0.24;
        for (const q of n.p) {
          const m = pit(q);
          if (hold.includes(m)) {
            if (n.tie) next.push(m);
            continue;
          }
          let d = n.len;
          for (let j = i; N[j].tie && N[j + 1]?.p.some(z => pit(z) === m); j++) d += N[j + 1].len;
          const vol = v / Math.sqrt(n.p.length),
            len = (f(t + d) - f(t)) * (n.stac ? 0.45 : 1);
          p(e.t + f(t), w => playNote(w, m, len, vol, L));
          if (n.tie) next.push(m);
        }
        hold = next;
        t += n.len;
      });
    }
    if (e.type === 'cell') {
      for (let k = 0; k < 3; k++) {
        const r = seededRandom(piece.seed + e.id + k);
        let t = e.t + r() * 2,
          i = 0;
        while (t < e.t + e.d) {
          const ms = e.notes[/^in order/i.test(e.text) ? i++ % e.notes.length : Math.floor(r() * e.notes.length)],
            d = (0.5 + r() * 1.2) / e.speed;
          for (const m of asList(ms)) p(t, w => playShort(w, m, d * 1.2, 0.09, L, (k - 1) * 0.6));
          t += d * (r() < 0.2 || (/silence/i.test(e.text) && r() < 0.5) ? 3 : 1);
        }
      }
    }
  }
  return q.sort((a, b) => a.t - b.t);
};
const playNext = () => {
  if (audio.state !== 'running') return stopPlaying(); // something else has taken the sound
  const now = playedFrom + audio.currentTime - audioStart;
  while (playQueue.length && playQueue[0].t < now + 0.5) {
    const q = playQueue.shift(),
      w = audioStart + q.t - playedFrom;
    if (w > audio.currentTime - 0.4) q.f(Math.max(w, audio.currentTime + 0.01));
  }
  if (now >= playUntil) stopPlaying();
};
const showPlaying = on => {
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
  $('play').classList.toggle('on', on);
};
/* only: one thing to hear alone, or a list of them. They needn't be in the piece. */
const startPlaying = async (from, only) => {
  stopPlaying();
  const mine = ++playRequest,
    awake = await wakeAudio();
  if (mine !== playRequest) return;
  if (!awake) return showMessage('The sound didn’t start. Try once more');
  if (from >= totalTime() - 0.5) from = 0;
  if (!only && videoOn()) {
    waiting = true;
    showPlaying(true);
    playhead = from;
    movePlayhead();
    await readyVideo(from);
  }
  if (mine !== playRequest) return; // stopped, or started somewhere else, in the meantime
  waiting = false;
  playhead = from;
  playQueue = planPlayback(from, only);
  playedFrom = from;
  hearingOne = !!only;
  audioStart = audio.currentTime + 0.12;
  playUntil = only ? Math.max(...[only].flat().map(e => e.t + e.d)) + 0.4 : totalTime();
  playing = true;
  showPlaying(true);
  playNext();
  if (playing) {
    playTimer = setInterval(playNext, 120);
    followFrame = requestAnimationFrame(followPlayhead);
  }
};
const stopPlaying = () => {
  clearInterval(playTimer);
  cancelAnimationFrame(followFrame);
  playRequest++;
  playing = waiting = false;
  playQueue = [];
  for (const n of liveNodes.slice())
    try {
      n.stop();
    } catch {}
  liveNodes = [];
  showPlaying(false);
  restVideo();
};
const seekTo = t => {
  t = clamp(t, 0, totalTime());
  if (playing || waiting) startPlaying(t);
  else {
    playhead = t;
    movePlayhead();
    followVideo();
  }
};
const followPlayhead = () => {
  if (!playing) return;
  playhead = clamp(playedFrom + audio.currentTime - audioStart, 0, totalTime());
  movePlayhead();
  if (!hearingOne) followVideo();
  const s = $('scroll'),
    x = screenMap.x(playhead) - s.scrollLeft,
    w = visibleWidth();
  if (!dragging && !pinch && (x > w * (viewLevel === 'section' ? 1 : 0.9) || x < 0) && screenMap.W > w + 4)
    showTime(playhead);
  followFrame = requestAnimationFrame(followPlayhead);
};
$('play').onclick = () => (playing || waiting ? stopPlaying() : startPlaying(playhead));
/* Back goes to the start of this section, or to the one before if it has only just begun */
const goTo = t => {
    seekTo(t);
    showTime(t);
  },
  stepSection = d => {
    const a = sectionSpans(),
      { i, t } = sectionAt(playhead),
      n = d > 0 ? i + 1 : playhead > t + 2 ? i : i - 1;
    if (n < a.length) goTo(a[Math.max(0, n)].t);
  };
$('prev').onclick = () => stepSection(-1);
$('next').onclick = () => stepSection(1);
/* After a tap, the space bar goes back to playing and pausing rather than pressing the same button again */
for (const id of ['transport', 'views'])
  $(id).addEventListener('click', e => e.detail && e.target.closest('button')?.blur());
/* Tap the time to type another. It counts on the same clock as the one on show, which starts again after an open section */
const editClock = on => {
  $('clock').hidden = on;
  $('goto').hidden = !on;
};
$('clock').onclick = () => {
  editClock(true);
  $('goto').dataset.from = clockStart(playhead);
  $('goto').value = clockTime(playhead);
  $('goto').focus();
  $('goto').select();
};
$('goto').onblur = () => editClock(false);
$('goto').onkeydown = e => {
  if (e.key !== 'Enter' && e.key !== 'Escape') return;
  const n = e.key === 'Enter' ? parseTime(e.target.value) : 0;
  if (n == null) return showMessage('Type a time such as 1:30');
  if (e.key === 'Enter') goTo(clamp(n + +e.target.dataset.from, 0, totalTime() - 0.01));
  e.target.blur();
};
document.addEventListener('keydown', e => {
  if (atHome || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const m = e.metaKey || e.ctrlKey;
  if ('123'.includes(e.key) && !m) {
    setLevel(LEVELS[e.key - 1]);
  } else if ((e.key === '+' || e.key === '=') && !m) stepLevel(1);
  else if (e.key === '-' && !m) stepLevel(-1);
  else if ((e.key === '[' || e.key === ']') && !m) stepSection(e.key === ']' ? 1 : -1);
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    $('play').click();
  } else if (m && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    e.shiftKey ? stepHistory(redoSteps, undoSteps) : stepHistory(undoSteps, redoSteps);
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected?.k === 'ev') {
    e.preventDefault();
    const rest = document.querySelector('#side [data-e=rest]'); // with a note selected, the note goes and not the whole staff
    rest ? rest.click() : deleteSelected();
  } else if (e.key === 'Escape') {
    if ($('ed') && noteEditor.i >= 0) return deselectNote(); // a note first, and then the staff it's on
    setTool('select');
    selected = null;
    redraw();
    showPanel();
  } else if (m && e.key.toLowerCase() === 'd' && $('dup')) {
    e.preventDefault();
    $('dup').click();
  }
});
