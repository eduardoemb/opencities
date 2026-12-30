// The Asta Bandera Monumental of Culiacán and its esplanade where the Tamazula and the Humaya meet, for culiacan.mjs: the bare mast, the star of pale and grey paving, the pool among rocks, the lawns, the rock steps with their two lookouts, and the promenade with its railings.
// The place is from OpenStreetMap (ODbL). The plan and the heights were measured in three drone photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), whose cameras were fitted together, to about half a meter.
// The flag, the colored letters, the lettering and the people are left out. Only the white plinth of the letters is drawn. Keep it so.
import { ShapeUtils, Vector2 } from "three";
const { PI, cos, sin, min, max, floor, hypot, abs, round: near } = Math;
/** The mast's foot on the map, in meters, as the photos give it. `u` runs along the river front to the northwest and `v` toward the river, both from the mast. */
const FOOT = [1869.39, 1462.11], IN = [0.72865, 0.68488], SIDE = [-0.68488, 0.72865];
/** The esplanade lies level at this height. The map's ground reaches 25.2 m under it and falls to 21 m at the river. */
const LEVEL = 25.3, WATER = -0.36;
const hash = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 7.3) * 43758.5453; return v - floor(v); };
const many = (n, f) => Array.from({ length: n }, (_, k) => f(k)), mirror = (r) => r.map(([u, v]) => [-u, v]);

const PALE = "stone #aea498", CREAM = "stone #cfc7ba", GREY = "stone #978d84", RED = "stone #ad5a4e", EDGE = "stone #aa9d8f", WAY = "concrete #8f867d", WHITE = "paint #eeeeea", PLASTER = "concrete #dedcd4", BRICK = "brick #a8493a", CAP = "concrete #d5dadb", DARK = "metal #3a3b38", TURF = "lawn #6d7c3a", ROUGH = "lawn #66773a", LED = "lamp #ffe9b8", SOIL = "dull #a58a68", WET = "paint #586f33";
const TAN = ["stone #a68a74", "stone #997b65", "stone #b39882", "stone #8e705b"], ROCK = ["stone #8c8884", "stone #85817d", "stone #94908c", "stone #7c7874"], SHADE = ["stone #625e5a", "stone #6b6763", "stone #595551"], HEDGE = ["planting #5d702f", "planting #51662b", "planting #6e7a34"], BUSH = ["planting #7f9f35", "planting #72922f", "planting #8dab42"], WILD = ["planting #5d7a3a", "planting #6d8842", "planting #506b33"];

// ---------------------------------------------------------------- the plan
/** The outer edge, from the northwest walk around the river front to the southeast walk. */
const NORTH = [[51.2, -57.2], [49.6, -46], [48.2, -36], [47.4, -30], [46.4, -20], [45.6, -10], [45.2, -4.8]], RIVER = [[44.7, 0.1], [44.1, 9.5], [42.6, 15.5], [40.4, 19], [36.9, 21.8], [29.6, 24.8], [24.5, 26.2], [19.9, 29.1], [16.4, 33.8], [11.9, 37.4], [6.6, 39.5], [0.6, 40], [-5, 39.4], [-10.6, 37.5], [-15.8, 33.3], [-18.9, 29.4], [-21.9, 25.5], [-27.5, 20.7], [-31.6, 16.4], [-33.9, 12.6], [-34.4, 5.5]], SOUTH = [[-35.1, -2], [-35.8, -8.3], [-37.4, -13.5], [-38.8, -19], [-39.9, -25], [-41.6, -31], [-43.2, -37], [-46.2, -47], [-49.4, -56.4]];
const BACK = [[-42.2, -56.6], [-33.8, -48.4], [-25.2, -44], [0, -44], [24.1, -44.5], [34.8, -47.8], [41, -52], [45, -57.6]];
/** The whole outline as [u, v]. */
const WHOLE = [...NORTH, ...RIVER, ...SOUTH, ...BACK];
const arc = (n, r, a = 0, b = PI, c = 18) => many(n + 1, (k) => { const w = a + ((b - a) * k) / n; return [r * cos(w), c + r * sin(w)]; });
const HALF = [[9.3, 3.9], [9.1, 5.7], [0, 11.2]], POOL = [[23.4, 3.9], [9.3, 3.9], [9.1, 5.7], [0, 11.2], ...mirror([[9.1, 5.7], [9.3, 3.9], [23.4, 3.9], [23.4, 10.6], [20.6, 12.2], [18.2, 15.8], [12.4, 17.6]]), ...arc(18, 11.7).reverse(), [12.4, 17.6], [18.2, 15.8], [20.6, 12.2], [23.4, 10.6]];
const STAR = [[8.7, -3.7], [8.7, 4.7], [0, 9.8], [-8.7, 4.7], [-8.7, -3.7], [-1.9, -8.3], [1.9, -8.3]];
/** Each pair is a spot on the foot of the rock steps and the spot behind it on their outer edge. */
const STEPS = { north: [[[33.6, -1.2], [36.5, -1]], [[30, -3.5], [37.6, -6]], [[27, -5.5], [38, -10.5]], [[24, -9], [38, -16]], [[20, -14.5], [36.5, -23]], [[16, -18], [30.5, -28.6]], [[12, -21], [20.5, -30.4]], [[8, -23.5], [13, -30.8]], [[6.5, -25.6], [9, -30.7]], [[6.5, -29], [7, -30.5]]], south: [[[-30.6, -1.2], [-33, -1]], [[-28, -3], [-33.6, -6]], [[-25, -5.5], [-34, -10]], [[-22.4, -9], [-34.2, -16]], [[-19, -14.5], [-33.5, -21.8]], [[-16, -18], [-30, -27.6]], [[-12, -21], [-20.5, -30.3]], [[-8, -23.5], [-13, -30.8]], [[-6.4, -25.6], [-9, -30.7]], [[-5.4, -29], [-6, -30.5]]] };
const TOP = 1.9, DECKS = { north: [[29.7, -23.6], [21.8, -24.2], [21.6, -29], [22.6, -31.4], [24.8, -32.5], [27.2, -31.7], [29, -29.6], [29.8, -27]], south: [[-31.4, -22.4], [-24.4, -23], [-24, -28], [-24.9, -30.4], [-27.3, -31.3], [-29.6, -30.5], [-31, -28.6], [-31.6, -26]] };
const RAMP = [[31.1, -24.8], [32.2, -34.8]];
const inside = (r, u, v) => { let is = false; r.forEach(([a, b], i) => { const [c, d] = r[(i + 1) % r.length]; if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) is = !is; }); return is; };
/** Whether a spot in map meters lies inside the esplanade, for the park's own paths that cross it. */
export const inPlaza = ([x, y]) => { const a = x - FOOT[0], b = y - FOOT[1]; return inside(WHOLE, SIDE[0] * a + SIDE[1] * b, -IN[0] * a - IN[1] * b); };

function tools(K) {
  const flat = (u, v) => [FOOT[0] + SIDE[0] * u - IN[0] * v, FOOT[1] + SIDE[1] * u - IN[1] * v], G = (u, v) => K.ground(...flat(u, v)), soft = (t) => { const k = max(0, min(1, t)); return k * k * (3 - 2 * k); };
  /** The height of the paving. Behind the lookouts it falls to the park's own walks. */
  const L = (u, v) => { if (v > -30) return LEVEL; const g = G(u, v) + 0.1; return max(g, g + (LEVEL - g) * (1 - soft((-30 - v) / 26.5))); };
  const at = (u, v, h) => { const [x, y] = flat(u, v); return [x, h, -y]; }, P = (u, v, h = 0) => at(u, v, L(u, v) + h);
  /** A flat piece that looks up. */
  const up = (t, m, q) => { for (let i = 2; i < q.length; i++) { const n = K.cross(K.sub(q[i - 1], q[0]), K.sub(q[i], q[0]))[1]; if (abs(n) > 1e-5) t.tri(m, q[0], ...(n > 0 ? [q[i - 1], q[i]] : [q[i], q[i - 1]])); } };
  /** Paving or grass over an outline, bent along the slopes at the back. */
  const sheet = (t, m, ring, h = 0, { holes = [], step = 3, height } = {}) => {
    const all = [...ring, ...holes.flat()], bands = (list, k, s) => { const v = list.map((p) => p[k]), out = []; for (let c = floor(min(...v) / s) * s; c < max(...v); c += s) { const r = K.cut(K.cut(list, (p) => p[k] - c), (p) => c + s - p[k]); if (r.length > 2) out.push(r); } return out; };
    for (const f of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), holes.map((o) => o.map((p) => new Vector2(...p))))) {
      const three = f.map((i) => all[i]), draw = (r) => up(t, m, r.map(([u, v]) => (height ? at(u, v, LEVEL + height(u, v) + h) : P(u, v, h))));
      const level = K.cut(three, (p) => p[1] + 30), low = K.cut(three, (p) => -30 - p[1]); if (level.length > 2) draw(level); if (low.length > 2) for (const r of bands(low, 1, step)) for (const q of bands(r, 0, step * 2)) draw(q);
    }
  };
  const rod = (t, m, p, q, w, n = 3) => { const d = K.sub(q, p), l = hypot(...d) || 1, e = d.map((v) => v / l), c = K.cross(e, abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), cl = hypot(...c), x = c.map((v) => v / cl), y = K.cross(x, e), to = (o, i) => { const g = (i / n) * 2 * PI; return o.map((v, j) => v + w * (x[j] * cos(g) + y[j] * sin(g))); }; for (let i = 0; i < n; i++) t.quad(m, to(p, i + 1), to(p, i), to(q, i), to(q, i + 1)); };
  const path = (t, m, line, w, n) => { for (let i = 1; i < line.length; i++) rod(t, m, line[i - 1], line[i], w, n); };
  const lathe = (t, m, u, v, list, n = 10, base = false, foot = L(u, v)) => t.skin(m, list.map(([r, h]) => many(n, (i) => at(u + r * cos((i / n) * 2 * PI), v + r * sin((i / n) * 2 * PI), foot + h))), { base });
  /** Spots along a line about `gap` apart, each with the direction there. */
  const walk = (line, gap) => line.flatMap((p, i) => { const q = line[i + 1]; if (!q) return []; const l = K.len(p, q), n = max(1, near(l / gap)); return many(n + (i + 2 === line.length ? 1 : 0), (k) => ({ p: K.lerp(p, q, k / n), d: [(q[0] - p[0]) / l, (q[1] - p[1]) / l] })); });
  /** A long low mass of rock over a line. `w` is half its width. */
  const ledge = (t, line, w, h, seed, { gap = 0.8, tones = TAN, foot = -0.5 } = {}) => {
    const parts = walk(line, gap).map(({ p, d }, i) => { const z = h * (0.55 + 0.75 * hash(i, seed)), e = w * (0.8 + 0.5 * hash(i, seed + 1)), s = 0.3 * w * (hash(i, seed + 2) - 0.5); return [[-e, foot], [-e * 0.86, z * (0.35 + 0.3 * hash(i, seed + 3))], [-e * 0.3 + s, z], [e * 0.42 + s, z * (0.72 + 0.25 * hash(i, seed + 4))], [e * 0.9, z * (0.2 + 0.3 * hash(i, seed + 5))], [e, foot]].map(([a, y]) => P(p[0] - d[1] * a, p[1] + d[0] * a, y)); });
    for (let i = 0; i + 1 < parts.length; i++) { const [a, b] = [parts[i], parts[i + 1]], mid = K.lerp(a[0], b[5], 0.5); for (let k = 0; k < 5; k++) K.away(t, tones[floor(hash(i * 5 + k, seed + 6) * tones.length)], mid, a[k], a[k + 1], b[k + 1], b[k]); }
  };
  /** One rock with broken faces. */
  const rock = (t, u, v, r, h, seed, tones = TAN, foot = -0.45) => {
    const n = 7, turn = hash(seed, 1) * 6.28, long = 0.75 + 0.5 * hash(seed, 2), rows = [[1, foot], [1.05, h * 0.3], [0.82, h * 0.72], [0.4, h]].map(([k, y], j) => many(n, (i) => { const w = (i / n) * 2 * PI + 0.3 * j, e = r * k * (0.78 + 0.44 * hash(i + j * 7, seed)), a = e * cos(w) * long, b = (e * sin(w)) / long; return P(u + a * cos(turn) - b * sin(turn), v + a * sin(turn) + b * cos(turn), y * (j ? 0.86 + 0.28 * hash(i, seed + j) : 1)); })), mid = P(u, v, h * 0.2), top = P(u, v, h * 1.02);
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) K.away(t, tones[floor(hash(i + j * n, seed + 9) * tones.length)], mid, rows[j][i], rows[j][(i + 1) % n], rows[j + 1][(i + 1) % n], rows[j + 1][i]); for (let i = 0; i < n; i++) up(t, tones[i % tones.length], [top, rows[3][i], rows[3][(i + 1) % n]]);
  };
  /** Small loose leaves around spots that `spot(k)` gives in the scene's meters. */
  const sprays = (t, tones, n, size, seed, spot) => { for (let k = 0; k < n; k++) { const o = spot(k), w = hash(k, seed) * 6.28, r = size * (0.6 + 0.8 * hash(k, seed + 1)), y = 0.9 * (hash(k, seed + 2) - 0.35), a = [cos(w) * r, y * r, sin(w) * r], b = [-sin(w) * r * 0.6, r * 0.35, cos(w) * r * 0.6]; up(t, tones[k % tones.length], [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([i, j]) => o.map((c, q) => c + a[q] * i + b[q] * j))); } };
  /** A shrub clipped to a ball. */
  const ball = (t, u, v, r, high, seed, tones = BUSH, leaves = 260, foot, rough = foot === undefined ? 0.12 : 0.5) => {
    const n = 10, P = (a, b, h) => at(a, b, (foot ?? L(u, v)) + h), rows = [[0.62, 0], [0.95, 0.22], [1, 0.48], [0.8, 0.78], [0.42, 0.96]].map(([k, y], j) => many(n, (i) => { const w = ((i + 0.5 * (j % 2)) / n) * 2 * PI, e = r * k * (1 - rough / 2 + rough * hash(i + j * n, seed)); return P(u + e * cos(w), v + e * sin(w), high * y); })), top = P(u, v, high), mid = P(u, v, high * 0.4);
    for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) K.away(t, tones[(i + j) % tones.length], mid, rows[j][i], rows[j][(i + 1) % n], rows[j + 1][(i + 1) % n], rows[j + 1][i]); for (let i = 0; i < n; i++) up(t, tones[0], [top, rows[4][i], rows[4][(i + 1) % n]]);
    if (leaves) sprays(t, tones, leaves, rough > 0.2 ? 0.2 : 0.1, seed, (k) => { const w = hash(k, seed + 5) * 6.28, z = hash(k, seed + 6), e = r * 1.02 * Math.sqrt(1 - (z * 1.6 - 0.65) ** 2 * 0.95); return P(u + e * cos(w), v + e * sin(w), high * (0.04 + 0.94 * z)); });
  };
  return { flat, G, L, at, P, up, sheet, rod, path, lathe, walk, ledge, rock, sprays, ball };
}

// ---------------------------------------------------------------- the mast
/** The bare steel mast: thirteen sections that grow thinner, a ball, a beacon and the lightning rod. */
export function mast(K) {
  const s = K.shape(), light = K.shape(), T = tools(K), { P, lathe, rod } = T, N = 13, HIGH = 74.1, r = (h) => 0.66 - 0.5 * (h / HIGH) ** 0.94, STEEL = "flood #e3e6e6", BAND = "metal #b9bfc1";
  lathe(s, "metal #a4a8a8", 0, 0, [[1.02, 0.02], [1.02, 0.09], [0.86, 0.1]], 28); lathe(s, STEEL, 0, 0, [[0.8, 0.1], [0.74, 0.34], [0.665, 0.36]], 24);
  for (let k = 0; k < 16; k++) { const w = (k / 16) * 2 * PI; lathe(s, "metal #7b8081", 0.92 * cos(w), 0.92 * sin(w), [[0.045, 0.09], [0.045, 0.19]], 6); rod(s, STEEL, P(0.98 * cos(w), 0.98 * sin(w), 0.1), P(0.67 * cos(w), 0.67 * sin(w), 0.62), 0.02); }
  // The floodlit surface draws courses of stone on anything upright. Directions that lean up a little keep the steel smooth.
  for (let k = 0; k < N; k++) { const a = (HIGH * k) / N, b = (HIGH * (k + 1)) / N, n = k < 5 ? 24 : 16; lathe(s, STEEL, 0, 0, [[r(a), a], [r(b) + 0.012, b]], n); if (k) lathe(s, BAND, 0, 0, [[r(a) + 0.014, a - 0.09], [r(a) + 0.03, a - 0.07], [r(a) + 0.03, a + 0.05], [r(a) + 0.01, a + 0.07]], n); }
  // The small door of the winch, and the cleat above it.
  s.bar("metal #c2c7c8", P(0, -0.64, 1.1), P(0, -0.64, 2), 0.36, 0.06); s.bar(DARK, P(0.12, -0.69, 1.45), P(0.12, -0.69, 1.6), 0.03);
  // The head: a collar, two short arms with pulleys, the ball, the red beacon and the rod.
  lathe(s, BAND, 0, 0, [[0.2, HIGH - 0.5], [0.24, HIGH - 0.45], [0.24, HIGH - 0.2], [0.17, HIGH]], 14); for (const o of [-1, 1]) { rod(s, BAND, P(0, 0, HIGH - 0.9), P(o * 0.62, 0, HIGH - 0.5), 0.045, 5); lathe(s, DARK, o * 0.62, 0, [[0.09, HIGH - 0.56], [0.09, HIGH - 0.44]], 8, true); }
  lathe(s, "paint #efe6cf", 0, 0, [[0.12, -0.42], [0.31, -0.29], [0.42, 0], [0.31, 0.29], [0.12, 0.42]].map(([a, h]) => [a, HIGH + 0.45 + h]), 16, true);
  lathe(s, "metal #8e9496", 0, 0, [[0.035, HIGH + 0.8], [0.03, 76.2], [0.008, 77]], 6); lathe(s, "lamp #e0503c", 0.14, 0, [[0.06, HIGH + 0.9], [0.09, HIGH + 1], [0.05, HIGH + 1.14]], 8, true); rod(s, BAND, P(0, 0, HIGH + 0.92), P(0.14, 0, HIGH + 0.92), 0.02);
  // Eight floodlights in the paving around the foot.
  for (let k = 0; k < 8; k++) { const w = ((k + 0.5) / 8) * 2 * PI, c = [2 * cos(w), 2 * sin(w)], box = (a, b) => many(4, (i) => { const x = i === 0 || i === 3 ? -a : a, y = i < 2 ? -b : b; return [c[0] + x * cos(w) - y * sin(w), c[1] + x * sin(w) + y * cos(w)]; }); T.sheet(s, "metal #4a4b49", box(0.24, 0.36), 0.075); T.sheet(s, "lamp #f6ecd2", box(0.13, 0.25), 0.095); for (const j of [-0.17, 0, 0.17]) s.bar(DARK, P(c[0] - 0.2 * cos(w) - j * sin(w), c[1] - 0.2 * sin(w) + j * cos(w), 0.11), P(c[0] + 0.2 * cos(w) - j * sin(w), c[1] + 0.2 * sin(w) + j * cos(w), 0.11), 0.03, 0.025); }
  lathe(light, STEEL, 0, 0, [[0.72, 0], [r(37), 37], [r(HIGH), HIGH]], 8); lathe(light, "paint #efe6cf", 0, 0, [[0.1, HIGH], [0.42, HIGH + 0.45], [0.1, HIGH + 0.9]], 6); lathe(light, "metal #8e9496", 0, 0, [[0.06, HIGH + 0.8], [0.02, 77]], 3);
  const [x0, y0] = T.flat(0, 0); s.normals = new Map([[STEEL, s.sets.get(STEEL).flatMap((v, i, p) => { if (i % 3) return []; const d = [v - x0, p[i + 2] + y0], l = hypot(...d) || 1; return [(d[0] / l) * 0.77, 0.638, (d[1] / l) * 0.77]; })]]);
  return { s, light, at: [x0, y0] };
}

// ---------------------------------------------------------------- the esplanade
/** Along the river front: walls to sit on between brick piers, and railings between the next two. */
const FRONT = [{ rail: [[0.6, 39.6], [-5, 39], [-10.5, 37.1]] }, { wall: [[-10.5, 37.1], [-15.6, 32.9]] }, { rail: [[-15.6, 32.9], [-18.6, 29.1], [-21.7, 25.2]] }, { wall: [[-21.7, 25.2], [-27.2, 20.3]] }, { rail: [[-27.2, 20.3], [-31.2, 16.1], [-33.5, 12.5]] }, { wall: [[-33.5, 12.5], [-34, 5.5]] }, { wall: [[0.6, 39.6], [6.5, 39.1]] }, { rail: [[6.5, 39.1], [11.8, 37], [16.2, 33.4]] }, { wall: [[16.2, 33.4], [19.7, 28.8]] }, { rail: [[19.7, 28.8], [24.4, 25.9], [29.5, 24.4]] }, { wall: [[29.5, 24.4], [36.7, 21.5]] }, { rail: [[36.7, 21.5], [40.1, 18.7], [42.3, 15.4]] }, { wall: [[42.3, 15.4], [43.8, 9.5]] }, { rail: [[43.8, 9.5], [44.3, 2.35]] }];
const WALKS = { north: [{ rail: [[44.3, 2.2], [44.4, 0.1]] }, { wall: [[44.4, 0.1], [44.9, -4.8]] }, { rail: [[44.9, -4.8], [45.3, -10], [46.1, -20], [47.1, -30]] }, { wall: [[47.1, -30], [47.9, -36]] }, { rail: [[47.9, -36], [48.5, -40.5]] }], south: [{ rail: [[-34.3, 1.6], [-34.8, -2]] }, { wall: [[-34.8, -2], [-35.5, -8.3]] }, { rail: [[-35.5, -8.3], [-37.1, -13.5], [-38.5, -19]] }, { wall: [[-38.5, -19], [-39.6, -25]] }, { rail: [[-39.6, -25], [-41.3, -31], [-42.9, -37], [-45.4, -45]] }] };
const PIERS = { front: [[0.6, 39.6], [6.5, 39.1], [16.2, 33.4], [19.7, 28.8, 1.65], [29.5, 24.4], [36.7, 21.5], [42.3, 15.4], [43.8, 9.5], [-10.5, 37.1], [-15.6, 32.9, 1.65], [-21.7, 25.2], [-27.2, 20.3], [-33.5, 12.5], [-34, 5.5]], north: [[44.4, 0.1], [44.9, -4.8], [47.1, -30], [47.9, -36]], south: [[-34.8, -2], [-35.5, -8.3], [-38.5, -19], [-39.6, -25]] };
/** The railing between the paving and the pool's rocks: along the cross walk, around the point of the star, and around the round end. */
const POOLSIDE = [[[24.4, 11.6], [24.4, 2.35], [8.95, 2.35], [8.8, 4.95], [0, 10.1], [-8.8, 4.95], [-8.95, 2.35], [-24.4, 2.35], [-24.4, 11.6]], arc(16, 15.4)], FLANK = [[24.4, 11.6], [21.4, 17.4], [15.4, 18]];

/** Railings, walls and piers of one side. Up close they are drawn as they are; from far away, and for whoever walks into them, as plain bars. */
function edges(K, T, s, light, list, piers, lift = () => 0) {
  const { P, rod, walk } = T, H = (p, h) => P(p[0], p[1], lift(...p) + h);
  /** What people bump into: it is wide enough that a quick step can't pass it. */
  const stop = (a, b, h, w = 0.5, m = WHITE) => {
    // Behind it lies a wider strip, as high: the rocks of the pool, or the bushes below the wall. Without it a runner's step can end beyond the bar.
    { const l = K.len(a, b), wide = list.length > 1 ? 1.25 : 0.75, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], mid = K.lerp(a, b, 0.5), o = [-d[1], d[0]], pool = list.some((e) => e.pool && (e.rail ?? e.wall).includes(a)), far = (k) => (pool ? min(...POOL.map((p, i) => K.len(K.lerp(p, POOL[(i + 1) % POOL.length], 0.5), [mid[0] + o[0] * k, mid[1] + o[1] * k]))) : -hypot(mid[0] + o[0] * k, mid[1] + o[1] * k + 6)), k = far(1) < far(-1) ? 1 : -1, e = 0.45, q = [[a, -e, 0], [b, e, 0], [b, e, wide], [a, -e, wide]].map(([p, x, y]) => H([p[0] + d[0] * x + o[0] * y * k, p[1] + d[1] * x + o[1] * y * k], h - 0.05)); T.up(light, pool ? TAN[1] : list.length > 1 ? WILD[1] : PLASTER, q); }
    const l = K.len(a, b), n = [(-(b[1] - a[1]) / l) * w / 2, ((b[0] - a[0]) / l) * w / 2], d = [((b[0] - a[0]) / l) * 0.2, ((b[1] - a[1]) / l) * 0.2], q = [[a, 1, -1], [b, 1, 1], [b, -1, 1], [a, -1, -1]].map(([p, o, x]) => H([p[0] + n[0] * o + d[0] * x, p[1] + n[1] * o + d[1] * x], h)), low = q.map(([x, y, z]) => [x, y - 0.12, z]), mid = K.lerp(low[0], q[2], 0.5); T.up(light, m, q); K.away(light, m, mid, q[0], q[1], low[1], low[0]); K.away(light, m, mid, q[2], q[3], low[3], low[2]); };
  for (const { rail, wall, bare } of list) {
    const line = rail ?? wall; for (let i = 1; i < line.length; i++) stop(line[i - 1], line[i], rail ? 1.02 : 1); if (bare) continue;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], l = K.len(a, b), q = (t) => K.lerp(a, b, t / l);
      if (rail) {
        const n = max(1, near(l / 1.95));
        for (let k = 0; k <= n; k++) if (k < n || i + 1 === line.length) { const p = q((l * k) / n); s.bar(WHITE, H(p, 0), H(p, 1.02), 0.075); s.bar(WHITE, H(p, 1.02), H(p, 1.07), 0.05); s.bar(WHITE, H(p, 1.07), H(p, 1.12), 0.085); }
        for (const h of [0.1, 0.68]) rod(s, WHITE, H(a, h), H(b, h), 0.018);
        for (let k = 0; k < n; k++) { const from = (l * k) / n + 0.1, wide = l / n - 0.2, c = max(1, near(wide / 0.31)), g = wide / c; for (let j = 0; j < c; j++) { const x = from + j * g + g * 0.17, y = from + (j + 1) * g - g * 0.17, m = (x + y) / 2; rod(s, WHITE, H(q(x), 0.1), H(q(x), 0.85), 0.014); rod(s, WHITE, H(q(y), 0.1), H(q(y), 0.85), 0.014); T.path(s, WHITE, [H(q(x), 0.85), H(q(x + (m - x) * 0.4), 0.94), H(q(y - (y - m) * 0.4), 0.94), H(q(y), 0.85)], 0.014); } }
      } else { s.bar(PLASTER, H(a, 0.27), H(b, 0.27), 0.3, 0.62); s.bar(CAP, H(a, 0.62), H(b, 0.62), 0.42, 0.08); s.bar(CAP, H(a, 0.7), H(b, 0.7), 0.54, 0.08); }
    }
  }
  for (const [u, v, high = 1.15] of piers) {
    const p = list.flatMap((e) => { const r = e.rail ?? e.wall; return r.flatMap((q, i) => (hypot(q[0] - u, q[1] - v) < 0.3 ? [[r[i + 1] ?? q, r[i + 1] ? q : r[i - 1]]] : [])); })[0], l = K.len(...p) || 1, d = [(p[0][0] - p[1][0]) / l, (p[0][1] - p[1][1]) / l], at = (a, b, h) => H([u + d[0] * a - d[1] * b, v + d[1] * a + d[0] * b], h), box = (t, m, a, b, h0, h1, k = 1) => t.skin(m, [[1, h0], [k, h1]].map(([e, h]) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => at(x * e, y * e, h))), { base: h0 > 0.1 });
    box(s, PLASTER, 0.23, 0.23, -0.05, high); for (const a of [-0.22, 0.22]) for (let k = 0; k < near(high / 0.2); k++) s.skin(BRICK, [k * 0.2 + 0.01, k * 0.2 + 0.18].map((h) => [[-0.075, -0.265], [0.075, -0.265], [0.075, 0.265], [-0.075, 0.265]].map(([x, y]) => at(a + x, y, h))));
    box(s, CAP, 0.35, 0.33, high, high + 0.07); box(s, CAP, 0.33, 0.31, high + 0.07, high + 0.2, 0.12); box(light, BRICK, 0.3, 0.3, -0.05, high + 0.1);
  }
}
/** One of the railings that stop people, as a model of its own, because the esplanade is open and stops nobody. Each stays flat inside its outline, since a model stops people wherever something high stands within it. */
export const railings = (key) => (K) => {
  const s = K.shape(), light = K.shape(), T = tools(K);
  if (key === "front") { edges(K, T, s, light, [...FRONT, ...POOLSIDE.map((rail) => ({ rail, pool: true })), ...[FLANK, mirror(FLANK)].map((rail) => ({ rail, pool: true, bare: true }))], PIERS.front); return { s, light, at: T.flat(-33, 20) }; }
  if (key === "south") for (let i = 1, n = 11; i <= n; i++) {
    // Loose stones on the rim of the rock steps, where the walk passes close below.
    const spot = (k) => { const v = -3 - (16 * k) / n, u = -33.2 - 0.95 * min(1, (-3 - v) / 6); return [u, v, LEVEL + min(TOP, 0.75 + (-3 - v) * 0.16)]; }, [a, b] = [spot(i - 1), spot(i)], q = (p, o, h) => T.at(p[0] + o, p[1], p[2] + h), mid = T.at((a[0] + b[0]) / 2 + 0.15, (a[1] + b[1]) / 2, a[2]);
    for (let k = 0; k < 2; k++) {
      const c = K.lerp(a, b, k / 2 + 0.25), r = (n) => hash(i * 2 + k, 911 + n), long = K.len(a, b) * (0.27 + 0.05 * r(0)), high = 0.55 + 0.3 * r(1), ring = (e, h, g) => [[-0.22, -1], [0.3, -0.85], [0.62, -0.2], [0.55, 0.8], [0, 1], [-0.25, 0.3]].map(([x, y], n) => T.at(c[0] + 0.2 + x * e + 0.12 * (r(n + 2) - 0.5), c[1] + y * long * e, c[2] + h + g * (r(n + 9) - 0.5)));
      const rows = [ring(1.05, -0.6, 0), ring(1, high * 0.7, 0.12), ring(0.72, high, 0.1)], mid = T.at(c[0] + 0.25, c[1], c[2] + 0.1), top = T.at(c[0] + 0.25, c[1], c[2] + high + 0.03);
      for (let n = 0; n < 6; n++) { const o = (n + 1) % 6; for (let y = 0; y < 2; y++) K.away(s, ROCK[(n + y + i) % 4], mid, rows[y][n], rows[y][o], rows[y + 1][o], rows[y + 1][n]); T.up(s, ROCK[(n + i) % 4], [top, rows[2][n], rows[2][o]]); }
    }
    T.up(light, ROCK[1], [q(a, -0.15, 0.8), q(b, -0.15, 0.8), q(b, 0.8, 0.8), q(a, 0.8, 0.8)]); K.away(light, ROCK[1], mid, q(a, -0.15, 0.8), q(b, -0.15, 0.8), q(b, -0.15, -0.3), q(a, -0.15, -0.3));
  }
  if (key === "north" || key === "south") { edges(K, T, s, light, WALKS[key], PIERS[key]); return { s, light, at: T.flat(...(key === "north" ? [47, -44] : [-43, -40])) }; }
  const side = key.slice(8), ring = DECKS[side], rail = [...(side === "north" ? ring.slice(2, 7).map(([u, v]) => [u + (25.7 - u) * 0.05, v + (-28 - v) * 0.05]) : [...ring.slice(2), ring[0]].map(([u, v]) => [u + (-27.7 - u) * 0.05, v + (-26.8 - v) * 0.05]))];
  edges(K, T, s, light, [{ rail }], [], (u, v) => TOP + LEVEL - T.L(u, v));
  // What stops people at the ramp's two railings, which the esplanade draws.
  if (side === "north") { const [a, b] = RAMP, l = K.len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = (t, e, h) => { const p = K.lerp(a, b, t); return T.at(p[0] - d[1] * e, p[1] + d[0] * e, LEVEL + TOP + (T.L(...b) + 0.03 - LEVEL - TOP) * t + h); }; for (const e of [-1, 1]) { T.up(light, ROCK[1], [q(0.14, e, 0.9), q(0.9, e, 0.9), q(0.9, e * 1.85, 0.9), q(0.14, e * 1.85, 0.9)]); K.away(light, WHITE, q(0.5, e * 1.4, 0), q(0.14, e, 0.9), q(0.9, e, 0.9), q(0.9, e, 0.8), q(0.14, e, 0.8)); } }
  return { s, light, at: T.flat(...(side === "north" ? [24.8, -33] : [-27.3, -32])) };
};

export function plaza(K) {
  const s = K.shape(), light = K.shape(), both = [s, light], T = tools(K), { flat, G, L, at, P, up, sheet, rod, path, lathe, walk, ledge, rock, sprays, ball } = T, { lerp, len } = K, floors = [];
  const add3 = (p, d, k) => p.map((v, i) => v + d[i] * k), floor3 = (width, line) => floors.push({ width, line: line.map(([u, v, h]) => [...flat(u, v), h]) });
  // ---- the ground: one level slab with a hole for the pool, its grass behind, and what holds it up
  const CORE = [...NORTH.slice(1), ...RIVER, ...SOUTH.slice(0, 8)], YARD = [[49.2, -45], ...NORTH.slice(2), ...RIVER, ...SOUTH.slice(0, 7), [-45.6, -45], [-34, -38], [0, -38.5], [34, -38.5]];
  sheet(s, PALE, [...NORTH.slice(2), ...RIVER, ...SOUTH.slice(0, 7), [-30, -37.2], [30, -37.2]], 0, { holes: [POOL] }); sheet(light, PALE, [[48.2, -36], [45.2, -4.8], [44.1, 9.5], [40.4, 19], [29.6, 24.8], [19.9, 29.1], [11.9, 37.4], [0.6, 40], [-10.6, 37.5], [-21.9, 25.5], [-33.9, 12.6], [-35.1, -2], [-39.9, -25], [-43.2, -37]], 0, { holes: [[[23.4, 3.9], [9.2, 4], [0, 11.2], [-9.2, 4], [-23.4, 3.9], [-23.4, 10.6], [-12.4, 17.6], ...arc(6, 11.7).reverse(), [12.4, 17.6], [23.4, 10.6]]], step: 9 });
  const YARDS = [[48.2, -36], [49.6, -46], [51.2, -57.2], ...[...BACK].reverse(), [-49.4, -56.4], [-46.2, -47], [-43.2, -37], [-30, -37.2], [30, -37.2]]; sheet(s, ROUGH, YARDS, -0.02); sheet(light, ROUGH, YARDS, -0.02, { step: 14 });
  const edge = [...NORTH, ...RIVER, ...SOUTH], normal = edge.map((p, i) => { const a = edge[max(0, i - 1)], b = edge[min(edge.length - 1, i + 1)], l = len(a, b); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), deep = (c) => max(0, L(...c) - G(...c));
  /** Between two corners of the edge: a wall down to the river bank, or a slope of grass down to the park. */
  const fell = (t, i, j, fine) => {
    const [a, b] = [edge[i], edge[j]], wall = a[1] > 9 && b[1] > 9, n = fine ? max(1, near(len(a, b) / 4)) : 1, spot = (k, w) => { const o = lerp(normal[i], normal[j], k / n), p = lerp(a, b, k / n); return [p[0] + o[0] * w, p[1] + o[1] * w]; }, low = (k) => { const e = spot(k, 0.5 + deep(spot(k, 0)) * 1.9); return at(...e, G(...e) - 0.15); };
    for (let k = 0; k < n; k++) {
      const [p, q] = [spot(k, 0), spot(k + 1, 0)];
      if (wall) { K.away(t, "concrete #c6c0b4", P(...spot(k + 0.5, -3), -2), P(...p, 0.03), P(...q, 0.03), at(...q, G(...q) - 0.7), at(...p, G(...p) - 0.7)); if (fine) { s.bar(CAP, P(...p, -0.06), P(...q, -0.06), 0.34, 0.2); s.bar("concrete #b9b2a5", P(...p, -0.75), P(...q, -0.75), 0.12, 0.09); } }
      else { up(t, ROUGH, [P(...p, -0.02), P(...q, -0.02), low(k + 1), low(k)]); if (fine) for (const e of [k + 0.25, k + 0.75]) { const w = 0.5 + deep(spot(e, 0)) * 1.9, c = spot(e, w + 0.4), i0 = spot(e, 0.2); floor3(2, [[...i0, L(...spot(e, 0)) - 0.05], [...c, G(...c) - 0.05]]); } }
    }
    // The end of a slope beside a wall.
    for (const [k, c] of [[0, edge[i - 1]], [n, edge[j + 1]]]) if (!wall && a[1] < 9.6 && b[1] < 9.6 && c && c[1] > 9 && (k ? b : a)[1] > 4) { const p = spot(k, 0), q = [P(...p, -0.02), low(k), at(...p, G(...p) - 0.7)]; t.tri(ROUGH, ...q); t.tri(ROUGH, q[0], q[2], q[1]); }
  };
  for (let i = 1; i < edge.length; i++) { fell(s, i - 1, i, true); if (i % 2 === 0 && i > 1) fell(light, i - 2, i, false); }
  // Low growth on the bank below the wall.
  for (let k = 0; k < 34; k++) { const t = (k + 0.6 * hash(k, 701)) / 34, i = 8 + t * 17, j = floor(i), p = lerp(edge[j], edge[j + 1], i - j), o = lerp(normal[j], normal[j + 1], i - j), w = 0.8 + 1.5 * hash(k, 702), c = [p[0] + o[0] * w, p[1] + o[1] * w], r = 1 + 0.9 * hash(k, 703); ball(s, ...c, r, r * (0.6 + 0.4 * hash(k, 704)), 720 + k, k % 4 ? WILD : HEDGE, near(28 * r), G(...c) - 0.2); }
  for (const [t, fine] of [[s, 1], [light, 0]]) for (let i = 1; i < BACK.length; i++) for (let k = 0, n = fine ? max(1, near(len(BACK[i - 1], BACK[i]) / 5)) : 1; k < n; k++) { const [p, q] = [k, k + 1].map((e) => lerp(BACK[i - 1], BACK[i], e / n)), d = ([u, v]) => { const e = [u * 1.02, v - 0.5 - 2.2 * (L(u, v) - G(u, v))]; return at(...e, G(...e) - 0.12); }; up(t, ROUGH, [P(...p, -0.02), P(...q, -0.02), d(q), d(p)]); if (fine) for (const e of [k + 0.25, k + 0.75]) { const c = lerp(BACK[i - 1], BACK[i], e / n), o = [c[0] * 1.02, c[1] - 0.5 - 2.2 * (L(...c) - G(...c))]; floor3(2, [[c[0], c[1] + 0.2, L(...c)], [...o, G(...o) - 0.05]]); } }

  // ---- the paving: red in the middle of the walks, pale at their edges
  const REDS = [[[1.75, -8.5], [1.75, -30.4], [-1.75, -30.4], [-1.75, -8.5]], [[9, -0.35], [33.4, -0.35], [33.4, 1.95], [9, 1.95]], [[-9, -0.35], [-30.6, -0.35], [-30.6, 1.95], [-9, 1.95]], [...arc(12, 18.2, 0.32, PI - 0.32), [-18.2, 27.8], [-15.2, 32], [-10.3, 36], [-5, 38.2], [0.6, 38.8], [6.3, 38.2], [11.5, 36.1], [15.7, 32.3], [18.8, 28.3]], [[43.7, 3], [43.2, 9.2], [38.9, 10.3], [38.3, 3]], [[41.9, 13.6], [39.6, 18.2], [36.4, 20.7], [33.3, 18.8], [37.2, 15.2], [38.2, 12.9]], [[28.9, 19.8], [29.2, 23.9], [24.2, 25.2], [20.4, 27.4], [19.3, 24.5], [20.6, 20.2]], [[-28.6, 3.8], [-33.5, 4], [-33.3, 10.2], [-28.4, 10]], [[-28, 13], [-32.6, 13.2], [-30.5, 16], [-26.6, 19.8], [-23, 18]], [[-22, 19.8], [-25.6, 21], [-21.4, 24.7], [-19.6, 26.6], [-18.6, 24.4]]];
  REDS.forEach((r, i) => { sheet(s, RED, r, 0.03); if (i < 6) sheet(light, RED, i === 3 ? [[17.3, 23.8], [8, 34.4], [-8, 34.4], [-17.3, 23.8], [-18.2, 27.8], [-10.3, 36], [0.6, 38.8], [11.5, 36.1], [18.8, 28.3]] : r, 0.08, { step: 40 }); });
  for (const r of REDS) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if (len(p, q) > 0.3) s.bar(EDGE, P(...p, 0.025), P(...q, 0.025), 0.22, 0.05); });
  // Fine joints across the red walks and around the river front.
  for (const [a, b] of [[9, 33.4], [-30.6, -9]]) for (let u = a + 2.4; u < b - 1; u += 2.44) s.bar(EDGE, P(u, -0.3, 0.02), P(u, 1.9, 0.02), 0.09, 0.035); for (let v = -11; v > -30; v -= 2.44) s.bar(EDGE, P(-1.7, v, 0.02), P(1.7, v, 0.02), 0.09, 0.035);
  // The star around the mast.
  const ray = (w) => { const d = [cos(w), sin(w)]; let best = 99; STAR.forEach((p, i) => { const q = STAR[(i + 1) % STAR.length], e = [q[0] - p[0], q[1] - p[1]], k = d[0] * e[1] - d[1] * e[0]; if (abs(k) < 1e-9) return; const t = (p[0] * e[1] - p[1] * e[0]) / k, u = (p[0] * d[1] - p[1] * d[0]) / k; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = min(best, t); }); return [d[0] * best, d[1] * best]; };
  const corners = STAR.map(([u, v]) => (Math.atan2(v, u) + 2 * PI) % (2 * PI)); for (let k = 0; k < 24; k++) { const a = ((k - 0.5) / 24) * 2 * PI, b = ((k + 0.5) / 24) * 2 * PI, mids = corners.flatMap((c) => [c, c - 2 * PI]).filter((c) => c > a + 0.01 && c < b - 0.01).sort((x, y) => x - y), hub = (w) => [2.75 * cos(w), 2.75 * sin(w)]; sheet(s, k % 2 ? GREY : CREAM, [hub(a), ray(a), ...mids.map(ray), ray(b), hub(b)], 0.03); if (k % 2) sheet(light, "stone #9d9389", [hub(a), ray(a), ray(b), hub(b)], 0.08); }
  sheet(s, CREAM, many(28, (i) => [2.75 * cos((i / 28) * 2 * PI), 2.75 * sin((i / 28) * 2 * PI)]), 0.03); sheet(light, CREAM, STAR, 0.05);
  // The walk behind the lawns, and the two that lead back to the park.
  const TAILS = [[[46.4, -20], [47.4, -30], [48.2, -36], [49.6, -46], [51, -57], [46.1, -57.4], [44.9, -46], [43.9, -37], [43.1, -25], [42.7, -20]], [[-38.8, -19], [-39.9, -25], [-41.6, -31], [-43.2, -37], [-46.2, -47], [-49.2, -56.4], [-44.9, -56.5], [-41, -45], [-38, -37], [-36, -28], [-34.7, -19]], [[30, -30.8], [38.4, -38], [43.6, -43.6], [45, -47], [46, -56.8], [42.4, -50.5], [36.6, -42.4], [30, -37.2]], [[-30, -30.8], [-36.8, -33.4], [-38.4, -38], [-41, -45], [-44.4, -56], [-39.8, -48], [-35.4, -41.4], [-30, -37.2]]];
  for (const r of TAILS) { sheet(s, WAY, r, 0.02); sheet(light, WAY, r, 0.03, { step: 14 }); }
  // ---- lawns
  const foot = (k) => STEPS[k].map(([a, b]) => { const l = len(a, b); return lerp(a, b, -1.15 / l); }), LAWNS = [[[2.7, -8.9], [9.3, -4.3], [9.3, -1.35], ...foot("north").slice(1), [2.7, -30]], [[-2.7, -8.9], [-9.3, -4.3], [-9.3, -1.35], ...foot("south").slice(1), [-2.7, -30]], [[37.4, 3.4], [24.9, 3.4], [24.9, 12], [22.2, 17.7], [28, 17.9], [32, 17.2], [35.4, 14.5], [37.1, 10.8]], [[-24.9, 3.4], [-28.1, 3.4], [-27.8, 11], [-25.6, 14.6], [-22.2, 17.4], [-24.9, 12]], [[40, -1], [41.6, -10], [43, -25], [43.7, -37], [38, -36.6], [33, -31.5], [33.5, -29], [38.6, -23], [39.6, -14], [38.2, -4]], [[-32.6, -11], [-34.2, -19.5], [-35.6, -28], [-36, -31.8], [-32.6, -30.6], [-33.4, -24]]];
  LAWNS.forEach((r, i) => { sheet(s, i === 2 ? "lawn #7b7640" : TURF, r, 0.05); if (i !== 5) sheet(light, TURF, r, 0.1, { step: 40 }); r.forEach((p, k) => { const q = r[(k + 1) % r.length]; if (i > 1 || k > 2) s.bar(CREAM, P(...p, 0.03), P(...q, 0.03), 0.16, 0.12); }); });
  // Two rows of stepping stones from the mast to each side.
  for (const o of [-1, 1]) for (let k = 0; k < 19; k++) for (const e of [-0.42, 0.42]) { const c = [o * (7.4 + k * 0.5), -6.1 - k * 0.55], d = [0.673, 0.74], w = (x, y) => [c[0] + o * (d[0] * x + d[1] * y), c[1] - d[1] * x + d[0] * y + 0], j = 0.05 * (hash(k, e) - 0.5); sheet(s, CREAM, [w(-0.24, e - 0.32), w(0.24, e - 0.32 + j), w(0.24, e + 0.32), w(-0.24, e + 0.32 + j)], 0.085); }

  /** A long low heap for the far shape: two slopes that meet. */
  const ridge = (m, a, b, w, h) => { const l = len(a, b), o = [(-(b[1] - a[1]) / l) * w / 2, ((b[0] - a[0]) / l) * w / 2]; for (const k of [-1, 1]) up(light, m, [P(...a, h), P(...b, h), P(b[0] + o[0] * k, b[1] + o[1] * k, -0.1), P(a[0] + o[0] * k, a[1] + o[1] * k, -0.1)]); };
  // ---- hedges with small red flowers
  const hedge = (line, seed) => {
    const parts = walk(line, 0.55).map(({ p, d }, i) => [[-0.36, 0], [-0.4, 0.36], [-0.3, 0.6], [0.28, 0.62], [0.4, 0.36], [0.36, 0]].map(([a, h], j) => P(p[0] - d[1] * a * (0.9 + 0.2 * hash(i, seed + j)), p[1] + d[0] * a * (0.9 + 0.2 * hash(i, seed + j)), h * (0.92 + 0.16 * hash(i + j, seed)))));
    for (let i = 0; i + 1 < parts.length; i++) { const [a, b] = [parts[i], parts[i + 1]], mid = lerp(a[0], b[5], 0.5); for (let k = 0; k < 5; k++) K.away(s, HEDGE[(i * 3 + k) % 3], mid, a[k], a[k + 1], b[k + 1], b[k]); }
    for (const q of [parts[0], parts.at(-1)]) for (let k = 2; k < 6; k++) { s.tri(HEDGE[1], q[0], q[k - 1], q[k]); s.tri(HEDGE[1], q[0], q[k], q[k - 1]); }
    const n = line.slice(1).reduce((t, q, i) => t + len(line[i], q), 0), spot = (k, z) => { const i = floor(hash(k, z) * (parts.length - 1)), j = floor(hash(k, z + 1) * 4.99), a = lerp(parts[i][j], parts[i + 1][j], hash(k, z + 2)), b = lerp(parts[i][j + 1], parts[i + 1][j + 1], hash(k, z + 2)); return add3(lerp(a, b, hash(k, z + 3)), [0, 1, 0], 0.02); };
    sprays(s, HEDGE, near(n * 12), 0.08, seed, (k) => spot(k, seed + 20)); sprays(s, ["paint #c9432e", "paint #d65a3a"], near(n * 5), 0.06, seed + 3, (k) => add3(spot(k, seed + 40), [0, 1, 0], 0.035));
    for (let i = 1; i < line.length; i++) if (len(line[i - 1], line[i]) > 6) ridge(HEDGE[1], line[i - 1], line[i], 1.1, 0.62);
  };
  [[[2.3, -30.2], [2.3, -8.9], [6.9, -5.8]], [[7.9, -5.1], [9.1, -4.2], [9.1, -0.85], [33, -0.85]], [[-2.3, -30.2], [-2.3, -8.9], [-6.9, -5.8]], [[-7.9, -5.1], [-9.1, -4.2], [-9.1, -0.85], [-30, -0.85]], [[2.4, -30.4], [6, -30.4]], [[-2.4, -30.4], [-5.2, -30.4]]].forEach((l, i) => hedge(l, 100 + i * 7));

  // ---- the rock steps on both sides
  for (const [key, list] of Object.entries(STEPS)) {
    const o = key === "north" ? 1 : -1, mids = list.map(([a, b]) => lerp(a, b, 0.4)), far = [0]; for (let i = 1; i < mids.length; i++) far.push(far[i - 1] + len(mids[i - 1], mids[i]));
    const pair = (t) => { let i = 1; while (i < far.length - 1 && far[i] < t) i++; const k = (t - far[i - 1]) / (far[i] - far[i - 1]); return [lerp(list[i - 1][0], list[i][0], k), lerp(list[i - 1][1], list[i][1], k)]; };
    const DEEP = 1.42, RISE = 0.235, l = far.at(-1), n = 44, rows = 8, wob = (i, k) => 0.62 * (hash(i, k + (o > 0 ? 0 : 50)) - 0.5), tall = (i, k) => (k <= 0 ? 0 : min(TOP - 0.03, k * RISE) + 0.09 * (hash(i, k + 70) - 0.5)), at3 = (i, d, h) => { const [a, b] = pair((l * i) / n), w = len(a, b); return at(...lerp(a, b, min(1, max(0, d / w))), LEVEL + h); }, wide = (i) => { const [a, b] = pair((l * i) / n); return len(a, b); };
    for (let i = 0; i < n; i++) for (let k = 0; k <= rows; k++) {
      const w = min(wide(i), wide(i + 1)), d0 = k * DEEP; if (d0 > w - 0.3) break; const last = k === rows || (k + 1) * DEEP > w - 0.3, y = tall(i, k + 1), end = (j) => (last ? wide(j) : (k + 1) * DEEP + wob(j, k + 1)), from = (j) => (k ? d0 + wob(j, k) : 0), run = floor((i + k * 2.7) / 3.4), tone = ROCK[floor(hash(run, k + 9) * 4)], mid = at3(i + 0.5, d0 + 1, y - 3);
      // The tread in two halves, so the rock looks broken, and the riser below its edge.
      const m = (j) => (from(j) + end(j)) / 2, z = y - 0.04 - 0.06 * hash(i, k + 30); up(s, tone, [at3(i, from(i), z), at3(i + 1, from(i + 1), z), at3(i + 1, m(i + 1), y), at3(i, m(i), y)]); up(s, ROCK[floor(hash(run, k + 19) * 4)], [at3(i, m(i), y), at3(i + 1, m(i + 1), y), at3(i + 1, end(i + 1), y), at3(i, end(i), y)]);
      K.away(s, hash(i, k + 5) > 0.5 ? SHADE[1] : ROCK[3], at3(i + 0.5, d0 + 3, y), at3(i, from(i) + 0.001, z), at3(i + 1, from(i + 1) + 0.001, z), at3(i + 1, max(0, from(i + 1) - 0.05), max(-0.06, tall(i, k) - 0.14)), at3(i, max(0, from(i) - 0.05), max(-0.06, tall(i, k) - 0.14))); K.away(s, ROCK[1], mid, at3(i, from(i), z), at3(i, end(i), y), at3(i, end(i), y - 0.3), at3(i, from(i), z - 0.3)); K.away(s, ROCK[1], at3(i, d0 + 1, y - 3), at3(i + 1, from(i + 1), z), at3(i + 1, end(i + 1), y), at3(i + 1, end(i + 1), y - 0.3), at3(i + 1, from(i + 1), z - 0.3));
    }
    // The dark, steep side of the rock, and a pocket of soil.
    const out = many(n + 1, (i) => { const [a, b] = pair((l * i) / n), w = len(a, b), h = min(TOP, floor((w - 0.3) / DEEP + 1) * RISE), d = [(b[0] - a[0]) / w, (b[1] - a[1]) / w]; return { b, d, h }; });
    for (let i = 0; i < n; i++) { const p = (j, e, h) => { const q = out[j]; return at(q.b[0] + q.d[0] * e, q.b[1] + q.d[1] * e, L(...q.b) * (h < 0 ? 1 : 0) + (h < 0 ? h : LEVEL + h)); }, mid = p(i, -2, 0.2), a = (j) => out[j].h * (0.94 + 0.12 * hash(j, 77)), e1 = (j) => (o > 0 ? 0.7 : 0.35) + 0.3 * hash(j, 78), e2 = (j) => (o > 0 ? 1.7 : 0.8) + 0.6 * hash(j, 79); K.away(s, SHADE[i % 3], mid, p(i, -0.1, a(i)), p(i + 1, -0.1, a(i + 1)), p(i + 1, e1(i + 1), a(i + 1) * 0.6), p(i, e1(i), a(i) * 0.6)); K.away(s, SHADE[(i * 2 + 1) % 3], mid, p(i, e1(i), a(i) * 0.6), p(i + 1, e1(i + 1), a(i + 1) * 0.6), p(i + 1, e2(i + 1), -0.2), p(i, e2(i), -0.2)); }
    for (let k = 0; k < 26; k++) { const i = 2 + hash(k, 301 + o) * (n - 4), [a, b] = pair((l * i) / n), w = len(a, b), t = 0.12 + 0.86 * hash(k, 302 + o), c = lerp(a, b, t), y = min(TOP - 0.05, floor((t * w) / DEEP + 1) * RISE); if (y > 0.4 && t < 0.88) continue; rock(s, ...c, 0.35 + 0.35 * hash(k, 303), y + 0.22, k + 400 + o * 50, ROCK, y - 0.3); }
    // Whoever climbs them walks up a slope from the lawn to the top.
    const ways = [0.8]; for (let t = 0.8, from = pair(t); t < l - 0.8; t += 0.1) { const p = pair(t); if (max(len(p[0], from[0]), len(p[1], from[1])) > 2.5) { ways.push(t); from = p; } }
    for (const t of ways) { const [a, b] = pair(t), w = len(a, b), e = min(w - 2.1, 11.2), h = (d) => min(TOP, max(0, d / DEEP + 0.5) * RISE); if (w < 4) continue; floor3(2, [[...lerp(a, b, 1.2 / w), LEVEL + h(1)], [...lerp(a, b, e / w), LEVEL + h(e)], ...(w - 2.1 > e + 0.3 ? [[...lerp(a, b, (w - 2.1) / w), LEVEL + TOP]] : [])]);
    }
    // Their back is a slope for walkers too, so nobody falls off it: rows along the rim, each lower and further out than the last. Where the south walk leaves no room for it, stones on the rim stop people (see `railings`).
    for (let k = 0; k < 5; k++) { const rim = []; for (let i = 0; i <= n; i += 2) { const { b, d, h } = out[i], e = -1.3 + k * 0.45, c = [b[0] + d[0] * e, b[1] + d[1] * e], start = o > 0 ? i / 8 : (-15 - b[1]) / 4, full = min(1, max(0, start), (n - i) / 6); if (o > 0 || b[1] < -14.5) rim.push([...c, LEVEL + (L(...b) - LEVEL) * (k / 5) + (0.3 + (h - 0.3) * full) * (1 - k / 5)]); } floor3(2, rim); }
    // From far away.
    for (let i = 0; i < 7; i++) { const [p, q] = [pair((l * i) / 7), pair((l * (i + 1)) / 7)], hi = (r) => min(TOP, (len(...r) / DEEP) * RISE), m = (r) => lerp(...r, 0.5), y = (r) => LEVEL + min(TOP, hi(r) * 0.75); up(light, ROCK[1], [at(...p[0], LEVEL + 0.12), at(...q[0], LEVEL + 0.12), at(...m(q), y(q)), at(...m(p), y(p))]); up(light, ROCK[0], [at(...m(p), y(p)), at(...m(q), y(q)), at(...q[1], LEVEL + hi(q)), at(...p[1], LEVEL + hi(p))]); K.away(light, SHADE[1], at(...m(p), LEVEL - 2), at(...p[1], LEVEL + hi(p)), at(...q[1], LEVEL + hi(q)), at(...q[1], LEVEL - 0.4), at(...p[1], LEVEL - 0.4)); }
  }
  sheet(s, SOIL, [[34.9, -17.6], [36.4, -20.3], [35.2, -22.4], [32.4, -25.4], [31.6, -23], [33.2, -20.4]], TOP + 0.05, { height: () => 0 }); sprays(s, WILD, 150, 0.16, 88, (k) => at(32.4 + 3 * hash(k, 89), -24.4 + 5.4 * hash(k, 90), LEVEL + TOP + 0.08));
  // ---- the two lookouts
  for (const [key, ring] of Object.entries(DECKS)) {
    const c = key === "north" ? [25.7, -28] : [-27.7, -26.8]; for (const t of both) { sheet(t, "stone #c4b397", ring, TOP, { height: () => 0 }); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; K.away(t, PLASTER, at(...c, LEVEL + 1), at(...p, LEVEL + TOP), at(...q, LEVEL + TOP), at(...q, L(...q) - 0.4), at(...p, L(...p) - 0.4)); if (t === s) s.bar(CAP, at(...p, LEVEL + TOP - 0.05), at(...q, LEVEL + TOP - 0.05), 0.24, 0.16); }); }
    const q = (k, u, v) => lerp(c, [u, v], k); floor3(2, [...ring, ring[0]].map((p) => [...lerp(c, p, 1 - 2 / len(c, p)), LEVEL + TOP])); floor3(3, [[c[0] - 0.6, c[1], LEVEL + TOP], [c[0] + 0.6, c[1], LEVEL + TOP]]); for (const r of [0.7]) for (let i = 2; i < ring.length; i++) s.bar("stone #ad9d83", at(...q(r, ...ring[i - 1]), LEVEL + TOP + 0.01), at(...q(r, ...ring[i]), LEVEL + TOP + 0.01), 0.06, 0.04);
  }
  // The ramp down from the north one, between white railings.
  { const [a, b] = RAMP, l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], y = (t) => LEVEL + TOP + (L(...b) + 0.03 - LEVEL - TOP) * t, q = (t, e, h) => { const p = lerp(a, b, t); return at(p[0] - d[1] * e, p[1] + d[0] * e, y(t) + h); }, mid = q(0.5, 0, -1.5);
    for (const t of both) { up(t, CREAM, [q(0, -0.95, 0), q(1, -0.95, 0), q(1, 0.95, 0), q(0, 0.95, 0)]); for (const e of [-0.95, 0.95]) K.away(t, PLASTER, mid, q(0, e, 0), q(1, e, 0), q(1, e, -0.4), q(0, e, -2.4)); }
    sheet(s, CREAM, [[29.7, -23.9], [32.3, -23.9], [32.1, -26.4], [29.8, -27]], TOP + 0.01, { height: () => 0 }); for (const e of [-0.9, 0.9]) { for (const h of [0.5, 0.95]) rod(s, WHITE, q(0.05, e, h), q(1, e, h), 0.026, 5); for (let k = 0; k <= 7; k++) rod(s, WHITE, q(0.05 + (0.95 * k) / 7, e, 0), q(0.05 + (0.95 * k) / 7, e, 0.95), 0.024, 4); }
    floor3(2, [[...a, y(0)], [...lerp(a, b, 0.93), y(0.93)]]); }

  // ---- the pool
  up(light, WET, [[23.4, 3.9], [23.4, 10.6], [-23.4, 10.6], [-23.4, 3.9]].map((p) => at(...p, LEVEL + WATER + 0.02))); up(light, WET, [[23.4, 10.6], [12.4, 17.6], ...arc(6, 11.7), [-12.4, 17.6], [-23.4, 10.6]].map((p) => at(...p, LEVEL + WATER + 0.02)));
  sheet(s, WET, POOL, WATER, { height: () => 0 }); POOL.forEach((p, i) => { const q = POOL[(i + 1) % POOL.length], n = K.area(POOL) > 0 ? 1 : -1, l = len(p, q), o = [(-(q[1] - p[1]) / l) * n, ((q[0] - p[0]) / l) * n], m = lerp(p, q, 0.5); K.away(s, SHADE[i % 3], at(m[0] - o[0] * 2, m[1] - o[1] * 2, LEVEL - 0.2), at(...p, LEVEL + 0.02), at(...q, LEVEL + 0.02), at(...q, LEVEL - 0.6), at(...p, LEVEL - 0.6)); });
  // Low rock along the straight edges and the star, and higher broken rock at the corners and around the round end.
  [[[23.6, 3.2], [9.9, 3.2]], [[-23.6, 3.2], [-9.9, 3.2]], [[9.6, 3.3], [9.5, 5.4], [0.5, 10.7]], [[-9.6, 3.3], [-9.5, 5.4], [-0.5, 10.7]]].forEach((l, i) => ledge(s, l, 0.62, 0.42, 20 + i * 9));
  ledge(s, arc(24, 12.45), 0.85, 0.8, 61, { gap: 0.9 }); ledge(s, arc(20, 14.3, 0.03, PI - 0.03), 0.5, 0.3, 71, { gap: 1.1, tones: SHADE }); sheet(s, SOIL, [...arc(18, 15.1), ...arc(18, 13).reverse()], 0.04);
  for (const o of [-1, 1]) { const flip = (l) => l.map(([u, v]) => [u * o, v]); ledge(s, flip([[23.9, 3.6], [23.8, 10.8]]), 0.6, 0.95, 80 + o, { gap: 0.9 }); ledge(s, flip([[23.6, 11], [21.2, 12.6], [18.9, 16], [14.5, 17.8], [12.3, 18.2]]), 0.95, 0.85, 90 + o, { gap: 0.95 }); for (const [u, v, r, h, k] of [[23.7, 3.9, 1, 1.05, 1], [23.4, 11.2, 1.1, 1.2, 2], [20.9, 13.3, 1.2, 1, 3], [22.4, 14.2, 0.9, 0.7, 4], [18.6, 16.4, 1.3, 1.15, 5], [20.4, 16.6, 0.8, 0.6, 6], [15.6, 17.3, 1, 0.8, 7], [12.5, 18.6, 0.95, 1.15, 8], [9.9, 3.5, 0.65, 0.6, 9], [17.1, 3.2, 0.85, 0.72, 10], [12.3, 3.3, 0.7, 0.62, 11], [21, 3.3, 0.6, 0.55, 12]]) rock(s, u * o, v, r, h, k * 13 + o * 5 + 200); }
  for (let k = 0; k < 15; k++) { const w = 0.1 + (k / 14) * (PI - 0.2) + 0.06 * (hash(k, 5) - 0.5); rock(s, 12.6 * cos(w), 18 + 12.6 * sin(w), 0.65 + 0.5 * hash(k, 6), 0.7 + 0.55 * hash(k, 7), 330 + k); } rock(s, 0, 11.3, 1.25, 0.95, 371); rock(s, -1.2, 10.9, 0.8, 0.55, 372);
  // Lamps with green lids on some of the rocks.
  for (const [u, v, h] of [[17.1, 3.2, 0.72], [-17.1, 3.2, 0.72], [12.3, 3.3, 0.62], [-12.3, 3.3, 0.62], [20.9, 13.3, 1], [-20.9, 13.3, 1]]) { lathe(s, DARK, u, v, [[0.09, h - 0.05], [0.09, h + 0.09]], 7); lathe(s, LED, u, v, [[0.16, h + 0.06], [0.16, h + 0.1]], 8, true); lathe(s, "metal #3f7566", u, v, [[0.25, h + 0.1], [0.27, h + 0.13], [0.1, h + 0.17]], 10, true); }
  for (const t of [light]) { const r = [...arc(6, 12.3)]; for (let i = 1; i < r.length; i++) ridge(TAN[0], r[i - 1], r[i], 1.9, 0.8); for (const o of [-1, 1]) for (const [a, b] of [[[23.8, 3.4], [23.6, 10.8]], [[23.4, 11.2], [13, 18]], [[23.6, 3.2], [9.6, 3.2]], [[9.5, 5], [0, 10.8]]]) ridge(TAN[1], [a[0] * o, a[1]], [b[0] * o, b[1]], 1.5, 0.6); }
  // The pipes of the fountains, with their nozzles, and the jets.
  const PIPE = "metal #6d6f5c", wet = LEVEL + WATER, jet = (u, v, high, lean = [0, 0], seed = 1, wide = 1) => { const X = (t, a = 0, b = 0) => at(u + lean[0] * t + a, v + lean[1] * t + b, wet + high * (lean[0] || lean[1] ? 4 * t * (1 - t) * 1 : t)), tail = lean[0] || lean[1] ? 1 : 0.94; for (let k = 0; k < 8; k++) rod(s, "paint #e9f1f2", X((k * tail) / 8), X(((k + 1) * tail) / 8), 0.035 * wide * (1 + 0.5 * hash(k, seed)), 4); const n = tail < 1 ? 80 : 26; for (let k = 0; k < n; k++) { const t = tail < 1 ? 0.35 + 0.66 * hash(k, seed + 1) : hash(k, seed + 1), e = (tail < 1 ? 0.06 + 0.36 * hash(k, seed + 2) * (1.2 - abs(t - 0.75)) : 0.12) * wide, w = hash(k, seed + 3) * 6.28, p = X(t, e * cos(w), e * sin(w)), r = 0.025 + 0.035 * hash(k, seed + 4); up(s, "paint #f1f6f6", [[p[0] - r, p[1], p[2]], [p[0], p[1] + r, p[2] + r], [p[0] + r, p[1] - r * 0.5, p[2]]]); } sheet(s, "paint #a9b8a4", many(10, (i) => [u + (lean[0] || 0) + 0.38 * wide * cos(i * 0.628), v + (lean[1] || 0) + 0.38 * wide * sin(i * 0.628)]), WATER + 0.03, { height: () => 0 }); };
  const pipe = (line, gap = 0.24) => { path(s, PIPE, line.map(([u, v]) => at(u, v, wet + 0.09)), 0.055, 5); for (const { p } of walk(line, gap)) rod(s, DARK, at(...p, wet + 0.1), at(...p, wet + 0.26), 0.018); };
  for (const r of [1.3, 2.2, 3.1, 4, 4.9]) pipe(arc(max(8, near(r * 4)), r), 0.4); pipe(arc(26, 8.3), 0.55); pipe([[4.6, 20.6], [2.6, 23.9], [-2.6, 23.9], [-4.6, 20.6]], 0.4);
  for (const o of [-1, 1]) { pipe(many(21, (k) => { const w = 0.35 + (k / 20) * (2 * PI - 0.9); return [o * (14.3 - 1.7 * cos(w)), 9 + 1.7 * sin(w)]; }), 0.22); jet(o * 14.3, 9, 5.6, [0, 0], 501 + o, 1.25); jet(o * 5.6, 12.2, 3.4, [0, 0], 511 + o); jet(o * 3, 12.6, 1.6, [o * -1.6, 3], 521 + o); jet(o * 6.6, 11.6, 1.4, [o * 2, 2.6], 531 + o); }
  for (let k = 0; k < 9; k++) { const w = 0.25 + (k / 8) * (PI - 0.5); jet(4.9 * cos(w), 18 + 4.9 * sin(w), 1.15, [-1.5 * cos(w), -1.5 * sin(w)], 540 + k, 0.7); } jet(0, 18.4, 4.2, [0, 0], 560, 1.1);

  // ---- plants
  for (const [u, v, r, h, k, m] of [[35.4, 7, 0.95, 1.7, 1], [28.4, 14.9, 1.05, 1.9, 2], [19.3, -31.4, 1.35, 1, 4], [-21.6, -31.6, 1.2, 0.95, 5], [-32.9, -18.6, 1, 1.05, 6, HEDGE], [-33.2, -16.2, 0.8, 0.8, 7, HEDGE], [-32.6, -33, 1.3, 1.5, 8], [25.6, 4.3, 0.8, 0.9, 9, HEDGE], [-25.9, 8.4, 0.95, 1, 10, HEDGE], [-24.9, 13.8, 1.1, 1.2, 11, WILD], [-26.8, 5.4, 0.8, 0.8, 12, WILD], [-23, 16.2, 0.8, 0.9, 13, HEDGE]]) { ball(s, u, v, r, h, k, m ?? BUSH, near(200 * r)); if (r > 1 && !m) light.skin(BUSH[0], [[0.8, 0], [1, h * 0.5], [0.5, h]].map(([e, y]) => many(5, (i) => P(u + r * e * cos(i * 1.257), v + r * e * sin(i * 1.257), y)))); }
  // The clipped trees between the ramp and the lookout: many stems under one flat crown.
  { const [u, v] = [27.6, -34.3], g = L(u, v), low = 1.15, high = 2.95, GREEN = ["planting #4f7a2b", "planting #446c25", "planting #5b8733"], ring = (k, h, j) => many(16, (i) => { const w = (i / 16) * 2 * PI, q = (x) => Math.sign(x) * abs(x) ** 0.7, e = k * (0.95 + 0.1 * hash(i, j)); return at(u + 2.7 * e * q(cos(w)), v + 1.45 * e * q(sin(w)), g + h); }), rows = [ring(0.82, low, 1), ring(1, low + 0.4, 2), ring(1.02, high - 0.45, 3), ring(0.88, high, 4)];
    for (const [k, a] of [-1.9, -1.1, -0.3, 0.5, 1.3, 2].entries()) { const b = 0.5 * (hash(k, 811) - 0.5); for (const o of [-0.18, 0.2]) path(s, "dull #6e6154", [at(u + a, v + b, g), at(u + a + o * 0.6, v + b + o, g + 0.6), at(u + a + o * 1.6, v + b + o * 1.5, g + 1.5)], 0.055, 5); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 16; i++) K.away(s, GREEN[(i + j * 2) % 3], at(u, v, g + 2), rows[j][i], rows[j][(i + 1) % 16], rows[j + 1][(i + 1) % 16], rows[j + 1][i]); for (let i = 0; i < 16; i++) { up(s, GREEN[i % 2], [at(u, v, g + high + 0.05), rows[3][i], rows[3][(i + 1) % 16]]); s.tri("planting #3b5a22", ...[at(u, v, g + low + 0.1), rows[0][i], rows[0][(i + 1) % 16]]); s.tri("planting #3b5a22", ...[at(u, v, g + low + 0.1), rows[0][(i + 1) % 16], rows[0][i]]); }
    sprays(s, GREEN, 450, 0.12, 812, (k) => { const i = floor(hash(k, 813) * 16), j = floor(hash(k, 814) * 3.99), c = at(u, v, g + high + 0.05), a = rows[j], e = hash(k, 815), z = hash(k, 816); return j === 3 ? lerp(lerp(a[i], a[(i + 1) % 16], e), c, z) : lerp(lerp(a[i], a[(i + 1) % 16], e), lerp(rows[j + 1][i], rows[j + 1][(i + 1) % 16], e), z); });
    light.skin(GREEN[1], [low, high].map((h) => [[-2.6, -1.3], [2.6, -1.3], [2.6, 1.3], [-2.6, 1.3]].map(([a, b]) => at(u + a, v + b, g + h)))); }
  // A wire fence behind the back walk and the wild bushes beyond it.
  for (const [a, b] of [[[-29.5, -37.6], [29.5, -37.6]]]) { const n = 24; for (let k = 0; k <= n; k++) { const p = lerp(a, b, k / n); rod(s, "metal #9aa09b", P(...p, 0), P(...p, 1.7), 0.03, 5); if (k < n) { const q = lerp(a, b, (k + 1) / n); for (const h of [0.1, 0.5, 0.9, 1.3, 1.65]) rod(s, "metal #a9aea9", P(...p, h), P(...q, h), h > 1.6 ? 0.02 : 0.008); } } }
  for (let k = 0; k < 46; k++) { const u = -31 + (62 * (k + 0.5 * hash(k, 601))) / 46, v = -39.3 - 3.4 * hash(k, 602), r = 0.8 + 0.9 * hash(k, 603); ball(s, u, v, r, r * (1 + 0.5 * hash(k, 604)), 610 + k, k % 3 ? WILD : HEDGE, near(28 * r), L(u, v)); }

  // ---- the plinth that carries letters in the photos, left bare
  for (const [a, b] of [[[7.5, 37.5], [11.5, 35.8]], [[11.5, 35.8], [15, 32.9]]]) s.bar(WHITE, P(...a, 0.12), P(...b, 0.12), 0.75, 0.26);
  // ---- lamps with a flat arm that looks into the esplanade
  const lamp = (u, v, to, high = 4.2, tall = false) => { const l = len([u, v], to), d = [(to[0] - u) / l, (to[1] - v) / l], q = (k, h) => P(u + d[0] * k, v + d[1] * k, h); s.bar(CAP, P(u, v, 0), P(u, v, 0.09), 0.3); lathe(s, WHITE, u, v, [[0.07, 0.05], [0.055, high]], 7); s.bar(WHITE, q(-0.05, high), q(0.5, high + 0.03), 0.07); s.bar(WHITE, q(0.45, high + 0.05), q(1.05, high + 0.08), 0.26, 0.08); s.bar(LED, q(0.42, high - 0.05), q(1.1, high - 0.02), 0.34, 0.12); if (tall || v > 0) up(light, LED, [q(0.4, high), q(1.1, high), P(u + d[0] * 1.1 - d[1] * 0.35, v + d[1] * 1.1 + d[0] * 0.35, high)]); };
  for (const [u, v, far] of [[11.7, 36.7], [-5, 38.7], [-18.4, 28.9], [-31, 16], [24.3, 25.5], [40, 18.5], [43.8, 4.5], [45.2, -9.5, 1], [46, -20, 1], [46.9, -31.5, 1], [-34.6, -0.6, 1], [-37, -13.4, 1], [-41.1, -31, 1], [16.4, -36.9, 1], [-20.6, -36.9, 1]]) lamp(u, v, v < -35 ? [u, 0] : v < 0 ? [0, v] : [0, 8], v < -35 ? 3.4 : 4.2, far);
  // The taller one with a deep bowl on the lawn beside the ramp.
  { const [u, v] = [41.6, -29.5], q = (a, h, b = 0) => P(u - a, v + b, h); s.bar(CAP, q(0, 0), q(0, 0.12), 0.36); lathe(s, WHITE, u, v, [[0.085, 0.1], [0.07, 6]], 8); s.bar(WHITE, q(-0.05, 6), q(0.6, 6.02), 0.12, 0.09); s.bar(DARK, q(0.45, 5.93), q(0.75, 5.86), 0.3, 0.2); lathe(s, "metal #8d8f88", u - 0.8, v, [[0.16, 5.86], [0.34, 5.6], [0.37, 5.42]], 12); lathe(s, LED, u - 0.8, v, [[0.33, 5.44], [0.33, 5.47]], 10, true); up(light, LED, [q(0.5, 5.9, -0.3), q(1.1, 5.9, -0.3), q(1.1, 5.9, 0.3)]); }
  // The tall post with floodlights outside the railing.
  { const [u, v] = [45.4, 11.9], g = G(u, v), H = LEVEL + 9.4, X = (a, b, h) => at(u + a, v + b, h); rod(s, WHITE, X(0, 0, g - 0.2), X(0, 0, H), 0.085, 8); s.bar(WHITE, X(0, -0.9, H - 0.15), X(0, 0.9, H - 0.15), 0.08); for (const b of [-0.75, -0.25, 0.25, 0.75]) { s.bar(DARK, X(-0.08, b, H), X(-0.34, b, H - 0.14), 0.4, 0.34); s.bar(LED, X(-0.34, b, H - 0.14), X(-0.37, b, H - 0.155), 0.34, 0.28); } light.skin(WHITE, [g, H].map((y) => many(3, (i) => at(u + 0.12 * cos(i * 2.094), v + 0.12 * sin(i * 2.094), y))), { cap: false }); light.bar(LED, X(-0.3, -0.9, H - 0.1), X(-0.3, 0.9, H - 0.1), 0.35); }
  // Bollards where a path from the park comes in.
  for (const v of [2.6, 3.5, 4.4]) lathe(s, WHITE, -34.1, v, [[0.09, 0], [0.09, 0.8], [0.03, 0.88]], 8);
  // Seats of concrete along the walks.
  for (const [u, v, w] of [[-31.6, -23.5, 1.6], [42.2, -14, 1.5], [44, -27, 1.5], [10, -36.4, 0], [-10, -36.4, 0]]) { const d = [cos(w), sin(w)], q = (a, b, h) => P(u + d[0] * a - d[1] * b, v + d[1] * a + d[0] * b, h); s.bar(CREAM, q(-0.85, 0, 0.44), q(0.85, 0, 0.44), 0.45, 0.09); for (const a of [-0.6, 0.6]) s.bar(CREAM, q(a, 0, 0), q(a, 0, 0.4), 0.14, 0.36); }

  // ---- where people walk: rows of strips over everything but the pool
  { const ok = (u, v) => inside(WHOLE, u, v) && (v < 0 || inside(WHOLE, u, v + 1.6)) && !inside(POOL, u, v);
    // Along the river front they end at the wall, so nobody at its foot is lifted onto it.
    for (const { rail, wall } of FRONT) { const q = rail ?? wall; for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], l = len(a, b), o = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], m = lerp(a, b, 0.5), k = hypot(m[0] + o[0], m[1] + o[1] + 6) < hypot(m[0] - o[0], m[1] - o[1] + 6) ? 1.75 : -1.75, e = 0.25 / l; floor3(2, [e, 1 - e].map((x) => { const p = lerp(a, b, x); return [p[0] + o[0] * k, p[1] + o[1] * k, LEVEL]; })); } }
    for (const [e, k] of [[1, 0.6], [2.1, 0.25]]) floor3(2, BACK.map(([u, v]) => { const low = G(u, v - 4); return [u, v - e, low + (L(u, v) - low) * k]; }));
    for (let v = -56.4; v < 40; v += v < -30 ? 1.6 : 2.1) { let from = null; for (let u = -51; u <= 52.01; u += 0.5) { const on = u < 52 && ok(u, v); if (on && from === null) from = u; if (!on && from !== null) { const a = from + 1.4, b = u - 1.9; if (b > a) { const n = v < -30 ? max(1, near((b - a) / 5)) : 1; floor3(2, many(n + 1, (k) => { const x = a + ((b - a) * k) / n; return [x, v, L(x, v)]; })); } from = null; } } } }
  return { s, light, at: flat(-33, 20), floors };
}
