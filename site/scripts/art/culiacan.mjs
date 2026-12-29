// Landmarks of Culiacán as 3D models: the bandstand and paving beside the cathedral, Paseo del Ángel, the MIA theater, the clock of Parque Revolución, La Lomita, the river park with its footbridges, the lily pond and the sports grounds.
// Outlines and paths are from OpenStreetMap (ODbL). Heights and details are estimated from openly licensed photos: by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) and on Wikimedia Commons. Each model names its own.
// Stained glass, lettering, advertising and flags are left out. Keep them so.
// Run after npm run new, with: node site/scripts/art/culiacan.mjs [model id ...]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cross, glb, round, shape as plainShape, sub } from "./tools.mjs";

const { PI, cos, sin, min, max, floor, hypot } = Math;
const folder = new URL("../../../places/mx/culiacan/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const place = read("place.json"), [LAT, LON] = place.center, KY = 111320, KX = KY * cos((LAT * PI) / 180);
let scene = read("scene.json");
const { hills } = scene, { half, across } = hills, cell = (2 * half) / (across - 1), up = new Float32Array(hills.steps.length), smooth = groundFrom(hills);
hills.steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
/** Meters east and north of the map's center. */
const xy = ([lat, lon]) => [(lon - LON) * KX, (lat - LAT) * KY], photo = (n) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.replaceAll(" ", "_"))}`;

/** The ground as it is drawn: two flat triangles in each square. */
function ground(x, y) {
  const c = (x + half) / cell, r = (half - y) / cell, i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i, [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]];
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}
const cut = (ring, f) => { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q); if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) out.push(p.map((v, k) => v + ((q[k] - v) * a) / (a - b))); }); return out; };
/** Cuts a triangle along the ground's own triangles, so paving lies exactly on it. */
function cells(three) {
  const C = ([x]) => (x + half) / cell, R = ([, y]) => (half - y) / cell, c = three.map(C), r = three.map(R), out = [];
  for (let i = floor(min(...c)); i <= floor(max(...c)); i++) for (let j = floor(min(...r)); j <= floor(max(...r)); j++) {
    let ring = three;
    for (const f of [(p) => C(p) - i, (p) => i + 1 - C(p), (p) => R(p) - j, (p) => j + 1 - R(p)]) if (ring.length) ring = cut(ring, f);
    if (ring.length < 3) continue;
    const side = (p) => C(p) - i + R(p) - j - 1;
    for (const f of [side, (p) => -side(p)]) { const piece = cut(ring, f); if (piece.length > 2) out.push(piece); }
  }
  return out;
}
/** The shared shape, with bars whose sides point outward. The shared ones point inward, so they look dark up close. */
function shape() {
  const s = plainShape();
  s.bar = (...a) => { const one = plainShape(); one.bar(...a); for (const [m, p] of one.sets) for (let i = 0; i < p.length; i += 9) s.tri(m, p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6)); };
  return s;
}
function pave(s, ring, material, height) {
  for (const face of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) for (const part of cells(face.map((i) => ring[i]))) {
    const at = part.map(([x, y]) => [x, ground(x, y) + height, -y]);
    for (let i = 2; i < at.length; i++) { const t = cross(sub(at[i - 1], at[0]), sub(at[i], at[0]))[1]; if (Math.abs(t) > 1e-4) s.tri(material, at[0], t > 0 ? at[i - 1] : at[i], t > 0 ? at[i] : at[i - 1]); }
  }
}
const area = (r) => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0) / 2, ccw = (r) => (area(r) > 0 ? r : [...r].reverse());
/** Moves every side of a convex ring inward. */
function inset(ring, d) {
  let out = ccw(ring); const r = out;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; out = cut(out, (v) => (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1] - d); });
  return out;
}
const strip = ([a, b], [c, d], w) => { const l = hypot(c - a, d - b), nx = (-(d - b) / l) * w / 2, ny = ((c - a) / l) * w / 2; return [[a + nx, b + ny], [a - nx, b - ny], [c - nx, d - ny], [c + nx, d + ny]]; };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), len = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);
/** A raised bed: a stone curb around planted ground. */
function bed(s, ring, curb = "stone #b9ad97", green = "plain #5b8046") {
  const r = ccw(ring), inner = inset(r, 0.35);
  pave(s, inner, green, 0.3);
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = max(1, Math.round(len(p, q) / 8)); for (let k = 0; k < n; k++) { const a = lerp(p, q, k / n), b = lerp(p, q, (k + 1) / n); s.bar(curb, [a[0], ground(...a) + 0.15, -a[1]], [b[0], ground(...b) + 0.15, -b[1]], 0.35, 0.42); } });
}
function bench(s, [x, y], [tx, ty], color = "paint #2c4a3e") {
  const l = hypot(tx, ty), t = [tx / l, ty / l], n = [-t[1], t[0]], g = ground(x, y), at = (a, b, h) => [x + t[0] * a + n[0] * b, g + h, -(y + t[1] * a + n[1] * b)];
  s.bar(color, at(-0.9, 0, 0.45), at(0.9, 0, 0.45), 0.45, 0.06); s.bar(color, at(-0.9, 0.25, 0.75), at(0.9, 0.25, 0.75), 0.05, 0.4);
  for (const a of [-0.8, 0.8]) s.bar(color, at(a, 0.05, 0), at(a, 0.05, 0.45), 0.08, 0.4);
}
const bollard = (s, [x, y]) => { const g = ground(x, y); s.skin("metal #2d3032", [round(0.11, g, 8, x, -y), round(0.11, g + 0.85, 8, x, -y), round(0.05, g + 0.95, 8, x, -y)]); };

// ---------------------------------------------------------------- the square north of the cathedral
const KIOSK = xy([24.8094079, -107.3943943]);
/** The bandstand: a cream stone base with steps, eight green iron columns, a railing and a low eight-sided roof with a lantern. */
function bandstand(s, fine) {
  const [x, y] = KIOSK, g = ground(x, y), z = -y, GREEN = "metal #1f5b4a", DEEP = "metal #2f4a42", CREAM = "stone #dccdb0", TOP = "stone #d8d3c8", oct = (r, h) => round(r, g + h, 8, x, z).map(([a, b, c]) => { const t = PI / 8, u = a - x, v = c - z; return [x + u * cos(t) - v * sin(t), b, z + u * sin(t) + v * cos(t)]; });
  s.skin(CREAM, [oct(5.6, -0.3), oct(5.1, 1.5)]); s.skin(TOP, [oct(5.35, 1.5), oct(5.35, 1.65)], { base: true });
  const post = oct(4.75, 0);
  post.forEach(([a, , c], i) => {
    const [b, , d] = post[(i + 1) % 8];
    if (fine) { s.skin(GREEN, [[0.2, 1.65], [0.2, 2.3], [0.11, 2.5], [0.09, 4.9], [0.2, 5.2], [0.24, 5.5]].map(([r, h]) => round(r, g + h, 8, a, c))); } else s.bar(GREEN, [a, g + 1.65, c], [a, g + 5.5, c], 0.26);
    // The brackets under the eaves, and the railing. The side with the steps stays open.
    if (fine) for (const k of [0.1, 0.9]) s.bar(GREEN, [a + (b - a) * (k < 0.5 ? 0 : 1), g + 4.7, c + (d - c) * (k < 0.5 ? 0 : 1)], [a + (b - a) * (k < 0.5 ? 0.24 : 0.76), g + 5.45, c + (d - c) * (k < 0.5 ? 0.24 : 0.76)], 0.06, 0.12);
    if (i === 7) return;
    for (const h of fine ? [1.8, 2.65] : [2.6]) s.bar(GREEN, [a, g + h, c], [b, g + h, d], 0.07, fine ? 0.07 : 0.2);
    if (fine) for (let k = 1; k < 16; k++) { const p = [a + ((b - a) * k) / 16, c + ((d - c) * k) / 16]; s.bar(GREEN, [p[0], g + 1.75, p[1]], [p[0], g + 2.65, p[1]], 0.035); }
  });
  s.skin(DEEP, [oct(6.05, 5.45), oct(6.15, 5.95)], { base: true, cap: false }); s.skin("metal #3d6358", [oct(6.15, 5.95), oct(1.5, 7.1)]);
  s.skin(GREEN, [oct(1.15, 7), oct(1.1, 8)]); s.skin("metal #3d6358", [oct(1.5, 8), oct(0.12, 8.9), oct(0.06, 9.5)], { base: true });
  if (fine) {
    oct(6.15, 6).forEach(([a, h, c], i, r) => { const [b, , d] = r[(i + 1) % 8]; s.bar(GREEN, [a, h + 0.3, c], [b, h + 0.3, d], 0.04); for (let k = 0; k < 12; k++) { const p = [a + ((b - a) * k) / 12, c + ((d - c) * k) / 12]; s.bar(GREEN, [p[0], h, p[1]], [p[0], h + (k ? 0.34 : 0.75), p[1]], 0.05); } });
    s.bar(DEEP, [x, g + 4.7, z], [x, g + 6.6, z], 0.05); for (let k = 0; k < 6; k++) s.skin("lamp #fff1cf", [[0.05, 4.4], [0.17, 4.55], [0.05, 4.72]].map(([r, h]) => round(r, g + h, 6, x + 0.6 * cos((k * PI) / 3), z + 0.6 * sin((k * PI) / 3))));
  }
  // Nine steps on the east side, wider at the foot.
  for (let k = 0; k < 8; k++) { const o = 4.9 + (8 - k) * 0.32; s.box(TOP, x + o / 2 + 2, z, o - 4, 2.9 + (k < 2 ? 1.2 - k * 0.6 : 0), g - 0.2, g + 0.19 * (k + 1)); }
}
const SQUARE = [[24.8090536, -107.3945102], [24.8095522, -107.3946094], [24.8096688, -107.3938982], [24.8091701, -107.393799]].map(xy), INNER = [[24.8091398, -107.3944237], [24.8094826, -107.3944923], [24.809569, -107.3939969], [24.8092247, -107.3939221]].map(xy);
const PASEO = [[24.8094041, -107.3917591], [24.8093317, -107.3917458], [24.8091983, -107.3925951], [24.8090396, -107.3936043], [24.8091328, -107.3936215], [24.8092801, -107.3926102]].map(xy);
function square() {
  const s = shape(), light = shape(), PAVING = "stone #c9c0ae", BAND = "stone #a99c86";
  pave(s, grow(SQUARE, 2.6), PAVING, 0.05);
  // Planted beds between the outer walk and the open middle. Their corners stay clear for the diagonal paths.
  SQUARE.forEach((p, i) => { const j = (i + 1) % 4, q = SQUARE[j], r = inset([p, q, INNER[j], INNER[i]], 1.5); if (r.length > 2 && Math.abs(area(r)) > 12) { bed(s, r); } });
  INNER.forEach((p, i) => { const q = INNER[(i + 1) % 4], n = floor(len(p, q) / 6); pave(s, strip(p, q, 0.45), BAND, 0.075); for (let k = 1; k < n; k++) { const c = lerp(p, q, k / n), m = lerp(INNER[0], INNER[2], 0.5), d = [m[0] - c[0], m[1] - c[1]], t = [q[0] - p[0], q[1] - p[1]], w = 0.9 / hypot(...d); if (len(c, KIOSK) > 8.5) bench(s, [c[0] + d[0] * w, c[1] + d[1] * w], [-t[0], -t[1]]); } });
  // The walk between the square and the cathedral, and the cathedral's forecourt.
  pave(s, strip(...[[24.8090855, -107.3936128], [24.8089407, -107.3946217]].map(xy), 7), BAND, 0.055);
  pave(s, [[24.8085659, -107.3944047], [24.8087879, -107.3944394], [24.8087779, -107.3945114], [24.8085559, -107.3944767]].map(xy), PAVING, 0.05);
  bandstand(s, true); bandstand(light, false);
  // Paseo del Ángel, the street for walking behind the cathedral.
  pave(s, PASEO, "stone #bfae98", 0.05);
  const mid = [lerp(PASEO[3], PASEO[4], 0.5), lerp(PASEO[2], PASEO[5], 0.5), lerp(PASEO[1], PASEO[0], 0.5)];
  for (let i = 0; i < 2; i++) { const [a, b] = [mid[i], mid[i + 1]], l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]]; for (let k = 4; k < l; k += 8) { const c = [a[0] + d[0] * k, a[1] + d[1] * k]; pave(s, strip([c[0] - n[0] * 4.4, c[1] - n[1] * 4.4], [c[0] + n[0] * 4.4, c[1] + n[1] * 4.4], 0.6), "stone #8f7f6c", 0.075); } }
  for (const [a, b] of [[PASEO[3], PASEO[4]], [PASEO[1], PASEO[0]]]) for (let k = 0; k < 7; k++) bollard(s, lerp(a, b, (k + 0.5) / 7));
  return { s, light, at: KIOSK };
}
/** Moves every side of a convex ring outward. */
function grow(ring, d) {
  const r = ccw(ring), line = r.map((p, i) => { const q = r[(i + 1) % r.length], l = len(p, q), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; return [[p[0] + n[0] * d, p[1] + n[1] * d], [q[0] + n[0] * d, q[1] + n[1] * d]]; });
  return line.map(([a, b], i) => { const [c, e] = line[(i + r.length - 1) % r.length], D = (a[0] - b[0]) * (c[1] - e[1]) - (a[1] - b[1]) * (c[0] - e[0]), P = a[0] * b[1] - a[1] * b[0], Q = c[0] * e[1] - c[1] * e[0]; return [(P * (c[0] - e[0]) - (a[0] - b[0]) * Q) / D, (P * (c[1] - e[1]) - (a[1] - b[1]) * Q) / D]; });
}

// ---------------------------------------------------------------- the MIA theater and museum
/** A box in a building's own directions: u along `a` to `b`, v to the left of it. */
function frame(a, b) {
  const l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]], p = (u, v, h) => [a[0] + d[0] * u + n[0] * v, h, -(a[1] + d[1] * u + n[1] * v)];
  return { l, p, box: (s, m, u0, v0, u1, v1, h0, h1) => s.skin(m, [h0, h1].map((h) => [p(u0, v0, h), p(u1, v0, h), p(u1, v1, h), p(u0, v1, h)]), { base: true }) };
}
function mia() {
  // Drawn 13 m high and stretched to the 15.5 m of the satellite heights.
  // Along the front on Avenida Paliza from north to south, so v runs into the block, to the east.
  const s = shape(), light = shape(), f = frame(xy([24.8094015, -107.3936338]), xy([24.809179, -107.3936092])), L = f.l, D = 47.5, g = ground(...xy([24.80931, -107.39339])), WALL = "concrete #d9d6cd", BEAM = "concrete #b7b1a5", GLASS = "glass #86a9b4", BAR = "metal #e3e8e8", DARK = "glass #37434a";
  for (const [t, fine] of [[s, true], [light, false]]) {
    f.box(t, WALL, 0, 9, L, D, g - 0.3, g + 12.6);
    f.box(t, DARK, 0.4, 3.4, L - 0.4, 9.2, g - 0.3, g + 5.7); f.box(t, BEAM, 0, 0, L, 9.2, g + 5.7, g + 7.2); f.box(t, GLASS, 0.15, 0.5, L - 0.15, 9.4, g + 7.2, g + 13);
    f.box(t, BEAM, 0, 1.2, L, 9, g + 2.95, g + 3.3);
    if (!fine) continue;
    for (const u of [0.35, L / 3, (2 * L) / 3, L - 0.35]) f.box(s, BEAM, u - 0.3, 1.4, u + 0.3, 2, g - 0.3, g + 5.7);
    for (let k = 0; k <= 14; k++) { const u = 0.15 + ((L - 0.3) * k) / 14; s.bar(BAR, f.p(u, 0.47, g + 7.2), f.p(u, 0.47, g + 13), 0.09); }
    for (let k = 0; k <= 4; k++) { const h = g + 7.25 + 1.44 * k; s.bar(BAR, f.p(0.15, 0.47, h), f.p(L - 0.15, 0.47, h), 0.09); }
    // The slanted braces behind the glass, which the photo shows as large triangles.
    for (let k = 0; k < 6; k++) { const a = 0.3 + ((L - 0.6) * k) / 6, b = 0.3 + ((L - 0.6) * (k + 1)) / 6; s.bar("metal #f2f4f3", f.p(a, 0.4, g + (k % 2 ? 12.9 : 7.3)), f.p(b, 0.4, g + (k % 2 ? 7.3 : 12.9)), 0.2); }
    s.bar(BAR, f.p(0, 1.25, g + 4.2), f.p(L, 1.25, g + 4.2), 0.07); for (let k = 0; k <= 24; k++) s.bar(BAR, f.p((L * k) / 24, 1.25, g + 3.3), f.p((L * k) / 24, 1.25, g + 4.2), 0.04);
    for (let k = 0; k < 9; k++) { const [x, , z] = f.p((L * (k + 0.5)) / 9, -2.4, 0); bollard(s, [x, -z]); }
  }
  for (const t of [s, light]) for (const p of t.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] = g + (p[i] - g) * 1.19;
  return { s, light, at: xy([24.80931, -107.39339]) };
}

// ---------------------------------------------------------------- Parque Revolución
function revolution() {
  const s = shape(), light = shape(), PARK = [[24.8030962, -107.3931652], [24.8030651, -107.3941592], [24.8022596, -107.3941011], [24.8024467, -107.3931738]].map(xy), CLOCK = xy([24.80253, -107.39367]), JETS = xy([24.8024932, -107.3938631]), SLAB = "stone #a5a4a3", hub = [24.8026443, -107.3937561];
  pave(s, PARK, "plain #5f8348", 0.035);
  // The mapped walks, and the open paved middle around the fountain and the clock.
  const walks = [[[24.8024154, -107.3930348], [24.8024664, -107.3932544], [24.8026232, -107.3934389], hub, [24.802807, -107.3938077], [24.8030202, -107.3938735]], [hub, [24.8026329, -107.3940768], [24.80229, -107.3940768]], [[24.8026232, -107.3934389], [24.8027025, -107.3933659], [24.8027673, -107.3930599]]];
  let level = 0.05; for (const w of walks) for (let i = 0; i + 1 < w.length; i++) { const [a, b] = [xy(w[i]), xy(w[i + 1])], ring = PARK.reduce((r, p, k) => { const c = ccw(PARK), q = c[(k + 1) % 4], o = c[k]; return r.length ? cut(r, (v) => -(q[1] - o[1]) * (v[0] - o[0]) + (q[0] - o[0]) * (v[1] - o[1])) : r; }, strip(a, b, 4.5)); if (ring.length > 2) pave(s, ring, SLAB, (level += 0.002)); }
  const disc = (r, [x, y], n = 28) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);
  pave(s, disc(20, lerp(CLOCK, JETS, 0.5)), SLAB, 0.075); pave(s, disc(6.5, JETS), "stone #8b8d92", 0.09);
  bed(s, disc(3.2, CLOCK, 10), "stone #8a4f3d");
  for (let k = 0; k < 8; k++) { const [x, y] = disc(3.6, JETS, 8)[k], g = ground(x, y); s.skin("glass #dcecf2", [[0.05, 0.08], [0.09, 0.9], [0.02, 1.35]].map(([r, h]) => round(r, g + h, 5, x, -y))); }
  // Concrete chess tables with their stools.
  for (let k = 0; k < 6; k++) { const c = lerp(CLOCK, JETS, 0.5), a = PI * (0.62 + k * 0.1), x = c[0] + 16.5 * cos(a), y = c[1] + 16.5 * sin(a), g = ground(x, y); s.box("concrete #a39e95", x, -y, 0.5, 0.5, g, g + 0.72); s.box("concrete #bcb7ad", x, -y, 1.1, 1.1, g + 0.72, g + 0.82); for (const d of [-1, 1]) s.box("concrete #a39e95", x + d * 1.05, -y, 0.42, 0.42, g, g + 0.45); }
  const [x, y] = CLOCK, g = ground(x, y), z = -y;
  for (const t of [s, light]) {
    const STONE = "stone #d8c8a8", DARK = "stone #4b4c55", box = (m, w, a, b) => t.box(m, x, z, w, w, g + a, g + b);
    box(DARK, 2.1, -0.2, 1.9); box(STONE, 1.9, 1.9, 7.2); box(STONE, 2.3, 7.2, 7.5); box(STONE, 2.5, 7.5, 10.1); box(STONE, 2.7, 10.1, 10.35); box(DARK, 2.2, 10.35, 11.4);
    if (t !== s) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const on = (u, h, o) => [x + dx * o + dz * u, g + h, z + dz * o - dx * u], ring = Array.from({ length: 24 }, (_, i) => on(0.86 * cos((i / 24) * 2 * PI), 8.8 + 0.86 * sin((i / 24) * 2 * PI), 1.27));
      ring.forEach((p, i) => s.tri("lamp #f7f3e6", on(0, 8.8, 1.27), p, ring[(i + 1) % 24]));
      for (let i = 0; i < 12; i++) { const a = (i / 6) * PI; s.bar("metal #22262b", on(0.68 * cos(a), 8.8 + 0.68 * sin(a), 1.29), on(0.8 * cos(a), 8.8 + 0.8 * sin(a), 1.29), 0.05); }
      s.bar("metal #22262b", on(0, 8.8, 1.3), on(0.3, 9.15, 1.3), 0.07); s.bar("metal #22262b", on(0, 8.8, 1.3), on(-0.2, 9.42, 1.3), 0.05);
      s.quad(DARK, on(-0.45, 2.3, 0.97), on(0.45, 2.3, 0.97), on(0.45, 6.8, 0.97), on(-0.45, 6.8, 0.97));
    }
  }
  return { s, light, at: CLOCK };
}

/** A flat piece that faces away from a spot. Its back is left out, because two sides in one place darken each other up close. */
function away(t, m, from, ...q) {
  const n = cross(sub(q[1], q[0]), sub(q[2], q[0])), l = hypot(...n) > 1e-6 ? n : cross(sub(q[2], q[0]), sub(q[3], q[0])), c = [0, 1, 2].map((k) => q.reduce((a, p) => a + p[k], 0) / q.length - from[k]);
  t.quad(m, ...(l[0] * c[0] + l[1] * c[1] + l[2] * c[2] >= 0 ? q : [...q].reverse()));
}

// ---------------------------------------------------------------- La Lomita
/** The church on its hill: a white folded concrete roof that comes down to the ground between tall triangles of glass. */
function lomita() {
  const s = shape(), light = shape(), N = xy([24.7897152, -107.393496]), S = xy([24.7891607, -107.3934625]), f = frame(N, S), g = ground(...lerp(N, S, 0.5)), W = 11.7, WHITE = "paint #eeebe3", UNDER = "paint #cbc7bd", GLASS = "glass #3f4a63", MULLION = "metal #2e2f35", WALL = "stone #e0d2b0";
  // Meters from the entrance at the north end, the height of the ridge, and the height where the side ends: 0 is a foot on the ground, 10.8 the tip of a window.
  const line = [[0.6, 19.6, 0], [3.4, 18.2, 0], [13, 14.6, 10.8], [21.6, 17.8, 0], [25, 18.8, 0], [28.4, 17.8, 0], [36.8, 15, 10.8], [45.4, 20.4, 0], [48.4, 22, 0], [52, 18.6, 1.5], [61, 8.4, 6.5]];
  for (const [t, n, fine] of [[s, 8, true], [light, 3, false]]) for (const side of [-1, 1]) {
    const at = (i, a, b, drop) => { const [A, B] = [line[i], line[i + 1]], u = A[0] + (B[0] - A[0]) * a, ridge = A[1] + (B[1] - A[1]) * a, foot = A[2] + (B[2] - A[2]) * a; return f.p(u, side * W * b, g + ridge + (foot - ridge) * b - drop - (b === 1 && foot < 0.5 ? 0.6 : 0)); };
    for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      const top = [at(i, j / n, k / n, 0), at(i, (j + 1) / n, k / n, 0), at(i, (j + 1) / n, (k + 1) / n, 0), at(i, j / n, (k + 1) / n, 0)], back = [...top].reverse();
      // Only the outside, and the underside where the south end hangs free. A second sheet would darken the first.
      t.quad(WHITE, ...(side > 0 ? top : back)); if (fine && i > 7) t.quad(UNDER, ...(side > 0 ? back : top).map(([x, y, z]) => [x, y - 0.3, z]));
    }
    // Glass between the feet, over a low wall.
    for (const [a, tip, b] of [[1, 2, 3], [5, 6, 7]]) {
      const v = side * (W - 0.7), [p, q, r] = [f.p(line[a][0], v, g - 0.4), f.p(line[b][0], v, g - 0.4), f.p(line[tip][0], v, g + 10.5)];
      away(t, GLASS, f.p(line[tip][0], 0, g), p, q, r, r);
      f.box(t, WALL, line[a][0] + 1.6, v - 0.2, line[b][0] - 1.6, v + 0.2, g - 0.4, g + 2.3);
      if (fine) for (let k = 1; k < 10; k++) { const base = lerp(p, q, k / 10), h = 1 - Math.abs(k / 10 - 0.5) * 2; s.bar(MULLION, base, [base[0], g - 0.4 + 10.9 * h * 0.97, base[2]], 0.09); }
      if (fine) for (let k = 1; k < 6; k++) { const h = k / 6; s.bar(MULLION, lerp(p, r, h), lerp(q, r, h), 0.09); }
    }
    // The thick edge of the roof over the entrance.
    t.bar(WHITE, f.p(0.5, side * W, g - 0.4), f.p(0.5, 0, g + 19.3), 0.9, 0.9);
  }
  // The entrance: doors, a plain wall, and one tall triangle of glass up to the ridge.
  for (const t of [s, light]) {
    const half = (h) => (W - 1) * (1 - h / 18.4), front = (m, v0, v1, w0, w1, h0, h1, u) => { const q = [f.p(u, v0, g + h0), f.p(u, v1, g + h0), f.p(u, w1, g + h1), f.p(u, w0, g + h1)]; away(t, m, f.p(20, 0, g + 5), ...q); };
    // In small pieces, because shade is kept only at corners.
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { const [h0, h1] = [j * 1.6 - 0.4, (j + 1) * 1.6 - 0.4], v = (k, h) => (k / 6 - 1) * (half(h) - 0.5); front(WALL, v(i, h0), v(i + 1, h0), v(i, h1), v(i + 1, h1), h0, h1, 1.6); } front(GLASS, -half(6), half(6), -0.05, 0.05, 6, 18.2, 1.7);
    front("wood #4a3426", -4.4, 4.4, -4.4, 4.4, 0, 2.6, 1.5);
    if (t !== s) continue;
    for (let k = -5; k <= 5; k++) { const v = k * 1.15, top = 18.2 * (1 - Math.abs(v) / (W - 1)); if (top > 6.4) s.bar(MULLION, f.p(1.6, v, g + 6), f.p(1.6, v, g + top), 0.1); }
    for (let h = 6; h < 17; h += 1.3) s.bar(MULLION, f.p(1.6, -half(h), g + h), f.p(1.6, half(h), g + h), 0.1);
    f.box(s, "stone #c9b98f", -3.4, -5.5, 1.2, 5.5, g - 0.4, g + 0.3); f.box(s, "stone #c9b98f", -2.4, -5, 1.2, 5, g + 0.3, g + 0.5);
  }
  return { s, light, at: lerp(N, S, 0.5) };
}
/** The terrace around it with the great concrete cross, clipped trees in planters and the long stairs down to the street. */
function terrace() {
  const s = shape(), light = shape(), EDGE = [[24.7899167, -107.3935032], [24.7898779, -107.3938509], [24.7897231, -107.3938873], [24.789313, -107.3939107]].map(xy), SLAB = "stone #b5aca3", STEP = "stone #cdc5b8", LINE = "stone #8f877c", CROSS = xy([24.78977, -107.39371]), CON = "concrete #b9b6ae";
  pave(s, [[24.7899167, -107.3935032], [24.7898779, -107.3938509], [24.7897231, -107.3938873], [24.789313, -107.3939107], [24.7893475, -107.3935868], [24.789702, -107.393609], [24.7897284, -107.3933831], [24.7897999, -107.3933918], [24.7899269, -107.3933947]].map(xy), SLAB, 0.05);
  for (let i = 0; i + 1 < EDGE.length; i++) { const [a, b] = [EDGE[i], EDGE[i + 1]], n = Math.round(len(a, b) / 2.2), up = (p, h) => [p[0], ground(...p) + h, -p[1]]; for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n); if (i === 0 && k < 3) continue; s.bar("metal #2e3033", up(p, 0), up(p, 1.05), 0.07); for (const h of [0.55, 1.05]) s.bar("metal #2e3033", up(p, h), up(q, h), 0.05); } }
  // More than a hundred steps, laid on the slope as it is drawn.
  const way = [[24.790715, -107.3935625], [24.7902167, -107.3935206], [24.7899167, -107.3935032]].map(xy);
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [way[i], way[i + 1]], l = len(a, b), n = Math.round(l / 0.75), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], side = [-d[1], d[0]];
    pave(s, strip(a, b, 5.6), STEP, 0.06); for (let k = 0; k < n; k++) { const c = lerp(a, b, (k + 0.5) / n); pave(s, strip([c[0] - side[0] * 2.5, c[1] - side[1] * 2.5], [c[0] + side[0] * 2.5, c[1] + side[1] * 2.5], 0.16), LINE, 0.08); }
    for (const e of [-2.8, 2.8]) for (let k = 0; k < 14; k++) { const p = lerp(a, b, k / 14), q = lerp(a, b, (k + 1) / 14), up = ([x, y]) => [x + side[0] * e, ground(x + side[0] * e, y + side[1] * e) + 0.35, -(y + side[1] * e)]; s.bar("concrete #c9c2b4", up(p), up(q), 0.35, 0.8); }
  }
  // The cross stands on two legs that lean together under its arms.
  const [x, y] = CROSS, g = ground(x, y), z = -y, at = (u, w, h) => [x + u, g + h, z + w];
  for (const t of [s, light]) {
    t.box(CON, x, z, 7.4, 4.2, g - 0.4, g + 0.45);
    const post = (rows) => t.skin(CON, rows.map(([u, h, a, b]) => [at(u - a, b, h), at(u + a, b, h), at(u + a, -b, h), at(u - a, -b, h)]), { base: true });
    for (const e of [-1, 1]) post([[e * 1.75, 0.4, 0.95, 0.8], [e * 0.5, 25.8, 0.5, 0.6]]);
    post([[0, 25, 1.05, 0.65], [0, 27, 0.95, 0.65], [0, 33, 0.3, 0.3]]);
    for (const e of [-1, 1]) { const r = (u, lo, hi, b) => [at(e * u, b, lo), at(e * u, -b, lo), at(e * u, -b, hi), at(e * u, b, hi)], A = r(0.2, 25, 27, 0.9), B = r(7.2, 26.1, 26.6, 0.4); t.skin(CON, e > 0 ? [A, B] : [[...A].reverse(), [...B].reverse()]); }
  }
  // Round clipped trees in square planters, as the photos show them on the west side.
  for (const [a, o] of [[24.78972, -107.39379], [24.78982, -107.39378], [24.78981, -107.39360], [24.78958, -107.39382], [24.78958, -107.39371], [24.78948, -107.39383], [24.78948, -107.39371], [24.78939, -107.39382], [24.78940, -107.39371]]) {
    const [p, q] = xy([a, o]), h = ground(p, q); s.box("stone #ded7c8", p, -q, 1.7, 1.7, h - 0.1, h + 0.3); s.skin("paint #e9e6df", [round(0.13, h + 0.3, 6, p, -q), round(0.11, h + 2.1, 6, p, -q)]); s.skin("plain #46703a", [[0.5, 1.9], [1.5, 2.3], [1.7, 2.9], [1.4, 3.5], [0.5, 3.8]].map(([r, k]) => round(r, h + k, 10, p, -q)), { base: true });
  }
  return { s, light, at: CROSS };
}

// ---------------------------------------------------------------- the stadiums
/** A building's own directions from a spot: u is turned `deg` from the east, counterclockwise, and v is to its left. */
function turned(spot, deg) {
  const [x, y] = xy(spot), a = (deg * PI) / 180, c = cos(a), d = sin(a), flat = ([u, v]) => [x + u * c - v * d, y + u * d + v * c], g = ground(x, y);
  return { g, flat, p: ([u, v], h) => { const [e, n] = flat([u, v]); return [e, g + h, -n]; } };
}
/** One slope of seats between two lines of points, closed at the back, the front and the ends. Both lines run the same way, with the field on the left. */
function tier(t, f, m, front, back, h0, h1, { wall = "concrete #b9b3a8", foot = -0.5, aisles = 0 } = {}) {
  for (let i = 0; i + 1 < front.length; i++) {
    const [a, b, c, d] = [front[i], front[i + 1], back[i + 1], back[i]], mid = f.p(lerp(lerp(a, c, 0.5), lerp(b, d, 0.5), 0.5), (foot + h0) / 2), face = (k, ...q) => away(t, k, mid, ...q);
    face(m, f.p(b, h0), f.p(a, h0), f.p(d, h1), f.p(c, h1)); face(wall, f.p(d, foot), f.p(c, foot), f.p(c, h1), f.p(d, h1)); face(wall, f.p(b, foot), f.p(a, foot), f.p(a, h0), f.p(b, h0));
    if (i === 0) face(wall, f.p(a, foot), f.p(d, foot), f.p(d, h1), f.p(a, h0)); if (i + 2 === front.length) face(wall, f.p(b, foot), f.p(c, foot), f.p(c, h1), f.p(b, h0));
    const n = aisles && Math.round(len(a, b) / aisles); for (let k = 1; k < n; k++) t.bar("concrete #8d887e", f.p(lerp(a, b, k / n), h0 + 0.12), f.p(lerp(d, c, k / n), h1 + 0.12), 0.9, 0.12);
  }
}
const slab = (t, f, m, ring, h0, h1) => t.skin(m, [h0, h1].map((h) => ccw(ring).map((q) => f.p(q, h))), { base: true });
function dorados() {
  // u runs north along the field, v to the west, where the roof is. The river is on the east side.
  const s = shape(), light = shape(), f = turned([24.830474, -107.404261], 96.3), YEL = "paint #d9a83a", BLUE = "paint #2f4a86", CON = "concrete #c3bcb0", ROOF = "metal #a8685c", L = 57.5, H = 37.5;
  for (const [t, fine] of [[s, true], [light, false]]) {
    const o = { aisles: fine ? 9 : 0 };
    // The two ends: yellow seats, and a steep blue deck above them.
    for (const e of [1, -1]) { const run = (u) => e > 0 ? [[u, -H], [u, H]] : [[-u, H], [-u, -H]]; tier(t, f, YEL, run(L + 6), run(L + 27), 1.6, 11.5, o); tier(t, f, BLUE, run(L + 28), run(L + 43), 12.5, 20.5, { ...o, foot: 10.5 }); if (fine) for (let k = 0; k <= 8; k++) for (const u of [L + 31, L + 41]) { const v = -H + (k * 2 * H) / 8; s.bar(CON, f.p([e * u, v], -0.4), f.p([e * u, v], u > L + 35 ? 19 : 13), 0.8); } }
    // The west side: two tiers, boxes and a long roof on tall posts.
    const run = (v) => [[L - 2, v], [-L + 2, v]];
    tier(t, f, YEL, run(H + 5), run(H + 17), 1.4, 6, o); tier(t, f, YEL, run(H + 18), run(H + 31), 7, 13.5, o); slab(t, f, "paint #e6e2d8", [[L - 2, H + 31], [L - 2, H + 37], [-L + 2, H + 37], [-L + 2, H + 31]], -0.4, 15.5);
    { const a = [[L, H + 13], [-L, H + 13]], b = [[L, H + 38], [-L, H + 38]], q = (h) => [f.p(a[0], 19.4 + h), f.p(b[0], 17.6 + h), f.p(b[1], 17.6 + h), f.p(a[1], 19.4 + h)]; away(t, ROOF, f.p([0, H + 25], 0), ...q(0.4)); if (fine) away(t, "metal #d8d3ca", f.p([0, H + 25], 60), ...q(0)); }
    for (let k = 0; k <= 12; k += fine ? 1 : 3) { const u = -L + (k * 2 * L) / 12; t.bar("paint #ece9e2", f.p([u, H + 36], -0.4), f.p([u, H + 36], 22), 0.9); if (fine) t.bar("paint #ece9e2", f.p([u, H + 36], 21.6), f.p([u, H + 14], 19.9), 0.35); }
    // The low east side along the river, with boxes and a row of bare posts.
    const low = (v) => [[-L + 2, -v], [L - 2, -v]];
    tier(t, f, YEL, low(H + 5), low(H + 13), 1.4, 5, o); slab(t, f, "paint #ddd2b4", [[-L + 2, -H - 13], [L - 2, -H - 13], [L - 2, -H - 19], [-L + 2, -H - 19]], -0.4, 7.6);
    if (fine) for (let k = 0; k <= 14; k++) { const u = -L + 2 + (k * (2 * L - 4)) / 14; s.bar(CON, f.p([u, -H - 18], 7), f.p([u, -H - 18], 12), 0.7); }
    // Round low buildings fill the two west corners.
    for (const e of [1, -1]) slab(t, f, "paint #b77f72", [[e * (L + 2), H + 4], ...Array.from({ length: 8 }, (_, k) => { const a = (k / 7) * (PI / 2); return [e * (L + 2 + 30 * cos(a)), H + 4 + 30 * sin(a)]; })], -0.4, 5.5);
    for (const e of [1, -1]) t.skin("paint #2f5fa8", [2.6, 2.6].map((r, i) => round(r, 0, 12).map(([a, , b]) => f.p([e * (L + 9) + a, -H - 9 + b], i * 13 - 0.3)).reverse()));
  }
  const field = (r, m, h) => pave(s, ccw(r.map(f.flat)), m, h), box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  field(box(-L - 6, -H - 5, L + 6, H + 5), "plain #5f8f3c", 0.05); for (let k = 0; k < 6; k++) field(box(-L + 2 + k * 18.6, -H + 3, -L + 11.3 + k * 18.6, H - 3), "plain #6a9c43", 0.065);
  const W = "paint #f2f2ee", ln = (a, b) => field(strip(a, b, 0.22), W, 0.085), X = 52.5, Y = 34;
  for (const [a, b] of [[[-X, -Y], [X, -Y]], [[X, -Y], [X, Y]], [[X, Y], [-X, Y]], [[-X, Y], [-X, -Y]], [[0, -Y], [0, Y]]]) ln(a, b);
  for (const e of [1, -1]) { ln([e * X, -20.2], [e * (X - 16.5), -20.2]); ln([e * (X - 16.5), -20.2], [e * (X - 16.5), 20.2]); ln([e * (X - 16.5), 20.2], [e * X, 20.2]); for (const v of [-3.7, 3.7]) s.bar(W, f.p([e * X, v], 0), f.p([e * X, v], 2.4), 0.14); s.bar(W, f.p([e * X, -3.7], 2.4), f.p([e * X, 3.7], 2.4), 0.14); }
  for (let k = 0; k < 28; k++) { const c = (i) => [9.15 * cos((i / 14) * PI), 9.15 * sin((i / 14) * PI)]; ln(c(k), c(k + 1)); }
  return { s, light, at: xy([24.830474, -107.404261]) };
}
function tomateros() {
  // u runs north, v west. Home plate is in the rounded northwest corner, and the scoreboard across the field in the southeast.
  const s = shape(), light = shape(), f = turned([24.798788, -107.390271], 98.2), RED = "paint #8f2f38", CON = "concrete #a9a7a3", WHITE = "paint #e9e6df", DARK = "metal #3b3a3c", SCREEN = "metal #6b5650";
  const inner = [[-96, 40], [-40, 40], [6, 38], [18, 34], [26, 27], [30, 16], [31, -20], [31, -62]], mid = [[-98, 53], [-40, 53], [12, 51], [28, 46], [39, 36], [43, 20], [43, -20], [41, -64]], back = [[-100, 69], [-40, 69], [24, 69], [43, 65.5], [56, 52], [59.5, 32], [57, -20], [52, -65]];
  const mix2 = (a, b, k) => a.map((p, i) => lerp(p, b[i], k));
  for (const [t, fine] of [[s, true], [light, false]]) {
    const o = { aisles: fine ? 10 : 0, wall: CON };
    tier(t, f, RED, inner, mid, 1.2, 6.4, o);
    // The wings are lower than the part around home plate.
    const cut2 = (l, a, b) => l.slice(a, b), up = mix2(mid, back, 0.12);
    tier(t, f, RED, cut2(up, 1, 7), cut2(back, 1, 7), 10, 17.5, { ...o, foot: 8.4 });
    for (const [a, b] of [[0, 2], [6, 8]]) tier(t, f, RED, cut2(up, a, b), cut2(back, a, b), 6.4, 13, o);
    const wall = back.map((p) => p); for (let i = 1; i < 6; i++) away(t, CON, f.p([0, 0], 5), f.p(mix2(mid, back, 0.75)[i], -0.5), f.p(mix2(mid, back, 0.75)[i + 1], -0.5), f.p(mix2(mid, back, 0.75)[i + 1], 14), f.p(mix2(mid, back, 0.75)[i], 14));
    // The white roof in waves, each held by a slanted post.
    const lip = mix2(mid, back, 0.2);
    for (let i = 1; i < 6; i++) { const n = Math.max(2, Math.round(len(back[i], back[i + 1]) / 9)); for (let k = 0; k < n; k++) { const at = (l, j, h) => f.p(lerp(l[i], l[i + 1], j / n), h), m = k + 0.5; for (const q of [[at(lip, k, 23), at(back, k, 20.2), at(back, m, 21.6), at(lip, m, 24.6)], [at(lip, m, 24.6), at(back, m, 21.6), at(back, k + 1, 20.2), at(lip, k + 1, 23)]]) away(t, WHITE, f.p([0, 0], -400), ...q); t.bar(DARK, at(wall, k, -0.5), at(back, k, 20.3), fine ? 0.8 : 1.2); if (fine) t.bar(DARK, at(lip, k, 22.7), at(back, k, 19.8), 0.3); } }
    // The curved rust-colored screen over the entrance.
    for (let i = 2; i < 5; i++) { const g0 = mix2(mid, back, 1.05), q = [f.p(g0[i], 13.5), f.p(g0[i + 1], 13.5), f.p(g0[i + 1], 20), f.p(g0[i], 20)]; away(t, SCREEN, f.p([0, 0], 10), ...q); if (fine) for (const h of [5, 9.5]) s.bar(CON, f.p(back[i], h), f.p(back[i + 1], h), 0.5, 0.9); }
    // Two stands in the outfield, with the scoreboard between them.
    tier(t, f, RED, [[-78, -66], [-20, -78]], [[-90, -90], [-20, -101]], 3, 9.5, o); tier(t, f, RED, [[-104, 28], [-99, -34]], [[-116, 30], [-119, -50]], 3, 9.5, o);
    slab(t, f, DARK, [[-86, -76], [-106, -54], [-108, -56], [-88, -78]], 6, 21); slab(t, f, "metal #1d1f24", [[-86.4, -74.6], [-104.6, -54.6], [-105.4, -55.4], [-87.2, -75.4]], 11, 20);
    for (const q of [[-84, -80], [-110, -52]]) { t.bar(DARK, f.p(q, -0.5), f.p(q, 30), 1.2); if (fine) s.bar("lamp #f7f4e8", f.p([q[0] - 2, q[1] + 2], 29), f.p([q[0] + 2, q[1] - 2], 29), 0.5, 2.6); }
  }
  const lay = (r, m, h) => pave(s, ccw(r.map(f.flat)), m, h), HOME = [16, 26], arc = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => { const a = ((a0 + ((a1 - a0) * k) / n) * PI) / 180; return [HOME[0] + r * cos(a), HOME[1] + r * sin(a)]; });
  // Warning track, grass, the dirt of the infield, then the grass inside the bases.
  lay([[30, 15], [30, -60], [-20, -77], [-77, -66], [-98, -34], [-103, 27], [-96, 39], [6, 37], [18, 33], [26, 26]], "stone #b07b4f", 0.045); lay([[27, 14], [27, -58], [-20, -72.5], [-75, -62], [-94, -32], [-99, 26], [-93, 36], [6, 34], [22, 25]], "plain #58903c", 0.06);
  lay([...arc(44, 180, 270, 14), HOME], "stone #b5764a", 0.075); const B = 27.4, near = (a, b) => [HOME[0] - a, HOME[1] - b]; lay([near(4, 4), near(B - 2, 4), near(B - 2, B - 2), near(4, B - 2)], "plain #5f9a41", 0.09); lay(arc(4, 0, 360, 16).slice(1), "stone #b5764a", 0.1); lay(Array.from({ length: 14 }, (_, k) => [near(B / 2, 0)[0] + 2.7 * cos((k / 7) * PI), near(0, B / 2)[1] + 2.7 * sin((k / 7) * PI)]), "stone #b5764a", 0.105);
  for (const e of [near(100, 0), near(0, 82)]) lay(strip(HOME, e, 0.25), "paint #f2f2ee", 0.12); for (const b of [near(B, 0), near(B, B), near(0, B)]) { const [x, y] = f.flat(b), g = ground(x, y); s.box("paint #f2f2ee", x, -y, 0.45, 0.45, g, g + 0.2); }
  return { s, light, at: xy([24.798788, -107.390271]) };
}

// ---------------------------------------------------------------- Puente Negro
/** The railway bridge: two arched iron trusses at its southeast end, plain girders on piers, and a third truss toward the northwest. */
function blackBridge() {
  const s = shape(), light = shape(), A = xy([24.8071745, -107.4079374]), B = xy([24.8103383, -107.4117167]), l = len(A, B), rails = read("rails.json"), pts = [];
  for (const [kind, ...n] of rails.tracks) { let p = [0, 0, 0]; for (let i = 0; i + 2 < n.length; i += 3) { p = p.map((v, k) => v + n[i + k]); pts.push([p[0] / 10, p[1] / 10, p[2] / 10, kind]); } }
  const near = pts.map(([x, y, h]) => { const t = ((x - A[0]) * (B[0] - A[0]) + (y - A[1]) * (B[1] - A[1])) / l, o = Math.abs((x - A[0]) * (B[1] - A[1]) - (y - A[1]) * (B[0] - A[0])) / l; return [t, h, o]; }).filter(([t, , o]) => o < 6 && t > -40 && t < l + 40).sort((a, b) => a[0] - b[0]);
  const deck = (t) => { if (!near.length) return ground(...lerp(A, B, t / l)) + 7; let i = near.findIndex((q) => q[0] >= t); if (i < 1) i = i < 0 ? near.length - 1 : 1; const [a, b] = [near[i - 1] ?? near[i], near[i]], k = b[0] === a[0] ? 0 : min(1, max(0, (t - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; };
  const d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], at = (t, v, h) => [A[0] + d[0] * t - d[1] * v, deck(t) + h, -(A[1] + d[1] * t + d[0] * v)], IRON = "metal #35322f", IN = 3.1;
  console.log(`  Rails over the bridge: ${near.length} points, ${near.map((q) => q[1]).slice(0, 5).join(" ")} m`);
  for (const [t, fine] of [[s, true], [light, false]]) {
    for (const v of [-IN, IN]) for (let k = 20; k < l - 20; k += 20) t.bar(IRON, at(k, v, -0.75), at(min(k + 20, l - 20), v, -0.75), 0.35, 1.3);
    for (const start of [24, 80, l - 100]) {
      const n = 8, step = 56 / n, high = [0, 7.2, 9.4, 10.6, 11, 10.6, 9.4, 7.2, 0];
      for (const v of [-IN, IN]) for (let k = 0; k < n; k++) {
        const a = start + k * step, b = a + step, w = fine ? 0.45 : 0.7;
        t.bar(IRON, at(a, v, high[k]), at(b, v, high[k + 1]), w); if (k) t.bar(IRON, at(a, v, 0), at(a, v, high[k]), fine ? 0.3 : 0.5);
        if (k && k < n - 1) t.bar(IRON, k < n / 2 ? at(a, v, high[k]) : at(a, v, 0), k < n / 2 ? at(b, v, 0) : at(b, v, high[k + 1]), fine ? 0.24 : 0.4);
      }
      for (let k = 1; k < n; k++) { t.bar(IRON, at(start + k * step, -IN, high[k]), at(start + k * step, IN, high[k]), 0.3); if (fine && k < n - 1) { s.bar(IRON, at(start + k * step, -IN, high[k]), at(start + (k + 1) * step, IN, high[k + 1]), 0.16); s.bar(IRON, at(start + k * step, IN, high[k]), at(start + (k + 1) * step, -IN, high[k + 1]), 0.16); } }
    }
    for (const k of [24, 80, 136, l - 100, l - 44]) { const [x, h, z] = at(k, 0, -1.4), low = min(ground(x, -z), h - 1) - 4; t.skin("concrete #8d867b", [low, h].map((e) => { const q = (a, b) => [x + d[0] * a - d[1] * b, e, z - d[1] * a - d[0] * b]; return [q(-1.3, -3.7), q(1.3, -3.7), q(1.3, 3.7), q(-1.3, 3.7)]; })); }
  }
  return { s, light, at: lerp(A, B, 80 / l) };
}

// ---------------------------------------------------------------- the flagpole
/** The bare pole by the rivers. No flag, because the map shows no country's flag. */
function pole() {
  const s = shape(), light = shape(), [x, y] = xy([24.8121367, -107.4060083]), g = ground(x, y);
  for (const [t, n] of [[s, 16], [light, 8]]) { t.skin("concrete #c9c4ba", [round(4, g - 0.4, n, x, -y), round(4, g + 0.6, n, x, -y)]); t.skin("paint #e8e8e4", [[0.9, 0], [0.62, 38], [0.34, 74.2]].map(([r, h]) => round(r, g + h, n, x, -y))); t.skin("metal #c9b26a", [[0.5, 74.2], [0.5, 75]].map(([r, h]) => round(r, g + h, n, x, -y)), { base: true }); t.bar("metal #c9cdd1", [x, g + 75, -y], [x, g + 77, -y], 0.12); }
  return { s, light, at: [x, y] };
}

// ---------------------------------------------------------------- Iglesia del Carmen
/** A church under a pointed concrete arch that faces the street corner. */
function carmen() {
  const s = shape(), light = shape(), f = turned([24.8040008, -107.3919146], 141), PLUM = "paint #5c2347", RIM = "concrete #aaa6a3", INSIDE = "paint #e9e7e2", VAULT = "concrete #c8c4bc", HI = 20, HALF = 7.6;
  // The arch as [across, up] from one foot to the other: a tall parabola.
  const arch = (n, w, h) => Array.from({ length: n + 1 }, (_, i) => { const a = -1 + (2 * i) / n, x = Math.sign(a) * Math.abs(a) ** 0.82; return [x * w, h * (1 - Math.abs(x) ** 2.3)]; });
  for (const [t, n] of [[s, 28], [light, 10]]) {
    const o = arch(n, HALF, HI), i = arch(n, 4.5, 17), at = (u, [v, h]) => f.p([u, v], h - (h < 0.01 ? 0.4 : 0));
    for (let k = 0; k < n; k++) {
      const axis = (u) => f.p([u, 0], 2), out = (m, u, ...q) => away(t, m, axis(u), ...q), back = arch(n, HALF, 14.5);
      away(t, PLUM, axis(60), at(1.2, o[k]), at(1.2, o[k + 1]), at(2.4, i[k + 1]), at(2.4, i[k])); out(RIM, 1, at(0.6, o[k]), at(0.6, o[k + 1]), at(1.5, o[k + 1]), at(1.5, o[k])); away(t, RIM, axis(60), at(0.6, o[k]), at(0.6, o[k + 1]), at(1.2, i[k + 1].map((c, j) => c + (o[k + 1][j] - c) * 0.94)), at(1.2, i[k].map((c, j) => c + (o[k][j] - c) * 0.94)));
      { const q = [at(2.4, i[k]), at(2.4, i[k + 1]), at(4.6, i[k + 1]), at(4.6, i[k])], c = axis(3.5), far = q.reduce((a, p) => a.map((v, j) => v + p[j] / 4), [0, 0, 0]).map((v, j) => 2 * v - c[j]); away(t, INSIDE, far, ...q); }
      // The vault behind it gets a little lower toward the altar.
      out(VAULT, 17, at(1.5, o[k]), at(1.5, o[k + 1]), at(33, back[k + 1]), at(33, back[k])); away(t, VAULT, axis(0), at(33, back[k]), at(33, back[k + 1]), f.p([33, back[k + 1][0]], -0.4), f.p([33, back[k][0]], -0.4));
      away(t, "glass #55524c", axis(60), at(4.5, i[k]), at(4.5, i[k + 1]), f.p([4.5, i[k + 1][0]], -0.4), f.p([4.5, i[k][0]], -0.4));
    }
    if (t !== s) continue;
    for (let h = 5.5; h < 16.3; h += 0.8) { const w = 4.5 * (1 - h / 17) ** (1 / 2.3); s.bar(INSIDE, f.p([4.2, -w], h), f.p([4.2, w], h), 0.3, 0.22); }
    s.bar("metal #33302e", f.p([3.9, -4], 4.8), f.p([3.9, 4], 4.8), 0.4, 0.9); s.bar(INSIDE, f.p([3.8, 0], 9), f.p([3.8, 0], 14.4), 0.5); s.bar(INSIDE, f.p([3.8, -1.5], 12.4), f.p([3.8, 1.5], 12.4), 0.5);
  }
  return { s, light, at: xy([24.80409, -107.39201]) };
}

// Outlines from the map: the courts of Parque Constitución, then the slide, pools and fields of Parque 87.
const TENNIS = [
  [[24.8136134, -107.3837807], [24.813611, -107.3836764], [24.8133979, -107.3836825], [24.8134003, -107.3837868]],
  [[24.8132878, -107.383896], [24.8132867, -107.3837931], [24.8130722, -107.3837962], [24.8130733, -107.3838988]],
  [[24.8132861, -107.3837399], [24.8132849, -107.3836298], [24.8130705, -107.3836326], [24.8130717, -107.3837414]],
  [[24.8139539, -107.3838858], [24.8139528, -107.383783], [24.8137383, -107.3837861], [24.8137394, -107.3838886]],
  [[24.8139522, -107.3837297], [24.813951, -107.3836197], [24.8137366, -107.3836224], [24.8137377, -107.3837312]],
], BASKET = [
  [[24.8130919, -107.384824], [24.8128639, -107.3848185], [24.8128665, -107.3846886], [24.8130945, -107.384694]],
  [[24.8130956, -107.3846566], [24.8128677, -107.384651], [24.8128703, -107.3845211], [24.8130982, -107.3845266]],
  [[24.8133604, -107.38483], [24.8131324, -107.3848245], [24.813135, -107.3846946], [24.813363, -107.3847001]],
], SOCCER = [
  [[24.8153179, -107.3831823], [24.8152891, -107.3825934], [24.8144991, -107.3826405], [24.8145281, -107.3832294]],
  [[24.813243, -107.3832557], [24.8141218, -107.3831948], [24.8140855, -107.3825576], [24.8132066, -107.3826184]],
  [[24.8145262, -107.3825428], [24.8145102, -107.3822721], [24.8148813, -107.3822455], [24.8148973, -107.3825161]],
];
const DIAMOND = [[24.8157379, -107.3829877], [24.8159689, -107.3823602], [24.8159629, -107.3823032], [24.8159269, -107.3822747], [24.8153097, -107.3821161], [24.8152851, -107.3822525], [24.8152902, -107.3823646], [24.815301, -107.3824567], [24.8153304, -107.3825812], [24.8154001, -107.3827194], [24.8155009, -107.3828391], [24.8156193, -107.3829361]], FRONTON = [[24.8133081, -107.3844957], [24.8128701, -107.3844908], [24.8128729, -107.3841904], [24.8133109, -107.3841954]];
const PARKING = [[24.7984715, -107.4327357], [24.7982928, -107.4326615], [24.7982735, -107.4327016], [24.797457, -107.4323762], [24.7972579, -107.4323031], [24.7972033, -107.4322418], [24.7971862, -107.4321168], [24.7972954, -107.4318268], [24.7973692, -107.4317962], [24.797457, -107.4317962], [24.7987305, -107.4323113], [24.7986256, -107.4326096], [24.7985785, -107.4327275]];
const SLIDE = [[24.771643, -107.38663], [24.771771, -107.386778], [24.771774, -107.38678], [24.771781, -107.386782], [24.771788, -107.386788], [24.771791, -107.386792], [24.771794, -107.386797], [24.771796, -107.386806], [24.771795, -107.386816], [24.771794, -107.38682], [24.771792, -107.386825], [24.771786, -107.386833], [24.771778, -107.386838], [24.771769, -107.386839], [24.77176, -107.386838], [24.771752, -107.386833], [24.771746, -107.386826], [24.771742, -107.386817], [24.771741, -107.386808], [24.771743, -107.386798], [24.771748, -107.38679], [24.771755, -107.386783], [24.771763, -107.38678], [24.771771, -107.386778], [24.771783, -107.386777], [24.771803, -107.386774], [24.771811, -107.386772], [24.77182, -107.386772], [24.771829, -107.386775], [24.771836, -107.386781], [24.771841, -107.386789], [24.771843, -107.386798], [24.771843, -107.386809], [24.771842, -107.386813], [24.771838, -107.38682], [24.771833, -107.386825], [24.771825, -107.38683], [24.771817, -107.386832], [24.771808, -107.38683], [24.7718, -107.386826], [24.771794, -107.38682], [24.77179, -107.38681], [24.771789, -107.3868], [24.771791, -107.386792], [24.771795, -107.386784], [24.771802, -107.386778], [24.771811, -107.386776], [24.771825, -107.386779], [24.771832, -107.386784], [24.771836, -107.386791], [24.77184, -107.386802], [24.771842, -107.386813], [24.77185, -107.38683], [24.771859, -107.386846], [24.771867, -107.38685], [24.771874, -107.386855], [24.77188, -107.386864], [24.771882, -107.386873], [24.771881, -107.386883], [24.771878, -107.386893], [24.771872, -107.3869], [24.771864, -107.386905], [24.771855, -107.386907], [24.771846, -107.386905], [24.771838, -107.386901], [24.771832, -107.386893], [24.771828, -107.386884], [24.771828, -107.386875], [24.771829, -107.386865], [24.771834, -107.386857], [24.771841, -107.38685], [24.77185, -107.386847], [24.771859, -107.386846], [24.771877, -107.386852], [24.771907, -107.386874], [24.771928, -107.386902], [24.771935, -107.386926], [24.771938, -107.38695], [24.771941, -107.386981], [24.771951, -107.387017], [24.771967, -107.387044], [24.771987, -107.387071], [24.772001, -107.387086], [24.772031, -107.387106], [24.772045, -107.387115], [24.772059, -107.387124], [24.772066, -107.38713], [24.772071, -107.387139], [24.772074, -107.387148], [24.772073, -107.387158], [24.77207, -107.387167], [24.772064, -107.387175], [24.772056, -107.38718], [24.772047, -107.387182], [24.772038, -107.38718], [24.77203, -107.387175], [24.772024, -107.387168], [24.77202, -107.387159], [24.772019, -107.38715], [24.772021, -107.38714], [24.772026, -107.387132], [24.772033, -107.387125], [24.772045, -107.387115], [24.772067, -107.387093], [24.772081, -107.387075]];
const POOLS = [
  [[24.7721071, -107.3870975], [24.7721471, -107.387042], [24.7720818, -107.3869849], [24.7720418, -107.3870403], [24.7720809, -107.3870746]],
  [[24.7721471, -107.387042], [24.772198, -107.3870855], [24.7722254, -107.3870433], [24.7721097, -107.3869433], [24.7720818, -107.3869849]],
], FIELDS = [
  [[24.7739123, -107.3899589], [24.7734692, -107.3897581], [24.7732699, -107.3902391], [24.7734607, -107.3902998], [24.77366, -107.3902578], [24.7738116, -107.390134]],
  [[24.7731321, -107.3900523], [24.7731321, -107.3893682], [24.7725088, -107.3893495], [24.7725406, -107.3896122], [24.7726911, -107.3898655], [24.7728883, -107.390015]],
];
// ---------------------------------------------------------------- sports parks
/** A court or field on its outline from the map: its surface, lines and what stands on it. Colors are typical ones. */
function court(s, outline, kind) {
  const r = ccw(outline.map(xy)), n = r.length, side = r.map((p, i) => len(p, r[(i + 1) % n])), i = side.indexOf(max(...side)), a = r[i], b = r[(i + 1) % n], c = [r.reduce((t, p) => t + p[0], 0) / n, r.reduce((t, p) => t + p[1], 0) / n], d = [(b[0] - a[0]) / side[i], (b[1] - a[1]) / side[i]];
  const at = (u, v) => [c[0] + d[0] * u - d[1] * v, c[1] + d[1] * u + d[0] * v], up = (u, v, h) => { const [x, y] = at(u, v); return [x, ground(x, y) + h, -y]; }, W = "paint #f0efe9", POST = "metal #4a4d50";
  const lay = (ring, m, h) => pave(s, ccw(ring), m, h), line = (u0, v0, u1, v1, w = 0.1) => lay(strip(at(u0, v0), at(u1, v1), w), W, 0.1), frame = (u, v) => { line(-u, -v, u, -v); line(-u, v, u, v); line(-u, -v, -u, v); line(u, -v, u, v); }, ring = (r0, w) => { for (let k = 0; k < 24; k++) { const q = (j) => [r0 * cos((j * PI) / 12), r0 * sin((j * PI) / 12)]; line(...q(k), ...q(k + 1), w); } };
  const rect = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], U = side[i] / 2, V = Math.abs(area(r)) / side[i] / 2;
  if (kind === "tennis") {
    lay(r, "paint #a8503f", 0.05); const [u, v] = [min(11.9, U - 1), min(5.5, V - 0.5)], h = v * 0.75; lay(rect(-u, -v, u, v), "paint #3a7d58", 0.075); frame(u, v); line(-u, -h, u, -h); line(-u, h, u, h); line(-6.4, -h, -6.4, h); line(6.4, -h, 6.4, h); line(-6.4, 0, 6.4, 0);
    for (const e of [-1, 1]) s.bar(POST, up(0, e * (v + 0.6), 0), up(0, e * (v + 0.6), 1.07), 0.1); s.bar("paint #e9e9e4", up(0, -v - 0.6, 1), up(0, v + 0.6, 1), 0.07); for (const h1 of [0.3, 0.6]) s.bar("metal #3c4043", up(0, -v - 0.6, h1), up(0, v + 0.6, h1), 0.03);
  } else if (kind === "basketball") {
    lay(r, "paint #a9624a", 0.05); const [u, v] = [U - 0.8, V - 0.6]; frame(u, v); line(0, -v, 0, v); ring(1.8, 0.08);
    for (const e of [-1, 1]) { lay(rect(e * u, -2.4, e * (u - 5.8), 2.4), "paint #4f7396", 0.075); line(e * (u - 5.8), -2.4, e * (u - 5.8), 2.4); s.bar(POST, up(e * (u + 0.3), 0, 0), up(e * (u + 0.3), 0, 3.4), 0.16); s.bar(POST, up(e * (u + 0.3), 0, 3.3), up(e * (u - 1.1), 0, 3.3), 0.1); s.bar("paint #eceae4", up(e * (u - 1.2), -0.9, 3.4), up(e * (u - 1.2), 0.9, 3.4), 0.06, 1.05); }
  } else if (kind === "soccer") {
    lay(r, "plain #4f8a3c", 0.05); for (let k = 0; k < 10; k += 2) lay(rect(-U + (k * U) / 5, -V, -U + ((k + 1) * U) / 5, V), "plain #5a9645", 0.07); const [u, v] = [U - 1.5, V - 1.5], q = min(9.15, v / 3), box = min(16.5, u / 3); frame(u, v); line(0, -v, 0, v); ring(q, 0.1);
    for (const e of [-1, 1]) { line(e * (u - box), -v * 0.6, e * (u - box), v * 0.6); for (const w of [-1, 1]) { line(e * u, w * v * 0.6, e * (u - box), w * v * 0.6); s.bar(W, up(e * u, w * 3, 0), up(e * u, w * 3, 2.4), 0.12); } s.bar(W, up(e * u, -3, 2.4), up(e * u, 3, 2.4), 0.12); }
  } else if (kind === "baseball") {
    // Home is where the two long straight sides meet.
    const k = side.reduce((t, l, j) => { const q = l + side[(j + n - 1) % n]; return q > t[0] ? [q, j] : t; }, [0, 0])[1], h = r[k], to = [r[(k + 1) % n], r[(k + n - 1) % n]].map((p) => { const l = len(h, p); return [(p[0] - h[0]) / l, (p[1] - h[1]) / l]; }), size = min(27.4, min(side[k], side[(k + n - 1) % n]) * 0.42), g = (p, q) => [h[0] + to[0][0] * p + to[1][0] * q, h[1] + to[0][1] * p + to[1][1] * q];
    lay(r, "plain #6a9148", 0.05); lay([h, ...Array.from({ length: 9 }, (_, j) => { const t = (j * PI) / 16; return g(size * 1.5 * cos(t), size * 1.5 * sin(t)); })], "stone #b98a5c", 0.075); lay([g(3, 3), g(size - 2, 3), g(size - 2, size - 2), g(3, size - 2)], "plain #6a9148", 0.095);
    for (const e of [[0, 1], [1, 0]]) lay(strip(g(0, 0), g(e[0] * side[k] * 0.95, e[1] * side[(k + n - 1) % n] * 0.95), 0.12), W, 0.115);
  } else { lay(r, "concrete #9fa09a", 0.05); frame(U - 0.5, V - 0.5); }
  return c;
}
/** Water in a basin with a pale rim. */
function pool(s, outline) { const r = ccw(outline.map(xy)); r.forEach((p, i) => { const q = r[(i + 1) % r.length], up = ([x, y]) => [x, ground(x, y) + 0.12, -y]; s.bar("stone #ded9cd", up(p), up(q), 0.6, 0.3); }); pave(s, r, "paint #4aa6c4", 0.14); return r; }
function constitution() { return { s: courts(), light: courts(), at: xy([24.8143, -107.3835]) }; }
function courts() {
  const s = shape();
  for (const r of TENNIS) court(s, r, "tennis"); for (const r of BASKET) court(s, r, "basketball"); for (const r of SOCCER) court(s, r, "soccer"); court(s, DIAMOND, "baseball"); court(s, FRONTON, "plain");
  // The pools lie under a high roof on posts: the satellites read 10 m there.
  const c = xy([24.813183, -107.385089]), g = ground(...c), z = -c[1];
  pool(s, [[-14, -9], [14, -9], [14, 9], [-14, 9]].map(([u, v]) => [LAT + (c[1] + v) / KY, LON + (c[0] + u) / KX]));
  for (const u of [-18, -9, 0, 9, 18]) { for (const v of [-15, 15]) s.bar("metal #8c9196", [c[0] + u, g - 0.3, z + v], [c[0] + u, g + 8.4, z + v], 0.35); s.bar("metal #8c9196", [c[0] + u, g + 8.5, z - 15], [c[0] + u, g + 10.2, z], 0.25); s.bar("metal #8c9196", [c[0] + u, g + 10.2, z], [c[0] + u, g + 8.5, z + 15], 0.25); }
  for (const e of [-1, 1]) { const q = [[c[0] - 19.2, g + 8.6, z + e * 16.3], [c[0] + 19.2, g + 8.6, z + e * 16.3], [c[0] + 19.2, g + 10.4, z], [c[0] - 19.2, g + 10.4, z]]; away(s, "metal #dcdfe0", [c[0], g, z], ...q); }
  return s;
}
/** The fairground at the north end of the park: a Ferris wheel, a high deck on scaffolding and red picnic tables. */
function fair() {
  const s = shape(), light = shape(), eye = xy([24.778093, -107.390964]), at = (x, y) => [eye[0] + x, eye[1] + y], [wx, wy] = at(-8, -48), [tx, ty] = at(26, -44), COLORS = ["#c9474a", "#3f69a8", "#d8b13c", "#4d8f5b"], STEEL = "metal #a9adb0";
  for (const [t, fine] of [[s, true], [light, false]]) {
    // The wheel stands about 14 m high and faces the photo.
    const g = ground(wx, wy), R = 5.8, C = g + 8, n = 10, p = (k, r, d) => [wx + r * cos((k * 2 * PI) / n), C + r * sin((k * 2 * PI) / n), -wy + d];
    for (const d of [-0.9, 0.9]) for (let k = 0; k < n; k++) { t.bar(`metal ${COLORS[k % 2]}`, p(k, R, d), p(k + 1, R, d), 0.14); t.bar(`metal ${COLORS[k % 2 ? 1 : 3]}`, p(0, 0, d), p(k, R, d), 0.12); }
    for (const d of [-1.6, 1.6]) for (const e of [-3.4, 3.4]) t.bar("metal #3f69a8", [wx + e, g - 0.2, -wy + d], [wx, C, -wy + d * 0.8], 0.24); t.bar(STEEL, [wx, C, -wy - 1.5], [wx, C, -wy + 1.5], 0.4);
    for (let k = 0; k < n; k++) { const [a, b] = p(k, R, 0), m = `paint ${COLORS[k % 4]}`; t.box(m, a, -wy, 1.1, 1.3, b - 1.5, b - 0.85); t.box("paint #ece9e2", a, -wy, 1.3, 1.5, b + 0.05, b + 0.2); if (fine) for (const e of [-0.5, 0.5]) s.bar(STEEL, [a + e, b - 0.9, -wy], [a + e, b + 0.1, -wy], 0.06); }
    t.box("paint #b8474e", wx, -wy, 7.6, 4, g - 0.2, g + 0.6);
    // The deck on its scaffolding, with a fence around the top.
    const h = ground(tx, ty), H = 15, X = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], Z = [-4.5, -1.5, 1.5, 4.5];
    t.box("wood #6d5a48", tx, -ty, 15.6, 9.6, h + H, h + H + 0.3);
    for (const x of X) for (const z of Z) if (fine || (Math.abs(x) > 7 && Math.abs(z) > 4)) t.bar(STEEL, [tx + x, h - 0.2, -ty + z], [tx + x, h + H, -ty + z], fine ? 0.09 : 0.4);
    if (fine) { for (let y = 1.8; y < H; y += 1.9) { for (const z of Z) s.bar(STEEL, [tx - 7.5, h + y, -ty + z], [tx + 7.5, h + y, -ty + z], 0.06); for (const x of X) s.bar(STEEL, [tx + x, h + y, -ty - 4.5], [tx + x, h + y, -ty + 4.5], 0.06); }
      for (const z of [-4.5, 4.5]) for (let k = 0; k + 1 < X.length; k++) for (let y = 0; y + 3.8 < H; y += 3.8) s.bar(STEEL, [tx + X[k], h + y, -ty + z], [tx + X[k + 1], h + y + 3.8, -ty + z], 0.05); }
    for (const x of X) for (const z of [-4.7, 4.7]) t.bar("metal #5c6063", [tx + x, h + H, -ty + z], [tx + x, h + H + 2.6, -ty + z], 0.08); for (const y of [0.9, 1.75, 2.6]) { for (const z of [-4.7, 4.7]) t.bar("metal #5c6063", [tx - 7.7, h + H + y, -ty + z], [tx + 7.7, h + H + y, -ty + z], 0.05); for (const x of [-7.7, 7.7]) t.bar("metal #5c6063", [tx + x, h + H + y, -ty - 4.7], [tx + x, h + H + y, -ty + 4.7], 0.05); }
  }
  for (const [x, y] of [[8, -26], [13, -27], [18, -26], [-2, -28], [3, -30]]) { const [a, b] = at(x, y), g = ground(a, b), m = `paint ${x % 2 ? "#a83a3a" : "#3f7a52"}`; s.box(m, a, -b, 1.9, 0.8, g + 0.7, g + 0.78); s.box(m, a, -b, 0.3, 0.6, g - 0.1, g + 0.7); for (const e of [-0.8, 0.8]) { s.box(m, a, -b + e, 1.9, 0.3, g + 0.42, g + 0.48); s.box(m, a, -b + e, 0.2, 0.2, g - 0.1, g + 0.42); } }
  return { s, light, at: at(8, -44) };
}
/** The water slide, on the line that the map gives it, down to its pool. */
function slide() {
  const s = shape(), light = shape(), pts = SLIDE.map(xy), far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + len(pts[i - 1], pts[i])); const total = far.at(-1), g = ground(...pts.at(-1)), h = (i) => max(ground(...pts[i]), g) + 1 + 6.5 * (1 - far[i] / total);
  for (const [t, step] of [[s, 1], [light, 4]]) {
    for (let i = 0; i + step < pts.length; i += step) { const a = pts[i], b = pts[i + step], l = len(a, b) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], q = (p, e, y) => [p[0] + n[0] * e, y, -(p[1] + n[1] * e)]; t.bar("paint #3f8fc0", q(a, 0, h(i)), q(b, 0, h(i + step)), 1.2, 0.14); for (const e of [-0.65, 0.65]) t.bar("paint #57a6d2", q(a, e, h(i) + 0.3), q(b, e, h(i + step) + 0.3), 0.12, 0.65); }
    let next = 0; pts.forEach((p, i) => { if (far[i] < next) return; next = far[i] + 9; t.bar("metal #d9d9d4", [p[0], ground(...p) - 0.3, -p[1]], [p[0], h(i) - 0.05, -p[1]], 0.22); });
    const [x, y] = pts[0], b = ground(x, y), top = h(0); t.box("concrete #b9b3a8", x, -y, 3, 3, top - 0.2, top); for (const e of [-1.3, 1.3]) for (const f of [-1.3, 1.3]) t.bar("metal #8c9196", [x + e, b - 0.3, -y + f], [x + e, top + 1.1, -y + f], 0.16);
  }
  for (const r of POOLS) pool(s, r);
  return { s, light, at: xy([24.77198, -107.38687]) };
}
function diamonds() { const draw = () => { const s = shape(); for (const r of FIELDS) court(s, r, "baseball"); return s; }; return { s: draw(), light: draw(), at: xy([24.77322, -107.38985]) }; }
/** The parking lot in front of the bus station, with its bays. */
function parking() {
  const draw = () => {
    const s = shape(), r = ccw(PARKING.map(xy)), f = turned([24.797861, -107.432323], -69.8), lay = (q, m, h) => pave(s, ccw(q), m, h); lay(r, "concrete #77767a", 0.05);
    for (const v of [-9, 7, 23]) for (let u = -80; u <= 66; u += 2.7) lay(strip(f.flat([u, v - 4.6]), f.flat([u, v + 4.6]), 0.12), "paint #e6e4dc", 0.08);
    return s;
  };
  return { s: draw(), light: draw(), at: xy([24.797861, -107.432323]) };
}

// ---------------------------------------------------------------- the river park
const RAMP = [[24.814932, -107.38415], [24.814972, -107.384154], [24.81501, -107.384149], [24.815031, -107.384137], [24.815041, -107.384115], [24.815038, -107.384089], [24.815019, -107.384077], [24.814996, -107.384066], [24.81496, -107.384068], [24.814916, -107.384094], [24.814903, -107.384128], [24.814908, -107.384167], [24.814932, -107.384195], [24.814985, -107.384205], [24.815021, -107.384191], [24.815069, -107.384156], [24.815126, -107.384126], [24.81516, -107.384119], [24.815212, -107.384116], [24.815271, -107.384122], [24.815352, -107.38415], [24.815437, -107.3842], [24.815538, -107.384274], [24.815466, -107.384397], [24.815418, -107.384474], [24.815383, -107.384505], [24.815338, -107.38452], [24.815301, -107.38453], [24.815261, -107.384551], [24.815198, -107.384606], [24.815155, -107.384672], [24.815144, -107.384711], [24.815138, -107.384779], [24.815127, -107.384824]];
const ARCHES = [[24.814808, -107.385133], [24.815174, -107.385414], [24.815323, -107.385531], [24.815924, -107.385984]];
const POND = [[24.823001, -107.385371], [24.823056, -107.385459], [24.82325, -107.385336], [24.823392, -107.385192], [24.823332, -107.385092], [24.823128, -107.385232]];
const PLAZA = [[24.812785, -107.405889], [24.812828, -107.405949], [24.812616, -107.406147], [24.812417, -107.406323], [24.812341, -107.406414], [24.812308, -107.406422], [24.812258, -107.406419], [24.812218, -107.406414], [24.812188, -107.406394], [24.812123, -107.406349], [24.812044, -107.406372], [24.81196, -107.406331], [24.811898, -107.406293], [24.811857, -107.406231], [24.81183, -107.406157], [24.811824, -107.406078], [24.811834, -107.405998], [24.811816, -107.405936], [24.812137, -107.405261], [24.812206, -107.405307], [24.812211, -107.405423], [24.81224, -107.405514], [24.812566, -107.405844], [24.812656, -107.405892]];
/** A line of spots with distances, and points beside and above it. */
function route(points) {
  const q = points.map(xy), far = [0]; for (let i = 1; i < q.length; i++) far.push(far[i - 1] + len(q[i - 1], q[i])); const l = far.at(-1);
  const at = (t) => { let i = 1; while (i < q.length - 1 && far[i] < t) i++; const w = far[i] - far[i - 1] || 1, k = (t - far[i - 1]) / w; return { p: lerp(q[i - 1], q[i], k), d: [(q[i][0] - q[i - 1][0]) / w, (q[i][1] - q[i - 1][1]) / w] }; };
  return { l, at, spot: (t) => at(t).p, p: (t, v, h) => { const { p: [x, y], d } = at(t); return [x - d[1] * v, h, -(y + d[0] * v)]; } };
}
const WHITE = "paint #ecebe6";
/** A walkway in the air: its deck, edges and railing along a route, at the height `h(t)`. */
function walkway(t, r, h, half, step, fine) {
  for (let a = 0; a < r.l - 0.1; a += step) { const b = min(a + step, r.l); t.bar("concrete #a9a7a1", r.p(a, 0, h(a) - 0.2), r.p(b, 0, h(b) - 0.2), 2 * half, 0.35); for (const v of [-half, half]) { t.bar(WHITE, r.p(a, v, h(a)), r.p(b, v, h(b)), 0.25, 0.6); if (fine) { s1(t, r, a, b, v, h); } } }
}
const s1 = (t, r, a, b, v, h) => { for (const e of [0.7, 1.15]) t.bar(WHITE, r.p(a, v, h(a) + e), r.p(b, v, h(b) + e), 0.05); t.bar(WHITE, r.p(a, v, h(a)), r.p(a, v, h(a) + 1.15), 0.07); };
/** The white footbridge with steel arches that curl over the path, and the winding ramp that leads to it from Parque Constitución. */
function arches() {
  const s = shape(), light = shape(), r = route(ARCHES), l = r.l, gA = ground(...r.spot(0)), gB = ground(...r.spot(l)), h = (t) => gA + ((gB - gA) * t) / l + 0.3 + 4.2 * sin((PI * min(max(t, 0), l)) / l) ** 0.7, H = 2.6, P = [0.2, 0.53, 0.83].map((k) => k * l);
  const curve = (a, b, low0, low1, top) => (t) => { const k = (t - a) / (b - a); return h(t) + low0 + (low1 - low0) * k + (top - (low0 + low1) / 2) * 4 * k * (1 - k); };
  const spans = [[2, P[0] + 14, 0.8, -1, 3.6], [P[0] - 2, P[1] + 6, -2.4, -1, 5.4], [P[1] - 6, P[2] + 2, -1, -2.4, 5.4], [P[2] - 14, l - 2, -1, 0.8, 3.6]];
  for (const [t, fine] of [[s, true], [light, false]]) {
    walkway(t, r, h, H - 0.4, fine ? 3 : 9, fine);
    for (const [a, b, l0, l1, top] of spans) {
      const c = curve(a, b, l0, l1, top), n = fine ? 18 : 8;
      for (const v of [-H, H]) for (let k = 0; k < n; k++) { const x = a + ((b - a) * k) / n, y = a + ((b - a) * (k + 1)) / n; t.bar(WHITE, r.p(x, v, c(x)), r.p(y, v, c(y)), 0.5, 0.75); }
      for (let x = a + 3; x < b - 2; x += fine ? 3.4 : 10) if (c(x) > h(x) + 0.8) { for (const v of [-H, H]) t.bar(WHITE, r.p(x, v, h(x)), r.p(x + 0.8, v, c(x + 0.8)), 0.22); if (c(x) > h(x) + 3.2) t.bar(WHITE, r.p(x, -H, c(x)), r.p(x, H, c(x)), 0.3, 0.3); }
    }
    for (const x of P) { const g = ground(...r.spot(x)) - 3; t.skin("concrete #dcdad4", [[g, 1.5, 2.2], [h(x) - 2.6, 1.3, 2.1], [h(x) - 0.9, 2.4, 3]].map(([y, a, b]) => [r.p(x - a, -b, y), r.p(x + a, -b, y), r.p(x + a, b, y), r.p(x - a, b, y)]), { base: true }); }
    // The ramp climbs its loop, crosses the avenue and comes down along the river.
    const w = route(RAMP), up = (t) => { const k = t < 84 ? t / 84 : t < 116 ? 1 : max(0, 1 - (t - 116) / 74); return 5.8 * k * k * (3 - 2 * k); }, base = (t) => ground(...w.spot(t)), y = (t) => { let m = 0, n = 0; for (let e = -12; e <= 12; e += 6) { m += base(min(max(t + e, 0), w.l)); n++; } return m / n + 0.25 + up(t); };
    walkway(t, w, y, 1.9, fine ? 2.5 : 6, fine); for (let x = 14; x < w.l - 8; x += 13) if (up(x) > 1 && !(x > 86 && x < 114)) t.bar("concrete #c9c6bf", [w.spot(x)[0], base(x) - 0.5, -w.spot(x)[1]], [w.spot(x)[0], y(x) - 0.3, -w.spot(x)[1]], 0.8);
  }
  // Placed from the bank: over the river it would stand on the water, 5 m too high.
  return { s, light, at: r.spot(1) };
}
// The map's own path runs level across this one, at the height in `road` below.
const BIMODAL = [[24.8119761, -107.3986711], [24.8133991, -107.3988943]], DECK = Math.round(max(...[[24.8119761, -107.3986711], [24.8133991, -107.3988943]].map((q) => ground(...xy(q)))) * 10 + 5) / 10;
/** The Puente Bimodal: three pairs of leaning masts with cables. */
function bimodal() {
  const s = shape(), light = shape(), r = route(BIMODAL), B = "paint #dfe4ea";
  for (const [t, fine] of [[s, true], [light, false]]) {
    t.bar("concrete #a9a7a1", r.p(0, 0, DECK - 0.55), r.p(r.l, 0, DECK - 0.55), 4.6, 0.5); for (const v of [-2.5, 2.5]) { t.bar(WHITE, r.p(0, v, DECK - 0.2), r.p(r.l, v, DECK - 0.2), 0.3, 0.7); if (fine) { for (const e of [0.5, 0.85, 1.2]) s.bar(B, r.p(0, v, DECK + e), r.p(r.l, v, DECK + e), 0.05); for (let x = 1; x < r.l; x += 2.5) s.bar(B, r.p(x, v, DECK), r.p(x, v, DECK + 1.2), 0.07); } }
    for (const [x, tall] of [[0.09, 14], [0.52, 15.5], [0.89, 13]].map(([k, m]) => [k * r.l, m])) {
      const g = ground(...r.spot(x)) - 3; t.skin("concrete #d9d7d0", [[g, 1.3, 3.2], [DECK - 1, 2, 4.2]].map(([y, a, b]) => [r.p(x - a, -b, y), r.p(x + a, -b, y), r.p(x + a, b, y), r.p(x - a, b, y)]), { base: true });
      for (const v of [-1, 1]) for (const e of [-1, 1]) {
        const top = r.p(x + e * 1.9, v * 4.1, DECK + tall - (e > 0 ? 1.6 : 0)); t.bar(B, r.p(x + e * 0.7, v * 3.3, DECK - 1), top, fine ? 0.62 : 0.8);
        for (const k of fine ? [7, 13, 19, 25, 31] : [16, 30]) { const to = x + e * k; if (to > 0 && to < r.l) t.bar("metal #c9cdd1", r.p(x + e * (1.9 - k / 40), v * 4, DECK + tall - 1.8 - (31 - k) / 9), r.p(to, v * 2.6, DECK), fine ? 0.06 : 0.16); }
      }
    }
  }
  return { s, light, at: r.spot(1) };
}
/** The round square of the flagpole, where the two rivers meet: paving, lawns between the paths, and the fountains' pool toward the water. */
function meeting() {
  const draw = () => {
    const s = shape(), [x, y] = xy([24.8121367, -107.4060083]), edge = ccw(PLAZA.map(xy)), at = (deg, m) => [x + m * cos((deg * PI) / 180), y + m * sin((deg * PI) / 180)], wedge = (a, b, r0, r1) => { const n = max(2, Math.round((b - a) / 9)), k = (r) => Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n, r)); return ccw([...k(r1), ...k(r0).reverse()]); };
    pave(s, edge, "stone #c9b7a4", 0.05); for (const [a, b] of [[142, 170], [276, 306]]) pave(s, wedge(a, b, 9, 26), "plain #5f8f45", 0.09);
    for (const [a, b, r0, r1] of [[52, 128, 9, 38]]) pave(s, wedge(a, b, r0, r1), "plain #5f8f45", 0.09); pave(s, wedge(-32, 34, 9, 38), "plain #5f8f45", 0.09);
    const water = wedge(176, 270, 10, 25); pave(s, water, "paint #4a9bb3", 0.12); water.forEach((p, i) => { const q = water[(i + 1) % water.length], up = ([a, b]) => [a, ground(a, b) + 0.2, -b]; s.bar("stone #a5604f", up(p), up(q), 0.5, 0.5); });
    pave(s, Array.from({ length: 24 }, (_, i) => at(i * 15, 7)), "stone #e2dacb", 0.1); for (let i = 0; i < 12; i++) pave(s, ccw([at(i * 30, 4), at(i * 30 + 15, 7), at(i * 30 - 15, 7)]), "stone #a5604f", 0.13);
    for (let i = 0; i < 9; i++) { const [a, b] = at(181 + i * 10.5, 18), g = ground(a, b); s.skin("glass #dff1f6", [round(0.16, g, 6, a, -b), round(0.08, g + 3.2, 6, a, -b)]); }
    return s;
  };
  return { s: draw(), light: draw(), at: xy([24.8121367, -107.4060083]) };
}
/** The lily pond of the botanical garden, in its stone rim. */
function lilies() {
  const draw = () => { const s = shape(), r = ccw(POND.map(xy)), c = [r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[1], 0) / r.length]; pave(s, r.map((p) => lerp(c, p, 1.16)), "stone #b48f7c", 0.05); pave(s, r, "paint #3f6a63", 0.09);
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], up = ([x, y]) => [x, ground(x, y) + 0.2, -y]; s.bar("stone #9d8b7b", up(p), up(q), 0.45, 0.3); });
    for (let k = 0; k < 70; k++) { const i = k % r.length, m = lerp(r[i], r[(i + 1) % r.length], (k * 0.618) % 1), p = lerp(c, m, 0.25 + 0.65 * ((k * 0.381) % 1)); pave(s, Array.from({ length: 7 }, (_, j) => [p[0] + 0.5 * cos((j * 2 * PI) / 7), p[1] + 0.5 * sin((j * 2 * PI) / 7)]), k % 5 ? "plain #5c9147" : "plain #7fae57", 0.12); } return s; };
  return { s: draw(), light: draw(), at: POND.map(xy)[0] };
}
/** Running tracks, courts and pools of the sports grounds that have a name on the map. */
const GROUNDS = JSON.parse(readFileSync(new URL("./culiacan-courts.json", import.meta.url), "utf8"));
const grounds = ({ courts, tracks, pools }) => () => {
  const draw = () => { const s = shape();
    for (const line of tracks) { const r = ccw(line.map(xy)); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; pave(s, ccw(strip(p, q, 7.5)), "paint #a9553f", 0.09); for (const o of [-2.5, 0, 2.5]) { const l = len(p, q), n = [(-(q[1] - p[1]) / l) * o, ((q[0] - p[0]) / l) * o]; pave(s, ccw(strip([p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], 0.1)), "paint #f0efe9", 0.12); } }); }
    for (const [kind, line] of courts) court(s, line, kind); for (const line of pools) pool(s, line); return s; };
  const all = [...courts.map((c) => c[1]), ...tracks, ...pools].flat().map(xy); return { s: draw(), light: draw(), at: [0, 1].map((k) => (min(...all.map((p) => p[k])) + max(...all.map((p) => p[k]))) / 2) };
};

// ---------------------------------------------------------------- Aguaruto
/** Outlines and heights, as [latitude, longitude]: plots and streets from OpenStreetMap, roofs and tombs from Overture Maps, and the highway's medians from INEGI. */
const TOWN = JSON.parse(readFileSync(new URL("./culiacan-aguaruto.json", import.meta.url), "utf8"));
const midOf = (r) => [0, 1].map((k) => r.reduce((t, p) => t + p[k], 0) / r.length), grown = (r, m) => { const c = midOf(r); return r.map((p) => { const l = len(c, p); return lerp(c, p, (l + m) / l); }); };
/** Walls straight up from a ring, with a thin slab for a roof. */
function hut(t, ring, high, wall, roof, eave = 0.12) {
  const r = ccw(ring), g = Math.min(...r.map((p) => ground(...p))), top = Math.max(...r.map((p) => ground(...p))) + high, at = (q, h) => q.map(([x, y]) => [x, h, -y]);
  t.skin(wall, [at(r, g - 0.3), at(r, top)]); t.skin(roof, [at(grown(r, eave), top), at(grown(r, eave), top + 0.14)], { base: true });
}
/** The town's square: walks to the middle, beds with a curb, the kiosk and the high roof over its court. */
function townSquare() {
  const draw = (fine) => {
    const s = shape(), edge = ccw(TOWN.plaza.map(xy)), c = midOf(ccw(TOWN.kiosk.map(xy))), roof = ccw(TOWN.roof.map(xy)), shade = midOf(roof), g = ground(...c), z = -c[1], n = edge.length, PATH = "stone #c4b49c", IRON = "metal #3b4a45", oct = (r, h) => round(r, g + h, 8, c[0], z);
    pave(s, edge, PATH, 0.05);
    // A bed in each quarter. The one under the high roof is its court.
    edge.forEach((p, i) => { const q = edge[(i + 1) % n], m = lerp(p, q, 0.5), before = lerp(edge[(i + n - 1) % n], p, 0.5); for (const tri of [[p, m, c]]) { const r = inset(ccw([lerp(tri[0], c, 0.04), tri[1], lerp(c, tri[1], 0.24), lerp(c, tri[0], 0.2)]), 1.7); if (r.length > 2 && Math.abs(area(r)) > 20 && len(midOf(r), shade) > 19) bed(s, r); } const r = inset(ccw([lerp(p, c, 0.04), lerp(c, p, 0.2), lerp(c, before, 0.24), before]), 1.7); if (r.length > 2 && Math.abs(area(r)) > 20 && len(midOf(r), shade) > 19) bed(s, r); });
    pave(s, Array.from({ length: 20 }, (_, i) => [c[0] + 7.5 * cos((i * PI) / 10), c[1] + 7.5 * sin((i * PI) / 10)]), "stone #b3a288", 0.08);
    // The kiosk: a base with steps, eight posts, a railing and a low roof.
    s.skin("stone #d9cdb6", [oct(3.7, -0.3), oct(3.6, 0.9)], { base: true }); for (let k = 0; k < 4; k++) s.box("stone #cbbfa8", c[0] + 3.5 + (4 - k) * 0.17, z, (4 - k) * 0.34, 1.7, g - 0.1, g + 0.22 * (k + 1));
    const post = oct(3.3, 0); post.forEach(([a, , b], i) => { s.bar("paint #e9e6dc", [a, g + 0.9, b], [a, g + 3.7, b], 0.18); const [d, , e] = post[(i + 1) % 8]; if (i && i !== 7) { for (const h of [1.1, 1.75]) s.bar(IRON, [a, g + h, b], [d, g + h, e], 0.06); if (fine) for (let k = 1; k < 9; k++) s.bar(IRON, [a + ((d - a) * k) / 9, g + 1.1, b + ((e - b) * k) / 9], [a + ((d - a) * k) / 9, g + 1.75, b + ((e - b) * k) / 9], 0.035); } });
    s.skin("paint #e9e6dc", [oct(3.95, 3.65), oct(3.95, 3.9)], { base: true, cap: false }); s.skin("metal #9c5342", [oct(4.05, 3.9), oct(0.5, 5.2), oct(0.1, 5.9)]);
    if (fine) for (let k = 0; k < 8; k++) { const t = (k * PI) / 4 + PI / 8; bench(s, [c[0] + 6.6 * cos(t), c[1] + 6.6 * sin(t)], [-sin(t), cos(t)]); }
    // Lamps and benches along the walks, turned toward the kiosk.
    for (const e of edge.flatMap((p, i) => [p, lerp(p, edge[(i + 1) % n], 0.5)])) { const l = len(c, e), d = [(e[0] - c[0]) / l, (e[1] - c[1]) / l], o = [-d[1], d[0]]; for (const at of [13, 23, 33]) { const p = [c[0] + d[0] * at + o[0] * 1.5, c[1] + d[1] * at + o[1] * 1.5], b = [c[0] + d[0] * (at + 4) - o[0] * 1.45, c[1] + d[1] * (at + 4) - o[1] * 1.45]; if (at > l - 4 || len(p, shade) < 17) continue; if (at !== 23) { const h = ground(...p); s.skin(IRON, [round(0.13, h, 6, p[0], -p[1]), round(0.06, h + 0.7, 6, p[0], -p[1]), round(0.05, h + 3.3, 6, p[0], -p[1])]); s.skin("lamp #ffe9bd", [round(0.1, h + 3.3, 6, p[0], -p[1]), round(0.2, h + 3.5, 6, p[0], -p[1]), round(0.05, h + 3.75, 6, p[0], -p[1])]); } if (fine && len(b, shade) > 17) bench(s, b, d); } }
    // The court's roof stands about 7 m high on posts, in a shallow arch.
    const [A, B] = len(roof[0], roof[1]) > len(roof[1], roof[2]) ? [[roof[0], roof[1]], [roof[3], roof[2]]] : [[roof[1], roof[2]], [roof[0], roof[3]]], gr = ground(...shade), up = (p, h) => [p[0], gr + h, -p[1]];
    pave(s, inset(roof, 0.6), "paint #34594c", 0.09); { const [m0, m1] = [lerp(A[0], B[0], 0.5), lerp(A[1], B[1], 0.5)], along = (t) => lerp(m0, m1, t); for (const [a, b] of [[0.06, 0.26], [0.74, 0.94]]) pave(s, ccw(strip(along(a), along(b), 3.6)), "paint #7a3336", 0.11); pave(s, ccw(strip(along(0.497), along(0.503), 12)), "paint #e8e6de", 0.11);
      // A backboard at each end.
      for (const [t, w] of [[0.05, 0.08], [0.95, 0.92]]) { const p = along(t), q = along(w), [e, k] = strip(p, q, 1.8); s.bar("paint #e9e4d6", up(p, 0), up(p, 3.4), 0.16); s.bar("paint #f3f3ef", up([(e[0] + q[0] - p[0]), (e[1] + q[1] - p[1])], 3.3), up([(k[0] + q[0] - p[0]), (k[1] + q[1] - p[1])], 3.3), 0.06, 1.05); s.bar("paint #e9e4d6", up(p, 3.2), up(q, 3.2), 0.1); s.bar("paint #c9562f", up(q, 3.05), up(lerp(q, along(0.5), 0.05), 3.05), 0.35, 0.04); } }
    for (let k = 0; k <= 5; k++) { const a = lerp(A[0], A[1], k / 5), b = lerp(B[0], B[1], k / 5); for (const p of [a, b]) s.bar("paint #e9e4d6", up(p, -0.3), up(p, 6), 0.28); for (let i = 0; i < 6; i++) { const h = (t) => 6 + 1.6 * sin(PI * t); s.bar("paint #e9e4d6", up(lerp(a, b, i / 6), h(i / 6)), up(lerp(a, b, (i + 1) / 6), h((i + 1) / 6)), 0.16); } }
    for (let i = 0; i < 8; i++) { const h = (t) => 6.15 + 1.6 * sin(PI * t), [t0, t1] = [i / 8, (i + 1) / 8], q = [up(lerp(A[0], B[0], t0), h(t0)), up(lerp(A[1], B[1], t0), h(t0)), up(lerp(A[1], B[1], t1), h(t1)), up(lerp(A[0], B[0], t1), h(t1))]; away(s, "metal #d5d9da", up(shade, -30), ...q); away(s, "metal #b4b9bb", up(shade, 60), ...q.map(([x, y, w]) => [x, y - 0.05, w])); }
    // Trusses under the arch, as a photo shows them.
    if (fine) for (let k = 0; k <= 5; k++) { const a = lerp(A[0], A[1], k / 5), e = lerp(B[0], B[1], k / 5), low = (t) => 5.4 + 1.6 * sin(PI * t), top = (t) => 6 + 1.6 * sin(PI * t); for (let i = 0; i < 12; i++) { const [t, v] = [i / 12, (i + 1) / 12]; s.bar("paint #e9e4d6", up(lerp(a, e, t), low(t)), up(lerp(a, e, v), low(v)), 0.09); s.bar("paint #e9e4d6", up(lerp(a, e, t), i % 2 ? top(t) : low(t)), up(lerp(a, e, v), i % 2 ? low(v) : top(v)), 0.06); } }
    townHall(s, fine);
    return s;
  };
  return { s: draw(true), light: draw(false), at: midOf(TOWN.plaza.map(xy)) };
}
/** Meters east and north of the town's middle, as the outlines below were read. */
const inTown = ([x, y]) => xy([24.7785 + y / 111320, -107.5072 + x / 101050]);
/** A front seen straight on: `a` meters to the right along it, `h` up, and `o` out toward the viewer. */
function front(from, to) {
  const [p, q] = [from, to].map(inTown), l = len(p, q), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], g = Math.max(ground(...p), ground(...q)), spot = (a, o) => [p[0] + u[0] * a + u[1] * o, p[1] + u[1] * a - u[0] * o];
  return { l, g, spot, at: (a, h, o = 0) => { const [x, y] = spot(a, o); return [x, g + h, -y]; } };
}
/** A flat plate from a counterclockwise outline of [a, h], with openings cut through it. */
function plate(s, m, f, ring, holes, o, thick) {
  const cuts = holes.map((r) => [...r].reverse()), all = [ring, ...cuts].flat(), P = (q, d) => f.at(q[0], q[1], d);
  for (const [i, j, k] of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), cuts.map((r) => r.map((p) => new Vector2(...p))))) { const t = [all[i], all[j], all[k]], up = area(t) > 0 ? t : [t[0], t[2], t[1]]; s.tri(m, ...up.map((q) => P(q, o))); s.tri(m, ...[up[0], up[2], up[1]].map((q) => P(q, o - thick))); }
  for (const r of [ring, ...cuts]) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.quad(m, P(p, o), P(p, o - thick), P(q, o - thick), P(q, o)); });
}
const rect = (a, b, h, k) => [[a, h], [b, h], [b, k], [a, k]], arch = (c, w, h, k, n = 8) => [[c - w / 2, h], [c + w / 2, h], ...Array.from({ length: n + 1 }, (_, i) => [c + (w / 2) * cos((i * PI) / n), k - w / 2 + (w / 2) * sin((i * PI) / n)])];
/** Aguaruto's parish church: a white front under a stepped bell wall, with its nave and the iron fence before it. */
function parish() {
  const WHITE = "paint #f0eee8", TRIM = "stone #dccdb2", IRON = "metal #24262a", draw = (fine) => {
    const s = shape(), f = front([-430.3, 345.6], [-429.9, 335.6]), c = 6.8, half = [[3.1, 6.3], [2.6, 6.6], [2.3, 7.2], [2.25, 8.6], [2.1, 9.1], [1.75, 9.4], [1.65, 10], [1.65, 11.4], [1.5, 11.9], [1.1, 12.2], [1, 12.7], [1, 13.4], [0.8, 13.8], [0.4, 14.05]];
    const arches = [[-1.45, 0.75, 6.9, 8.5], [0, 0.75, 6.9, 8.5], [1.45, 0.75, 6.9, 8.5], [-0.75, 0.75, 9.7, 11.4], [0.75, 0.75, 9.7, 11.4], [0, 0.8, 12.35, 13.6]].map(([a, w, h, k]) => [c + a, w, h, k]);
    plate(s, WHITE, f, [[0, -0.4], [10, -0.4], [10, 6.3], ...half.map(([a, h]) => [c + a, h]), [c, 14.1], ...[...half].reverse().map(([a, h]) => [c - a, h]), [0, 6.3]], arches.map((q) => arch(...q)), 0, 0.9);
    // Moldings: over each arch, along the cornice and around the door.
    for (const [a, w, h, k] of arches) { const r = arch(a, w + 0.3, h, k + 0.15).slice(2); for (let i = 0; i + 1 < r.length; i++) s.bar(TRIM, f.at(...r[i], 0.04), f.at(...r[i + 1], 0.04), 0.13, 0.13); }
    for (const [h, w] of [[5.3, 0.16], [6.3, 0.22]]) s.bar(TRIM, f.at(0, h, 0.05), f.at(10, h, 0.05), w, w);
    const D = 6.5; plate(s, TRIM, f, rect(D - 1.35, D + 1.35, 0.1, 3.75), [rect(D - 0.95, D + 0.95, 0.1, 3.35)], 0.12, 0.2); plate(s, "paint #4b2c22", f, rect(D - 0.95, D + 0.95, 0.1, 3.35), [], 0.03, 0.05); s.bar("paint #2f1b15", f.at(D, 0.1, 0.04), f.at(D, 3.35, 0.04), 0.05, 0.05);
    for (let k = 0; k < 2; k++) s.bar("stone #c9bda6", f.at(D - 1.9 + k * 0.2, 0.05 + k * 0.12, 0.65 - k * 0.3), f.at(D + 1.9 - k * 0.2, 0.05 + k * 0.12, 0.65 - k * 0.3), 0.5, 0.14);
    // Three wrought-iron stars on the wall, which light up after dark as the cross does.
    for (const a of [1.9, 4.45, 8.7]) { for (let k = 0; k < 4; k++) { const t = (k * PI) / 4; s.bar(IRON, f.at(a - 0.42 * cos(t), 4.1 - 0.42 * sin(t), 0.1), f.at(a + 0.42 * cos(t), 4.1 + 0.42 * sin(t), 0.1), 0.09, 0.06); } plate(s, "lamp #ffe2ad", f, arch(a, 0.3, 3.95, 4.25), [], 0.18, 0.08); }
    s.bar("neon #4d86ff", f.at(c, 14.05, -0.45), f.at(c, 15.7, -0.45), 0.14); s.bar("neon #4d86ff", f.at(c - 0.55, 15.1, -0.45), f.at(c + 0.55, 15.1, -0.45), 0.14);
    hut(s, [[-429.6, 335.7], [-401, 337], [-401, 345.5], [-429.6, 345.5]].map(inTown), 5.9, WHITE, "concrete #cfcabf"); hut(s, [[-407, 345.6], [-401, 345.6], [-401.5, 351], [-407.2, 350.8]].map(inTown), 4.3, WHITE, "concrete #cfcabf");
    // The yard and its fence, 7 m out, open in front of the door.
    pave(s, ccw([[-3, 0.2], [-3, 7], [13, 7], [13, 0.2]].map(([a, o]) => f.spot(a, o))), "stone #bfb09a", 0.05);
    for (const [p, q] of [[[-3, 0.2], [-3, 7]], [[-3, 7], [5, 7]], [[8, 7], [13, 7]], [[13, 7], [13, 0.2]]]) {
      const l = len(p, q), n = Math.round(l / 2.5), on = (t, h) => { const [x, y] = f.spot(...lerp(p, q, t)); return [x, ground(x, y) + h, -y]; };
      s.bar("stone #cfc3ac", on(0, 0.2), on(1, 0.2), 0.25, 0.5); for (const h of [0.6, 1.85]) s.bar(IRON, on(0, h), on(1, h), 0.05); for (let k = 0; k <= n; k++) s.bar(IRON, on(k / n, 0), on(k / n, 2.15), 0.14);
      if (fine) for (let k = 1; k < l / 0.2; k++) s.bar(IRON, on((k * 0.2) / l, 0.45), on((k * 0.2) / l, 2), 0.025);
    }
    return s;
  };
  return { s: draw(true), light: draw(false), at: inTown([-416, 341]) };
}
/** The town hall across from the square, white with two floors, and the family services office in cream beside it. */
function townHall(s, fine) {
  const WHITE = "paint #f1f0ea", CREAM = "paint #ebe2c8", f = front([-170.9, 54.2], [-152.3, 61.1]), hole = "glass #39434b", IRON = "metal #2b2d30";
  const box = (m, a, b, h, k, o, d) => { const p = [f.spot(a, o - d), f.spot(b, o - d), f.spot(b, o), f.spot(a, o)], up = (y) => ccw(p).map(([x, w]) => [x, f.g + y, -w]); s.skin(m, [up(h), up(k)], { base: h > 0.3 }); };
  hut(s, [[-152.3, 61.1], [-158.4, 77.8], [-168, 74.3], [-164.5, 64.7], [-173.5, 61.4], [-170.9, 54.2]].map(inTown), 6.8, WHITE, "concrete #cbc7bd");
  // The gable over the middle, the cream part and the office that steps forward.
  plate(s, WHITE, f, [[7.3, 6.7], [12.7, 6.7], [12.7, 7.1], [10.7, 8.3], [9.3, 8.3], [7.3, 7.1]], [], 0.08, 0.3);
  box(CREAM, 12.4, 14.9, -0.3, 7, 0.12, 0.3); box(CREAM, 14.9, 19.8, -0.3, 7.5, 1.3, 1.4);
  // The porch on the left, with a terrace above it.
  for (const a of [0.8, 3.4, 6]) box(WHITE, a - 0.18, a + 0.18, -0.3, 3.7, 2.2, 0.36); box(WHITE, 0.5, 6.4, 3.7, 4.8, 2.35, 2.4); plate(s, "paint #8f8d86", f, rect(3, 5.6, 5, 6.3), [], 0.03, 0.05); plate(s, "paint #56524b", f, rect(2.4, 4, 0, 2.6), [], 0.03, 0.05);
  const window = (a, b, h, k, o) => { plate(s, hole, f, rect(a, b, h, k), [], o + 0.03, 0.05); if (fine) for (let x = a + 0.12; x < b; x += 0.16) s.bar(IRON, f.at(x, h - 0.05, o + 0.1), f.at(x, k + 0.05, o + 0.1), 0.025); };
  window(8.7, 10.3, 4.2, 5.7, 0); window(12.9, 13.6, 4, 5.8, 0.12); window(14, 14.7, 4, 5.8, 0.12); window(15.6, 17.8, 4.4, 6.9, 1.3); plate(s, "paint #4a3326", f, arch(16.6, 1.6, 0, 2.9), [], 1.33, 0.05); window(8.2, 9.2, 1, 2.3, 0);
  box("metal #c9ccca", 7.6, 8.5, 5.2, 5.75, 0.55, 0.55); box(WHITE, 7.4, 12.4, -0.2, 2.6, 2.6, 0.25); box("stone #c3bbab", 7, 12.8, -0.2, 0.16, 5.5, 2.9);
  for (const h of [0.45, 0.85]) s.bar("paint #f4f3ee", f.at(13.2, h, 4.4), f.at(19.8, h, 4.4), 0.06); for (let k = 0; k <= 6; k++) s.bar("paint #f4f3ee", f.at(13.2 + k * 1.1, -0.2, 4.4), f.at(13.2 + k * 1.1, 0.95, 4.4), 0.08);
}
/** Panteón Aguaruto: each tomb and small chapel where the open outlines have it. */
function cemetery() {
  const WALLS = ["#efece4", "#e6e0d2", "#dfe6e6", "#ead9cf", "#d9d5cb", "#c9dbe0"], draw = () => {
    const s = shape(); pave(s, ccw(TOWN.cemetery.map(xy)), "stone #b8ab92", 0.04);
    TOWN.tombs.forEach(([high, line], i) => { const r = line.map(xy), size = Math.abs(area(r)), wall = WALLS[(i * 7) % WALLS.length]; if (r.length < 3) return; hut(s, r, high, `${i % 3 ? "paint" : "stone"} ${wall}`, i % 4 ? "stone #cfcabd" : "stone #a9705a"); if (high > 1.9 && size > 9) { const c = midOf(r), g = ground(...c) + high; s.bar("paint #f1efe8", [c[0], g, -c[1]], [c[0], g + 0.95, -c[1]], 0.09); s.bar("paint #f1efe8", [c[0] - 0.28, g + 0.65, -c[1]], [c[0] + 0.28, g + 0.65, -c[1]], 0.09); } });
    return s;
  };
  return { s: draw(), light: draw(), at: midOf(TOWN.cemetery.map(xy)) };
}
/** The Centro de Atención Múltiple: its buildings and its court. */
function schoolYard() {
  const draw = (fine) => {
    const s = shape(); pave(s, ccw(TOWN.school.map(xy)), "stone #b9ad97", 0.04);
    for (const [high, line] of TOWN.halls) {
      const r = ccw(line.map(xy)); if (high < 1.5) { if (Math.abs(area(r)) > 300) { pave(s, r, "concrete #9fa09a", 0.07); } continue; }
      const tall = max(3, min(high, 5)); hut(s, r, tall, "paint #e7dcc4", "concrete #cfcabf", 0.35);
      if (fine) r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = len(p, q), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [d[1] * 0.06, -d[0] * 0.06], g = ground(...lerp(p, q, 0.5)); for (let k = 0; k < floor(l / 2.8); k++) { const u = (k + 0.5) * (l / floor(l / 2.8)), at = (e, h) => [p[0] + d[0] * (u + e) + o[0], g + h, -(p[1] + d[1] * (u + e) + o[1])]; s.quad("glass #51606a", at(-0.8, 1), at(0.8, 1), at(0.8, 2.2), at(-0.8, 2.2)); } });
    }
    return s;
  };
  return { s: draw(true), light: draw(false), at: midOf(TOWN.school.map(xy)) };
}
/** A planted median: grass inside a curb. */
function median(s, ring) { const r = ccw(ring); pave(s, r, "plain #648a48", 0.2); r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = max(1, Math.round(len(p, q) / 12)); for (let k = 0; k < n; k++) { const a = lerp(p, q, k / n), b = lerp(p, q, (k + 1) / n); if (len(a, b) > 0.05) s.bar("concrete #d8d4c9", [a[0], ground(...a) + 0.1, -a[1]], [b[0], ground(...b) + 0.1, -b[1]], 0.18, 0.34); } }); }
/** The strip between the two roadways of Avenida Adolfo López Mateos, open where streets cross. */
function avenue() {
  const draw = () => {
    const s = shape(), one = route(TOWN.lanes[0]), two = route([...TOWN.lanes[1]].reverse()), gaps = TOWN.crossings.map(xy), mid = (t) => lerp(one.spot(one.l * t), two.spot(two.l * t), 0.5), N = Math.round(one.l / 4); let run = [];
    const lay = () => { for (let i = 0; i + 1 < run.length; i++) pave(s, ccw(strip(run[i], run[i + 1], 1.5)), "plain #648a48", 0.2); if (run.length > 1) for (const v of [-0.8, 0.8]) for (let i = 0; i + 1 < run.length; i++) { const [a, b] = strip(run[i], run[i + 1], Math.abs(v) * 2), [, , e, f] = strip(run[i], run[i + 1], Math.abs(v) * 2), [p, q] = v > 0 ? [a, f] : [b, e]; s.bar("concrete #d8d4c9", [p[0], ground(...p) + 0.1, -p[1]], [q[0], ground(...q) + 0.1, -q[1]], 0.18, 0.34); } run = []; };
    for (let i = 2; i <= N - 2; i++) { const p = mid(i / N); if (len(one.spot((one.l * i) / N), p) < 2.2 || gaps.some((q) => len(p, q) < 9)) lay(); else run.push(p); } lay(); return s;
  };
  return { s: draw(), light: draw(), at: xy(TOWN.lanes[0][2]) };
}
/** The highway's medians. One model may reach 500 m, so the west and the east half are two. */
const highway = (side) => () => { const x0 = xy([24.7733, -107.5094])[0], mine = TOWN.medians.filter((m) => midOf(m.ring.map(xy))[0] > x0 === (side === "east")), draw = () => { const s = shape(); for (const { ring } of mine) { const r = ring.map(xy).filter((p, i, a) => len(p, a[(i + 1) % a.length]) > 0.3); if (r.length > 2) median(s, r); } return s; }; return { s: draw(), light: draw(), at: midOf([min, max].map((f) => [0, 1].map((k) => f(...mine.flatMap((m) => m.ring).map((q) => xy(q)[k]))))) }; };
function townDiamond() { const draw = () => { const s = shape(); court(s, TOWN.diamond, "baseball"); return s; }; return { s: draw(), light: draw(), at: midOf(TOWN.diamond.map(xy)) }; }

const S360 = (page) => `https://www.sinaloa360.com/${page}/ (Fotografía: Miguel Angel Victoria / Sinaloa 360, CC BY 4.0)`, FROM = "Outlines and paths are from OpenStreetMap.";
const ALL = {
  "plazuela-obregon": { make: square, open: true, building: "w1480969314", name: "Quiosco de la Plazuela Obregón", notes: `${FROM} The bandstand's shape and colors are estimated from ${photo("Kiosko de la Obregon.jpg")}, and the side with its steps is a guess. The paving, planted beds and benches of the square and the paving of Paseo del Ángel are simplified, with estimated widths and colors.` },
  "mia-culiacan": { make: mia, building: "w292374355", name: "Museo y Teatro MIA", notes: `${FROM} The glass front with its slanted braces, the beam and the balcony are drawn from ${photo("Teatro MIA.jpg")}. The height of about 15.5 m is from Google Open Buildings 2.5D Temporal (2023). The other sides are plain.` },
  "parque-revolucion-culiacan": { make: revolution, open: true, building: "w183266131", name: "Parque Revolución", notes: `${FROM} The clock tower is drawn from ${photo("Torre reloj monumental del Parque Revolución.jpg")}. Its height of about 11 m and its place beside the mapped fountain are estimated. The chess tables are from ${photo("Mesas de ajedrez al aire libre.jpg")}, and their places are estimated.` },
  "la-lomita-culiacan": { make: lomita, building: "w281789881", name: "La Lomita", notes: `${FROM} The folded roof, the entrance and the tall windows are drawn from photos at ${S360("la-lomita")} and ${photo("Vista panorámica de Culiacán.jpg")}. Heights of 19 to 22 m are estimated from its length on the map. The pictures in the stained glass are works of art, so the glass is plain. The low annex at the south end is left out.` },
  "la-lomita-terraza": { make: terrace, open: true, building: "w281789883", name: "Mirador de La Lomita", notes: `${FROM} The cross, the railing, the clipped trees and the stairs are drawn from photos at ${S360("la-lomita")}. The cross's height of about 33 m, its place and the places of the trees are estimated.` },
  "estadio-dorados": { make: dorados, open: true, building: "w665630739", name: "Estadio Dorados", notes: `${FROM} The stands, the roof and the colors are drawn from photos at ${S360("estadio-banorte-los-dorados-sinaloa")}. All heights are estimated, with Google Open Buildings 2.5D Temporal (2023) as a guide. Advertising is left out.` },
  "estadio-tomateros": { make: tomateros, open: true, building: "w615782484", name: "Estadio de los Tomateros de Culiacán", notes: `${FROM} The stands, the roof in waves, the screen over the entrance and the scoreboard are drawn from photos at ${S360("estadio-de-los-tomateros-de-culiacan")} and simplified. All heights are estimated, with Google Open Buildings 2.5D Temporal (2023) as a guide. The field is placed by the shape of the outline.` },
  "puente-negro": { make: blackBridge, open: true, building: "w139144821", name: "Puente Negro", notes: `${FROM} The arched trusses, girders and piers are drawn from photos at ${S360("puente-negro-en-culiacan-sinaloa")}. The length of each truss (56 m), its height (11 m) and where the third one stands are estimated.` },
  "asta-monumental": { make: pole, open: true, building: "n1460579476", name: "Asta Monumental", notes: `Its place is from OpenStreetMap. The mast's 75 m, and 77 m with its lightning rod, are from the page below. Wikipedia gives 50 m for the whole program of such flagpoles, not for this one. Its thickness and base are estimated from photos at ${S360("asta-bandera-monumental")}. The flag is left out.` },
  "parque-constitucion": { make: constitution, open: true, building: "w469328712", name: "Parque Constitución", notes: `${FROM} The courts, fields and pools lie where the map has them. Their colors and lines are typical ones, and the roof over the pools is estimated from the satellites' 10 m.` },
  "parque-87-juegos": { make: fair, open: true, building: "w469330047", name: "Parque Culiacán 87", notes: `The Ferris wheel, the deck on scaffolding and the tables are drawn from ${photo("Parque 87.jpg")} (CC BY-SA 4.0), whose coordinates give the place. Heights and the exact spots are estimated.` },
  "parque-87-tobogan": { make: slide, open: true, building: "w1446639803", name: "Tobogán del Parque 87", notes: `${FROM} The slide's height of about 7.5 m and its colors are estimated.` },
  "parque-87-beisbol": { make: diamonds, open: true, building: "w1481441550", name: "Campos de béisbol del Parque 87", notes: `${FROM} Which corner is home is read from the shape of each field.` },
  "central-estacionamiento": { make: parking, open: true, building: "w287835765", name: "Estacionamiento de la Central de Autobuses", notes: `${FROM} The lines of the bays are typical ones.` },
  "puente-bimodal": { make: bimodal, open: true, building: "w230787298", name: "Puente Bimodal", road: { height: DECK, width: 4.6, ends: BIMODAL }, notes: `${FROM} The masts and cables are drawn from photos at ${S360("parque-las-riberas-de-culiacan")} and ${S360("torre-tres-rios")}. The masts' height of about 15 m over the deck is estimated from them.` },
  "puente-arcos-tamazula": { make: arches, open: true, building: "w475153307", name: "Puente peatonal del río Tamazula", notes: `${FROM} The arches and the winding ramp are drawn from photos at ${S360("parque-las-riberas-de-culiacan")} and ${photo("Culiacan bridge2019.jpg")} (CC BY-SA 4.0), whose coordinates give the bridge. Heights are estimated.` },
  "explanada-asta": { make: meeting, open: true, building: "w1480977647", name: "Explanada del Asta Bandera", notes: `${FROM} The lawns, the pool and the paving are drawn from an aerial photo at ${S360("parque-las-riberas-de-culiacan")}. Lettering and the flag are left out.` },
  "jardin-botanico-estanque": { make: lilies, open: true, building: "w179930786", name: "Jardín Botánico Culiacán", notes: `${FROM} The lily pond is drawn from photos at ${S360("jardin-botanico-culiacan")}. The garden's artworks are left out.` },
  ...Object.fromEntries(Object.entries(GROUNDS).map(([id, g]) => [id, { make: grounds(g), open: true, building: g.building, name: g.name, notes: `${FROM} Colors and lines are typical ones.` }])),
  "aguaruto-plazuela": { make: townSquare, open: true, building: "w273009379", name: "Plazuela de Aguaruto", notes: `${FROM} The kiosk's spot and size, the high roof and the town hall are from Overture Maps and Google Open Buildings 2.5D Temporal (2023). No open photo of the kiosk was found, so its shape, the walks, beds and lamps are typical ones. Roof and court from a photo at tvpacifico.mx/noticias/319996, town hall from one at riodoce.mx/2020/01/03 (Amenaza de bomba en Aguaruto). Its signs and pictures are left out.` },
  "aguaruto-parroquia": { make: parish, open: true, building: "n2778996554", name: "Parroquia de San Bartolomé Apóstol", notes: `OpenStreetMap has no outline of the church yet, so this uses the town's own number there. Outline: Overture Maps. Name and spot: INEGI's DENUE (2026). The front, bell wall, cross and fence are drawn from a photo by the city's culture institute (IMCC) in tusbuenasnoticias.com, "Fiestas Patronales de San Bartolomé 2025". Heights are estimated from it. The sides are plain because no photo shows them.` },
  "aguaruto-panteon": { make: cemetery, open: true, building: "w294293568", name: "Panteón Aguaruto", notes: `${FROM} Each tomb stands where Overture Maps has an outline, as high as Google Open Buildings 2.5D Temporal (2023) reads, within 1.3 to 3.2 m. Their colors and crosses are typical ones. The name is from INEGI's business directory (DENUE, 2026).` },
  "aguaruto-cam-10": { make: schoolYard, open: true, building: "w294293590", name: "Centro de Atención Múltiple 10", notes: `${FROM} Roofs and heights are from Overture Maps and Google Open Buildings 2.5D Temporal (2023). Colors and windows are typical ones. The name is from INEGI's business directory (DENUE, 2026).` },
  "aguaruto-beisbol": { make: townDiamond, open: true, building: "w294293581", name: "Campo de béisbol de Aguaruto", notes: `${FROM} Which corner is home is read from the shape of the field.` },
  "aguaruto-lopez-mateos": { make: avenue, open: true, building: "w765951831", name: "Avenida Adolfo López Mateos", notes: `${FROM} The map has two roadways 6 to 9 m apart. The grass between them is estimated.` },
  "aguaruto-carretera": { make: highway("west"), open: true, building: "w776254366", name: "Carretera Culiacán - Altata", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "aguaruto-carretera-oriente": { make: highway("east"), open: true, building: "w129171259", name: "Carretera Culiacán - Altata", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "iglesia-del-carmen": { make: carmen, building: "w131846676", name: "Iglesia del Carmen", notes: `${FROM} The pointed arch, its colors and the screen behind it are drawn from photos at ${S360("parroquia-de-nuestra-senora-del-carmen")}. The height of about 20 m is estimated from its width, and the length of the vault is a guess. The picture over the door is left out.` },
};
for (const d of ["models", "near"]) mkdirSync(folder + d, { recursive: true });
const chosen = process.argv.slice(2), facts = read("facts.json");
for (const [id, o] of Object.entries(ALL)) {
  if (chosen.length && !chosen.includes(id)) continue;
  const { s, light, at: [x, y] } = o.make(), foot = Math.round(smooth([2 * x, 2 * y]) * 10) / 10;
  const soup = async (t) => { for (const p of t.sets.values()) for (let j = 0; j < p.length; j += 3) { p[j] -= x; p[j + 1] -= foot; p[j + 2] += y; } return readGlb(glb(t)); };
  const { soup: fine, ...pictures } = await soup(s), { full, small, faces, smallFaces } = await packNear(fine, pictures);
  const model = { id, building: o.building, name: o.name, by: "eduardoemb", at: [LAT + y / KY, LON + x / KX].map((v) => Math.round(v * 1e7) / 1e7), near: true, ...(o.open && { open: true }), ...(o.road && { road: o.road }), replaces: [], source: `https://www.openstreetmap.org/${o.building[0] === "n" ? "node" : "way"}/${o.building.slice(1)}`, license: "ODbL-1.0", notes: o.notes, ...(await lightShape((await soup(light)).soup)) };
  saveModel(folder, model); writeFileSync(`${folder}near/${id}.bin`, full); writeFileSync(`${folder}near/${id}-small.bin`, small);
  scene = addToScene(scene, model, place.center); facts[o.building] = { ...facts[o.building], name: facts[o.building]?.name ?? o.name };
  console.log(`${o.name}: ${faces} triangles up close (${Math.round(full.length / 1024)} KB), ${smallFaces} on a phone (${Math.round(small.length / 1024)} KB)`);
}
writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
// The map gives the terminal no name of its own, so a rebuild drops it.
facts.w27033890 = { name: "Aeropuerto Internacional de Culiacán", use: "transportation", ...facts.w27033890 };
writeFileSync(`${folder}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
