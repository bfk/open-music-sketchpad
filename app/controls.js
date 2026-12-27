/* The parts that settings panels are made of. The rules: a field is written on a line, a few choices are all on show, yes or no is a switch,
   facts are always there, and explanations wait behind a question mark. */
const shownHints = new Set(), // the ones opened stay open, in every panel, until they're closed
  folds = new Map(); // which groups this person has opened or closed
const hintButton = (name, hint) =>
  hint
    ? `<button type="button" class="q" data-hint="${esc(name)}" aria-expanded="${shownHints.has(name)}" aria-label="About ${esc(name)}">?</button>`
    : '';
const hintText = (name, hint) => (hint ? `<p class="hint" ${shownHints.has(name) ? '' : 'hidden'}>${hint}</p>` : '');
const labelled = (id, l, hint) =>
  `<div class="lab"><label ${id ? `for="${id}"` : ''}>${l}</label>${hintButton(l, hint)}</div>${hintText(l, hint)}`;
const heading = (l, hint) => `<div class="lab"><h3>${l}</h3>${hintButton(l, hint)}</div>${hintText(l, hint)}`;

const textField = (id, l, v, o = '', hint = '') => labelled(id, l, hint) + `<input id="${id}" value="${esc(v)}" ${o}>`;
const areaField = (id, l, v, o = '', hint = '') =>
  labelled(id, l, hint) + `<textarea id="${id}" ${o}>${esc(v)}</textarea>`;
const sliderField = (id, l, v, a, b, s, hint = '') =>
  labelled(id, l, hint) + `<input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}">`;
const choiceField = (id, l, v, os, hint = '') =>
  labelled(id, l, hint) +
  `<select id="${id}">${os.map(o => `<option value="${o[0]}" ${String(o[0]) === String(v) ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
/* A few choices, all on show: [value, name, picture]. The group has the id, and holds the value like a menu does. */
const pickField = (id, l, v, os, hint = '', style = '') =>
  `<div class="lab"><span id="${id}-l">${l}</span>${hintButton(l, hint)}</div>${hintText(l, hint)}` +
  `<div class="pick ${style}" id="${id}" role="radiogroup" aria-labelledby="${id}-l">${os
    .map(
      ([k, name, picture]) =>
        `<label ${picture ? `title="${esc(name)}"` : ''}><input type="radio" name="${id}" value="${k}" ${String(k) === String(v) ? 'checked' : ''} ${picture ? `aria-label="${esc(name)}"` : ''}><span>${picture || ''}${picture && style !== 'words' ? '' : name}</span></label>`,
    )
    .join('')}</div>`;
const switchField = (id, l, on, hint = '') =>
  `<div class="lab sw"><label for="${id}">${l}</label>${hintButton(l, hint)}<input type="checkbox" role="switch" id="${id}" ${on ? 'checked' : ''}></div>${hintText(l, hint)}`;
const fileField = (id, l, accept) =>
  `<label class="btn plain file">${l}<input type="file" id="${id}" accept="${accept}"></label>`;
/* A group that folds away. note says what's inside while it's closed. */
const fold = (id, title, inside, { open = false, note = '', hint = '' } = {}) =>
  `<details class="fold" id="${id}" ${(folds.get(id) ?? open) ? 'open' : ''}><summary>${CHEVRON}<b>${title}</b>${note === '' ? '' : `<small>${note}</small>`}</summary><div>${hint ? `<p class="hint">${hint}</p>` : ''}${inside}</div></details>`;

const CHEVRON =
  '<svg class="chev" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m7 4 6 6-6 6"/></svg>';
const CLOSE =
  '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>';
const small = d => `<svg viewBox="0 0 40 18" aria-hidden="true">${d}</svg>`;
/* The same shapes as in the score */
const SHAPE_CHOICES = [
  ['swell', 'Swell', small('<path d="M3 9C12 1 28 1 37 9 28 17 12 17 3 9z"/>')],
  ['cresc', 'Grow', small('<path d="M4 9 36 3v12z"/>')],
  ['dim', 'Fade', small('<path d="M36 9 4 3v12z"/>')],
  ['flat', 'Even', small('<path d="M4 5h32v8H4z"/>')],
];
const MARK_CHOICES = [
  [
    'dot',
    'Dots: short notes',
    small('<circle cx="9" cy="12" r="2.500"/><circle cx="20" cy="5" r="2.500"/><circle cx="31" cy="11" r="2.500"/>'),
  ],
  ['dash', 'Dashes: brushed', small('<path d="M4 11h9v3H4zM16 4h9v3h-9zM27 10h9v3h-9z"/>')],
  [
    'x',
    'Crosses: noise, key clicks',
    small(
      '<path d="m6 8 6 6m0-6-6 6M17 2l6 6m0-6-6 6M28 8l6 6m0-6-6 6" fill="none" stroke="currentColor" stroke-width="2"/>',
    ),
  ],
];
const COLOUR_NAMES = ['Vermilion', 'Yellow', 'Cobalt', 'Teal', 'Plum', 'Coral', 'Periwinkle', 'Lime'];

/* The panel wears the colour of the section it's about. Anything that isn't in one is blue. */
const DARK_ON_TINT = [1, 1, 0, 1, 0, 1, 0, 1]; // whichever is easier to read at this size
const tintPanel = () => {
  const e = selected?.k === 'ev' && eventById(selected.id),
    s =
      selected?.k === 'sec' || selected?.k === 'pulse'
        ? piece.sections.find(s => s.id === selected.id)
        : e && sectionOf(e).s;
  for (const [k, v] of [
    ['--tint', s ? SECTION_COLOURS[s.col] : ''],
    ['--on-tint', s ? (DARK_ON_TINT[s.col] ? '#141216' : '#fff') : ''],
  ])
    v ? $('side').style.setProperty(k, v) : $('side').style.removeProperty(k);
};
const panelHeading = (t, about = '') =>
  `<div class="hd"><div><h2>${esc(t)}</h2>${about ? `<p>${esc(about)}</p>` : ''}</div><button id="x" aria-label="Close">${CLOSE}</button></div>`;

/* A group of choices takes the value of the one picked, before anything else hears about it */
$('side').addEventListener(
  'change',
  e => {
    const g = e.target.type === 'radio' && e.target.closest('.pick');
    if (g) g.value = e.target.value;
  },
  true,
);
$('side').addEventListener('click', e => {
  const q = e.target.closest('.q'),
    f = e.target.closest('summary')?.parentElement;
  if (q) {
    const on = q.getAttribute('aria-expanded') !== 'true',
      name = q.dataset.hint;
    on ? shownHints.add(name) : shownHints.delete(name);
    q.setAttribute('aria-expanded', on);
    q.closest('.lab').nextElementSibling.hidden = !on;
  } else if (f?.id) folds.set(f.id, !f.open); // it's about to change
});
