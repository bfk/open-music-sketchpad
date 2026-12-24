/* ---------- drawing (screen and print share this) ---------- */
const SCREEN = {
  ink: 'var(--ink)',
  mute: 'var(--mute)',
  line: 'var(--line)',
  staff: 'var(--staff)',
  bg: 'var(--bg)',
  hot: 'var(--hot)',
  tint: 0.07,
};
const PRINT = {
  ink: '#141216',
  mute: '#645e66',
  line: '#cfcad0',
  staff: '#8b848d',
  bg: '#fff',
  hot: '#d3301b',
  tint: 0.06,
};
/* a Bravura symbol. k is staff space / 250. glC centres it on x. */
const symbolAt = (n, x, y, k, f) =>
  `<path d="${GLYPHS[n].d}" transform="translate(${round1(x)} ${round1(y)}) scale(${k})" fill="${f}"/>`;
const symbolCentred = (n, x, y, g, f) =>
  symbolAt(n, x - ((GLYPHS[n].box[0] + GLYPHS[n].box[2]) / 2) * g, y, g / 250, f);
const ACCIDENTALS = { 1: 'sharp', '-1': 'flat', 0: 'natural', 2: 'dsharp', '-2': 'dflat' },
  HALF_HEAD = GLYPHS.black.box[2] / 2; /* HW: half a notehead */
/* an accidental, its right edge clear of a notehead centred on x */
const accidentalAt = (a, x, y, g, f) =>
  symbolAt(ACCIDENTALS[a], x - (HALF_HEAD + 0.25 + GLYPHS[ACCIDENTALS[a]].box[2]) * g, y, g / 250, f);
const noteheadAt = (n, x, y, g, f) => symbolCentred(n >= 96 ? 'whole' : n >= 48 ? 'half' : 'black', x, y, g, f);
const stemX = (x, up, g) => x + (up ? 1 : -1) * (HALF_HEAD - MEASURE.stemThickness / 2) * g;
const ledgerLines = (x, q, bot, g, C) => {
  let o = '';
  const w = (HALF_HEAD + MEASURE.legerLineExtension) * g;
  for (let v = -2; v >= q; v -= 2) o += `M${round1(x - w)} ${round1(bot - (v * g) / 2)}h${round1(2 * w)}`;
  for (let v = 10; v <= q; v += 2) o += `M${round1(x - w)} ${round1(bot - (v * g) / 2)}h${round1(2 * w)}`;
  return o ? `<path d="${o}" stroke="${C.staff}" stroke-width="${round1(MEASURE.legerLineThickness * g)}"/>` : '';
};
/* one note or several on a stem: seconds sit side by side, accidentals step left */
const noteStack = (ms, x, bot, g, base, C, k, len = 24) => {
  let o = '',
    side = 0,
    last = -99,
    ax = 0,
    la = -99;
  for (const m of [...asList(ms)].sort((a, b) => stepOf(a) - stepOf(b))) {
    const q = stepOf(m) - BOTTOM_LINE[base],
      y = bot - (q * g) / 2,
      X = x + (side = q - last < 2 && !side ? 1 : 0) * HALF_HEAD * 1.85 * g;
    last = q;
    o += ledgerLines(X, q, bot, g, C);
    if (accOf(m)) {
      ax = q - la < 6 ? ax + 1 : 0;
      la = q;
      o += accidentalAt(accOf(m), x - ax * g * 1.15, y, g * 0.9, k);
    }
    o += noteheadAt(len, X, y, g, k);
  }
  return o;
};
/* a tie or slur: thin at the ends, thicker in the middle */
const slurPath = (x1, y1, x2, y2, h, g, f) => {
  const m = (x1 + x2) / 2,
    y = (y1 + y2) / 2,
    t = MEASURE.slurMidpointThickness * g * 0.7,
    s = Math.sign(h);
  return `<path d="M${round1(x1)} ${round1(y1)}Q${round1(m)} ${round1(y + h + s * t)} ${round1(x2)} ${round1(y2)}Q${round1(m)} ${round1(y + h - s * t)} ${round1(x1)} ${round1(y1)}Z" fill="${f}" stroke="${f}" stroke-width="${round1(MEASURE.slurEndpointThickness * g)}" stroke-linejoin="round"/>`;
};
const BOTTOM_LINE = { treble: 30, alto: 24, bass: 18 };
/* view: the transposition being drawn, or null for concert pitch. Playback never uses it. */
let reading = null;
const spellPitch = m => {
  const q = typeof m === 'number' ? Notation.plain(m) : m;
  return reading ? Notation.shift(q, reading.dm, reading.ds) : q;
};
const stepOf = m => spellPitch(m).st,
  accOf = m => spellPitch(m).ac;
const clefFor = (L, ns) =>
  reading ? reading.clef : L.kind === 'keys' && ns && Math.min(...ns.flat()) < 50 ? 'bass' : L.clef;
