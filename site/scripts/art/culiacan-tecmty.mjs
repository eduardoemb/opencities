// The Tecnológico de Monterrey in Culiacán, for culiacan.mjs, in five models: the grounds, the student center, the covered court and the two classroom buildings that open photos show.
// Outlines, fields and aisles are from OpenStreetMap (ODbL). Everything else follows four photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), at https://www.sinaloa360.com/campus-sinaloa-del-tec-de-monterrey/.
// A camera fitted to three of them stands within 5 m of one spot, the plaza before the student center: 02 looks south along the main walk, 03 east along the classrooms and 04 northeast over the lawn.
// Banners, signs, lettering, logos and the ram are left out. Keep them so: blank panels only.
import { readFileSync } from "node:fs";
const { PI, cos, sin, min, max, abs, hypot, sqrt } = Math, MAP = JSON.parse(readFileSync(new URL("culiacan-campus.json", import.meta.url), "utf8")).tec;
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const WHITE = "paint #ebe7db", CREAM = "paint #e8dabd", TAN = "paint #d5c6a2", LINE = "paint #96a0a4", GRAY = "concrete #c3c3c0", ROOF = "concrete #c9c5ba", PANE = "glass #35414a", FRAME = "metal #c3c9ca", BLACK = "metal #26292c", BRICK = "brick #a8714f";
const LEAVES = ["planting #7c9a47", "planting #8cab53", "planting #6b8a3d"], WARM = "paint #ffd9a8", WARMER = "paint #efd2a8";
/** The level of the student center's floor, and of the plaza before it three steps lower. */
const CENTER_FLOOR = 22.95, APRON = CENTER_FLOOR - 0.54;
const PAVING = "stone #bf9f90", JOINT = "dull #94786b", CURB = "concrete #cdcac3", SLAB = "concrete #cbc6bd", LAWN = "lawn #6f9a3c", SOIL = "dull #96795c", TEAL = "paint #2ba3ad";
/** The fitted cameras of photos 02 and 03: spots given as far ahead and to the right of them. */
const from2 = (d, r) => [204.2 - 0.223 * d - 0.975 * r, 412 - 0.975 * d + 0.223 * r];

// ---------------------------------------------------------------- walls
/** A straight wall seen from outside, in rows of color from the foot up, with windows set back into it. A hole is { a, b, h0, h1, n, bars }: its sides, foot and top, how many panes wide it is and the heights of its crossbars. */
function wall(t, sd, B, rows, holes = [], { deep = 0.26, out = 0, from = 0, to = sd.l, pane = PANE, frame = FRAME, jamb = WHITE } = {}) {
  const P = (x, o, h) => sd.P(x, out + o, B + h), cuts = [...new Set([...rows.flatMap(([a, b]) => [a, b]), ...holes.flatMap((q) => [q.h0, q.h1])].map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [y0, y1] = [cuts[i], cuts[i + 1]], y = (y0 + y1) / 2, row = rows.find(([a, b]) => y > a && y < b); if (!row) continue;
    let x = from; const gaps = holes.filter((q) => y > q.h0 && y < q.h1).sort((p, q) => p.a - q.a);
    for (const e of [...gaps, { a: to, b: to }]) { const n = max(1, Math.ceil((e.a - x) / 9)); if (e.a - x > 0.01) for (let k = 0; k < n; k++) { const [p, q] = [x + ((e.a - x) * k) / n, x + ((e.a - x) * (k + 1)) / n]; t.quad(row[2], P(p, 0, y0), P(q, 0, y0), P(q, 0, y1), P(p, 0, y1)); } x = e.b; }
  }
  for (const { a, b, h0, h1, n = 1, bars = [], d = deep, skin = pane, rim = frame, side = jamb } of holes) {
    t.quad(side, P(a, 0, h0), P(b, 0, h0), P(b, -d, h0), P(a, -d, h0)); t.quad(side, P(a, -d, h1), P(b, -d, h1), P(b, 0, h1), P(a, 0, h1));
    t.quad(side, P(a, 0, h0), P(a, -d, h0), P(a, -d, h1), P(a, 0, h1)); t.quad(side, P(b, -d, h0), P(b, 0, h0), P(b, 0, h1), P(b, -d, h1));
    t.quad(skin, P(a, -d, h0), P(b, -d, h0), P(b, -d, h1), P(a, -d, h1));
    // Flat bars stand a little before the glass, each with the front that shows.
    const flat = (x0, x1, y0, y1) => { const e = -d + 0.07; t.quad(rim, P(x0, e, y0), P(x1, e, y0), P(x1, e, y1), P(x0, e, y1)); };
    if (rim) { const w = 0.035; for (let k = 0; k <= n; k++) { const x = a + ((b - a) * k) / n; flat(max(a, x - w), min(b, x + w), h0, h1); } for (const h of [h0 + w, h1 - w, ...bars]) flat(a, b, h - w, h + w); }
  }
}
/** Moves an outline inward by `d`, also around its notches. */
const shrink = (r, d) => r.map((p, i) => { const a = r.at(i - 1), b = r[(i + 1) % r.length], n = (q, s) => { const l = hypot(s[0] - q[0], s[1] - q[1]) || 1; return [-(s[1] - q[1]) / l, (s[0] - q[0]) / l]; }, [m, k] = [n(a, p), n(p, b)], c = max(0.4, 1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + ((m[0] + k[0]) * d) / c, p[1] + ((m[1] + k[1]) * d) / c]; });
/** A flat roof behind a low parapet. */
function roof(K, t, ring, top, { low = 0.7, thick = 0.25, cap = WHITE, fine = true } = {}) {
  if (!fine) return K.lid(t, ROOF, ring, top);
  const r = shrink(ring, thick), P = (p, h) => [p[0], h, -p[1]];
  K.lid(t, ROOF, r, top - low); ring.forEach((p, i) => { const j = (i + 1) % ring.length, q = ring[j]; t.quad(cap, P(p, top), P(q, top), P(r[j], top), P(r[i], top)); t.quad(cap, P(r[j], top - low), P(r[i], top - low), P(r[i], top), P(r[j], top)); });
}
/** Boxes on a roof, each turned with the building: air conditioners with a fan, or plain tanks. */
function machine(K, t, sd, x, o, h, w = 1.1, high = 1) {
  const q = (e) => [[x - w / 2, o - 0.45], [x + w / 2, o - 0.45], [x + w / 2, o + 0.45], [x - w / 2, o + 0.45]].map(([a, b]) => { const p = sd.P(a, b, h + e); return p; }), ring = (e) => { const r = q(e), size = r.reduce((n, p, i) => { const s = r[(i + 1) % 4]; return n + p[2] * s[0] - p[0] * s[2]; }, 0); return size > 0 ? r : r.reverse(); };
  t.skin("metal #b9bdbd", [ring(0.12), ring(high)], { base: true }); const c = sd.P(x, o, h + high + 0.02); t.skin("dull #3c4144", [K.round(0.34, c[1], 8, c[0], c[2]), K.round(0.34, c[1] + 0.03, 8, c[0], c[2])]);
}
const bays = (l, wide, pier, end = pier) => { const n = max(1, Math.round((l - 2 * end + pier) / wide)), w = (l - 2 * end + pier) / n; return Array.from({ length: n }, (_, k) => [end + k * w, end + (k + 1) * w - pier]); };
const outline = (K, id) => { const r = MAP.buildings[id].ring.map(K.xy); return K.ccw(K.len(r[0], r.at(-1)) < 0.01 ? r.slice(0, -1) : r); };
const nearest = (K, sides, [x, y]) => sides.reduce((b, s) => { const m = K.lerp(s.a, s.b, 0.5); return K.len(m, [x, y]) < K.len(K.lerp(b.a, b.b, 0.5), [x, y]) ? s : b; });
const lowest = (K, r) => r.reduce((a, b) => (K.ground(...a) < K.ground(...b) ? a : b));

// ---------------------------------------------------------------- the classrooms along the walk
/** Four floors of white walls. On each, a gray line runs at the window sills and a tan band over the windows. */
export function classrooms(K) {
  const s = K.shape(), light = K.shape(), r = outline(K, "w186545799"), sides = K.sidesOf(r), B = 24.55, F = 3.1, H = 13.6, FOOT = -2.2;
  const rows = [[FOOT, 0.95, WHITE]]; for (let k = 0; k < 4; k++) { const f = k * F; rows.push([f + 0.95, f + 1.05, LINE], [f + 1.05, f + 2.55, WHITE], [f + 2.55, f + F, TAN], [f + F, k < 3 ? f + F + 0.95 : H, WHITE]); }
  // Photo 03 shows the part that stands forward on the north side: a glazed entrance, a blank floor over it and two floors of windows between blank ends.
  const door = nearest(K, sides, [249.3, 393.2]), west = nearest(K, sides, [210.5, 393.5]);
  for (const sd of sides) {
    const holes = [], add = (f, a, b, n) => holes.push({ a, b, h0: f * F + 1.05, h1: f * F + 2.55, n, bars: [f * F + 2.08] });
    if (sd === door) { holes.push({ a: 2.4, b: sd.l - 2.4, h0: 0.02, h1: 2.55, n: 7, bars: [2.05], skin: "glass #8fa3ab" }); for (const f of [2, 3]) add(f, 2.4, sd.l - 2.4, 9); }
    else if (sd !== west && sd.l > 6) for (const [a, b] of bays(sd.l, 7.1, 0.9, 0.5)) for (let f = 0; f < 4; f++) add(f, a, b, max(2, Math.round((b - a) / 0.95)));
    wall(s, sd, B, rows, holes);
    if (sd === door) for (const x of [-0.75, 0.75]) s.bar("metal #d6dadb", sd.P(sd.l / 2 + x * 0.12, -0.12, B + 0.75), sd.P(sd.l / 2 + x * 0.12, -0.12, B + 1.5), 0.04);
    light.quad(WHITE, sd.P(0, 0, B + FOOT), sd.P(sd.l, 0, B + FOOT), sd.P(sd.l, 0, B + H), sd.P(0, 0, B + H));
    if (holes.length) for (const f of sd === door ? [0, 2, 3] : [0, 1, 2, 3]) light.quad("paint #4a555b", ...[[0.6, 1.05], [sd.l - 0.6, 1.05], [sd.l - 0.6, 2.55], [0.6, 2.55]].map(([x, h]) => sd.P(x, 0.07, B + f * F + h)));
  }
  roof(K, s, r, B + H); roof(K, light, r, B + H, { fine: false });
  // A set-back floor of machines over the middle, where the satellites read about 2 m more than over the wings.
  const top = K.ccw([[237.5, 381.9], [238.7, 389.4], [255.6, 386.6], [254.2, 378.9]]); for (const t of [s, light]) t.skin(WHITE, [0, 2.7].map((h) => top.map(([x, y]) => [x, B + H - 0.7 + h, -y])));
  const south = sides.reduce((a, b) => (b.l > 20 && b.n[1] < 0 ? b : a)); for (let k = 0; k < 9; k++) machine(K, s, south, 2.6 + k * 2.4, -5.2 - (k % 2) * 2.4, B + H - 0.7, 1.15, 0.95);
  for (const x of [4, 9.5]) { const p = K.lerp([262, 384], [266, 383.4], x / 10); s.skin("dull #3a3d40", [K.round(0.75, B + H - 0.7, 10, p[0], -p[1]), K.round(0.75, B + H + 0.7, 10, p[0], -p[1]), K.round(0.3, B + H + 0.95, 10, p[0], -p[1])]); }
  // A paved step before the entrance.
  const step = [[1.4, 0.02], [door.l - 1.4, 0.02], [door.l - 1.4, 2.2], [1.4, 2.2]].map(([x, o]) => door.P(x, o, 0)); s.skin(SLAB, [-1.2, 0.02].map((h) => { const q = step.map((p) => [p[0], B + h, p[2]]); return q.reverse(); }));
  return { s, light, at: lowest(K, r) };
}

// ---------------------------------------------------------------- the classrooms at the end of the main walk
/** Three floors with ribbons of dark windows between cream panels, on a brick foot. The wing to the north has a white blank panel in a steel frame. */
export function southHall(K) {
  const s = K.shape(), light = K.shape(), r = outline(K, "w186545805"), sides = K.sidesOf(r), B = 24.7, H = 12.4, FOOT = -1.2, W = [[1.15, 2.4], [4.75, 6.05], [8.4, 9.8]], wing = nearest(K, sides, [171.6, 342.3]);
  const rows = [[FOOT, 1.15, BRICK], [1.15, 2.4, CREAM], [2.4, 4.75, CREAM], [4.75, 6.05, WHITE], [6.05, 8.4, CREAM], [8.4, 9.8, WHITE], [9.8, H, GRAY]], front = [[FOOT, 2.7, WHITE], [2.7, 3.4, TAN], [3.4, 6, WHITE], [6, 8.3, CREAM], [8.3, 9.9, WHITE], [9.9, H, GRAY]];
  for (const sd of sides) {
    const holes = [];
    if (sd === wing) { holes.push({ a: 0.6, b: 7.6, h0: 8.35, h1: 9.8, n: 5, d: 0.7, skin: "glass #23292d", rim: BLACK }, { a: 0.6, b: 7.6, h0: 4.75, h1: 5.95, n: 5, d: 0.5, rim: BLACK }); }
    else if (sd.l > 5) for (const [h0, h1] of W) for (const [a, b] of bays(sd.l, 7.2, 0.45, 0.35)) holes.push({ a, b, h0, h1, n: max(2, Math.round((b - a) / 1.4)), rim: BLACK });
    wall(s, sd, B, sd === wing ? front : rows, holes, { jamb: CREAM });
    light.quad(sd === wing ? WHITE : CREAM, sd.P(0, 0, B + FOOT), sd.P(sd.l, 0, B + FOOT), sd.P(sd.l, 0, B + H - 2.6), sd.P(0, 0, B + H - 2.6)); light.quad(GRAY, sd.P(0, 0, B + H - 2.6), sd.P(sd.l, 0, B + H - 2.6), sd.P(sd.l, 0, B + H), sd.P(0, 0, B + H));
    if (sd.l > 5) for (const [h0, h1] of sd === wing ? W.slice(1) : W) light.quad("paint #3a4247", ...[[0.4, h0], [sd === wing ? 7.6 : sd.l - 0.4, h0], [sd === wing ? 7.6 : sd.l - 0.4, h1], [0.4, h1]].map(([x, h]) => sd.P(x, 0.07, B + h)));
    if (sd.l < 5) continue;
    // Joints between the panels, and thin lines along the parapet.
    if (sd !== wing) for (const [a] of bays(sd.l, 3.6, 0.225, 0.35).slice(1)) for (const [h0, h1] of [[2.4, 4.75], [6.05, 8.4]]) s.quad("dull #b3a688", ...[[a - 0.14, h0], [a - 0.1, h0], [a - 0.1, h1], [a - 0.14, h1]].map(([x, h]) => sd.P(x, 0.012, B + h)));
    for (const h of [10.5, 11.2, 11.9]) s.quad("dull #a5a6a4", ...[[0, h], [sd.l, h], [sd.l, h + 0.05], [0, h + 0.05]].map(([x, y]) => sd.P(x, 0.012, B + y)));
  }
  // The steel frame with its blank white panel, and the masts on the roof above it.
  const P = (x, o, h) => wing.P(x, o, B + h), STEEL = "metal #4a3330"; for (const x of [7.8, 12.85]) s.bar(STEEL, P(x, 0.35, -0.6), P(x, 0.35, 11), 0.2); for (const h of [6.7, 10.9]) s.bar(STEEL, P(7.7, 0.35, h), P(12.95, 0.35, h), 0.18);
  for (const t of [s, light]) t.skin("paint #eef0ef", [6.8, 10.8].map((h) => [P(7.9, 0.45, h), P(7.9, 0.3, h), P(12.75, 0.3, h), P(12.75, 0.45, h)].reverse()), { base: true });
  for (const [x, h] of [[7.8, 15.2], [12.9, 13.6]]) { s.bar(STEEL, P(x, 0.1, 10.9), P(x, 0.1, h), 0.12); for (const e of [-0.9, 0.9]) s.bar(STEEL, P(x, 0.1, h - 0.6), P(x + e, 0.1, h), 0.05); }
  roof(K, s, r, B + H, { cap: GRAY }); roof(K, light, r, B + H, { fine: false });
  const long = sides.reduce((a, b) => (b.l > a.l ? b : a)); for (let k = 0; k < 7; k++) machine(K, s, long, 3.5 + k * 3.1, -5.4 - (k % 2) * 2.3, B + H - 0.7, 1.2, 1);
  return { s, light, at: lowest(K, r) };
}

// ---------------------------------------------------------------- the student center
const CENTER = CENTER_FLOOR, DISC = 13;
const entrance = (K, sides = K.sidesOf(outline(K, "w584077533"))) => { return nearest(K, sides, [190, 423.4]); };
/** A plain cream hall. Its upper wall stands forward over the lower one, and a wide glass front is set back in the middle of the side toward the plaza. */
export function studentCenter(K) {
  const s = K.shape(), light = K.shape(), r = outline(K, "w584077533"), sides = K.sidesOf(r), B = CENTER, LOW = 6, H = 9.5, front = entrance(K, sides), IN = 1.35, base = shrink(r, IN), FOOT = -3.2, mid = front.l / 2;
  for (const t of [s, light]) for (const sd of sides) wall(t, sd, B, [[LOW, H - 0.12, WARM], [H - 0.12, H, "stone #cdbf9f"]]);
  for (const t of [s, light]) { const P = (p, h) => [p[0], B + h, -p[1]]; r.forEach((p, i) => { const j = (i + 1) % r.length; t.quad(WARMER, P(base[i], LOW), P(base[j], LOW), P(r[j], LOW), P(r[i], LOW)); }); }
  for (const [i, sd] of K.sidesOf(base).entries()) {
    const holes = [], black = { rim: BLACK }, l = sd.l, m = l / 2, rows = [[FOOT, 0.12, WARMER], [0.12, LOW, WARM]];
    if (sides[i] === front) holes.push({ a: m - 5.05, b: m + 5.05, h0: 0, h1: 4.05, d: 1.15, n: 1, rim: null, skin: "glass #2e393d", side: WARM });
    // The gymnasium's band of sliding windows in black frames, which photos show from inside, and the glazed doors of the studios.
    else if (sd.n[1] > 0.7) for (const [a, b] of [[4, 13], [14, 23], [24, 33]]) holes.push({ a, b, h0: 1.5, h1: 2.9, n: 9, ...black });
    else if (sd.n[1] < -0.7) for (const [a, b] of [[4, 9.5], [16, 21.5], [28, 33.5]]) holes.push({ a, b, h0: 0.05, h1: 3, n: 4, bars: [2.3], ...black });
    else holes.push({ a: 8, b: 17, h0: 1.5, h1: 2.9, n: 9, ...black });
    wall(s, sd, B, rows, holes, { jamb: WARM });
    light.quad(WARM, sd.P(0, 0, B + FOOT), sd.P(l, 0, B + FOOT), sd.P(l, 0, B + LOW), sd.P(0, 0, B + LOW)); if (sides[i] === front) light.quad("paint #353f43", ...[[m - 5, 0], [m + 5, 0], [m + 5, 4], [m - 5, 4]].map(([x, h]) => sd.P(x, 0.08, B + h)));
    if (sides[i] !== front) continue;
    // Doors under a bar at 2.8 m, side panes, and a row of glass over them.
    const P = (x, o, h) => sd.P(m + x, o - 1.15, B + h), bar = (x0, x1, h0, h1, w = 0.09, o = 0.06) => s.bar(BLACK, P(x0, o, h0), P(x1, o, h1), w);
    for (const x of [-5, -4.3, -0.02, 4.3, 5]) bar(x, x, 0, 3.8); for (const h of [0.05, 2.8, 3.8]) bar(-5.05, 5.05, h, h, h > 3 ? 0.14 : 0.1); for (const x of [-2.4, -1.25, 1.25, 2.4]) bar(x, x, 0, 2.8, 0.04); for (const x of [-2.6, -0.9, 0.9, 2.6]) bar(x, x, 2.8, 3.8, 0.04);
    for (const x of [-1.42, -1.08, 1.08, 1.42]) s.bar("metal #dfe2e2", P(x, 0.16, 0.9), P(x, 0.16, 1.55), 0.045); for (const x of [-1.25, 1.25]) s.bar("metal #dfe2e2", P(x - 0.3, 0.16, 1.2), P(x + 0.3, 0.16, 1.2), 0.05, 0.09);
    s.quad("lamp #ffe9c4", P(-4.8, 0.02, 3.9), P(4.8, 0.02, 3.9), P(4.8, 0.02, 4), P(-4.8, 0.02, 4));
    // A dark plaque without writing, and small lights in the ceiling over the walk.
    s.quad("stone #57544f", ...[[-9.2, 1.95], [-8.2, 1.95], [-8.2, 2.7], [-9.2, 2.7]].map(([x, h]) => sd.P(m + x, 0.03, B + h))); for (const x of [-15, -9, -3, 3, 9, 15]) { const p = sd.P(m + x, IN * 0.6, B + LOW - 0.03); s.box("lamp #fff0d4", p[0], p[2], 0.24, 0.24, p[1], p[1] + 0.05); }
  }
  // The blank panel where the banner hangs.
  for (const t of [s, light]) t.quad("paint #7d9a9c", ...[[mid - 7.1, LOW + 0.1], [mid + 7.1, LOW + 0.1], [mid + 7.1, H - 0.08], [mid - 7.1, H - 0.08]].map(([x, h]) => front.P(x, 0.05, B + h)));
  roof(K, s, r, B + H, { cap: "stone #cdbf9f", low: 0.8 }); roof(K, light, r, B + H, { fine: false });
  const hall = shrink(r, 9); for (const t of [s, light]) t.skin(WARMER, [-0.8, 1.2].map((h) => hall.map(([x, y]) => [x, B + H + h, -y]))); for (let k = 0; k < 10; k++) machine(K, s, front, 4 + k * 3.3, -5 - (k % 3) * 0.8, B + H - 0.8, 1.4, 1.1);
  return { s, light, at: lowest(K, r) };
}

// ---------------------------------------------------------------- the covered court
/** A low vault of sheet metal on round white columns, with steel arches under it. People walk in between the columns. */
export function coveredCourt(K) {
  const s = K.shape(), light = K.shape(), [S, E, N, W] = [[327.1, 399.3], [350.3, 443.1], [306.8, 466.2], [283.5, 422.4]], U = K.len(W, N), V = K.len(W, S), f = K.frame(W, N), side = (f.p(0, 1, 0)[0] - W[0]) * (S[0] - W[0]) + (-f.p(0, 1, 0)[2] - W[1]) * (S[1] - W[1]) > 0 ? 1 : -1, EAVE = 25.3, RISE = 2.1, DEEP = 1.25;
  const flat = (u, v) => { const p = f.p(u, v * side, 0); return [p[0], -p[2]]; }, X = (u, v, h) => { const [x, y] = flat(u, v); return [x, h, -y]; }, top = (v) => EAVE + 4 * RISE * (v / V) * (1 - v / V), G = (u, v, h = 0) => X(u, v, K.ground(...flat(u, v)) + h);
  const STEEL = "metal #cdb6a2", COLUMN = "paint #e7eae8", SKIN = "metal #e4e7e6", UNDER = "metal #c9c2b8", face = (t, m, want, ...q) => { const n = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])); t.quad(m, ...(n[1] * want >= 0 ? q : [...q].reverse())); };
  for (const [t, n, m] of [[s, 16, 10], [light, 6, 1]]) for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const O = 1.1, vs = [j, j + 1].map((k) => -O + ((V + 2 * O) * k) / n), us = [i, i + 1].map((k) => -O + ((U + 2 * O) * k) / m), q = [[us[0], vs[0]], [us[1], vs[0]], [us[1], vs[1]], [us[0], vs[1]]]; face(t, SKIN, 1, ...q.map(([u, v]) => X(u, v, top(v)))); face(t, UNDER, -1, ...q.map(([u, v]) => X(u, v, top(v) - 0.12))); }
  // Edges of the sheets, and raised seams that catch the light.
  for (const v of [-1.1, V + 1.1]) s.bar(SKIN, X(-1.1, v, top(v) - 0.1), X(U + 1.1, v, top(v) - 0.1), 0.14, 0.3); for (const u of [-1.1, U + 1.1]) for (let j = 0; j < 16; j++) { const [a, b] = [j, j + 1].map((k) => -1.1 + ((V + 2.2) * k) / 16); s.bar(SKIN, X(u, a, top(a) - 0.08), X(u, b, top(b) - 0.08), 0.12, 0.26); }
  for (let k = 1; k < 25; k++) for (let j = 0; j < 8; j++) { const u = (U * k) / 25, [a, b] = [j, j + 1].map((q) => (V * q) / 8), P = (v, e) => X(u + e, v, top(v) + 0.04); s.quad("metal #cfd3d3", ...[P(a, -0.05), P(a, 0.05), P(b, 0.05), P(b, -0.05)].reverse()); }
  const cols = Array.from({ length: 6 }, (_, k) => 0.4 + ((U - 0.8) * k) / 5), truss = (t, A, C, n, w = 0.09) => { for (let k = 0; k < n; k++) { const [a, b] = [k / n, (k + 1) / n], m = (a + b) / 2; t.bar(STEEL, A(a), A(b), w); t.bar(STEEL, C(a), C(b), w); t.bar(STEEL, C(a), A(m), w * 0.7); t.bar(STEEL, A(m), C(b), w * 0.7); } };
  for (const u of cols) truss(s, (x) => X(u, x * V, top(x * V) - 0.2), (x) => X(u, x * V, top(x * V) - 0.2 - DEEP * (0.75 + x * (1 - x))), 22);
  for (const v of [0.35, V / 3, (2 * V) / 3, V - 0.35]) truss(s, (x) => X(x * U, v, top(v) - 0.22), (x) => X(x * U, v, top(v) - 0.22 - DEEP * 0.75), 26, 0.08);
  for (let k = 1; k < 12; k++) if (k % 4) { const v = (V * k) / 12; s.bar(STEEL, X(0, v, top(v) - 0.17), X(U, v, top(v) - 0.17), 0.08, 0.1); }
  const post = (u, v) => { const g = G(u, v), h = top(v) - 0.3; for (const [t, n] of [[s, 12], [light, 4]]) t.skin(COLUMN, [K.round(0.34, g[1] - 0.2, n, g[0], g[2]), K.round(0.34, h - (t === s ? 1 : 0), n, g[0], g[2])]); s.box("concrete #bdbbb4", g[0], g[2], 1, 1, g[1] - 0.2, g[1] + 0.12); s.bar("metal #dfe3e1", [g[0], h - 1, g[2]], [g[0], h, g[2]], 0.4); };
  for (const u of cols) for (const v of [0.35, V - 0.35]) post(u, v); for (const u of [cols[0], cols[5]]) for (const v of [V / 3, (2 * V) / 3]) post(u, v);
  // Two courts for basketball on pale concrete.
  const ring = (a, b, c, d) => [flat(a, b), flat(c, b), flat(c, d), flat(a, d)], lay = (q, m, h) => K.pave(s, K.ccw(q), m, h), W2 = "paint #f1f0ea", line = (a, b, c, d, w = 0.08) => { const p = K.strip(flat(a, b), flat(c, d), w); lay(p, W2, 0.115); };
  for (const t of [s, light]) K.pave(t, K.ccw(ring(-0.6, -0.6, U + 0.6, V + 0.6)), "concrete #c8c6c1", 0.07);
  for (const u of [U * 0.27, U * 0.73]) {
    const [a, b, c, d] = [u - 7.5, V / 2 - 14, u + 7.5, V / 2 + 14]; lay(ring(a, b, c, d), "paint #aeb7bd", 0.09); line(a, b, c, b); line(a, d, c, d); line(a, b, a, d); line(c, b, c, d); line(a, V / 2, c, V / 2);
    for (let k = 0; k < 16; k++) { const q = (j) => [u + 1.8 * cos((j * PI) / 8), V / 2 + 1.8 * sin((j * PI) / 8)]; line(...q(k), ...q(k + 1)); }
    for (const e of [-1, 1]) { const v = V / 2 + e * 14, key = v - e * 5.8; lay(ring(u - 2.45, min(v, key), u + 2.45, max(v, key)), "paint #8d3f3a", 0.1); line(u - 2.45, key, u + 2.45, key); for (const w of [-2.45, 2.45]) line(u + w, v, u + w, key);
      for (let k = 0; k < 10; k++) { const q = (j) => [u + 6.6 * cos((j * PI) / 10), v - e * (1.5 + 6.6 * sin((j * PI) / 10))]; line(...q(k), ...q(k + 1)); }
      s.bar("metal #dcdfde", G(u, v + e * 1.1), G(u, v + e * 1.1, 3.5), 0.18); s.bar("metal #dcdfde", G(u, v + e * 1.1, 3.4), G(u, v - e * 1.1, 3.4), 0.12); s.bar("paint #f3f3ef", G(u - 0.9, v - e * 1.2, 3.45), G(u + 0.9, v - e * 1.2, 3.45), 0.05, 1.05);
      const c0 = G(u, v - e * 1.55, 3.05); K.round(0.23, c0[1], 8, c0[0], c0[2]).forEach((p, i, o) => s.bar("metal #c8552d", p, o[(i + 1) % 8], 0.03)); }
  }
  // The low wire fence between the columns, open at three places, and the salmon hut near the western corner.
  const fence = (a, b) => { const n = max(1, Math.round(K.len(flat(...a), flat(...b)) / 2.4)); for (let k = 0; k <= n; k++) { const [u, v] = K.lerp(a, b, k / n); s.bar("metal #8c9296", G(u, v), G(u, v, 1.5), 0.06); if (k < n) { const [p, q] = K.lerp(a, b, (k + 1) / n); for (const h of [0.15, 0.6, 1.05, 1.5]) s.bar("metal #8c9296", G(u, v, h), G(p, q, h), 0.035); } } };
  for (const v of [-0.2, V + 0.2]) for (const [a, b] of [[3, U / 2 - 2], [U / 2 + 2, U - 3]]) fence([a, v], [b, v]); for (const [a, b] of [[3, V / 2 - 2], [V / 2 + 2, V - 3]]) fence([U + 0.2, a], [U + 0.2, b]);
  const hut = [[1.6, 3.2], [6.2, 3.2], [6.2, 6.4], [1.6, 6.4]], g = max(...hut.map(([u, v]) => G(u, v)[1])), HUT = "paint #d9745a", rise = (h) => K.ccw(hut.map(([u, v]) => flat(u, v))).map(([x, y]) => [x, h, -y]); for (const t of [s, light]) t.skin(HUT, [rise(g - 0.8), rise(g + 3)]);
  for (const [u, v, a, b] of [[3.2, 3.14, 0.9, 0.1], [1.54, 4.8, 0.1, 0.9]]) s.skin("metal #6f665f", [0.95, 2.15].map((h) => K.ccw([[u - a / 2, v - b / 2], [u + a / 2, v - b / 2], [u + a / 2, v + b / 2], [u - a / 2, v + b / 2]].map(([p, q]) => flat(p, q))).map(([x, y]) => [x, g + h, -y])), { base: true });
  // Lamps under the arches.
  for (const u of cols.slice(1, 5)) for (const v of [V / 4, V / 2, (3 * V) / 4]) { const p = X(u, v, top(v) - 2); s.box("metal #7d8386", p[0], p[2], 0.6, 0.6, p[1], p[1] + 0.25); s.box("lamp #fff4dc", p[0], p[2], 0.5, 0.5, p[1] - 0.06, p[1]); }
  return { s, light, at: N };
}

// ---------------------------------------------------------------- plants and furniture
function garden(K, s, light) {
  s.normals ??= new Map(); const up = (p, h = 0) => [p[0], K.ground(...p) + h, -p[1]], add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
  /** A leaf that shows from both sides: its light falls as if it faced `n`. */
  const leaf = (m, a, b, c, n = [0, 1, 0]) => { const l = hypot(...n) || 1, d = n.map((v) => v / l), e = K.cross(K.sub(b, a), K.sub(c, a)), o = e[0] * d[0] + e[1] * d[1] + e[2] * d[2] >= 0 ? [a, b, c] : [a, c, b]; s.tri(m, ...o); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...d, ...d, ...d); };
  /** The same with a light of its own at each corner, so neighbors share it and the crown looks full. */
  const round3 = (m, q, ns) => { const e = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])), d = ns.map((n) => { const l = hypot(...n) || 1; return n.map((v) => v / l); }), o = e[0] * d[0][0] + e[1] * d[0][1] + e[2] * d[0][2] >= 0 ? [0, 1, 2] : [0, 2, 1]; s.tri(m, ...o.map((i) => q[i])); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...o.flatMap((i) => d[i])); };
  const rod = (m, a, b, r0, r1, n = 5) => { const d = K.sub(b, a), l = hypot(...d) || 1, e = d.map((v) => v / l), q = K.cross(e, abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), Q = hypot(...q), u = q.map((v) => v / Q), w = K.cross(u, e), at = (p, r, k) => add(add(p, u, r * cos((k / n) * 2 * PI)), w, r * sin((k / n) * 2 * PI)); for (let k = 0; k < n; k++) s.quad(m, at(a, r0, k), at(b, r1, k), at(b, r1, k + 1), at(a, r0, k + 1)); };
  /** A feathered palm leaf that arches out: `el` is how steeply it leaves the crown. */
  const feather = (tones, c, w, len, el, fall, wide, n, k) => { const at = (x) => { const o = len * x; return [c[0] + cos(w) * o * cos(el), c[1] + o * sin(el) - fall * x * x, c[2] + sin(w) * o * cos(el)]; }, q = [-sin(w), 0, cos(w)]; for (let i = 0; i < n; i++) { const a = at(0.06 + (0.9 * i) / n), b = at(0.06 + (0.9 * (i + 1.1)) / n), l = wide * sin(PI * min(1, 0.24 + (0.78 * i) / n)) ** 0.7, m = tones[(k + (i % 2)) % tones.length]; for (const e of [-1, 1]) { const tip = add(add(b, q, e * l), [cos(w) * l * 0.4, -l * (0.35 + 0.3 * hash(k, i)), sin(w) * l * 0.4]); leaf(m, a, b, tip, [q[0] * e * 0.5, 1, q[2] * e * 0.5]); } } };
  const farPalm = (p, high, r, m) => { const c = up(p, high), q = K.round(r, c[1] - 0.8, 4, p[0], -p[1]); light.skin("dull #a39a8c", [K.round(0.25, up(p)[1], 3, p[0], -p[1]), K.round(0.2, c[1], 3, p[0], -p[1])], { cap: false }); q.forEach((v, i) => light.tri(m, [c[0], c[1] + 0.8, c[2]], v, q[(i + 1) % 4])); };
  const lathe = (m, p, list, n = 7) => s.skin(m, list.map(([r, h]) => K.round(r, up(p)[1] + h, n, p[0], -p[1])));
  return {
    up, leaf, rod, lathe,
    /** A royal palm: a gray ringed trunk with a dark foot, a green shaft and a full crown. */
    royal(p, high, seed) {
      const b = up(p), cut = high - 1.8, c = up(p, high - 0.1); s.skin("dull #4b4640", [K.round(0.36, b[1] - 0.1, 8, b[0], b[2]), K.round(0.27, b[1] + 0.5, 8, b[0], b[2]), K.round(0.24, b[1] + 2.1, 8, b[0], b[2])], { cap: false }); s.skin("dull #aaa297", [[0.245, 2.1], [0.26, high * 0.5], [0.19, cut]].map(([r, h]) => K.round(r, b[1] + h, 8, b[0], b[2])), { cap: false });
      for (let h = 2.9; h < cut - 0.4; h += 1.4) s.skin("dull #8b8379", [K.round(0.262, b[1] + h, 8, b[0], b[2]), K.round(0.262, b[1] + h + 0.06, 8, b[0], b[2])], { cap: false }); s.skin("dull #7d9a48", [[0.2, cut], [0.23, cut + 0.5], [0.1, high]].map(([r, h]) => K.round(r, b[1] + h, 7, b[0], b[2])), { cap: false });
      for (let k = 0; k < 17; k++) { const t = k / 16; feather(["dull #56823a", "dull #678f41", "dull #456d33"], c, k * 2.399 + seed, 3.5 + 0.6 * hash(seed, k), 1.25 - 1.1 * t, 1.9 + 1.7 * t, 0.8, 12, k); } farPalm(p, high, 2.8, "dull #5a823c");
    },
    /** A coconut palm: a thin leaning trunk and long yellowish leaves that hang. */
    coconut(p, high, seed) {
      const w = seed * 2.1, b = up(p), at = (x) => [b[0] + cos(w) * 1.5 * x * x, b[1] + high * x, b[2] + sin(w) * 1.5 * x * x]; for (let k = 0; k < 5; k++) rod("dull #94836d", at(k / 5), at((k + 1) / 5), k ? 0.19 - 0.012 * k : 0.27, 0.178 - 0.012 * k, 6); const c = at(1); for (let k = 0; k < 18; k++) { const t = k / 17; feather(["dull #8aa045", "dull #718f3d", "dull #a3ab52"], c, k * 2.399 + seed, 3.7 + 0.8 * hash(seed, k), 1.2 - 1.5 * t, 2.4 + 1.2 * t, 0.62, 9, k); } for (let k = 0; k < 5; k++) { const q = add(c, [cos(k * 1.3) * 0.3, -0.35, sin(k * 1.3) * 0.3]); s.skin("dull #8d8b3d", [[0.05, -0.16], [0.15, 0], [0.04, 0.16]].map(([r, h]) => K.round(r, q[1] + h, 5, q[0], q[2]))); } farPalm([b[0] + cos(w), -(b[2] + sin(w))], high, 2.9, "dull #86984a");
    },
    /** A triangle palm: a short trunk and stiff gray-green leaves in three ranks. */
    triangle(p, high, seed) { const c = up(p, high * 0.34); lathe("dull #5f5247", p, [[0.24, -0.1], [0.19, 0.3], [0.2, high * 0.3], [0.13, high * 0.36]]); for (let k = 0; k < 15; k++) feather(["dull #93a184", "dull #7f9271", "dull #a5ae90"], c, seed + (k % 3) * 2.094 + (hash(k, seed) - 0.5) * 0.35, high * (0.8 + 0.18 * hash(seed, k)), 1.32 - 0.05 * k, 1.3 + 0.16 * k, 0.55, 9, k); farPalm(p, high * 0.7, 1.9, "dull #8a9a78"); },
    /** A shade tree of several thin stems that lean apart from one foot, under small clumps of leaves with gaps between them. `bare` from 0 to 1 takes its leaves away and shows arching branches instead. `sprays` is how many loose leaves break up the edge of each clump. */
    tree(p, high, r, seed, { bare = 0, tones = LEAVES, bark = "dull #9a8874", sprays = 6 } = {}) {
      const b = up(p), X = (u, v, h) => [b[0] + u, b[1] + h, b[2] - v], stems = 3 + Math.floor(hash(seed, 3) * 2) + (bare ? 1 : 0), thick = 0.085 + high * 0.011, w0 = hash(seed, 4) * 6.28; lathe(bark, p, [[thick * 2.4, -0.15], [thick * 1.7, 0.25], [thick * 1.1, 0.8]], 6);
      const tuft = (c, k, n, size) => { for (let i = 0; i < n; i++) { const w = hash(seed + i, k + 50) * 6.28, y = 1.5 * hash(seed + i, k + 60) - 0.55, z = sqrt(1 - min(1, abs(y)) ** 2), d = [z * cos(w), y, z * sin(w)], o = add(c, d, size * (0.92 + 0.3 * hash(seed + i, k + 70))), a = hash(seed + i, k + 90) * 6.28, l = 0.24 + 0.24 * hash(seed + i, k + 80), f = [cos(a) * l, 0.6 * l * (hash(i, k + 100) - 0.5), sin(a) * l], g = [-sin(a) * l * 0.55, l * (0.5 * hash(i, k + 120) - 0.45), cos(a) * l * 0.55], q = [add(o, f), add(o, g), add(o, f, -1), add(o, g, -1)], n1 = [d[0], d[1] * 0.8 + 0.5, d[2]]; round3(tones[(i + k) % 3], q.slice(0, 3), [n1, n1, n1]); round3(tones[(i + k) % 3], [q[0], q[2], q[3]], [n1, n1, n1]); } };
      for (let k = 0; k < stems; k++) {
        const w = w0 + (k / stems) * 6.28 + 0.6 * hash(seed, k), e = r * (bare ? 0.8 : 0.55) * (0.8 + 0.4 * hash(seed, k + 9)), top = high * (0.74 + 0.14 * hash(seed, k + 5)), knee = X(cos(w) * e * 0.34, sin(w) * e * 0.34, top * 0.52), end = X(cos(w) * e, sin(w) * e, top); rod(bark, X(cos(w) * thick * 0.7, sin(w) * thick * 0.7, 0.3), knee, thick, thick * 0.66, 5); rod(bark, knee, end, thick * 0.66, thick * 0.2, 5);
        if (!bare) { for (const e2 of [-0.8, 0.8]) rod(bark, K.lerp(knee, end, 0.3), X(cos(w + e2) * r * 0.62, sin(w + e2) * r * 0.62, high * 0.62), thick * 0.34, 0.03, 3); continue; }
        for (let j = 0; j < 5; j++) {
          const z = w + (j - 2) * 0.5, l = r * (0.42 + 0.2 * hash(k, j + seed)), a = K.lerp(knee, end, 0.2 + 0.2 * j), m = add(a, [cos(z) * l * 0.5, l * 0.42, -sin(z) * l * 0.5]), tip = add(a, [cos(z) * l * 1.15, l * 0.55, -sin(z) * l * 1.15]); rod(bark, a, m, thick * 0.32, thick * 0.2, 3); rod(bark, m, tip, thick * 0.2, 0.012, 3);
          for (let i = 0; i < 9; i++) { const c = K.lerp(i % 2 ? m : a, tip, 0.15 + 0.09 * i), v = z + (i % 2 ? 1 : -1) * (0.35 + 0.6 * hash(i, j + k)), L = 0.7 + 0.9 * hash(j, i + k), o = add(c, [cos(v) * L, L * (0.55 * hash(i + 3, j) - 0.05), -sin(v) * L]); leaf(bark, add(c, [0, 0.022, 0]), add(c, [0, -0.022, 0]), o, [0, 0.6, 1]); if (hash(seed + i, j * 7 + k) > bare) tuft(o, i + j * 9 + k * 50, 5, 0.42); }
        }
      }
      if (!bare) {
        const list = [[0, 0, 0.87, 0.34]]; for (const [m, d, h, q, o] of [[4, 0.44, 0.79, 0.34, 0.4], [7, 0.78, 0.6, 0.3, 0]]) for (let k = 0; k < m; k++) { const w = w0 + o + ((k + 0.5 * hash(seed, k + m)) / m) * 6.28, e = d * (0.88 + 0.26 * hash(seed, k + 20 + m)); if (hash(seed, k + 60 + m) > 0.1) list.push([e * cos(w), e * sin(w), h + 0.15 * (hash(seed, k + 30 + m) - 0.5), q * (0.85 + 0.35 * hash(seed, k + 40 + m))]); }
        list.forEach(([u, v, h, q], j) => {
          const c = X(u * r, v * r, h * high), n = 6, Q = q * r, m = tones[(j + Math.floor(seed)) % 3], put = (...d) => round3(m, d.map((x) => add(c, x, Q)), d.map((x) => { const l = hypot(...x) || 1, f = [u, h - 0.45, -v], F = hypot(...f) || 1; return x.map((y, i) => (0.72 * y) / l + (0.4 * f[i]) / F + (i === 1 ? 0.12 : 0)); }));
          const grid = [[0.62, -0.5], [1, 0], [0.62, 0.52]].map(([e, y], i) => Array.from({ length: n }, (_, k) => { const w = ((k + i * 0.5) / n) * 6.28 + j, o = 1 + 0.6 * (hash(seed + k * 3 + i * 17, j) - 0.5); return [e * o * cos(w), y * o, e * o * sin(w)]; }));
          for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; put([0, -0.5, 0], grid[0][k], grid[0][k2]); put([0, 0.82, 0], grid[2][k], grid[2][k2]); for (let i = 0; i < 2; i++) { put(grid[i][k], grid[i][k2], grid[i + 1][k]); put(grid[i][k2], grid[i + 1][k2], grid[i + 1][k]); } }
          tuft(c, j, sprays, Q);
        });
      }
      if (bare < 0.6) light.skin(tones[0], [[r * 0.95, 0.5], [r * 0.5, 0.92]].map(([e, h]) => K.round(e, b[1] + high * h, 4, b[0], b[2])));
    },
    /** A clipped hedge along a line. */
    hedge(a, b, wide = 0.9, high = 0.8) { const n = max(1, Math.round(K.len(a, b) / 1.2)); for (let k = 0; k < n; k++) { const p = K.lerp(a, b, k / n), q = K.lerp(a, b, (k + 1) / n), h = high * (0.92 + 0.16 * hash(k, a[0])); s.bar(k % 2 ? "planting #5f8a35" : "planting #6f9a3c", up(p, h / 2), up(q, h / 2), wide, h); } },
    /** Leaves like swords, at the foot of a wall. */
    swords(p, n = 9, h = 1) { for (let k = 0; k < n; k++) { const w = k * 2.4 + p[0], b = up([p[0] + cos(w) * 0.3 * hash(k, p[1]), p[1] + sin(w) * 0.3 * hash(k, p[0])]), H = h * (0.7 + 0.5 * hash(k, p[0])); leaf(k % 3 ? "planting #3f5f3a" : "planting #5a7a45", add(b, [sin(w) * 0.06, 0, cos(w) * 0.06]), add(b, [-sin(w) * 0.06, 0, -cos(w) * 0.06]), add(b, [cos(w) * 0.2, H, -sin(w) * 0.2]), [cos(w), 0.5, -sin(w)]); } },
    /** A brown pot with a small bush. */
    pot(p, seed) { lathe("paint #7c4a35", p, [[0.26, 0], [0.38, 0.5], [0.4, 0.62]], 10); const c = up(p, 1.15); for (let k = 0; k < 26; k++) { const w = k * 2.4 + seed, y = 1.6 * hash(k, seed) - 0.7, e = 0.55 * sqrt(max(0.05, 1 - y * y)), o = add(c, [cos(w) * e, y * 0.5, sin(w) * e]), z = 0.2; leaf(k % 2 ? "planting #6c8f3d" : "planting #547a33", o, add(o, [cos(w) * z, z * 0.8, sin(w) * z]), add(o, [-sin(w) * z, z * 0.3, cos(w) * z]), [cos(w), 0.8, sin(w)]); } },
    /** The campus lamp: a black post on a small plate, with one white globe, 3.55 m high as measured. */
    lamp(p) { const c = up(p, 3.3); s.box(BLACK, p[0], -p[1], 0.36, 0.36, up(p)[1] - 0.05, up(p)[1] + 0.07); rod(BLACK, up(p), up(p, 2.95), 0.065, 0.055, 8); rod(BLACK, up(p, 2.6), up(p, 3.08), 0.085, 0.085, 8); s.skin("lamp #fffaf0", [[0.1, -0.24], [0.21, -0.15], [0.26, 0], [0.21, 0.15], [0.09, 0.24]].map(([r, h]) => K.round(r, c[1] + h, 9, c[0], c[2])), { base: true }); },
    /** A picnic table of white boards on bent dark tubes, with its two benches. */
    table(p, turn, wood = "paint #d9d6ce", tube = "metal #4c4643") { const a = (turn * PI) / 180, X = (u, v, h) => up(p, 0).map((q, i) => q + [u * cos(a) - v * sin(a), h, -(u * sin(a) + v * cos(a))][i]); for (const v of [-0.25, 0, 0.25]) s.bar(wood, X(-0.92, v, 0.76), X(0.92, v, 0.76), 0.235, 0.05); for (const v of [-0.78, 0.78]) s.bar(wood, X(-0.92, v, 0.45), X(0.92, v, 0.45), 0.28, 0.05); for (const u of [-0.6, 0.6]) { s.bar(tube, X(u, -0.8, 0.41), X(u, -0.45, 0.06), 0.05); s.bar(tube, X(u, 0.8, 0.41), X(u, 0.45, 0.06), 0.05); s.bar(tube, X(u, -0.45, 0.06), X(u, 0.45, 0.06), 0.05); for (const v of [-0.3, 0.3]) s.bar(tube, X(u, v, 0.06), X(u, v * 0.7, 0.73), 0.05); } },
    /** A turquoise table for the café under a faceted umbrella. */
    parasol(p, seed) { this.table(p, seed * 47, TEAL, TEAL); s.bar("metal #dfe3e2", up(p, 0.7), up(p, 2.6), 0.05); const c = up(p, 2.62), R = 1.35, rim = K.round(R, c[1] - 0.52, 8, c[0], c[2]), low = K.round(R, c[1] - 0.68, 8, c[0], c[2]); rim.forEach((q, i) => { const j = (i + 1) % 8, m = i % 2 ? "paint #27b3bd" : "paint #1f98a6"; s.tri(m, c, q, rim[j]); s.tri(m, c, rim[j], q); s.quad(m, low[i], low[j], rim[j], q); s.quad(m, q, rim[j], low[j], low[i]); }); },
  };
}

// ---------------------------------------------------------------- the grounds
export function campus(K) {
  const s = K.shape(), light = K.shape(), both = [s, light], c = MAP, D = garden(K, s, light), open = (r) => (K.len(r[0], r.at(-1)) < 0.01 ? r.slice(0, -1) : r), lay = (ring, m, h, ts = both) => { for (const t of ts) K.pave(t, K.ccw(ring), m, h); };
  /** A straight walk of square pavers between pale curbs. */
  const walk = (a, b, half, { m = PAVING, h = 0.08, grid = 0, curb = CURB, ends = 0 } = {}) => {
    const l = K.len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (t, o) => [a[0] + u[0] * t - u[1] * o, a[1] + u[1] * t + u[0] * o], box = (t0, t1, o0, o1) => [at(t0, o0), at(t1, o0), at(t1, o1), at(t0, o1)];
    lay(box(-ends, l + ends, -half, half), m, h); if (curb) for (const e of [-1, 1]) lay(box(0, l, e * half, e * (half + 0.2)), curb, h + 0.05, [s]);
    if (grid) { for (let t = grid; t < l; t += grid) lay(box(t - 0.018, t + 0.018, -half, half), JOINT, h + 0.012, [s]); const n = Math.round((2 * half) / grid); for (let k = 1; k < n; k++) { const o = -half + (2 * half * k) / n; lay(box(0, l, o - 0.018, o + 0.018), JOINT, h + 0.012, [s]); } }
    return { l, at, box };
  };
  const wire = (line, high, { gap = 3, rails = [0.05, 0.5, 1], m = "metal #8b9194", w = 0.05 } = {}) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], n = max(1, Math.round(K.len(a, b) / gap)); for (let k = 0; k <= n; k++) { const p = K.lerp(a, b, k / n); if (k < n || i === line.length - 2) s.bar(m, D.up(p), D.up(p, high), w * 1.3); if (k < n) for (const h of rails) s.bar(m, D.up(p, high * h), D.up(K.lerp(a, b, (k + 1) / n), high * h), w); } } };

  // ---- what the map has: service roads, fields and the walk beside the car park
  K.layCampus(s, K.shape(), "tec", { walk: "stone #bfa79a", half: 1.7 });
  for (const f of Object.values(c.fields)) if (f.kind !== "tennis") { K.court(s, open(f.ring), f.kind); const r = K.ccw(open(f.ring.map(K.xy))), m = K.midOf(r), P = (p) => [p[0], K.ground(...p) + 0.2, -p[1]]; r.forEach((p, i) => light.tri(f.kind === "soccer" ? "plain #548f40" : "plain #6a9148", P(m), P(p), P(r[(i + 1) % r.length]))); }
  for (const f of Object.values(c.fields)) if (f.kind === "baseball") { const r = open(f.ring.map(K.xy)), m = K.midOf(r); if (r.length > 8) for (const k of [2, Math.floor(r.length / 2)]) K.mast(s, light, r[k], m, 16, "metal #a8acae"); }
  // The car park between the map's three aisles.
  { const lot = [[166, 205], [178, 184], [230, 72], [290, 92], [252, 170], [262, 190]], ways = c.service.map((l) => l.map(K.xy)).filter((l) => K.holds(K.midOf(l), lot)), o = K.carPark({ lot: lot.map(K.back), ways: ways.map((l) => ({ aisle: true, line: l.map(K.back) })), building: c.buildings.w186545819.ring }, { cars: 0.45, trees: 9 }); K.merge(s, o.s); lay(lot, "concrete #77777a", 0.07, [light]); }

  // ---- lawns
  lay([[214, 407.5], [280, 400], [280, 421], [205, 460], [196, 446], [216, 441]], LAWN, 0.03); lay([[212, 400.6], [243, 395], [256, 393], [270, 391], [271.5, 404], [212, 408]], LAWN, 0.035);
  lay([[199.5, 402], [208.7, 401], [207, 387], [203, 366], [193.5, 366]], LAWN, 0.035); lay([[146, 402], [190.5, 398], [181, 356], [179.5, 346], [146, 349]], LAWN, 0.035);
  // Bare soil in the shade of the grove.
  lay([[204.5, 399], [208.7, 398], [207.5, 386], [203.6, 384]], SOIL, 0.05, [s]);

  // ---- the plaza before the student center, with its half-round steps
  const front = entrance(K), mid = front.l / 2, F = (x, o) => front.flat(mid + x, o), plaza = [F(-20, -1.4), F(-20, 9), F(-14.5, 14.4), F(-8.5, 16.5), F(-3.5, 19), F(-3.5, 25), F(8, 25), F(14, 19.5), F(19.5, 15), F(19.5, -1.4)]; lay([F(-13, 14), F(-13, 27), F(19.5, 27), F(19.5, 13)], LAWN, 0.035); lay([[200.6, 408.6], [212.5, 407], [212, 400], [199, 401]], LAWN, 0.035); lay(plaza, "stone #b0917f", 0.06);
  { const ring = K.ccw(plaza), joint = (P, from, to, w) => { let run = null; for (let q = from; q <= to + 1.05; q += 1.05) { const on = q <= to && K.holds(P(q, 0), ring); if (on) run ??= q; else if (run !== null) { if (q - 1.05 > run) { const ring = K.ccw([P(run, 0), P(q - 1.05, 0), P(q - 1.05, w), P(run, w)]); lay(ring, JOINT, 0.072, [s]); K.lid(s, JOINT, ring, APRON + 0.012); } run = null; } } };
    for (let k = -18; k <= 18; k++) joint((q, w) => F(k * 1.05 + w, q), 1, 25, 0.04); for (let o = 6; o < 25; o += 1.05) joint((q, w) => F(q, o + w), -19, 19, 0.04); }
  const PAVING_FLAT = "stone #b0917f", banks = [], level = (p) => max(K.ground(...p) + 0.06, APRON), D2 = garden({ ...K, ground: (x, y) => max(K.ground(x, y), APRON) }, s, light);
  const arc = (r, n) => Array.from({ length: n + 1 }, (_, i) => F(r * cos((i / n) * PI), 0.4 + r * sin((i / n) * PI))), disc = (t, r, n, h, m) => { const q = K.ccw([F(r, -1.4), ...arc(r, n), F(-r, -1.4)]); t.skin(m, [h - 0.17, h].map((y) => q.map(([x, y2]) => [x, CENTER + y, -y2]))); };
  for (let k = 2; k >= 0; k--) { disc(s, DISC + 0.5 * k, 40, -0.18 * k, "stone #9b8172"); disc(s, DISC + 0.5 * k - 0.07, 40, -0.18 * k + 0.012, "stone #c3a596"); } disc(light, DISC + 0.4, 8, 0, "stone #bf9f90");
  // The paving before the steps is level, as in photo 01. The map's ground falls 2.5 m there, so a grass bank takes up the rest.
  for (const t of both) K.lid(t, PAVING_FLAT, K.ccw(plaza), APRON); {
    const edge = [F(-8.5, 16.5), F(-3.5, 19), F(-3.5, 25), F(8, 25), F(14, 19.5), F(19.5, 15), F(19.5, -1.4)], out = [F(-14, 22), F(-12, 24), F(-9, 32), F(12, 34), F(22, 27), F(28.5, 19), F(29, -1.4)], n = [2, 3, 5, 5, 4, 7], pts = edge.slice(1).flatMap((q, k) => Array.from({ length: n[k] }, (_, m) => [K.lerp(edge[k], q, m / n[k]), K.lerp(out[k], out[k + 1], m / n[k])])).concat([[edge.at(-1), out.at(-1)], [edge.at(-1), F(27, -7)], [edge.at(-1), F(21.5, -10)]]);
    const S = [0, 0.3, 0.62, 1], at = ([a, b], m) => { const p = K.lerp(a, b, S[m]), g = K.ground(...p) + 0.045, w = S[m]; return [p[0], max(g, g + (APRON - g) * (1 - w * w * (3 - 2 * w)) - (m ? 0 : 0.02)), -p[1]]; };
    for (let k = 0; k + 1 < pts.length; k++) for (let m = 0; m < 3; m++) { const q = [at(pts[k], m), at(pts[k], m + 1), at(pts[k + 1], m + 1), at(pts[k + 1], m)]; if (q.every((v) => v[1] < K.ground(v[0], -v[2]) + 0.06)) continue; const up = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0]))[1] >= 0; s.quad(LAWN, ...(up ? q : [...q].reverse())); }
    for (let k = 0; k + 1 < pts.length; k += 4) { const q = [at(pts[k], 0), at(pts[k], 3), at(pts[Math.min(pts.length - 1, k + 4)], 3), at(pts[Math.min(pts.length - 1, k + 4)], 0)], up = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0]))[1] >= 0; light.quad("plain #6f9a3c", ...(up ? q : [...q].reverse())); }
    for (let k = 1; k + 1 < pts.length; k += 2) banks.push({ width: 3.4, line: [0, 1, 2, 3].map((m) => at(pts[k], m)).map(([x, h, z]) => [x, -z, h]) });
  }
  lay([[201.4, 407.4], [204.4, 408.2], [204.4, 412.8], [200.6, 413]], PAVING, 0.075);
  // Beds with a yellow curb on both sides of the steps, with a triangle palm at the southern one.
  for (const [a, b] of [[-19.4, -15.2], [15.2, 19.4]]) { const r = [F(a, 1.2), F(b, 1.2), F(b, 4.2), F(a, 6.4)]; { K.lid(s, LAWN, K.ccw(r), a < 0 ? CENTER + 0.3 : APRON + 0.26); } const line = a < 0 ? [F(a, 1.2), F(a, 6.4), F(b, 4.2), F(b, 1.2)] : [F(b, 1.2), F(b, 4.2), F(a, 6.4), F(a, 1.2)]; for (let i = 0; i < 3; i++) { const H = a < 0 ? CENTER + 0.12 : APRON + 0.13; s.bar("paint #e8b51f", [line[i][0], H, -line[i][1]], [line[i + 1][0], H, -line[i + 1][1]], 0.18, 0.36); } }
  lay([F(-22.5, -3), F(-20, -3), F(-20, 7), F(-24, 9)], LAWN, 0.16); s.bar("paint #e8b51f", D.up(F(-20, 7), 0.1), D.up(F(-24, 9), 0.1), 0.18, 0.26);
  D.triangle(F(-17.4, 3), 4.6, 0.6); D.triangle(F(-21.4, 2), 5.4, 1.7); D2.triangle(F(17.8, 3), 5.2, 2.4); for (const x of [-6.3, 6.3]) potAt(F(x, 1.6), CENTER, x);
  function potAt(p, h, seed) { s.skin("paint #7c4a35", [[0.26, 0], [0.38, 0.5], [0.4, 0.62]].map(([r, y]) => K.round(r, h + 0.02 + y, 10, p[0], -p[1]))); for (let k = 0; k < 26; k++) { const w = k * 2.4 + seed, y = 1.6 * hash(k, seed) - 0.7, e = 0.5 * sqrt(max(0.05, 1 - y * y)), o = [p[0] + cos(w) * e, h + 1.15 + y * 0.45, -p[1] + sin(w) * e], z = 0.2, q = (a, b, d) => [o[0] + a, o[1] + b, o[2] + d]; D.leaf(k % 2 ? "planting #6c8f3d" : "planting #547a33", o, q(cos(w) * z, z * 0.8, sin(w) * z), q(-sin(w) * z, z * 0.3, cos(w) * z), [cos(w), 0.8, sin(w)]); } }

  // ---- photo 02: the wide main walk to the south, between the grove and the palms
  const main = walk([198.2, 409], [186.2, 354], 3.7, { grid: 0.95 }); walk([186.2, 355], [190.4, 327], 3, { ends: 1 }); walk([188, 329], [207.6, 325.4], 2.6, { ends: 1 }); walk([206, 327], [203.8, 289.6], 2, { ends: 1 }); walk([205, 290], [184, 286.6], 2, { ends: 1 }); walk([184.6, 288], [181.4, 243], 1.8, { ends: 1 }); walk([181, 244.4], [217, 235.4], 1.8, { ends: 1 });
  for (const [d, r] of [[5, 2], [28, 1.4], [40, 0.9], [52, 0.6]]) D.lamp(from2(d, r)); for (const p of [[195, 331.4], [200.6, 312], [201, 296], [187.4, 270], [186, 254]]) D.lamp(p);
  [[11.4, -5.2, 8.6, 4.4], [19.5, -7.6, 9.4, 4.8], [31, -6.4, 9, 4.6], [27, -1.7, 7.6, 3.4], [39, -8.5, 8.6, 4.3], [38, -3, 8, 3.6]].forEach(([d, r, h, w], i) => D.tree(from2(d, r), h, w, i * 5 + 2, { bark: "dull #a08468", sprays: 9 }));
  for (let y = 388; y < 399.5; y += 0.9) { const p = K.lerp([209.3, 386.6], [211.6, 400.3], (y - 386.6) / 13.7); D.swords([p[0] - 0.7, p[1]], 10, 1.1); }
  [[13, 12.6, 9.2], [27.6, 14.6, 10.4], [28.4, 15.8, 9.6], [36, 17.4, 10], [43, 20.6, 9.4], [66, 10.2, 8.4], [64, 12.8, 9.2]].forEach(([d, r, h], i) => D.coconut(from2(d, r), h, i + 0.7)); [[42, 13.4, 5.6], [44, 11.2, 5.2], [54, 12.2, 5.4], [58, 10.6, 4.6], [62, 9.6, 4.2]].forEach(([d, r, h], i) => D.triangle(from2(d, r), h, i * 1.3));
  for (const [a, b] of [[[46, 10], [46, 15]], [[52, 10], [60, 10]], [[42, 15], [42, 20]]]) D.hedge(from2(...a), from2(...b)); for (const [d, r] of [[57, 8.7], [64, 8.9], [55, 0.4], [61, 0.2]]) D.pot(from2(d, r), d);
  // Big trees around the western lawn, where the satellites read a ring of crowns about 5 m high.
  [[156, 392, 8.4, 4.4], [166, 391, 8, 4.2], [177, 390, 7.4, 3.8], [154.6, 380, 8.6, 4.4], [155.4, 368, 8.2, 4.3], [156, 356.5, 8.8, 4.6], [166.6, 354.6, 8.2, 4.2]].forEach(([x, y, h, w], i) => D.tree([x, y], h, w, i * 3 + 31, { sprays: 3 }));

  // ---- the café: turquoise tables under umbrellas on pale concrete, beside its low hall
  const cafe = [[195, 339.5], [246, 329.5], [250, 349], [200, 361]]; lay(cafe, SLAB, 0.07); cafe.forEach((p, i) => { const q = cafe[(i + 1) % 4]; if (i !== 1) for (let k = 0; k < 4; k++) if ((k + i) % 4) s.bar(CURB, D.up(K.lerp(p, q, k / 4), 0.12), D.up(K.lerp(p, q, (k + 1) / 4), 0.12), 0.2, 0.3); });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if ((i * 3 + j) % 7 !== 5) { const p = K.lerp(K.lerp(cafe[0], cafe[1], (i + 0.6) / 6.4), K.lerp(cafe[3], cafe[2], (i + 0.6) / 6.4), (j + 0.6) / 3.2); D.parasol([p[0] + hash(i, j) - 0.5, p[1] + hash(j, i) - 0.5], i * 3 + j); }
  [[204, 363.6, 7.6, 3.8], [216, 362, 8, 4], [229, 359, 7.4, 3.8], [242, 355.6, 7.8, 3.9]].forEach(([x, y, h, w], i) => D.tree([x, y], h, w, i * 7 + 60, { sprays: 4 })); for (const p of [[198, 344], [222, 335.6], [240, 352]]) D.lamp(p); walk([236, 353], [246, 366], 1.6); walk([188.8, 352], [201, 349.6], 1.8);

  // ---- photo 03: the walk along the classrooms, with round pads, tables, lamps and wide trees
  const east = walk([203.6, 410.4], [336, 393], 2.1, { grid: 0.58 }), E = (t, o) => east.at(t, o), pad = (t, o, r) => { const q = Array.from({ length: 24 }, (_, i) => { const p = E(t, o); return [p[0] + r * cos((i * PI) / 12), p[1] + r * sin((i * PI) / 12)]; }); lay(q, SLAB, 0.05, [s]); };
  for (const t of [11, 23, 35, 47, 59]) pad(t, 2.2, 3.3); for (const t of [18, 31, 43, 55, 70, 86, 102, 118]) D.lamp(E(t, 2.8)); for (const t of [11.6, 18.4, 25.2, 32, 39, 46]) { D.table(E(t, -1.55), -7.5); } for (const [x, y, w] of [[228.6, 399.6, 20], [236, 398.4, -12], [262, 393.4, 5]]) D.table([x, y], w);
  [[5.5, 8.8, 5, 0.86], [10.4, 9.4, 5.8, 0.93], [17.6, 9.8, 6, 0.9], [25, 9.2, 5, 0.75], [33, 9, 4.6, 0], [41.5, 8.6, 4.5, 0], [50, 9, 4.7, 0], [59, 8.4, 4.4, 0], [68, 8.6, 4.4, 0]].forEach(([t, h, w, bare], i) => D.tree(E(t, -3.7), h, w, i * 4 + 90, { bare, bark: "dull #8d7f73", sprays: i < 7 ? 7 : 3 }));
  for (const t of [84, 97, 110]) D.tree(E(t, 4.6), 6.6, 3.2, t, { tones: ["planting #9aa544", "planting #aab04d", "planting #87983c"], sprays: 4 }); { const p = E(27, 2.9); D.lathe("metal #2f3335", p, [[0.24, 0], [0.27, 0.8], [0.27, 0.86]], 10); }
  wire([E(127, -7), E(127, -2.4)], 2.2, { m: "paint #e9ece9", rails: [0.05, 0.35, 0.67, 1], gap: 1.5 }); wire([E(127, 2.4), E(127, 5)], 2.2, { m: "paint #e9ece9", rails: [0.05, 0.35, 0.67, 1], gap: 1.5 });

  // ---- photo 04: royal palms along the lawn, the fence of the field and the yellow goal for American football
  [[-2, 9.6], [-1, 9.4], [0, 11.9], [1, 11.6], [2, 9.2], [3, 11], [4, 9.8], [5, 10.6]].forEach(([k, h]) => D.royal([232 + 7.9 * k, 427 - 1.33 * k], h, k + 3)); walk([206, 434.2], [277, 422.2], 0.8, { m: SLAB, curb: null, h: 0.06 }); for (const p of [[226, 431.4], [252, 427]]) D.lamp(p);
  wire([[200.6, 464.6], [279, 423.8]], 3.6, { rails: [0.03, 0.33, 0.66, 1] }); wire([[200.6, 464.6], [208, 479]], 3.6, { rails: [0.03, 0.33, 0.66, 1] });
  { const a = [206.5, 466.7], b = [279.8, 428.5], l = K.len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = K.lerp(a, b, 0.5), P = (t, o, h) => { const g = K.ground(...m); return [m[0] + u[0] * t - u[1] * o, g + h, -(m[1] + u[1] * t + u[0] * o)]; }, Y = "paint #e3a21c"; s.bar(Y, P(0, -1.6, -0.2), P(0, -1.6, 2.2), 0.18); s.bar(Y, P(0, -1.6, 2.2), P(0, 0, 3.05), 0.16); for (const t of both) { t.bar(Y, P(-3.55, 0, 3.05), P(3.55, 0, 3.05), 0.13); for (const e of [-3.55, 3.55]) t.bar(Y, P(e, 0, 3.05), P(e, 0, 13.6), 0.1); } }
  // The open courts behind the roof: pale concrete with a brick-red edge, and white masts.
  { const r = K.ccw(open(c.fields.w193020639.ring.map(K.xy))), m = K.midOf(r), big = r.map((p) => K.lerp(m, p, 1.16)); lay(big, "paint #a8483d", 0.05); lay(r, "concrete #cfd0d2", 0.075); const W = "paint #f3f2ec", at = (a, b) => { const p = K.lerp(r[0], r[1], a), q = K.lerp(r[3], r[2], a); return K.lerp(p, q, b); }, line = (a, b, d, e) => lay(K.strip(at(a, b), at(d, e), 0.09), W, 0.095, [s]);
    for (const o of [0.25, 0.75]) { const x = 0.145, y = 0.33; for (const e of [-x, x]) line(o + e, 0.5 - y, o + e, 0.5 + y); for (const e of [-y, y]) line(o - x, 0.5 + e, o + x, 0.5 + e); for (const e of [-0.11, 0.11]) line(o + e, 0.5 - y, o + e, 0.5 + y); for (const e of [-0.17, 0.17]) line(o - 0.11, 0.5 + e, o + 0.11, 0.5 + e); line(o, 0.33, o, 0.67); const [p, q] = [at(o - 0.17, 0.5), at(o + 0.17, 0.5)]; for (const e of [p, q]) s.bar(BLACK, D.up(e), D.up(e, 1.1), 0.09); s.bar("paint #eceae4", D.up(p, 1), D.up(q, 1), 0.05, 0.08); for (const h of [0.25, 0.5, 0.75]) s.bar("metal #33383b", D.up(p, h), D.up(q, h), 0.02); }
    wire([...big, big[0]].map((p) => K.lerp(m, p, 1.02)), 2.6, { gap: 3.6 }); for (const p of big) K.mast(s, light, K.lerp(m, p, 1.05), m, 11, "paint #e4e6e4"); }

  // ---- floors that hold whoever climbs the steps
  const L = (x0, x1, o, h) => [F(x0, o), F(x1, o)].map((p) => [...p, h]), rim = (r, h) => arc(r, 12).map((p) => [...p, h]);
  return { s, light, at: [514, 396], floors: [{ width: 4.6, line: L(-12.4, 12.4, 1.1, CENTER) }, { width: 3.4, line: L(-11.2, 11.2, 5, CENTER) }, { width: 3.2, line: L(-9, 9, 8, CENTER) }, { width: 2.4, line: L(-6, 6, 10.6, CENTER) }, { width: 2, line: rim(DISC + 0.3, CENTER - 0.3) },
    ...[[-10, 18.4, 1], [-10, 18.4, 3.8], [-10, 18.4, 6.6], [-10, 18.4, 9.4], [-10, 18.4, 12.2], [-10, 18, 14], [-7, 14.5, 16.8], [-2.4, 12, 19.6], [-2.4, 9, 22.4], [-2.4, 7, 24]].map(([a, b, o]) => ({ width: 3, line: Array.from({ length: 9 }, (_, i) => { const p = F(a + ((b - a) * i) / 8, o); return [...p, level(p)]; }) })), ...banks] };
}
