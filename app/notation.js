/* Staff notation: reads a small subset of ABC and works out bars, ties, beams and spelling.
   Pure functions, no DOM. An eighth note is 12 ticks, so ABC's "A" is an eighth note and "A2" a quarter. */
(function (root) {
  const NAT = [0, 2, 4, 5, 7, 9, 11],
    LET = 'CDEFGAB';
  const natural = st => NAT[((st % 7) + 7) % 7] + 12 * (Math.floor(st / 7) + 1); // step 28 is middle C
  const TSTEP = [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6],
    TACC = [0, 1, 0, -1, 0, 0, 1, 0, -1, 0, -1, 0];
  const plain = m => ({ st: 7 * Math.floor(m / 12 - 1) + TSTEP[m % 12], ac: TACC[m % 12] });

  /* What each line and space means in a set of pitch classes: for C to B, 0, 1 or -1, or null where none of them is written there.
     Up to seven are spelled on letters of their own where they can be, so D♭ major has a G♭ and not two kinds of F. */
  const lettering = pcs => {
    const set = [...new Set(pcs)].sort((a, b) => a - b),
      out = Array(7).fill(null);
    let best = null,
      bd = Infinity;
    const go = (i, on, cost) => {
      if (cost >= bd) return;
      if (i === set.length) {
        best = [...on];
        bd = cost;
        return;
      }
      for (let l = 0; l < 7; l++)
        for (const ac of [0, -1, 1])
          if (on[l] === null && (NAT[l] + ac + 12) % 12 === set[i]) {
            on[l] = ac;
            const same = TSTEP[set[i]] === l;
            go(i + 1, on, cost + (ac ? 1 : 0) + (same ? 0 : 0.1));
            on[l] = null;
          }
    };
    if (set.length <= 7) go(0, out, 0);
    if (best) return best;
    // more pitches than letters: naturals first, then the usual spelling
    for (const pc of set) if (!TACC[pc]) out[TSTEP[pc]] = 0;
    for (const pc of set) if (TACC[pc]) out[TSTEP[pc]] ??= TACC[pc];
    return out;
  };

  const meter = s => {
    const q = String(s).match(/^(\d{1,2})\/(2|4|8|16)$/);
    if (!q || !+q[1]) return null;
    const n = +q[1],
      unit = 96 / +q[2],
      bar = n * unit;
    let beats;
    if (+q[2] >= 8 && n % 3 === 0 && n > 3) beats = Array(n / 3).fill(3 * unit);
    else if (+q[2] >= 8 && n % 2) beats = [...Array((n - 3) / 2).fill(2 * unit), 3 * unit];
    else beats = Array(Math.round(bar / 24)).fill(24);
    return { n, d: +q[2], bar, beats };
  };

  /* Text to notes: {p:[{st,ac}] (empty for a rest), len ticks, trip, tie, stac, dyn, text, acc, ten, fer, h0, h1, s0, s1}. h0 opens a hairpin, < or >, and h1 closes it */
  const parse = (text, bar = 96) => {
    const out = [],
      bad = [];
    let i = 0,
      tick = 0,
      acc = {},
      barNo = 0,
      trip = 0,
      dyn = '',
      words = '',
      marks = {},
      stac = false,
      s0 = 0;
    const src = String(text || '');
    const pitch = () => {
      const q = /^(\^\^|__|[_^=])?([A-Ga-g])([,']*)/.exec(src.slice(i));
      if (!q) return null;
      i += q[0].length;
      const up = q[2].toUpperCase();
      let st = 28 + LET.indexOf(up) + (q[2] !== up ? 7 : 0);
      for (const c of q[3]) st += c === ',' ? -7 : 7;
      const a = { '^': 1, _: -1, '=': 0, '^^': 2, __: -2 }[q[1]];
      if (a !== undefined) acc[st] = a;
      return { st, ac: acc[st] ?? 0 };
    };
    while (i < src.length) {
      const c = src[i];
      const deco = /^!([a-z]+|[<>][()]|>)!/.exec(src.slice(i));
      if (deco) {
        const d = deco[1];
        if (/^(p{1,3}|m[pf]|f{1,3})$/.test(d)) dyn = d;
        else if (d === '>' || d === 'accent') marks.acc = true;
        else if (d === 'tenuto') marks.ten = true;
        else if (d === 'fermata') marks.fer = true;
        else if (d[1] === '(') marks.h0 = d[0];
        else if (d[1] === ')') marks.h1 = true;
        i += deco[0].length;
        continue;
      }
      const say = /^"([^"]*)"/.exec(src.slice(i)); // ABC's annotation: words above the next note
      if (say) {
        words = say[1].replace(/^[\^_<>@]/, '').trim();
        i += say[0].length;
        continue;
      }
      if (/^\(3/.test(src.slice(i))) {
        trip = 3;
        i += 2;
        continue;
      }
      if (c === '(') {
        s0++;
        i++;
        continue;
      }
      if (c === ')') {
        if (out.length) out.at(-1).s1 = (out.at(-1).s1 || 0) + 1;
        i++;
        continue;
      }
      if (c === '.') {
        stac = true;
        i++;
        continue;
      }
      if (c === '-') {
        if (out.length) out.at(-1).tie = true;
        i++;
        continue;
      }
      let p = null;
      if (/[zx]/.test(c)) {
        p = [];
        i++;
      } else if (c === '[' && /[_^=A-Ga-g]/.test(src[i + 1] || '')) {
        p = [];
        i++;
        let q;
        while (src[i] !== ']' && (q = pitch())) p.push(q);
        if (src[i] === ']') i++;
        p = p.sort((a, b) => a.st - b.st).filter((q, k) => !k || q.st !== p[k - 1].st);
      } else {
        const q = pitch();
        if (q) p = [q];
      }
      if (!p) {
        if (!/[\s|:\]]/.test(c)) bad.push(c);
        i++;
        continue;
      }
      const l = /^(\d*)(\/*)(\d*)/.exec(src.slice(i));
      i += l[0].length;
      let len = 12 * (+l[1] || 1);
      if (l[2]) len /= l[3] ? +l[3] || 1 : 2 ** l[2].length;
      if (trip) len = (len * 2) / 3;
      len = Math.max(1, Math.round(len));
      const n = { p, len };
      if (trip) {
        n.trip = trip === 3 ? 1 : 2;
        trip--;
      }
      if (dyn) {
        n.dyn = dyn;
        dyn = '';
      }
      if (words) {
        n.text = words;
        words = '';
      }
      Object.assign(n, marks);
      marks = {};
      if (stac) {
        n.stac = true;
        stac = false;
      }
      if (s0) {
        n.s0 = s0;
        s0 = 0;
      }
      out.push(n);
      tick += len;
      if (Math.floor(tick / bar) !== barNo) {
        barNo = Math.floor(tick / bar);
        acc = {};
      }
    }
    out.bad = [...new Set(bad)];
    return out;
  };

  /* Notes back to text, writing only the accidentals a bar needs */
  const write = (notes, bar = 96) => {
    let s = '',
      tick = 0,
      acc = {},
      barNo = 0,
      open = '';
    for (const n of notes) {
      if (n.trip === 1) s += '(3';
      if (n.text) s += `"^${n.text.replace(/"/g, '')}"`;
      if (n.dyn) s += `!${n.dyn}!`;
      if (n.h0) {
        s += `!${n.h0}(!`;
        open = n.h0;
      }
      if (n.h1) {
        s += `!${open || '<'})!`;
        open = '';
      }
      if (n.acc) s += '!>!';
      if (n.ten) s += '!tenuto!';
      if (n.fer) s += '!fermata!';
      s += '('.repeat(n.s0 || 0);
      if (n.stac) s += '.';
      const w = q => {
        const o = Math.floor(q.st / 7) - 4,
          l = LET[((q.st % 7) + 7) % 7];
        const a = (acc[q.st] ?? 0) === q.ac ? '' : { 0: '=', 1: '^', '-1': '_', 2: '^^', '-2': '__' }[q.ac];
        acc[q.st] = q.ac;
        return a + (o > 0 ? l.toLowerCase() + "'".repeat(o - 1) : l + ','.repeat(-o));
      };
      s += n.p.length === 0 ? 'z' : n.p.length === 1 ? w(n.p[0]) : '[' + n.p.map(w).join('') + ']';
      const len = n.trip ? (n.len * 3) / 2 : n.len,
        q = len / 12;
      s += Number.isInteger(q) ? (q === 1 ? '' : q) : q === 0.5 ? '/' : `${Math.round(len / 3)}/4`;
      if (n.tie) s += '-';
      s += ')'.repeat(n.s1 || 0) + ' ';
      tick += n.len;
      if (Math.floor(tick / bar) !== barNo) {
        barNo = Math.floor(tick / bar);
        acc = {};
        if (tick % bar === 0) s += '| ';
      }
    }
    return s.trim();
  };

  /* Split at barlines and into writable lengths. Each: {i source index, t, len, nom, p, tieTo, ...} */
  const SIZES = [96, 72, 48, 36, 24, 18, 12, 9, 6, 3];
  const layout = (notes, mt) => {
    const out = [];
    let t = 0;
    notes.forEach((n, i) => {
      let left = n.len,
        first = true;
      if (n.trip) {
        out.push({ ...n, i, t, nom: (n.len * 3) / 2, first: true, tieTo: !!n.tie });
        t += n.len;
        return;
      }
      while (left > 0) {
        const room = mt.bar - (t % mt.bar),
          z = Math.min(left, room),
          sz = SIZES.find(q => q <= z) || z;
        out.push({
          p: n.p,
          i,
          t,
          len: sz,
          nom: sz,
          first,
          auto: n.auto,
          dyn: first ? n.dyn : '',
          text: first ? n.text : '',
          stac: n.stac && first,
          acc: n.acc && first,
          ten: n.ten && first,
          fer: n.fer && left === sz,
          h0: first ? n.h0 : '',
          h1: n.h1 && left === sz,
          s0: first ? n.s0 : 0,
          s1: left === sz ? n.s1 : 0,
          tieTo: n.p.length > 0 && (left > sz || !!n.tie),
        });
        t += sz;
        left -= sz;
        first = false;
      }
    });
    // beams: runs of eighth notes and shorter inside one beat
    let run = [];
    const flush = () => {
      if (run.length > 1) run.forEach(n => (n.beam = run));
      run = [];
    };
    let key = '';
    for (const n of out) {
      let q = n.t % mt.bar,
        b = 0;
      while (b < mt.beats.length - 1 && q >= mt.beats[b]) q -= mt.beats[b++];
      const k = Math.floor(n.t / mt.bar) + ':' + b;
      if (n.p.length === 0 || n.nom >= 24 || k !== key) flush();
      key = k;
      if (n.p.length && n.nom < 24) run.push(n);
    }
    flush();
    // accidentals: shown when they differ from what the bar already says
    let acc = {},
      bar = 0,
      prev = null;
    for (const n of out) {
      const b = Math.floor(n.t / mt.bar);
      if (b !== bar) {
        bar = b;
        acc = {};
      }
      n.show = n.p.map(q => {
        const tied = prev?.tieTo && prev.p.some(x => x.st === q.st && x.ac === q.ac),
          s = !tied && (acc[q.st] ?? 0) !== q.ac;
        if (!tied) acc[q.st] = q.ac;
        return s;
      });
      prev = n;
    }
    return out;
  };

  /* Move a whole passage into the key a player reads. Accidentals are worked out afresh from the result. */
  const transpose = (notes, dm, ds) => notes.map(n => ({ ...n, p: n.p.map(q => shift(q, dm, ds)) }));
  /* Fill a passage out to a number of bars with rests, marked auto */
  const fill = (notes, mt, bars) => {
    const out = [...notes];
    let t = notes.reduce((a, n) => a + n.len, 0);
    const end = bars * mt.bar;
    while (t < end - 1e-6) {
      const room = mt.bar - (t % mt.bar),
        len = room === mt.bar ? room : SIZES.find(q => q <= room && [96, 48, 24, 12, 6, 3].includes(q)) || room;
      out.push({ p: [], len, auto: true });
      t += len;
    }
    return out;
  };

  /* Hairpins as [first note, last note, < or >], and back again. Reading them mends any left open or overlapping. */
  const hairpins = notes => {
    const out = [];
    let a = -1,
      k = '';
    const close = b => {
      if (a >= 0) out.push([a, Math.max(a, b), k]);
      a = -1;
    };
    notes.forEach((n, i) => {
      if (n.h0) {
        close(i - 1);
        a = i;
        k = n.h0;
      }
      if (n.h1) close(i);
    });
    close(notes.length - 1);
    return out;
  };
  const setHairpins = (notes, list) => {
    for (const n of notes) {
      delete n.h0;
      delete n.h1;
    }
    for (const [a, b, k] of list)
      if (notes[a] && notes[b]) {
        notes[a].h0 = k;
        notes[b].h1 = true;
      }
  };
  /* How loud each note is, 0 to 1, following dynamics, hairpins and accents */
  const LOUD = { ppp: 0.12, pp: 0.2, p: 0.29, mp: 0.38, mf: 0.5, f: 0.67, ff: 0.83, fff: 1 };
  const loudness = notes => {
    const hp = hairpins(notes),
      out = [];
    let v = 0.46;
    notes.forEach((n, i) => {
      const h = hp.find(q => i > q[0] && i <= q[1]);
      if (n.dyn) v = LOUD[n.dyn];
      let now = v;
      if (h) {
        const [a, b, k] = h,
          from = out[a].v,
          to =
            LOUD[notes[b].dyn] ??
            LOUD[notes[b + 1]?.dyn] ??
            Math.min(1, Math.max(0.1, from * (k === '<' ? 1.6 : 0.55)));
        if (!n.dyn) now = from + ((to - from) * (i - a)) / (b - a);
        v = now;
      }
      out.push({ v: now, a: n.acc ? Math.min(1, now * 1.45 + 0.05) : now });
    });
    return out.map(q => q.a);
  };

  /* Staves with fewer than five lines show rough pitch: where the lines sit, as steps on a treble staff, and which line a note belongs to */
  const LINES = { 1: [34], 2: [32, 36], 3: [30, 34, 38] };
  const level = (st, n) => (n === 1 ? 0 : n === 2 ? +(st >= 34) : st < 32 ? 0 : st < 36 ? 1 : 2);
  const rough = (notes, n) =>
    notes.map(q => ({
      ...q,
      p: [...new Set(q.p.map(z => LINES[n][level(z.st, n)]))].sort((a, b) => a - b).map(st => ({ st, ac: 0 })),
    }));
  /* Turn exact pitches into rough ones, by where each falls in the passage's own range */
  const roughen = (notes, n) => {
    const all = notes.flatMap(q => q.p.map(z => z.st)),
      lo = Math.min(...all),
      hi = Math.max(...all);
    return rough(
      notes.map(q => ({
        ...q,
        p: q.p.map(z => ({
          st: LINES[n][hi > lo ? Math.round(((z.st - lo) / (hi - lo)) * (n - 1)) : (n - 1) >> 1],
          ac: 0,
        })),
      })),
      n,
    );
  };

  const midi = q => natural(q.st) + q.ac;

  /* Move a spelled note by an interval of dm semitones and ds steps */
  const shift = (q, dm, ds) => {
    const m = midi(q) + dm,
      st = q.st + ds,
      ac = m - natural(st),
      easy = plain(m);
    return Math.abs(ac) > 1 || (ac && !easy.ac) ? easy : { st, ac };
  };

  /* Written transpositions: how far above concert pitch the player reads */
  const READ = [
    { id: '', label: 'Concert pitch, as in the score', dm: 0, ds: 0, clef: '' },
    { id: 'ct', label: 'Concert pitch, treble clef', dm: 0, ds: 0, clef: 'treble' },
    { id: 'cb', label: 'Concert pitch, bass clef', dm: 0, ds: 0, clef: 'bass' },
    { id: 'ca', label: 'Concert pitch, alto clef (viola)', dm: 0, ds: 0, clef: 'alto' },
    { id: 'bb', label: 'B♭: clarinet, trumpet, soprano or tenor sax', dm: 2, ds: 1, clef: 'treble' },
    { id: 'eb', label: 'E♭: alto or baritone sax', dm: 9, ds: 5, clef: 'treble' },
    { id: 'f', label: 'F: horn, English horn', dm: 7, ds: 4, clef: 'treble' },
    { id: 'g', label: 'G: alto flute', dm: 5, ds: 3, clef: 'treble' },
  ];
  const FITS = { treble: [55, 91, 71], alto: [47, 79, 60], bass: [35, 65, 50] };

  /* Pick the octave that keeps a part readable; as is when it already fits */
  const reading = (id, lane, octave = 'auto') => {
    const r = READ.find(q => q.id === id) || READ[0],
      clef = r.clef || lane.clef;
    if (!r.id || !FITS[clef]) return { dm: 0, ds: 0, clef: lane.clef, oct: 0 };
    let k = 0;
    const [lo, hi, mid] = FITS[clef];
    if (octave !== 'auto') k = +octave;
    else if (lane.lo + r.dm < lo || lane.hi + r.dm > hi) {
      let best = Infinity;
      for (const z of [0, -1, 1, -2, 2]) {
        const over = Math.max(0, lo - lane.lo - r.dm - 12 * z) + Math.max(0, lane.hi + r.dm + 12 * z - hi),
          c = over * 10 + Math.abs((lane.lo + lane.hi) / 2 + r.dm + 12 * z - mid) / 10 + Math.abs(z);
        if (c < best) {
          best = c;
          k = z;
        }
      }
    }
    return { dm: r.dm + 12 * k, ds: r.ds + 7 * k, clef, oct: k };
  };

  /* Which reading each named instrument needs. Order matters: the first match wins. */
  const KEYS = [
    ['eb', /\b(e ?(♭|b|flat) clarinet|alto sax|bari(tone)?\.? sax|e ?(♭|b|flat) horn|tenor horn)/i],
    ['bb', /\b(clarinet|trumpet|cornet|flugel|soprano sax|tenor sax|bass sax)/i],
    ['g', /\balto flute/i],
    ['f', /\b(horn|cor anglais|basset|cor)\b/i],
    ['ca', /\bviola\b/i],
    [
      'cb',
      /\b(cello|violoncello|bassoon|contrabassoon|trombone|tuba|euphonium|(double|electric|string|upright) bass|bass guitar|contrabass)\b/i,
    ],
    [
      'ct',
      /\b(piccolo|flute|oboe|violin|fiddle|recorder|whistle|guitar|mandolin|vibraphone|glockenspiel|melodica|soprano|harmonica|xylophone)/i,
    ],
  ];
  const instruments = text => {
    const out = [];
    for (const w of String(text || '')
      .split(/[,;\n]| and |&/)
      .map(s => s.trim())
      .filter(Boolean)) {
      const id = (KEYS.find(k => k[1].test(w)) || [''])[0];
      const hit = out.find(q => q.id === id);
      if (hit) hit.names.push(w);
      else out.push({ id, names: [w] });
    }
    return out;
  };

  const api = {
    instruments,
    natural,
    plain,
    lettering,
    meter,
    parse,
    write,
    layout,
    midi,
    shift,
    transpose,
    fill,
    hairpins,
    setHairpins,
    loudness,
    LINES,
    level,
    rough,
    roughen,
    READ,
    reading,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Notation = api;
})(typeof self !== 'undefined' ? self : this);
