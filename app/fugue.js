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
    const last = v.at(-1);
    return {
      v: line.filter(n => n.t <= last.t),
      last,
      end: last.t + last.len,
      every: Math.max(1, Math.ceil(last.t / mt.bar)),
    };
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

  /* To start with: your part, then its neighbors, home and away by turns, each as the one before finishes */
  const plan = (sub, { pcs, home, own, ids }) => {
    const row = id => ids.indexOf(id),
      rest = ids.filter(id => id !== own).sort((a, b) => Math.abs(row(a) - row(own)) - Math.abs(row(b) - row(own))),
      away = awayFrom(pcs, home);
    return [own, ...rest]
      .slice(0, 4)
      .map((id, i) => ({ id, bar: i * sub.every, level: i % 2 ? away : home, how: 'mode' }));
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
     o: line (the subject's), parts [{id, lo, hi}] from the top down, plan [{id, bar, level, how}], mt, pcs, home, busy, clash.
     The first in the plan is the subject as written. Each version is {cost, bars, voices: [{id, v, out, blocks}], counter: {turned, moved, of}}. */
  const write = (o, r = Math.random, tries = 14, want = 3) => {
    const { mt, pcs, home, busy = 1, clash = 1 } = o,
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
          return { ...e, i, at, v: later(q.v, at), out: q.out, over: at + sub.end };
        }),
      final = entries.at(-1),
      fin = final.at + sub.last.t,
      stop = fin + sub.last.len,
      bars = Math.ceil(stop / mt.bar),
      upto = i => entries[i + 1]?.at ?? bars * mt.bar,
      /* whichever entry is newest is the one to listen to */
      lead = entries.flatMap((e, i) => C.slice(e.v, e.at, upto(i))),
      note = C.at(final.v, fin),
      ends = [
        { t: fin, len: sub.last.len, m: note.m, how: C.restful(pcs, home).includes(note.m % 12) ? 'resolve' : 'pass' },
      ];
    /* while an entry has moved the whole mode, everyone goes with it, and with whatever the subject does to it */
    const away = [],
      bent = [];
    entries.forEach((e, i) => {
      const own = lead.filter(n => n.t >= e.at && n.t < upto(i)),
        far = e.how !== 'mode' && e.level !== home,
        scale = far ? pcs.map(p => mod(p + e.level - home, 12)) : pcs,
        altered = C.excursions(own, scale, mt);
      bent.push(...C.bends(own, scale));
      for (let t = e.at; t < upto(i); t += mt.bar) {
        const x = altered.find(q => q.t === t),
          here = C.sung(C.marked(own, mt)).filter(n => n.t < t + mt.bar && n.t + n.len > t);
        if (x) away.push({ ...x, pcs: scale });
        else if (far && here.length)
          away.push({
            t,
            end: t + mt.bar,
            bent: [],
            at: () => scale,
            ...C.read(here, t, t + mt.bar, [], new Set(scale), mt, q => (q === e.level && t === e.at ? 0.15 : 0)),
          });
      }
    });
    const base = { lead, mt, pcs, home, cads: ends, clash, busy, bent, away, r };
    base.says = C.harmony(base, away);
    const hears = (id, voices) =>
        voices.filter(q => q.id !== id && q.v.length).map(q => ({ v: C.marked(q.v, mt), above: row(q.id) < row(id) })),
      fixed = v => v.map(({ st, ...n }) => (n.m === null ? n : { ...n, fix: n.m, sure: true })),
      /* arrive with the entry's last note, and hold it as long */
      landing = (v, t) => [...C.slice(v, 0, t).filter(n => n.t < t), { t, len: sub.last.len, m: 0 }],
      all = [];

    for (let k = 0; k < tries; k++) {
      const voices = entries.map(e => ({ id: e.id, out: e.out, v: e.v })),
        blocks = entries.map((e, i) => [
          { kind: i === 0 ? 'subject' : e.level === home ? 'subject' : 'answer', from: e.at, to: e.over },
        ]);
      let cost = 0,
        counter = null,
        failed = false;
      /* the countersubject: what the first part does against the second entry. It's kept, and goes against each later entry in turn. */
      const [a, b] = entries,
        room = b && b.at + sub.last.t - a.over;
      let tune = null;
      if (b && room >= mt.bar / 2) {
        const against = { v: C.marked(b.v, mt).map(n => ({ ...n, flip: true })), above: row(b.id) < row(a.id) };
        /* several, and the one with the best shape for what it costs. The smoothest is seldom the one you'd remember. */
        let got = null;
        for (let i = 0; i < 6; i++) {
          const slots = landing(C.answering(b.v, [], a.over, b.over, mt, busy, r), b.at + sub.last.t).filter(
              n => n.t >= a.over,
            ),
            x = C.sing({
              ...base,
              bold: bold[clash],
              lane: lane(a.id),
              job: 'counter',
              others: [against],
              slots: [...fixed(a.v), ...slots],
            }),
            s = x && x.cost + plainness(x.v.filter(n => n.t >= a.over)) * bold[clash];
          if (x && (!got || s < got.s)) got = { ...x, s };
        }
        if (got) {
          const v = got.v.filter(n => n.t >= a.over),
            home0 = later(back(v, b, o), -b.at);
          tune = home0;
          voices[0].v = [...a.v, ...v];
          blocks[0].push({ kind: 'counter', from: a.over, to: b.over });
          const low = Math.min(...C.sung(v).map(n => n.m)) - Math.max(...C.sung(b.v).map(n => n.m)),
            // the same thing on the other side: above if it was below, and below if it was above
            turned = lift(
              v,
              against.above
                ? Math.ceil(-low / 12)
                : -Math.ceil((Math.max(...C.sung(v).map(n => n.m)) - Math.min(...C.sung(b.v).map(n => n.m))) / 12),
            );
          counter = { turned: rubs(b.v, turned, mt).at.length, straight: rubs(b.v, v, mt).at.length, moved: 0, of: 0 };
        }
      }
      if (tune)
        for (let i = 1; i < entries.length - 1; i++) {
          const me = entries[i],
            next = entries[i + 1],
            from = me.over - next.at;
          const near = C.sung(me.v).at(-1).m,
            q = later(seat(moved(tune, next.level, next.how, o, false), lane(me.id), near).v, next.at).filter(
              n => n.t >= next.at + from,
            );
          if (!C.sung(q).length) continue;
          const slots = q.map(({ st, ...n }) => (n.m === null ? n : { ...n, fix: n.m })),
            gap = slots[0].t > me.over ? [{ t: me.over, len: slots[0].t - me.over, m: null }] : [],
            got = C.sing({
              ...base,
              lane: lane(me.id),
              job: 'counter',
              others: hears(me.id, voices),
              slots: [...fixed(me.v), ...gap, ...slots],
            });
          if (!got) continue;
          const v = got.v.filter(n => n.t >= me.over);
          C.sung(v).forEach((n, j) => {
            counter.of++;
            if (n.m !== C.sung(q)[j].m) counter.moved++;
          });
          voices[i].v = [...me.v, ...v];
          blocks[i].push({ kind: 'counter', from: me.over, to: next.over });
        }
      /* and then each is free until the end */
      entries.forEach((e, i) => {
        const have = voices[i].v.at(-1),
          from = have.t + have.len;
        if (from >= fin) return;
        const lowest = entries.every(q => row(q.id) <= row(e.id)),
          slots = landing(
            C.answering(
              lead,
              hears(e.id, voices).map(q => q.v),
              from,
              stop,
              mt,
              busy,
              r,
            ),
            fin,
          ).filter(n => n.t >= from),
          got = C.sing({
            ...base,
            lane: lane(e.id),
            bold: bold[clash] / 2,
            job: lowest ? 'bass' : 'counter',
            others: hears(e.id, voices),
            slots: [...fixed(voices[i].v), ...slots],
          });
        if (!got) return (failed = true);
        cost += got.cost;
        voices[i].v = [...voices[i].v, ...got.v.filter(n => n.t >= from)];
        blocks[i].push({ kind: 'free', from, to: stop });
      });
      if (failed) continue;
      /* judged as a whole, by what you'd hear on the beats */
      let rough = 0;
      voices.forEach((x, i) =>
        voices
          .slice(i + 1)
          .forEach(y => ((rough += rubs(x.v, y.v, mt).at.length), (rough += C.compare(x.v, y.v).perfect * 1.5))),
      );
      const full = voices.map((q, i) => ({
        ...q,
        v: entries[i].at ? [...waiting(entries[i].at, mt), ...q.v] : q.v,
        blocks: blocks[i],
      }));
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
      free = q =>
        q.voices.flatMap(p =>
          p.v
            .filter(n => !p.blocks.some(b => b.kind !== 'counter' && b.kind !== 'free' && n.t >= b.from && n.t < b.to))
            .map(n => `${p.id} ${n.t} ${n.m}`),
        );
    for (const q of all) {
      const mine = free(q);
      if (!out.some(x => (s => mine.filter(n => s.has(n)).length / (mine.length || 1) > 0.6)(new Set(free(x)))))
        out.push(q);
      if (out.length === want) break;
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

  const api = { plainness, WAYS, subject, awayFrom, moved, plan, rubs, overlaps, write };
  if (node) module.exports = api;
  else root.Fugue = api;
})(typeof self !== 'undefined' ? self : this);
