/* A loop kept from Tap a loop: one file in loops/. No DOM, so the tests can run it.
   on and steps count sixteenth notes. parts gives each part's loop length as a difference from steps, first part 0. */
(function (root) {
  const VERSION = 1,
    METERS = { '3/4': 12, '4/4': 16, '5/4': 20, '6/8': 12, '7/8': 14 };
  const whole = x => Number.isInteger(x);
  const problems = q => {
    if (!q || typeof q !== 'object' || q.v !== VERSION) return ['This is not a loop this version can read.'];
    const o = [];
    if (typeof q.name !== 'string' || !q.name.trim()) o.push('It has no name.');
    if (!METERS[q.meter]) o.push(`Time signature ${q.meter}.`);
    else if (![1, 2, 4].some(n => n * METERS[q.meter] === q.steps)) o.push(`Length ${q.steps}.`);
    if (
      !Array.isArray(q.on) ||
      !q.on.length ||
      !q.on.every((s, i) => whole(s) && s >= 0 && s < q.steps && (!i || s > q.on[i - 1]))
    )
      o.push('Its notes are out of order or out of range.');
    if (
      !Array.isArray(q.parts) ||
      q.parts.length < 1 ||
      q.parts.length > 4 ||
      q.parts[0] !== 0 ||
      !q.parts.every(d => whole(d) && q.steps + d >= 2 && d <= q.steps)
    )
      o.push('Its parts are wrong.');
    if (!['none', 'build', 'thin'].includes(q.unfold)) o.push(`Unfolding ${q.unfold}.`);
    return o;
  };
  const text = q =>
    `{\n${['v', 'name', 'meter', 'steps', 'on', 'parts', 'unfold'].map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(q[k])}`).join(',\n')}\n}\n`;
  /* What it becomes in a score. It's written in eighth notes if it has no sixteenths. */
  const toEvent = q => {
    const eighths = [q.steps, ...q.on, ...q.parts].every(n => n % 2 === 0),
      k = eighths ? 2 : 1,
      steps = q.steps / k,
      lens = q.parts.map(d => (q.steps + d) / k);
    while (lens.length < 4) lens.push(steps + lens.length);
    return {
      steps,
      on: q.on.map(s => s / k),
      groups: q.parts.length,
      mode: 'length',
      every: 1,
      lens,
      unfold: q.unfold,
      measure: METERS[q.meter] / k,
      ...(eighths ? {} : { unit: 16 }),
    };
  };
  const api = { VERSION, METERS, problems, text, toEvent };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KeptLoop = api;
})(typeof self !== 'undefined' ? self : this);
