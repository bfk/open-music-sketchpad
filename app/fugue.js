/* Plans a fugue's exposition from a subject, and writes it. Pure functions, no DOM.
   The plan comes first: which part comes in when, from which note, and how the subject is moved there. The entries are then fixed, and their
   rhythm is always the subject's own. counterpoint.js writes everything around them.
   Lines are as in counterpoint.js: {t, len, m, st, trip}, in ticks. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports,
    N = node ? require('./notation.js') : root.Notation,
    C = node ? require('./counterpoint.js') : root.Counterpoint;
  const mod = (a, n) => ((a % n) + n) % n;

  /* How an entry gets to its new note.
     mode: by steps of the section's pitches, so it bends to fit. key: the whole mode moves with it. exact: the same, with no exceptions.
     In the first two, a fifth near the start of the subject is answered by home when the entry is on the fifth, so that home isn't lost at once. */
  const WAYS = ['mode', 'key', 'exact'];

  /* the subject: the line up to its last note. every is how many measures pass before the next entry, which may share the last note's downbeat. */
  const subject = (line, mt) => {
    const v = C.sung(line);
    if (v.length < 2) return null;
    const last = v.at(-1),
      end = last.t + last.len;
    /* rest: where the other parts settle under its last note. That's on the beat, even if the note itself isn't. */
    let rest = last.t;
    if (C.weight(rest, mt) < 0.5) {
      rest -= mod(rest, mt.bar);
      for (const b of mt.beats)
        if (rest + b <= last.t) rest += b;
        else break;
    }
    return { v: line.filter(n => n.t <= last.t), last, end, rest, every: Math.max(1, Math.ceil(last.t / mt.bar)) };
  };

  const scaleOf = (pcs, home) => [...new Set(pcs.map(p => mod(p - home, 12)))].sort((a, b) => a - b);
  /* Where to go for the answer: the fifth or the fourth, whichever has the same kind of chord on it as home, and the fifth if both do. So a
     Mixolydian subject is answered on the fourth, which is major too. Failing that, whichever can hold a chord, and then whatever there is. */
  const awayFrom = (pcs, home) => {
    const F = scaleOf(pcs, home),
      has = d => F.includes(mod(d, 12)),
      firm = d => has(d) && has(d + 7),
      kind = d => (firm(d) ? (has(d + 4) ? 'major' : has(d + 3) ? 'minor' : 'open') : ''),
      two = [7, 5];
    return mod(home + (two.find(d => kind(0) && kind(d) === kind(0)) ?? two.find(firm) ?? two.find(has) ?? 0), 12);
  };

  /* The line moved so that home becomes level. Octaves are chosen later. head: whether the start of it may be adjusted. */
  const moved = (line, level, how, { pcs, home, mt }, head = true) => {
    const F = scaleOf(pcs, home),
      n = F.length,
      up = mod(level - home, 12),
      by = F.indexOf(up),
      on = N.lettering(pcs),
      letter = pc => on.findIndex((ac, l) => ac !== null && mod(N.midi({ st: l, ac }), 12) === pc),
      far = mod(letter(level) - letter(home), 7),
      lettered = letter(level) >= 0 && letter(home) >= 0,
      bent = C.bends(line, pcs),
      first = C.sung(line)[0];
    let answered = false; // the first time the fifth is heard, with any repeats
    let was = null;
    return line.map(q => {
      if (q.m === null) return q;
      const bend = bent.find(b => b.t === q.t)?.by || 0,
        x = q.m - bend - home,
        fifth = mod(q.m - home, 12) === 7;
      let special = false;
      if (head && how !== 'exact' && up === 7 && fifth && q.t < first.t + mt.bar && (!answered || was === q.m))
        special = answered = true;
      was = q.m;
      const { st, ...z } = q,
        s = st === undefined || !lettered ? {} : { st: st + (special ? 7 - far : far) };
      if (special) return { ...z, m: q.m + 5, ...s };
      if (how !== 'mode' || by < 0) return { ...z, m: q.m + up, ...s };
      let i = F.indexOf(mod(x, 12));
      if (i < 0) i = F.reduce((a, f, j) => (Math.abs(f - mod(x, 12)) < Math.abs(F[a] - mod(x, 12)) ? j : a), 0);
      const k = Math.floor(x / 12) * n + i + by;
      /* a note you've altered goes to its exact place, if that's on the same letter. Bending the new note as far would make an F♭ of a B♭. */
      const plain = home + 12 * Math.floor(k / n) + F[mod(k, n)],
        real = q.m + up;
      return { ...z, m: !bend ? plain : Math.abs(real - plain) <= 1 ? real : plain + bend, ...s };
    });
  };
  const lift = (line, oct) =>
    line.map(n =>
      n.m === null ? n : { ...n, m: n.m + 12 * oct, ...(n.st === undefined ? {} : { st: n.st + 7 * oct }) },
    );
  const later = (line, t) => line.map(n => ({ ...n, t: n.t + t }));
  /* In the octave that suits a part best. out is how far it still goes beyond the range, in semitones. near: a pitch to stay close to. */
  const seat = (line, { lo, hi }, near = (lo + hi) / 2) => {
    const ms = C.sung(line).map(n => n.m);
    let best = null;
    if (!ms.length) return { v: line, out: 0 };
    const a = Math.min(...ms),
      b = Math.max(...ms);
    for (let o = -6; o <= 6; o++) {
      const out = Math.max(0, lo - a - 12 * o) + Math.max(0, b + 12 * o - hi),
        s = out * 50 + Math.abs((a + b) / 2 + 12 * o - near);
      if (!best || s < best.s) best = { s, out, o };
    }
    return { v: lift(line, best.o), out: best.out };
  };

  /* To start with: your part, then its neighbors, home and away by turns, each as the one before finishes. link: measures to leave before the
     third, where it has to find its way home again. */
  const plan = (sub, { pcs, home, own, ids, link = 0 }) => {
    const row = id => ids.indexOf(id),
      rest = ids.filter(id => id !== own).sort((a, b) => Math.abs(row(a) - row(own)) - Math.abs(row(b) - row(own))),
      away = awayFrom(pcs, home);
    return [own, ...rest]
      .slice(0, 4)
      .map((id, i) => ({ id, bar: i * sub.every + (i > 1 ? link : 0), level: i % 2 ? away : home, how: 'mode' }));
  };
  /* How long it all is, and where nobody has the subject. A gap between entries is a link, and so are the measures in tail, after the last one.
     They lead to one more, to finish in. All in measures. */
  const shape = (sub, plan, tail, mt) => {
    const e = [...plan].sort((a, b) => a.bar - b.bar),
      last = e.at(-1).bar + sub.every,
      links = e
        .slice(1)
        .map((q, i) => ({ from: e[i].bar + sub.every, to: q.bar }))
        .filter(q => q.to > q.from);
    if (tail) links.push({ from: last, to: last + tail, close: true });
    return { links, bars: tail ? last + tail + 1 : Math.ceil((e.at(-1).bar * mt.bar + sub.end) / mt.bar) };
  };
  /* The bit of the subject to build links from: a couple of beats from near its end, with the most going on in them */
  const cell = (sub, mt) => {
    const long = mt.beats.length > 2 ? mt.beats[0] + mt.beats[1] : mt.bar,
      starts = [];
    for (let t = 0; t < sub.end; t += mt.bar) {
      let p = t;
      for (const b of mt.beats) (starts.push(p), (p += b));
    }
    let best = null;
    for (const from of starts) {
      if (from + long > Math.max(sub.end, long) || !C.sung(sub.v).some(n => n.t === from)) continue;
      const v = sub.v.filter(n => n.t >= from && n.t < from + long).map(n => ({ ...n, t: n.t - from }));
      if (v.at(-1).t + v.at(-1).len > long) v[v.length - 1] = { ...v.at(-1), len: long - v.at(-1).t };
      const ms = C.sung(v).map(n => n.m);
      if (ms.length < 2) continue;
      const s =
        Math.min(ms.length, 6) * 0.5 +
        new Set(v.map(n => n.len)).size * 0.6 +
        (ms.some((m, i) => i && Math.abs(m - ms[i - 1]) > 2) ? 0.5 : 0) +
        (from / sub.end) * 2.5;
      if (!best || s > best.s) best = { s, v, long };
    }
    return best;
  };

  /* Where two lines rub on the beats that matter, leaving out notes on their way through. deep: with the second an octave or more below. */
  const rubs = (a, b, mt) => {
    const A = C.marked(a, mt),
      B = C.marked(b, mt),
      out = [];
    let all = 0;
    for (const t of [...new Set([...C.sung(A), ...C.sung(B)].map(n => n.t))].sort((x, y) => x - y)) {
      if (C.weight(t, mt) < 0.5) continue;
      const x = C.at(A, t),
        y = C.at(B, t);
      if (!x || !y) continue;
      all++;
      if (!x.pass && !y.pass && [1, 2, 6, 10, 11].includes(Math.abs(x.m - y.m) % 12)) out.push(t);
    }
    return { at: out, all };
  };
  /* What happens if the subject comes in on top of itself, at home or away, before it has finished. It's for choosing with: a rub isn't a fault. */
  const overlaps = (sub, o) => {
    const out = [];
    for (let bar = 1; bar < sub.every; bar++)
      for (const level of new Set([o.home, awayFrom(o.pcs, o.home)])) {
        const q = rubs(sub.v, later(moved(sub.v, level, 'mode', o), bar * o.mt.bar), o.mt);
        if (q.all) out.push({ bar, level, ...q });
      }
    return out;
  };

  /* Several versions of the exposition, best first.
     o: line (the subject's), parts [{id, lo, hi}] from the top down, plan [{id, bar, level, how, rest}], tail, mt, pcs, home, busy, clash.
     The first in the plan is the subject as written. rest: a part is silent wherever it has nothing given to do.
     Each version is {cost, bars, voices: [{id, v, out, blocks}], counter: {turned, moved, of}}. */
  const write = (o, r = Math.random, tries = 10, want = 3) => {
    const { mt, pcs, home, busy = 1, clash = 1, tail = 0 } = o,
      sub = subject(o.line, mt);
    if (!sub) return [];
    const row = id => o.parts.findIndex(p => p.id === id),
      lane = id => o.parts[row(id)],
      entries = [...o.plan]
        .sort((a, b) => a.bar - b.bar)
        .map((e, i) => {
          const at = e.bar * mt.bar,
            // yours stays where you wrote it
            q = i ? seat(moved(sub.v, e.level, e.how, o), lane(e.id)) : { v: sub.v, out: 0 };
          return { ...e, at, v: later(q.v, at), out: q.out, over: at + sub.end };
        }),
      { bars, links } = shape(sub, o.plan, tail, mt),
      final = entries.at(-1),
      fin = tail ? (bars - 1) * mt.bar : final.at + sub.rest,
      stop = tail ? bars * mt.bar : final.over,
      lastNote = C.at(final.v, final.at + sub.last.t),
      ends = [
        {
          t: fin,
          len: stop - fin,
          m: tail ? home : lastNote.m,
          how: tail || C.restful(pcs, home).includes(lastNote.m % 12) ? 'resolve' : 'pass',
        },
      ],
      /* whichever entry is newest is the one to listen to */
      turns = entries.map((e, i) => ({
        from: e.at,
        to: Math.min(entries[i + 1]?.at ?? Infinity, (e.bar + sub.every) * mt.bar + (links.length ? 0 : mt.bar)),
        v: e.v,
        level: e.level,
        far: e.how !== 'mode' && e.level !== home,
      }));
    /* What everyone goes by: the newest tune, its harmony, and where it leaves the mode. While an entry has moved the whole mode, they go with
       it, and with whatever the subject does to it. */
    const setting = turns => {
      const lead = turns.flatMap(q => C.slice(q.v, q.from, q.to)).sort((a, b) => a.t - b.t),
        away = [],
        bent = [];
      for (const q of turns) {
        const own = lead.filter(n => n.t >= q.from && n.t < q.to),
          scale = q.far ? pcs.map(p => mod(p + q.level - home, 12)) : pcs;
        if (!C.sung(own).length) continue;
        const altered = C.excursions(own, scale, mt);
        bent.push(...C.bends(own, scale));
        for (let t = q.from - mod(q.from, mt.bar); t < q.to; t += mt.bar) {
          if (away.some(x => x.t === t)) continue;
          const x = altered.find(z => z.t === t),
            here = C.sung(C.marked(own, mt)).filter(n => n.t < t + mt.bar && n.t + n.len > t);
          if (x) away.push({ ...x, pcs: scale });
          else if (q.far && here.length)
            away.push({
              t,
              end: t + mt.bar,
              bent: [],
              at: () => scale,
              ...C.read(here, t, t + mt.bar, [], new Set(scale), mt, z => (z === q.level && t === q.from ? 0.15 : 0)),
            });
        }
      }
      const base = { lead, mt, pcs, home, cads: ends, close: !!tail, clash, busy, bent, away, r };
      return { ...base, says: C.harmony(base, away) };
    };
    const first = setting(turns),
      bit = links.length ? cell(sub, mt) : null,
      hears = (id, voices) =>
        voices
          .filter(q => q.id !== id && q.given.length)
          .map(q => ({ v: C.marked(whole(q), mt), above: row(q.id) < row(id) })),
      fixed = v => v.map(({ st, ...n }) => (n.m === null ? n : { ...n, fix: n.m, sure: true })),
      /* settle with the entry, on the beat, and hold to its end */
      landing = (v, t, end) => [...C.slice(v, 0, t).filter(n => n.t < t), { t, len: end - t, m: 0 }],
      all = [];

    for (let k = 0; k < tries; k++) {
      /* given: what each part has been told to play, in pieces {kind, from, to, v}. The rest is filled in at the end. */
      const voices = entries.map((e, i) => ({
        id: e.id,
        out: e.out,
        given: [{ kind: i === 0 || e.level === home ? 'subject' : 'answer', from: e.at, to: e.over, v: e.v }],
      }));
      let cost = 0,
        counter = null,
        failed = false;
      /* the countersubject: what the first part does against the second entry. It's kept, and goes against each later entry in turn. */
      const [a, b] = entries,
        room = b && b.at + sub.rest - a.over;
      let tune = null;
      if (b && room >= mt.bar / 2) {
        const against = { v: C.marked(b.v, mt).map(n => ({ ...n, flip: true })), above: row(b.id) < row(a.id) },
          from = Math.max(a.over, b.at); // a link may come first
        /* several, and the one with the best shape for what it costs. The smoothest is seldom the one you'd remember. */
        let got = null;
        for (let i = 0; i < 6; i++) {
          const slots = landing(C.answering(b.v, [], from, b.over, mt, busy, r), b.at + sub.rest, b.over).filter(
              n => n.t >= from,
            ),
            x = C.sing({
              ...first,
              bold: bold[clash],
              lane: lane(a.id),
              job: 'counter',
              others: [against],
              slots: [...fixed(a.v), ...slots],
            }),
            s = x && x.cost + plainness(x.v.filter(n => n.t >= from)) * bold[clash];
          if (x && (!got || s < got.s)) got = { ...x, s };
        }
        if (got) {
          const v = got.v.filter(n => n.t >= from),
            ms = q => C.sung(q).map(n => n.m),
            // the same thing on the other side: above if it was below, and below if it was above
            turned = lift(
              v,
              against.above
                ? Math.ceil((Math.max(...ms(b.v)) - Math.min(...ms(v))) / 12)
                : -Math.ceil((Math.max(...ms(v)) - Math.min(...ms(b.v))) / 12),
            );
          tune = later(back(v, b, o), -b.at);
          voices[0].given.push({ kind: 'counter', from, to: b.over, v });
          counter = { turned: rubs(b.v, turned, mt).at.length, straight: rubs(b.v, v, mt).at.length, moved: 0, of: 0 };
        }
      }
      if (tune)
        for (let i = 1; i < entries.length - 1; i++) {
          const me = entries[i],
            next = entries[i + 1],
            near = C.sung(me.v).at(-1).m,
            q = later(seat(moved(tune, next.level, next.how, o, false), lane(me.id), near).v, next.at).filter(
              n => n.t >= me.over,
            );
          if (!C.sung(q).length) continue;
          const slots = q.map(({ st, ...n }) => (n.m === null ? n : { ...n, fix: n.m })),
            got = C.sing({
              ...first,
              lane: lane(me.id),
              job: 'counter',
              others: hears(me.id, voices),
              slots: [...fixed(me.v), ...slots],
            });
          if (!got) continue;
          const v = got.v.filter(n => n.t >= me.over);
          C.sung(v).forEach((n, j) => {
            counter.of++;
            if (n.m !== C.sung(q)[j].m) counter.moved++;
          });
          voices[i].given.push({ kind: 'counter', from: v[0].t, to: next.over, v });
        }
      /* The links: a small stretto on the end of the subject. The parts take it up a beat apart, and in each new measure it moves by a step,
         the same way every time. */
      const also = [];
      if (bit)
        for (const l of links) {
          const from = l.from * mt.bar,
            to = l.to * mt.bar,
            // whoever has just had the subject waits for the others
            ready = entries.map((e, i) => i).filter(i => entries[i].at < from),
            order = [...ready].sort((x, y) => entries[x].at - entries[y].at),
            way = r() < 0.7 ? -1 : 1,
            scale = scaleOf(pcs, home),
            began = {};
          for (let bar = from, round = 0; bar < to; bar += mt.bar, round++) {
            let t = bar;
            for (let j = 0; j < Math.min(order.length, mt.beats.length); j++) {
              const i = order[(j + (order.length > mt.beats.length ? round : 0)) % order.length],
                x = voices[i],
                at = t;
              t += mt.beats[j];
              if (at + bit.long > to || x.given.some(g => g.from < at + bit.long && g.to > at)) continue;
              const before = x.given.flatMap(g => C.sung(g.v)).filter(n => n.t < at),
                near = before.length ? before.reduce((p, n) => (n.t > p.t ? n : p)).m : undefined,
                levels = began[i] === undefined ? scale.map((_, d) => d) : [mod(began[i] + way * round, scale.length)];
              let best = null;
              for (const d of levels) {
                const v = later(seat(moved(bit.v, mod(home + scale[d], 12), 'mode', o, false), lane(x.id), near).v, at),
                  got = C.sing({
                    ...first,
                    r: () => 0.5,
                    lane: lane(x.id),
                    job: 'counter',
                    others: hears(x.id, voices),
                    slots: fixed(v),
                  });
                if (!got) continue;
                const jump = near === undefined ? 0 : Math.abs(C.sung(v)[0].m - near),
                  s = got.cost + Math.max(0, jump - 4) * 0.12 + r() * 0.5;
                if (!best || s < best.s) best = { s, v, d };
              }
              if (!best) continue;
              if (began[i] === undefined) began[i] = mod(best.d - way * round, scale.length);
              x.given.push({ kind: 'link', from: at, to: at + bit.long, v: best.v });
              also.push({ from: at, to: at + bit.long, v: best.v, level: home, far: false });
            }
          }
        }
      const base = also.length
        ? setting([...turns, ...also.map((q, i) => ({ ...q, to: Math.min(q.to, also[i + 1]?.from ?? Infinity) }))])
        : first;
      /* and then whatever is still empty, until the end */
      entries.forEach((e, i) => {
        const x = voices[i];
        x.given.sort((p, q) => p.from - q.from);
        const lowest = entries.every(q => row(q.id) <= row(e.id)),
          slots = [],
          free = [];
        let now = e.at;
        const fill = to => {
          if (to <= now) return;
          const last = to === stop,
            settle = last && now <= fin,
            until = settle ? fin : to;
          if (until > now)
            slots.push(
              ...(e.rest
                ? [{ t: now, len: until - now, m: null }]
                : C.answering(
                    base.lead,
                    hears(e.id, voices).map(q => q.v),
                    now,
                    until,
                    mt,
                    busy,
                    r,
                  )),
            );
          if (settle) slots.push({ t: fin, len: stop - fin, m: 0 });
          if (!e.rest || settle) free.push({ kind: 'free', from: e.rest ? fin : now, to });
        };
        for (const g of x.given) {
          fill(g.from);
          slots.push(...fixed(g.v));
          now = g.v.at(-1).t + g.v.at(-1).len;
        }
        if (e !== final || tail) fill(stop);
        if (!free.length) return;
        const got = C.sing({
          ...base,
          bold: bold[clash] / 2,
          lane: lane(e.id),
          job: lowest ? 'bass' : 'counter',
          others: hears(e.id, voices),
          slots,
        });
        if (!got) return (failed = true);
        cost += got.cost;
        // what was given stays exactly as it was, letters and all
        const was = new Map(x.given.flatMap(g => g.v).map(n => [n.t, n]));
        x.done = got.v.map(n => was.get(n.t) || n);
        x.given.push(...free);
        x.given.sort((p, q) => p.from - q.from);
      });
      if (failed) continue;
      const full = voices.map((q, i) => ({
        id: q.id,
        out: q.out,
        v: [...waiting(entries[i].at, mt), ...whole(q)],
        blocks: q.given.map(({ kind, from, to }) => ({ kind, from, to })),
      }));
      /* judged as a whole, by what you'd hear on the beats */
      let rough = 0;
      full.forEach((x, i) =>
        full.slice(i + 1).forEach(y => {
          rough += rubs(x.v, y.v, mt).at.length + C.compare(x.v, y.v).perfect * 1.5;
        }),
      );
      const last = new Set(full.map(q => C.sung(q.v).at(-1).m % 12));
      if ([...last].some(p => last.has((p + 4) % 12) && last.has((p + 8) % 12))) rough += 20; // no ending on an augmented chord
      all.push({
        cost:
          cost / entries.length +
          (rough * [1, 0.6, 0.2][clash]) / bars +
          (counter ? counter.turned * 0.4 + counter.moved * 0.15 : 0),
        bars,
        counter,
        voices: full.sort((x, y) => row(x.id) - row(y.id)),
      });
    }
    all.sort((x, y) => x.cost - y.cost);
    const out = [],
      made = q =>
        q.voices.flatMap(p =>
          p.v
            .filter(n => p.blocks.some(b => !['subject', 'answer'].includes(b.kind) && n.t >= b.from && n.t < b.to))
            .map(n => `${p.id} ${n.t} ${n.m}`),
        );
    for (const q of all) {
      const mine = made(q),
        like = x => {
          const s = new Set(made(x));
          return mine.filter(n => s.has(n)).length / (mine.length || 1) > 0.6;
        };
      if (!out.some(like)) out.push(q);
      if (out.length === want) break;
    }
    return out;
  };
  /* everything a part has so far, with rests where there's nothing yet */
  const whole = q => {
    if (q.done) return q.done;
    const out = [];
    for (const n of q.given
      .filter(g => g.v)
      .flatMap(g => g.v)
      .sort((a, b) => a.t - b.t)) {
      const now = out.length ? out.at(-1).t + out.at(-1).len : n.t;
      if (n.t > now) out.push({ t: now, len: n.t - now, m: null });
      out.push(n);
    }
    return out;
  };
  /* how free a line is to leap, for few, some and many clashes */
  const bold = [0.4, 0.8, 1];
  /* What makes a line easy to forget: staying in a small space, never leaping, or coming back to its highest note. 0 is good. */
  const plainness = line => {
    const ms = C.sung(line).map(n => n.m);
    if (ms.length < 4) return 0;
    const top = Math.max(...ms),
      span = top - Math.min(...ms),
      leaps = ms.filter((m, i) => i && Math.abs(m - ms[i - 1]) > 4).length;
    return (
      Math.max(0, 9 - span) * 0.12 +
      Math.max(0, span - 16) * 0.12 +
      (leaps ? 0 : 0.35) +
      (ms.filter(m => m === top).length - 1) * 0.15
    );
  };
  /* rests before a part comes in, a measure at a time */
  const waiting = (to, mt) => Array.from({ length: to / mt.bar }, (_, i) => ({ t: i * mt.bar, len: mt.bar, m: null }));
  /* the opposite of moved: a line written against an entry, as it would be against the subject at home */
  const back = (v, e, o) => {
    const F = scaleOf(o.pcs, o.home),
      n = F.length,
      up = mod(e.level - o.home, 12),
      by = F.indexOf(up);
    return v.map(({ st, ...q }) => {
      if (q.m === null) return q;
      if (e.how !== 'mode' || by < 0) return { ...q, m: q.m - up };
      const x = q.m - o.home,
        i = F.indexOf(mod(x, 12));
      if (i < 0) return { ...q, m: q.m - up };
      const k = Math.floor(x / 12) * n + i - by;
      return { ...q, m: o.home + 12 * Math.floor(k / n) + F[mod(k, n)] };
    });
  };

  const api = { plainness, WAYS, subject, awayFrom, moved, plan, shape, cell, rubs, overlaps, write };
  if (node) module.exports = api;
  else root.Fugue = api;
})(typeof self !== 'undefined' ? self : this);
