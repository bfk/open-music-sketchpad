/* Editing written notes by where they fall. Pure functions, no DOM.
   A passage is always full: whatever isn't a note is a rest. Changing one note leaves the others where they are, unless you ask otherwise.
   Notes are as Notation.parse gives them, and mt is Notation.meter's. Each edit returns {notes, i}: the new list, and which one to select. */
(function (root) {
  const SIZES = [96, 48, 24, 12, 6, 3];
  const length = n => n.reduce((a, q) => a + q.len, 0);
  const starts = n => {
    let t = 0;
    return n.map(q => ((t += q.len), t - q.len));
  };
  /* a rest with nothing written on it, which can be split and joined freely */
  const isSpace = q => !q.p.length && !q.trip && !q.fer && !q.text && !q.dyn && !q.h0 && !q.h1 && !q.s0 && !q.s1;

  /* rests from one tick to another, broken where a reader would expect: at barlines, then on the beat */
  const rests = (from, to, mt) => {
    const out = [];
    let t = from;
    while (t < to) {
      const at = t % mt.bar,
        room = Math.min(to - t, mt.bar - at),
        len = room === mt.bar ? room : SIZES.find(s => s <= room && at % s === 0) || SIZES.find(s => s <= room) || room;
      out.push({ p: [], len });
      t += len;
    }
    return out;
  };
  /* a triplet, as the first and last of its three */
  const triplet = (n, i) => {
    if (!n[i]?.trip) return null;
    let a = i;
    while (a > 0 && n[a].trip !== 1) a--;
    let b = a;
    while (n[b + 1]?.trip === 2) b++;
    return [a, b];
  };

  /* Put some notes at a place, over whatever is there. A note reached into from the left is shortened, and one reached into from the right goes,
     with a rest in what's left of its time. A triplet goes as a whole. covered counts the notes that went, not counting any from own. */
  const put = (n, t, add, mt, own = []) => {
    const end = t + length(add),
      at = starts(n),
      before = [],
      after = [];
    let covered = 0,
      a = 0, // where what's kept before it ends
      b = Math.max(end, length(n)); // and where what's kept after it starts
    for (let k = 0; k < n.length; k++) {
      const g = triplet(n, k) || [k, k],
        from = at[g[0]],
        to = at[g[1]] + n[g[1]].len,
        these = n.slice(g[0], g[1] + 1);
      k = g[1];
      if (to <= t) {
        before.push(...these);
        a = to;
      } else if (from >= end) {
        if (!after.length) b = from;
        after.push(...these);
      } else if (from < t && !n[k].trip && !isSpace(n[k])) {
        const { tie, ...q } = n[k];
        before.push({ ...q, len: t - from });
        a = t;
      } else covered += these.filter(q => q.p.length && !own.includes(q)).length;
    }
    // join the space either side into as few rests as will do
    while (before.length && isSpace(before.at(-1))) a -= before.pop().len;
    while (after.length && isSpace(after[0])) b += after.shift().len;
    const left = rests(a, t, mt),
      right = after.length || b > end ? rests(end, b, mt) : [];
    if (left.length && before.at(-1)?.tie) before[before.length - 1] = { ...before.at(-1), tie: false };
    return { notes: [...before, ...left, ...add, ...right, ...after], i: before.length + left.length, covered };
  };

  /* How finely a note of some length can be placed: on its own kind of note, up to the beat. The dot doesn't count, except where beats are dotted. */
  const grid = (len, mt) =>
    len >= 36 && mt.beats[0] === 36 ? 36 : Math.min(24, [72, 36, 18].includes(len) ? len / 1.5 : len);
  /* What a tap at a tick means: {i} for the note there, or {t, len} for a place in a rest where a note of this length can go.
     It never lands on a note, and is cut short to fit before the next one. In a triplet, a rest is a place already. */
  const find = (n, tick, len, mt) => {
    const at = starts(n),
      k = n.findIndex((q, i) => tick >= at[i] && tick < at[i] + q.len);
    if (k >= 0 && (n[k].p.length || n[k].trip || !isSpace(n[k]))) return { i: k };
    const end = length(n);
    let a = k < 0 ? end : at[k],
      b = Infinity;
    for (let j = k < 0 ? n.length - 1 : k - 1; j >= 0 && isSpace(n[j]); j--) a = at[j];
    for (let j = k; j >= 0 && j < n.length; j++)
      if (!isSpace(n[j])) {
        b = at[j];
        break;
      }
    const step = grid(len, mt),
      bar = Math.floor(tick / mt.bar) * mt.bar,
      t = Math.max(a, bar + Math.floor((tick - bar) / step) * step);
    return { t, len: Math.min(len, b - t) };
  };

  /* a note's length, with what comes after staying put */
  const resize = (n, i, len, mt) => put(n, starts(n)[i], [{ ...n[i], len }], mt, [n[i]]);
  /* silence where a note was, the same length */
  const silence = (n, i) => {
    const { len, trip } = n[i];
    const notes = n.map((q, j) =>
      j === i ? { p: [], len, ...(trip ? { trip } : {}) } : j === i - 1 && q.tie ? { ...q, tie: false } : q,
    );
    return { notes, i };
  };
  /* a note's place emptied, and joined to the rests around it */
  const vacate = (n, i, mt) => {
    const { notes } = silence(n, i);
    if (!isSpace(notes[i])) return notes;
    let a = i,
      b = i;
    while (a > 0 && isSpace(notes[a - 1])) a--;
    while (b < notes.length - 1 && isSpace(notes[b + 1])) b++;
    const from = starts(notes)[a];
    return [...notes.slice(0, a), ...rests(from, from + length(notes.slice(a, b + 1)), mt), ...notes.slice(b + 1)];
  };
  /* take a note's time out, so that everything after it comes earlier. A triplet goes as a whole. */
  const closeUp = (n, i) => {
    const [a, b] = triplet(n, i) || [i, i],
      notes = n.filter((_, j) => j < a || j > b);
    return { notes, i: Math.min(a, notes.length - 1) };
  };
  /* a rest before a note, so that it and everything after it comes later */
  const makeRoom = (n, i, len) => {
    const [a] = triplet(n, i) || [i];
    return { notes: [...n.slice(0, a), { p: [], len }, ...n.slice(a)], i: a };
  };
  /* A note into the first of a triplet of the same kind of note, with rests for the other two, or a triplet back to its first note.
     Null where it would cross a barline. */
  const turnTriplet = (n, i, len, mt) => {
    const g = triplet(n, i);
    if (g) {
      const { trip, ...q } = n[g[0]];
      return put(n, starts(n)[g[0]], [{ ...q, len }], mt, n.slice(g[0], g[1] + 1));
    }
    const t = starts(n)[i];
    if ((t % mt.bar) + len * 2 > mt.bar) return null;
    const one = (len * 2) / 3;
    return put(
      n,
      t,
      [
        { ...n[i], len: one, trip: 1, tie: false },
        { p: [], len: one, trip: 2 },
        { p: [], len: one, trip: 2 },
      ],
      mt,
      [n[i]],
    );
  };
  /* all three notes of a triplet to another kind of note */
  const resizeTriplet = (n, i, len, mt) => {
    const [a, b] = triplet(n, i),
      t = starts(n)[a],
      these = n.slice(a, b + 1);
    if ((t % mt.bar) + len * 2 > mt.bar) return null;
    const q = put(
      n,
      t,
      these.map(z => ({ ...z, len: (len * 2) / 3 })),
      mt,
      these,
    );
    return { ...q, i: q.i + i - a };
  };

  const api = {
    starts,
    length,
    isSpace,
    rests,
    triplet,
    put,
    grid,
    find,
    resize,
    silence,
    vacate,
    closeUp,
    makeRoom,
    turnTriplet,
    resizeTriplet,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Places = api;
})(typeof self !== 'undefined' ? self : this);
