const test = require('node:test'), assert = require('node:assert'), T = require('../app/timemap.js');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const rods = [{ a: 10, b: 11, w: 40 }, { a: 11, b: 12, w: 90 }, { a: 12, b: 16, w: 30 }, { a: 5, b: 30, w: 600 }];

test('a linear map is even', () => { const m = T.line(100, 3); near(m.x(50), 150); near(m.t(150), 50); near(m.edge(10), 30); });
test('every passage gets the room it asked for', () => { const m = T.stretch(60, 4, rods, [[10, 16]]); for (const r of rods) assert.ok(m.w(r.a, r.b - r.a) >= r.w - 1e-6); });
test('time never runs backwards, and x and t undo each other', () => { const m = T.stretch(60, 4, rods, [[10, 16]]); let p = -1; for (let t = 0; t <= 60; t += 0.13) { const x = m.x(t); assert.ok(x > p); p = x; near(m.t(x), t); } });
test('free passages stay even', () => { const m = T.stretch(60, 4, rods.slice(0, 3), [[10, 16]]); near(m.w(20, 5), 20); near(m.w(40, 5), 20); near(m.w(0, 5), 20); });
test('barlines sit before their note, and scaling keeps proportions', () => { const m = T.stretch(60, 4, rods, [[10, 16]], [[10, 12]]); near(m.edge(10), m.x(10) - 12); near(m.edge(11), m.x(11)); const s = m.scaled(2); near(s.x(33), 2 * m.x(33)); near(s.edge(10), 2 * m.edge(10)); });
test('passages that overlap both get their room', () => { const m = T.stretch(20, 2, [{ a: 0, b: 10, w: 100 }, { a: 5, b: 15, w: 100 }]); assert.ok(m.w(0, 10) >= 100 - 1e-6 && m.w(5, 10) >= 100 - 1e-6); });

test('music at the very start keeps its first barline on the page', () => { const m = T.stretch(10, 10, [], [], [[0, 15]]); assert.equal(m.edge(0), 0); assert.equal(m.x(0), 15); assert.ok(Math.abs(m.t(m.x(4)) - 4) < 1e-9); });
