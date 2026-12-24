/* Where each moment falls across the page. Pure functions, no DOM.
   A linear map gives every second the same room. A stretched map gives written notes the room they need,
   and everything else in the score (lines, clouds, cues, the playhead) is placed through the same map. */
(function (root) {
  const wrap = (T, X, pads, linear) => {
    const seg = (A, v) => {
      let a = 0,
        b = A.length - 1;
      if (v <= A[0]) return 0;
      if (v >= A[b]) return b - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (A[m] <= v) a = m;
        else b = m;
      }
      return a;
    };
    const rate = i => (X[i + 1] - X[i]) / (T[i + 1] - T[i] || 1);
    const m = {
      W: X.at(-1),
      T: T.at(-1),
      linear,
      base: X.at(-1) / (T.at(-1) || 1),
      x: t => {
        const i = seg(T, t);
        return X[i] + (t - T[i]) * rate(i);
      },
      t: x => {
        const i = seg(X, x);
        return T[i] + (x - X[i]) / (rate(i) || 1);
      },
      w: (t, d) => m.x(t + d) - m.x(t),
      s: t => rate(seg(T, t)), // room for one second here
      /* A barline sits a little before its first note. Sections and line ends use the barline. */
      edge: t => m.x(t) - (pads.get(key(t)) || 0),
      scaled: f =>
        wrap(
          T,
          X.map(x => x * f),
          new Map([...pads].map(([k, v]) => [k, v * f])),
          linear,
        ),
    };
    return m;
  };
  const key = t => Math.round(t * 100);
  const line = (T, perSec) => wrap([0, T], [0, T * perSec], new Map(), true);

  /* rods: {a, b, w}: the stretch from time a to time b needs at least width w.
     covered: [a, b] passages with written notes, where the notes decide the spacing.
     pads: [time, room before the first note]. */
  const stretch = (total, perSec, rods, covered = [], pads = []) => {
    const at = new Map([
      [0, 0],
      [key(total), total],
    ]);
    for (const r of rods) for (const t of [r.a, r.b]) if (t > 0 && t < total) at.set(key(t), t);
    const T = [...at.values()].sort((a, b) => a - b),
      idx = new Map(T.map((t, i) => [key(t), i]));
    const W = T.slice(1).map((t, i) => {
      const mid = (t + T[i]) / 2,
        inside = covered.some(c => mid > c[0] && mid < c[1]);
      return (t - T[i]) * perSec * (inside ? 0.35 : 1);
    });
    const find = t => idx.get(key(Math.min(Math.max(t, 0), total)));
    const spans = rods
      .map(r => ({ i: find(r.a), j: find(r.b), w: r.w }))
      .filter(r => r.j > r.i)
      .sort((a, b) => a.j - a.i - (b.j - b.i));
    for (const r of spans) {
      let sum = 0;
      for (let k = r.i; k < r.j; k++) sum += W[k];
      if (sum < r.w) {
        const dt = T[r.j] - T[r.i],
          add = r.w - sum;
        for (let k = r.i; k < r.j; k++) W[k] += (add * (T[k + 1] - T[k])) / dt;
      }
    }
    const X = [pads.find(q => key(q[0]) === 0)?.[1] || 0]; // music that starts at once still needs room for its barline
    W.forEach((w, i) => X.push(X[i] + w));
    return wrap(T, X, new Map(pads.map(([t, p]) => [key(t), p])), false);
  };
  const api = { line, stretch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TimeMap = api;
})(typeof self !== 'undefined' ? self : this);
