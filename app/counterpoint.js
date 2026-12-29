/* Writes other parts against a line you've written. Pure functions, no DOM.
   The lines lead. There's no chord plan: each part is written in turn, listening to all the ones already there, and harmony is what they add up to.
   The only fixed points are the cadences, where you say whether things resolve.
   A line is a list of {t, len, m, st, trip}: start and length in ticks, and a pitch, or null for a rest. st is the staff step it's written on, if it's known. */
(function (root) {
  const N = typeof module !== 'undefined' && module.exports ? require('./notation.js') : root.Notation;
  const mod = (a, n) => ((a % n) + n) % n;

  const JOBS = [
    ['counter', 'Counterline', 'Moves when your line holds'],
    ['bass', 'Bass', 'Slow, and goes home at the cadences'],
    ['echo', 'Echo', 'Follows your line, coming in later'],
    ['together', 'Together', 'Your rhythm, other notes'],
    ['none', 'Leave alone', ''],
  ];

  /* written notes to a line. A chord counts as its top note, and ties are joined. */
  const line = (notes, from = 0) => {
    const out = [];
    let t = from,
      tied = false;
    for (const n of notes) {
      const m = n.p.length ? N.midi(n.p.at(-1)) : null;
      if (tied && m !== null && out.at(-1).m === m && !n.trip && !out.at(-1).trip) out.at(-1).len += n.len;
      else
        out.push({
          t,
          len: n.len,
          m,
          ...(m === null ? {} : { st: n.p.at(-1).st }),
          ...(n.trip ? { trip: n.trip } : {}),
        });
      tied = !!n.tie;
      t += n.len;
    }
    return out;
  };
  const sung = v => v.filter(n => n.m !== null);
  const at = (v, t) => v.find(n => n.t <= t && t < n.t + n.len && n.m !== null);

  /* Mark the notes that are only on their way: reached and left by step, on a weaker place than one of their neighbors, and no longer than both.
     They belong to the line and not to the harmony, so other parts needn't make way for them. */
  const marked = (v, mt) =>
    v.map((n, i) => {
      const a = v[i - 1],
        b = v[i + 1],
        step = q => q && q.m !== null && q.m !== n.m && Math.abs(q.m - n.m) <= 2;
      if (n.m === null || !step(a) || !step(b)) return n;
      const strong = Math.max(weight(a.t, mt), weight(b.t, mt));
      return weight(n.t, mt) < strong && n.len <= Math.max(a.len, b.len) ? { ...n, pass: true } : n;
    });

  /* how much a place in the measure matters, 0 to 1 */
  const weight = (t, mt) => {
    const p = mod(t, mt.bar);
    if (!p) return 1;
    let s = 0;
    for (const b of mt.beats) {
      if (s === p) return p * 2 === mt.bar ? 0.8 : 0.5;
      s += b;
    }
    return 0.2;
  };

  /* Where a line seems to come to rest: a note before a silence, or one that's long for this line, and always the last.
     Each is {t, len, m, how}. It's a guess, and the composer decides. */
  const cadences = (lead, mt, { pcs, home }) => {
    const v = sung(lead);
    if (!v.length) return [];
    const lens = v.map(n => n.len).sort((a, b) => a - b),
      usual = lens[lens.length >> 1],
      chord = restful(pcs, home),
      out = [],
      last = v.at(-1);
    for (const n of v) {
      const next = lead.find(q => q.t === n.t + n.len),
        stops = next && next.m === null && next.len >= 24,
        long = n.len >= 48 && n.len > usual;
      if (n !== last && (stops || long) && n.t - (out.at(-1)?.t ?? 0) >= mt.bar * 1.5 && last.t - n.t >= mt.bar)
        out.push(n);
    }
    return [...out, last].map(n => ({
      t: n.t,
      len: n.len,
      m: n.m,
      how: chord.includes(n.m % 12) ? 'resolve' : 'open',
    }));
  };
  /* the pitches that sound settled over home: home itself, and a third and a fifth above it if there are any */
  const restful = (pcs, home) => pcs.filter(p => [0, 3, 4, 7].includes(mod(p - home, 12)));

  /* ---------- rhythm ---------- */
  const groups = v => v.reduce((a, n) => (n.trip === 2 && a.length ? a.at(-1).push(n) : a.push([n]), a), []);
  /* the part of a line between two ticks, moved so that it starts at another. A triplet that doesn't fit becomes a rest. */
  const slice = (v, a, b, to = a) => {
    const out = [];
    for (const g of groups(v)) {
      const s = g[0].t,
        e = g.at(-1).t + g.at(-1).len;
      if (e <= a || s >= b) continue;
      if (s >= a && e <= b) out.push(...g.map(n => ({ ...n, t: n.t - a + to })));
      else {
        const s2 = Math.max(a, s),
          e2 = Math.min(b, e);
        out.push({ t: s2 - a + to, len: e2 - s2, m: g.length > 1 ? null : g[0].m });
      }
    }
    return out;
  };
  /* one measure's worth of places to put notes, busier where the lead is still */
  const looseBar = (lead, t0, mt, busy, r) => {
    const quick = busy === 2 || lead.some(n => n.m !== null && n.len <= 12), // no eighths against a line that has none
      cuts = [];
    let p = 0;
    for (const b of mt.beats) {
      const t = t0 + p,
        hit = lead.some(n => n.t === t && n.m !== null);
      if (r() < (hit ? 0.3 : 0.75) * (0.65 + busy * 0.3)) cuts.push(p);
      const half = b === 36 ? 24 : b / 2,
        quiet = !lead.some(n => n.t > t && n.t < t + b && n.m !== null);
      if (quick && half >= 12 && r() < (quiet ? 0.12 + busy * 0.18 : 0.04)) cuts.push(p + half);
      p += b;
    }
    if (cuts[0] !== 0) cuts.unshift(0);
    return cuts.map((c, i) => ({ t: t0 + c, len: (cuts[i + 1] ?? mt.bar) - c, m: 0 }));
  };
  const sameRhythm = (a, b) =>
    a.length === b.length && a.every((n, i) => n.len === b[i].len && (n.m === null) === (b[i].m === null));
  /* A rhythm for a part that answers the lead. Each measure is the best of several: the lead's own rhythms from other measures, and new ones. */
  const answering = (lead, others, from, end, mt, busy, r) => {
    const out = [],
      kept = [],
      own = [];
    for (let t = 0; t < end; t += mt.bar) own.push(slice(lead, t, t + mt.bar, 0));
    for (let t = from - mod(from, mt.bar); t < end; t += mt.bar) {
      const tries = [
        // the rhythm and nothing else, from measures the lead fills
        ...own
          .filter(b => b.length > 1 && b.reduce((a, n) => a + n.len, 0) === mt.bar)
          .map(b => b.map(({ st, ...n }) => ({ ...n, t: n.t + t, m: n.m === null ? null : 0 }))),
        ...Array.from({ length: 10 }, () => looseBar(lead, t, mt, busy, r)),
      ];
      const want = [1.4, 2.4, 3.8][busy] * (mt.bar / 96);
      let best = null,
        bs = Infinity;
      for (const b of tries) {
        const v = b.filter(n => n.m !== null);
        if (!v.length) continue;
        const both = v.filter(n => lead.some(q => q.t === n.t && q.m !== null)).length / v.length,
          crowd = v.filter(n => others.some(o => o.some(q => q.t === n.t && q.m !== null))).length / v.length,
          s =
            both * 3 +
            crowd * 0.8 +
            Math.abs(v.length - want) * 0.7 -
            (kept.some(k => sameRhythm(k, b)) ? 0.6 : 0) + // a rhythm that comes back holds a line together
            v.filter(n => ![96, 72, 48, 36, 24, 12, 18, 6, 8, 16].includes(n.len)).length * 0.9 + // nor lengths that need counting
            v.filter((n, i) => n.len > 48 && (n.len % 24 || v[i + 1]?.len <= 12)).length * 1.8 + // nor a long wait for one short note
            r() * 1.2;
        if (s < bs) ((bs = s), (best = b));
      }
      best = best.map(n => ({ ...n }));
      kept.push(best);
      // held over the barline, against a lead that moves there
      const prev = out.at(-1),
        first = best[0];
      if (
        prev &&
        !prev.trip &&
        !first.trip &&
        prev.m !== null &&
        first.m !== null &&
        prev.t + prev.len === t &&
        r() < 0.35 &&
        [48, 72, 96].includes(prev.len + first.len) &&
        lead.some(q => q.t === t)
      )
        prev.len += best.shift().len;
      out.push(...best);
    }
    return slice(out, from, end);
  };
  const slowly = (cads, end, mt, busy, r) => {
    const out = [],
      half = mt.bar === 96 ? [48, 48] : mt.beats.length === 2 ? mt.beats : mt.bar === 72 ? [48, 24] : [mt.bar];
    for (let t = 0; t < end; t += mt.bar) {
      const soon = cads.some(c => c.t > t && c.t <= t + mt.bar),
        cut = r() < [0.15, 0.55, 0.6][busy] || soon ? half : busy === 2 && r() < 0.7 ? mt.beats : [mt.bar];
      let p = t;
      for (const len of cut) (out.push({ t: p, len, m: 0 }), (p += len));
    }
    return out;
  };
  /* Where the lead hasn't said what the harmony is, a bass sometimes says nothing new: it holds what it had, or rests */
  const undecided = (v, away, mt, r) => {
    let out = v;
    for (const x of away) {
      const doubt = Math.max(0, 1 - x.clear / 0.7),
        roll = r();
      if (!x.t) continue;
      const first = out.find(n => n.t === x.t),
        prev = out.find(n => n.t + n.len === x.t);
      if (!first || !prev) continue;
      if (roll < doubt * 0.5 && prev.m !== null)
        out = out.filter(n => n !== first).map(n => (n === prev ? { ...n, len: n.len + first.len } : n));
      else if (roll < doubt * 0.7) out = out.map(n => (n === first ? { ...n, m: null } : n));
    }
    return out;
  };
  /* make sure a note starts at a place */
  const arrive = (v, t) => {
    if (
      v.some(n => n.t === t) ||
      !at(
        v.map(n => ({ ...n, m: 0 })),
        t,
      )
    )
      return v;
    return [...slice(v, 0, t), ...slice(v, t, Infinity)];
  };

  /* ---------- pitch ---------- */
  /* how much two pitches rub. A bare fourth above the lowest note does a little, except in a field that has hardly any thirds. */
  const rub = (a, b, lowest, sparse) => {
    const d = Math.abs(a - b),
      ic = d % 12;
    if (sparse) return [0, 2.6, 0.7, 0, 0, 0, 1.8, 0, 0, 0, 0.5, 2.2][ic];
    if (ic === 5) return Math.min(a, b) === lowest ? 0.9 : 0;
    return [0, 3.4, 1.7, 0, 0, 0, 2.2, 0, 0, 0, 0.8, 2.1][ic]; // sevenths are gentler than seconds and ninths, which want resolving
  };

  /* Choose pitches for a rhythm, by keeping the best few dozen ways of getting to each note.
     o: slots, others [{v, above}], lane, pcs, home, cads, job, clash 0 to 2, r. A slot whose fix is set has its pitch already. Returns {v, cost}. */
  const sing = o => {
    const { others, lane, pcs, home, cads, job, mt, r } = o,
      bass = job === 'bass',
      sparse = pcs.length < 5,
      care = [1.5, 1, 0.45][o.clash],
      settled = restful(pcs, home),
      slots = o.slots.filter(n => n.m !== null),
      bent = o.bent || [],
      mid = (lane.lo + lane.hi) / 2 + (bass ? -2 : 0),
      wide = (lane.hi - lane.lo) / 2;
    if (!slots.length) return { v: o.slots, cost: 0 };
    const rungs = scale => {
      const a = [];
      for (let m = lane.lo; m <= lane.hi; m++) if (scale.includes(m % 12)) a.push(m);
      return a;
    };
    let beam = [{ cost: 0, m: null, a: null, b: null, hi: -1, lo: 999, owed: 0, held: 0, up: null }];
    slots.forEach((n, k) => {
      const before = slots[k - 1],
        gap = before && before.t + before.len < n.t,
        w = weight(n.t, mt),
        end = n.t + n.len,
        /* the other parts at each moment something changes while this note sounds */
        times = [...new Set([n.t, ...others.flatMap(q => q.v.filter(z => z.t > n.t && z.t < end).map(z => z.t))])].sort(
          (a, b) => a - b,
        ),
        sounding = times.map(t => others.map(q => at(q.v, t))),
        heard = sounding.map(h => h.map(x => x?.m ?? null)),
        was = before ? others.map(q => at(q.v, before.t + before.len - 1)?.m ?? null) : null,
        cad = cads.find(c => c.how !== 'pass' && n.t <= c.t && end > c.t),
        lands = cad && n.t === cad.t,
        next = [],
        away = (o.away || []).find(x => n.t >= x.t && n.t < x.end),
        says = (o.says || []).find(x => n.t >= x.t && n.t < x.end),
        ladder = rungs(says?.at ? says.at(n.t) : away ? away.at(n.t) : pcs);
      /* an echo's note may move by a step where it doesn't fit, unless it's one of the first few. Even those give way to a note the lead has altered. */
      const near =
        n.fix === undefined
          ? ladder
          : [n.fix, ladder.findLast(m => m < n.fix), ladder.find(m => m > n.fix)].slice(
              0,
              n.sure && !bent.some(b => b.not === n.fix % 12 && n.t < b.end && b.t < end) ? 1 : 3,
            );
      for (const p of near) {
        if (p === undefined) continue;
        // what this pitch costs whatever came before it
        const rubs = sounding.map(h => {
          const all = h.filter(Boolean),
            low = Math.min(p, ...all.map(x => x.m));
          return (
            all.reduce((s, x) => {
              let c = rub(p, x.m, low, sparse);
              if (x.flip) {
                // this part will be used on the other side of that one too, so it has to work there
                const over = p + 12 * Math.ceil(Math.abs(p - x.m) / 12 || 1) * (p < x.m ? 1 : -1);
                c = Math.max(c, rub(over, x.m, Math.min(over, x.m), sparse));
              }
              return s + c * (x.pass ? 0.3 : 1);
            }, 0) * care
          );
        });
        let hung = 0; // what a note held over from before costs when the others move under it
        let c = n.fix === undefined || p === n.fix ? 0 : 2.4;
        for (let i = 1; i < rubs.length; i++) {
          const x = rubs[i] * (0.25 + 0.3 * weight(times[i], mt));
          c += x;
          if (weight(times[i], mt) >= 0.5) hung += x;
        }
        others.forEach((q, i) => {
          const x = heard[0][i];
          if (x === null) return;
          if (q.above ? p > x : p < x) c += 2.4;
          if (p === x) c += lands ? 0.4 : 1.6;
          if (Math.abs(p - x) > 24) c += 0.6;
        });
        if (!bass && w >= 0.8 && heard[0].some(x => x !== null && x % 12 === p % 12) && !lands) c += 0.5; // a new pitch says more than a doubled one
        /* three notes that agree in pairs can still make an augmented chord, which belongs nowhere */
        for (let i = 0; i < heard.length; i++)
          if ([4, 8].every(d => heard[i].some(x => x !== null && mod(x - p, 12) === d)))
            c += i ? 0.8 * weight(times[i], mt) : 0.6 + 1.2 * w + (k === slots.length - 1 ? 3 : 0);
        c += (o.bold ? 0.35 : 0.7) * ((p - mid) / wide) ** 2;
        // each pitch is worth what it would be under every likely chord. So a clear line gets a clear bass, and an
        // unclear one gets notes that the likely chords share, and nobody settles it.
        if (says?.readings.length && n.fix === undefined) {
          const sure = says.clear ** 2;
          c +=
            says.readings.reduce((x, q) => {
              const i = q.pcs.indexOf(p % 12);
              return (
                x + q.w * (bass ? [1.4, -0.2 - 1.3 * sure, -0.2, 0.2 + 1.1 * sure, 0.5][i + 1] : i < 0 ? 0.5 : -0.3)
              );
            }, 0) *
            (0.4 + 0.6 * w) *
            says.pull;
        }
        // where the lead bends a note, the unbent one is wrong beside it, and odd in the same measure
        for (const b of bent)
          if (p % 12 === b.not) {
            if (n.t < b.end && b.t < end) c += 6;
            // unless the chord has changed since, and this one needs it
            else if (
              Math.floor(n.t / mt.bar) === Math.floor(b.t / mt.bar) &&
              !(says?.at && says.clear > 0.3 && says.readings[0].pcs.includes(p % 12))
            )
              c += 1.5;
          }
        if (cad) {
          const pc = p % 12;
          if (cad.how === 'resolve')
            c += bass
              ? pc === home
                ? 0
                : (settled.includes(pc) ? 3 : 6) + (o.close ? 6 : 0)
              : settled.includes(pc)
                ? 0
                : o.close
                  ? 10
                  : 4;
          else c += pc === home ? (bass ? 4 : 2) : 0;
        }
        c += (r() - 0.5) * 1.1;
        for (const s of beam) {
          let x = c;
          if (s.m === null) x += rubs[0] * (0.4 + 0.8 * w);
          else {
            const d = p - s.m,
              a = Math.abs(d),
              ease = gap ? 0.5 : 1;
            if (a > 12 && n.fix === undefined) continue;
            // the line itself. A bold one is freer to leap, and is pushed to go somewhere
            x +=
              (o.bold && a > 2 && a !== 6 && a <= 12 ? 1 - o.bold * 0.6 : 1) *
              (a === 0
                ? bass
                  ? 0.9
                  : 1.1
                : a <= 2
                  ? 0
                  : a <= 4
                    ? 0.35
                    : a === 5
                      ? bass
                        ? 0.4
                        : 0.9
                      : a === 6
                        ? 4
                        : a === 7
                          ? bass
                            ? 0.4
                            : 1.2
                          : a === 12
                            ? 1.6
                            : 3) *
              ease;
            const e = s.a === null ? 0 : s.m - s.a;
            if (Math.abs(e) >= 5 && a > 2) x += Math.sign(e) === Math.sign(d) ? 2.5 : 0.6;
            if (Math.abs(e) >= 5 && a && a <= 2 && Math.sign(e) !== Math.sign(d)) x -= 0.4;
            if (p === s.a) x += 0.6 + (s.m === s.b ? 1.6 : 0); // no going back and forth
            if (a === 0 && s.m === s.a) x += 1.5;
            // a clash is easy to sing into and out of by step
            x += rubs[0] * (0.4 + 0.8 * w) * (a === 0 ? 0.8 : a <= 2 ? 0.45 : 1.35);
            if (s.owed && !(a && a <= 2)) x += Math.min(2.6, s.owed);
            else if (s.owed && d < 0) x -= 0.3 + 0.8 * s.held; // a suspension, resolved: most of its cost comes back
            // against each of the others
            others.forEach((q, i) => {
              const y = heard[0][i],
                z = was[i];
              if (y === null || z === null || gap) return;
              const f = y - z;
              if (!d || !f) return;
              const same = Math.sign(d) === Math.sign(f),
                ic = Math.abs(p - y) % 12;
              if (same && (ic === 0 || ic === 7))
                x += Math.abs(s.m - z) % 12 === ic ? (job === 'together' ? 4 : 7) : a > 2 && w >= 0.5 ? 1 : 0;
              x += same ? 0.35 : -0.45;
            });
            if (lands && cad.how === 'resolve' && bass && p % 12 === home && !(a <= 2 || a === 5 || a === 7)) x += 1;
          }
          const hi = Math.max(s.hi, p),
            lo = Math.min(s.lo, p);
          if (hi - lo > (bass ? 19 : 16)) x += 2.5;
          next.push({
            cost: s.cost + x,
            m: p,
            a: s.m,
            b: s.a,
            hi,
            lo,
            owed: rubs.at(-1) > 0.7 ? rubs.at(-1) : 0,
            held: hung,
            up: s,
          });
        }
      }
      next.sort((a, b) => a.cost - b.cost);
      beam = next.slice(0, 48);
    });
    if (!beam.length) return null;
    const ps = [];
    for (let s = beam[0]; s.up; s = s.up) ps.unshift(s.m);
    let i = 0;
    return {
      v: o.slots.map(({ fix, sure, ...n }) => (n.m === null ? n : { ...n, m: ps[i++] })),
      cost: beam[0].cost / slots.length,
    };
  };

  /* ---------- one part, and all of them ---------- */
  /* Where the lead bends the mode: a note on a letter the section has, but raised or lowered. not is the pitch the section would have there. */
  const bends = (lead, pcs) => {
    const on = N.lettering(pcs);
    return sung(lead)
      .filter(n => n.st !== undefined && !pcs.includes(n.m % 12) && on[mod(n.st, 7)] !== null)
      .map(n => ({
        t: n.t,
        end: n.t + n.len,
        not: mod(N.midi({ st: n.st, ac: on[mod(n.st, 7)] }), 12),
        by: n.m - N.midi({ st: n.st, ac: on[mod(n.st, 7)] }),
      }));
  };
  /* The chords a measure of the lead could be. Triads and sevenths: anything further is a line on its way somewhere, not a chord.
     A reading is as good as the share of the measure it explains, with something for its root being heard, and something off for a seventh,
     so that a seventh has to be sung to count. Each is {root, kind, pcs, w}, best first, and the w add up to 1.
     fit is the share of it that the best one explains. clear is how far ahead the best root is of any other, 0 to 1. Near 0, the line hasn't said. lean gives a root a head start. */
  const KINDS = [
    ['major', [0, 4, 7]],
    ['minor', [0, 3, 7]],
    ['diminished', [0, 3, 6]],
    ['major 7', [0, 4, 7, 11]],
    ['7', [0, 4, 7, 10]],
    ['minor 7', [0, 3, 7, 10]],
    ['half-diminished 7', [0, 3, 6, 10]],
    ['diminished 7', [0, 3, 6, 9]],
  ];
  const read = (here, from, end, bent, scale, mt, lean = () => 0) => {
    const heard = Array(12).fill(0);
    for (const n of here) {
      const len = Math.min(end, n.t + n.len) - Math.max(from, n.t);
      // what lands on the downbeat says more than its length, and short notes off the beat say less
      heard[n.m % 12] +=
        n.t === from ? len + mt.bar / 8 : len * (n.pass ? 0.4 : weight(n.t, mt) < 0.5 && len <= 12 ? 0.5 : 1);
    }
    const total = heard.reduce((a, b) => a + b, 0),
      all = [];
    for (const root of scale)
      for (const [kind, shape] of KINDS) {
        const pcs = shape.map(x => (root + x) % 12);
        if (!pcs.every(p => scale.has(p))) continue;
        const s =
          pcs.reduce((x, p) => x + heard[p], 0) / total +
          (heard[root] / total) * 0.15 +
          lean(root) +
          bent.filter(p => pcs.includes(p)).length * 0.05 +
          (bent.includes(root) ? 0.05 : 0) -
          (pcs.length > 3 ? (heard[pcs[3]] ? 0.1 : 0.25) : kind === 'diminished' ? 0.15 : 0); // more often the top of a seventh chord
        all.push({ root, kind, pcs, s });
      }
    if (!all.length) return { readings: [], clear: 0, fit: 0 };
    all.sort((a, b) => b.s - a.s);
    const sum = all.reduce((x, q) => x + Math.exp((q.s - all[0].s) / 0.08), 0),
      readings = all.map(({ s, ...q }) => ({ ...q, w: Math.exp((s - all[0].s) / 0.08) / sum })).filter(q => q.w > 0.03),
      roots = Array(12).fill(0);
    for (const q of readings) roots[q.root] += q.w;
    const [first, second] = [...roots].sort((a, b) => b - a);
    return { readings, clear: first - second, fit: all[0].pcs.reduce((x, p) => x + heard[p], 0) / total };
  };
  /* Where the lead goes when it leaves the mode. Each measure with a bent note has a scale of its own: the section's, with the lead's
     version of any letter it has changed, there or in the measures next to it that bend too. A list of {t, end, bent, at, readings, clear},
     where at(t) is the scale at a place, and the last two are from read. */
  const excursions = (lead, pcs, mt) => {
    const on = N.lettering(pcs),
      off = bends(lead, pcs),
      v = sung(marked(lead, mt)).filter(n => n.st !== undefined),
      bars = [...new Set(off.map(b => Math.floor(b.t / mt.bar)))].sort((a, b) => a - b);
    return bars.map(k => {
      let a = k,
        b = k;
      while (bars.includes(a - 1)) a--;
      while (bars.includes(b + 1)) b++;
      const near = v.filter(n => n.t >= a * mt.bar && n.t < (b + 1) * mt.bar);
      const scaleAt = t =>
        on
          .map((ac, letter) => {
            // the nearest place the lead uses this letter decides which version it is
            const said = near.filter(n => mod(n.st, 7) === letter),
              far = n => (n.t > t ? n.t - t : Math.max(0, t - n.t - n.len + 1));
            if (!said.length) return ac === null ? null : mod(N.midi({ st: letter, ac }), 12);
            return said.reduce((x, n) => (far(n) < far(x) ? n : x)).m % 12;
          })
          .filter(p => p !== null);
      const from = k * mt.bar,
        end = from + mt.bar,
        here = v.filter(n => n.t < end && n.t + n.len > from),
        bent = [...new Set(off.filter(z => z.t >= from && z.t < end).map(z => mod(z.not + z.by, 12)))],
        all = new Set([from, from + mt.bar / 2].flatMap(scaleAt));
      return { t: from, end, bent, at: scaleAt, ...read(here, from, end, bent, all, mt) };
    });
  };
  /* A measure that no one chord explains may be several, changing by the half or by the beat. The pieces it falls into, or null to leave it whole.
     scaleAt is what the lead makes of the section's pitches at a place. */
  const pieces = (here, whole, from, mt, pcs, scaleAt, pull) => {
    if (whole.fit >= 0.8) return null;
    const half = mt.bar / 2,
      cuts = [[half, half], mt.beats].filter((q, i) => q.length > 1 && (i || mt.beats.length % 2 === 0));
    let best = null;
    for (const lens of cuts) {
      let t = from;
      const out = lens.map(len => {
        const a = t,
          b = (t += len),
          v = here.filter(n => n.t < b && n.t + n.len > a),
          said = new Set(v.map(n => n.m % 12)),
          fifths = whole.bent?.length
            ? [...said].filter(p => said.has((p + 3) % 12) || said.has((p + 4) % 12)).map(p => (p + 7) % 12)
            : [], // where the line has left the mode, a third implies its fifth
          q = v.length
            ? read(v, a, b, [], new Set([...scaleAt(a), ...pcs, ...fifths]), mt)
            : { readings: [], clear: 0, fit: 0 };
        return { t: a, end: b, ...q, pull, kinds: new Set(v.map(n => n.m % 12)).size };
      });
      if (out.some(q => !q.readings.length || q.kinds < 2)) continue;
      const fit = out.reduce((x, q) => x + q.fit, 0) / out.length;
      if (fit >= whole.fit + 0.15 && (!best || fit > best.fit + 0.1)) best = { fit, out };
    }
    return (
      best &&
      best.out.map(({ kinds, ...q }) => {
        // the pitches to choose from there: the line's own, with whatever the chord needs in place of what it rules out
        const need = q.clear > 0.3 ? q.readings[0].pcs : [],
          at = t => {
            const on = scaleAt(t),
              more = need.filter(p => !on.includes(p));
            return [
              ...on.filter(
                p => pcs.includes(p) || need.includes(p) || !more.some(x => [1, 11].includes(mod(x - p, 12))),
              ),
              ...more,
            ];
          };
        return { ...q, at };
      })
    );
  };
  /* What each measure of the lead could be, for the whole line: its excursions, and the measures in the mode read the same way.
     Home has a small head start, and a good one where a phrase begins, since that's where a phrase says where it is. The line can still
     say otherwise. In the mode this pulls less, because there the lines lead. */
  const harmony = (o, away) => {
    const { lead, pcs, home, mt, cads } = o,
      v = sung(marked(lead, mt)),
      end = v.at(-1).t + v.at(-1).len,
      starts = [v[0], ...cads.map(c => v.find(n => n.t >= c.t + c.len))]
        .filter(Boolean)
        .map(n => Math.floor(n.t / mt.bar)),
      out = [];
    for (let k = 0; k * mt.bar < end; k++) {
      const from = k * mt.bar,
        to = from + mt.bar,
        x = away.find(q => q.t === from),
        here = v.filter(n => n.t < to && n.t + n.len > from),
        begins = starts.includes(k);
      if (x) out.push(...(pieces(here, x, from, mt, x.pcs || pcs, x.at, 1) || [{ ...x, pull: 1 }]));
      else if (here.length) {
        const q = read(here, from, to, [], new Set(pcs), mt, root => (root === home ? (begins ? 0.25 : 0.06) : 0));
        // a field with no chords in it still has a home
        if (!q.readings.length && begins)
          out.push({
            t: from,
            end: to,
            readings: [{ root: home, kind: 'home', pcs: [home], w: 1 }],
            clear: 0.7,
            pull: 0.7,
          });
        else
          out.push(
            ...((!begins && pieces(here, q, from, mt, pcs, () => pcs, 0.7)) || [
              { t: from, end: to, ...q, pull: begins ? 1.1 : 0.7 },
            ]),
          );
      }
    }
    return out;
  };
  /* The lead's phrases, as places to start echoing from: the opening, after each cadence, and at least every four measures */
  const phrases = (lead, cads, end, mt) => {
    const first = sung(lead)[0].t,
      out = [first - mod(first, mt.bar)];
    const add = t => t - out.at(-1) >= mt.bar * 2 && end - t >= mt.bar * 2 && out.push(t);
    for (const c of [...cads, { t: end, len: 0 }]) {
      const t = c.t + c.len + mod(-c.t - c.len, mt.bar); // the next downbeat
      while (t - out.at(-1) > mt.bar * 5) out.push(out.at(-1) + mt.bar * 4);
      add(t);
    }
    return out;
  };
  /* One phrase of the lead, coming in later and moved by steps, wherever it fits best. was is how the phrase before it went. */
  const echoing = (o, lead, from, until, end, was) => {
    const { mt, pcs, home, lane, r } = o,
      F = [...new Set(pcs.map(p => mod(p - home, 12)))].sort((a, b) => a - b),
      n = F.length,
      bent = bends(lead, pcs),
      pitch = k => home + 12 * Math.floor(k / n) + F[mod(k, n)],
      /* a pitch as a step of the section, and how far it's bent from it. One the section has no letter for goes to the nearest there is. */
      step = q => {
        const b = bent.find(z => z.t === q.t),
          m = q.m - (b?.by || 0),
          x = m - home;
        let i = F.indexOf(mod(x, 12));
        if (i < 0) i = F.reduce((a, f, j) => (Math.abs(f - mod(x, 12)) < Math.abs(F[a] - mod(x, 12)) ? j : a), 0);
        return { k: Math.floor(x / 12) * n + i, by: b?.by || 0 };
      };
    let best = null;
    /* as much of the phrase as will go in, and never less than a measure */
    for (let long = Math.min(until - from, mt.bar * 4); long >= mt.bar && !(best && best.s < 1.6); long -= mt.bar) {
      for (const late of new Set([mt.bar, mt.bar * 2, mt.beats.length % 2 ? 0 : mt.bar / 2])) {
        if (!late || late > until - from || from + late + mt.bar > end) continue;
        const src = slice(lead, from, Math.min(from + long, end - late)),
          bit = src.map(q => ({ ...q, t: q.t + late }));
        if (
          groups(bit).some(
            g => g.length > 1 && Math.floor(g[0].t / mt.bar) !== Math.floor((g.at(-1).t + g.at(-1).len - 1) / mt.bar),
          )
        )
          continue;
        if (sung(bit).length < 2) continue;
        const ks = src.map(q => (q.m === null ? null : step(q)));
        for (let by = -3 * n; by <= 3 * n; by++) {
          const whole = mod(by, n) === 0,
            // at the octave the bends come too. Anywhere else they'd be other notes, so the section's are used.
            slots = bit.map(({ st, ...q }, i) =>
              q.m === null
                ? q
                : { ...q, fix: pitch(ks[i].k + by) + (whole ? ks[i].by : 0), sure: sung(bit.slice(0, i)).length < 4 },
            ),
            ps = slots.filter(q => q.m !== null).map(q => q.fix);
          if (ps.some(p => p < lane.lo || p > lane.hi)) continue;
          const got = sing({ ...o, slots, r: () => 0.5 }),
            // the plainest answers are the clearest: at the octave, then a fourth or fifth away, a measure later, the same way each time
            kin = whole ? 0 : n === 7 && [3, 4].includes(mod(by, n)) ? 0.25 : 0.8,
            s =
              got.cost +
              kin +
              (late === mt.bar ? 0 : 0.35) +
              (was && (was.late !== late || was.by !== by) ? 0.7 : 0) +
              (1 - long / Math.min(until - from, mt.bar * 4)) * 2 +
              r() * 0.4;
          if (!best || s < best.s) best = { s, slots, late, by, long, upTo: bit.at(-1).t + bit.at(-1).len };
        }
      }
    }
    return best;
  };
  const writePart = (o, lead, others, end) => {
    const { job, mt, cads, busy, r } = o,
      last = cads.at(-1),
      stop = last ? last.t : end,
      finish = v => {
        // everyone gets to the end together
        const q = slice(v, 0, stop).filter(n => n.t < stop);
        return last ? [...q, { t: last.t, len: last.len, m: 0 }] : q;
      };
    let slots,
      note = null;
    if (job === 'together') slots = lead.map(({ fix, st, ...n }) => ({ ...n, m: n.m === null ? null : 0 }));
    else if (job === 'bass')
      slots = finish(
        // it moves where a cadence does, and where the chord changes inside a measure
        [...cads.map(c => c.t), ...o.says.filter(x => x.t % mt.bar).map(x => x.t)].reduce(
          arrive,
          undecided(slowly(cads, end, mt, busy, r), o.away, mt, r),
        ),
      );
    else if (job === 'echo') {
      const starts = phrases(lead, cads, end, mt),
        voices = others.map(q => q.v);
      let now = 0,
        was = null,
        follows = 0;
      slots = [];
      starts.forEach((from, i) => {
        const e = echoing(o, lead, from, starts[i + 1] ?? end, stop, was);
        if (!e || e.slots[0].t < now) return;
        const t = e.slots[0].t;
        if (t > now) slots.push(...(was ? answering(lead, voices, now, t, mt, busy, r) : [{ t: 0, len: t, m: null }]));
        slots.push(...e.slots);
        follows += e.long;
        now = e.upTo;
        was = e;
        note ??= { late: e.late, by: e.by };
      });
      if (note) note.follows = Math.round(follows / mt.bar);
      // nowhere to echo at all: it answers instead, and says so
      else note = { instead: 'counter' };
      if (now < stop) slots.push(...answering(lead, voices, now, stop, mt, busy, r));
      slots = finish(slots);
    } else {
      slots = answering(
        lead,
        others.map(q => q.v),
        0,
        end,
        mt,
        busy,
        r,
      );
      // it lets the lead start alone, more often than not
      if (slots.length > 3 && r() < 0.65 && !slots[0].trip) slots[0] = { ...slots[0], m: null };
      slots = finish(slots);
    }
    const got = sing({ ...o, slots });
    return got && { ...got, note };
  };

  /* Several versions of all the parts asked for, best first.
     o: lead, others: lines already there [{id, v}], parts [{id, lo, hi, job}] from the top down with every part's id in order, mt, pcs, home, cads, busy, clash, and follow: false to keep the parts in the mode when the lead leaves it.
     Each version is {cost, parts: [{id, job, v, note}]}. */
  const ORDER = ['bass', 'echo', 'counter', 'together'];
  const write = (o0, r = Math.random, tries = 10, want = 3) => {
    const o = {
        ...o0,
        bent: bends(o0.lead, o0.pcs),
        away: o0.follow === false ? [] : excursions(o0.lead, o0.pcs, o0.mt),
      },
      end = Math.max(...o.lead.map(n => n.t + n.len)),
      row = id => o.order.indexOf(id),
      todo = o.parts.filter(p => ORDER.includes(p.job)).sort((a, b) => ORDER.indexOf(a.job) - ORDER.indexOf(b.job)),
      all = [];
    if (!todo.length || !sung(o.lead).length) return [];
    o.says = harmony(o, o.away);
    for (let i = 0; i < tries; i++) {
      const there = [{ id: o.leadId, v: o.lead }, ...(o.others || [])].map(q => ({ ...q, v: marked(q.v, o.mt) })),
        parts = [];
      let cost = 0;
      for (const p of todo) {
        const others = there.map(q => ({ v: q.v, above: row(q.id) < row(p.id) })),
          got = writePart({ ...o, lane: p, job: p.job, others, r }, o.lead, others.slice(1), end);
        if (!got) continue;
        cost += got.cost;
        there.push({ id: p.id, v: marked(got.v, o.mt) });
        parts.push({ id: p.id, job: p.job, v: got.v, note: got.note });
      }
      if (parts.length) all.push({ cost: cost / parts.length + (todo.length - parts.length) * 5, parts });
    }
    all.sort((a, b) => a.cost - b.cost);
    const out = [],
      tune = p => p.v.map(n => `${n.t}:${n.m}`);
    for (const q of all) {
      const fresh = out.every(x => {
        let same = 0,
          sum = 0;
        q.parts.forEach((p, i) => {
          const a = new Set(x.parts[i] ? tune(x.parts[i]) : []);
          for (const s of tune(p)) (sum++, (same += a.has(s)));
        });
        return same / sum < 0.6;
      });
      if (fresh) out.push(q);
      if (out.length === want) break;
    }
    return out;
  };

  /* how much two lines go their own way: notes that start together, and which way they move when both do */
  const compare = (a, b) => {
    const A = sung(a),
      B = sung(b),
      q = {
        notes: A.length,
        together: A.filter(n => B.some(m => m.t === n.t)).length,
        contrary: 0,
        similar: 0,
        perfect: 0,
      };
    let was = null;
    for (const t of [...new Set([...A, ...B].map(n => n.t))].sort((x, y) => x - y)) {
      const x = at(a, t)?.m,
        y = at(b, t)?.m;
      if (x === undefined || y === undefined) {
        was = null;
        continue;
      }
      if (was) {
        const d = x - was[0],
          f = y - was[1];
        if (d && f) {
          const ic = Math.abs(x - y) % 12;
          if (d * f < 0) q.contrary++;
          else {
            q.similar++;
            if ((ic === 0 || ic === 7) && Math.abs(was[0] - was[1]) % 12 === ic) q.perfect++;
          }
        }
      }
      was = [x, y];
    }
    return q;
  };

  /* a line as written notes, spelled for the section */
  const notes = (v, pcs, lead = []) => {
    const on = N.lettering(pcs),
      said = sung(lead).filter(n => n.st !== undefined && !pcs.includes(n.m % 12)); // spelled as the lead spells it
    const spell = m => {
      const p = N.plain(m),
        as = said.find(n => (n.m - m) % 12 === 0);
      if (as) {
        const st = as.st + ((m - as.m) / 12) * 7;
        return { st, ac: m - N.midi({ st, ac: 0 }) };
      }
      for (const st of [p.st, p.st - 1, p.st + 1]) {
        const z = { st, ac: on[mod(st, 7)] };
        if (z.ac !== null && N.midi(z) === m) return z;
      }
      return p;
    };
    /* a note that came from somewhere keeps the letter it was written on */
    const own = n => {
      const ac = n.st === undefined ? 9 : n.m - N.midi({ st: n.st, ac: 0 });
      return Math.abs(ac) <= 1 ? { st: n.st, ac } : spell(n.m);
    };
    return v.map(n => ({ p: n.m === null ? [] : [own(n)], len: n.len, ...(n.trip ? { trip: n.trip } : {}) }));
  };

  const api = {
    JOBS,
    line,
    sung,
    at,
    weight,
    excursions,
    KINDS,
    marked,
    cadences,
    restful,
    slice,
    write,
    compare,
    notes,
    rub,
    sing,
    answering,
    bends,
    read,
    harmony,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Counterpoint = api;
})(typeof self !== 'undefined' ? self : this);
