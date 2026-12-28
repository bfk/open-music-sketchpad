/* Writes other parts against a line you've written. Pure functions, no DOM.
   The lines lead. There's no chord plan: each part is written in turn, listening to all the ones already there, and harmony is what they add up to.
   The only fixed points are the cadences, where you say whether things resolve.
   A line is a list of {t, len, m, trip}: start and length in ticks, and a pitch, or null for a rest. */
(function (root) {
  const N = typeof module !== 'undefined' && module.exports ? require('./notation.js') : root.Notation;
  const mod = (a, n) => ((a % n) + n) % n;

  const JOBS = [
    ['counter', 'Counterline', 'Moves when your line holds'],
    ['bass', 'Bass', 'Slow, and goes home at the cadences'],
    ['echo', 'Echo', 'Comes in later with your opening'],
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
      else out.push({ t, len: n.len, m, ...(n.trip ? { trip: n.trip } : {}) });
      tied = !!n.tie;
      t += n.len;
    }
    return out;
  };
  const sung = v => v.filter(n => n.m !== null);
  const at = (v, t) => v.find(n => n.t <= t && t < n.t + n.len && n.m !== null);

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
        ...own.filter(b => b.length > 1).map(b => b.map(n => ({ ...n, t: n.t + t, m: n.m === null ? null : 0 }))),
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
    return [0, 3.4, 1.7, 0, 0, 0, 2.2, 0, 0, 0, 1.4, 2.8][ic];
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
      ladder = [],
      mid = (lane.lo + lane.hi) / 2 + (bass ? -2 : 0),
      wide = (lane.hi - lane.lo) / 2;
    if (!slots.length) return { v: o.slots, cost: 0 };
    for (let m = lane.lo; m <= lane.hi; m++) if (pcs.includes(m % 12)) ladder.push(m);
    let beam = [{ cost: 0, m: null, a: null, b: null, hi: -1, lo: 999, owed: 0, up: null }];
    slots.forEach((n, k) => {
      const before = slots[k - 1],
        gap = before && before.t + before.len < n.t,
        w = weight(n.t, mt),
        end = n.t + n.len,
        /* the other parts at each moment something changes while this note sounds */
        times = [...new Set([n.t, ...others.flatMap(q => q.v.filter(z => z.t > n.t && z.t < end).map(z => z.t))])].sort(
          (a, b) => a - b,
        ),
        heard = times.map(t => others.map(q => at(q.v, t)?.m ?? null)),
        was = before ? others.map(q => at(q.v, before.t + before.len - 1)?.m ?? null) : null,
        cad = cads.find(c => c.how !== 'pass' && n.t <= c.t && end > c.t),
        lands = cad && n.t === cad.t,
        next = [];
      const fixed = n.fix !== undefined ? [n.fix] : ladder;
      for (const p of fixed) {
        // what this pitch costs whatever came before it
        const rubs = heard.map(h => {
          const all = h.filter(x => x !== null),
            low = Math.min(p, ...all);
          return all.reduce((s, x) => s + rub(p, x, low, sparse), 0) * care;
        });
        let c = 0;
        for (let i = 1; i < rubs.length; i++) c += rubs[i] * (0.25 + 0.3 * weight(times[i], mt));
        others.forEach((q, i) => {
          const x = heard[0][i];
          if (x === null) return;
          if (q.above ? p > x : p < x) c += 2.4;
          if (p === x) c += lands ? 0.4 : 1.6;
          if (Math.abs(p - x) > 24) c += 0.6;
        });
        if (w >= 0.8 && heard[0].some(x => x !== null && x % 12 === p % 12) && !lands) c += 0.5; // a new pitch says more than a doubled one
        c += 0.7 * ((p - mid) / wide) ** 2;
        if (cad) {
          const pc = p % 12;
          if (cad.how === 'resolve')
            c += bass ? (pc === home ? 0 : settled.includes(pc) ? 3 : 6) : settled.includes(pc) ? 0 : 4;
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
            // the line itself
            x +=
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
                            : 3) * ease;
            const e = s.a === null ? 0 : s.m - s.a;
            if (Math.abs(e) >= 5 && a > 2) x += Math.sign(e) === Math.sign(d) ? 2.5 : 0.6;
            if (Math.abs(e) >= 5 && a && a <= 2 && Math.sign(e) !== Math.sign(d)) x -= 0.4;
            if (p === s.a) x += 0.6 + (s.m === s.b ? 1.6 : 0); // no going back and forth
            if (a === 0 && s.m === s.a) x += 1.5;
            // a clash is easy to sing into and out of by step
            x += rubs[0] * (0.4 + 0.8 * w) * (a === 0 ? 0.8 : a <= 2 ? 0.45 : 1.35);
            if (s.owed && !(a && a <= 2)) x += Math.min(2.6, s.owed);
            else if (s.owed && d < 0) x -= 0.3;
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
            owed: rubs.at(-1) > 0.8 ? rubs.at(-1) : 0,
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
      v: o.slots.map(({ fix, ...n }) => (n.m === null ? n : { ...n, m: ps[i++] })),
      cost: beam[0].cost / slots.length,
    };
  };

  /* ---------- one part, and all of them ---------- */
  /* the lead's opening, coming in later and moved by steps, wherever it fits best */
  const echoing = (o, lead, end) => {
    const { mt, pcs, home, lane, cads, r } = o,
      F = [...new Set(pcs.map(p => mod(p - home, 12)))].sort((a, b) => a - b),
      n = F.length,
      step = m => {
        const x = m - home,
          i = F.indexOf(mod(x, 12));
        return i < 0 ? null : Math.floor(x / 12) * n + i;
      },
      pitch = k => home + 12 * Math.floor(k / n) + F[mod(k, n)],
      start = sung(lead)[0].t,
      from = start - mod(start, mt.bar),
      firstRest = cads.find(c => c.t > start + mt.bar),
      long = Math.min(
        firstRest ? firstRest.t + firstRest.len - from : Infinity,
        mt.bar * 3,
        Math.max(mt.bar, (end - from) * 0.5),
      );
    let best = null;
    for (const late of [mt.bar / 2, mt.bar, mt.bar * 2]) {
      if (late % 12 || from + late + mt.bar > end) continue;
      const bit = slice(lead, from, Math.min(from + long, end - late), from + late);
      if (
        groups(bit).some(
          g => g.length > 1 && Math.floor(g[0].t / mt.bar) !== Math.floor((g.at(-1).t + g.at(-1).len - 1) / mt.bar),
        )
      )
        continue;
      if (sung(bit).length < 2) continue;
      for (let by = -3 * n; by <= 3 * n; by++) {
        const slots = bit.map(q =>
            q.m === null ? q : { ...q, fix: step(q.m) === null ? null : pitch(step(q.m) + by) },
          ),
          ps = slots.filter(q => q.m !== null).map(q => q.fix);
        if (ps.some(p => p === null || p < lane.lo || p > lane.hi)) continue;
        const got = sing({ ...o, slots, r: () => 0.5 }),
          // the plainest answers are the clearest: at the octave, then a fourth or fifth away
          kin = mod(by, n) === 0 ? 0 : n === 7 && [3, 4].includes(mod(by, n)) ? 0.25 : 0.6,
          s = got.cost + kin + (late === mt.bar ? 0 : 0.25) + r() * 0.5;
        if (!best || s < best.s) best = { s, slots, late, by, upTo: bit.at(-1).t + bit.at(-1).len };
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
    if (job === 'together') slots = lead.map(({ fix, ...n }) => ({ ...n, m: n.m === null ? null : 0 }));
    else if (job === 'bass') slots = finish(cads.reduce((v, c) => arrive(v, c.t), slowly(cads, end, mt, busy, r)));
    else if (job === 'echo') {
      const e = echoing(o, lead, end);
      if (!e) return null;
      const after = Math.min(e.upTo, stop);
      slots = [
        ...(e.slots[0].t ? [{ t: 0, len: e.slots[0].t, m: null }] : []),
        ...slice(e.slots, 0, stop),
        ...(after < stop
          ? answering(
              lead,
              others.map(q => q.v),
              after,
              stop,
              mt,
              busy,
              r,
            )
          : []),
      ];
      slots = finish(slots);
      note = { late: e.late, by: e.by };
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
     o: lead, others: lines already there [{id, v}], parts [{id, lo, hi, job}] from the top down with every part's id in order, mt, pcs, home, cads, busy, clash.
     Each version is {cost, parts: [{id, job, v, note}]}. */
  const ORDER = ['bass', 'echo', 'counter', 'together'];
  const write = (o, r = Math.random, tries = 10, want = 3) => {
    const end = Math.max(...o.lead.map(n => n.t + n.len)),
      row = id => o.order.indexOf(id),
      todo = o.parts.filter(p => ORDER.includes(p.job)).sort((a, b) => ORDER.indexOf(a.job) - ORDER.indexOf(b.job)),
      all = [];
    if (!todo.length || !sung(o.lead).length) return [];
    for (let i = 0; i < tries; i++) {
      const there = [{ id: o.leadId, v: o.lead }, ...(o.others || [])],
        parts = [];
      let cost = 0;
      for (const p of todo) {
        const others = there.map(q => ({ v: q.v, above: row(q.id) < row(p.id) })),
          got = writePart({ ...o, lane: p, job: p.job, others, r }, o.lead, others.slice(1), end);
        if (!got) continue;
        cost += got.cost;
        there.push({ id: p.id, v: got.v });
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
  const notes = (v, pcs) => {
    const on = N.lettering(pcs);
    const spell = m => {
      const p = N.plain(m);
      for (const st of [p.st, p.st - 1, p.st + 1]) {
        const z = { st, ac: on[mod(st, 7)] };
        if (z.ac !== null && N.midi(z) === m) return z;
      }
      return p;
    };
    return v.map(n => ({ p: n.m === null ? [] : [spell(n.m)], len: n.len, ...(n.trip ? { trip: n.trip } : {}) }));
  };

  const api = { JOBS, line, sung, at, weight, cadences, restful, slice, write, compare, notes, rub };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Counterpoint = api;
})(typeof self !== 'undefined' ? self : this);
