/* Builds material from the composer's own motif. Pure functions, no DOM.
   It never invents a motif. It moves one into a section's pitches, works it in one of two styles, throws away what doesn't sing, and offers what's left.
   Pitches are counted as steps of the section's field from its home note: 0 is home, 1 the next note up, and so on through the octaves. */
(function (root) {
  const N = typeof module !== 'undefined' && module.exports ? require('./notation.js') : root.Notation;
  const mod = (a, n) => ((a % n) + n) % n;
  const LONGEST = 16; // notes. More than that is a tune already

  /* The motif's text to notes: {m: pitch or null for a rest, len in ticks}. A chord counts as its top note, and ties are joined.
     Rests are part of it, at the start too, apart from whole empty measures before it begins. */
  const read = q => {
    const M = N.meter(q?.meter || '4/4') || N.meter('4/4'),
      out = [];
    let tied = false;
    const src = N.parse(q?.abc, M.bar);
    for (const n of src) {
      const top = n.p.at(-1),
        m = top ? N.midi(top) : null;
      if (tied && out.at(-1).m === m) {
        if (n.trip || out.at(-1).trip) out.knot = true;
        out.at(-1).len += n.len;
      } else out.push({ m, len: n.len, ...(n.trip ? { trip: n.trip } : {}) });
      tied = !!n.tie;
    }
    let first = out.findIndex(n => n.m !== null);
    while (out[first]?.trip === 2) first--; // a triplet can start with a rest
    const wait = out.splice(0, Math.max(0, first)).reduce((a, n) => a + n.len, 0) % M.bar;
    if (wait) out.unshift({ m: null, len: wait });
    out.bad = src.bad;
    return out;
  };
  /* What's wrong with a motif, in words, or nothing */
  const problem = q => {
    const a = read(q),
      sung = a.filter(n => n.m !== null);
    if (a.bad.length) return `A motif can't use ${a.bad.join(' ')}`;
    if (a.knot) return 'A motif can’t tie into or out of a triplet';
    const trips = a.filter(n => n.trip);
    if (trips.some((n, i) => (i % 3 ? n.trip !== 2 || n.len !== trips[i - 1].len : n.trip !== 1)) || trips.length % 3)
      return 'A triplet needs three equal notes or rests';
    if (sung.length < 2) return 'A motif needs at least two notes';
    if (sung.length > LONGEST) return `Keep a motif to ${LONGEST} notes or fewer`;
    return '';
  };

  /* A section's pitches as distances above home */
  const field = (pcs, home) => [...new Set([0, ...pcs.map(p => mod(p - home, 12))])].sort((a, b) => a - b);
  const pitch = (F, home, k) => home + 12 * Math.floor(k / F.length) + F[mod(k, F.length)];

  /* The motif as steps of another field. Notes the field has stay as they are. Otherwise, in seven-note modes the third stays a third and so on,
     and in smaller fields a note goes to the nearest one there is. Two different notes in a row never become the same one. */
  const DEGREE = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
  const fit = (q, F) => {
    let was = null;
    const out = read(q).map(({ m, ...n0 }) => {
      if (m === null) return { k: null, ...n0 };
      const x = m - q.home,
        r = mod(x, 12),
        n = F.length;
      let i = F.indexOf(r);
      if (i < 0)
        i =
          n === 7
            ? DEGREE[r]
            : [...F, 12].reduce((b, f, j) => (Math.abs(f - r) < Math.abs([...F, 12][b] - r) ? j : b), 0);
      let k = Math.floor(x / 12) * n + i;
      if (was && was.m !== m && (m > was.m ? k <= was.k : k >= was.k)) k = was.k + Math.sign(m - was.m);
      was = { m, k };
      return { k, ...n0 };
    });
    // count from the home note the motif itself touches, or the nearest one if it never does
    const ks = out.filter(n => n.k !== null).map(n => n.k),
      n = F.length,
      base = ks.find(k => mod(k, n) === 0) ?? n * Math.round(ks.reduce((a, b) => a + b, 0) / ks.length / n);
    return out.map(q => ({ ...q, k: q.k === null ? null : q.k - base }));
  };

  /* ---------- working a motif ---------- */
  const length = g => g.reduce((a, n) => a + n.len, 0),
    sung = g => g.filter(n => n.k !== null),
    move = (g, d) => g.map(n => ({ ...n, k: n.k === null ? null : n.k + d })),
    invert = g => {
      const a = sung(g)[0].k;
      return g.map(n => ({ ...n, k: n.k === null ? null : 2 * a - n.k }));
    },
    /* a triplet is never split: these work on whole notes and whole triplets */
    units = g => g.reduce((a, n) => (n.trip === 2 && a.length ? a.at(-1).push(n) : a.push([n]), a), []),
    head = (g, q) => {
      let c = 0;
      return units(g)
        .filter(u => {
          const on = c < q;
          c += sung(u).length;
          return on;
        })
        .flat();
    },
    /* the end of a motif, still falling where it did against the beat: a short note before a long one stays before it */
    tail = (g, q, unit) => {
      let c = sung(g).length;
      const o = units(g)
          .filter(u => {
            const on = c <= q;
            c -= sung(u).length;
            return on || c < q;
          })
          .flat(),
        early = mod(length(g) - length(o), unit);
      return early ? [{ k: null, len: early }, ...o] : o;
    },
    /* everything three eighths long, rests too, so that it runs across the beat */
    threes = g => g.map(n => ({ k: n.k, len: 36 })),
    /* the same rhythm and rests, walking by step instead: how a rhythm is known without its tune */
    walk = (g, d) => {
      let k = sung(g)[0].k - d;
      return g.map(n => ({ ...n, k: n.k === null ? null : (k += d) }));
    },
    bend = (g, d) => {
      const i = g.findLastIndex(n => n.k !== null);
      return g.map((n, j) => (j === i ? { ...n, k: n.k + d } : n));
    };
  /* Fill up to the next multiple of unit: with silence if the motif has rests in it, or else by holding the last note */
  const pad = (g, unit, airy = g.some(n => n.k === null)) => {
    const over = mod(length(g), unit),
      more = unit - over;
    if (!over) return g;
    if ((airy && g.at(-1).k !== null) || g.at(-1).trip) return [...g, { k: null, len: more }];
    return [...g.slice(0, -1), { ...g.at(-1), len: g.at(-1).len + more }];
  };
  const cut = (g, len) => {
    const o = [];
    let t = 0;
    for (const u of units(g)) {
      if (t >= len) break;
      const n = u[0],
        fits = length(u) <= len - t;
      if (fits) o.push(...u);
      else o.push({ k: n.trip ? null : n.k, len: len - t });
      t += length(u);
    }
    return o;
  };

  const NARRATIVE = [
    ['build', 'Builds up', 'Starts as two notes and grows into the whole motif'],
    ['rise', 'Climbs', 'The motif again from higher up, then in pieces'],
    ['answer', 'Answers', 'The motif, then upside down in reply'],
    ['threes', 'Threes', 'The motif, then its notes every three eighths against the beat'],
  ];
  const PATTERN = [
    ['turn', 'One note turns', 'Repeats exactly, then a single note moves'],
    ['slip', 'Slips', 'Two groups play it, and one falls behind'],
    ['fill', 'Fills in', 'Starts as one note and the rests fill up'],
    ['threes', 'Threes', 'Its notes every three, against the beat'],
  ];

  /* One attempt at a phrase. change: 0 to 2, how much the motif is altered. ending: arrive, dodge or open. */
  const attempt = (M, plan, { bars, M: mt, change, ending }, r) => {
    const pick = a => a[Math.floor(r() * a.length)],
      bar = mt.bar,
      unit = bar % 96 === 0 ? 48 : bar,
      short = bar % 96 === 0 ? bar / 2 : mt.d === 8 && mt.n % 3 === 0 && mt.n > 3 ? bar / 2 : Math.min(24, bar / 3),
      total = bars * bar,
      whole = pad(M, bar),
      airy = M.some(n => n.k === null),
      rhythmic = airy || new Set(M.map(n => n.len)).size > 1,
      count = sung(M).length;
    /* the ending is planned first. It's approached by step, from above or below */
    const side = pick([1, 1, -1]),
      near = { k: side, len: short },
      rest = bar - short;
    const dodge = ending === 'dodge' && bars >= 4;
    const close =
      ending === 'open'
        ? [
            { k: side * 2, len: short },
            { k: side, len: rest },
          ]
        : dodge
          ? [
              near,
              { k: pick([2, -2, 3, 5]), len: rest },
              ...cut(pad(move(tail(M, 2, unit), side), unit), bar),
              near,
              { k: 0, len: rest },
            ]
          : [near, { k: 0, len: rest }];
    const last = pad(close, bar),
      room = total - length(last);
    const vary = g => {
      let q = g;
      if (change > 0 && r() < 0.35 * change) q = bend(q, pick([-1, 1, 2]));
      if (change > 1 && r() < 0.3) q = invert(q);
      if (change > 0 && rhythmic && r() < 0.2 * change) q = walk(q, pick([-1, 1]));
      return q;
    };
    let at = 0;
    const climb = () => (at += pick(change ? [1, 1, 2, 3] : [1, 1, 2]));
    const script = {
      build: () => {
        const o = [];
        for (let q = Math.min(2, count); q < count; q += count > 6 ? 2 : 1) o.push(pad(head(M, q), unit, airy));
        if (o.length === 1) o.push(o[0]);
        return [...o, whole, move(vary(whole), climb())];
      },
      rise: () => [whole, move(whole, climb()), move(pad(tail(M, Math.max(2, count >> 1), unit), unit), climb())],
      answer: () => [whole, move(pad(invert(M), bar), pick([0, 2, 4])), move(vary(whole), climb())],
      threes: () => [whole, move(pad(threes(M), unit), climb())],
    }[plan]();
    const out = [];
    let t = 0;
    const add = g => {
      const q = cut(g, room - t);
      // cutting can leave a sliver of a note, so the one before takes its time
      if (q.length > 1 && !q.some(n => n.trip) && q.at(-1).len < 24 && q.length < g.length + 1 && length(g) > room - t)
        q.at(-2).len += q.pop().len;
      out.push(...q);
      t += length(q);
    };
    for (const g of script) add(g);
    const summit = Math.max(at, pick([2, 3, 4, 5])),
      from = t / total;
    while (t < room) {
      // up until about two thirds of the way through, then down to meet the ending
      const u = t / total;
      at = Math.round(u < 0.6 ? at + (summit - at) * ((u - from + 0.15) / (0.75 - from)) : (summit * (1 - u)) / 0.4);
      if (change && r() < 0.3) at += pick([-1, 1]);
      const kind = r();
      const g =
        plan === 'threes' && kind < 0.45
          ? pad(threes(M), unit)
          : change && kind < 0.25 + 0.2 * change
            ? pad(tail(M, Math.max(2, count >> 1), unit), unit)
            : whole;
      add(move(vary(g), at));
    }
    return [...out, ...last];
  };

  /* How unexpected each note is, going by what this phrase has done so far, in bits. It knows nothing but the phrase itself.
     gaps: the time from each note's start to the next one's, so that a rhythm or a rest can be a surprise as well as a pitch. */
  const surprise = (ks, gaps = []) => {
    const seen = {},
      all = {},
      o = [];
    let before = 'start',
      total = 0;
    for (let i = 1; i < ks.length; i++) {
      const d = `${ks[i] - ks[i - 1]}/${gaps[i - 1] ?? ''}`,
        c = (seen[before] ??= { n: 0 }),
        base = ((all[d] || 0) + 0.5) / (total + 6),
        p = ((c[d] || 0) + 2 * base) / (c.n + 2);
      o.push(-Math.log2(p));
      c[d] = (c[d] || 0) + 1;
      c.n++;
      all[d] = (all[d] || 0) + 1;
      total++;
      before = d;
    }
    return o;
  };

  /* Whether a phrase can be sung, and how well it's shaped. Null if it should be thrown away. Leaps in the motif itself are always allowed. */
  const judge = (g, ms, own, loose) => {
    const p = ms.filter(m => m !== null),
      top = Math.max(...p),
      range = top - Math.min(...p);
    if (range > (loose ? 24 : 17)) return null;
    let steps = 0,
      same = 0;
    for (let i = 1; i < p.length; i++) {
      const d = p[i] - p[i - 1],
        a = Math.abs(d),
        b = i > 1 ? p[i - 1] - p[i - 2] : 0;
      if (a <= 4) steps++;
      same = d ? 0 : same + 1;
      if (loose) continue;
      if (a > 12 || same > 2) return null;
      if ((a === 6 || a > 9) && !own.has(a)) return null;
      if (Math.abs(b) >= 5 && a >= 5 && Math.sign(b) === Math.sign(d) && !own.has(a)) return null;
    }
    const total = length(g),
      peaks = [];
    let t = 0,
      stalls = 0;
    g.forEach((n, i) => {
      if (ms[i] === top && ms[i - 1] !== top) peaks.push(t / total);
      if (n.k === 0 && n.len >= 48 && t > total * 0.4 && i < g.length - 1) stalls++; // home too soon spoils the ending
      t += n.len;
    });
    if (!loose && peaks.length > 1) return null;
    const gaps = [];
    for (const n of g) n.k !== null ? gaps.push(n.len) : gaps.length && (gaps[gaps.length - 1] += n.len);
    const s = surprise(
        sung(g).map(n => n.k),
        gaps,
      ),
      mid = s.slice(Math.floor(s.length * 0.4), -1),
      peak = Math.max(0, ...mid),
      calm = s.length ? (s.reduce((a, b) => a + b, 0) - peak) / Math.max(1, s.length - 1) : 0;
    return (
      (peak - calm) * 0.5 - // a pattern, broken once
      Math.abs(peaks[0] - 0.65) * 4 -
      stalls * 1.5 +
      (steps / p.length) * 2
    );
  };

  /* a triplet can't be written across a barline */
  const inBars = (g, bar) => {
    let t = 0;
    return units(g).every(u => {
      const from = t;
      t += length(u);
      return !u[0].trip || Math.floor(from / bar) === Math.floor((t - 1) / bar);
    });
  };

  /* the octave that puts a phrase nearest the middle of a part, or null if it won't go in at all */
  const seat = (ks, F, home, L) => {
    let best = null,
      bd = Infinity;
    for (let o = 0; o < 11; o++) {
      const ms = ks.map(k => (k === null ? null : pitch(F, home, k + o * F.length))),
        p = ms.filter(m => m !== null),
        lo = Math.min(...p),
        hi = Math.max(...p),
        d = Math.abs((lo + hi) / 2 - (L.lo + L.hi) / 2);
      if (lo >= L.lo && hi <= L.hi && d < bd) ((bd = d), (best = ms));
    }
    return best;
  };

  /* Four phrases, each the best of a few hundred tries at its plan. May be fewer if the part or the time is too small.
     o: motif, pcs, home, lane, bars, change, ending. Each comes back as {id, name, about, meter, bars, notes: [{m, len}], abc}. */
  const phrases = (o, r = Math.random, tries = 400) => {
    const F = field(o.pcs, o.home),
      M = fit(o.motif, F),
      mt = N.meter(o.motif.meter || '4/4') || N.meter('4/4'),
      own = new Set();
    const src = sung(M);
    for (let i = 1; i < src.length; i++)
      own.add(Math.abs(pitch(F, o.home, src[i].k + 70) - pitch(F, o.home, src[i - 1].k + 70)));
    const seen = new Set(),
      out = [];
    for (const [id, name, about] of NARRATIVE) {
      const all = [];
      for (const loose of [false, true]) {
        for (let i = 0; i < tries && (!loose || !all.length); i++) {
          const g = attempt(M, id, { bars: o.bars, M: mt, change: o.change ?? 1, ending: o.ending || 'arrive' }, r),
            ms = seat(
              g.map(n => n.k),
              F,
              o.home,
              o.lane,
            ),
            score = ms && inBars(g, mt.bar) ? judge(g, ms, own, loose) : null;
          if (score !== null)
            all.push({
              score,
              notes: g.map((n, j) => ({ m: ms[j], len: n.len, ...(n.trip ? { trip: n.trip } : {}) })),
            });
        }
      }
      all.sort((a, b) => b.score - a.score);
      const best = all.find(q => !seen.has(JSON.stringify(q.notes)));
      if (!best) continue;
      seen.add(JSON.stringify(best.notes));
      out.push({
        id,
        name,
        about,
        meter: o.motif.meter || '4/4',
        bars: o.bars,
        notes: best.notes,
        abc: N.write(
          best.notes.map(({ m, ...n }) => ({ p: m === null ? [] : [N.plain(m)], ...n })),
          mt.bar,
        ),
      });
    }
    return out;
  };

  /* The motif as a loop: steps in eighths, or sixteenths if it needs them */
  const asLoop = (g, ms) => {
    const fine = g.some(n => n.len % 12),
      u = fine ? 6 : 12,
      on = [],
      notes = [];
    let t = 0;
    g.forEach((n, i) => {
      if (n.k !== null) ((on[on.length] = t), notes.push(ms[i]));
      t += Math.max(1, Math.round(n.len / u));
    });
    return { steps: Math.max(3, t), on, notes, ...(fine ? { unit: 16 } : {}) };
  };
  /* Four loops made from the motif, for a stretch of so many quarter notes. Each is a list of loops played one after another,
     {q: quarters from the start, long: quarters, and a loop's own fields}. change: 0 to 2, how often something happens.
     Loops count in eighths or sixteenths, so a motif with triplets only gets Threes, which has a rhythm of its own. */
  const loops = (o, r = Math.random) => {
    const F = field(o.pcs, o.home),
      M = fit(o.motif, F),
      ms = seat(
        M.map(n => n.k),
        F,
        o.home,
        o.lane,
      ),
      change = o.change ?? 1,
      out = [];
    if (!ms) return out;
    const square = M.every(n => n.len % 6 === 0),
      plain = asLoop(M, ms),
      /* a place every three eighths for each note and rest, up to five */
      few = ms.slice(0, 5),
      cross = {
        steps: few.length * 3,
        on: few.flatMap((m, i) => (m === null ? [] : [i * 3])),
        notes: few.filter(m => m !== null),
      };
    const ladder = [];
    for (let m = o.lane.lo; m <= o.lane.hi; m++) if (F.includes(mod(m - o.home, 12))) ladder.push(m);
    const size = q => q.steps / (q.unit === 16 ? 4 : 2),
      /* loops start on a beat, so repeats are counted in groups that end on one */
      group = q => [1, 2, 4].find(n => Number.isInteger(size(q) * n)),
      fits = q => Math.floor(o.quarters / (size(q) * group(q))) * group(q);
    const event = (q, from, times, x) => ({
      q: from * size(q),
      long: times * size(q),
      ...q,
      notes: [...q.notes],
      groups: 1,
      mode: 'shift',
      every: 4,
      lens: [0, 1, 2, 3].map(g => q.steps + g),
      unfold: 'none',
      ...x,
    });
    /* the same loop for a long time, then one note moves by one step. The first stretch is the longest, or nobody would notice */
    const turning = (q, stretches) => {
      const G = group(q),
        R = fits(q) / G,
        n = Math.min(stretches, Math.floor(R / 2));
      if (n < 2) return null;
      const later = Math.max(1, Math.floor((R * (n === 2 ? 0.38 : 1 - 1.6 / n)) / (n - 1))),
        first = R - later * (n - 1),
        list = [];
      let from = 0,
        now = [...q.notes],
        last = -1;
      for (let i = 0; i < n; i++) {
        const times = i ? later : first;
        list.push(event({ ...q, notes: now }, from * G, times * G));
        from += times;
        const can = [];
        now.forEach((m, j) => {
          if (!j || j === last) return;
          for (const d of [-1, 1]) {
            const to = ladder[ladder.indexOf(m) + d];
            if (to !== undefined && to !== now[j - 1] && to !== now[j + 1]) can.push([j, to]);
          }
        });
        if (!can.length) break;
        const [j, to] = can[Math.floor(r() * can.length)];
        now = now.map((m, k) => (k === j ? to : m));
        last = j;
      }
      return list.length > 1 ? list : null;
    };
    const R = fits(plain);
    const made = {
      turn: () => turning(plain, [2, 3, 5][change]),
      slip: () => (R < 4 ? null : [event(plain, 0, R, { groups: 2, every: [8, 4, 2][change] })]),
      fill: () => {
        const G = group(plain),
          a = Math.round((R / G) * [1, 0.7, 0.45][change]) * G;
        if (plain.on.length < 2 || a < 3) return null;
        const list = [event(plain, 0, a, { unfold: 'build' })];
        if (R - a > 0) list.push(event(plain, a, R - a));
        return list;
      },
      threes: () => turning(cross, [2, 3, 4][change]),
    };
    for (const [id, name, about] of PATTERN) {
      const list = square || id === 'threes' ? made[id]() : null;
      if (list) out.push({ id, name, about, list });
    }
    return out;
  };

  const api = { read, problem, field, pitch, fit, surprise, phrases, loops, NARRATIVE, PATTERN, LONGEST };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Motif = api;
})(typeof self !== 'undefined' ? self : this);
