/* Small helpers and constants used everywhere. */
const $ = i => document.getElementById(i),
  esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  round1 = v => Math.round(v * 10) / 10,
  formatTime = s => {
    s = Math.max(0, Math.round(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
const uid = () => Math.random().toString(36).slice(2, 9);
const seededRandom = str => {
  let h = 1779033703;
  for (const c of String(str)) ((h = Math.imul(h ^ c.charCodeAt(0), 3432918353)), (h = (h << 13) | (h >>> 19)));
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
};
const PITCH_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const SECTION_COLOURS = ['#e8432b', '#f2b21d', '#2457d6', '#0f8f86', '#8c2f6b', '#f08a6c', '#5b6fe0', '#c9d23a'],
  TAKES_DARK_TEXT = [0, 1, 0, 0, 0, 1, 0, 1];
const PART_HEIGHT = 92;
const noteName = m => PITCH_NAMES[m % 12] + (Math.floor(m / 12) - 1);
/* notes in turn: each is one pitch, or a list to play together, written C4+E4+G4 */
const asList = n => (Array.isArray(n) ? n : [n]),
  pitchesText = n => asList(n).map(noteName).join('+');
