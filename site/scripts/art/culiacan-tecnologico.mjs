// The Tecnológico de Culiacán, for culiacan.mjs: its grounds in three parts, its front and its halls.
// Outlines, roads, walks, the canal and the fields are from OpenStreetMap (ODbL). Where it is green, and the color of each roof, is read from Copernicus Sentinel-2. Heights follow Google Open Buildings 2.5D Temporal (2023, CC BY 4.0) and the map's own floors.
// Four aerial photos of La Lomita by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), at https://www.sinaloa360.com/la-lomita/, show the gymnasium and the corner of Bátiz and Obregón from far away. No open photo shows the halls, so their fronts are typical ones for such schools.
// The school's own map has no open license. Nothing here is traced or placed from it. Lettering, the logo and the horse statue are left out. Keep them so.
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
const { PI, cos, sin, min, max, abs, hypot, sqrt, floor, ceil, round: near } = Math, MAP = JSON.parse(readFileSync(new URL("culiacan-tecnologico.json", import.meta.url), "utf8"));
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const WHITE = "paint #ece7da", SHADE = "paint #e2dccb", BLUE = "paint #2f4a78", BEAM = "concrete #cfcabd", FLOOR = "concrete #c6c0b2", FOOT = "concrete #b3ac9d", PANE = "glass #46545a", SLAT = "metal #cdd3d2", RAIL = "metal #3f5a86", DOOR = "paint #4c6488", LIT = "lamp #fff1d6", DARK = "metal #2b2e31";
const RED = "paint #b0604b", DEEP = "paint #96513f", BRIGHT = "paint #bd5a42", PALE = "paint #e6e6e0", DULL = "concrete #a5a293";
const SOIL = "dull #ad9674", LAWN = "lawn #7d9350", ASPHALT = "dull #6d6b69", WALK = "concrete #c4bdae", CURB = "concrete #d0ccc1", PAINTED = "paint #e9e6da", YELLOW = "paint #d3aa3c", TRACK = "dull #c49f78", CONCRETE = "concrete #b9b3a5", LEAVES = ["planting #6f9142", "planting #7fa04c", "planting #5f8239"], BARK = "dull #8d7b67";

// ---------------------------------------------------------------- shared
const same = (p, q) => hypot(p[0] - q[0], p[1] - q[1]) < 0.02;
const ringOf = (K, id) => { const r = K.ccw(MAP.buildings[id].ring.map(K.xy)); return r.filter((p, i) => { const a = r.at(i - 1), b = r[(i + 1) % r.length]; return abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 0.02 * hypot(b[0] - a[0], b[1] - a[1]); }); };
const lowest = (K, r) => r.reduce((a, b) => (K.ground(...a) < K.ground(...b) ? a : b)), highest = (K, r) => max(...r.map((p) => K.ground(...p)));
/** The lowest spot from which everything lies within 485 m: a model can't reach farther than 500. */
const spot = (K, marks) => { const list = marks.concat(marks.flatMap((a) => marks.filter((_, i) => i % 5 === 0).map((b) => K.lerp(a, b, 0.5)))).filter((p) => marks.every((q) => hypot(p[0] - q[0], p[1] - q[1]) < 485)); return lowest(K, list); };
const latlon = (K, [x, y]) => [K.LAT + y / K.KY, K.LON + x / K.KX].map((v) => near(v * 1e7) / 1e7);
/** How far a spot is from a line. */
const apart = (p, line) => { let m = Infinity; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], v = [b[0] - a[0], b[1] - a[1]], t = max(0, min(1, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2 || 1))); m = min(m, hypot(p[0] - a[0] - t * v[0], p[1] - a[1] - t * v[1])); } return m; };
/** A line moved sideways, to the left for a positive `d`, with its corners mitered. */
const beside = (line, d) => line.map((p, i) => { const n = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, a = i ? n(line[i - 1], p) : n(p, line[1]), b = i + 1 < line.length ? n(p, line[i + 1]) : a, c = max(0.5, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + ((a[0] + b[0]) * d) / c, p[1] + ((a[1] + b[1]) * d) / c]; });
/** Paving along a line. */
const ribbon = (K, t, line, half, m, h) => { const L = beside(line, half), R = beside(line, -half); for (let i = 0; i + 1 < line.length; i++) K.pave(t, K.ccw([R[i], R[i + 1], L[i + 1], L[i]]), m, h); };
/** The spots along a line, `step` meters apart, each with the direction there. */
const along = (line, step, from = 0) => { const out = []; let next = from, past = 0; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); while (next <= past + l && l > 0) { const t = (next - past) / l; out.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s: next }); next += step; } past += l; } return out; };
const up = (K, p, h = 0) => [p[0], K.ground(...p) + h, -p[1]];

/** A straight wall seen from outside, in rows of color from the foot up, with windows set back into it. A hole is { a, b, h0, h1, n, bars, slats, skin }. `slats` are the blades of a louvered window. */
function wall(t, sd, B, rows, holes = [], { jamb = SHADE, out = 0 } = {}) {
  const P = (x, o, h) => sd.P(x, out + o, B + h), cuts = [...new Set([...rows.flatMap(([a, b]) => [a, b]), ...holes.flatMap((q) => [q.h0, q.h1])].map((v) => near(v * 1000) / 1000))].sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [y0, y1] = [cuts[i], cuts[i + 1]], y = (y0 + y1) / 2, row = rows.find(([a, b]) => y > a && y < b); if (!row) continue;
    let x = 0; for (const e of [...holes.filter((q) => y > q.h0 && y < q.h1).sort((p, q) => p.a - q.a), { a: sd.l, b: sd.l }]) { if (e.a - x > 0.01) t.quad(row[2], P(x, 0, y0), P(e.a, 0, y0), P(e.a, 0, y1), P(x, 0, y1)); x = e.b; }
  }
  for (const { a, b, h0, h1, n = 1, bars = [], slats = 0, d = 0.2, skin = PANE, rim = SLAT } of holes) {
    t.quad(jamb, P(a, 0, h0), P(b, 0, h0), P(b, -d, h0), P(a, -d, h0)); t.quad(jamb, P(a, -d, h1), P(b, -d, h1), P(b, 0, h1), P(a, 0, h1)); t.quad(jamb, P(a, 0, h0), P(a, -d, h0), P(a, -d, h1), P(a, 0, h1)); t.quad(jamb, P(b, -d, h0), P(b, 0, h0), P(b, 0, h1), P(b, -d, h1));
    t.quad(skin, P(a, -d, h0), P(b, -d, h0), P(b, -d, h1), P(a, -d, h1)); if (!rim) continue;
    const flat = (x0, x1, y0, y1, e = 0.06) => t.quad(rim, P(x0, e - d, y0), P(x1, e - d, y0), P(x1, e - d, y1), P(x0, e - d, y1)), w = 0.03;
    for (let k = 0; k <= n; k++) { const x = a + ((b - a) * k) / n; flat(max(a, x - w), min(b, x + w), h0, h1, 0.09); } for (const h of [h0 + w, h1 - w, ...bars]) flat(a, b, h - w, h + w);
    for (let k = 0; k < slats; k++) { const y = h0 + ((h1 - h0) * (k + 0.35)) / slats, e = ((h1 - h0) / slats) * 0.42; t.quad("glass #a9bcbf", P(a, 0.075 - d, y), P(b, 0.075 - d, y), P(b, 0.02 - d, y + e), P(a, 0.02 - d, y + e)); }
  }
}
const sheet = (t, sd, m, x0, x1, y0, y1, o = 0.03) => t.quad(m, sd.P(x0, o, y0), sd.P(x1, o, y0), sd.P(x1, o, y1), sd.P(x0, o, y1));
/** Moves an outline inward by `d`, also around its notches. A negative `d` moves it outward. */
const shrink = (r, d) => r.map((p, i) => { const n = (q, s) => { const l = hypot(s[0] - q[0], s[1] - q[1]) || 1; return [-(s[1] - q[1]) / l, (s[0] - q[0]) / l]; }, [m, k] = [n(r.at(i - 1), p), n(p, r[(i + 1) % r.length])], c = max(0.4, 1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + ((m[0] + k[0]) * d) / c, p[1] + ((m[1] + k[1]) * d) / c]; });
/** A flat slab with its edge, seen from above and below. */
function plate(K, t, ring, top, h0, h1, edge) { K.lid(t, top, ring, h1); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; t.quad(edge, [p[0], h0, -p[1]], [q[0], h0, -q[1]], [q[0], h1, -q[1]], [p[0], h1, -p[1]]); }); for (const f of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const q = f.map((i) => ring[i]), r = K.area(q) > 0 ? [...q].reverse() : q; t.tri(edge, ...r.map(([a, b]) => [a, h0, -b])); } }
/** A flat roof behind a low parapet. */
function parapet(K, t, ring, top, color, cap = WHITE, low = 0.55, thick = 0.2) { const r = shrink(ring, thick), P = (p, h) => [p[0], h, -p[1]]; K.lid(t, color, r, top - low); ring.forEach((p, i) => { const j = (i + 1) % ring.length; t.quad(cap, P(p, top), P(ring[j], top), P(r[j], top), P(r[i], top)); t.quad(cap, P(r[j], top - low), P(r[i], top - low), P(r[i], top), P(r[j], top)); }); }
/** Roofs look lighter up close than from afar, so their paint is darker there. */
const deeper = (m) => { const [k, h] = m.split(" "); return m === PALE ? m : `${k} #${[1, 3, 5].map((i) => near(parseInt(h.slice(i, i + 2), 16) * 0.84).toString(16).padStart(2, "0")).join("")}`; };
/** A water tank as they stand on roofs here: dark, ribbed, with a lid. */
const tank = (K, t, [x, , z], h) => { t.box(BEAM, x, z, 1.3, 1.3, h, h + 0.25); t.skin("dull #33373a", [[0.55, 0.25], [0.58, 0.6], [0.55, 0.9], [0.58, 1.2], [0.5, 1.45], [0.2, 1.6]].map(([r, y]) => K.round(r, h + y, 9, x, z))); };
/** An air conditioner on a roof, with its fan. */
const machine = (K, t, [x, , z], h, w = 1.1) => { t.box("metal #c3c6c4", x, z, w, w * 0.8, h + 0.1, h + 0.95); const c = [K.round(0.34, h + 0.96, 8, x, z), K.round(0.34, h + 0.99, 8, x, z)]; t.skin("dull #3c4144", c); };

// ---------------------------------------------------------------- the halls
/** The roof's color as Sentinel-2 shows it, and how many floors: the map's own where it has them, otherwise from the satellite heights. `north` false puts the corridor on the other long side. */
export const HALLS = {
  a: ["w488575354", 1, 4.2, DEEP], b: ["w281789856", 2, 6.9, DEEP], c: ["w488575347", 2, 6.9, RED], d: ["w281789863", 2, 6.9, PALE], e: ["w281789864", 1, 4.5, RED], h: ["w281789861", 2, 6.9, RED], j: ["w281789857", 2, 6.9, DULL], k: ["w488575348", 1, 4.4, DEEP],
  m: ["w488575350", 1, 4.4, DEEP], n: ["w488575349", 1, 4.6, RED], enie: ["w488575351", 1, 4.4, DEEP], o: ["w488575352", 1, 4.4, DULL], p: ["w488575361", 1, 4.4, DULL], q: ["w488575356", 1, 4.6, DEEP], r: ["w488575357", 1, 4.6, DULL], s: ["w488575353", 2, 6.9, RED], t: ["w446930369", 2, 6.9, RED],
  u: ["w1482621857", 1, 4.6, DEEP], y: ["w1482621864", 1, 3.6, DULL], tres: ["w488575345", 2, 7.1, BRIGHT], z: ["w488575346", 2, 6.9, PALE],
};
/** A classroom hall of concrete frames: an open corridor along one long side with doors and high louvers, large louvered windows on the other, blank ends, a flat roof that stands out over both, and tanks on it. */
export const hall = (key) => (K) => {
  const s = K.shape(), light = K.shape(), [id, floors, H, color] = HALLS[key], ring = ringOf(K, id), sides = K.sidesOf(ring), long = max(...sides.map((q) => q.l)), front = sides.filter((q) => q.l > long * 0.9).reduce((a, b) => (b.n[1] + b.n[0] * 0.2 > a.n[1] + a.n[0] * 0.2 ? b : a)), f = K.frame(front.a, front.b), L = f.l, D = abs(K.area(ring)) / L, B = highest(K, ring) + 0.12, seed = ring[0][0], C = 2.35, F = 3.2;
  const P = (u, v, h) => f.p(u, v, B + h), n = max(2, near(L / 3.24)), bay = L / n, base = min(...ring.map((p) => K.ground(...p))) - B - 0.4, room = n % 3 === 1 ? 2 : 3;
  const inner = { l: L, P: (x, o, h) => f.p(x, C - o, h) }, back = { l: L, P: (x, o, h) => f.p(L - x, D + o, h) }, ends = [{ l: D - C, P: (x, o, h) => f.p(L + o, C + x, h) }, { l: D - C, P: (x, o, h) => f.p(-o, D - x, h) }];
  // The foot on which it stands, higher where the ground falls away.
  for (const t of [s, light]) f.box(t, FOOT, 0, 0, L, D, B + base, B);
  s.quad(FLOOR, P(0, 0, 0.012), P(L, 0, 0.012), P(L, C, 0.012), P(0, C, 0.012));
  const rows = [], tall = (k) => (k + 1 < floors ? F * (k + 1) : H - 0.3); for (let k = 0; k < floors; k++) rows.push([k * F, k * F + 0.9, k ? WHITE : SHADE], [k * F + 0.9, tall(k), WHITE]);
  const doors = [], windows = [];
  for (let k = 0; k < floors; k++) for (let i = 0; i < n; i++) {
    const a = i * bay + 0.2, b = (i + 1) * bay - 0.2, y = k * F, top = min(2.65, tall(k) - y - 0.45), at = i % room;
    if (at === 0) doors.push({ a: a + 0.15, b: a + 1.15, h0: y + 0.02, h1: y + 2.15, skin: DOOR, rim: DARK, d: 0.12 }, { a: a + 1.35, b, h0: y + 1.55, h1: y + top, slats: 4 }); else doors.push({ a, b, h0: y + 1.55, h1: y + top, slats: 4, n: 2 });
    windows.push({ a, b, h0: y + 1, h1: y + top, slats: 6, n: 2 });
  }
  wall(s, inner, B, rows, doors); wall(s, back, B, rows, windows); for (const e of ends) wall(s, e, B, rows.map(([a, b, m]) => [a, b, m]));
  // The frame shows on the ends and between the windows: columns and beams.
  for (let i = 0; i <= n; i++) { const u = min(L - 0.15, max(0.15, i * bay)); f.box(s, BLUE, u - 0.15, 0.08, u + 0.15, 0.4, B + 0, B + 0.95); f.box(s, WHITE, u - 0.15, 0.08, u + 0.15, 0.4, B + 0.95, B + H - 0.3); f.box(s, BEAM, u - 0.13, D - 0.02, u + 0.13, D + 0.28, B + base, B + H - 0.3); s.bar(BEAM, P(u, 0.4, H - 0.45), P(u, C, H - 0.45), 0.2, 0.3); }
  for (const v of [C, (C + D) / 2, D - 0.15]) for (const u of [0, L]) f.box(s, BEAM, u - 0.07, v - 0.15, u + 0.07, v + 0.15, B + base, B + H - 0.3);
  if (floors > 1) {
    f.box(s, BEAM, 0, -0.1, L, C, B + F - 0.22, B + F); f.box(s, BEAM, 0, D, L, D + 0.32, B + F - 0.25, B + F - 0.05);
    s.bar(RAIL, P(0, 0.05, F + 1.02), P(L, 0.05, F + 1.02), 0.07); for (const h of [0.25, 0.5, 0.75]) s.bar(RAIL, P(0, 0.05, F + h), P(L, 0.05, F + h), 0.035); for (let i = 0; i <= n * 2; i++) { const u = min(L - 0.03, max(0.03, (i * bay) / 2)); s.bar(RAIL, P(u, 0.05, F), P(u, 0.05, F + 1.02), 0.045); }
  }
  // A roof slab with a deep edge, and what stands on it.
  const over = [[-0.5, -0.45], [L + 0.5, -0.45], [L + 0.5, D + 0.55], [-0.5, D + 0.55]].map(([u, v]) => { const p = f.p(u, v, 0); return [p[0], -p[2]]; }); plate(K, s, over, deeper(color), B + H - 0.3, B + H, PALE === color ? BEAM : WHITE); plate(K, light, over, color, B + H - 0.3, B + H, WHITE);
  for (let i = 0; i < n; i += 3) tank(K, s, P(i * bay + 1.6 + hash(seed, i), D * 0.55, 0), B + H), i++; for (let i = 1; i < n; i += 2) machine(K, s, P(i * bay, D * (0.34 + 0.12 * hash(i, seed)), 0), B + H); s.bar("metal #b8bcbb", P(1, D * 0.72, H + 0.12), P(L - 1, D * 0.72, H + 0.12), 0.07);
  for (let k = 0; k < floors; k++) for (let i = 0; i < n; i += 2) { const p = P((i + 0.5) * bay, C * 0.5, 0), h = B + (k + 1 < floors ? F - 0.3 : H - 0.36); s.bar(LIT, [p[0] - front.u[0] * 0.55, h, p[2] + front.u[1] * 0.55], [p[0] + front.u[0] * 0.55, h, p[2] - front.u[1] * 0.55], 0.12, 0.05); }
  // Down from the ground floor: steps at both ends of the corridor, and in the middle, and a railing where the drop is deep.
  const walk = [], G = (u, v) => { const p = f.p(u, v, 0); return K.ground(p[0], -p[2]) - B; };
  for (const e of [-1, 1]) {
    const u0 = e < 0 ? 0 : L; let k = 0; while (k < 26 && G(u0 + e * (k * 0.3 + 0.15), C / 2) < -(k + 1) * 0.165) k++;
    for (let i = 0; i < k; i++) f.box(s, FLOOR, min(u0 + e * i * 0.3, u0 + e * (i + 1) * 0.3), 0.25, max(u0 + e * i * 0.3, u0 + e * (i + 1) * 0.3), C - 0.15, B + base - 0.3, B - (i + 1) * 0.165);
    if (k > 3) for (const v of [0.25, C - 0.15]) { s.bar(RAIL, P(u0, v, 0.95), P(u0 + e * k * 0.3, v, 0.95 - k * 0.165), 0.055); for (const q of [0, 0.5, 1]) s.bar(RAIL, P(u0 + e * k * 0.3 * q, v, -k * 0.165 * q - 0.1), P(u0 + e * k * 0.3 * q, v, 0.95 - k * 0.165 * q), 0.05); }
    const far = P(u0 + e * (k * 0.3 + 0.4), C / 2, 0), top = P(u0, C / 2, 0); if (e < 0) walk.push([far[0], -far[2], K.ground(far[0], -far[2]) + 0.03], [top[0], -top[2], B]); else walk.push([top[0], -top[2], B], [far[0], -far[2], K.ground(far[0], -far[2]) + 0.03]);
  }
  for (let i = 0; i < n; i++) { const g = G((i + 0.5) * bay, -0.6); if (g > -0.5) continue; for (const h of [0.95, 0.5]) s.bar(RAIL, P(i * bay + 0.15, 0.24, h), P((i + 1) * bay - 0.15, 0.24, h), 0.05); s.bar(RAIL, P((i + 0.5) * bay, 0.24, 0), P((i + 0.5) * bay, 0.24, 0.95), 0.05); }
  // An open flight of stairs at one end leads to the upper corridor.
  if (floors > 1) {
    const e = G(L + 1, D / 2) > G(-1, D / 2) ? 1 : -1, u = (o) => (e > 0 ? L + o : -o), box = (m, o0, v0, o1, v1, h0, h1) => f.box(s, m, min(u(o0), u(o1)), v0, max(u(o0), u(o1)), v1, B + h0, B + h1), steps = 19, run = 0.29, from = C + steps * run;
    if (from < D + 1.5) { for (let i = 0; i < steps; i++) box(FLOOR, 0.75, from - (i + 1) * run, 2.15, from - i * run, max(G(u(1.5), from) - 0.2, (F * (i + 1)) / steps - 0.42), (F * (i + 1)) / steps); box(BEAM, 0.05, 0, 2.15, C, F - 0.2, F); box(BEAM, 1.95, 0.05, 2.15, 0.25, base, F - 0.2); for (const o of [0.78, 2.12]) { s.bar(RAIL, P(u(o), from, 0.95), P(u(o), C, F + 0.98), 0.06); for (let i = 0; i <= 4; i++) s.bar(RAIL, P(u(o), from - (i / 4) * steps * run, (F * i) / 4), P(u(o), from - (i / 4) * steps * run, (F * i) / 4 + 0.96), 0.045); } for (const h of [0.5, 1]) { s.bar(RAIL, P(u(2.12), 0.05, F + h), P(u(2.12), C, F + h), 0.05); s.bar(RAIL, P(u(0), 0.05, F + h), P(u(2.12), 0.05, F + h), 0.05); } }
  }
  // From afar: the walls, a shaded band for the corridor and one for the windows.
  for (const q of [inner, back, ...ends]) light.quad(WHITE, q.P(0, 0, B), q.P(q.l, 0, B), q.P(q.l, 0, B + H - 0.3), q.P(0, 0, B + H - 0.3)); for (let k = 0; k < floors; k++) for (const q of [inner, back]) sheet(light, q, "paint #6e7a7c", 0.4, L - 0.4, B + k * F + (q === back ? 1 : 1.55), B + k * F + min(2.6, tall(k) - k * F - 0.4), 0.06); if (floors > 1) f.box(light, BEAM, 0, 0, L, C, B + F - 0.25, B + F + 0.5);
  const at = lowest(K, ring), foot = K.ground(...at), p0 = f.p(-1, C / 2, 0), p1 = f.p(L + 1, C / 2, 0);
  return { s, light, at, floors: [{ width: C, line: walk }], gates: [{ width: C - 0.3, height: near((B - foot + 2.9) * 10) / 10, ends: [latlon(K, [p0[0], -p0[2]]), latlon(K, [p1[0], -p1[2]])] }] };
};

// ---------------------------------------------------------------- workshops and larger buildings
/** Outline, height, floors, roof and kind: `shop` is a workshop with high louvers and a roll-up door, `block` has bands of windows on every floor. */
export const LARGE = {
  f: ["w488575355", 6.4, 1, PALE, "shop"], g: ["w488575358", 6.8, 1, BRIGHT, "shop"], v: ["w446930365", 7.6, 2, BRIGHT, "shop"], w: ["w488575360", 5.4, 1, BRIGHT, "shop"], x: ["w446930366", 5, 1, RED, "shop"], cinco: ["w446930368", 7.4, 1, PALE, "shop"],
  biblioteca: ["w281789854", 8.6, 1, BRIGHT, "library"], administrativo: ["w281789860", 7, 2, BRIGHT, "block"], computo: ["w281789866", 8.9, 2, RED, "block"], comedor: ["w446931390", 4.1, 1, BRIGHT, "open"], academica: ["w446930367", 10.4, 3, RED, "block"], posgrado: ["w488575359", 12, 3, RED, "block"],
};
export const large = (key) => (K) => {
  const s = K.shape(), light = K.shape(), [id, H, floors, color, kind] = LARGE[key], ring = ringOf(K, id), sides = K.sidesOf(ring), B = highest(K, ring) + 0.12, base = min(...ring.map((p) => K.ground(...p))) - B - 0.4, F = (H - 0.55) / floors, long = max(...sides.map((q) => q.l));
  // The entrance is on the long side whose foot is nearest to the ground.
  const door = sides.filter((q) => q.l > min(14, long * 0.6)).reduce((a, b) => { const g = (q) => K.ground(...q.flat(q.l / 2, 1)) - B; return g(b) > g(a) ? b : a; }), mid = door.l / 2;
  for (const sd of sides) {
    const holes = [], n = max(1, near(sd.l / (kind === "shop" ? 5.2 : 3.6))), bay = sd.l / n, own = sd === door, clear = (a, b) => !own || b < mid - 2.6 || a > mid + 2.6, rows = [[base, 0, FOOT], [0, 1, kind === "shop" ? "brick #b98a6d" : SHADE], [1, H, WHITE]];
    if (sd.l > 3.4) for (let i = 0; i < n; i++) {
      const a = i * bay + 0.28, b = (i + 1) * bay - 0.28;
      if (kind === "shop") { holes.push({ a, b, h0: H - 2.1, h1: H - 1, slats: 5, n: 3 }); if (clear(a, b)) holes.push({ a, b, h0: 1.2, h1: 2.3, slats: 5, n: 3 }); }
      else if (kind === "library") { holes.push({ a: a + 0.1, b: b - 0.1, h0: H - 3.2, h1: H - 1.2, n: 2, bars: [H - 2] }); if (clear(a, b)) holes.push({ a: a + 0.1, b: b - 0.1, h0: 0.9, h1: 3.4, n: 2, bars: [2.5] }); }
      else if (kind === "open") { if (clear(a, b)) holes.push({ a, b, h0: 0.9, h1: 2.9, n: 3, bars: [2.3] }); }
      else for (let k = 0; k < floors; k++) if (k || clear(a, b)) holes.push({ a, b, h0: k * F + 1, h1: k * F + min(2.55, F - 0.5), n: 2, slats: k % 2 ? 0 : 0, bars: [k * F + 2] });
    }
    if (own) holes.push(kind === "shop" ? { a: mid - 2, b: mid + 2, h0: 0.02, h1: 3.4, skin: "metal #a8b0b3", rim: null, d: 0.25 } : { a: mid - 2.2, b: mid + 2.2, h0: 0.02, h1: 2.7, n: 4, bars: [2.15], skin: "glass #6f858c", rim: DARK, d: 0.35 });
    wall(s, sd, B, rows, holes);
    light.quad(WHITE, sd.P(0, 0, B + base), sd.P(sd.l, 0, B + base), sd.P(sd.l, 0, B + H), sd.P(0, 0, B + H));
    if (sd.l > 6) for (const [h0, h1] of kind === "shop" ? [[H - 2.1, H - 1]] : kind === "library" ? [[0.9, 3.4], [H - 3.2, H - 1.2]] : Array.from({ length: floors }, (_, k) => [k * F + 1, k * F + 2.5])) sheet(light, sd, "paint #6e7a7c", 0.6, sd.l - 0.6, B + h0, B + h1, 0.06);
    // Pilasters, and thin upright fins before the library's glass.
    if (sd.l > 6) for (let i = 0; i <= n; i++) { const x = min(sd.l - 0.18, max(0.18, i * bay)), q = (o, a) => sd.P(x + a, o, 0); if (own && abs(x - mid) < 2.5) continue; s.skin(kind === "block" ? BLUE : BEAM, [B + base, B + H - 0.6].map((h) => [q(0.22, -0.15), q(0.22, 0.15), q(-0.02, 0.15), q(-0.02, -0.15)].map(([a, , b]) => [a, h, b]))); if (kind === "library" && i < n) for (const e of [0.33, 0.67]) { const z = (o, a) => sd.P((i + e) * bay + a, o, 0); s.skin(PALE, [B + H - 3.4, B + H - 1].map((h) => [z(0.3, -0.05), z(0.3, 0.05), z(0, 0.05), z(0, -0.05)].map(([a, , b]) => [a, h, b])), { base: true }); } }
    if (sd.l > 3) for (const y of kind === "block" ? Array.from({ length: floors - 1 }, (_, k) => (k + 1) * F) : []) s.bar(BEAM, sd.P(0, 0.06, B + y), sd.P(sd.l, 0.06, B + y), 0.2, 0.28);
    if (!own) continue;
    // The way in: a canopy on two posts, a lamp under it and steps down to the ground.
    const w = kind === "shop" ? 2.6 : 3.2, slab = (m, o0, o1, a, b, h0, h1) => s.skin(m, [h0, h1].map((h) => [sd.P(a, o1, B + h), sd.P(b, o1, B + h), sd.P(b, o0, B + h), sd.P(a, o0, B + h)]), { base: true }), g = K.ground(...sd.flat(mid, 3)) - B;
    slab(BEAM, 0, 2.4, mid - w, mid + w, 3.5 > H - 0.8 ? 2.95 : 3.5, 3.5 > H - 0.8 ? 3.15 : 3.7); if (kind !== "shop") for (const x of [mid - w + 0.2, mid + w - 0.2]) s.bar(WHITE, sd.P(x, 2.2, B + base), sd.P(x, 2.2, B + (3.5 > H - 0.8 ? 2.95 : 3.5)), 0.22); slab(LIT, 1, 1.2, mid - 1, mid + 1, 3.5 > H - 0.8 ? 2.9 : 3.45, 3.5 > H - 0.8 ? 2.95 : 3.5);
    const k = max(1, ceil(-g / 0.165)); slab(FLOOR, 0, 1.4, mid - w, mid + w, base, 0); for (let i = 1; i < min(k, 14); i++) slab(FLOOR, 1.4 + (i - 1) * 0.32, 1.4 + i * 0.32, mid - w, mid + w, base - 0.6, -i * 0.165);
    if (kind === "shop") for (let h = 0.3; h < 3.4; h += 0.3) s.bar("metal #8f989b", sd.P(mid - 2, -0.22, B + h), sd.P(mid + 2, -0.22, B + h), 0.03);
  }
  parapet(K, s, ring, B + H, deeper(color)); K.lid(light, color, ring, B + H);
  const box = ring.reduce(([a, b], [x, y]) => [a + x / ring.length, b + y / ring.length], [0, 0]), spots = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const p = [box[0] + front(door, i, j)[0], box[1] + front(door, i, j)[1]]; if (K.holds(p, shrink(ring, 1.6))) spots.push(p); }
  spots.forEach((p, i) => { if (i % 3 === 0) machine(K, s, [p[0], 0, -p[1]], B + H - 0.55, 1.2); else if (i % 11 === 1) tank(K, s, [p[0], 0, -p[1]], B + H - 0.55); else if (kind === "shop" && i % 3 === 1) { const h = B + H - 0.55; s.skin("metal #a9afae", [[0.28, 0], [0.28, 0.5], [0.42, 0.6], [0.42, 0.85], [0.1, 1]].map(([r, y]) => K.round(r, h + y, 8, p[0], -p[1]))); } });
  if (key === "comedor") { plate(K, s, shrink(ring, -1.4), deeper(color), B + H, B + H + 0.18, WHITE); K.lid(light, color, shrink(ring, -1.4), B + H + 0.18); }
  return { s, light, at: lowest(K, ring) };
};
const front = (sd, i, j) => [sd.u[0] * i * 4.1 + sd.n[0] * j * 4.6, sd.u[1] * i * 4.1 + sd.n[1] * j * 4.6];

/** The gymnasium. Photo 01 shows white walls, a very low white gable that runs east and west, dark blue piers at the corners, and a lower part on the north side with seven dark windows under its eave. */
export function gymnasium(K) {
  const s = K.shape(), light = K.shape(), ring = ringOf(K, "w1482621861"), B = highest(K, ring.filter(([x]) => x > 2890)) + 0.1, base = min(...ring.map((p) => K.ground(...p))) - B - 0.5, EAVE = 9.2, RIDGE = 11.5, ROOF = "metal #eceeeb", NAVY = "paint #2b3b63", sides = K.sidesOf(ring);
  const north = sides.filter((q) => q.n[1] > 0.9).reduce((a, b) => (b.l > a.l ? b : a)), y0 = min(...ring.map((p) => p[1])), xs = ring.map((p) => p[0]), x0 = min(...xs), x1 = max(...xs), y1 = max(...ring.filter(([x]) => abs(x - x0) < 1 || abs(x - x1) < 1).map((p) => p[1])), box = max(...ring.map((p) => p[1])), LOW = 8.1;
  for (const sd of sides) {
    const top = sd === north || (sd.a[1] > y1 + 0.5 || sd.b[1] > y1 + 0.5) ? LOW : EAVE, holes = [];
    if (sd === north) for (let i = 0; i < 7; i++) { const w = (sd.l - 1.2) / 7; holes.push({ a: 0.6 + i * w + 0.3, b: 0.6 + (i + 1) * w - 0.3, h0: LOW - 2.05, h1: LOW - 1.3, n: 3, skin: "glass #2d363b", rim: "metal #59636a" }); }
    else if (sd.n[1] > 0.9 && sd.l > 4) holes.push({ a: 0.9, b: sd.l - 0.9, h0: EAVE - 2.4, h1: EAVE - 1.65, n: 3, skin: "glass #2d363b", rim: "metal #59636a" });
    else if (sd.n[1] < -0.9) for (let i = 0; i < 9; i++) { const w = sd.l / 9; holes.push({ a: i * w + 0.5, b: (i + 1) * w - 0.5, h0: EAVE - 2.4, h1: EAVE - 1.65, n: 3, skin: "glass #2d363b", rim: "metal #59636a" }); }
    if (sd.n[0] > 0.9 && sd.l > 15) holes.push({ a: 2, b: 4.6, h0: 0.02, h1: 3, skin: "paint #2f5fa3", n: 2, rim: DARK });
    wall(s, sd, B, [[base, top, WHITE]], holes); light.quad(WHITE, sd.P(0, 0, B + base), sd.P(sd.l, 0, B + base), sd.P(sd.l, 0, B + top), sd.P(0, 0, B + top));
  }
  const P = (x, y, h) => [x, B + h, -y], ym = (y0 + y1) / 2, e = 0.7;
  for (const t of [s, light]) {
    t.quad(ROOF, P(x0 - e, y0 - e, EAVE), P(x1 + e, y0 - e, EAVE), P(x1 + e, ym, RIDGE), P(x0 - e, ym, RIDGE)); t.quad(ROOF, P(x0 - e, ym, RIDGE), P(x1 + e, ym, RIDGE), P(x1 + e, y1 + e, EAVE), P(x0 - e, y1 + e, EAVE));
    t.quad(SHADE, P(x1 + e, y0 - e, EAVE), P(x0 - e, y0 - e, EAVE), P(x0 - e, ym, RIDGE - 0.12), P(x1 + e, ym, RIDGE - 0.12)); t.quad(SHADE, P(x0 - e, y1 + e, EAVE), P(x1 + e, y1 + e, EAVE), P(x1 + e, ym, RIDGE - 0.12), P(x0 - e, ym, RIDGE - 0.12));
    t.tri(WHITE, P(x1, y0, EAVE), P(x1, y1, EAVE), P(x1, ym, RIDGE)); t.tri(WHITE, P(x0, y1, EAVE), P(x0, y0, EAVE), P(x0, ym, RIDGE));
    // The lower part on the north side, under a flat roof of its own that meets the wall behind.
    const a = min(north.a[0], north.b[0]) - 0.4, b = max(north.a[0], north.b[0]) + 0.4; t.quad(ROOF, P(a, y1, LOW + 0.25), P(b, y1, LOW + 0.25), P(b, box + 0.4, LOW + 0.05), P(a, box + 0.4, LOW + 0.05)); t.quad(SHADE, P(a, box + 0.4, LOW - 0.1), P(b, box + 0.4, LOW - 0.1), P(b, box + 0.4, LOW + 0.05), P(a, box + 0.4, LOW + 0.05));
  }
  for (let k = 1; k < 16; k++) { const x = x0 + ((x1 - x0) * k) / 16; for (const [ya, yb] of [[y0 - e, ym], [y1 + e, ym]]) s.bar("metal #d5d9d6", P(x, ya, EAVE + 0.03), P(x, yb, RIDGE + 0.03), 0.06); }
  const pier = ([x, y], h) => { for (const t of [s, light]) t.box(NAVY, x, -y, 0.9, 0.9, B + base, B + h); }; for (const p of [[x0 + 0.35, y1 - 0.35], [x1 - 0.35, y1 - 0.35], [x0 + 0.35, y0 + 0.35], [x1 - 0.35, y0 + 0.35]]) pier(p, EAVE - 0.05); for (const q of [north.a, north.b]) pier([q[0] + (q[0] < 2895 ? 0.35 : -0.35), q[1] - 0.35], LOW - 0.12);
  // Steps and lamps before the door in the east gable.
  const east = sides.find((q) => q.n[0] > 0.9 && q.l > 15), m = 3.3, g = K.ground(...east.flat(m, 3)) - B, n = max(1, ceil(-g / 0.165)); for (let i = 0; i < min(n, 24); i++) s.skin(FLOOR, [base - 1, -i * 0.165].map((h) => [east.P(m - 2.4, 1.4 + i * 0.32, B + h), east.P(m + 2.4, 1.4 + i * 0.32, B + h), east.P(m + 2.4, i ? 1.08 + i * 0.32 : 0, B + h), east.P(m - 2.4, i ? 1.08 + i * 0.32 : 0, B + h)])); for (const x of [m + 2.3, east.l - 3]) { const q = east.P(x, 0.2, B + 3.6); s.box(LIT, q[0], q[2], 0.3, 0.3, q[1], q[1] + 0.25); }
  for (const x of [6, 18, north.l - 6]) { const q = north.P(x, 0.25, B + 4.4); s.box(LIT, q[0], q[2], 0.35, 0.3, q[1], q[1] + 0.22); }
  return { s, light, at: lowest(K, ring) };
}

// ---------------------------------------------------------------- the grounds
/** What stands and lies on the grounds: trees of small leaf clusters, lamps, benches, bays, lines. */
function kit(K, s, light) {
  s.normals ??= new Map();
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), leaf = (m, q, n) => { const l = hypot(...n) || 1, d = n.map((v) => v / l), e = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])), o = e[0] * d[0] + e[1] * d[1] + e[2] * d[2] >= 0 ? q : [q[0], q[2], q[1]]; s.tri(m, ...o); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...d, ...d, ...d); };
  const rod = (m, a, b, r0, r1, n = 4) => { const d = K.sub(b, a), l = hypot(...d) || 1, e = d.map((v) => v / l), q = K.cross(e, abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), Q = hypot(...q), u = q.map((v) => v / Q), w = K.cross(u, e), at = (p, r, k) => add(add(p, u, r * cos((k / n) * 2 * PI)), w, r * sin((k / n) * 2 * PI)); for (let k = 0; k < n; k++) s.quad(m, at(a, r0, k), at(b, r1, k), at(b, r1, k + 1), at(a, r0, k + 1)); };
  return {
    rod,
    tree(p, high, r, seed, far = true) {
      const b = up(K, p), X = (u, v, h) => [b[0] + u, b[1] + h, b[2] - v], w0 = hash(seed, 4) * 6.28, fork = high * 0.36, clumps = 5; rod(BARK, X(0, 0, -0.2), X(0, 0, fork), 0.2, 0.13, 5);
      const list = [[0, 0, 0.84, 0.44]]; for (let k = 0; k < clumps; k++) { const w = w0 + ((k + 0.5 * hash(seed, k)) / clumps) * 6.28, d = (k % 2 ? 0.7 : 0.48) * (0.85 + 0.3 * hash(seed, k + 20)); list.push([d * cos(w), d * sin(w), (k % 2 ? 0.58 : 0.72) + 0.12 * (hash(seed, k + 30) - 0.5), 0.38 * (0.85 + 0.35 * hash(seed, k + 40))]); }
      list.forEach(([u, v, h, q], j) => {
        const c = X(u * r, v * r, h * high), Q = q * r, m = LEAVES[(j + near(seed)) % 3]; if (j % 2) rod(BARK, X(0, 0, fork * 0.92), add(c, [0, -Q * 0.4, 0]), 0.09, 0.03, 3);
        for (let i = 0; i < 26; i++) { const y = 1 - (1.76 * (i + 0.5)) / 26, a = i * 2.4 + j + seed, z = sqrt(1 - y * y), d = [z * cos(a), y * 0.82, z * sin(a)], o = add(c, d, Q * (0.8 + 0.34 * hash(seed + i, j))), l = Q * (0.4 + 0.26 * hash(i, seed + j)), t = a + 1.57 + hash(j, i) - 0.5, g = [cos(t) * l, 0.35 * l * (hash(i, j + 7) - 0.5), sin(t) * l], f = [-d[0] * y * l, z * l * 0.9 + 0.1 * l, -d[2] * y * l], n = [d[0] * 0.8 + u * 0.3, d[1] * 0.8 + 0.5, d[2] * 0.8 - v * 0.3]; leaf(m, [add(add(o, g), f, -0.45), add(o, f, i % 3 ? 1 : -1.2), add(add(o, g, -1), f, -0.3)], n); }
      });
      if (far) light.skin(LEAVES[0], [[r * 0.95, 0.42], [r * 0.5, 0.92]].map(([e, h]) => K.round(e, b[1] + high * h, 4, b[0], b[2])));
    },
    lamp(p, u, high = 6.5) { const b = up(K, p), t = up(K, p, high), e = [t[0] + u[0] * 1.3, t[1] + 0.25, t[2] - u[1] * 1.3]; s.box(BEAM, b[0], b[2], 0.45, 0.45, b[1] - 0.1, b[1] + 0.35); rod("metal #aeb4b5", b, t, 0.08, 0.05, 5); s.bar("metal #aeb4b5", t, e, 0.06); s.bar("metal #8d9496", [e[0] - u[0] * 0.3, e[1], e[2] + u[1] * 0.3], [e[0] + u[0] * 0.35, e[1], e[2] - u[1] * 0.35], 0.26, 0.12); s.box(LIT, e[0], e[2], 0.4, 0.4, e[1] - 0.24, e[1] - 0.05); for (const k of [0, 1, 2]) { const q = K.round(0.6, e[1] - 0.5, 3, e[0], e[2]); light.tri(LIT, [e[0], e[1] + 0.2, e[2]], q[k], q[(k + 1) % 3]); } },
    /** Marked bays along one side of a road: a line between each two, and a plain car in some. */
    bays(line, half, side, from, to, { wide = 2.6, deep = 5, cars = 0.4, free = () => true } = {}) {
      for (const { p, u, s: at } of along(line, wide, from)) { if (at > to) break; const n = [-u[1] * side, u[0] * side], q = (a, o) => [p[0] + u[0] * a + n[0] * o, p[1] + u[1] * a + n[1] * o], mid = q(wide / 2, half + deep / 2); if (!free(mid) || !free(q(wide / 2, half + deep))) continue; const ring = K.ccw([q(0, half - 0.1), q(wide + 0.02, half - 0.1), q(wide + 0.02, half + deep), q(0, half + deep)]); K.pave(s, ring, ASPHALT, 0.062); K.pave(light, ring, ASPHALT, 0.06); for (const e of [0, wide]) K.pave(s, K.ccw(K.strip(q(e, half), q(e, half + deep), 0.1)), PAINTED, 0.085); s.bar(CURB, up(K, q(0.35, half + deep - 0.5), 0.12), up(K, q(wide - 0.35, half + deep - 0.5), 0.12), 0.16, 0.13); if (hash(p[0], p[1]) < cars) K.car(s, q(wide / 2, half + deep / 2 - 0.1), hash(p[1]) > 0.5 ? n : [-n[0], -n[1]], ["paint #eceae4", "paint #c9ccce", "paint #8e9396", "paint #35393d", "paint #a5342d", "paint #35557c", "paint #eceae4"][floor(hash(p[0]) * 7)]); }
    },
    bench(p, u) { K.bench(s, p, u, "concrete #c2bbab"); },
    line(a, b, w = 0.1, m = PAINTED, h = 0.12) { K.pave(s, K.ccw(K.strip(a, b, w)), m, h); },
  };
}
const HALF = { w140045305: 3.4, w140045355: 3.2, w775362004: 3.2, w140045222: 3.2, w775971260: 3.2, w775971258: 3, w140045223: 2.6, w775317328: 2.9, w775317329: 2.9, w775317327: 1.9, w775317326: 2.2 }, halfOf = (id, w) => (w.kind === "footway" ? 1.15 : w.kind === "path" ? 0.9 : HALF[id] ?? 2.5);
const PLACE = [2430, -1030], green = ([x, y]) => { const i = max(0, min(61.99, (x - PLACE[0]) / 10 - 0.5)), j = max(0, min(55.99, (PLACE[1] - y) / 10 - 0.5)), a = floor(i), b = floor(j), g = (c, r) => Number(MAP.green[r][c]), u = i - a, v = j - b; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v; };
/** The three parts of the grounds, along the canal: they are too far apart for one model. */
const parts = (K) => {
  const edge = MAP.outline.map(K.xy), cut = (r, a, b, c) => K.cut(r, ([x, y]) => a * x + b * y + c), whole = K.ccw(cut(edge, 0, 1, 1560)), canal = MAP.water.w1482621865.map(K.xy);
  // North of the canal, up to the streets. The canal's line, from the west gate to Avenida Obregón, closes the ring.
  const north = [[2521.2, -1086.9], ...[...canal].reverse().slice(0), [2965.5, -1334.3], [2963.3, -1328.3], [2894.5, -1133.9], [2890.5, -1084.4], [2871.2, -1061.9], [2708.8, -1075.4], [2586.3, -1081.6]].filter((p, i, r) => !i || !same(p, r[i - 1]));
  const seam = 2700, inside = (p) => K.holds(p, whole), core = (p) => K.holds(p, north), part = (p) => (core(p) ? "core" : p[0] < seam ? "west" : "south");
  const down = [...canal].reverse().filter(([x]) => x < seam), rest = K.ccw([...down, [seam, -1365.2], [seam, -1558], [2511.2, -1558], ...[[2513.6, -1534.3], [2499, -1415.1], [2476.5, -1411.8], [2451.3, -1153.6], [2492, -1154.4], [2491.1, -1166.6], [2557.8, -1168.3], [2548.6, -1131.7], [2516.4, -1087.3]]]);
  return { whole, north: K.ccw(north), canal, inside, part, seam, rest };
};
const triangles = (ring) => ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), []).map((f) => f.map((i) => ring[i]));

export const grounds = (name) => (K) => {
  const s = K.shape(), light = K.shape(), both = [s, light], Z = parts(K), G = kit(K, s, light), floors = [], marks = [], mine = (p) => Z.inside(p) && Z.part(p) === name, canal = Z.canal, branch = MAP.water.w1482621866.map(K.xy);
  const ways = Object.entries(MAP.ways).map(([id, w]) => ({ id, ...w, half: halfOf(id, w), line: w.line.map(K.xy) })), solid = Object.keys(MAP.buildings).map((id) => ringOf(K, id)), roads = ways.filter((w) => w.kind === "service");
  const see = (p) => { marks.push(p); return p; };
  // ---- soil, and lawn where the satellite sees green
  const own = name === "core" ? Z.north : name === "west" ? Z.rest : southern(K, Z), pieces = triangles(own), rough = own.reduce((r, p) => (r.length && K.len(r.at(-1), p) < 45 ? r : [...r, p]), []);
  for (const t of triangles(rough)) K.pave(light, K.ccw(t), "lawn #8b9160", 0.03);
  for (const t of pieces) {
    t.forEach(see);
    const xs = t.map((p) => p[0]), ys = t.map((p) => p[1]);
    for (let i = floor(min(...xs) / 10); i <= max(...xs) / 10; i++) for (let j = floor(min(...ys) / 10); j <= max(...ys) / 10; j++) {
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => [(i + a) * 10, (j + b) * 10]); let r = K.ccw(t); for (const [a, b, c] of [[1, 0, -i * 10], [-1, 0, i * 10 + 10], [0, 1, -j * 10], [0, -1, j * 10 + 10]]) if (r.length) r = K.cut(r, ([x, y]) => a * x + b * y + c); if (r.length < 3) continue;
      const v = q.map((p) => green(p) - 3.6); if (v.every((e) => e <= 0)) { K.pave(s, r, SOIL, 0.04); continue; } if (v.every((e) => e > 0)) { K.pave(s, r, LAWN, 0.04); continue; }
      for (const f of [[0, 1, 2], [0, 2, 3]]) { const [a, b, c] = f.map((k) => q[k]), [x, y, z] = f.map((k) => v[k]), D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), gx = ((y - x) * (c[1] - a[1]) - (z - x) * (b[1] - a[1])) / D, gy = ((z - x) * (b[0] - a[0]) - (y - x) * (c[0] - a[0])) / D; let o = r; [a, b, c].forEach((p, k) => { const e = [a, b, c][(k + 1) % 3]; if (o.length) o = K.cut(o, ([X, Y]) => (e[0] - p[0]) * (Y - p[1]) - (e[1] - p[1]) * (X - p[0])); }); for (const e of [1, -1]) { const g = o.length ? K.cut(o, ([X, Y]) => e * (x + gx * (X - a[0]) + gy * (Y - a[1]))) : o; if (g.length > 2 && abs(K.area(g)) > 0.02) K.pave(s, g, e > 0 ? LAWN : SOIL, 0.04); } }
    }
  }
  // ---- roads with curbs, and walks. Each road belongs to the part that holds its middle.
  const owner = (w) => { const m = along(w.line, 4), q = m[floor(m.length / 2)].p; return Z.inside(q) ? Z.part(q) : q[0] < 2700 ? "core" : "core"; }; let level = 0.07;
  for (const w of ways) {
    if (w.bridge || owner(w) !== name || w.id === "w197462424") continue; w.line.forEach(see); const foot = w.kind === "footway"; level += 0.0012; ribbon(K, s, w.line, w.half, foot ? WALK : ASPHALT, foot ? level + 0.02 : level); if (w.half > 3.1) ribbon(K, light, w.line, w.half, ASPHALT, 0.08);
    if (foot) continue;
    const clear = (p) => roads.every((o) => o === w || apart(p, o.line) > o.half + 0.35) && solid.every((r) => !K.holds(p, r)) && apart(p, canal) > 1;
    for (const e of [-1, 1]) { const c = along(beside(w.line, e * (w.half + 0.1)), 5); for (let i = 0; i + 1 < c.length; i++) if (clear(c[i].p) && clear(c[i + 1].p)) { const [a, b] = [c[i], c[i + 1]], P = ({ p, u }, o, h) => up(K, [p[0] - u[1] * o, p[1] + u[0] * o], h); s.quad(CURB, P(a, -0.09, 0.17), P(b, -0.09, 0.17), P(b, 0.09, 0.17), P(a, 0.09, 0.17)); s.quad(CURB, P(a, -0.09, 0), P(b, -0.09, 0), P(b, -0.09, 0.17), P(a, -0.09, 0.17)); s.quad(CURB, P(b, 0.09, 0), P(a, 0.09, 0), P(a, 0.09, 0.17), P(b, 0.09, 0.17)); } }
    if (w.half >= 3.2) for (const { p, u } of along(w.line, 7, 3)) if (roads.every((o) => o === w || apart(p, o.line) > o.half + 1.5)) G.line(p, [p[0] + u[0] * 2.6, p[1] + u[1] * 2.6], 0.12, YELLOW, 0.115);
  }
  // Lamps along the roads and walks, away from crossings and buildings.
  const posts = []; for (const w of ways) if (!w.bridge && owner(w) === name && Z.inside(w.line[floor(w.line.length / 2)])) for (const { p, u, s: at } of along(w.line, w.kind === "footway" ? 26 : 32, 9)) { const e = near(at / 32) % 2 ? 1 : -1, q = [p[0] - u[1] * e * (w.half + 0.8), p[1] + u[0] * e * (w.half + 0.8)]; if (posts.some((o) => K.len(o, q) < 19) || !Z.inside(q) || solid.some((r) => K.holds(q, shrink(r, -1.2))) || roads.some((o) => apart(q, o.line) < o.half + 0.5) || apart(q, canal) < 4.2) continue; posts.push(q); G.lamp(q, [u[1] * e, -u[0] * e], w.kind === "footway" ? 4.6 : 6.8); }
  // ---- trees
  let count = 0; for (const [x, y, v] of MAP.trees) if (mine([x, y]) && hash(x, y + 3) < (name === "core" ? 0.54 : 0.7) && posts.every((o) => K.len(o, [x, y]) > 2) && free(K, name, [x, y])) { const seed = x * 0.37 + y * 0.11, big = 0.75 + 0.5 * hash(x, y); G.tree([x, y], (4.6 + 4.2 * v) * big * 0.95, (2.6 + 2.6 * v) * big, seed, count++ % 12 === 0); }
  ({ core: core, west: west, south: south })[name]({ K, s, light, both, G, Z, ways, floors, canal, branch, solid });
  return { s, light, at: spot(K, marks), floors };
};
/** Spots that something else takes. */
const COURT = [[2801, -1071.5], [2851, -1067.5], [2853, -1084], [2803, -1088]], LOTS = [[2628, -1364], [2680, -1375], [2676, -1406], [2620, -1399]], ESPLANADE = [[2624.5, -1240.6], [2678, -1251], [2673.5, -1274], [2632.5, -1266]];
const free = (K, name, p) => [COURT, LOTS, ESPLANADE].every((r) => !K.holds(p, shrink(K.ccw(r), -1.5)));
/** The part south of the canal and east of the seam, in convex pieces. */
function southern(K, Z) { return K.ccw([[Z.seam, -1558], [2786.8, -1557.1], [2928.1, -1558.7], [3016.3, -1549.9], [3030.5, -1522.4], [2999.9, -1427.5], [2965.5, -1334.3], ...Z.canal.filter(([x]) => x > Z.seam + 1), [Z.seam, -1365.2]]); }

/** The canal: a damp concrete bed between two raised banks. The map's ground is level there, so it can't be sunk; its banks stand 0.75 m high instead. It runs under the bridges of the roads. */
function canalAlong({ K, s, light, floors }, line, gaps) {
  const TOP = 0.75, spots = along(line, 4).map((q) => q.p); spots.push(line.at(-1)); const gone = (p) => gaps.some(([q, r]) => apart(p, q) < r), side = (d) => beside(spots, d);
  const rings = [[-3.3, 0], [-2.5, TOP], [-2.15, TOP], [-1.15, 0.1], [1.15, 0.1], [2.15, TOP], [2.5, TOP], [3.3, 0]].map(([d, h]) => [side(d), h]), skins = ["dull #a3957a", CURB, CONCRETE, "dull #7e8270", CONCRETE, CURB, "dull #a3957a"];
  for (let i = 0; i + 1 < spots.length; i++) { if (gone(spots[i]) || gone(spots[i + 1])) { if (gone(spots[i]) !== gone(spots[i + 1])) { const k = gone(spots[i]) ? i + 1 : i, n = [rings[1][0][k], rings[6][0][k]]; s.bar(CURB, up(K, n[0], TOP / 2 + 0.05), up(K, n[1], TOP / 2 + 0.05), 0.3, TOP + 0.2); } continue; }
    for (let j = 0; j + 1 < rings.length; j++) { const [[A, a], [C, c]] = [rings[j], rings[j + 1]], q = [up(K, C[i], c), up(K, A[i], a), up(K, A[i + 1], a), up(K, C[i + 1], c)], n = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])); n[1] > 0 ? s.quad(skins[j], ...q) : s.quad(skins[j], ...[...q].reverse()); }
    s.quad("glass #71807a", ...((q) => (K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0]))[1] > 0 ? q : [...q].reverse()))([up(K, side(0.45)[i], 0.13), up(K, side(-0.45)[i], 0.13), up(K, side(-0.45)[i + 1], 0.13), up(K, side(0.45)[i + 1], 0.13)])); }
  // From afar: a low wall on each side and the bed between them.
  for (let i = 0; i + 1 < spots.length; i += 4) { const j = min(i + 4, spots.length - 1); if (gone(spots[i]) || gone(spots[j])) continue; for (const e of [-1, 1]) { const [a, b, c, d] = [[1.9, i], [1.9, j], [3, j], [3, i]].map(([o, k]) => up(K, side(e * o)[k], o < 2 ? 0.8 : 0)); e > 0 ? light.quad(CURB, a, b, c, d) : light.quad(CURB, d, c, b, a); } }
}
/** A road over the canal: low concrete walls with a rail on both sides. */
function roadBridge({ K, s, light }, [a, b], half) { const l = K.len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = (t, o) => [a[0] + u[0] * t - u[1] * o, a[1] + u[1] * t + u[0] * o]; for (const t of [s, light]) K.pave(t, K.ccw([q(-1, -half), q(l + 1, -half), q(l + 1, half), q(-1, half)]), ASPHALT, 0.095); for (const o of [-half - 0.15, half + 0.15]) { s.bar(CURB, up(K, q(-0.5, o), 0.3), up(K, q(l + 0.5, o), 0.3), 0.28, 0.75); s.bar(RAIL, up(K, q(-0.5, o), 1.05), up(K, q(l + 0.5, o), 1.05), 0.07); for (let k = 0; k <= 4; k++) s.bar(RAIL, up(K, q(-0.5 + ((l + 1) * k) / 4, o), 0.6), up(K, q(-0.5 + ((l + 1) * k) / 4, o), 1.05), 0.06); } }
/** A footbridge over the banks, with a short ramp at each end that people can walk up. */
function footBridge({ K, s, light, floors, ways }, [a, b]) {
  const l0 = K.len(a, b), u = [(b[0] - a[0]) / l0, (b[1] - a[1]) / l0], m = K.lerp(a, b, 0.5), q = (t, o) => [m[0] + u[0] * t - u[1] * o, m[1] + u[1] * t + u[0] * o], half = 2.9, g = max(K.ground(...q(-half, 0)), K.ground(...q(half, 0))) + 0.88, W = 1, P = (t, o, h) => { const p = q(t, o); return [p[0], h, -p[1]]; }, foot = (t) => K.ground(...q(t, 0)) + 0.05;
  // Each end reaches down as far as there is room before a road: a gentle ramp, or steps.
  const reach = [-1, 1].map((e) => { let r = 4.4; while (r > 1.2 && ways.some((w) => w.kind === "service" && apart(q(e * (half + r), 0), w.line) < w.half + 0.35)) r -= 0.2; return r; }), tip = (e) => e * (half + reach[e < 0 ? 0 : 1]);
  for (const t of [s, light]) {
    t.skin(BEAM, [g - 0.22, g].map((h) => [P(-half, -W, h), P(half, -W, h), P(half, W, h), P(-half, W, h)]), { base: true });
    for (const e of [-1, 1]) {
      const T = tip(e), z = foot(T), n = 5;
      if (reach[e < 0 ? 0 : 1] < 2.6) { for (let i = 0; i < n; i++) { const [x0, x1] = [i, i + 1].map((k) => e * half + ((T - e * half) * k) / n), h = g - ((g - z) * (i + 1)) / (n + 1), [lo, hi] = [min(x0, x1), max(x0, x1)]; t.skin(FLOOR, [z - 0.3, h].map((y) => [P(lo, -W, y), P(hi, -W, y), P(hi, W, y), P(lo, W, y)])); } continue; }
      const r = [P(e * half, -W, g), P(e * half, W, g), P(T, W, z), P(T, -W, z)]; K.cross(K.sub(r[1], r[0]), K.sub(r[2], r[0]))[1] > 0 ? t.quad(FLOOR, ...r) : t.quad(FLOOR, ...[...r].reverse()); for (const o of [-W, W]) { const c = [P(e * half, o, g), P(T, o, z), P(e * half, o, g - 1.3)]; t.tri(BEAM, ...c); t.tri(BEAM, c[0], c[2], c[1]); }
    }
  }
  for (const o of [-W + 0.05, W - 0.05]) { for (const h of [0.5, 1]) { s.bar(RAIL, P(-half, o, g + h), P(half, o, g + h), 0.055); for (const e of [-1, 1]) s.bar(RAIL, P(e * half, o, g + h), P(tip(e), o, foot(tip(e)) + h), 0.05); } for (let k = -2; k <= 2; k++) s.bar(RAIL, P((k * half) / 2, o, g), P((k * half) / 2, o, g + 1), 0.05); for (const e of [-1, 1]) for (const f of [0.5, 1]) { const t = e * half + (tip(e) - e * half) * f, h = g + (foot(tip(e)) - g) * f; s.bar(RAIL, P(t, o, h), P(t, o, h + 1), 0.05); } }
  floors.push({ width: W * 2, line: [[...q(tip(-1), 0), foot(tip(-1))], [...q(-half, 0), g], [...q(half, 0), g], [...q(tip(1), 0), foot(tip(1))]] });
}
const bridge = (K, id) => MAP.ways[id].line.map(K.xy);

/** Two basketball courts and one for volleyball. */
function courts(o) {
  const { K, s, light, both, G } = o;
  for (const id of ["w446930370", "w1482621854"]) {
    const r = MAP.fields[id].map(K.xy), c = K.ccw(r), long = K.sidesOf(c).reduce((a, b) => (b.l > a.l ? b : a)), short = K.sidesOf(c).reduce((a, b) => (b.l < a.l ? b : a)), L = long.l, W = short.l, q = (x, y) => long.flat(x, -y), inside = (x, y) => q(1.9 + x, 1.35 + y), l = L - 3.8, w = W - 2.7;
    for (const t of both) K.pave(t, c, "concrete #b4ab9b", t === s ? 0.1 : 0.30); K.pave(s, K.ccw([inside(0, 0), inside(l, 0), inside(l, w), inside(0, w)]), "paint #8fa79a", 0.112);
    for (const [a, b] of [[[0, 0], [l, 0]], [[l, 0], [l, w]], [[l, w], [0, w]], [[0, w], [0, 0]], [[l / 2, 0], [l / 2, w]]]) G.line(inside(...a), inside(...b), 0.08, PAINTED, 0.13);
    const arc = (x, y, R, a0, a1, n) => { for (let k = 0; k < n; k++) { const [a, b] = [k, k + 1].map((i) => a0 + ((a1 - a0) * i) / n); G.line(inside(x + R * cos(a), y + R * sin(a)), inside(x + R * cos(b), y + R * sin(b)), 0.08, PAINTED, 0.13); } }; arc(l / 2, w / 2, 1.8, 0, 2 * PI, 20);
    for (const e of [0, 1]) {
      const X = (x) => (e ? l - x : x), h = e ? PI : 0; for (const [a, b] of [[[0, w / 2 - 2.45], [5.8, w / 2 - 2.45]], [[0, w / 2 + 2.45], [5.8, w / 2 + 2.45]], [[5.8, w / 2 - 2.45], [5.8, w / 2 + 2.45]]]) G.line(inside(X(a[0]), a[1]), inside(X(b[0]), b[1]), 0.08, PAINTED, 0.13); arc(X(5.8), w / 2, 1.8, h - PI / 2, h + PI / 2, 10); arc(X(1.575), w / 2, min(6.5, w / 2 - 0.4), h - PI / 2, h + PI / 2, 14);
      const P = (x, y, z) => up(K, inside(X(x), w / 2 + y), z); for (const t of both) t.bar("metal #3f5a86", P(-0.7, 0, 0), P(-0.7, 0, 3.5), 0.16); s.bar("metal #3f5a86", P(-0.7, 0, 3.4), P(1.1, 0, 3.4), 0.1); s.bar("metal #3f5a86", P(-0.7, 0, 2.7), P(1.1, 0, 3.05), 0.08); s.bar("paint #eef0ee", P(1.2, -0.9, 3.45), P(1.2, 0.9, 3.45), 0.05, 1.05); const c0 = P(1.62, 0, 3.05); for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * PI, b = ((k + 1) / 10) * 2 * PI; s.bar("metal #c8552f", [c0[0] + 0.23 * cos(a), c0[1], c0[2] + 0.23 * sin(a)], [c0[0] + 0.23 * cos(b), c0[1], c0[2] + 0.23 * sin(b)], 0.03); }
    }
  }
  const v = K.ccw(MAP.fields.w1482621855.map(K.xy)), long = K.sidesOf(v).reduce((a, b) => (b.l > a.l ? b : a)), V = (x, y) => long.flat(x, -y), vw = abs(K.area(v)) / long.l; for (const t of both) K.pave(t, v, "concrete #bdb5a5", t === s ? 0.1 : 0.30); { const [a, b, c, d] = [[1, 1.7], [long.l - 1, 1.7], [long.l - 1, vw - 1.7], [1, vw - 1.7]].map((p) => V(...p)); for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) G.line(p, q, 0.08, PAINTED, 0.13); const n = [V(long.l / 2, 0.8), V(long.l / 2, vw - 0.8)]; for (const p of n) s.bar(DARK, up(K, p), up(K, p, 2.5), 0.1); for (const h of [1.5, 1.95, 2.4]) s.bar("paint #eeeeea", up(K, n[0], h), up(K, n[1], h), 0.03); }
  // The map says the courts are lit: a mast at each corner, pointing in.
  const all = [[2738.5, -1396.5], [2745, -1362.5], [2793.5, -1377.5], [2789.6, -1400.2]]; for (const p of all) mast(o, p, [2766, -1383], 11);
}
/** Between the canal and the two streets: the bays along Avenida Obregón and the paved spot by the workshops. */
function core(o) {
  const { K, s, light, both, G, ways, canal, solid } = o; courts(o);
  const clear = (p) => solid.every((r) => !K.holds(p, shrink(r, -1))) && apart(p, canal) > 4.2 && ways.every((w) => w.bridge || apart(p, w.line) > w.half + 0.2);
  // Bays: the map has only the roads and aisles, so where the bays lie is estimated.
  const way = (id) => ways.find((w) => w.id === id); G.bays(way("w140045355").line, 3.2, -1, 112, 246, { free: clear, cars: 0.55 }); for (const e of [-1, 1]) G.bays(way("w776477055").line, 2.5, e, 5, 42, { free: clear, cars: 0.5 }); G.bays(way("w775317326").line, 2.5, 1, 52, 76, { free: clear, cars: 0.4 });
  // ---- the paved spot by hall E, which the satellite sees as bare and pale
  for (const t of both) K.pave(t, K.ccw(ESPLANADE), WALK, t === s ? 0.055 : 0.26); for (const [x, y] of [[2640, -1264.5], [2650, -1266.6], [2660, -1268.8]]) G.bench([x, y], [0.98, -0.2]);
}
/** A model of its own for one thing on the grounds. */
const alone = (draw, ring) => (K) => { const s = K.shape(), light = K.shape(), floors = [], ways = Object.entries(MAP.ways).map(([id, w]) => ({ id, ...w, half: halfOf(id, w), line: w.line.map(K.xy) })); draw({ K, s, light, both: [s, light], G: kit(K, s, light), ways, floors, canal: MAP.water.w1482621865.map(K.xy) }); return { s, light, at: spot(K, ring(K)), ...(floors.length && { floors }) }; };
/** The canal with its bridges. */
export const canal = alone((o) => {
  const { K, ways, canal } = o, crossings = ["w775971253", "w775971261"], feet = ["w1482621873", "w1482621875"];
  const over = ways.filter((w) => w.kind === "service" && !w.bridge && w.line.some((p) => apart(p, canal) < 1.5)).map((w) => [w.line, w.half + 1]);
  canalAlong(o, canal, [...crossings.map((id) => { const [a, b] = bridge(K, id); return [[K.lerp(a, b, -0.4), K.lerp(a, b, 1.4)], 3.6]; }), ...over]);
  for (const id of crossings) roadBridge(o, bridge(K, id), 3); for (const id of feet) footBridge(o, bridge(K, id));
}, (K) => MAP.water.w1482621865.map(K.xy));
/** The open metal roof beside the library. */
export const canopy = alone((o) => {
  const { K, s, light } = o;
  { const r = ringOf(K, "w292109060"), side = K.sidesOf(r).reduce((a, b) => (b.l > a.l ? b : a)), f = K.frame(side.a, side.b), L = f.l, D = abs(K.area(r)) / L, g = highest(K, r) + 0.08, H = 6.9, RISE = 1.7, P = (u, q, h) => f.p(u, q, g + h), ROOF = "metal #eceeea", y = (q) => H + RISE * (1 - ((q - D / 2) / (D / 2)) ** 2);
    for (const t of [s, light]) K.pave(t, shrink(r, 0.3), CONCRETE, 0.065);
    for (const [t, n] of [[s, 14], [light, 4]]) for (let k = 0; k < n; k++) { const [a, b] = [k, k + 1].map((i) => (D * i) / n); t.quad(ROOF, P(0, a, y(a)), P(L, a, y(a)), P(L, b, y(b)), P(0, b, y(b))); t.quad("metal #d9dcd8", P(0, b, y(b) - 0.06), P(L, b, y(b) - 0.06), P(L, a, y(a) - 0.06), P(0, a, y(a) - 0.06)); }
    for (let k = 0; k <= 5; k++) { const u = 0.5 + ((L - 1) * k) / 5; for (const q of [0.5, D - 0.5]) { const b = f.p(u, q, 0), z = K.ground(b[0], -b[2]) - g; f.box(s, FOOT, u - 0.35, q - 0.35, u + 0.35, q + 0.35, g + z - 0.2, g + z + 0.5); s.bar(RAIL, P(u, q, z + 0.4), P(u, q, H), 0.24); light.bar(RAIL, P(u, q, z), P(u, q, H), 0.3); } for (let j = 0; j < 10; j++) { const [a, b] = [0.5 + ((D - 1) * j) / 10, 0.5 + ((D - 1) * (j + 1)) / 10], lo = (q) => H - 0.55 + (RISE - 0.2) * (1 - ((q - D / 2) / (D / 2)) ** 2); s.bar("metal #dfe3e2", P(u, a, y(a) - 0.12), P(u, b, y(b) - 0.12), 0.1); s.bar("metal #dfe3e2", P(u, a, lo(a)), P(u, b, lo(b)), 0.08); s.bar("metal #dfe3e2", P(u, a, j % 2 ? y(a) - 0.12 : lo(a)), P(u, b, j % 2 ? lo(b) : y(b) - 0.12), 0.05); } if (k < 5) for (const q of [D * 0.3, D * 0.7]) { const p = P(u + (L - 1) / 10, q, y(q) - 0.55); s.box(LIT, p[0], p[2], 0.55, 0.55, p[1], p[1] + 0.12); } }
    for (let k = 1; k < 10; k++) { const q = (D * k) / 10; s.bar("metal #c9cecc", P(0.1, q, y(q) - 0.1), P(L - 0.1, q, y(q) - 0.1), 0.07); } }
}, (K) => ringOf(K, "w292109060"));
function mast({ K, s, light }, p, to, high) { const l = K.len(p, to), d = [(to[0] - p[0]) / l, (to[1] - p[1]) / l], b = up(K, p, high), at = (k, o, h) => [b[0] + d[0] * o - d[1] * k, b[1] + h, b[2] - d[1] * o - d[0] * k]; for (const t of [s, light]) t.bar("metal #a6adaf", up(K, p, -0.3), up(K, p, high), 0.24); s.bar("metal #8a8f93", at(-1.5, 0.1, 0), at(1.5, 0.1, 0), 0.12); for (const k of [-1.2, 0, 1.2]) { s.bar("metal #c9cccd", at(k, 0.15, 0), at(k, 0.45, -0.14), 0.55, 0.5); s.bar("lamp #fff6e2", at(k, 0.45, -0.14), at(k, 0.56, -0.2), 0.5, 0.45); } light.bar("lamp #fff6e2", at(-1.3, 0.4, 0), at(1.3, 0.4, 0), 0.5, 0.6); }

/** West of the canal: the running track with its football field and stand, the paved lots and the open ground toward the southwest. */
function west(o) {
  const { K, s, light, both, G, ways, floors, canal, solid } = o, outer = K.ccw(MAP.fields.w139581918.map(K.xy)), inner = K.ccw(MAP.fields.w1482621862.map(K.xy)), pitch = MAP.fields.w139581922.map(K.xy);
  // The far shape keeps heights to 10 cm, so its layers need more room between them.
  for (const [t, a, b] of [[s, 0.075, 0.095], [light, 0.3, 0.6]]) { K.pave(t, outer, TRACK, a); K.pave(t, inner, "lawn #6f8f45", b); } const loop = [...inner, inner[0]]; for (const [d, w] of [[-0.05, 0.12], [-1.25, 0.06], [-2.45, 0.06], [-3.65, 0.06], [-4.85, 0.06], [-6.05, 0.06]]) { const line = beside(loop, d); for (let i = 0; i + 1 < line.length; i++) G.line(line[i], line[i + 1], w, d > -1 ? CURB : PAINTED, 0.1); }
  // ---- the football field
  const f = K.frame(pitch[0], pitch[1]), L = f.l, W = K.len(pitch[1], pitch[2]), sg = K.area(pitch) > 0 ? 1 : -1, q = (u, v) => { const p = f.p(u, sg * v, 0); return [p[0], -p[2]]; }, line = (a, b) => G.line(q(...a), q(...b), 0.12, PAINTED, 0.125), box = (x0, y0, x1, y1) => { line([x0, y0], [x1, y0]); line([x1, y0], [x1, y1]); line([x1, y1], [x0, y1]); line([x0, y1], [x0, y0]); };
  box(0, 0, L, W); line([L / 2, 0], [L / 2, W]); for (let k = 0; k < 28; k++) line([L / 2 + 9.15 * cos((k / 28) * 2 * PI), W / 2 + 9.15 * sin((k / 28) * 2 * PI)], [L / 2 + 9.15 * cos(((k + 1) / 28) * 2 * PI), W / 2 + 9.15 * sin(((k + 1) / 28) * 2 * PI)]);
  for (const e of [0, 1]) {
    const X = (x) => (e ? L - x : x); box(X(0), W / 2 - 20.15, X(16.5), W / 2 + 20.15); box(X(0), W / 2 - 9.16, X(5.5), W / 2 + 9.16); for (let k = 0; k < 8; k++) { const a = -0.92 + 0.23 * k; line([X(11 + 9.15 * cos(a)), W / 2 + 9.15 * sin(a)], [X(11 + 9.15 * cos(a + 0.23)), W / 2 + 9.15 * sin(a + 0.23)]); }
    const P = (x, y, h) => up(K, q(X(x), W / 2 + y), h), POST = "paint #f0f0ec"; for (const y of [-3.66, 3.66]) { s.bar(POST, P(0, y, 0), P(0, y, 2.44), 0.12); s.bar(POST, P(0, y, 2.44), P(-1.6, y, 0.05), 0.05); } s.bar(POST, P(0, -3.72, 2.44), P(0, 3.72, 2.44), 0.12); s.bar(POST, P(-1.6, -3.66, 0.05), P(-1.6, 3.66, 0.05), 0.05); for (let k = 0; k <= 12; k++) s.bar("paint #dfe0db", P(0, -3.66 + 0.61 * k, 2.44), P(-1.6, -3.66 + 0.61 * k, 0.05), 0.018); for (let k = 1; k < 5; k++) s.bar("paint #dfe0db", P(-0.32 * k, -3.66, 2.44 - 0.48 * k), P(-0.32 * k, 3.66, 2.44 - 0.48 * k), 0.018);
  }
  // ---- the stand: seven steps of concrete that face the field, with a wall at their back
  const r = ringOf(K, "w1482621863"), east = K.sidesOf(r).filter((a) => a.l > 30).reduce((a, b) => (b.n[0] > a.n[0] ? b : a)), g = highest(K, r) + 0.02, S = (t, m, x0, x1, v0, v1, h0, h1) => t.skin(m, [h0, h1].map((h) => [east.P(x0, -v0, g + h), east.P(x1, -v0, g + h), east.P(x1, -v1, g + h), east.P(x0, -v1, g + h)]), { base: true });
  for (const t of both) for (let k = 0; k < 7; k++) { S(t, k % 2 ? CONCRETE : FLOOR, 0, east.l, k * 0.8, (k + 1) * 0.8, -1.6, 0.4 * (k + 1)); }
  // One slope over all the steps: a floor has to be at least 2 m wide, and a step is only 0.8.
  floors.push({ width: east.l - 0.4, line: [[-0.8, 0.02], [0, 0.42], [4.8, 2.82], [5.55, 2.82]].map(([v, h]) => [...east.flat(east.l / 2, -v), g + h]) });
  for (const t of both) S(t, WHITE, 0, east.l, 5.6, 5.8, -1.6, 3.9); for (let k = 0; k <= 12; k++) { const x = (east.l * k) / 12; s.bar(RAIL, east.P(x, -5.7, g + 3.9), east.P(x, -5.7, g + 4.4), 0.06); } s.bar(RAIL, east.P(0, -5.7, g + 4.4), east.P(east.l, -5.7, g + 4.4), 0.07); for (const e of [0, east.l]) for (let k = 0; k < 7; k += 2) s.bar(RAIL, east.P(e, -(k + 0.5) * 0.8, g + 0.4 * (k + 1)), east.P(e, -(k + 0.5) * 0.8, g + 0.4 * (k + 1) + 1), 0.05); for (const e of [0, east.l]) s.bar(RAIL, east.P(e, -0.4, g + 1.4), east.P(e, -5.2, g + 3.8), 0.06);
  for (const x of [east.l * 0.3, east.l * 0.7]) for (let k = 0; k < 7; k++) S(s, "concrete #d8d2c4", x - 0.6, x + 0.6, k * 0.8 - 0.36, k * 0.8 + 0.02, -1, 0.4 * k + 0.2);
  // ---- the lots south of the canal, on both sides of the two aisles
  const clear = (p) => solid.every((a) => !K.holds(p, shrink(a, -1))) && apart(p, canal) > 4.2 && ways.every((w) => w.bridge || apart(p, w.line) > w.half + 0.2), way = (id) => ways.find((w) => w.id === id); for (const id of ["w775971255", "w775971256"]) for (const e of [-1, 1]) G.bays(way(id).line, 2.5, e, 5, 45, { free: clear, cars: 0.45 }); for (const e of [-1, 1]) G.bays(way("w775971257").line, 2.5, e, 8, 44, { free: clear, cars: 0.35 }); G.bays(way("w776477687").line, 2.5, 1, 6, 52, { free: clear, cars: 0.3 });
}

/** The wall at the back of the stand, as a model of its own that stops people at the top: the grounds are open to walkers. It is 0.9 m thick, because the site looks 0.4 m past an edge and would miss a thinner one. */
export function standBack(K) { const s = K.shape(), light = K.shape(), r = ringOf(K, "w1482621863"), east = K.sidesOf(r).filter((a) => a.l > 30).reduce((a, b) => (b.n[0] > a.n[0] ? b : a)), g = highest(K, r) + 0.02; for (const t of [s, light]) t.skin(WHITE, [-1.6, 3.92].map((h) => [east.P(0, -5.59, g + h), east.P(east.l, -5.59, g + h), east.P(east.l, -6.5, g + h), east.P(0, -6.5, g + h)]), { base: true }); return { s, light, at: lowest(K, r) }; }

/** The baseball field and what lies around the gymnasium. The soil of the infield, which the satellite sees at the southeast corner, says where home is. */
function south(o) {
  const { K, s, light, both, G, branch } = o, ring = K.ccw(MAP.fields.w140045379.map(K.xy)), H = [2977.4, -1476.2], a = PI, d = [cos(a), sin(a)], e = [0, 1], q = (u, v) => [H[0] + d[0] * u + e[0] * v, H[1] + d[1] * u + e[1] * v], fan = (R, n = 14) => [q(-3, -3), ...Array.from({ length: n + 1 }, (_, k) => q(R * cos((k / n) * (PI / 2)), R * sin((k / n) * (PI / 2))))];
  canalAlong(o, branch, []);
  for (const t of both) K.pave(t, ring, "lawn #8f9159", t === s ? 0.08 : 0.28); const dirt = fan(29); for (const t of both) K.pave(t, K.ccw(dirt), "dull #b88f66", t === s ? 0.095 : 0.49); K.pave(s, K.ccw([q(3.6, 3.6), q(24.4, 3.6), q(24.4, 24.4), q(3.6, 24.4)]), "lawn #8f9159", 0.108);
  const disc = (c, R, n = 16) => Array.from({ length: n }, (_, k) => [c[0] + R * cos((k / n) * 2 * PI), c[1] + R * sin((k / n) * 2 * PI)]); K.pave(s, disc(q(13, 13), 2.7), "dull #b88f66", 0.118); { const p = up(K, q(13, 13)); s.skin("dull #b88f66", [[2.2, 0.1], [0.6, 0.32]].map(([r, h]) => K.round(r, p[1] + h, 14, p[0], p[2]))); s.box(PAINTED, p[0], p[2], 0.6, 0.15, p[1] + 0.32, p[1] + 0.36); }
  G.line(q(0, 0), q(91, 0), 0.12, PAINTED, 0.13); G.line(q(0, 0), q(0, 91), 0.12, PAINTED, 0.13); for (const p of [q(27.4, 0), q(27.4, 27.4), q(0, 27.4)]) { const b = up(K, p); s.box("paint #f2f1ec", b[0], b[2], 0.45, 0.45, b[1] + 0.05, b[1] + 0.2); } { const b = up(K, H); s.box("paint #f2f1ec", b[0], b[2], 0.5, 0.5, b[1] + 0.09, b[1] + 0.14); }
  // The backstop of wire behind home, a bench with a roof along each line, and the masts that a night photo shows lit.
  const net = [q(16, -4.6), q(-1.5, -4.6), q(-4.4, -1.8), q(-4.4, 16)]; for (let i = 0; i < 3; i++) { const n = max(1, near(K.len(net[i], net[i + 1]) / 3)); for (let k = 0; k <= n; k++) { const p = K.lerp(net[i], net[i + 1], k / n); s.bar("metal #8d9694", up(K, p), up(K, p, 5.4), 0.09); } for (const h of [0.1, 1.4, 2.7, 4, 5.3]) s.bar("metal #8d9694", up(K, net[i], h), up(K, net[i + 1], h), 0.05); }
  for (const [u, v, x] of [[20, -3.6, 1], [-3.4, 24, 0]]) { const P = (m, n, h) => { const p = x ? q(u + m, v + n) : q(u + n, v + m); return up(K, p, h); }, b = (m, m0, n0, m1, n1, h0, h1) => { const r = [P(m0, n0, 0), P(m1, n0, 0), P(m1, n1, 0), P(m0, n1, 0)], base = max(...r.map((p) => p[1])); for (const t of both) t.skin(m, [h0, h1].map((h) => { const l = r.map((p) => [p[0], base + h, p[2]]), size = l.reduce((k, p, i) => { const w = l[(i + 1) % 4]; return k + p[2] * w[0] - p[0] * w[2]; }, 0); return size > 0 ? l : l.reverse(); }), { base: true }); }; b(BLUE, 0, -1.9, 9, -1.7, -0.3, 2.3); b(BLUE, 0, -1.9, 0.2, 0, -0.3, 2.3); b(BLUE, 8.8, -1.9, 9, 0, -0.3, 2.3); b("metal #dfe2df", -0.3, -2.2, 9.3, 0.4, 2.3, 2.45); b(BEAM, 0.4, -1.5, 8.6, -1, -0.2, 0.45); }
  for (const p of [q(6, -7), q(48, -3.6), q(94, 4), q(60, 82), q(-2.6, 60)]) mast(o, p, q(30, 30), 18);
  // Paving around the gymnasium, on whose north and east side the satellite sees pale ground.
  for (const t of both) K.pave(t, K.ccw([[2862, -1500], [2874, -1488], [2921, -1487.5], [2925, -1536], [2915.6, -1536.5], [2874, -1536.5], [2862, -1512]]), WALK, t === s ? 0.055 : 0.26); for (let k = 0; k < 9; k++) G.tree([2876 + k * 4.9, -1498.6 + 0.6 * hash(k)], 4.3 + hash(k, 3), 2.1 + 0.4 * hash(k, 5), k * 5 + 2, k % 4 === 0); for (const x of [2882, 2898]) G.bench([x, -1493.4], [1, 0]);
}

// ---------------------------------------------------------------- the front along the two streets
/** The fence, the gates and the corner of Bátiz and Obregón, which photo 05 of La Lomita shows: a white wall in steps with raised blank panels, dark bars between them and a pillar at its end; inside, a paved court with three bare white poles; outside, a white base. The horse on it and the letters on the panels are left out. */
export function entrance(K) {
  const s = K.shape(), light = K.shape(), both = [s, light], G = kit(K, s, light), marks = [], ways = Object.entries(MAP.ways).map(([id, w]) => ({ id, ...w, half: halfOf(id, w), line: w.line.map(K.xy) }));
  /** A low white wall with bars on it. `gaps` are the ways through. */
  const fence = (line, { low = 0.7, high = 2.4, bar = 0.24 } = {}) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], n = max(1, near(K.len(a, b) / 3)); marks.push(a, b); light.bar(WHITE, up(K, a, high / 2), up(K, b, high / 2), 0.12, high); for (let k = 0; k < n; k++) { const p = K.lerp(a, b, k / n), q = K.lerp(a, b, (k + 1) / n), c = up(K, p); s.bar(WHITE, up(K, p, low / 2 - 0.1), up(K, q, low / 2 - 0.1), 0.2, low + 0.2); s.box(WHITE, c[0], c[2], 0.3, 0.3, c[1] - 0.3, c[1] + high + 0.1); for (const h of [low + 0.12, high - 0.1]) s.bar(RAIL, up(K, p, h), up(K, q, h), 0.05); const m = near(K.len(p, q) / bar); for (let j = 1; j < m; j++) { const e = K.lerp(p, q, j / m); s.bar(RAIL, up(K, e, low), up(K, e, high), 0.028); } } const c = up(K, b); s.box(WHITE, c[0], c[2], 0.3, 0.3, c[1] - 0.3, c[1] + high + 0.1); } };
  const plainWall = (line, m, high) => { for (let i = 0; i + 1 < line.length; i++) { marks.push(line[i], line[i + 1]); const n = max(1, near(K.len(line[i], line[i + 1]) / 8)); for (let k = 0; k < n; k++) for (const t of both) t.bar(m, up(K, K.lerp(line[i], line[i + 1], k / n), high / 2 - 0.15), up(K, K.lerp(line[i], line[i + 1], (k + 1) / n), high / 2 - 0.15), 0.16, high + 0.3); } };
  /** A gate between two piers, its leaves open. */
  const gate = (a, b, leaf = 2.2) => { const l = K.len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (const [p, e] of [[a, 1], [b, -1]]) { const c = up(K, p); marks.push(p); for (const t of both) t.box(WHITE, c[0], c[2], 0.65, 0.65, c[1] - 0.3, c[1] + 3); s.box(BEAM, c[0], c[2], 0.85, 0.85, c[1] + 3, c[1] + 3.18); s.box(LIT, c[0], c[2], 0.32, 0.32, c[1] + 3.18, c[1] + 3.5); const w = min(leaf, l / 2), q = (o) => [p[0] + u[0] * e * 0.35 - u[1] * o, p[1] + u[1] * e * 0.35 + u[0] * o], n = near(w / 0.2); for (const h of [0.2, 1.2, 2.25]) s.bar(RAIL, up(K, q(0), h), up(K, q(-w), h), 0.06); for (let k = 0; k <= n; k++) s.bar(RAIL, up(K, q((-w * k) / n), 0.12), up(K, q((-w * k) / n), 2.3), 0.032); } };
  const y = (x) => (x < 2708.8 ? -1081.6 + ((x - 2586.3) * 6.2) / 122.5 : -1075.4 + ((x - 2708.8) * 13.5) / 162.4), B = (x) => [x, y(x) - 0.3];
  // ---- Bátiz, from the west gate to the corner. The fence steps back around the driveway that the map has before the library.
  fence([[2596, -1080.9], B(2673.3)]); gate(B(2673.3), B(2676.9), 1.7); fence([B(2676.9), B(2705), [2712, -1086.2], [2721.5, -1088], [2752.5, -1087], [2761.5, -1082], [2765, y(2765) - 0.3], B(2779)]); gate(B(2779), B(2783), 1.9); fence([B(2783), B(2799)]); plainWall([B(2799), B(2846)], "metal #c3c7c7", 2.3); plainWall([B(2846), [2872, -1062.8]], WHITE, 2.3);
  // ---- the west gate: two pairs of piers over the double road, and a booth between them
  gate([2560.4, -1089.6], [2567.6, -1092.2], 0.1); gate([2571.4, -1094.6], [2578.5, -1092.6], 0.1); { const c = [2569.6, -1099.5], b = up(K, c); for (const t of both) { t.box(WHITE, b[0], b[2], 2, 2.6, b[1] - 0.3, b[1] + 2.6); t.box(BEAM, b[0], b[2], 3, 3.6, b[1] + 2.6, b[1] + 2.8); } for (const [dx, dz, w, d] of [[1.01, 0, 0.02, 1.6], [-1.01, 0, 0.02, 1.6], [0, -1.31, 1.4, 0.02], [0, 1.31, 1.4, 0.02]]) s.box(PANE, b[0] + dx, b[2] + dz, w, d, b[1] + 1, b[1] + 2.1); s.box(LIT, b[0], b[2] + 1.6, 0.6, 0.2, b[1] + 2.5, b[1] + 2.58); for (const e of [-1, 1]) { s.box(YELLOW, b[0] + e * 1.5, b[2] - 2.6, 0.35, 0.35, b[1], b[1] + 1.05); s.bar("paint #e9e6da", [b[0] + e * 1.5, b[1] + 1, b[2] - 2.6], [b[0] + e * 2.6, b[1] + 4.2, b[2] - 2.6], 0.09); } }
  // ---- the corner: ten stretches of wall in turn, a raised blank panel and then a lower stretch with bars on it
  const arc = [[2872, -1062.8], [2876.5, -1066.2], [2879.6, -1070.6], [2881.5, -1076], [2882.4, -1083], [2883.2, -1096.5]], spots = along(arc, 0.5).map((q) => q.p), n = spots.length - 1, cuts = 11;
  for (let k = 0; k < cuts; k++) { const a = spots[near((n * k) / cuts)], b = spots[near((n * (k + 1)) / cuts)], panel = k % 2 === 0; marks.push(a, b); for (const t of both) t.bar(WHITE, up(K, a, panel ? 0.95 : 0.4), up(K, b, panel ? 0.95 : 0.4), panel ? 0.36 : 0.26, panel ? 2.5 : 1.4); if (panel) { s.bar(BEAM, up(K, a, 2.24), up(K, b, 2.24), 0.46, 0.1); continue; } for (const h of [1.25, 1.95]) s.bar(DARK, up(K, a, h), up(K, b, h), 0.05); const m = near(K.len(a, b) / 0.18); for (let j = 1; j < m; j++) { const e = K.lerp(a, b, j / m); s.bar(DARK, up(K, e, 1.05), up(K, e, 2), 0.03); } }
  { const c = up(K, arc.at(-1)); for (const t of both) t.box(WHITE, c[0], c[2], 0.9, 0.9, c[1] - 0.3, c[1] + 2.9); s.box("paint #3c4247", c[0] + 0.46, c[2], 0.02, 0.6, c[1] + 1.2, c[1] + 2.4); }
  const kerb = beside(arc, 2.4); ribbon(K, s, beside(arc, 1.2), 1.15, WALK, 0.1); for (let i = 0; i + 1 < kerb.length; i++) s.bar(YELLOW, up(K, kerb[i], 0.08), up(K, kerb[i + 1], 0.08), 0.18, 0.22);
  // ---- the paved court with its three bare poles
  const c = K.ccw(COURT); for (const t of both) K.pave(t, c, "concrete #bdb6a8", t === s ? 0.09 : 0.29); K.sidesOf(c).forEach((sd) => { const m = max(1, near(sd.l / 6)); for (let k = 0; k < m; k++) s.bar(CURB, up(K, sd.flat((sd.l * k) / m, 0), 0.1), up(K, sd.flat((sd.l * (k + 1)) / m, 0), 0.1), 0.25, 0.22); }); for (let k = 1; k < 10; k++) G.line(K.lerp(COURT[0], COURT[1], k / 10), K.lerp(COURT[3], COURT[2], k / 10), 0.05, "dull #a59e90", 0.105); for (const k of [0.33, 0.66]) G.line(K.lerp(COURT[0], COURT[3], k), K.lerp(COURT[1], COURT[2], k), 0.05, "dull #a59e90", 0.105);
  [[2850, -1079.5, 9.5], [2846, -1073, 10.5], [2843, -1082.5, 9.5]].forEach(([x, z, h]) => { const p = [x, z], b = up(K, p); s.box(BEAM, b[0], b[2], 1.2, 1.2, b[1] - 0.2, b[1] + 0.45); G.rod("paint #f3f3ef", b, up(K, p, h), 0.07, 0.04, 7); light.bar("paint #f3f3ef", b, up(K, p, h), 0.14); const t = up(K, p, h); s.box("metal #d9c27a", t[0], t[2], 0.16, 0.16, t[1], t[1] + 0.14); }); for (const x of [2809, 2818, 2827, 2836]) G.bench([x, -1086 + (x - 2809) * 0.08], [1, 0.08]);
  // A low white wall holds the higher ground with the trees.
  plainWall([[2857.6, -1071], [2858.8, -1090]], WHITE, 0.9);
  // ---- the empty base on its island before the corner, with black posts around it
  { const p = [2894.5, -1078], island = [[2890.4, -1072.5], [2897.4, -1078.4], [2896.4, -1086], [2891.6, -1086.8]], b = up(K, p); for (const t of both) K.pave(t, K.ccw(island), "stone #c3bbab", t === s ? 0.13 : 0.33); K.sidesOf(K.ccw(island)).forEach((sd) => s.bar(YELLOW, up(K, sd.a, 0.08), up(K, sd.b, 0.08), 0.18, 0.24)); for (const t of both) { t.box(CURB, b[0], b[2], 3.5, 2.4, b[1] - 0.2, b[1] + 0.25); t.box("paint #f0ede4", b[0], b[2], 3, 1.9, b[1] + 0.25, b[1] + 1.75); } for (const [x, z] of [[2891.6, -1075.2], [2893.4, -1074.4], [2892, -1084.8], [2895.2, -1084.4]]) K.bollard(s, [x, z]); marks.push(p); }
  // ---- Avenida Obregón: a gate over the road at the north end, the fence behind the bays, and a gate toward the avenue
  gate([2883.4, -1099], [2891.6, -1099.4], 3); fence([[2891.7, -1100], [2894.3, -1133.9], [2951.4, -1295.2]]); gate([2951.4, -1295.2], [2955, -1305.4], 0.1); gate([2955, -1305.4], [2957.6, -1312.6], 0.1); fence([[2957.6, -1312.6], [2962.3, -1326]]);
  // ---- trees that stand behind the corner in photo 05, and lamps on the walk along Bátiz
  [[2864, -1071], [2869.5, -1076], [2876, -1080], [2874.5, -1090], [2866, -1086], [2858, -1090]].forEach(([x, z], i) => G.tree([x, z], 5.2 + hash(i) * 1.4, 2.7 + 0.6 * hash(i, 2), i * 3 + 1, i % 2 === 0)); for (const x of [2612, 2645, 2690, 2790, 2822, 2858]) G.lamp([x, y(x) + 2.3], [0.08, 1], 7);
  return { s, light, at: lowest(K, marks) };
}

const FROM = "Outline, roads and walks: OpenStreetMap.", HIGH = "Height: Google Open Buildings 2.5D Temporal (2023). Roof color: Copernicus Sentinel-2.", PHOTO = "https://www.sinaloa360.com/la-lomita/";
const named = (id, or) => MAP.buildings[id].name ?? or;
/** The entries of all models, for `ALL` in culiacan.mjs. */
export const entries = (K) => ({
  "tecnologico-culiacan-campus": { make: () => grounds("core")(K), open: true, most: 12_000, building: "w177421427", name: "Tecnológico de Culiacán", notes: `${FROM} Lawns and trees stand where Copernicus Sentinel-2 sees green; their sizes are estimated. Where bays, curbs, lamps and benches stand is estimated: the map gives the roads and aisles, but no bays. The map gives the outlines and the concrete of the courts and says that two are lit; their colors, hoops and masts are typical ones.` },
  "tecnologico-culiacan-canal": { make: () => canal(K), open: true, building: "w1482621865", name: "Canal del Tecnológico de Culiacán", notes: `The canal's line and its four bridges are from OpenStreetMap. Its width, the concrete and the railings are estimated. It can't be sunk into the map's ground here, so it lies between low banks 0.75 m high instead.` },
  "tecnologico-culiacan-techado": { make: () => canopy(K), open: true, most: 5_000, building: "w292109060", name: "Techado junto a la biblioteca del Tecnológico de Culiacán", notes: "Outline: OpenStreetMap, which calls it a roof. Height: Google Open Buildings 2.5D Temporal (2023). Copernicus Sentinel-2 shows it nearly white. The vault, its frame, columns and lamps are typical ones; no open photo was found." },
  "tecnologico-culiacan-pista": { make: () => grounds("west")(K), open: true, most: 15_000, building: "r20257786", name: "Pista y campo de futbol del Tecnológico de Culiacán", notes: `${FROM} The map gives the track, the field and the outline of the stand. Copernicus Sentinel-2 shows bare earth on the track and grass inside it. Lines have the usual sizes. The steps of the stand, the bays, lamps and trees are estimated.` },
  "tecnologico-culiacan-grada": { make: () => standBack(K), plain: true, building: "w1482621863", name: "Gradas del Tecnológico de Culiacán", notes: "Outline: OpenStreetMap. The wall at the back of the stand, whose steps are part of the grounds. It is a model of its own because the grounds are open, and this one has to stop people at the top. Its height is Google Open Buildings 2.5D Temporal (2023)." },
  "tecnologico-culiacan-beisbol": { make: () => grounds("south")(K), open: true, most: 15_000, building: "w140045379", name: "Campo de beisbol del Tecnológico de Culiacán", notes: `${FROM} Home is at the southeast corner, where Copernicus Sentinel-2 shows bare soil. Night and day photos at ${PHOTO} show the lit masts, the grass and a dark blue bench from far away. The number and places of the masts, the wire, the benches and the trees are estimated.` },
  "tecnologico-culiacan-frente": { make: () => entrance(K), open: true, most: 24_000, building: "w140045355", name: "Acceso del Tecnológico de Culiacán", notes: `${FROM} The corner follows an aerial photo at ${PHOTO}: a white wall in steps with blank panels, dark bars, a gray fence, a paved court with white poles and trees. Its places are good to about 10 m. The letters and the statue are left out, so its base is empty. The rest of the fence, the gates and the booth are typical ones.` },
  "tecnologico-culiacan-gimnasio": { make: () => gymnasium(K), most: 9_000, building: "w1482621861", name: "Gimnasio-auditorio del Tecnológico de Culiacán", notes: `Outline: OpenStreetMap. Two aerial photos at ${PHOTO} show it from 620 m away: white walls, a low white gable, dark blue corners and seven dark windows on the north side. The 9.2 m to its eaves and 11.5 m to its ridge are scaled from the outline's width there. Satellite heights read up to 15 m. The door, the other sides and the lamps are estimated.` },
  ...Object.fromEntries(Object.entries(HALLS).map(([k, [id, floors]]) => [`tec-culiacan-${k}`, { make: () => hall(k)(K), most: 6_000, building: id, name: named(id), notes: `Outline${MAP.buildings[id].levels ? " and floors" : ""}: OpenStreetMap. ${HIGH} ${MAP.buildings[id].levels ? "" : `That it has ${floors === 1 ? "one floor" : "two floors"} follows from the height. `}No open photo of this hall was found. The corridor, the louvered windows, doors, colors, railings, tanks${floors > 1 ? " and outside stairs" : ""} are typical ones for a school of this kind, not seen here.` }])),
  ...Object.fromEntries(Object.entries(LARGE).map(([k, [id]]) => [`tec-culiacan-${k}`, { make: () => large(k)(K), most: 6_000, building: id, replaces: k === "cinco" ? ["w446930361"] : [], name: named(id), notes: `Outline${MAP.buildings[id].levels ? " and floors" : ""}: OpenStreetMap. ${HIGH} No open photo of this building was found. The walls, windows, door, canopy, colors and what stands on the roof are typical ones for a school of this kind, not seen here.` }])),
});
