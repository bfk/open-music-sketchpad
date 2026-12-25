/* Phase processes: rhythms that slip in and out of sync.
   Pure functions, no DOM. Works as a browser global (Phase) and in Node. */
(function (root) {
  /* k onsets spread as evenly as possible over n steps, starting on step 0 */
  const euclid = (k, n) => Array.from({ length: k }, (_, i) => Math.floor((i * n) / k));

  const stepSec = e => 30 / e.bpm; // one step is an eighth note. The app passes in the speed and bends the result to the score's pulse

  /* Length of group g's loop, in steps */
  const loopLen = (e, g) => (e.mode === 'length' ? Math.max(1, e.lens[g] ?? e.steps + g) : e.steps);

  /* Start of group g's loop number c, in shared steps */
  const loopStart = (e, g, c) => (e.mode === 'shift' ? c * e.steps + g * Math.floor(c / e.every) : c * loopLen(e, g));

  /* How far group g's loop is from group 0's at time t: 0 together, 0.5 opposite */
  const offset = (e, g, t) => {
    const s = t / stepSec(e);
    let f;
    if (e.mode === 'length') f = s / loopLen(e, g) - s / loopLen(e, 0);
    else {
      const period = e.every * e.steps + g; // steps per slip, for this group
      f = (g * Math.floor(s / period + 1e-9)) / e.steps;
    }
    f = ((f % 1) + 1) % 1;
    return Math.min(f, 1 - f);
  };

  /* Seconds, from 0 to limit, at which every group starts its loop together */
  const meetings = (e, limit = e.d) => {
    const st = stepSec(e),
      out = [];
    if (e.groups < 2) return [0];
    const max = limit / st + 0.01,
      sets = [];
    let was = false;
    for (let g = 1; g < e.groups; g++) {
      const q = new Set();
      for (let c = 0, s = 0; s <= max; s = loopStart(e, g, ++c)) q.add(s);
      sets.push(q);
    }
    for (let c = 0, s = 0; s <= max; s = loopStart(e, 0, ++c)) {
      const now = sets.every(q => q.has(s));
      if (now && !was) out.push(s * st); // only when they come back together, not every loop spent together
      was = now && e.mode === 'shift';
    }
    return out;
  };

  /* Order in which onsets appear: the first stays longest, the rest fill the biggest gaps */
  const order = on => {
    const left = [...on].sort((a, b) => a - b),
      got = left.splice(0, 1);
    while (left.length) {
      let best = 0,
        bd = -1;
      left.forEach((x, i) => {
        const d = Math.min(...got.map(y => Math.abs(x - y)));
        if (d > bd) {
          bd = d;
          best = i;
        }
      });
      got.push(...left.splice(best, 1));
    }
    return got;
  };

  /* Filling in or emptying a rhythm, as lines to play in turn. Each line is a list of steps with a note.
     on: the lines; times: how often to play each one; middle: how often to play the last line before going back up (arch only).
     Null when the whole rhythm plays throughout, or when there isn't time for two lines. */
  const lines = e => {
    if (!e.unfold || e.unfold === 'none' || e.on.length < 2) return null;
    const rank = order(e.on),
      n = rank.length,
      longest = Math.max(
        ...Array.from({ length: e.groups }, (_, g) => (e.mode === 'shift' ? e.steps + g / e.every : loopLen(e, g))),
      ),
      loops = Math.floor(e.d / (longest * stepSec(e)) + 1e-6),
      arch = e.unfold === 'arch',
      count = Math.min(n, arch ? Math.floor((loops + 1) / 2) : loops);
    if (count < 2) return null;
    const on = Array.from({ length: count }, (_, i) =>
      rank.slice(0, Math.round(1 + ((n - 1) * i) / (count - 1))).sort((a, b) => a - b),
    );
    if (e.unfold === 'thin') on.reverse();
    const times = Math.max(1, Math.floor(arch ? loops / (2 * count - 1) : (loops * 0.75) / (count - 1)));
    return { on, times, middle: arch ? loops - 2 * times * (count - 1) : 0, each: count === n };
  };
  /* Which line is played the cth time through, counting from 0 */
  const lineAt = (q, c) => {
    const last = q.on.length - 1,
      down = Math.min(last, Math.floor(c / q.times));
    if (!q.middle || down < last) return down;
    const back = c - last * q.times - q.middle;
    return back < 0 ? last : Math.max(0, last - 1 - Math.floor(back / q.times));
  };

  /* Every note: {t seconds from the start, g group, n index into e.notes, first} */
  const notes = e => {
    const st = stepSec(e),
      stages = lines(e),
      sorted = [...e.on].sort((a, b) => a - b),
      out = [];
    for (let g = 0; g < e.groups; g++) {
      const L = loopLen(e, g);
      for (let c = 0; c < 4000; c++) {
        const s0 = loopStart(e, g, c);
        if (s0 * st >= e.d) break;
        const now = stages ? stages.on[lineAt(stages, c)] : sorted;
        sorted.forEach((p, i) => {
          if (p >= L) return;
          const t = (s0 + p) * st;
          if (t >= e.d - 1e-6) return;
          if (now.includes(p)) out.push({ t, g, n: i % e.notes.length, first: i === 0 });
        });
      }
    }
    return out.sort((a, b) => a.t - b.t);
  };

  /* What to tell the players, in plain words */
  const often = n => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`),
    eighths = n => `${n} eighth ${n > 1 ? 'notes' : 'note'}`;
  const words = e => {
    const o = [];
    for (let g = 0; g < e.groups; g++) {
      const L = loopLen(e, g),
        who = e.groups > 1 ? `Group ${g + 1}: ` : 'Everyone: ';
      o.push(
        who +
          (e.mode === 'length' && L > e.steps
            ? `rest for ${eighths(L - e.steps)} at the end of each time through, so your loop is ${L} long.`
            : e.mode === 'length' && L < e.steps
              ? `leave off the last ${L < e.steps - 1 ? eighths(e.steps - L) : 'eighth note'}, so your loop is ${L} long.`
              : e.mode === 'shift' && g
                ? `after ${e.every > 1 ? `every ${e.every} times` : 'each time'} through, wait for ${g} extra ${g > 1 ? 'eighth notes' : 'eighth note'}.`
                : 'repeat with no gap.'),
      );
    }
    const q = lines(e);
    if (!q) return o;
    const build = e.unfold !== 'thin',
      arch = e.unfold === 'arch',
      change = q.each
        ? build
          ? 'one rest into a note'
          : 'one note into a rest'
        : build
          ? 'some rests into notes'
          : 'some notes into rests',
      move = {
        free: `Move ${arch ? 'down the lines, then back up,' : 'to the next line'} when you like, but stay within one line of the players next to you.`,
        cue: `Go to the next line each time the conductor signals.${arch ? ' After the last line, go back up.' : ''}`,
      }[e.next];
    o.push(
      `${{ build: 'Fill in the rhythm', thin: 'Empty the rhythm', arch: 'Fill in the rhythm, then empty it' }[e.unfold]}. ` +
        (move ||
          (arch
            ? `Play each line ${often(q.times)}${q.middle === q.times ? '' : ` and the last line ${often(q.middle)}`}, then go back up the same way. Stay on line 1 to the end.`
            : `Play each line ${often(q.times)}, then go to the next.`)) +
        ` ${arch ? 'Going down, each' : 'Each'} line turns ${change}. Keep counting through the rests.`,
    );
    return o;
  };

  const api = { euclid, stepSec, loopLen, loopStart, offset, meetings, order, lines, lineAt, often, notes, words };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Phase = api;
})(typeof self !== 'undefined' ? self : this);
