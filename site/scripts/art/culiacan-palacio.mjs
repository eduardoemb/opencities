// The state government palace of Sinaloa: a flat concrete roof of 114 m on each side on tall columns, three floors behind bands of ribbed concrete around an open patio, and the gardens and the square before it.
// Outline from OpenStreetMap (ODbL). Everything else is measured in two photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), https://www.sinaloa360.com/palacio-de-gobierno-de-sinaloa/: one from the air, fitted to the outline, and one in the patio.
// The sides and the rear are in no openly licensed photo, so the front goes on around them. The patio's murals, the emblems, banners, flags, lettering, Christmas lights and event tents are left out. Keep them so.
const { PI, cos, sin, min, max, abs, hypot, floor, ceil, round: near } = Math;
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }, many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), pick = (list, a, b) => list[floor(hash(a, b) * list.length)];
/** The middle of the building. p runs out of the front, to the northeast, and q along it, to the northwest. */
const SPOT = [24.798029, -107.408436], TURN = 45.3, MID = [8.7, 7], ZERO = 28.55;
/** Half widths in meters: the roof, the bands of the floors and how far they run, the windows, the walls and the opening of the patio. Heights are above the square. */
const ROOF = 57.1, BAND = 48, RUN = 45, PANE = 43.4, CORE = 18.6, OPEN = 13, TOP = 21.1, DECK = 20.4, SOFFIT = 16.7, FLOOR = 2.1, BANDS = [[5.2, 7.7], [9.15, 11.65], [13.1, 15.6]], UP = 1.4, POSTS = [-43.4, -31, -18.6, -6.2, 6.2, 18.6, 31, 43.4];
/** The terrace before the door: half its width, its edge and the foot of its 15 steps. Then the steps at the sides and the rear: where they are along the wall and half their width. */
const FRONT = { half: 15.1, edge: 63.2, foot: 67.4, steps: 15 }, SIDE = [null, 5.7, 0, -5.7], WAY = 4, GARDEN = 57.4;
const RIB = ["concrete #d0bfab", "concrete #cbbaa6", "concrete #c6b5a1", "concrete #c1b09c", "concrete #d3c3b0"], STAIN = ["concrete #b9a896", "concrete #b3a290", "concrete #bdac9a"], SMOOTH = "concrete #dcc9b2", RIM = "concrete #d2cabf", GAP = "concrete #a39280", UNDER = "concrete #b49c84", BROWN = "concrete #a0866d", POST = "concrete #ecd0aa", WALL = "concrete #ecdcc2", GLASS = ["glass #434b4f", "glass #3b4347", "glass #4b5356"], BLIND = "paint #c9c3b6", FRAME = "metal #3a3733", TILES = ["stone #cdaf8f", "stone #c4a585", "stone #d6b999", "stone #bb9c7c"], JOINT = "stone #6f5d4d", STEP = "stone #b7aa99", RISER = "stone #a89a87", NOSE = "stone #d9ccb9", WHITE = "paint #e6e5e2", COVER = "concrete #a8aebb", COVER2 = "concrete #9da4b2", PINK = "concrete #cdb5a9", LAMP = "lamp #ffe2b4", RED = "paint #b8402f";

/** Places, faces that point the right way and boxes, in the building's own directions. Heights are above the square. */
function kit(K) {
  const f = K.turned(SPOT, TURN), flat = (p, q) => f.flat([p + MID[0], q + MID[1]]), P = (p, q, h) => { const [x, y] = flat(p, q); return [x, ZERO + h, -y]; }, G = (p, q) => K.ground(...flat(p, q)) - ZERO;
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mul = (a, k) => a.map((v) => v * k), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), O = P(0, 0, 0), EP = sub(P(1, 0, 0), O), EQ = sub(P(0, 1, 0), O), HIGH = [0, 1, 0], LOW = [0, -1, 0];
  const face = (t, m, dir, ...q) => { const r = dot(K.cross(sub(q[1], q[0]), sub(q[2], q[0])), dir) >= 0 ? q : [...q].reverse(); for (let i = 2; i < r.length; i++) t.tri(m, r[0], r[i - 1], r[i]); };
  /** A box. `skip` leaves out sides that nobody sees: b for the bottom, t for the top. */
  const box = (t, m, p0, q0, p1, q1, h0, h1, skip = "") => { const c = (h) => [P(p0, q0, h), P(p1, q0, h), P(p1, q1, h), P(p0, q1, h)], a = c(h0), b = c(h1), dirs = [mul(EQ, -1), EP, EQ, mul(EP, -1)]; dirs.forEach((d, i) => { const j = (i + 1) % 4; face(t, m, d, a[i], a[j], b[j], b[i]); }); if (!skip.includes("b")) face(t, m, LOW, ...a); if (!skip.includes("t")) face(t, m, HIGH, ...b); };
  const level = (t, m, p0, q0, p1, q1, h, up = true) => face(t, m, up ? HIGH : LOW, P(p0, q0, h), P(p1, q0, h), P(p1, q1, h), P(p0, q1, h));
  /** A level frame between two squares around the middle. */
  const frame = (t, m, o, i, h, up = true) => { for (const [p0, q0, p1, q1] of [[-o, i, o, o], [-o, -o, o, -i], [i, -i, o, i], [-o, -i, -i, i]]) level(t, m, p0, q0, p1, q1, h, up); };
  const lathe = (t, m, p, q, list, n = 8, o = {}) => t.skin(m, list.map(([r, h]) => many(n, (i) => P(p + r * cos((i / n) * 2 * PI), q + r * sin((i / n) * 2 * PI), h))), o);
  /** One of the four sides: along it, out from the middle and up. 0 is the front, then around by the left. */
  const side = (k) => { const at = [(a, o) => [o, a], (a, o) => [-a, o], (a, o) => [-o, -a], (a, o) => [a, -o]][k], M = (a, o, h) => P(...at(a, o), h), OUT = sub(M(0, 1, 0), M(0, 0, 0)), A = sub(M(1, 0, 0), M(0, 0, 0)); return { k, at, M, OUT, IN: mul(OUT, -1), A, wall: (t, m, a0, a1, h0, h1, o, out = true) => face(t, m, out ? OUT : mul(OUT, -1), M(a0, o, h0), M(a1, o, h0), M(a1, o, h1), M(a0, o, h1)), box: (t, m, a0, a1, o0, o1, h0, h1, skip) => { const [p, q] = at(a0, o0), [r, s] = at(a1, o1); box(t, m, min(p, r), min(q, s), max(p, r), max(q, s), h0, h1, skip); } }; };
  /** Ribbed concrete, cast in panels: narrow strips of nearly the same tone, with rain marks under the edge and a thin joint after every panel. */
  const ribbed = (t, S, a0, a1, h0, h1, o, { out = true, panel = 3.1, strip = 0.52, seed = 1, worn = 0.4 } = {}) => {
    const n = max(1, near((a1 - a0) / panel)), w = (a1 - a0) / n; for (let i = 0; i < n; i++) {
      const p0 = a0 + i * w, base = floor(hash(i, seed) * 4), old = hash(i, seed + 9) < worn, m = max(1, near(w / strip)); S.wall(t, GAP, p0, p0 + 0.045, h0, h1, o, out);
      for (let j = 0; j < m; j++) { const x0 = p0 + 0.045 + ((w - 0.045) * j) / m, x1 = p0 + 0.045 + ((w - 0.045) * (j + 1)) / m, tone = RIB[(base + (hash(i * 31 + j, seed) < 0.4 ? 1 : 0)) % RIB.length]; if (old && hash(i * 17 + j, seed + 3) < 0.65) { const cut = h1 - (h1 - h0) * (0.25 + 0.7 * hash(i * 13 + j, seed + 5)); S.wall(t, pick(STAIN, i + j, seed), x0, x1, cut, h1, o, out); S.wall(t, tone, x0, x1, h0, cut, o, out); } else S.wall(t, tone, x0, x1, h0, h1, o, out); }
    }
  };
  /** A lamp set into a ceiling. */
  const spot = (t, p, q, h, r = 0.17) => { level(t, "metal #d8d4cc", p - r - 0.06, q - r - 0.06, p + r + 0.06, q + r + 0.06, h - 0.012, false); level(t, LAMP, p - r, q - r, p + r, q + r, h - 0.03, false); };
  return { K, f, flat, P, G, face, box, level, frame, lathe, side, ribbed, spot, add, mul, sub, EP, EQ, HIGH, LOW };
}

/** The roof box: its ribbed edge, the underside with its lamps, and the opening over the patio. */
function lidOf(s, light, Q) {
  const sides = many(4, Q.side);
  for (const S of sides) {
    Q.ribbed(s, S, -ROOF, ROOF, SOFFIT, TOP - 0.12, ROOF, { panel: 3.17, seed: S.k + 1, worn: 0.45 }); S.wall(s, RIM, -ROOF, ROOF, TOP - 0.12, TOP, ROOF); S.wall(s, WHITE, -ROOF + 0.55, ROOF - 0.55, DECK, TOP, ROOF - 0.55, false);
    S.wall(light, RIB[2], -ROOF, ROOF, SOFFIT, TOP, ROOF); S.wall(light, RIB[2], -OPEN, OPEN, SOFFIT, TOP + 0.4, OPEN, false);
    Q.ribbed(s, S, -OPEN, OPEN, SOFFIT, TOP - 0.3, OPEN, { out: false, panel: 2.6, seed: S.k + 21, worn: 0.55 }); S.box(s, WHITE, -OPEN - 0.3, OPEN, OPEN, OPEN + 0.3, TOP - 0.3, TOP + 0.45);
    // Lamps under the roof, outside and around the patio.
    for (let i = 0; i < 9; i++) { const a = -49.6 + i * 12.4; if (abs(a) < 55) Q.spot(s, ...S.at(a, 52.4), SOFFIT); } for (const a of [-9.3, -3.1, 3.1, 9.3]) Q.spot(s, ...S.at(a, 15.8), SOFFIT);
    // Deep beams between the columns and the floors.
    for (const a of [-17.8, 17.8]) S.box(s, UNDER, a - 0.7, a + 0.7, PANE, ROOF - 0.6, SOFFIT - 0.02, SOFFIT, "t");
  }
  Q.frame(s, RIM, ROOF, ROOF - 0.55, TOP); Q.frame(s, UNDER, ROOF, PANE, SOFFIT, false); Q.frame(s, BROWN, CORE, OPEN, SOFFIT, false); Q.frame(s, COVER, ROOF - 0.55, 47.4, DECK); Q.frame(s, COVER2, 47.4, OPEN + 0.3, DECK + 0.01); Q.frame(light, COVER, ROOF, OPEN, TOP - 0.1); Q.frame(light, UNDER, ROOF, PANE, SOFFIT, false);
}
/** What stands on the roof: curbs between its bays, the deck for helicopters, rooms, machines, dishes and three masts. No letter on the deck. */
function onRoof(s, light, Q) {
  const both = [s, light], h = DECK, curb = (p0, q0, p1, q1) => Q.box(s, WHITE, min(p0, p1) - 0.22, min(q0, q1) - 0.22, max(p0, p1) + 0.22, max(q0, q1) + 0.22, h, h + 0.34, "b");
  curb(47.4, -39.4, 47.4, 42.5); curb(-27.6, -39.4, -27.6, 42.5); curb(-27.6, -39.4, 47.4, -39.4); curb(-27.6, 42.5, 24, 42.5); curb(-27.6, -17.8, 47.4, -17.8); curb(27.9, -39.4, 27.9, 16); curb(-27.6, 15.5, 16, 15.5); curb(6, -39.4, 6, -30);
  // Coats of paint of different age between the curbs.
  for (const [a, b, c, d, m] of [[-27, -39, 27.6, -30.4, "concrete #a2a9b7"], [28.2, -17.4, 47, 4, "concrete #a0a6b1"], [28.2, -39, 47, -18.2, "concrete #969eac"], [-27, 16, -8.6, 42, "concrete #a3a9b4"], [-56, -50, -47, 20, "concrete #9ca3b0"], [-20, 47.9, 30, 56, "concrete #9fa6b3"], [48, -52, 56, -4, "concrete #adb2bd"]]) Q.level(s, m, a, b, c, d, h + 0.02);
  // The landing deck on its steel frame, over rooms with white panels.
  const [p0, p1, q0, q1, y] = [24.2, 48.7, 16.4, 40.3, 23.1]; for (const t of both) { Q.box(t, "paint #c79a3a", p0, q0, p1, q1, y - 0.25, y); Q.level(t, "paint #4b6b53", p0 + 0.35, q0 + 0.35, p1 - 0.35, q1 - 0.35, y + (t === light ? 0.7 : 0.012)); }
  for (const [a, b, c, d] of [[p0 + 0.5, q0 + 0.5, p1 - 0.5, q0 + 0.66], [p0 + 0.5, q1 - 0.66, p1 - 0.5, q1 - 0.5], [p0 + 0.5, q0 + 0.5, p0 + 0.66, q1 - 0.5], [p1 - 0.66, q0 + 0.5, p1 - 0.5, q1 - 0.5]]) Q.level(s, WHITE, a, b, c, d, y + 0.02);
  const [mp, mq] = [(p0 + p1) / 2, (q0 + q1) / 2]; for (let i = 0; i < 28; i++) { const [a, b] = [i, i + 1].map((k) => (k / 28) * 2 * PI), at = (r, w) => Q.P(mp + r * cos(w), mq + r * sin(w), y + 0.022); Q.face(s, WHITE, Q.HIGH, at(3.1, a), at(3.5, a), at(3.5, b), at(3.1, b)); }
  for (const e of [0, 1]) for (let i = 0; i <= 4; i++) { const p = e ? p1 - 0.4 : p0 + 0.6, q = q0 + 0.4 + (i * (q1 - q0 - 0.8)) / 4; Q.box(s, "metal #c4c8cc", p - 0.12, q - 0.12, p + 0.12, q + 0.12, h, y - 0.5, "bt"); }
  for (const [a, b] of [[p0, p1]]) for (const q of [q0 + 0.4, mq, q1 - 0.4]) Q.box(s, "metal #b9bec4", a + 0.3, q - 0.12, b - 0.3, q + 0.12, y - 0.55, y - 0.25, "t"); for (const p of [p0 + 0.6, mp, p1 - 0.4]) Q.box(s, "metal #b9bec4", p - 0.12, q0 + 0.3, p + 0.12, q1 - 0.3, y - 0.55, y - 0.25, "t");
  for (const [a, b] of [[q0 + 0.4, q0 + 6], [q0 + 12, q0 + 6.4], [q1 - 0.6, q1 - 6.2]]) s.bar("metal #b9bec4", Q.P(p1 - 0.4, a, h + 0.1), Q.P(p1 - 0.4, b, y - 0.6), 0.12);
  Q.box(s, "paint #dedfde", p0 + 1.5, q0 + 11, p1 - 1.2, q1 - 1, h, y - 0.55, "bt"); Q.box(light, "paint #d2d3d2", p0 + 1, q0 + 8, p1 - 1, q1 - 1, h, y - 0.25, "bt"); for (let q = q0 + 13; q < q1 - 1.5; q += 1.9) Q.box(s, "metal #aab0b3", p1 - 1.2, q, p1 - 1.15, q + 0.05, h, y - 0.55, "bt");
  // Two pink rooms beside it, the lit room at the foot of a mast, and the machines.
  const room = (a, b, c, d, high, m = PINK) => { for (const t of both) Q.box(t, m, a, b, c, d, h, h + high, "b"); Q.box(s, WHITE, a - 0.1, b - 0.1, c + 0.1, d + 0.1, h + high, h + high + 0.12, "b"); };
  room(35.5, 4.4, 48.4, 13.8, 2.3); room(-8, 21.6, -0.2, 31.6, 2.4); room(0, -28.8, 14.3, -21.3, 3.25, "concrete #d3bfa4"); Q.box(s, "metal #8d7a5a", 11.4, -21.32, 12.6, -21.24, h, h + 2.1, "b"); Q.box(s, LAMP, 14.3, -25.4, 14.42, -24.9, h + 2.1, h + 2.5);
  for (const [a, b, c, d, k] of [[-21.6, -16.2, -20, -14.4, 1.5], [-21.6, -5.4, -20, -3.6, 1.5], [15.2, -28.6, 17, -20.6, 0.5], [22, -18.8, 24.6, -14.8, 1.1], [14.8, 15.9, 17.6, 18.2, 1.1], [10, 25.6, 12, 27.4, 0.9], [18.8, -35.4, 20.2, -33.8, 1], [18.8, -33, 20.2, -31.4, 1], [44, 2, 45, 2.8, 1], [46.4, 14.4, 47.2, 15.2, 1.1], [46.4, 15.4, 47.2, 16.2, 1.1], [33, -36, 34.6, -34.4, 0.9], [38, -23, 39.2, -21.6, 0.9]]) { Q.box(s, "metal #a9adab", a, b, c, d, h, h + k, "b"); Q.box(s, "metal #55595a", a + 0.2, b + 0.2, c - 0.2, d - 0.2, h + k, h + k + 0.04, "b"); }
  // Pipes along the curbs, and vents.
  for (const [a, b, c, d] of [[47, -39, 47, -1], [27.4, -17, 27.4, 3], [-27, 16, -1, 16], [24, 3.4, 47, 3.4]]) s.bar("metal #9ea3a6", Q.P(a, b, h + 0.5), Q.P(c, d, h + 0.5), 0.12); for (let i = 0; i < 9; i++) { const p = -24 + 8.6 * i, q = i % 2 ? -34 : 20 - (i % 3) * 4; if (abs(p) > OPEN + 1 || abs(q) > OPEN + 1) if (p < 23 || q < 15) Q.lathe(s, WHITE, p, q, [[0.12, h], [0.12, h + 0.55], [0.2, h + 0.56], [0.2, h + 0.68]], 6); }
  // A dish and two smaller ones.
  for (const [p, q, r, k] of [[10.4, 16.8, 1.75, 2.9], [42, -14.6, 0.9, 1.6], [46, 9, 0.6, 3]]) { s.bar("metal #8f9493", Q.P(p, q, h), Q.P(p, q, h + k), 0.2); const c = Q.P(p, q, h + k + 0.3), d = [0.55, 0.62, 0.56], l = hypot(...d), z = d.map((v) => v / l), x = (() => { const v = Q.K.cross([0, 1, 0], z), n = hypot(...v); return v.map((w) => w / n); })(), w = Q.K.cross(z, x), at = (g, a, o) => c.map((v, i) => v + x[i] * g * cos(a) + w[i] * g * sin(a) + z[i] * o); for (let i = 0; i < 12; i++) { const [a, b] = [i, i + 1].map((j) => (j / 12) * 2 * PI); for (const [g0, o0, g1, o1] of [[0, 0, r * 0.55, r * 0.09], [r * 0.55, r * 0.09, r, r * 0.3]]) for (const e of [1, -1]) Q.face(s, i % 2 ? "paint #dcdcd8" : "paint #d1d2ce", Q.mul(z, e), at(g0, a, o0), at(g1, a, o1), at(g1, b, o1), at(g0, b, o0)); } s.bar("metal #8f9493", at(0, 0, 0), at(0, 0, r * 0.75), 0.06); }
  // Masts of steel lattice with red lamps. The highest stands on stays.
  for (const [p, q, high, w, lamps, stay] of [[-19.6, -2.3, 74.8, 0.62, [74.8, 58, 40.5, 21.5 + 2.5], 1], [-9.4, -31.5, 52.5, 0.5, [52.5]], [4, -17.7, 35.7, 0.16, []]]) {
    const n = max(3, near((high - h) / 3)), leg = (i, k) => { const a = (i * 2 * PI) / 3 + 0.4; return Q.P(p + w * cos(a), q + w * sin(a), k); };
    for (let j = 0; j < n; j++) { const [a, b] = [h + ((high - h) * j) / n, h + ((high - h) * (j + 1)) / n], m = floor(j / 2) % 2 ? WHITE : RED; for (let i = 0; i < 3; i++) { if (w < 0.2 && i) continue; s.bar(m, leg(i, a), leg(i, b), w < 0.2 ? 0.14 : 0.1); if (w > 0.2) { s.bar(m, leg(i, a), leg((i + 1) % 3, (a + b) / 2), 0.05); s.bar(m, leg((i + 1) % 3, (a + b) / 2), leg(i, b), 0.05); } } }
    const f = 3; if (w > 0.2) for (let j = 0; j < f; j++) light.bar(j % 2 ? "paint #cfaaa4" : "paint #b9584a", Q.P(p, q, h + ((high - h) * j) / f), Q.P(p, q, h + ((high - h) * (j + 1)) / f), 0.5);
    for (const k of lamps) Q.lathe(s, "lamp #ff4038", p, q, [[0.05, k], [0.42, k + 0.15], [0.42, k + 0.65], [0.05, k + 0.8]], 6); if (stay) for (let i = 0; i < 3; i++) { const a = PI + (i * 2 * PI) / 3; for (const k of [0.45, 0.72, 0.98]) s.bar("metal #8d9296", Q.P(p + w * cos(a), q + w * sin(a), h + (high - h) * k), Q.P(...[p + 24 * cos(a), q + 24 * sin(a)], h), 0.03); }
  }
}

/** The floors: bands of ribbed concrete, windows behind them, posts and ceilings with lamps. */
function floorsOf(s, light, Q) {
  const sides = many(4, Q.side), tops = [...BANDS.slice(1).map(([a]) => a), SOFFIT];
  BANDS.forEach(([h0, h1], n) => {
    const deck = h0 + UP, over = tops[n];
    for (const S of sides) {
      // Over the door the second floor has a deep balcony in place of its band.
      const parts = S.k === 0 && n === 1 ? [[-RUN, -15.8], [15.8, RUN]] : [[-RUN, RUN]];
      for (const [a, b] of parts) { Q.ribbed(s, S, a, b, h0, h1 - 0.08, BAND, { panel: 6.2, strip: 0.5, seed: 40 + n * 4 + S.k, worn: 0.25 }); S.box(s, RIM, a, b, BAND - 0.28, BAND + 0.03, h1 - 0.08, h1, "b"); S.wall(s, SMOOTH, a, b, deck, h1, BAND - 0.28, false); for (const [e, d] of [[a, -1], [b, 1]]) Q.face(s, SMOOTH, Q.mul(S.A, d), S.M(e, BAND - 0.28, h0), S.M(e, BAND, h0), S.M(e, BAND, h1), S.M(e, BAND - 0.28, h1)); S.wall(light, RIB[1], a, b, h0, h1, BAND); }
      Q.ribbed(s, S, -OPEN + 0.32, OPEN - 0.32, h0, h1 - 0.08, OPEN, { out: false, panel: 6.2, strip: 0.3, seed: 60 + n * 4 + S.k, worn: 0.35 }); S.box(s, RIM, -OPEN + 0.32, OPEN - 0.32, OPEN - 0.03, OPEN + 0.28, h1 - 0.08, h1, "b"); S.wall(s, SMOOTH, -OPEN, OPEN, deck, h1, OPEN + 0.28); S.wall(light, RIB[1], -OPEN, OPEN, h0, h1, OPEN, false);
      // Windows of the outside, with frames, blinds and posts, and those of the gallery.
      const w = 1.55, count = near((2 * PANE) / w), rail = deck + 1.05; for (let i = 0; i < count; i++) { const a = -PANE + i * w, r = hash(i * 7 + S.k * 91, n + 2); S.wall(s, r < 0.1 ? BLIND : pick(GLASS, i, S.k + n), a + 0.05, a + w - 0.05, deck, over, PANE); S.box(s, FRAME, a - 0.04, a + 0.04, PANE, PANE + 0.09, deck, over, "bt"); }
      S.box(s, FRAME, -PANE, PANE, PANE, PANE + 0.07, rail, rail + 0.07); S.box(s, FRAME, -PANE, PANE, PANE, PANE + 0.09, over - 0.16, over, "t"); S.wall(light, GLASS[0], -PANE, PANE, deck, over, PANE);
      for (const a of POSTS.slice(1, -1)) S.box(s, POST, a - 0.4, a + 0.4, PANE - 0.1, PANE + 0.7, deck, over, "bt");
      for (let i = 0; i < 12; i++) { const a = -CORE + i * 3.1; S.wall(s, i % 3 === 1 ? WALL : pick(GLASS, i, S.k + 5), a + 0.05, a + 3.05, deck, over, CORE, false); S.box(s, FRAME, a - 0.05, a + 0.05, CORE - 0.09, CORE, deck, over, "bt"); } S.wall(s, FRAME, -CORE, CORE, over - 0.3, over, CORE - 0.02, false);
      // Long lamps along the top of the windows, warm after dark.
      for (let i = 0; i < 14; i++) S.box(s, LAMP, -PANE + 0.9 + i * 6.2, -PANE + 3.7 + i * 6.2, PANE + 0.1, PANE + 0.2, over - 0.16, over - 0.05);
      for (let i = 0; i < 8; i++) Q.spot(s, ...S.at(-43.4 + i * 12.4 - 0.001, 45.8), h0); for (const a of [-9.3, -3.1, 3.1, 9.3]) Q.spot(s, ...S.at(a, 15.8), h0);
      // The white pipe in each corner of the patio.
      Q.box(s, WHITE, ...S.at(OPEN - 0.05, OPEN - 0.05).map((v) => v - 0.11), ...S.at(OPEN - 0.05, OPEN - 0.05).map((v) => v + 0.11), h0 + 0.1, h1 - 0.35);
    }
    // Each floor: its underside, and the walk behind the band. The corners are cut out of the outer edge.
    for (const [h, up] of [[h0, false], [deck, true]]) { const m = up ? "concrete #a2978a" : n ? UNDER : BROWN, o = BAND - 0.1; if (n || up) { Q.frame(s, m, RUN, up ? PANE : PANE - 0.4, h, up); Q.frame(s, m, CORE, OPEN, h, up); } else { Q.frame(s, m, RUN, OPEN, h, up); } for (const S of sides) { const [p, q] = S.at(-RUN, RUN), [r, t] = S.at(RUN, o); if (!(S.k === 0 && n === 1)) Q.level(s, m, min(p, r), min(q, t), max(p, r), max(q, t), h, up); else for (const [a, b] of [[-RUN, -15.8], [15.8, RUN]]) Q.level(s, m, RUN, a, o, b, h, up); } }
    Q.frame(light, UNDER, BAND, OPEN, h0, false);
  });
  // The balcony: its front, its floor of dark tiles and a low rail.
  const F = sides[0], [h0, h1] = BANDS[1], deck = h0 + UP, out = 54.9, e = 15.8;
  Q.ribbed(s, F, -e, e, h0, h1 - 0.08, out, { panel: 6.3, strip: 0.7, seed: 88, worn: 0.15 }); F.box(s, RIM, -e, e, out - 0.3, out + 0.03, h1 - 0.08, h1, "b"); F.wall(s, SMOOTH, -e, e, deck, h1, out - 0.3, false); for (const d of [-1, 1]) { F.box(s, SMOOTH, min(d * e, d * (e - 0.3)), max(d * e, d * (e - 0.3)), PANE + 1.6, out - 0.3, h0, h1, "b"); } Q.level(s, UNDER, RUN, -e, out, e, h0, false); Q.level(s, "stone #7d6e60", PANE, -e, out - 0.3, e, deck); for (let q = -e + 1.2; q < e; q += 1.2) Q.level(s, "stone #5d5046", PANE + 0.3, q - 0.03, out - 0.3, q + 0.03, deck + 0.01); for (let p = PANE + 1; p < out - 0.4; p += 1.2) Q.level(s, "stone #5d5046", p - 0.03, -e, p + 0.03, e, deck + 0.012);
  for (const a of [-12, -4, 4, 12]) Q.spot(s, 51.4, a, h0); Q.box(light, RIB[1], BAND - 1, -e, out, e, h0, h1);
}

/** The columns, the open ground floor with its tiles and posts, the rooms behind the patio, and the patio. */
function below(s, light, Q) {
  const sides = many(4, Q.side), both = [s, light], foot = (p, q, w = 2) => min(...[[-w, -w], [w, -w], [w, w], [-w, w]].map(([a, b]) => Q.G(p + a, q + b))) - 0.06;
  // Blades of concrete under the roof. The corner ones look to the front and the rear.
  const blade = (S, a0, a1) => { const [p, q] = S.at((a0 + a1) / 2, 53.1), g = foot(p, q, 2.6); S.box(light, SMOOTH, a0, a1, 50.6, 55.6, g, SOFFIT, "bt"); const step = (SOFFIT - g) / 6; for (let i = 0; i < 6; i++) S.box(s, i ? [SMOOTH, "concrete #d6c3ac", "concrete #dfcdb7"][(i + S.k) % 3] : "concrete #c9b49d", a0, a1, 50.6, 55.6, g + i * step + (i ? 0.03 : 0), g + (i + 1) * step, "bt"); S.box(s, GAP, a0 + 0.03, a1 - 0.03, 50.63, 55.57, g + step, SOFFIT, "bt"); };
  for (const S of sides) { for (const d of [-1, 1]) { blade(S, d * 17.8 - 1.4, d * 17.8 + 1.4); if (S.k % 2 === 0) blade(S, d > 0 ? 49.1 : -51.8, d > 0 ? 51.8 : -49.1); } }
  // The base: a wall with low windows where the ground is lower, and the band around the tiled floor, with openings for the steps.
  for (const S of sides) {
    const way = S.k ? [SIDE[S.k] - WAY, SIDE[S.k] + WAY] : [-FRONT.half, FRONT.half];
    for (const [a, b] of [[-RUN, way[0]], [way[1], RUN]]) {
      Q.ribbed(s, S, a, b, 0.3, 2.52, BAND, { panel: 6.2, strip: 0.5, seed: 80 + S.k + a, worn: 0.35 }); S.box(s, RIM, a, b, BAND - 0.28, BAND + 0.03, 2.52, 2.6, "b"); S.wall(s, SMOOTH, a, b, FLOOR, 2.6, BAND - 0.28, false); for (const [e, d] of [[a, -1], [b, 1]]) Q.face(s, SMOOTH, Q.mul(S.A, d), S.M(e, BAND - 0.28, 0.3), S.M(e, BAND, 0.3), S.M(e, BAND, 2.6), S.M(e, BAND - 0.28, 2.6)); S.wall(light, RIB[2], a, b, 0.3, 2.6, BAND);
      { const [p, q] = S.at(a, RUN), [r, t] = S.at(b, BAND); Q.level(s, UNDER, min(p, r), min(q, t), max(p, r), max(q, t), 0.3, false); }
      const n = max(1, near((b - a) / 3.1)); for (let i = 0; i < n; i++) { const x0 = a + ((b - a) * i) / n, x1 = a + ((b - a) * (i + 1)) / n, g = min(Q.G(...S.at(x0, 47)), Q.G(...S.at(x1, 47))) - 0.05; if (g > 0.3) continue; S.wall(s, GAP, x0, x1, g, 0.3, 46.8); if (g < -0.1) S.wall(s, "glass #6b6f5c", x0 + 0.5, x1 - 0.5, max(g + 0.1, -0.45), 0.2, 46.83); }
    }
    { const [p, q] = S.at(-46.8, 46.8); for (const d of [-1, 1]) S.wall(s, GAP, d > 0 ? RUN : -46.8, d > 0 ? 46.8 : -RUN, foot(p, q), 0.3, 46.8); }
    for (const d of [-1, 1]) { S.wall(s, RIB[2], min(d * RUN, d * BAND), max(d * RUN, d * BAND), 0.3, 2.6, RUN); }
  }
  // Tiles with dark joints: drawn one by one near the door, and as lines elsewhere.
  const J = 1.21, o = BAND - 0.25; Q.frame(s, TILES[0], RUN, OPEN, FLOOR); for (const S of sides) { const [p, q] = S.at(-RUN, RUN), [r, t] = S.at(RUN, o); Q.level(s, TILES[1], min(p, r), min(q, t), max(p, r), max(q, t), FLOOR); } Q.frame(light, TILES[1], BAND, OPEN, FLOOR);
  const line = (p0, q0, p1, q1, m = JOINT, h = 0.012) => Q.level(s, m, p0, q0, p1, q1, FLOOR + h); for (let k = -37; k <= 37; k++) { const x = k * J; for (const [a, b] of abs(x) < CORE - 1 ? [[-RUN, -CORE], [CORE, RUN]] : [[-RUN, RUN]]) { line(x - 0.06, a, x + 0.06, b); line(a, x - 0.06, b, x + 0.06, JOINT, 0.014); } }
  const E = FRONT; Q.level(s, JOINT, o - 0.3, -E.half, E.edge, E.half, FLOOR + 0.004); Q.level(light, TILES[0], BAND - 1, -E.half, E.edge, E.half, FLOOR);
  for (let p = 36.4; p < E.edge - 0.2; p += J) for (let q = -E.half + 0.35; q < E.half - 0.3; q += J) { const i = near(p * 10), j = near(q * 10); Q.level(s, pick(TILES, i, j), p + 0.07, q + 0.07, min(p + J - 0.07, E.edge), min(q + J - 0.07, E.half), FLOOR + 0.024); }
  // The front steps between their walls, which slope down with them.
  const run = (E.foot - E.edge) / E.steps, rise = FLOOR / E.steps; for (let i = 0; i < E.steps; i++) { const p = E.edge + i * run, h = FLOOR - i * rise; Q.face(s, RISER, Q.EP, Q.P(p, -E.half, h - rise - (i === E.steps - 1 ? 0.3 : 0)), Q.P(p, E.half, h - rise - (i === E.steps - 1 ? 0.3 : 0)), Q.P(p, E.half, h), Q.P(p, -E.half, h)); Q.face(s, NOSE, Q.EP, Q.P(p + 0.012, -E.half, h - 0.035), Q.P(p + 0.012, E.half, h - 0.035), Q.P(p + 0.012, E.half, h), Q.P(p + 0.012, -E.half, h)); if (i < E.steps - 1) Q.level(s, i % 2 ? STEP : "stone #bfb2a1", p, -E.half, p + run, E.half, h - rise); }
  Q.face(light, STEP, [Q.EP[0], 1, Q.EP[2]], Q.P(E.edge, -E.half, FLOOR), Q.P(E.foot, -E.half, 0), Q.P(E.foot, E.half, 0), Q.P(E.edge, E.half, FLOOR));
  for (const d of [-1, 1]) for (const [t, m] of [[s, "stone #c6b7a3"], [light, "stone #c6b7a3"]]) { const a = d * E.half, b = d * (E.half + 0.35), top = 0.85, low = foot(58, a, 6), pts = [[BAND, FLOOR + top], [E.edge - 0.4, FLOOR + top], [E.foot + 0.2, 0.75]]; for (let i = 0; i < 2; i++) { const [[p0, h0], [p1, h1]] = [pts[i], pts[i + 1]]; for (const [q, e] of [[a, -d], [b, d]]) { if (t === light && e !== d) continue; Q.face(t, m, Q.mul(Q.EQ, e), Q.P(p0, q, e === d ? low : -0.1), Q.P(p1, q, e === d ? low : -0.1), Q.P(p1, q, h1), Q.P(p0, q, h0)); } if (t === s) Q.face(t, RIM, Q.HIGH, Q.P(p0, a, h0), Q.P(p1, a, h1), Q.P(p1, b, h1), Q.P(p0, b, h0)); } Q.face(t, m, Q.EP, Q.P(E.foot + 0.2, a, low), Q.P(E.foot + 0.2, b, low), Q.P(E.foot + 0.2, b, 0.75), Q.P(E.foot + 0.2, a, 0.75)); }
  // Plain steps at the sides and the rear, as many as the ground there asks for.
  const ways = []; for (const k of [1, 2, 3]) { const S = sides[k], a = SIDE[k], g = min(...[-WAY, 0, WAY].map((d) => Q.G(...S.at(a + d, 60)))), n = max(1, ceil((FLOOR - g) / 0.145)), r = (FLOOR - g) / n, end = GARDEN + n * 0.32; ways.push({ S, a, end, g });
    S.box(s, TILES[2], a - WAY, a + WAY, o - 0.3, GARDEN, g - 0.3, FLOOR + 0.02, "b"); S.box(light, TILES[2], a - WAY, a + WAY, BAND, GARDEN, g, FLOOR, "b"); for (let i = 1; i < n; i++) S.box(s, i % 2 ? STEP : "stone #bfb2a1", a - WAY, a + WAY, GARDEN + (i - 1) * 0.32, GARDEN + i * 0.32, g - 0.3, FLOOR - i * r, "b"); for (let x = a - WAY + J; x < a + WAY; x += J) { const [p, q] = S.at(x - 0.05, BAND), [u, t] = S.at(x + 0.05, GARDEN); Q.level(s, JOINT, min(p, u), min(q, t), max(p, u), max(q, t), FLOOR + 0.03); }
    for (const d of [-1, 1]) { const x = a + d * (WAY + 0.15); for (const [c, h0, e, h1] of [[BAND, FLOOR, GARDEN, FLOOR], [GARDEN, FLOOR, end, g]]) { s.bar("metal #8f8a80", S.M(x, c, h0 + 0.95), S.M(x, e, h1 + 0.95), 0.07); for (let i = 0; i <= 4; i++) { const z = i / 4; s.bar("metal #8f8a80", S.M(x, c + (e - c) * z, h0 + (h1 - h0) * z - 0.1), S.M(x, c + (e - c) * z, h0 + (h1 - h0) * z + 0.95), 0.06); } } } }
  // Posts, and the ceiling lamps between them. The rooms stand between the patio and the rear.
  const inRooms = (p, q) => p < -CORE + 0.5 && p > -PANE - 0.5 && abs(q) < 31.5, over = BANDS[0][0]; for (const p of POSTS) for (const q of POSTS) { if (abs(p) < CORE - 1 && abs(q) < CORE - 1) continue; if (!inRooms(p, q)) Q.box(s, POST, p - 0.4, q - 0.4, p + 0.4, q + 0.4, FLOOR, over, "bt"); }
  for (let p = -37.2; p <= 37.3; p += 6.2) for (let q = -37.2; q <= 37.3; q += 6.2) if (max(abs(p), abs(q)) > CORE + 1 && !inRooms(p, q)) Q.spot(s, p, q, over);
  for (let i = 0; i < 6; i++) for (const p of [24.8, 34, 43.2]) Q.box(s, LAMP, p - 0.06, -34 + i * 12.4, p + 0.06, -28 + i * 12.4, over - 0.12, over - 0.02);
  for (const d of [-1, 1]) { const [q0, q1] = [min(d * 2.5, d * 31), max(d * 2.5, d * 31)]; Q.box(s, WALL, -PANE, q0, -CORE, q1, FLOOR, over, "bt"); Q.box(light, WALL, -PANE, q0, -CORE, q1, FLOOR, over, "bt");
    // The long blank fields beside the door are where the patio has its murals.
    const [b0, b1] = [min(d * 3, d * 17.6), max(d * 3, d * 17.6)]; Q.box(s, "paint #6d3a2c", -CORE, b0, -CORE + 0.07, b1, FLOOR + 0.25, over - 0.1); Q.box(s, "concrete #f0e4cf", -CORE + 0.05, b0 + 0.12, -CORE + 0.1, b1 - 0.12, FLOOR + 0.37, over - 0.22);
    for (let q = q0 + 0.4; q < q1 - 1.5; q += 1.55) { Q.box(s, pick(GLASS, near(q * 9)), -PANE - 0.05, q, -PANE, q + 1.45, FLOOR + 0.1, over - 0.1); } }
  Q.box(s, FRAME, -CORE - 0.1, -2.5, -CORE + 0.05, 2.5, over - 0.55, over, "t"); for (const q of [-2.5, -1.3, 1.3, 2.5]) Q.box(s, FRAME, -CORE - 0.05, q - 0.05, -CORE + 0.05, q + 0.05, FLOOR, over - 0.5, "bt");
  // The patio: gray walks with dark bands, a curb of white tiles, and cream bricks laid in turned squares.
  Q.frame(s, "stone #a39e98", CORE - 0.45, OPEN - 0.4, FLOOR + 0.028); for (const S of sides) for (let a = -CORE + 0.5; a <= CORE - 0.4; a += 3.05) { const [p, q] = S.at(a - 0.14, OPEN - 0.3), [r, t] = S.at(a + 0.14, CORE - 0.45); Q.level(s, "stone #5d5a59", min(p, r), min(q, t), max(p, r), max(q, t), FLOOR + 0.036); } for (const S of sides) { S.box(s, "stone #dccfc4", -OPEN + 0.1, OPEN - 0.4, OPEN - 0.4, OPEN - 0.1, FLOOR, FLOOR + 0.14, "b"); }
  const W = OPEN - 0.4, N = 12, z = (2 * W) / N, CREAM = ["stone #e6c491", "stone #dfbb86", "stone #ebcc9d", "stone #d8b37d"]; Q.level(light, CREAM[1], -OPEN, -OPEN, OPEN, OPEN, FLOOR); Q.level(s, "stone #8f7347", -W, -W, W, W, FLOOR + 0.03);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const p = -W + i * z, q = -W + j * z, turn = (i + j) % 2, m = 6; for (let k = 0; k < m; k++) { const a = 0.05 + (k * (z - 0.1)) / m, b = a + (z - 0.1) / m - 0.035, half = z / 2; for (const [c, d] of k % 2 ? [[0.05, half - 0.02], [half + 0.02, z - 0.05]] : [[0.05, z * 0.25 - 0.02], [z * 0.25 + 0.02, z * 0.75 - 0.02], [z * 0.75 + 0.02, z - 0.05]]) { const t = CREAM[floor(hash(i * 40 + k, j * 9 + c) * 4)]; if (turn) Q.level(s, t, p + a, q + c, p + b, q + d, FLOOR + 0.045); else Q.level(s, t, p + c, q + a, p + d, q + b, FLOOR + 0.045); } } }
  return ways;
}

/** Lifts what lies under the lowest ground, and gives the spot where that is. */
function footOf(K, Q, shapes, box) {
  let best = null; for (let p = box[0]; p <= box[2]; p += 3) for (let q = box[1]; q <= box[3]; q += 3) { const at = Q.flat(p, q), g = K.ground(...at); if (!best || g < best.g) best = { g, at }; }
  for (const t of shapes) for (const l of t.sets.values()) for (let i = 1; i < l.length; i += 3) if (l[i] < best.g) l[i] = best.g; return best.at;
}
export function palace(K) {
  const s = K.shape(), light = K.shape(), Q = kit(K); lidOf(s, light, Q); onRoof(s, light, Q); floorsOf(s, light, Q); const ways = below(s, light, Q);
  const at = (p, q, h) => [...Q.flat(p, q), ZERO + h], floors = []; for (let p = -45.1; p < 45.2; p += 5.0111) floors.push({ width: 4.2, line: [at(p, -45.1, FLOOR), at(p, 45.1, FLOOR)] }); for (const q of [-45.1, 45.1]) floors.push({ width: 4, line: [at(-45.1, q, FLOOR), at(45.1, q, FLOOR)] });
  for (let q = -12.2; q < 12.3; q += 4.0667) floors.push({ width: 4.2, line: [at(44, q, FLOOR), at(FRONT.edge, q, FLOOR), at(FRONT.foot, q, 0)] }); for (const { S, a, end, g } of ways) for (const d of [-1.6, 1.6]) floors.push({ width: 3, line: [at(...S.at(a + d, 44), FLOOR), at(...S.at(a + d, GARDEN), FLOOR), at(...S.at(a + d, end), g)] });
  return { s, light, at: footOf(K, Q, [s, light], [-57, -57, 57, 66]), floors };
}
/** Where people walk: the terrace, the open ground floor and the patio's walks, the way through the rooms, and the ground under the edge of the roof between its columns. */
export function gates(LAT, LON, KX, KY) {
  const a = (TURN * PI) / 180, x0 = (SPOT[1] - LON) * KX, y0 = (SPOT[0] - LAT) * KY, ll = (p, q) => { const u = p + MID[0], v = q + MID[1]; return [LAT + (y0 + u * sin(a) + v * cos(a)) / KY, LON + (x0 + u * cos(a) - v * sin(a)) / KX].map((n) => near(n * 1e7) / 1e7); }, out = [];
  /** A passage over a rectangle, along its longer side. */
  const over = (p0, q0, p1, q1, height = 6) => { const [w, l] = [p1 - p0, q1 - q0], [m, n] = [(p0 + p1) / 2, (q0 + q1) / 2]; out.push({ width: near(min(w, l) * 100) / 100, height, ends: w > l ? [ll(p0, n), ll(p1, n)] : [ll(m, q0), ll(m, q1)] }); };
  // At most 20 are allowed. So at the sides and the rear one passage runs along each half of the roof's edge, and only the front's columns stop people.
  over(12, -14.8, 69, 14.8); for (const d of [-1, 1]) { const Y = (p0, a0, p1, b0) => over(p0, d > 0 ? a0 : -b0, p1, d > 0 ? b0 : -a0); Y(-17.9, 12, 47.5, 42); Y(-44.6, 31.8, 47.5, 47.5); } over(-47.5, -44.6, -43.9, 44.6); over(-18.1, -18, -12, 18); over(-66, -2.4, -11, 2.4);
  const at = [(x, o) => [o, x], (x, o) => [-x, o], (x, o) => [-o, -x], (x, o) => [x, -o]]; for (let k = 0; k < 4; k++) {
    const side = (a0, a1, o0, o1) => { const [p, q] = at[k](a0, o0), [r, t] = at[k](a1, o1); over(min(p, r), min(q, t), max(p, r), max(q, t)); }, half = k ? WAY + 0.3 : FRONT.half + 0.4, mid = SIDE[k] ?? 0;
    if (k % 2) side(mid - WAY + 0.2, mid + WAY - 0.2, 40, 66); for (const d of [-1, 1]) { const Y = (a, b, o) => side(min(a, b), max(a, b), 48.2, o); if (k) Y(mid + d * half, d * 60, 60); else { Y(d * 19.5, d * 48.8, 60); Y(d * half, d * 60, 50.4); } }
  }
  return out;
}

// ---------------------------------------------------------------- the gardens and the square
const LAWN = "lawn #6c9440", SHADE = "lawn #64893d", CURB = "concrete #d8d2c6", PATH = "concrete #bdb3a5", LEAF = ["planting #5c8538", "planting #6d9842", "planting #4f7633", "planting #7da64c"], LEAF2 = ["planting #4f7a39", "planting #5f8b41", "planting #446a33"], FROND = ["dull #5c873b", "dull #6b9443", "dull #4e7636"], BARK = "dull #8c8071", CREAM = "concrete #d8cbb0";
/** The square as the photo has it, about 9 m farther from the building than on the map: its edges, and the size of its slabs. */
const SQUARE = { p0: 79.8, p1: 158, q0: -43, q1: 43.4, slab: 2.98 };
/** Royal palms, coconut palms and lamps, as (p, q, height). The first eight and the coconut palms are where the photo has them. */
const ROYAL = [[82, -48.3, 14], [71.4, -49.2, 12.5], [76.6, -34.2, 17.5], [70.7, -37.6, 13], [71.5, 50.8, 15], [76, 57.4, 13], [79.2, 51.3, 12], [77.6, 47.8, 14], [-4, -66, 13], [22, -67, 12], [46, -68.5, 14], [-30, -66, 12], [30, 63, 12.5], [2, 63.5, 13], [-26, 64, 12], [-68, 28, 13], [-68, -30, 12]], COCO = [[52, -38.5, 9.5], [54.5, -31.6, 8], [59.1, -21.4, 9.6], [56.2, 23.4, 7.5], [53.4, 41.7, 9.5], [57.2, 53, 8]], TALL = [[70.3, -19], [70.1, 21.4]], GLOBES = [[74.8, -45.5], [75.2, 44.7], [44.5, -79], [16, -79], [-16, -79], [44, 78.5], [16, 78.5], [-16, 80], [-84, 24], [-84, -30], [92, -50.5], [124, -50.5], [92, 48.5], [124, 48.5]];
/** Big shade trees: middle, height, how wide, and flowers if it has them. The one with red flowers is in the photo, and so are the dark ones by the square's near corners. */
const TREES = [[74.4, 32.6, 10.4, 9.2, 1], [86, -58, 12, 7.5], [93, -66, 11, 7], [60, -70.5, 9, 5.2], [33, 71, 10, 6.4], [66, 70, 10, 6], [12, 71, 9, 5.6], [94, 62, 9.5, 6], [-70, 48, 10, 6.5], [-72, -45, 10.5, 6.5], [-38, -70, 9, 5.8], [136, -62, 10, 6.5], [152, -72, 11, 7], [134, 60, 9.5, 6], [150, 54, 9, 5.5]];

/** Everything that grows. Leaves carry the direction they face, so a crown looks soft. */
function green(K, s, light) {
  s.normals ??= new Map(); const { flat } = kit(K), one = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); }, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), up = (p, q, h = 0) => { const [x, y] = flat(p, q); return [x, K.ground(x, y) + h, -y]; };
  const leaf = (m, a, b, c, f) => { const n = K.cross(K.sub(b, a), K.sub(c, a)), d = one(f); s.tri(m, a, ...(n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0 ? [b, c] : [c, b])); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...d, ...d, ...d); };
  const stick = (t, m, a, b, r0, r1 = r0, n = 5) => { const d = one(K.sub(b, a)), e = one(abs(d[1]) > 0.9 ? [d[1], -d[0], 0] : [-d[2], 0, d[0]]), f = K.cross(d, e), at = (p, r, k) => add(add(p, e, r * cos((k / n) * 2 * PI)), f, r * sin((k / n) * 2 * PI)); for (let k = 0; k < n; k++) { const q = [at(a, r0, k), at(a, r0, k + 1), at(b, r1, k + 1), at(b, r1, k)], c = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])), o = add(e.map((v) => v * cos(((k + 0.5) / n) * 2 * PI)), f, sin(((k + 0.5) / n) * 2 * PI)); if (c[0] * o[0] + c[1] * o[1] + c[2] * o[2] >= 0) t.quad(m, ...q); else t.quad(m, ...q.reverse()); } };
  /** A feathered leaf that arches out from `c`: narrow leaflets on both sides of its rib. */
  const feather = (m, c, w, long, rise, fall, wide, n, seed) => { const d = [cos(w), 0, sin(w)], q = [-sin(w), 0, cos(w)], at = (t) => [c[0] + d[0] * long * t * (1 - 0.12 * t), c[1] + rise * t - fall * t * t, c[2] + d[2] * long * t * (1 - 0.12 * t)]; for (let i = 0; i < n; i++) { const t0 = 0.06 + (0.94 * i) / n, a = at(t0), b = at(0.06 + (0.94 * (i + 1.05)) / n), l = wide * sin(PI * min(1, 0.22 + 0.8 * t0)) ** 0.7; for (const e of [-1, 1]) leaf(m, a, b, add(add(b, q, e * l), [d[0] * l * 0.45, -l * (0.3 + 0.3 * hash(seed, i)), d[2] * l * 0.45]), [q[0] * e * 0.45 + d[0] * 0.25, 1, q[2] * e * 0.45 + d[2] * 0.25]); } };
  const far = (p, q, high, r, tone, trunk = "dull #a59b8d") => { const c = up(p, q, high), b = up(p, q); light.tri(trunk, [b[0] - 0.25, b[1], b[2] + 0.2], [b[0] + 0.25, b[1], b[2] - 0.2], [c[0], c[1], c[2]]); light.tri(trunk, [b[0] + 0.25, b[1], b[2] - 0.2], [b[0] - 0.25, b[1], b[2] + 0.2], [c[0], c[1], c[2]]); const ring = many(3, (k) => [c[0] + r * cos((k * 2 * PI) / 3 + p), c[1] - r * 0.3, c[2] + r * sin((k * 2 * PI) / 3 + p)]), t = [c[0], c[1] + r * 0.45, c[2]]; for (let k = 0; k < 3; k++) light.tri(tone, ring[(k + 1) % 3], ring[k], t); };
  /** A royal palm: a pale trunk, painted white at the foot, a green shaft and a full crown. */
  const royal = (p, q, high) => {
    const seed = p * 1.7 + q, b = up(p, q), lean = [(hash(seed, 1) - 0.5) * 0.6, (hash(seed, 2) - 0.5) * 0.6], cut = high - 1.8, at = (h) => [b[0] + (lean[0] * h) / high, b[1] + h, b[2] + (lean[1] * h) / high], c = at(high - 0.1); stick(s, "paint #e2dfd8", at(-0.1), at(1.1), 0.36, 0.29, 8); stick(s, "dull #b3aa9d", at(1.1), at(high * 0.5), 0.29, 0.25, 8); stick(s, "dull #aaa194", at(high * 0.5), at(cut), 0.25, 0.18, 8); for (let h = 1.6; h < cut - 0.4; h += 1.2) stick(s, "dull #8f877b", at(h), at(h + 0.06), 0.285, 0.285, 7); stick(s, "dull #7f9a4c", at(cut), at(high), 0.21, 0.1, 7);
    for (let k = 0; k < 17; k++) { const t = k / 16; feather(FROND[k % 3], c, k * 2.399 + seed, 3.3 + 0.6 * hash(seed, k), 3.6 - 2.4 * t, 2 + t, 0.95, 9, k); } far(p, q, high, 3, "dull #58813a"); };
  /** A coconut palm: a thin leaning trunk and long hanging leaves. */
  const coco = (p, q, high) => { const seed = p + q * 2.3, b = up(p, q), l = [0.8 * cos(seed), 0.8 * sin(seed)], at = (t) => [b[0] + l[0] * t * t, b[1] + high * t, b[2] + l[1] * t * t], c = at(1); for (let k = 0; k < 6; k++) stick(s, k ? "dull #94866f" : "paint #e2dfd8", at(k / 6), at((k + 1) / 6), 0.19 - 0.012 * k, 0.178 - 0.012 * k, 6); for (let k = 0; k < 19; k++) { const t = k / 18; feather(["dull #6a9440", "dull #7da24a", "dull #5b8338"][k % 3], c, k * 2.399 + seed, 3.1 + 0.7 * hash(seed, k), 2.6 - 2.2 * t, 2.7 + 0.7 * t, 0.9, 10, k); } for (let k = 0; k < 5; k++) { const w = k * 1.3; s.skin("dull #7d7038", [[0.05, -0.4], [0.14, -0.25], [0.05, -0.08]].map(([r, h]) => K.round(r, c[1] + h, 5, c[0] + 0.24 * cos(w), c[2] + 0.24 * sin(w)))); } far(p, q, high, 2.6, "dull #688f3f"); };
  /** An areca palm: a clump of thin stems with arching leaves. */
  const areca = (p, q, high = 2.6, n = 13) => { const b = up(p, q); for (let k = 0; k < n; k++) { const w = k * 2.399 + p, r = 0.35 * hash(k, q), h = high * (0.25 + 0.3 * hash(k, p)), c = [b[0] + r * cos(w), b[1] + h, b[2] + r * sin(w)]; if (k % 3 === 0) stick(s, "dull #8f9a52", [c[0], b[1], c[2]], c, 0.035, 0.03, 3); feather(LEAF[k % 4], c, w, high * (0.5 + 0.2 * hash(k, 3)), high * 0.75, high * 0.55, 0.42, 7, k); } };
  /** A shade tree: a forked trunk and clumps of small leaves with light between them. */
  const tree = (p, q, high, wide, bloom) => {
    const seed = p * 3.1 + q, b = up(p, q), fork = high * 0.24, X = (u, v, h) => [b[0] + u, b[1] + h, b[2] + v], n = 7, clumps = [[0, 0, high * 0.8, wide * 0.42], ...many(n, (k) => { const w = seed + (k * 2 * PI) / n, e = wide * (0.48 + 0.16 * hash(seed, k)); return [e * cos(w), e * sin(w), high * (0.56 + 0.16 * hash(seed, k + 9)), wide * (0.34 + 0.1 * hash(seed, k + 20))]; }), ...many(4, (k) => { const w = seed + 0.5 + (k * PI) / 2, e = wide * 0.3; return [e * cos(w), e * sin(w), high * 0.78, wide * 0.34]; })];
    stick(s, BARK, X(0, 0, -0.1), X(0, 0, fork), 0.16 + high * 0.022, 0.12 + high * 0.016, 7); clumps.slice(1, 8).forEach((c) => { const mid = X(c[0] * 0.4, c[1] * 0.4, fork + (c[2] - fork) * 0.6); stick(s, BARK, X(0, 0, fork * 0.92), mid, 0.14, 0.1, 4); stick(s, BARK, mid, X(c[0] * 0.9, c[1] * 0.9, c[2]), 0.1, 0.04, 3); });
    clumps.forEach(([u, v, h, r], j) => { const m = LEAF2; for (let i = 0; i < (bloom ? 170 : 46); i++) { const w = hash(seed + i, j) * 6.283, y = hash(seed + i, j + 40) * 1.7 - 0.7, z = Math.sqrt(max(0, 1 - y * y)), e = r * (0.62 + 0.45 * hash(seed + i, j + 80)), o = X(u + e * z * cos(w), v + e * z * sin(w), h + e * y * 0.72), d = [cos(w) * z + u * 0.12, 0.5 + y, sin(w) * z + v * 0.12], turn = hash(i, j + seed) * 6.283, k = (bloom ? 0.38 : 0.62) + 0.4 * hash(i + 7, j), a = [cos(turn) * k, (hash(i, 5) - 0.5) * k, sin(turn) * k], c = [-sin(turn) * k * 0.55, (hash(i, 6) - 0.4) * k * 0.7, cos(turn) * k * 0.55], tone = bloom && y > -0.3 && hash(i, j + 33) < (j % 4 ? 0.04 : 0.22) ? "planting #b8483a" : m[(i + j) % m.length]; leaf(tone, add(o, a), add(o, c), add(o, a, -1), d); leaf(tone, add(o, a), add(o, a, -1), add(o, c, -1), d); } });
    const tone = bloom ? "dull #6d8a44" : "dull #52763a", c = X(0, 0, high * 0.12), t = X(0, 0, high * 0.98), A = many(4, (k) => X(wide * 0.92 * cos((k * PI) / 2 + seed), wide * 0.92 * sin((k * PI) / 2 + seed), high * 0.58)); for (let k = 0; k < 4; k++) { light.tri(tone, A[(k + 1) % 4], A[k], t); light.tri(tone, A[k], A[(k + 1) % 4], c); }
  };
  /** A low shrub of loose leaves. */
  const shrub = (p, q, r = 0.6, tones = LEAF) => { const b = up(p, q); for (let i = 0; i < 26; i++) { const w = i * 2.399, y = i / 25, z = Math.sqrt(1 - y * y), o = [b[0] + r * z * cos(w), b[1] + 0.1 + r * 1.1 * y, b[2] + r * z * sin(w)], k = r * 0.42, d = [cos(w) * z, 0.4 + y, sin(w) * z], a = [-sin(w) * k, 0.1 * k, cos(w) * k], t = [cos(w) * k * 0.7, k * 0.8, sin(w) * k * 0.7]; leaf(tones[i % tones.length], add(o, a), add(o, a, -1), add(o, t), d); } };
  return { up, stick, royal, coco, areca, tree, shrub };
}
/** The gardens, the walk from the steps, the wall with its glass, the lamps and the square of pale slabs between strips of dark cobbles. */
export const square = (PLAN) => (K) => {
  const s = K.shape(), light = K.shape(), both = [s, light], Q = kit(K), { flat } = Q, g = green(K, s, light), { up } = g, rect = (p0, q0, p1, q1) => K.ccw([flat(p0, q0), flat(p1, q0), flat(p1, q1), flat(p0, q1)]), lay = (t, m, p0, q0, p1, q1, h) => K.pave(t, rect(p0, q0, p1, q1), m, h), bar = (t, m, a, b, h, w, high) => { const n = max(1, near(hypot(a[0] - b[0], a[1] - b[1]) / (t === light ? 40 : 7))); for (let i = 0; i < n; i++) t.bar(m, up(...K.lerp(a, b, i / n), h), up(...K.lerp(a, b, (i + 1) / n), h), w, high); };
  const back = ([x, y]) => { const o = flat(0, 0), e = K.sub(flat(1, 0), o), n = K.sub(flat(0, 1), o); return [(x - o[0]) * e[0] + (y - o[1]) * e[1], (x - o[0]) * n[0] + (y - o[1]) * n[1]]; }, open = (r) => (hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.01 ? r.slice(0, -1) : r), { gardens, walks } = PLAN, { p0, p1, q0, q1, slab } = SQUARE;
  // Lawns with their curbs, as the map has them.
  gardens.forEach((ring, i) => { const r = K.ccw(open(ring.map(K.xy))); K.pave(s, r, i % 2 ? LAWN : SHADE, 0.05); for (const part of [r]) K.lid(light, LAWN, part, part.reduce((n, p) => n + K.ground(...p), 0) / part.length + 0.12); r.forEach((a, j) => { const b = r[(j + 1) % r.length], n = max(1, near(K.len(a, b) / 9)), [p, q] = back(K.lerp(a, b, 0.5)); if (p > 56 && p < 80 && abs(q) < 47) return; for (let k = 0; k < n; k++) s.bar(CURB, K.up3(K.lerp(a, b, k / n), 0.08), K.up3(K.lerp(a, b, (k + 1) / n), 0.08), 0.2, 0.2); }); });
  const inside = ([p, q]) => (p > 55 && p < p1 + 2 && q > q0 - 3 && q < q1 + 3) || (abs(p) < 58.5 && abs(q) < 58.5), done = [];
  for (const line of walks) { const r = line.map((v) => back(K.xy(v))); for (let i = 0; i + 1 < r.length; i++) { const [a, b] = [r[i], r[i + 1]], l = hypot(a[0] - b[0], a[1] - b[1]), n = max(1, near(l / 3)); let from = null; for (let k = 0; k <= n; k++) { const at = K.lerp(a, b, k / n), ok = !inside(at); if (ok && from === null) from = at; if (from && (!ok || k === n)) { const to = ok ? at : K.lerp(a, b, (k - 1) / n); if (hypot(to[0] - from[0], to[1] - from[1]) > 1) { const c = [flat(...from), flat(...to)]; K.pave(s, K.ccw(K.strip(...c, 3)), PATH, 0.075); done.push(c); } from = null; } } } }
  // The square: dark cobbles, pale slabs, and a white and yellow curb.
  lay(s, "stone #54514e", p0, q0, p1, q1, 0.09); lay(light, "concrete #98938c", p0, q0, p1, q1, 0.2); const PALE = ["concrete #aca79f", "concrete #a6a199", "concrete #b2ada5", "concrete #a09b94"], w = slab - 0.45, [nq, np] = [floor((q1 - q0 - 0.3) / slab), floor((p1 - p0 - 0.3) / slab)];
  for (let i = 0; i < np; i++) for (let j = 0; j < nq; j++) { const p = p0 + 0.4 + i * slab, q = q0 + 0.35 + j * slab; if (hypot(p + 1.2 - 116.5, q + 1.2 + 1.5) < 2.2) continue; lay(s, pick(PALE, i, j), p, q, p + w, q + w, 0.115); }
  for (const [a, b, m] of [[[p0, q0], [p0, -16], WHITE], [[p0, 16], [p0, q1], WHITE], [[p0, -16], [p0, 16], "paint #d9b23c"], [[p0, q0], [p1, q0], "paint #d9b23c"], [[p0, q1], [p1, q1], "paint #d9b23c"], [[p1, q0], [p1, q1], WHITE]]) bar(s, m, a, b, 0.1, 0.22, 0.2); lay(s, "paint #d8a92e", p0 - 1.3, 12.2, p0, 14.8, 0.15);
  for (const d of [-1, 1]) { const q = d > 0 ? q1 : q0; lay(s, "concrete #b9b4aa", p0 + 3.4, min(q, q + d * 6), p0 + 13, max(q, q + d * 6), 0.1); lay(s, "paint #4b6d99", p0 + 3.6, min(q + d * 4.6, q + d * 5.8), p0 + 12.8, max(q + d * 4.6, q + d * 5.8), 0.12); }
  // The walk between the steps and the square, with hedges beside it.
  lay(s, "concrete #c6bca9", 67.3, -15.9, p0, 15.9, 0.1); lay(light, "concrete #c6bca9", 67.3, -15.9, p0, 15.9, 0.18); for (let k = 0; k <= 4; k++) lay(s, "concrete #978c7c", 67.5 + k * 3, -15.9, 67.58 + k * 3, 15.9, 0.112); for (let k = -5; k <= 5; k++) lay(s, "concrete #978c7c", 67.4, k * 2.95 - 0.04, p0, k * 2.95 + 0.04, 0.113);
  for (const d of [-1, 1]) {
    const Y = (a, b) => [min(d * a, d * b), max(d * a, d * b)], far = d > 0 ? 58.5 : 60; { const [a, b] = Y(15.9, 46.4); lay(s, LAWN, 67, a, p0 - 0.2, b, 0.07); lay(light, LAWN, 67, a, p0, b, 0.16); } for (let p = 68.6; p < p0 - 0.5; p += 0.75) g.shrub(p, d * 16.5, 0.42, LEAF2);
    // The drive under the columns, the planted bed, and the low wall with panes of glass on it.
    { const [a, b] = Y(16, far); lay(s, "concrete #a39c92", 59.6, a, 63.2, b, 0.1); lay(s, "dull #7a6048", 63.4, a, 67.1, b, 0.1); lay(s, "dull #7a6048", 57.2, a, 59.4, b, 0.09); } bar(s, CURB, [63.3, d * 16], [63.3, d * far], 0.12, 0.18, 0.2); bar(s, CURB, [59.5, d * 16], [59.5, d * far], 0.12, 0.18, 0.2);
    for (const t of both) bar(t, CREAM, [67.5, d * 15.7], [67.5, d * far], 0.36, 0.28, 0.84); bar(s, RIM, [67.5, d * 15.7], [67.5, d * far], 0.81, 0.36, 0.07); for (let q = 17; q < far - 1.2; q += 1.6) { bar(s, "metal #6f7a78", [67.5, d * q], [67.5, d * (q + 0.05)], 1.6, 0.05, 1.6); bar(s, "paint #8d9f99", [67.5, d * (q + 0.08)], [67.5, d * (q + 1.52)], 1.62, 0.03, 1.5); }
    for (let i = 0; i < 11; i++) { const q = 18 + ((far - 20) * i) / 10; g.areca(65.2 + (i % 2) * 0.9 - 0.4, d * q, 3.4 + 1.8 * hash(i, d), 15); if (i % 2) g.shrub(64.2, d * (q + 1.4), 0.6); if (i % 3 === 1) g.areca(58.2, d * (q + 0.6), 3.2 + 1.4 * hash(i, d + 5), 15); else g.shrub(58.3, d * q, 0.65, LEAF2); }
  }
  // A paved strip under the edge of the roof, with plants along the front.
  for (const [a, b, c, d] of [[46.7, -57.2, 57.1, 57.2], [-57.2, -57.2, -46.7, 57.2], [-46.7, 46.7, 46.7, 57.2], [-46.7, -57.2, 46.7, -46.7]]) lay(s, "concrete #c9bcaa", a, b, c, d, 0.06); for (const d of [-1, 1]) for (let i = 0; i < 9; i++) { const q = d * (20.5 + i * 3); if (i % 3 === 1) g.areca(56.2, q, 3 + 1.4 * hash(i, d), 15); else g.shrub(56.2, q, 0.6); }
  // Round shrubs on the lawns, then palms and trees.
  for (const [p, q, r] of [[73, -22.4, 0.95], [75.4, -30, 0.7], [76, 22.6, 0.8], [72.8, 40.6, 0.9], [74.6, -40.4, 0.8]]) g.shrub(p, q, r); g.areca(71.8, -24.4, 2.6, 16); g.areca(72, 18.6, 2.4, 14); g.areca(80.6, 49.5, 3, 16); for (const q of ROYAL) g.royal(...q); for (const q of COCO) g.coco(...q); for (const q of TREES) g.tree(...q);
  // Two tall teal poles with floodlights, posts with globes, and the bare flagpole.
  const metal = "paint #2f7f78"; for (const [p, q] of TALL) { for (const t of both) t.bar(metal, up(p, q), up(p, q, 10.4), 0.17); s.bar(metal, up(p, q), up(p, q, 0.5), 0.34); s.bar(metal, up(p, q - 0.6, 10.1), up(p, q + 0.6, 10.1), 0.09); for (const e of [-0.5, 0.5]) { s.bar("metal #454b4c", up(p - 0.1, q + e, 10.35), up(p + 0.24, q + e, 10.2), 0.44, 0.36); s.bar(LAMP, up(p + 0.24, q + e, 10.2), up(p + 0.32, q + e, 10.16), 0.42, 0.34); } s.bar(LAMP, up(p, q, 10.42), up(p, q, 10.6), 0.5); }
  for (const [p, q] of GLOBES) { s.bar(metal, up(p, q), up(p, q, 5.3), 0.11); s.bar(metal, up(p, q), up(p, q, 0.4), 0.24); const c = up(p, q, 5.6); s.skin(LAMP, [[0.06, -0.3], [0.24, -0.16], [0.28, 0.02], [0.2, 0.2], [0.05, 0.29]].map(([r, h]) => K.round(r, c[1] + h, 8, c[0], c[2]))); }
  { const [p, q] = [116.5, -1.5]; for (const [m, r, h] of [["concrete #b9b3a8", 1.7, 0.26], ["concrete #c8c2b6", 1.2, 0.42]]) { const c = up(p, q); s.skin(m, [K.round(r, c[1], 8, c[0], c[2]), K.round(r, c[1] + h, 8, c[0], c[2])]); } for (let k = 0; k < 4; k++) g.stick(s, "metal #54585a", up(p, q, k * 5.75), up(p, q, (k + 1) * 5.75), 0.1 - 0.018 * k, 0.082 - 0.018 * k, 8); const c = up(p, q, 23); s.skin("metal #c9a24b", [K.round(0.04, c[1], 6, c[0], c[2]), K.round(0.13, c[1] + 0.13, 6, c[0], c[2]), K.round(0.04, c[1] + 0.26, 6, c[0], c[2])]); light.bar("metal #54585a", up(p, q), up(p, q, 23), 0.18); }
  // The spot of the model lies at its lowest ground, so nothing is pressed flat.
  let low = null; for (const t of both) for (const l of t.sets.values()) for (let i = 0; i < l.length; i += 3) if (!low || l[i + 1] < low[1]) low = [l[i], l[i + 1], l[i + 2]]; return { s, light, at: [low[0], -low[2]] };
};
