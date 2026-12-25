/* Tap a loop: a rhythm scratch pad for the phone. Tap a rhythm against a click, then hear parts drift apart and meet.
   A loop is a sketch until it's kept in the repo. This tab holds a copy, so a reload doesn't lose it. */
const STEP = 15 / 84, // seconds in a sixteenth note
  /* where the clicks fall, in sixteenths */
  CLICKS = { '3/4': [0, 4, 8], '4/4': [0, 4, 8, 12], '5/4': [0, 4, 8, 12, 16], '6/8': [0, 6], '7/8': [0, 4, 8] },
  COLOURS = ['#378add', '#d85a30', '#1d9e75', '#7f77dd'],
  PITCHES = [
    [293.66, 440, 392],
    [440, 659.26, 587.33],
    [220, 329.63, 293.66],
    [587.33, 880, 783.99],
  ],
  PANS = [-0.6, 0.6, -0.25, 0.25],
  FIRST_DIFFERENCE = [0, -2, 2, -4];

let meter = '4/4',
  measures = 1,
  on = new Set(),
  parts, // {slot, diff, begins, before}. begins is the step its loop started on, and before is what it was playing until then
  view = 'tap', // or 'parts'
  unfold = 'none', // or build, thin
  unfoldAt = 0,
  kept = { name: '', seen: [], hash: '' };
let audio = null,
  running = false,
  startTime = 0,
  nextStep = 0,
  timer = 0,
  heardByHand = null, // a step the player has just tapped, so it isn't played twice
  recent = []; // what was scheduled lately, for drawing in time with the sound

const mod = (x, m) => ((x % m) + m) % m,
  gcd = (a, b) => (b ? gcd(b, a % b) : a);
const measure = () => KeptLoop.METERS[meter],
  loopLength = () => measure() * measures,
  newPart = (slot, diff = FIRST_DIFFERENCE[slot], begins = 0) => ({ slot, diff, begins, before: null }),
  notesInOrder = () => [...on].sort((a, b) => a - b),
  nextLoop = () => (running ? Math.max(0, Math.ceil(nextStep / loopLength()) * loopLength()) : 0);
const say = t => {
  if ($('say').textContent !== t) $('say').textContent = t;
};

/* ---------- what plays when ---------- */
const lineLength = () => (measures === 1 ? 2 * measure() : loopLength()); // how long each line of a changing rhythm lasts
const notesOnLine = step => {
  const all = on.size,
    line = Math.floor((step - unfoldAt) / lineLength());
  if (unfold === 'none' || step < unfoldAt) return all;
  return unfold === 'build' ? Math.min(all, 1 + line) : Math.max(1, all - line);
};
const placeInLoop = (p, step) => {
  if (step >= p.begins) return mod(step - p.begins, loopLength() + p.diff);
  return p.before ? mod(step - p.before.begins, loopLength() + p.before.diff) : -1;
};
/* When every part starts its loop together again */
const meeting = () => {
  const lengths = parts.map(p => loopLength() + p.diff),
    every = lengths.reduce((a, b) => (a * b) / gcd(a, b), 1);
  if (lengths.every(n => n === loopLength()))
    return parts.length > 1 ? 'Everyone plays the same loop.' : 'One part. Add another to hear them drift.';
  const from = Math.ceil(Math.max(...parts.map(p => p.begins)) / loopLength()) * loopLength();
  let meets = false;
  for (let s = from; s < from + every && !meets; s += loopLength())
    meets = parts.every(p => mod(s - p.begins, loopLength() + p.diff) === 0);
  if (!meets) return 'These never all line up, because they came in at different times.';
  const t = Math.round(every * STEP);
  return `Everyone lines up again every ${t < 60 ? t + ' seconds' : t < 3600 ? Math.floor(t / 60) + ' min' + (t % 60 ? ` ${t % 60} s` : '') : 'few hours'}.`;
};

/* ---------- sound ---------- */
const wakeAudio = () => {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // so an iPhone's silent switch doesn't mute it
  } catch {}
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state !== 'running') audio.resume();
};
const soundDelay = () => Math.min(0.3, audio.outputLatency || audio.baseLatency || 0);
const beep = (frequency, t, volume, pan, seconds, type = 'triangle') => {
  const o = audio.createOscillator(),
    g = audio.createGain();
  o.type = type;
  o.frequency.value = frequency;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0008, t + seconds);
  let end = g;
  if (audio.createStereoPanner) {
    end = audio.createStereoPanner();
    end.pan.value = pan;
    g.connect(end);
  }
  o.connect(g);
  end.connect(audio.destination);
  o.start(t);
  o.stop(t + seconds + 0.02);
};
const playNote = (slot, s, t, volume) => beep(PITCHES[slot][notesInOrder().indexOf(s) % 3], t, volume, PANS[slot], 0.4);
const schedule = () => {
  const until = audio.currentTime + 0.12;
  for (; startTime + nextStep * STEP < until; nextStep++) {
    const t = Math.max(audio.currentTime, startTime + nextStep * STEP),
      beat = mod(nextStep, measure()),
      playing = new Map();
    if (CLICKS[meter].includes(beat))
      beep(beat ? 1100 : 1700, t, view === 'tap' ? (beat ? 0.06 : 0.1) : 0.03, 0, 0.05, 'square');
    if (nextStep >= 0) {
      const ranked = on.size ? Phase.order([...on]) : [];
      for (const p of parts) {
        const s = placeInLoop(p, nextStep);
        if (!s || p.line === undefined || nextStep === unfoldAt) p.line = notesOnLine(nextStep);
        const sounding = view === 'tap' ? ranked : ranked.slice(0, p.line);
        playing.set(p, { s, sounding });
        if (s >= 0 && sounding.includes(s) && !(p === parts[0] && nextStep === heardByHand))
          playNote(p.slot, s, t, p.slot ? 0.13 : 0.18);
      }
    }
    recent.push({ t, step: nextStep, playing, line: notesOnLine(nextStep) });
    if (recent.length > 40) recent.shift();
  }
};
const run = countIn => {
  wakeAudio();
  running = true;
  nextStep = countIn ? -measure() : 0;
  startTime = audio.currentTime + 0.1 - nextStep * STEP;
  recent = [];
  heardByHand = null;
  unfoldAt = 0;
  for (const p of parts) Object.assign(p, { begins: 0, before: null, line: undefined });
  clearInterval(timer);
  timer = setInterval(schedule, 30);
  schedule();
  draw();
  requestAnimationFrame(follow);
};
const halt = () => {
  running = false;
  clearInterval(timer);
  draw();
};

/* ---------- drawing ---------- */
const difference = d => (d ? `${Math.abs(d)}/16 ${d < 0 ? 'shorter' : 'longer'}` : 'same length');
const drawPart = p => {
  const box = document.createElement('div'),
    tapping = view === 'tap',
    cells = document.createElement('div'),
    longest = loopLength() + Math.max(...parts.map(q => q.diff));
  box.className = 'part';
  box.style.setProperty('--c', COLOURS[p.slot]);
  cells.className = tapping ? 'grid' : 'strip';
  if (tapping) cells.style.gridTemplateColumns = `repeat(${measure() / 2},minmax(0,1fr))`;
  else {
    cells.setAttribute('role', 'img');
    cells.setAttribute('aria-label', `Part ${p.slot + 1}, ${difference(p.diff)}`);
  }
  for (let s = 0; s < loopLength() + p.diff; s++) {
    const c = document.createElement(tapping ? 'button' : 'span');
    if (tapping) {
      c.setAttribute('aria-label', `Measure ${Math.floor(s / measure()) + 1}, sixteenth note ${(s % measure()) + 1}`);
      c.setAttribute('aria-pressed', on.has(s));
      c.onclick = () => {
        on.has(s) ? on.delete(s) : on.add(s);
        changed();
      };
    } else c.style.flex = `0 0 calc((100% - ${longest - 1}px) / ${longest})`;
    c.dataset.plain = tapping && s % 2 === 0 ? 'eighth ' : '';
    c.className = c.dataset.plain + (on.has(s) ? 'on' : '');
    cells.append(c);
  }
  box.append(cells);
  p.cells = cells;
  p.drawn = '';
  if (!tapping && p !== parts[0]) {
    const row = document.createElement('div'),
      label = document.createElement('span');
    row.className = 'controls';
    label.textContent = difference(p.diff);
    row.append(label);
    for (const [name, f] of [
      ['Shorter', () => lengthen(p, -1)],
      ['Longer', () => lengthen(p, 1)],
      ['Remove', () => remove(p)],
    ]) {
      const b = document.createElement('button');
      b.textContent = name;
      b.setAttribute('aria-label', `${name}, part ${p.slot + 1}`);
      b.onclick = f;
      row.append(b);
    }
    box.append(row);
  }
  return box;
};
const draw = () => {
  const tapping = view === 'tap',
    fresh = tapping && !running && !on.size;
  $('parts').replaceChildren(...(tapping ? parts.slice(0, 1) : parts).map(drawPart));
  const show = (id, v) => ($(id).hidden = !v);
  show('meters', tapping && !running);
  show('lengths', tapping && !running);
  show('pad', tapping);
  show('next', tapping && on.size > 0);
  show('change', !tapping);
  show('add', !tapping && parts.length < 4);
  show('run', !tapping);
  show('back', !fresh);
  show('retap', !tapping);
  show('kept', fresh);
  for (const b of $('meters').children) b.setAttribute('aria-pressed', b.textContent === meter);
  for (const b of $('lengths').children) b.setAttribute('aria-pressed', +b.dataset.n === measures);
  $('stop').textContent = running ? 'Stop' : 'Play';
  if (!running) $('pad').textContent = 'Start';
  const same = isKept();
  $('keep').textContent = same ? 'Kept' : 'Keep';
  $('keep').disabled = same;
};
/* Runs with the screen, and lights up what's sounding now */
let shownLine = '';
const follow = () => {
  if (!running) return;
  const t = audio.currentTime - soundDelay(),
    now = recent.findLast(q => q.t <= t);
  if (now && now.step < 0) $('pad').textContent = CLICKS[meter].filter(c => c <= mod(now.step, measure())).length;
  else if (now) {
    if (view === 'tap') $('pad').textContent = 'Tap';
    for (const [p, { s, sounding }] of now.playing) {
      const key = s + ':' + sounding;
      if (!p.cells || p.drawn === key) continue;
      p.drawn = key;
      [...p.cells.children].forEach((c, i) => {
        c.className =
          c.dataset.plain + (on.has(i) ? (sounding.includes(i) ? 'on' : 'resting') : '') + (i === s ? ' now' : '');
      });
    }
    if (view === 'parts' && unfold !== 'none' && now.step >= unfoldAt && shownLine !== unfold + now.line) {
      shownLine = unfold + now.line;
      const every = lineLength() / measure() === 4 ? 'four' : 'two';
      if (unfold === 'build')
        say(
          now.line < on.size ? `Every ${every} measures, one rest becomes a note.` : 'The whole rhythm. ' + meeting(),
        );
      else say(now.line > 1 ? `Every ${every} measures, one note becomes a rest.` : 'Down to one note.');
    }
  }
  requestAnimationFrame(follow);
};

/* ---------- changing things ---------- */
const changed = () => {
  draw();
  writeTabCopy();
};
const soon = () => say((running && measures > 1 ? 'It changes when blue comes round again. ' : '') + meeting());
const lengthen = (p, by) => {
  const diff = clamp(p.diff + by, 2 - loopLength(), loopLength());
  if (diff === p.diff) return say('That is as far as it goes.');
  p.before = { diff: p.diff, begins: p.begins };
  p.diff = diff;
  p.begins = nextLoop();
  changed();
  soon();
};
const remove = p => {
  parts = parts.filter(q => q !== p);
  changed();
  say(meeting());
};
const addPart = () => {
  const slot = [1, 2, 3].find(n => !parts.some(p => p.slot === n));
  if (!slot) return;
  parts.push(newPart(slot, undefined, nextLoop()));
  parts.sort((a, b) => a.slot - b.slot);
  changed();
  soon();
};
const setUnfold = how => {
  unfold = how;
  if (!running) run(false);
  unfoldAt = nextLoop();
  shownLine = '';
  if (how === 'build')
    for (const p of parts) {
      if (nextStep > p.begins) p.before = { diff: p.diff, begins: p.begins };
      p.begins = unfoldAt; // everyone starts together, on one note
    }
  changed();
  say(
    how === 'build'
      ? 'When blue comes round, everyone starts together on one note.'
      : 'When blue comes round, notes start to drop away.',
  );
};
const tap = () => {
  if (!running) {
    run(true);
    return say(`Listen for ${CLICKS[meter].length} clicks, then tap your rhythm.`);
  }
  const step = Math.round((audio.currentTime - soundDelay() - startTime) / STEP);
  if (step < 0) return;
  on.add(step % loopLength());
  if (step >= nextStep) heardByHand = step;
  playNote(0, step % loopLength(), audio.currentTime, 0.2);
  say('It repeats what you tap. Tap a box to fix a note, or press Next.');
  changed();
  $('pad').classList.add('hit');
  setTimeout(() => $('pad').classList.remove('hit'), 80);
};
const startAgain = () => {
  running = false;
  clearInterval(timer);
  on.clear();
  parts = [newPart(0)];
  view = 'tap';
  unfold = 'none';
  kept = { name: '', seen: [], hash: '' };
  say('Pick a time signature and a length, then tap Start.');
  changed();
  listKept();
};
const resize = () => {
  on = new Set([...on].filter(s => s < loopLength()));
  changed();
};

/* ---------- keeping ---------- */
const toKeep = name => ({
  v: KeptLoop.VERSION,
  name,
  meter,
  steps: loopLength(),
  on: notesInOrder(),
  parts: parts.map(p => p.diff),
  unfold,
});
const isKept = () => !!kept.name && on.size > 0 && Repo.hash(KeptLoop.text(toKeep(kept.name))) === kept.hash;
const writeTabCopy = () =>
  stored(sessionStorage, 'tap', on.size ? JSON.stringify({ loop: toKeep(kept.name || 'Sketch'), kept, view }) : null);
/* a loop kept in another repo is a sketch here */
const openLoop = (q, from = { name: '', seen: [], hash: '' }, where = 'parts') => {
  meter = q.meter;
  measures = q.steps / KeptLoop.METERS[q.meter];
  on = new Set(q.on);
  parts = q.parts.map((d, i) => newPart(i, d));
  unfold = q.unfold;
  kept = from.name && (from.repo || HOME_REPO) !== REPO ? { name: '', seen: [], hash: '' } : from;
  view = where;
  changed();
  say(
    where === 'parts' ? `${from.name ? from.name + '. ' : ''}${meeting()}` : 'Press Next, or tap Start to add to it.',
  );
};
const listKept = async () => {
  const line = h => ($('list').innerHTML = `<li><p>${h}</p></li>`);
  if (!$('list').children.length) line('Asking GitHub');
  try {
    $('where').innerHTML =
      `In ${esc(REPO)}. ${connectLink('w-change', githubToken() || REPO !== HOME_REPO ? 'Change' : 'Connect to GitHub', '')}`;
    await refreshRepoInfo();
    const names = (await github.loops()).sort();
    if (!names.length) return line("None yet. When you like one, press Keep and it's saved in your repo.");
    $('list').innerHTML = names
      .map(n => `<li><button data-loop="${esc(n)}">${esc(n.replace(/-/g, ' '))}</button></li>`)
      .join('');
  } catch (e) {
    line(esc(e.status ? e.message : "GitHub can't be reached. You can still tap."));
  }
};
const openKept = async file => {
  try {
    const text = await github.readLoop(file),
      q = JSON.parse(text),
      wrong = KeptLoop.problems(q);
    if (wrong.length) throw Error(wrong[0]);
    openLoop(q, { name: q.name, seen: [Repo.hash(text)], hash: Repo.hash(text), repo: REPO });
  } catch (e) {
    say("That loop won't open. " + (e.message || ''));
  }
};
const showKeep = () => {
  const box = $('keep-box'),
    ready = !!githubToken();
  box.innerHTML =
    `<b>Keep this loop</b><p>${on.size} note${on.size > 1 ? 's' : ''} in ${meter}, ${parts.length} part${parts.length > 1 ? 's' : ''}${{ none: '', build: ', filling in', thin: ', emptying' }[unfold]}. It's saved in ${esc(REPO)}, and ${whoCanSee()}. In the sketchpad, a loop's panel can load it.</p>` +
    (ready
      ? `<form id="k-form"><label for="k-name">Name</label><input id="k-name" autocomplete="off" maxlength="50" value="${esc(kept.name)}"><p id="k-say" role="alert"></p><div class="acts"><button type="button" id="k-no">Cancel</button><button class="go">Keep</button></div></form>`
      : `<p>Connect to GitHub once, and keeping takes one tap. This loop will still be here.</p>${connectLink('r-token', 'Connect to GitHub')}<p id="k-say" role="alert"></p><div class="acts"><button type="button" id="k-no">Not now</button></div>`);
  const tell = t => ($('k-say').textContent = t);
  $('k-no').onclick = () => $('keeping').close();
  if (ready)
    $('k-form').onsubmit = async e => {
      e.preventDefault();
      const name = $('k-name').value.trim();
      if (!name) return tell('Give it a name first.');
      const go = e.target.querySelector('.go'),
        text = KeptLoop.text(toKeep(name)),
        file = Repo.slug(name),
        own = Repo.slug(kept.name || '') === file && kept.name;
      go.disabled = true;
      tell('');
      try {
        const q = await github.keepLoop(
          file,
          text,
          `${own ? 'Update' : 'Keep'} the loop ${name}`,
          own ? kept.seen : [],
        );
        if (q.conflict)
          return tell(
            own
              ? 'Someone has changed this loop since you opened it. Give yours another name.'
              : "There's already a loop with that name. Choose another.",
          );
        kept = {
          name,
          seen: [...(own ? kept.seen : []), Repo.hash(text)].slice(-20),
          hash: Repo.hash(text),
          repo: REPO,
        };
        $('keeping').close();
        say(`Kept as ${name}.`);
        changed();
      } catch (e) {
        if (e.status === 401) {
          stored(localStorage, 'token', null);
          showKeep();
        }
        tell(e.status ? e.message : "GitHub can't be reached. Nothing was kept.");
      } finally {
        go.disabled = false;
      }
    };
  if (!$('keeping').open) $('keeping').showModal();
};

/* ---------- starting ---------- */
for (const m of Object.keys(CLICKS)) {
  const b = document.createElement('button');
  b.textContent = m;
  b.onclick = () => {
    meter = m;
    resize();
  };
  $('meters').append(b);
}
for (const n of [1, 2, 4]) {
  const b = document.createElement('button');
  b.textContent = n + (n > 1 ? ' measures' : ' measure');
  b.dataset.n = n;
  b.onclick = () => {
    measures = n;
    resize();
  };
  $('lengths').append(b);
}
$('pad').addEventListener('pointerdown', e => {
  e.preventDefault();
  tap();
});
$('pad').addEventListener('keydown', e => {
  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
    e.preventDefault();
    tap();
  }
});
$('next').onclick = () => {
  view = 'parts';
  if (!running) run(false);
  parts.length < 2 ? addPart() : (changed(), soon());
};
$('retap').onclick = () => {
  view = 'tap';
  unfold = 'none';
  changed();
  say('Tap to add notes, or tap a box to change one.');
};
$('add').onclick = addPart;
$('fill').onclick = () => setUnfold('build');
$('empty').onclick = () => setUnfold('thin');
$('stop').onclick = () => {
  if (running) return halt();
  run(false);
  say(meeting());
};
$('again').onclick = startAgain;
$('keep').onclick = showKeep;
$('list').onclick = e => {
  const n = e.target.closest('[data-loop]')?.dataset.loop;
  if (n) openKept(n);
};
document.addEventListener('visibilitychange', () => document.hidden && running && halt());
parts = [newPart(0)];
const asked = /^#([a-z0-9-]+)$/.exec(location.hash)?.[1]; // a link from the sketchpad's first screen
if (asked) {
  history.replaceState(null, '', location.pathname);
  startAgain();
  openKept(asked);
} else
  try {
    const w = JSON.parse(stored(sessionStorage, 'tap'));
    if (!w || KeptLoop.problems(w.loop).length) throw 0;
    openLoop(w.loop, w.kept, w.view);
  } catch {
    startAgain();
  }
