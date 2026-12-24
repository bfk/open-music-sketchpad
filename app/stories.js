/* Drafts with a story. Each has a reason for its order, and make() turns that into music with the kit from app.js (storyKit).
   They're different every time, but the argument stays the same.
   A story can offer a few choices of pitches: one mode throughout, or one shift between two modes that share some notes. The shared notes are heard alone in between.
   Electronics are placeholders for sounds to find; the voice is left for a poet. */
const Stories = (() => {
  const all = {};

  all.river = {
    n: 'River',
    p: 'A splash, rivulets, channels breaking off, one wide current, then a lake',
    choices: [
      {
        n: 'Whole tone, then Dorian',
        about:
          'Whole tone and Dorian on the same centre share three pitches. The channels narrow to those three, so the mode can change underneath them.',
        first: [0, 2, 4, 6, 8, 10],
        shared: [0, 2, 10],
        then: [0, 2, 3, 5, 7, 9, 10],
        rest: [0, 2, 7, 9],
      },
      {
        n: 'Whole tone, then Lydian',
        about:
          'Whole tone and Lydian on the same centre share their first four pitches. The channels narrow to those four, and the wide river opens out brighter.',
        first: [0, 2, 4, 6, 8, 10],
        shared: [0, 2, 4, 6],
        then: [0, 2, 4, 6, 7, 9, 11],
        rest: [0, 2, 7, 9],
      },
      {
        n: 'Whole tone, then Aeolian',
        about:
          'Whole tone and Aeolian on the same centre share four pitches. The channels narrow to those four, and the wide river comes out darker.',
        first: [0, 2, 4, 6, 8, 10],
        shared: [0, 2, 8, 10],
        then: [0, 2, 3, 5, 7, 8, 10],
        rest: [0, 2, 7, 10],
      },
      {
        n: 'Dorian throughout',
        about:
          'No change of mode. The channels narrow to three pitches of the Dorian scale, and the wide river gives the other four back.',
        first: [0, 2, 3, 5, 7, 9, 10],
        shared: [0, 2, 10],
        then: [0, 2, 3, 5, 7, 9, 10],
        rest: [0, 2, 7, 9],
      },
    ],
    make(k) {
      const {
        choice,
        D,
        R,
        rnd,
        ri,
        clamp,
        r1,
        full,
        free,
        root,
        P,
        pe,
        ke,
        el,
        Notation,
        Phase,
        field,
        meets,
        fixStaff,
        plan,
        put,
        cloud,
        loop,
        yOf,
        near,
      } = k;
      const fall = n => {
        const a = [[0, rnd(0.05, 0.2)]];
        for (let i = 1; i <= n; i++)
          a.push([i / n, clamp(0.12 + (0.8 * i) / n + (i < n ? rnd(-0.16, 0.1) : 0), 0.05, 0.95)]);
        return k.curve(a);
      };
      const [sp, rv, ch, wd, lk] = plan([
        ['Splash', 0.03, choice.first, 2, 'Everyone at once, loud, then let it scatter.'],
        [
          'Rivulets',
          0.22,
          choice.first,
          6,
          'Organised chaos. Chase the falling line, then find your own way down.',
          104,
        ],
        ['Channels', 0.225, choice.shared, 3, 'Break off one at a time. Keep your own loop, calmer than before.', 72],
        ['Wide river', 0.275, choice.then, 7, 'Slow, broad, side by side. Move as one current.', 54],
        ['Lake', 0.25, choice.rest, 4, 'One still surface. Small disturbances pass and it closes over them.', 54],
      ]);
      for (const [o, text] of [
        [sp, 'Splash'],
        [rv, ''],
        [ch, 'Let go, one part at a time'],
        [wd, 'Together'],
        [lk, 'Still'],
      ])
        k.cue(o, text);
      // splash: everyone falls at once, then droplets thin out
      {
        const d = sp.s.d;
        P.forEach(l => {
          put('line', l, sp, sp.t, Math.max(1.5, d * rnd(0.14, 0.24)), fall(2 + ri(2)));
          put('cloud', l, sp, free[l.id] || sp.t, d * 0.35, cloud(7 * full, 0.05, 0.95));
          put('cloud', l, sp, free[l.id] || sp.t, d * 0.4, cloud(2.5 * full, 0.2, 0.95));
        });
        put('cloud', pe, sp, sp.t, d * 0.3, cloud(10 * full, 0.05, 0.95, 'x'));
        put('cloud', pe, sp, free[pe?.id] || 0, d * 0.6, cloud(2 * full, 0.2, 0.9, 'x'));
        put('cloud', ke, sp, sp.t, d * 0.4, cloud(11 * full, 0.02, 0.98));
        put('sample', el, sp, sp.t, d, { text: 'Splash', gain: 0.8 });
      }
      // rivulets: falling lines pass down through the parts, with quick loops, cells and spray between
      {
        let t = rv.t + rnd(0, 2);
        const L = rv.s.d,
          falls = [];
        while (t < rv.e - 6) {
          falls.push(t);
          t += (rnd(13, 21) * (1 + (0.5 * (t - rv.t)) / L)) / Math.sqrt(full);
        }
        P.forEach((l, i) => {
          const mine = falls.map(f => f + i * rnd(1.3, 2.6));
          mine.forEach((f, j) => {
            if (!put('line', l, rv, f, rnd(4, 7.5), fall(3 + ri(4)))) return;
            const a = free[l.id] + rnd(0.3, 2),
              z = (mine[j + 1] ?? rv.e) - 0.5,
              u = (a - rv.t) / L;
            if (z - a < 4 || R() > (1.25 - 0.55 * u) * full + 0.15) return;
            const q = R();
            if (q < 0.4) put('loop', l, rv, a, z - a, loop(rv, l, 5 + ri(5), 3 + ri(2), { mode: 'shift', groups: 2 }));
            else if (q < 0.72)
              put(
                'cloud',
                l,
                rv,
                a,
                z - a,
                cloud(rnd(2, 5) * full * (1 - 0.4 * u), rnd(0.05, 0.3), rnd(0.65, 0.95), R() < 0.6 ? 'dot' : 'dash'),
              );
            else
              put('cell', l, rv, a, z - a, {
                notes: field(rv.s, l, 5 + ri(2)).sort((a, b) => b - a),
                speed: 2,
                text: 'In order, tumbling',
              });
          });
        });
        for (const [l, m] of [
          [ke, 'dot'],
          [pe, 'x'],
        ])
          if (l) {
            let a = rv.t + rnd(1, 5);
            while (a < rv.e - 4) {
              const u = (a - rv.t) / L,
                e = put(
                  'cloud',
                  l,
                  rv,
                  a,
                  rnd(7, 16),
                  cloud(rnd(2, 6) * full * (1 - 0.55 * u), rnd(0.05, 0.3), rnd(0.6, 0.95), m),
                );
              if (!e) break;
              a = free[l.id] + rnd(2, 8) * (1 + u);
            }
          }
        put('sample', el, rv, rv.t + rnd(2, 8), L * 0.8, { text: 'Running water, close', gain: 0.5 });
      }
      // channels: each part leaves the torrent in turn for a loop of its own length
      {
        const L = ch.s.d,
          ord = [...P].sort(() => R() - 0.5),
          len = [7, 9, 10, 11, 8, 12].sort(() => R() - 0.5);
        ord.forEach((l, i) => {
          const go = ch.t + L * (0.04 + (0.5 * i) / Math.max(1, ord.length));
          if (go - ch.t > 3) {
            (ch.s.starts ??= {})[l.id] = r1(go - ch.t);
            put('cell', l, ch, ch.t, go - ch.t - 0.5, {
              notes: field(rv.s, l, 4).sort((a, b) => b - a),
              speed: i > 1 ? 1 : 2,
              text: 'In order, slowing',
            });
          }
          const sp = len[i % 6],
            x = loop(ch, l, sp, 2 + ri(2), { unfold: R() < 0.5 ? 'none' : 'build' });
          let d = (ch.e - go) * rnd(0.8, 1);
          const M = meets({ ...x, t: go, d: 1 }, ch.e - go - 1).filter(m => m > 8);
          if (M.length) d = M.reduce((a, m) => (Math.abs(m - d) < Math.abs(a - d) ? m : a));
          put('loop', l, ch, go, d, x);
          if (ch.e - free[l.id] > 12)
            put('hold', l, ch, free[l.id] + 2, rnd(7, 14), { y: yOf(l, near(l, root, 0.5)), shape: 'dim' });
        });
        put('cloud', ke, ch, ch.t + L * rnd(0.1, 0.2), L * 0.25, cloud(0.8 * full, 0.2, 0.8));
        put('cloud', ke, ch, ch.t + L * rnd(0.6, 0.7), L * 0.22, cloud(0.5 * full, 0.1, 0.6));
        put('cloud', pe, ch, ch.t + L * rnd(0.25, 0.4), L * 0.3, cloud(0.5 * full, 0.3, 0.8, 'x'));
        put('hold', el, ch, ch.t + L * 0.35, L * 0.6, { y: 0.6, shape: 'swell' });
      }
      // wide river: one contour for every part, first drawn, then written out in parallel
      {
        const L = wd.s.d,
          bar = 240 / 54,
          bars = clamp(Math.round((L * 0.3) / bar), 1, 12),
          gap = Math.max(1.3, L * 0.02),
          ln = (L - 2 * bars * bar - 4 * gap) / 2,
          sc = [];
        for (let m = 30; m < 96; m++) if (wd.s.pcs.includes(m % 12)) sc.push(m);
        const off = [0, -4, -9, -14, -18, -21],
          ok = sc
            .map((_, i) => i)
            .filter(i =>
              P.every((l, q) => {
                const m = sc[i + (off[q] ?? -21)];
                return m >= l.lo && m <= l.hi;
              }),
            ),
          any = ok.length > 3;
        let at = any ? ok[ok.length >> 1] : 0;
        const lines = t => {
          if (ln < 4) return;
          const n = 4 + ri(3);
          let v = rnd(0.4, 0.6);
          const pts = Array.from({ length: n + 1 }, (_, i) => {
            v = clamp(v + rnd(-0.22, 0.22), 0.15, 0.85);
            return [Math.round((i / n) * 1000) / 1000, Math.round(v * 1000) / 1000];
          });
          P.forEach(l => put('line', l, wd, t, ln, { pts }));
        };
        const written = (t, dyn) => {
          const rh = [],
            tune = [];
          for (let b = 0; b < bars; b++)
            rh.push(...(b === bars - 1 ? [8] : [[8], [4, 4], [4, 4], [6, 2], [4, 2, 2]][ri(5)]));
          for (const [j, q] of rh.entries()) {
            if (any && j === rh.length - 1) {
              const c = ok.filter(x => [root % 12, (root + 7) % 12].includes(sc[x] % 12) && Math.abs(x - at) < 4);
              if (c.length) at = c.reduce((a, x) => (Math.abs(x - at) < Math.abs(a - at) ? x : a));
            }
            /* phrases come to rest on the root or fifth */ tune.push([at, q]);
            if (any) {
              const c = [-2, -1, -1, 1, 1, 2].map(x => at + x).filter(x => ok.includes(x));
              if (c.length) at = c[ri(c.length)];
            }
          }
          P.forEach((l, q) => {
            const o = off[q] ?? -21,
              n = tune.map(([i, u], j) => ({
                p: [Notation.plain(any ? sc[i + o] : near(l, root, 0.5))],
                len: u * 12,
                ...(j ? {} : { dyn }),
              }));
            const e = put('staff', l, wd, t, bars * bar, { abc: Notation.write(n, 96), meter: '4/4', bars });
            if (e) fixStaff(e);
          });
        };
        let t = wd.t;
        lines(t);
        t += Math.max(0, ln) + gap;
        written(t, 'mp');
        t += bars * bar + gap;
        lines(t);
        t += Math.max(0, ln) + gap;
        written(t, 'mf');
        put('cloud', ke, wd, wd.t + L * 0.12, L * 0.3, cloud(0.7 * full, 0.3, 0.9));
        put('cloud', ke, wd, wd.t + L * 0.55, L * 0.35, cloud(0.9 * full, 0.2, 0.9));
        put('cloud', pe, wd, wd.t + L * 0.3, L * 0.5, cloud(0.25 * full, 0.5, 0.9, 'x'));
        put('hold', el, wd, wd.t + L * 0.05, L * 0.9, { y: 0.85, shape: 'swell' });
      }
      // lake: shared breaths on open fifths; in the middle ones a part ripples, then the surface closes again
      {
        const L = lk.s.d,
          n = clamp(Math.round(L / 30), 2, 7),
          b = L / n,
          deg = [7, 2, 7, 0],
          tick = [...P].sort(() => R() - 0.5);
        for (let i = 0; i < n; i++) {
          const t = lk.t + i * b,
            mid = i > 0 && i < n - 1,
            w = mid ? tick[i % tick.length] : null;
          P.forEach((l, q) => {
            if (l === w) {
              const x = loop(lk, l, 5 + ri(4), 2, { unfold: 'thin' });
              put('hold', l, lk, t, b * 0.25, { y: yOf(l, near(l, root + (deg[q] ?? 0), 0.55)), shape: 'dim' });
              put('loop', l, lk, t + b * 0.3, b * 0.62, x);
            } else put('hold', l, lk, t, b * 0.92, { y: yOf(l, near(l, root + (deg[q] ?? 0), 0.55)), shape: 'swell' });
          });
          if (mid && ke && R() < 0.85)
            put('cloud', ke, lk, t + b * rnd(0.15, 0.4), b * rnd(0.2, 0.45), cloud(rnd(0.5, 1.4) * full, 0.05, 0.45));
          if (mid && pe && R() < 0.5)
            put('cloud', pe, lk, t + b * rnd(0.2, 0.5), b * 0.3, cloud(0.5 * full, 0.2, 0.6, 'x'));
        }
        put('sample', el, lk, lk.t + L * 0.1, L * 0.8, { text: 'Lake, almost still', gain: 0.35 });
        if (ke)
          put('cell', ke, lk, Math.max(free[ke.id] || 0, lk.e - Math.max(4, b * 0.2)), 5, {
            notes: [near(ke, root, 0.8)],
            speed: 0.4,
            text: 'One drop',
          });
      }
    },
  };

  all.zoo = {
    n: 'Zoo',
    p: 'The same walk between the cages, shorter each time, until feeding time',
    fields: 'Changes with each cage',
    about:
      'You walk between the cages to one tune. Each time it comes back it is half as long, so the animals close in. At feeding time they all come back at once and the conductor is the keeper. The tune returns at night, alone, with everything asleep around it.',
    make(k) {
      const {
        rnd,
        ri,
        full,
        free,
        root,
        P,
        pe,
        ke,
        el,
        Notation,
        field,
        voicing,
        plan,
        cue,
        put,
        write,
        cloud,
        curve,
        loop,
        yOf,
        near,
        tune,
        sing,
        own,
        late,
        shuffle,
      } = k;
      const walk = [0, 2, 4, 5, 7, 9, 10];
      const [gate, birds, path, cats, path2, apes, feed, night] = plan([
        ['Gates', 0.09, walk, 1, 'Out for a walk. Cheerful, not fast.', 100],
        [
          'Aviary',
          0.15,
          [0, 2, 4, 6, 7, 9, 11],
          6,
          'High, quick, never quite together. Answer another bird, then stop and listen.',
        ],
        ['Path', 0.05, walk, 1, 'The same walk. Somebody has gone ahead.', 100],
        [
          'Big cats',
          0.16,
          [0, 1, 3, 6, 7, 10],
          0,
          'Pacing. Long quiet, then the roar. Leave the silence after it alone.',
          60,
        ],
        ['Path again', 0.04, walk, 1, 'Walk a little quicker than you want to admit.', 100],
        [
          'Monkeys',
          0.16,
          [0, 2, 3, 5, 6, 8, 9],
          5,
          'Copy whoever went before you, a measure behind. Get the shape right, not the notes.',
          126,
        ],
        [
          'Feeding time',
          0.2,
          [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11],
          0,
          'Every animal at once. The conductor is the keeper, and decides when they have had enough.',
          null,
          { open: true },
        ],
        ['Night', 0.15, [0, 2, 4, 7, 9], 4, 'The gates are shut. Everything breathes.', 60],
      ]);
      cue(gate, 'Gates open');
      cue(birds);
      cue(path);
      cue(cats, 'Quiet');
      cue(path2);
      cue(apes);
      cue(feed, 'Feeding time');
      cue(night, 'Enough');
      const top = P.slice(0, Math.max(1, P.length >> 1)),
        low = P.slice(top.length).length ? P.slice(top.length) : P;
      // the walk, and its shorter returns
      const bars = k.clamp(Math.floor(gate.s.d / 4.8 - 0.5), 2, 10) & ~1 || 2,
        tn = tune(bars),
        part = n => {
          let u = 0;
          const o = [];
          for (const q of tn) {
            if (u >= n * 96) break;
            o.push(q);
            u += q[1];
          }
          return o;
        };
      top.forEach((l, i) => write(l, gate, gate.t, sing(tn, l, gate, { dyn: 'mp', text: i ? '' : 'Strolling' })));
      P.forEach(l => write(l, gate, gate.t + bars * 2.4, sing(tn, l, gate, { dyn: 'mf' })));
      if (ke)
        put(
          'loop',
          ke,
          gate,
          gate.t + 2.4,
          bars * 4.8 - 2.4,
          loop(gate, ke, 8, 2, { on: [2, 6], notes: [voicing(gate.s, ke, 3)], groups: 1 }),
        );
      put('loop', pe, gate, gate.t, bars * 4.8, loop(gate, pe, 8, 4, { on: [0, 2, 4, 6], notes: [50, 74], groups: 1 }));
      // aviary: calls and answers up high, one big wing beneath
      const call = (l, o, a, z) => {
        const q = ri(3),
          d = Math.min(z - a, rnd(5, 11));
        return q === 0
          ? put('cell', l, o, a, d + 3, { notes: field(o.s, l, 4 + ri(3)), speed: 2, text: 'Call, wait, call again' })
          : q === 1
            ? put('cloud', l, o, a, d, cloud(rnd(2, 5) * full, 0.03, 0.4, 'dash'))
            : put(
                'line',
                l,
                o,
                a,
                d * 0.6,
                curve(Array.from({ length: 7 }, (_, i) => [i / 6, i % 2 ? rnd(0.05, 0.2) : rnd(0.25, 0.5)])),
              );
      };
      top.concat(ke || []).forEach((l, i) => {
        let a = birds.t + 1 + i * rnd(1.5, 3.5);
        for (let n = 0; n < 40 && a < birds.e - 3; n++) {
          if (!call(l, birds, a, birds.e)) break;
          a = free[l.id] + rnd(1.5, 7) / Math.sqrt(full);
        }
      });
      low
        .filter(l => !top.includes(l))
        .forEach((l, i) => {
          const L = birds.s.d;
          put('hold', l, birds, birds.t + L * (0.25 + i * 0.12), L * rnd(0.25, 0.4), {
            y: yOf(l, near(l, root, 0.6)),
            shape: 'swell',
          });
        });
      put('sample', el, birds, birds.t + 2, birds.s.d * 0.8, { text: 'Real birds, very quiet', gain: 0.3 });
      put('cloud', pe, birds, birds.t + birds.s.d * 0.3, birds.s.d * 0.4, cloud(1.2 * full, 0.1, 0.6, 'dash'));
      top.forEach(l => write(l, path, path.t, sing(part(Math.max(1, bars >> 1)), l, path, { dyn: 'mp' })));
      // big cats: pacing loops low down, and two or three roars that everyone shares
      {
        const L = cats.s.d,
          n = L > 70 ? 3 : L > 30 ? 2 : 1,
          roars = Array.from({ length: n }, (_, i) => cats.t + L * (0.3 + (0.55 * i) / n));
        low.forEach((l, i) => {
          let a = cats.t + 1 + i * 2;
          for (const z of [...roars, cats.e]) {
            if (z - a > 5)
              put(
                'loop',
                l,
                cats,
                a,
                z - a - 1,
                loop(cats, l, 10 + i * 2, 2, { groups: 1, notes: [near(l, root, 0.15), near(l, root + 1, 0.15)] }),
              );
            a = z + Math.min(14, L * 0.13);
          }
        });
        const roar = [
          { len: 48, dyn: 'pp', h0: '<', text: 'Growl' },
          { len: 48, h1: true },
          { len: 72, dyn: 'ff', acc: true, text: 'Roar' },
          { len: 24, rest: 1 },
        ];
        for (const z of roars)
          for (const l of P)
            write(
              l,
              cats,
              Math.max(z, free[l.id] || 0),
              roar.map(({ rest, ...q }) => ({
                ...q,
                p: rest ? [] : [{ st: Notation.LINES[3][q.dyn === 'ff' ? 1 + ri(2) : 0], ac: 0 }],
              })),
              { lines: 3, heads: 'x' },
            );
        for (const z of roars) {
          put('cloud', pe, cats, z + 4, 4, cloud(9 * full, 0.05, 0.95, 'x'));
          if (ke)
            put('chord', ke, cats, z + 4, 7, {
              notes: [ke.lo, ke.lo + 1, ke.lo + 3, ke.lo + 6]
                .filter(m => cats.s.pcs.includes(m % 12))
                .concat(near(ke, root, 0))
                .filter((m, i, a) => a.indexOf(m) === i)
                .sort((a, b) => a - b),
              text: '',
              shape: 'dim',
            });
        }
      }
      if (low[0])
        write(
          low.at(-1),
          path2,
          path2.t,
          sing(part(Math.max(1, bars >> 2)), low.at(-1), path2, { dyn: 'p', text: 'Alone' }),
        );
      // monkeys: one measure of high, middle and low, passed down the line and copied a measure late
      {
        const bar = (4 * 60) / 126,
          order = shuffle(P),
          pat = () => {
            const o = [];
            let u = 0;
            while (u < 96) {
              const q = [12, 12, 24, 12, 6][ri(5)],
                len = Math.min(q, 96 - u);
              o.push({ len, p: k.R() < 0.22 ? [] : [{ st: Notation.LINES[3][ri(3)], ac: 0 }], stac: k.R() < 0.5 });
              u += len;
            }
            return o;
          };
        const rounds = apes.s.d > 60 ? 3 : 2,
          m = k.clamp(Math.floor(apes.s.d / rounds / bar) - P.length - 1, 2, 14),
          song = Array.from({ length: m }, pat);
        for (let round = 0; round < rounds; round++) {
          const t = apes.t + (round * apes.s.d) / rounds;
          order.forEach((l, i) =>
            write(
              l,
              apes,
              t + i * bar,
              song.flatMap((b, j) =>
                b.map((n, x) => ({
                  ...n,
                  ...(!j && !x ? { dyn: round ? 'f' : 'mp', text: i ? 'Copy' : 'Lead' } : {}),
                })),
              ),
              { lines: 3, heads: 'x' },
            ),
          );
          order.reverse();
        }
        put(
          'loop',
          pe,
          apes,
          apes.t + bar,
          apes.s.d - bar * 2,
          loop(apes, pe, 7, 4, { notes: [74, 50, 62, 50], lens: [7, 8, 9, 10] }),
        );
        if (ke)
          put('cell', ke, apes, apes.t + apes.s.d * 0.3, apes.s.d * 0.5, {
            notes: field(apes.s, ke, 5),
            speed: 2,
            text: 'Snatch at these',
          });
      }
      // feeding time: they come back one by one, and nothing stops until the keeper says so
      {
        const L = feed.s.d;
        shuffle(P).forEach((l, i) => {
          late(feed, l, i * L * 0.09);
          const o = own(feed, l),
            a = Math.max(o.t, free[l.id] || 0),
            bird = top.includes(l);
          const x = i % 3;
          if (bird && x !== 1) put('cloud', l, o, a, o.e - a, cloud(rnd(5, 8) * full, 0.03, 0.6, 'dash'));
          else if (x === 0)
            put(
              'line',
              l,
              o,
              a,
              o.e - a,
              curve(Array.from({ length: 10 }, (_, j) => [j / 9, j % 2 ? rnd(0.1, 0.35) : rnd(0.6, 0.92)])),
            );
          else
            put('cell', l, o, a, o.e - a, {
              notes: field(feed.s, l, 6),
              speed: 2,
              text: bird ? 'Call over everybody' : 'Growl, snatch, repeat',
            });
        });
        put('cloud', pe, feed, feed.t + L * 0.1, L * 0.9, cloud(8 * full, 0.05, 0.95, 'x'));
        if (ke) put('cloud', ke, feed, Math.max(feed.t + L * 0.2, free[ke.id] || 0), L, cloud(9 * full, 0.05, 0.95));
        put('sample', el, feed, feed.t + L * 0.3, L * 0.7, { text: 'Buckets, chains, a crowd', gain: 0.7 });
      }
      // night: slow breathing on open pitches, and the walk once more by one player
      {
        const L = night.s.d,
          who = top[ri(top.length)],
          n = k.clamp(Math.round(L / 14), 1, 9),
          b = L / n,
          deg = [7, 0, 9, 2];
        if (who) {
          const e = write(
            who,
            night,
            night.t + Math.min(b, L * 0.25),
            sing(part(Math.max(1, Math.min(bars >> 1, Math.floor((L * 0.5) / 4)))), who, night, {
              dyn: 'pp',
              text: 'One player, from far away',
            }),
          );
          if (e && night.e - free[who.id] > 6)
            put('hold', who, night, free[who.id] + 3, 9, { y: yOf(who, near(who, root, 0.35)), shape: 'dim' });
        }
        P.filter(l => l !== who).forEach((l, q) => {
          for (let i = 0; i < n; i++)
            put('hold', l, night, night.t + i * b + q * 0.8, b * 0.75, {
              y: yOf(l, near(l, root + deg[q % 4], 0.4)),
              shape: 'swell',
            });
        });
        put('sample', el, night, night.t + L * 0.15, L * 0.7, { text: 'Something turning over in straw', gain: 0.3 });
      }
    },
  };

  all.everest = {
    n: 'Everest',
    p: 'Climb as the air gets thinner, stand still, and come down with one fewer',
    fields: 'Climbs through the fifths',
    about:
      'The pitches climb a ladder of fifths while the music thins, so the summit is the farthest point from home and the quietest. The conductor decides how long to stay there. Base camp comes back exactly as it was, except that one part never returns to it.',
    make(k) {
      const {
        rnd,
        ri,
        full,
        free,
        root,
        P,
        pe,
        ke,
        el,
        r1,
        clamp,
        Notation,
        field,
        voicing,
        plan,
        cue,
        put,
        write,
        cloud,
        curve,
        loop,
        yOf,
        near,
        own,
        late,
        shuffle,
      } = k;
      const [camp, ice, face, death, top, down, home] = plan([
        ['Base camp', 0.12, [0, 2, 7], 1, 'Pack, check, wait for the weather. Ordinary work.', 84],
        ['Icefall', 0.14, [2, 4, 7, 9], 6, 'Move, stop, listen. Nothing here holds still.'],
        ['The long face', 0.23, [2, 4, 6, 9, 11], 2, 'Step, step, rest. Follow the rope in front of you.', 60],
        ['Thin air', 0.15, [4, 6, 11], 7, 'One note, then as many breaths as you need. Count them.', 44],
        ['Summit', 0.1, [1, 6, 11], 3, 'Still. The conductor decides how long you can stay.', null, { open: true }],
        ['Descent', 0.17, [0, 2, 4, 7, 9], 5, 'Tired feet. Most accidents happen here.', 60],
        ['Base camp', 0.09, [0, 2, 7], 1, "The same work as before. Leave the missing part's place empty.", 84],
      ]);
      cue(camp);
      cue(ice, 'Go');
      cue(face);
      cue(death, 'Slower');
      cue(top, 'There');
      cue(down, 'Turn round');
      cue(home);
      const lost = P.length > 1 ? P[ri(P.length)] : null,
        L = o => o.s.d;
      // base camp: loops that are kept, to come back later exactly
      const kit = new Map();
      [...P, pe]
        .filter(Boolean)
        .forEach((l, i) =>
          kit.set(l.id, loop(camp, l, [8, 6, 12, 10, 8][i % 5], 3, { mode: 'shift', every: 4, groups: i % 2 ? 1 : 2 })),
        );
      P.forEach((l, i) => put('loop', l, camp, camp.t + i * Math.min(5, L(camp) * 0.08), L(camp), kit.get(l.id)));
      put('loop', pe, camp, camp.t + L(camp) * 0.3, L(camp), kit.get(pe?.id));
      if (ke)
        put('chord', ke, camp, camp.t, L(camp) * 0.6, {
          notes: [near(ke, root, 0.1), near(ke, root + 7, 0.25), near(ke, root + 2, 0.45)].sort((a, b) => a - b),
          text: '',
          shape: 'dim',
        });
      put('sample', el, camp, camp.t, L(camp), { text: 'Tent canvas, a stove', gain: 0.4 });
      // icefall: short climbs that break off, with cracks underneath
      P.forEach((l, i) => {
        let a = ice.t + rnd(0.5, 5) + i;
        for (let n = 0; n < 40 && a < ice.e - 2; n++) {
          const q = ri(4),
            up = rnd(0.55, 0.9),
            y = up - rnd(0.2, 0.45);
          if (
            !(q < 2
              ? put(
                  'line',
                  l,
                  ice,
                  a,
                  rnd(2, 5),
                  curve([
                    [0, up],
                    [0.7, y],
                    [1, y + 0.02],
                  ]),
                )
              : q === 2
                ? put('cell', l, ice, a, rnd(7, 11), {
                    notes: field(ice.s, l, 3),
                    speed: 1,
                    text: 'Step, stop, listen',
                  })
                : put('cloud', l, ice, a, rnd(1.6, 3), cloud(5 * full, 0.2, 0.8, 'x')))
          )
            break;
          a = free[l.id] + rnd(2, 7) / Math.sqrt(full);
        }
      });
      for (const [l, m] of [
        [pe, 'x'],
        [ke, 'x'],
      ])
        if (l) {
          let a = ice.t + rnd(2, 6);
          for (let n = 0; n < 20 && a < ice.e - 2; n++) {
            if (!put('cloud', l, ice, a, rnd(1.6, 3.5), cloud(rnd(4, 9) * full, 0.05, 0.95, m))) break;
            a = free[l.id] + rnd(5, 14);
          }
        }
      put('sample', el, ice, ice.t, L(ice), { text: 'Ice under load', gain: 0.5 });
      // the long face: one long rise in every part, roped together a little apart. Written, then drawn, then written higher up
      {
        const gap = Math.min(8, L(face) * 0.05);
        P.forEach((l, i) => {
          late(face, l, i * gap);
          const o = own(face, l),
            len = face.e - face.t - P.length * gap,
            sc = [];
          for (let m = l.lo; m <= l.hi; m++) if (face.s.pcs.includes(m % 12)) sc.push(m);
          const climb = (t, bars, a, b, x) =>
            write(
              l,
              face,
              t,
              Array.from({ length: bars }, (_, j) => {
                const n = Math.min(
                    sc.length - 1,
                    Math.round((a + ((b - a) * j) / Math.max(1, bars - 1)) * (sc.length - 1)),
                  ),
                  up = Math.min(sc.length - 1, n + 1);
                return [
                  { p: [Notation.plain(sc[n])], len: 24, ...(j ? {} : x) },
                  { p: [Notation.plain(sc[up])], len: 24, ten: true },
                  { p: [], len: 48 },
                ];
              }).flat(),
            );
          if (!sc.length) return;
          const bars = clamp(Math.floor((len * 0.3) / 4), 1, 10);
          climb(o.t, bars, 0, 0.35, { dyn: 'mp', text: i ? '' : 'Step, step, rest' });
          const a = free[l.id] || o.t,
            z = o.t + len * 0.62;
          if (z - a > 5)
            put(
              'line',
              l,
              face,
              a + 1,
              z - a - 2,
              curve([
                [0, 0.7],
                [0.3, 0.55],
                [0.5, 0.58],
                [0.8, 0.4],
                [1, 0.36],
              ]),
            );
          climb(Math.max(z, free[l.id] || 0), bars, 0.6, 1, { dyn: 'mf', h0: '>' });
        });
        put(
          'loop',
          pe,
          face,
          face.t + L(face) * 0.1,
          L(face) * 0.7,
          loop(face, pe, 8, 2, { on: [0, 2], notes: [50, 62], groups: 1 }),
        );
        if (ke) {
          let a = face.t + 4;
          for (let n = 0; n < 30 && a < face.e - 6; n++) {
            if (
              !put('chord', ke, face, a, 7, {
                notes: voicing(face.s, ke, 3, 0.1 + (0.8 * (a - face.t)) / L(face)),
                text: '',
                shape: 'dim',
              })
            )
              break;
            a = free[ke.id] + rnd(5, 10);
          }
        }
        put('hold', el, face, face.t + L(face) * 0.2, L(face) * 0.8, { y: 0.5, shape: 'cresc' });
      }
      // thin air: single notes, each part counting a different number of beats, so they hardly ever fall together
      {
        shuffle(P).forEach((l, i) => {
          const stop = l === lost ? 0.55 : 1;
          put('loop', l, death, Math.max(death.t + i * 2, free[l.id] || 0), L(death) * stop - i * 2, {
            steps: [11, 13, 14, 16, 9][i % 5],
            on: [0],
            notes: [near(l, root + 11, 0.8), near(l, root + 6, 0.85), near(l, root + 4, 0.75)],
            groups: 1,
            mode: 'length',
            every: 1,
            lens: [11, 12, 13, 14],
            unfold: 'none',
          });
        });
        put('cloud', pe, death, death.t + L(death) * 0.1, L(death) * 0.8, cloud(0.5, 0.3, 0.7, 'dash'));
        put('sample', el, death, death.t, L(death), { text: 'Breathing in a mask', gain: 0.5 });
      }
      // summit: arrive one at a time on one high chord, and hold it for as long as the conductor dares
      {
        const up = shuffle(P.filter(l => l !== lost));
        up.forEach((l, i) => {
          late(top, l, i * L(top) * 0.12);
          const o = own(top, l),
            a = Math.max(o.t, free[l.id] || 0);
          put('chord', l, o, a, o.e - a, {
            notes: [...new Set([near(l, root + 11, 0.8), near(l, root + 6, 0.85), near(l, root + 1, 0.9)])].sort(
              (a, b) => a - b,
            ),
            text: 'Pick one, barely sounding',
            shape: 'flat',
          });
        });
        if (ke)
          put('cell', ke, top, Math.max(top.t + L(top) * 0.3, free[ke.id] || 0), L(top), {
            notes: [near(ke, root + 6, 0.95)],
            speed: 0.4,
            text: 'One bell, when nobody expects it',
          });
        put('sample', el, top, top.t, L(top), { text: 'Wind and nothing else', gain: 0.4 });
      }
      // descent: the same slope falling, out of step now
      P.filter(l => l !== lost).forEach((l, i) => {
        let a = down.t + i * rnd(1.5, 3.5);
        for (let n = 0; n < 30 && a < down.e - 3; n++) {
          const q = n % 3;
          if (
            !(q === 1
              ? put('cell', l, down, a, rnd(8, 14), {
                  notes: field(down.s, l, 4).sort((x, y) => y - x),
                  speed: 1,
                  text: 'In order, slowing',
                })
              : q === 2
                ? put('hold', l, down, a, rnd(4, 8), { y: rnd(0.4, 0.8), shape: 'dim' })
                : put(
                    'line',
                    l,
                    down,
                    a,
                    rnd(6, 12),
                    curve([
                      [0, rnd(0.1, 0.3)],
                      [0.3, 0.4],
                      [0.4, 0.37],
                      [0.75, 0.7],
                      [1, 0.85],
                    ]),
                  ))
          )
            break;
          a = free[l.id] + rnd(1, 4);
        }
      });
      put('cloud', pe, down, down.t + L(down) * 0.2, L(down) * 0.6, cloud(0.8 * full, 0.4, 0.9, 'x'));
      if (ke)
        put('cloud', ke, down, Math.max(down.t + 2, free[ke.id] || 0), L(down) * 0.7, cloud(1.2 * full, 0.2, 0.9));
      // home: the kept loops, minus one
      P.filter(l => l !== lost).forEach((l, i) =>
        put('loop', l, home, Math.max(home.t + i, free[l.id] || 0), L(home) * (0.95 - 0.12 * i), kit.get(l.id)),
      );
      put('loop', pe, home, home.t + 1, L(home) * 0.5, kit.get(pe?.id));
      if (ke)
        put('chord', ke, home, Math.max(home.t + L(home) * 0.4, free[ke.id] || 0), L(home) * 0.6, {
          notes: [near(ke, root, 0.1), near(ke, root + 7, 0.25)].sort((a, b) => a - b),
          text: '',
          shape: 'dim',
        });
      put('sample', el, home, home.t, L(home), { text: 'Tent canvas, a stove', gain: 0.3 });
    },
  };

  all.ai = {
    n: 'AI Apocalypse',
    p: 'Someone plays a tune. Everyone else learns it, perfects it, and does not stop',
    fields: 'One tune, then everything',
    about:
      'One player gives a simple tune. The others copy it, badly and then better, until they play it perfectly together and it is no longer alive. The pulse keeps speeding up until nobody could conduct it. After the power cut the tune comes back in human hands, slower, without its last note.',
    make(k) {
      const {
        R,
        rnd,
        ri,
        full,
        free,
        root,
        P,
        pe,
        ke,
        el,
        clamp,
        field,
        voicing,
        plan,
        cue,
        put,
        write,
        cloud,
        curve,
        loop,
        yOf,
        near,
        tune,
        sing,
        own,
        late,
        shuffle,
      } = k;
      const five = [0, 2, 4, 7, 9],
        every = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
      const [ask, train, align, off, sing_, cut, after] = plan([
        ['Prompt', 0.08, five, 1, 'One player, simply, as if nobody were listening.', 72],
        ['Training', 0.2, five, 3, 'Copy what you heard. Getting it wrong is part of it. Get better.', 72],
        ['Alignment', 0.14, five, 6, 'Exactly together. No expression. It is trying to help.', 96],
        [
          'Take-off',
          0.2,
          [0, 2, 3, 4, 6, 7, 9, 10],
          0,
          'Faster than is sensible. Keep your loop when the speed changes under you.',
          [
            [0, 96],
            [0.3, 126],
            [0.58, 160],
            [0.8, 200],
          ],
        ],
        [
          'Singularity',
          0.14,
          every,
          0,
          'Everything at once. The conductor has stopped beating, and waits.',
          null,
          { open: true },
        ],
        ['Power cut', 0.03, [0, 7], 4, "Nothing. Don't move."],
        [
          'Afterwards',
          0.21,
          five,
          1,
          'The first player again, remembering. The rest of you, listen, then keep one note of it alive.',
          60,
        ],
      ]);
      cue(ask);
      cue(train, 'Learn');
      cue(align, 'Exactly');
      cue(off);
      cue(sing_, 'Let go');
      cue(cut, 'Cut');
      cue(after, 'When it has been quiet long enough');
      const who = P[ri(P.length)],
        rest = shuffle(P.filter(l => l !== who)),
        bar = (4 * 60) / 72,
        bars = clamp(Math.floor(ask.s.d / bar), 1, 4),
        tn = tune(bars),
        L = o => o.s.d;
      if (who) write(who, ask, ask.t, sing(tn, who, ask, { dyn: 'p', text: 'Simply' }));
      if (who && ask.e - free[who.id] > 4)
        write(who, ask, free[who.id] + bar, sing(tn, who, ask, { dyn: 'mp', text: 'Again' }));
      // training: each part starts in turn, and every copy has fewer mistakes
      const wrong = p =>
        tn.map(([d, q]) => (R() < p * 0.35 ? [null, q] : [R() < p ? d + [-2, -1, 1, 2, 3][ri(5)] : d, q]));
      rest.forEach((l, i) => {
        late(train, l, i * L(train) * 0.1);
        const o = own(train, l);
        let a = o.t;
        for (let n = 0; n < 12; n++) {
          const u = (a - train.t) / L(train),
            e = write(l, train, a, sing(wrong(0.75 * (1 - u)), l, train, n ? {} : { dyn: 'mp', text: 'Copy' }));
          if (!e) break;
          a = free[l.id] + bar * ri(2);
        }
      });
      if (who) {
        put('hold', who, train, Math.max(train.t + L(train) * 0.15, free[who.id] || 0), L(train) * 0.25, {
          y: yOf(who, near(who, root, 0.4)),
          shape: 'swell',
        });
        put(
          'line',
          who,
          train,
          train.t + L(train) * 0.5,
          L(train) * 0.35,
          curve([
            [0, 0.5],
            [0.3, 0.35],
            [0.6, 0.55],
            [1, 0.45],
          ]),
        );
      }
      put('sample', el, train, train.t, L(train), { text: 'A fan starting up', gain: 0.3 });
      if (ke)
        put('cell', ke, train, train.t + L(train) * 0.35, L(train) * 0.5, {
          notes: field(train.s, ke, 5),
          speed: 1,
          text: 'Any order, looking for the tune',
        });
      // alignment: the tune, perfect, in every part at once, then nothing but its first cell
      {
        let last = 0;
        for (let n = 0; n < 2; n++)
          for (const l of P) {
            const e = write(
              l,
              align,
              Math.max(align.t, free[l.id] || 0),
              sing(tn, l, align, { dyn: 'f' }).map(q => ({ ...q, stac: !!q.p.length && q.len <= 24 })),
            );
            if (e) last = e.t + e.d;
          }
        if (last && align.e - last > 4)
          for (const l of P)
            put('loop', l, align, last, align.e - last, {
              steps: 8,
              on: [0, 2, 3, 6],
              notes: field(align.s, l, 4),
              groups: 1,
              mode: 'length',
              every: 1,
              lens: [8, 9, 10, 11],
              unfold: 'none',
            });
        put('loop', pe, align, align.t, L(align), {
          steps: 8,
          on: [0, 2, 4, 6],
          notes: [62],
          groups: 1,
          mode: 'length',
          every: 1,
          lens: [8, 9, 10, 11],
          unfold: 'none',
        });
        if (ke)
          put('loop', ke, align, Math.max(align.t, free[ke.id] || 0), L(align), {
            steps: 8,
            on: [0, 4],
            notes: [voicing(align.s, ke, 3)],
            groups: 1,
            mode: 'length',
            every: 1,
            lens: [8, 9, 10, 11],
            unfold: 'none',
          });
      }
      // take-off: at every new speed the loops get shorter and split further apart, while the first player tries to sing over them
      {
        const sp = off.s.pulse.map((q, i, a) => [off.t + q.at, off.t + (a[i + 1]?.at ?? L(off))]);
        sp.forEach(([a, z], i) => {
          rest.forEach((l, j) =>
            put(
              'loop',
              l,
              off,
              a,
              z - a - 0.7,
              loop(off, l, [9, 7, 5, 4][i] + (j % 2), [3, 4, 3, 2][i], { groups: Math.min(3, 1 + i), mode: 'length' }),
            ),
          );
          put(
            'loop',
            pe,
            off,
            a,
            z - a - 0.7,
            loop(off, pe, [8, 6, 4, 3][i], [3, 3, 2, 2][i], { notes: [50, 74, 62], groups: 1 + (i > 1) }),
          );
          if (ke)
            put(
              i > 1 ? 'cloud' : 'loop',
              ke,
              off,
              a,
              z - a - 0.7,
              i > 1 ? cloud((4 + i * 2) * full, 0.05, 0.95) : loop(off, ke, 6 - i, 3),
            );
        });
        if (who)
          put(
            'line',
            who,
            off,
            off.t + 2,
            L(off) * 0.8,
            curve([
              [0, 0.7],
              [0.25, 0.5],
              [0.4, 0.62],
              [0.6, 0.3],
              [0.75, 0.4],
              [1, 0.06],
            ]),
          );
        put('hold', el, off, off.t, L(off), { y: 0.5, shape: 'cresc' });
      }
      // singularity
      {
        [...P, ke, pe].filter(Boolean).forEach((l, i) => {
          const a = Math.max(sing_.t, free[l.id] || 0);
          if (l.kind === 'perc' || i % 3 === 0)
            put('cloud', l, sing_, a, L(sing_), cloud(rnd(8, 12) * full, 0.02, 0.98, l.kind === 'perc' ? 'x' : 'dot'));
          else if (i % 3 === 1)
            put('cell', l, sing_, a, L(sing_), {
              notes: field(sing_.s, l, 7),
              speed: 2,
              text: 'As fast as you can, all of them',
            });
          else
            put(
              'line',
              l,
              sing_,
              a,
              L(sing_),
              curve(Array.from({ length: 14 }, (_, j) => [j / 13, j % 2 ? rnd(0.03, 0.2) : rnd(0.7, 0.97)])),
            );
        });
        put('sample', el, sing_, sing_.t, L(sing_), { text: 'Every server at once', gain: 0.9 });
      }
      // afterwards: twice as slow, stopping before the end, over notes the others have kept
      if (who) {
        const slow = tn.map(([d, q]) => [d, q * 2]);
        slow[slow.length - 1] = [null, slow.at(-1)[1]];
        const e = write(
            who,
            after,
            after.t + L(after) * 0.06,
            sing(slow, who, after, { dyn: 'p', text: 'Remembering' }),
          ),
          z = e ? free[who.id] : after.t;
        rest.forEach((l, i) => {
          const a = after.t + L(after) * (0.3 + 0.1 * i),
            n = L(after) > 60 ? 2 : 1,
            d = (after.e - a) / n;
          for (let j = 0; j < n; j++)
            put('hold', l, after, a + j * d, d * 0.85, {
              y: yOf(l, near(l, root + five[(i * 3 + 3) % 5], 0.4)),
              shape: j === n - 1 ? 'dim' : 'swell',
            });
        });
        if (after.e - z > L(after) * 0.35) {
          const more = sing(tn.slice(0, Math.max(2, tn.length >> 1)), who, after, {
            dyn: 'pp',
            text: 'And again, less of it',
          });
          write(who, after, z + 6, more);
        }
      }
      if (ke)
        put('cell', ke, after, after.t + L(after) * 0.5, L(after) * 0.4, {
          notes: [near(ke, root + 7, 0.5), near(ke, root + 2, 0.6)],
          speed: 0.4,
          text: 'With long silences',
        });
    },
  };

  all.murmuration = {
    n: 'Murmuration',
    p: 'Starlings at dusk. No pulse anywhere: follow your neighbour, not the conductor',
    about:
      'No starling leads. Each part draws the same curve as its neighbour, a moment later, so the shape belongs to everyone and to nobody. There is no pulse from beginning to end. The hawk breaks it once, and at the roost every part settles and the conductor lets them go quiet.',
    /* Dorian and major, both without their fourth, so they share all but two of their six pitches */
    choices: [
      {
        n: 'Dorian throughout',
        about: 'One scale from dusk to dark: Dorian without its fourth.',
        first: [0, 2, 3, 7, 9, 10],
        shared: [0, 2, 3, 7, 9, 10],
        then: [0, 2, 3, 7, 9, 10],
        rest: [0, 3, 7, 10],
      },
      {
        n: 'Dorian, then major',
        about:
          'The hawk scatters the flock onto the four pitches that Dorian and major share. When it closes up again, the light has changed.',
        first: [0, 2, 3, 7, 9, 10],
        shared: [0, 2, 7, 9],
        then: [0, 2, 4, 7, 9, 11],
        rest: [0, 4, 7, 11],
      },
      {
        n: 'Major, then Dorian',
        about:
          'The hawk scatters the flock onto the four pitches that major and Dorian share. When it closes up again, it is darker.',
        first: [0, 2, 4, 7, 9, 11],
        shared: [0, 2, 7, 9],
        then: [0, 2, 3, 7, 9, 10],
        rest: [0, 3, 7, 10],
      },
      {
        n: 'Major throughout',
        about: 'One scale from dusk to dark: major without its fourth.',
        first: [0, 2, 4, 7, 9, 11],
        shared: [0, 2, 4, 7, 9, 11],
        then: [0, 2, 4, 7, 9, 11],
        rest: [0, 4, 7, 11],
      },
    ],
    make(k) {
      const {
        choice,
        R,
        rnd,
        ri,
        full,
        free,
        root,
        P,
        pe,
        ke,
        el,
        clamp,
        field,
        voicing,
        plan,
        cue,
        put,
        cloud,
        curve,
        yOf,
        near,
        own,
        late,
        shuffle,
      } = k;
      const [first, flock, turns, hawk, again, roost] = plan([
        ['Gathering', 0.18, choice.first, 5, 'A few at first. Join when you hear somebody near you.'],
        ['Flock', 0.26, choice.first, 4, 'Follow your neighbour, a moment behind. Never catch up.'],
        ['Turns', 0.18, choice.first, 6, 'All together on the cue, as if you had always known.'],
        ['Hawk', 0.06, choice.shared, 0, 'Scatter. Then silence.'],
        ['Closing up', 0.14, choice.then, 4, 'Find someone. Then find the rest.'],
        [
          'Roost',
          0.18,
          choice.rest,
          2,
          'Come down. Settle on a note you can already hear. The conductor lets the light go.',
          null,
          { open: true },
        ],
      ]);
      const L = o => o.s.d,
        shape = (n, lo = 0.12, hi = 0.88) => {
          let y = rnd(0.35, 0.65);
          return Array.from({ length: n + 1 }, (_, i) => {
            const q = [i / n, y];
            y = clamp(y + (y > 0.5 ? -1 : 1) * rnd(0.12, 0.5), lo, hi);
            return q;
          });
        };
      cue(first);
      cue(flock, 'Flock');
      cue(hawk, 'Hawk');
      cue(again);
      cue(roost, 'Down');
      // gathering: short arcs, more and closer together as birds arrive
      shuffle(P).forEach((l, i) => {
        let a = first.t + L(first) * 0.16 * i + rnd(0, 2);
        for (let n = 0; n < 40 && a < first.e - 2; n++) {
          const u = (a - first.t) / L(first),
            y = rnd(0.3, 0.75);
          if (
            !put(
              'line',
              l,
              first,
              a,
              rnd(3, 6) + 3 * u,
              curve([
                [0, y],
                [0.5, y - rnd(0.12, 0.3)],
                [1, y + rnd(-0.05, 0.1)],
              ]),
            )
          )
            break;
          a = free[l.id] + (rnd(2, 10) * (1.15 - u)) / Math.sqrt(full);
        }
      });
      if (ke) put('cloud', ke, first, first.t + L(first) * 0.4, L(first) * 0.5, cloud(0.8 * full, 0.05, 0.4));
      put('sample', el, first, first.t, L(first), { text: 'Dusk, a road a long way off', gain: 0.3 });
      // flock: one curve at a time, passed from neighbour to neighbour
      const wave = (o, a, d, n, lag, way = 1) => {
        const c = shape(n);
        (way > 0 ? P : [...P].reverse()).forEach((l, i) =>
          put('line', l, o, Math.max(a + i * lag, free[l.id] || 0), d, curve(c)),
        );
      };
      {
        const m = clamp(Math.round(L(flock) / 22), 1, 12),
          b = L(flock) / m;
        for (let i = 0; i < m; i++) {
          const lag = Math.min(rnd(0.8, 2.4), b * 0.06);
          wave(flock, flock.t + i * b, b - lag * P.length - 0.4, 4 + ri(4), lag, i % 2 ? -1 : 1);
          if (pe && i % 2) put('cloud', pe, flock, flock.t + i * b, b * 0.7, cloud(rnd(2, 4) * full, 0.2, 0.8, 'dash'));
          if (ke)
            put(
              'cloud',
              ke,
              flock,
              Math.max(free[ke.id] || 0, flock.t + (i + 0.15) * b),
              b * 0.7,
              cloud(rnd(2, 5) * full, i % 2 ? 0.05 : 0.4, i % 2 ? 0.55 : 0.95),
            );
        }
      }
      put('sample', el, flock, flock.t, L(flock), { text: 'Thousands of wings', gain: 0.5 });
      // turns: no lag at all. Every part pivots on the conductor's cue
      {
        const m = clamp(Math.round(L(turns) / 13), 1, 9),
          b = L(turns) / m;
        let y = 0.75;
        for (let i = 0; i < m; i++) {
          const to = y > 0.5 ? rnd(0.1, 0.25) : rnd(0.75, 0.9);
          cue(turns, i ? '' : 'Turn', turns.t + i * b);
          for (const l of P)
            put(
              'line',
              l,
              turns,
              turns.t + i * b,
              b - 0.3,
              curve([
                [0, y],
                [0.55, y + (to - y) * 0.15],
                [0.8, to],
                [1, to],
              ]),
            );
          if (pe) put('cloud', pe, turns, turns.t + i * b, 2, cloud(8 * full, 0.1, 0.9, 'dash'));
          y = to;
        }
        if (ke)
          put('chord', ke, turns, turns.t, L(turns) * 0.5, {
            notes: voicing(turns.s, ke, 4, 0.3),
            text: '',
            shape: 'dim',
          });
      }
      // hawk: a burst, then everything stops
      for (const l of [...P, ke, pe].filter(Boolean))
        put(
          'cloud',
          l,
          hawk,
          Math.max(hawk.t, free[l.id] || 0),
          Math.max(1.6, L(hawk) * 0.3),
          cloud(11 * full, 0.02, 0.98, l === pe ? 'x' : 'dot'),
        );
      // closing up: pairs find each other, then the whole flock does
      {
        const q = shuffle(P),
          half = again.t + L(again) * 0.55;
        for (let i = 0; i < q.length; i += 2) {
          const c = shape(3),
            a = again.t + 1.5 + i * L(again) * 0.07;
          q.slice(i, i + 2).forEach((l, j) => put('line', l, again, a + j * 0.9, half - a - 2, curve(c)));
        }
        wave(again, half, again.e - half - P.length * 0.8 - 0.3, 5, 0.8);
        if (ke) put('cloud', ke, again, half, L(again) * 0.35, cloud(3 * full, 0.1, 0.7));
      }
      // roost: fall out of the air one at a time, onto a shared chord
      {
        shuffle(P).forEach((l, i) => {
          const a = roost.t + i * L(roost) * 0.07,
            d = Math.min(9, L(roost) * 0.22);
          put(
            'line',
            l,
            roost,
            Math.max(a, free[l.id] || 0),
            d,
            curve([
              [0, rnd(0.1, 0.3)],
              [0.4, rnd(0.3, 0.5)],
              [0.7, rnd(0.4, 0.5)],
              [1, 0.7],
            ]),
          );
          const z = Math.max(a, free[l.id] || 0) + 0.5;
          put('chord', l, roost, z, roost.e - z, {
            notes: [...new Set([near(l, root, 0.3), near(l, root + 7, 0.3), near(l, root + choice.rest[1], 0.3)])].sort(
              (x, y) => x - y,
            ),
            text: 'Pick one you can hear',
            shape: 'dim',
          });
        });
        if (pe) {
          put('cloud', pe, roost, roost.t + L(roost) * 0.15, L(roost) * 0.5, cloud(1.5 * full, 0.4, 0.9, 'dash'));
        }
        if (ke)
          put('cell', ke, roost, roost.t + L(roost) * 0.3, L(roost), {
            notes: field(roost.s, ke, 3),
            speed: 0.4,
            text: 'With long silences, fewer each time',
          });
        put('sample', el, roost, roost.t, L(roost), { text: 'Reeds, settling', gain: 0.35 });
      }
    },
  };

  all.clocks = {
    n: 'Clock shop',
    p: 'Every clock counts its own loop at one beat a second, and all of them reach noon',
    fields: 'Bright, then bare',
    about:
      'The pulse is one beat a second, so the piece really is telling the time. Each part keeps a loop of a different length, and every loop is started so that all of them come round together at noon. Then twelve chimes. Then the springs run down, and the last clock is allowed to stop when the conductor lets it.',
    make(k) {
      const {
        rnd,
        ri,
        full,
        free,
        root,
        P,
        pe,
        ke,
        el,
        clamp,
        Notation,
        field,
        voicing,
        plan,
        cue,
        put,
        write,
        cloud,
        loop,
        yOf,
        near,
        own,
        late,
        shuffle,
      } = k;
      const bright = [0, 2, 4, 7, 11],
        [wind, tick, soon, noon, slow, last] = plan([
          ['Winding up', 0.14, [0, 4, 7], 1, 'One clock at a time. Wind it, then let it go.', 60],
          [
            'Ticking',
            0.26,
            bright,
            3,
            'Count your own loop and trust it. Do not listen for anyone to agree with you.',
            60,
          ],
          ['Nearly noon', 0.14, bright, 5, "It is all about to come round. Pretend you haven't noticed.", 60],
          ['Noon', 0.1, bright, 0, 'Twelve. Together.', 60],
          [
            'Running down',
            0.16,
            [0, 2, 7, 11],
            6,
            'The springs are going. Slow with the conductor, and drop out note by note.',
            [
              [0, 60],
              [0.35, 52],
              [0.7, 44],
            ],
          ],
          [
            'The last clock',
            0.2,
            [0, 7, 11],
            4,
            'One tick at a time. The conductor decides when it has stopped.',
            null,
            { open: true },
          ],
        ]);
      cue(wind, 'First clock');
      cue(tick);
      cue(soon);
      cue(noon, 'Noon');
      cue(slow);
      cue(last, 'Stop beating');
      const L = o => o.s.d,
        len = shuffle([5, 7, 9, 11, 6, 8]),
        mine = new Map(P.map((l, i) => [l.id, { n: len[i % 6], k: 2 + ri(2) }]));
      const clock = (l, o, x = {}) => {
        const m = mine.get(l.id);
        return {
          steps: m.n,
          on: k.Phase.euclid(Math.min(m.k, m.n - 1), m.n),
          notes: (m.notes ??= field(tick.s, l, m.k)),
          groups: 1,
          mode: 'length',
          every: 1,
          lens: [0, 1, 2, 3].map(g => m.n + g),
          unfold: 'none',
          ...x,
        };
      };
      /* the first beat after t from which this loop comes round exactly at noon. An eighth note is half a second, and loops start on a beat. */
      const aim = (l, t) => {
        const s = mine.get(l.id).n / 2,
          c = Number.isInteger(s) ? s : s * 2;
        return noon.t - Math.floor((noon.t - t) / c) * c;
      };
      // winding: a ratchet, then the loop
      shuffle(P).forEach((l, i) => {
        const a = wind.t + (i * L(wind) * 0.8) / Math.max(1, P.length);
        put('cloud', l, wind, a, 3, { dens: 6, y0: 0.3, y1: 0.6, mark: 'x' });
        const go = aim(l, (free[l.id] || a) + 0.5),
          m = mine.get(l.id);
        m.notes = field(wind.s, l, m.k);
        put('loop', l, wind, go, wind.e - go, clock(l, wind));
        m.notes = null;
      });
      if (pe)
        put('loop', pe, wind, wind.t, L(wind), {
          steps: 4,
          on: [0, 2],
          notes: [74, 50],
          groups: 1,
          mode: 'length',
          every: 1,
          lens: [4, 5, 6, 7],
          unfold: 'none',
        });
      put('sample', el, wind, wind.t, L(wind), { text: 'A key in a clock', gain: 0.4 });
      // ticking, then the same clocks filling in as noon comes. Every loop is timed to finish there
      for (const o of [tick, soon]) {
        P.forEach((l, i) => {
          const a = aim(l, Math.max(o.t + (o === tick ? i * 1.5 : 0), free[l.id] || 0));
          put(
            'loop',
            l,
            o,
            a,
            o.e - a,
            clock(
              l,
              o,
              o === soon
                ? {
                    unfold: 'build',
                    on: k.Phase.euclid(Math.min(mine.get(l.id).n - 1, mine.get(l.id).k + 1), mine.get(l.id).n),
                  }
                : {},
            ),
          );
        });
        if (pe)
          put('loop', pe, o, o.t, L(o), {
            steps: 4,
            on: [0, 2],
            notes: [74, 50],
            groups: 1,
            mode: 'length',
            every: 1,
            lens: [4, 5, 6, 7],
            unfold: 'none',
          });
      }
      if (ke) {
        let a = tick.t + rnd(6, 14);
        for (let n = 0; n < 20 && a < soon.e - 6; n++) {
          const o = a < tick.e ? tick : soon;
          if (
            !put('cell', ke, o, a, 5, {
              notes: [near(ke, root + 7, 0.8), near(ke, root + 4, 0.8)],
              speed: 1,
              text: 'In order. Cuckoo',
            })
          ) {
            a += 4;
            continue;
          }
          a = free[ke.id] + rnd(12, 26) / Math.sqrt(full);
        }
      }
      // noon: twelve chimes, every part, dying away
      {
        const whole = L(noon) >= 50,
          n = whole ? 96 : L(noon) >= 26 ? 48 : 24,
          deg = [[0, 7], [4], [7, 11], [0], [2], [11]];
        [...P, ke].filter(Boolean).forEach((l, i) =>
          write(
            l,
            noon,
            noon.t,
            Array.from({ length: 12 }, (_, j) => ({
              p: [...new Set((l === ke ? [0, 4, 7, 11] : deg[i % 6]).map(d => near(l, root + d, l === ke ? 0.4 : 0.5)))]
                .sort((a, b) => a - b)
                .map(Notation.plain),
              len: n,
              acc: true,
              ...(j === 0
                ? { dyn: 'ff', ...(l === ke || deg[i % 6].length < 2 ? {} : { text: 'Pick one' }) }
                : j === 8
                  ? { h0: '>' }
                  : j === 11
                    ? { h1: true, fer: true }
                    : {}),
            })),
          ),
        );
        if (pe)
          write(
            pe,
            noon,
            noon.t,
            Array.from({ length: 12 }, (_, j) => ({
              p: [{ st: 34, ac: 0 }],
              len: n,
              acc: true,
              ...(j ? {} : { dyn: 'f' }),
              fer: j === 11,
            })),
          );
        put('sample', el, noon, noon.t, L(noon), { text: 'A bell, slowed down', gain: 0.7 });
      }
      // running down: the clocks slow together and lose their notes
      P.forEach((l, i) =>
        put('loop', l, slow, Math.max(slow.t + 2 + i, free[l.id] || 0), L(slow) * (0.95 - 0.13 * (i % 5)), {
          ...clock(l, slow),
          notes: field(slow.s, l, mine.get(l.id).k),
          unfold: 'thin',
        }),
      );
      put('hold', el, slow, slow.t, L(slow), { y: 0.7, shape: 'dim' });
      // the last clock: one player ticking, everyone else a thread of sound
      {
        const who = pe || P[0];
        if (who)
          put('cell', who, last, last.t + 1, L(last), {
            notes: [who === pe ? 62 : near(who, root + 7, 0.5)],
            speed: 0.4,
            text: 'One tick. Wait until you have forgotten it. Another.',
          });
        P.filter(l => l !== who).forEach((l, i) => {
          const a = last.t + L(last) * (0.12 + 0.1 * i),
            d = L(last) * 0.45;
          put('hold', l, last, a, d, { y: yOf(l, near(l, root + [0, 7, 11, 7][i % 4], 0.4)), shape: 'swell' });
        });
      }
    },
  };
  return all;
})();
