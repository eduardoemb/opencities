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
/** The shared shape, with bars whose sides point outward. The shared ones point inward, so they look dark up close. Level rings of points may run either way around. */
function shape() {
  const s = plainShape(), skin = s.skin;
  s.skin = (m, rings, o) => { const level = rings.every((r, i) => r.every((p) => Math.abs(p[1] - r[0][1]) < 1e-6) && (!i || r[0][1] >= rings[i - 1][0][1])), wide = rings.reduce((n, r) => n + r.reduce((k, [x, , z], i) => { const [a, , b] = r[(i + 1) % r.length]; return k + a * z - x * b; }, 0), 0); skin(m, level && wide < 0 ? rings.map((r) => [...r].reverse()) : rings, o); };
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
/** Rows of seats going back and up. `M` places a spot by meters along the stand, meters back and height. Openings in `gaps` lead inside. */
function bank(t, M, fine, { a0, a1, d0, d1, h0, h1, rows, seat, aisles = [], step = "concrete #8d887e", wall = "concrete #b9b3a8", foot = -0.5, gaps = [], open = false }) {
  const CON = "concrete #b3ada2", mid = M((a0 + a1) / 2, (d0 + d1) / 2, (foot + h0) / 2), out = (m, ...q) => away(t, m, mid, ...q), d = (k) => d0 + ((d1 - d0) * k) / rows, h = (k) => h0 + ((h1 - h0) * k) / rows, deep = (d1 - d0) / rows, rise = (h1 - h0) / rows;
  if (!open) out(wall, M(a0, d1, foot), M(a1, d1, foot), M(a1, d1, h1), M(a0, d1, h1));
  else for (const lift of [-0.5]) t.quad("concrete #a29c91", M(a0, d0, h0 + lift), M(a1, d0, h0 + lift), M(a1, d1, h1 + lift), M(a0, d1, h1 + lift)), t.quad("concrete #a29c91", M(a0, d1, h1 + lift), M(a1, d1, h1 + lift), M(a1, d0, h0 + lift), M(a0, d0, h0 + lift));
  for (const a of [a0, a1]) out(wall, M(a, d0, open ? h0 - 0.5 : foot), M(a, d1, open ? h1 - 0.5 : foot), M(a, d1, h1), M(a, d0, h0));
  out(wall, M(a0, d0, open ? h0 - 0.5 : foot), M(a1, d0, open ? h0 - 0.5 : foot), M(a1, d0, h0), M(a0, d0, h0));
  if (!fine) { out(seat, M(a0, d0, h0), M(a1, d0, h0), M(a1, d1, h1), M(a0, d1, h1)); return; }
  for (let k = 0; k < rows; k++) {
    // What is left of this row between the openings, and then between the aisles.
    const cuts = gaps.filter((g) => d(k) >= g.d0 - 0.01 && d(k) < g.d1 - 0.01).sort((p, q) => p.a - q.a), spans = []; let from = a0; for (const g of cuts) { spans.push([from, g.a - g.w / 2]); from = g.a + g.w / 2; } spans.push([from, a1]);
    for (const [p, q] of spans) {
      out(CON, M(p, d(k), h(k)), M(q, d(k), h(k)), M(q, d(k + 1), h(k)), M(p, d(k + 1), h(k))); out(CON, M(p, d(k), h(k) - rise), M(q, d(k), h(k) - rise), M(q, d(k), h(k)), M(p, d(k), h(k)));
      const stops = [p - 0.35, ...aisles.filter((a) => a > p + 0.6 && a < q - 0.6), q + 0.35];
      for (let i = 0; i + 1 < stops.length; i++) {
        const [u, v] = [stops[i] + 0.65, stops[i + 1] - 0.65], b = d(k) + deep * 0.42, e = d(k) + deep * 0.92, y = h(k); if (v - u < 0.5) continue;
        // Seats of half a meter, in groups that a gap sets apart up close.
        const n = max(1, Math.round((v - u) / 3)); for (let j = 0; j < n; j++) { const x0 = u + ((v - u) * j) / n + 0.03, x1 = u + ((v - u) * (j + 1)) / n - 0.03; out(seat, M(x0, b, y + 0.42), M(x1, b, y + 0.42), M(x1, e, y + 0.38), M(x0, e, y + 0.38)); away(t, seat, M(x0, e + 1, y + 0.6), M(x0, e, y + 0.36), M(x1, e, y + 0.36), M(x1, e + 0.05, y + 0.84), M(x0, e + 0.05, y + 0.84)); away(t, seat, M(x0, e - 1, y + 0.6), M(x1, e + 0.07, y + 0.3), M(x0, e + 0.07, y + 0.3), M(x0, e + 0.07, y + 0.84), M(x1, e + 0.07, y + 0.84)); out(seat, M(x0, b, y + 0.24), M(x1, b, y + 0.24), M(x1, b, y + 0.42), M(x0, b, y + 0.42)); }
      }
      for (const a of stops.slice(1, -1)) { const e = d(k) + deep / 2; out(step, M(a - 0.6, e, h(k) + rise / 2), M(a + 0.6, e, h(k) + rise / 2), M(a + 0.6, d(k + 1), h(k) + rise / 2), M(a - 0.6, d(k + 1), h(k) + rise / 2)); out("paint #d8c05a", M(a - 0.6, e, h(k)), M(a + 0.6, e, h(k)), M(a + 0.6, e, h(k) + rise / 2), M(a - 0.6, e, h(k) + rise / 2)); out(step, M(a - 0.6, d(k), h(k) + 0.01), M(a + 0.6, d(k), h(k) + 0.01), M(a + 0.6, e, h(k) + 0.01), M(a - 0.6, e, h(k) + 0.01)); }
    }
  }
  const at = (x) => h0 + ((h1 - h0) * (x - d0)) / (d1 - d0);
  for (const g of gaps) {
    const [l, r, y] = [g.a - g.w / 2, g.a + g.w / 2, at(g.d0) - rise], top = at(g.d1) + 0.95, W = g.wall ?? wall;
    out("concrete #9b958a", M(l, g.d0, y + 0.02), M(r, g.d0, y + 0.02), M(r, g.d1, y + 0.02), M(l, g.d1, y + 0.02));
    for (const [a, o] of [[l, -0.18], [r, 0.18]]) { const q = [[a, g.d0, y], [a, g.d1, y], [a, g.d1, top], [a, g.d0, at(g.d0) + 0.95]], e = q.map(([x, z, w]) => [x + o, z, w]); t.quad(W, ...q.map((p) => M(...p))); t.quad(W, ...[...q].reverse().map((p) => M(...p))); t.quad(W, ...e.map((p) => M(...p))); t.quad(W, ...[...e].reverse().map((p) => M(...p))); t.bar(W, M(a + o / 2, g.d0, at(g.d0) + 0.95), M(a + o / 2, g.d1, top), 0.2); }
    t.bar(W, M(l - 0.18, g.d1, top - 0.3), M(r + 0.18, g.d1, top - 0.3), 0.2, 0.7); for (const q of [[M(l, g.d1, y), M(r, g.d1, y), M(r, g.d1, top - 0.6), M(l, g.d1, top - 0.6)]]) { t.quad("dull #2b2926", ...q); t.quad("dull #2b2926", ...[...q].reverse()); }
  }
}
/** A railing between two points, with a bar on top, one in the middle and posts. */
const railing = (t, m, a, b, high = 1, gap = 2) => { const up = (p, h) => [p[0], p[1] + h, p[2]], n = max(1, Math.round(hypot(...sub(b, a)) / gap)); for (const h of [high, high / 2]) t.bar(m, up(a, h), up(b, h), 0.06); for (let k = 0; k <= n; k++) { const p = lerp(a, b, k / n); t.bar(m, p, up(p, high), 0.06); } };
/** A rack of floodlights that looks along `look`, a flat direction. They glow after dark. */
function floods(t, at, along, look, wide, rows, fine) {
  const side = (k, h, o = 0) => [at[0] + along[0] * k + look[0] * o, at[1] + h, at[2] + along[1] * k + look[1] * o];
  for (let r = 0; r < rows; r++) { const h = r * 0.8; t.bar("metal #8c9092", side(-wide / 2, h), side(wide / 2, h), 0.1); const n = Math.round(wide / 0.85); for (let k = 0; k < n; k++) { const x = -wide / 2 + ((k + 0.5) * wide) / n; if (fine) { t.bar("metal #6d7173", side(x, h + 0.02, 0.05), side(x, h - 0.12, 0.42), 0.6); t.bar("lamp #fff4d6", side(x, h - 0.12, 0.42), side(x, h - 0.14, 0.47), 0.54); } } if (!fine) t.bar("lamp #fff4d6", side(-wide / 2, h, 0.3), side(wide / 2, h, 0.3), 0.6); }
  for (const x of [-wide / 2, 0, wide / 2]) t.bar("metal #8c9092", side(x, -1.2), side(x, rows * 0.8), 0.12);
}
const DORADOS = { fence: [[-106.1, 37.8], [-105.6, 47.4], [-103.3, 56], [-99.4, 63.1], [-93.7, 70.5], [-85.2, 77], [-73.9, 80.9], [-60.2, 82.6], [-12.5, 83.2], [34.1, 99.4], [60.7, 77.7], [68.1, 76.9], [76, 74.4], [84.7, 70.4], [91.8, 64.3], [98.1, 57.1], [101.8, 48.8], [105.6, 35.6]], lots: [[[-172.5, 59.8], [-115, 57.8], [-117.3, -67.3], [-180.7, -58.7]], [[-78.4, 150], [-56.6, 200.8], [14.8, 156.9], [8.8, 141.3], [-93.5, 114.4]], [[158.7, -4.9], [133.1, 60.8], [108.6, 51.5], [110.3, 2.7], [109.9, -25]]] };
function dorados() {
  // u runs north along the field, v to the west, where the roof is. The river is on the east side.
  const s = shape(), light = shape(), f = turned([24.830474, -107.404261], 96.3), YEL = "paint #e0ad2e", BLUE = "paint #2f4a86", CON = "concrete #c3bcb0", WHITE = "paint #ece9e2", STEEL = "metal #a9adae", L = 57.5, H = 37.5, P = (u, v, h) => f.p([u, v], h);
  const turnBy = ([u, v]) => { const [a, , b] = f.p([u, v], 0), [c, , d] = f.p([0, 0], 0); return [a - c, b - d]; };
  for (const [t, fine] of [[s, true], [light, false]]) {
    // The two ends: a low bank, a taller one with two openings, and a steep blue deck on a concrete frame.
    for (const e of [1, -1]) {
      const M = (a, d, h) => P(e * (L + d), e * a, h), even = (w, n) => Array.from({ length: n - 1 }, (_, k) => -w + (2 * w * (k + 1)) / n);
      bank(t, M, fine, { a0: -37, a1: 37, d0: 6, d1: 14, h0: 1.3, h1: 4.3, rows: 10, seat: YEL, aisles: even(37, 8) });
      bank(t, M, fine, { a0: -36.5, a1: 36.5, d0: 15.6, d1: 28, h0: 6, h1: 11.8, rows: 16, seat: YEL, aisles: even(36.5, 6), wall: YEL, foot: 4, open: true, gaps: [-18.2, 18.2].map((a) => ({ a, w: 3.4, d0: 15.6, d1: 20.25, wall: YEL })) });
      bank(t, M, fine, { a0: -35.5, a1: 35.5, d0: 29.6, d1: 43, h0: 13.2, h1: 20.6, rows: 17, seat: BLUE, aisles: even(35.5, 5), step: "paint #d3a52f", foot: 12, open: true, gaps: [-14.2, 14.2].map((a) => ({ a, w: 2.6, d0: 29.6, d1: 32.75, wall: BLUE })) });
      const slabby = (m, d0, d1, h, w, k = 0.35) => { t.skin(m, [h - k, h].map((y) => { const r = [[-w, d0], [w, d0], [w, d1], [-w, d1]].map(([a, d]) => M(a, d, y)); return r; }), { base: true }); };
      slabby(CON, 14, 15.7, 4.35, 37); slabby(CON, 28, 29.7, 11.85, 36.5); t.bar(YEL, M(-36.5, 15.6, 5.3), M(36.5, 15.6, 5.3), 0.25, 2); t.bar(BLUE, M(-35.5, 29.6, 12.9), M(35.5, 29.6, 12.9), 0.25, 2.1); t.bar(BLUE, M(-35.5, 43.1, 21.2), M(35.5, 43.1, 21.2), 0.25, 1.5);
      if (!fine) { for (let k = 0; k <= 4; k++) { const a = -34 + k * 17; t.bar(CON, M(a, 41, -0.4), M(a, 41, 19.4), 1); t.bar(CON, M(a, 27, -0.4), M(a, 27, 11), 1); } continue; }
      // The frame under the decks, open on every side, with its slanted beams and two flights of stairs.
      for (let k = 0; k <= 8; k++) {
        const a = -34 + k * 8.5; for (const [d, h] of [[17, 6], [27, 10.8], [41, 19]]) s.bar(CON, M(a, d, -0.4), M(a, d, h), 0.85);
        s.bar(CON, M(a, 15.8, 5.2), M(a, 28, 10.9), 0.5, 1); s.bar(CON, M(a, 29.6, 12.3), M(a, 43, 19.7), 0.5, 1); s.bar(CON, M(a, 17, 5), M(a, 41, 5), 0.5, 0.7); s.bar(CON, M(a, 27, 11.2), M(a, 41, 11.2), 0.5, 0.7);
      }
      for (const [d, h] of [[27, 5], [41, 5], [41, 11.2]]) s.bar(CON, M(-34.4, d, h), M(34.4, d, h), 0.45, 0.7); slabby("concrete #aea79b", 27, 41, 5.5, 34.4, 0.25); railing(s, WHITE, M(-34.4, 41.2, 5.5), M(34.4, 41.2, 5.5));
      for (const q of [-1, 1]) { const x = q * 25.5; for (const [d0, h0, d1, h1, w] of [[44.6, -0.3, 44.6, 5.5, 0], [44.6, 5.5, 44.6, 11.4, 1]]) { const from = x + (w ? -q : q) * 6, to = x + (w ? q : -q) * 4; for (let i = 0; i < 16; i++) s.bar("concrete #b3ada2", M(lerp([from], [to], (i + 0.5) / 16)[0], d0 - 1.4 + w * 2.6 - 1, h0 + ((h1 - h0) * (i + 0.5)) / 16), M(lerp([from], [to], (i + 0.5) / 16)[0], d1 + w * 2.6 - 1.2, h0 + ((h1 - h0) * (i + 0.5)) / 16), 0.62, 0.3); railing(s, STEEL, M(from, d0 + w * 2.6 - 1.1, h0), M(to, d1 + w * 2.6 - 1.1, h1), 1, 2.5); } }
      // Plain kiosks under the stand, and the walls of the changing rooms.
      for (const a of [-29.7, -12.7, 12.7, 29.7]) s.skin("paint #d9d2c0", [-0.4, 3.4].map((h) => [[a - 3.6, 28.5], [a + 3.6, 28.5], [a + 3.6, 33], [a - 3.6, 33]].map(([x, d]) => M(x, d, h))));
      for (const a of [-29.7, -12.7, 12.7, 29.7]) s.skin("dull #4c4a46", [1.1, 2.6].map((h) => [[a - 2.6, 33], [a + 2.6, 33], [a + 2.6, 33.06], [a - 2.6, 33.06]].map(([x, d]) => M(x, d, h))), { base: true });
      for (const [d, h, w, m] of [[5.9, 1.3, 37, WHITE], [15.7, 6.2, 36.5, YEL], [29.7, 13.9, 35.5, WHITE], [43.1, 21.9, 35.5, WHITE]]) railing(s, m, M(-w, d, h), M(w, d, h), 0.9, 2.4);
      // Stairs up the yellow wall, one on each side of an aisle.
      for (const a of even(36.5, 6)) for (const q of [-1, 1]) for (let i = 0; i < 5; i++) s.bar(CON, M(a + q * (3 - i * 0.55), 14.9, 4.45 + i * 0.34), M(a + q * (3 - i * 0.55), 15.6, 4.45 + i * 0.34), 0.55, 0.3);
    }
    // The scoreboard over the south deck.
    { const y = 23.2; t.bar("metal #2a2d33", P(-L - 43.2, -4.6, y), P(-L - 43.2, 4.6, y), 0.5, 3); if (fine) { for (const h of [y - 1.6, y + 1.6]) s.bar(WHITE, P(-L - 43.1, -4.8, h), P(-L - 43.1, 4.8, h), 0.6, 0.2); for (const v of [-5.2, 5.2]) s.bar("metal #3a3e45", P(-L - 43.2, v, y - 1.7), P(-L - 43.2, v, y + 1.7), 0.9); s.bar("lamp #ffcf6b", P(-L - 42.93, -3, y + 0.3), P(-L - 42.93, -1, y + 0.3), 0.05, 1.1); s.bar("lamp #ffcf6b", P(-L - 42.93, 1, y + 0.3), P(-L - 42.93, 3, y + 0.3), 0.05, 1.1); } }
    // The west side: two banks with three openings, a row of boxes and a deep roof on tall ribs.
    const W = (a, d, h) => P(-a, H + d, h), nine = Array.from({ length: 8 }, (_, k) => -L + 2 + ((k + 1) * (2 * L - 4)) / 9);
    bank(t, W, fine, { a0: -L + 2, a1: L - 2, d0: 5, d1: 14.6, h0: 1.3, h1: 4.9, rows: 12, seat: YEL, aisles: nine });
    bank(t, W, fine, { a0: -L + 2, a1: L - 2, d0: 16.2, d1: 30.6, h0: 6.5, h1: 13.6, rows: 18, seat: YEL, aisles: nine, wall: BLUE, gaps: [-37, 0, 37].map((a) => ({ a, w: 3.8, d0: 16.2, d1: 21, wall: "paint #e4dcc2" })) });
    slab(t, f, CON, [[L - 2, H + 14.6], [L - 2, H + 16.3], [-L + 2, H + 16.3], [-L + 2, H + 14.6]], 4.5, 4.95); t.bar(BLUE, W(-L + 2, 16.2, 5.8), W(L - 2, 16.2, 5.8), 0.25, 2);
    slab(t, f, WHITE, [[L - 2, H + 30.6], [L - 2, H + 37], [-L + 2, H + 37], [-L + 2, H + 30.6]], -0.4, 13.6); slab(t, f, WHITE, [[L - 2, H + 33.4], [L - 2, H + 37], [-L + 2, H + 37], [-L + 2, H + 33.4]], 13.6, 17.4);
    if (fine) {
      for (let k = 0; k <= 18; k++) { const a = -L + 2 + (k * (2 * L - 4)) / 18; s.bar(WHITE, W(a, 30.8, 14.4), W(a, 33.4, 14.4), 0.16, 1.5); s.bar(WHITE, W(a, 30.8, 13.6), W(a, 30.8, 17.5), 0.2); if (k < 18) { const b = a + (2 * L - 4) / 18; s.bar("glass #37474f", W(a + 0.3, 33.36, 15.3), W(b - 0.3, 33.36, 15.3), 0.1, 2.9); s.bar(YEL, W(a + 0.7, 32, 14.1), W(b - 0.7, 32, 14.1), 0.5, 0.45); } }
      s.bar(WHITE, W(-L + 2, 30.7, 14.1), W(L - 2, 30.7, 14.1), 0.2, 1.1); s.bar(WHITE, W(-L + 2, 32, 17.5), W(L - 2, 32, 17.5), 3.4, 0.3);
      for (const [d, h, m] of [[4.9, 1.3, WHITE], [16.3, 6.8, "paint #ddb64a"]]) railing(s, m, W(-L + 2, d, h), W(L - 2, d, h), 0.9, 2.4);
      for (const a of nine) for (const q of [-1, 1]) for (let i = 0; i < 5; i++) s.bar(BLUE, W(a + q * (3 - i * 0.55), 15.4, 5.05 + i * 0.33), W(a + q * (3 - i * 0.55), 16.1, 5.05 + i * 0.33), 0.55, 0.3);
    }
    // The roof is a wedge, thin over the seats and thick at the back, white below and rust red on top, under white ribs.
    { const a = L - 0.5, F = [11, 20.2, 19.7], Q = [24, 21, 18.7], B = [38, 20.4, 17.4], sec = [F, Q, B], mid = P(0, H + 25, 19.4), RED = "metal #a8665a"; for (let i = 0; i < 2; i++) { const [p, q] = [sec[i], sec[i + 1]]; away(t, RED, mid, W(-a, p[0], p[1]), W(a, p[0], p[1]), W(a, q[0], q[1]), W(-a, q[0], q[1])); away(t, "paint #ddd7ca", mid, W(-a, p[0], p[2]), W(a, p[0], p[2]), W(a, q[0], q[2]), W(-a, q[0], q[2])); for (const e of [-a, a]) away(t, WHITE, mid, W(e, p[0], p[1]), W(e, q[0], q[1]), W(e, q[0], q[2]), W(e, p[0], p[2])); } for (const [d, h0, h1] of [[11, 19.7, 20.2], [38, 17.4, 20.4]]) away(t, WHITE, mid, W(-a, d, h0), W(a, d, h0), W(a, d, h1), W(-a, d, h1));
      const top = (d) => d < 24 ? 20.2 + ((d - 11) * 0.8) / 13 : 21 - ((d - 24) * 0.6) / 14;
      if (fine) for (let d = 12.2; d < 38; d += 1.7) s.bar(d % 3.4 < 1.7 ? "metal #b97a6c" : "metal #8f5348", W(-a, d, top(d) + 0.12), W(a, d, top(d) + 0.12), 0.3, 0.24);
      for (let k = 0; k <= 12; k += fine ? 1 : 3) { const x = -a + 0.4 + (k * (2 * a - 0.8)) / 12; t.bar(WHITE, W(x, 38.4, -0.4), W(x, 38.4, 24.2), 1, 1.3); if (fine) { s.bar(WHITE, W(x, 12, 20.7), W(x, 24, 21.5), 0.42, 0.7); s.bar(WHITE, W(x, 24, 21.5), W(x, 38.4, 21.3), 0.42, 0.9); } }
      const [x, z] = turnBy([1, 0]), [p, q] = turnBy([0, -1]); for (let k = 0; k < 5; k++) floods(t, P(-44 + k * 22, H + 11.2, 21.6), [x, z], [p, q], 11, fine ? 2 : 1, fine);
    }
    // Its street side: white bays between the posts, with windows above and doors below. The advertising that covers it is left out.
    if (fine) for (let k = 0; k < 12; k++) { const a = -L + 1 + (k * (2 * L - 2)) / 12, b = a + (2 * L - 2) / 12, D = 37.05; for (const [h, m, c, i] of [[1.5, "dull #55524c", 3, 2.2], [6.6, "glass #40535d", 2, 1.1], [10.6, "glass #40535d", 2, 1.1], [15, "paint #d8d3c6", 2.8, 0.8]]) s.bar(k % 4 === 1 && h < 2 ? "metal #7c8184" : m, W(a + i, D, h), W(b - i, D, h), 0.14, c); s.bar("paint #cfc8b8", W(a, D + 0.1, 4.5), W(b, D + 0.1, 4.5), 0.4, 0.5); s.bar("paint #cfc8b8", W(a, D + 0.1, 12.6), W(b, D + 0.1, 12.6), 0.4, 0.5); }
    // The low east side along the river: seats, two rows of boxes and a line of bare posts that never got a roof.
    const E = (a, d, h) => P(a, -H - d, h); bank(t, E, fine, { a0: -L + 2, a1: L - 2, d0: 5, d1: 13.4, h0: 1.3, h1: 4.5, rows: 11, seat: YEL, aisles: nine });
    slab(t, f, WHITE, [[-L + 2, -H - 13.4], [-L + 2, -H - 19.6], [L - 2, -H - 19.6], [L - 2, -H - 13.4]], -0.4, 4.6); slab(t, f, WHITE, [[-L + 2, -H - 16.4], [-L + 2, -H - 19.6], [L - 2, -H - 19.6], [L - 2, -H - 16.4]], 4.6, 7.2); slab(t, f, "concrete #cdc6b8", [[-L + 2, -H - 15.4], [-L + 2, -H - 19.9], [L - 2, -H - 19.9], [L - 2, -H - 15.4]], 8.9, 9.2);
    if (fine) {
      for (let k = 0; k <= 24; k++) { const a = -L + 2 + (k * (2 * L - 4)) / 24; s.bar(WHITE, E(a, 13.5, 5.1), E(a, 16.4, 5.1), 0.14, 1); s.bar(WHITE, E(a, 15.7, 7.2), E(a, 15.7, 8.9), 0.14); s.bar(WHITE, E(a, 19.5, 7.2), E(a, 19.5, 8.9), 0.14); if (k < 24) { const b = a + (2 * L - 4) / 24; for (const [d, h] of [[14.6, 5], [15.7, 5.3], [17.6, 7.6]]) s.bar(k % 3 ? YEL : "paint #3c5fa0", E(a + 0.5, d, h), E(b - 0.5, d, h), 0.5, 0.45); s.bar("dull #55524c", E(a + 0.6, 19.63, 2), E(b - 0.6, 19.63, 2), 0.1, 2.2); } }
      s.bar(WHITE, E(-L + 2, 13.5, 5), E(L - 2, 13.5, 5), 0.18, 1); s.bar(WHITE, E(-L + 2, 16.4, 7.6), E(L - 2, 16.4, 7.6), 0.18, 1); railing(s, WHITE, E(-L + 2, 4.9, 1.3), E(L - 2, 4.9, 1.3), 0.9, 2.4);
    }
    for (let k = 0; k <= 14; k += fine ? 1 : 2) { const a = -L + 3 + (k * (2 * L - 6)) / 14; t.bar(CON, E(a, 19, 9), E(a, 19, 14), 0.55, 1.3); if (fine) s.bar(CON, E(a, 17.8, 13.4), E(a, 19, 13.4), 0.5, 0.8); }
    { const [x, z] = turnBy([1, 0]), [p, q] = turnBy([0, 1]); for (const u of [-39, 0, 39]) { floods(t, P(u, -H - 16.4, 13.4), [x, z], [p, q], 7, fine ? 3 : 2, fine); if (fine) { for (const k of [-3, 3]) { s.bar(STEEL, E(u + k, 16.6, 9.1), E(u + k, 16.6, 15.4), 0.18); s.bar(STEEL, E(u + k, 18.6, 9.1), E(u + k, 16.6, 13), 0.12); } s.bar(STEEL, E(u - 3.6, 17.2, 12.1), E(u + 3.6, 17.2, 12.1), 1.2, 0.12); railing(s, STEEL, E(u - 3.6, 17.8, 12.1), E(u + 3.6, 17.8, 12.1), 1, 1.8); } } }
    // Round low buildings fill the two west corners, the south one under a red roof.
    for (const e of [1, -1]) { const ring = (r, h) => [[L + 2, H + 5], ...Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * (PI / 2); return [L + 2 + r * cos(a), H + 5 + r * sin(a)]; })].map(([u, v]) => P(e * u, v, h)), put = (m, r, h0, h1) => { const q = [ring(r, h0), ring(r, h1)]; t.skin(m, e > 0 ? q.map((x) => [...x].reverse()) : q, { base: true }); }; put(e > 0 ? BLUE : "paint #3b4a63", 30, -0.4, 5.2); put(e > 0 ? "concrete #cfc8ba" : "paint #b4766a", 30.5, 5.2, 5.6);
      if (fine) { const at = (r, k, h) => { const a = (k / 24) * (PI / 2); return P(e * (L + 2 + r * cos(a)), H + 5 + r * sin(a), h); }; for (let k = 0; k <= 24; k++) s.bar(WHITE, at(30.2, k, -0.4), at(30.2, k, 5.2), 0.24); for (let k = 0; k < 24; k++) { s.bar(WHITE, at(30.2, k, 3.6), at(30.2, k + 1, 3.6), 0.18); if (k % 3 === 1) s.bar("dull #2f3337", at(30.12, k + 0.15, 1.6), at(30.12, k + 0.85, 1.6), 0.14, 2.6); railing(s, WHITE, at(30, k, 5.6), at(30, k + 1, 5.6), 0.9, 4); } for (const r of [10, 20]) for (let k = 0; k < 24; k += 2) s.bar(e > 0 ? "concrete #b9b2a4" : "paint #9d6257", at(r, k, 5.62), at(r, k + 2, 5.62), 0.25, 0.1); } }
    // Two round towers beside the river stand, with a ring to stand on around the top and the middle.
    for (const e of [1, -1]) {
      const c = [e * (L + 9), -H - 9], n = fine ? 28 : 12, drum = (m, r, h0, h1, o) => t.skin(m, [h0, h1].map((h) => round(r, 0, n).map(([a, , b]) => P(c[0] + a, c[1] + b, h)).reverse()), o); drum("paint #2f5fa8", 3, -0.3, 11.6);
      for (const h of [4.2, 7.9, 11.6]) { drum(WHITE, 4.9, h, h + 0.35, { base: true }); if (fine) for (let k = 0; k < 28; k++) { const at = (i, r, y) => { const a = (i / 28) * 2 * PI; return P(c[0] + r * cos(a), c[1] + r * sin(a), y); }; s.bar(WHITE, at(k, 4.8, h + 1.3), at(k + 1, 4.8, h + 1.3), 0.07); s.bar(WHITE, at(k, 4.8, h + 0.9), at(k + 1, 4.8, h + 0.9), 0.05); if (k % 2) s.bar(WHITE, at(k, 4.8, h + 0.3), at(k, 4.8, h + 1.3), 0.07); if (h < 5 && k % 7 === 0) s.bar(WHITE, at(k, 4.5, -0.4), at(k, 4.5, 11.6), 0.35); } }
    }
  }
  // The field, with the lines of the game, mown in stripes.
  const field = (r, m, h) => pave(s, ccw(r.map(f.flat)), m, h), box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], N = "paint #f2f2ee", ln = (a, b, w = 0.13) => field(strip(a, b, w), N, 0.085), X = 52.5, Y = 34, frame = (e, d, w) => { ln([e * X, -w], [e * (X - d), -w]); ln([e * (X - d), -w], [e * (X - d), w]); ln([e * (X - d), w], [e * X, w]); };
  field(box(-L - 6, -H - 5, L + 6, H + 5), "plain #5f8f3c", 0.05); for (let k = 0; k < 10; k += 2) field(box(-X + k * 10.5, -Y - 1, -X + (k + 1) * 10.5, Y + 1), "plain #6a9c43", 0.065);
  for (const [a, b] of [[[-X, -Y], [X, -Y]], [[X, -Y], [X, Y]], [[X, Y], [-X, Y]], [[-X, Y], [-X, -Y]], [[0, -Y], [0, Y]]]) ln(a, b);
  const curve = (c, r, from, to, n) => { for (let k = 0; k < n; k++) { const at = (i) => { const a = from + ((to - from) * i) / n; return [c[0] + r * cos(a), c[1] + r * sin(a)]; }; ln(at(k), at(k + 1)); } }; curve([0, 0], 9.15, 0, 2 * PI, 36); field(round(0.25, 0, 10).map(([a, , b]) => [a, b]), N, 0.09);
  for (const e of [1, -1]) {
    frame(e, 16.5, 20.16); frame(e, 5.5, 9.16); field(round(0.2, 0, 10).map(([a, , b]) => [e * (X - 11) + a, b]), N, 0.09); curve([e * (X - 11), 0], 9.15, (e > 0 ? PI : 0) - 0.926, (e > 0 ? PI : 0) + 0.926, 14);
    for (const q of [1, -1]) { curve([e * X, q * Y], 1, e > 0 ? (q > 0 ? PI : PI / 2) : q > 0 ? -PI / 2 : 0, e > 0 ? (q > 0 ? 1.5 * PI : PI) : q > 0 ? 0 : PI / 2, 5); s.bar("paint #e3c23c", P(e * X, q * Y, 0), P(e * X, q * Y, 1.5), 0.05); s.bar(BLUE, P(e * X, q * Y, 1.32), P(e * X - 0.4, q * Y, 1.32), 0.03, 0.3); }
    // The goal and its net.
    for (const v of [-3.66, 3.66]) { s.bar(N, P(e * X, v, 0), P(e * X, v, 2.44), 0.12); s.bar(N, P(e * X, v, 2.44), P(e * (X + 1), v, 2.4), 0.05); s.bar(N, P(e * (X + 1), v, 2.4), P(e * (X + 2), v, 0), 0.05); } s.bar(N, P(e * X, -3.66, 2.44), P(e * X, 3.66, 2.44), 0.12); s.bar(N, P(e * (X + 2), -3.66, 0.1), P(e * (X + 2), 3.66, 0.1), 0.05);
    for (let k = 0; k <= 12; k++) { const v = -3.66 + k * 0.61; s.bar(N, P(e * (X + 1), v, 2.4), P(e * (X + 2), v, 0.1), 0.02); s.bar(N, P(e * X, v, 2.44), P(e * (X + 1), v, 2.4), 0.02); } for (let k = 1; k < 5; k++) { const g = k / 5; s.bar(N, P(e * (X + 1 + g), -3.66, 2.4 * (1 - g)), P(e * (X + 1 + g), 3.66, 2.4 * (1 - g)), 0.02); for (const v of [-3.66, 3.66]) s.bar(N, P(e * X, v, 2.44 * (1 - g)), P(e * (X + 1 + g), v, 2.4 * (1 - g)), 0.02); }
  }
  // Boards around the field, blank, and three shelters for the teams and the referees on the west side.
  const board = (a, b, n) => { for (let k = 0; k < n; k++) s.bar(k % 3 === 1 ? BLUE : k % 3 ? "paint #dfb23a" : WHITE, P(...lerp(a, b, (k + 0.02) / n), 0.5), P(...lerp(a, b, (k + 0.98) / n), 0.5), 0.12, 0.95); }; for (const e of [1, -1]) board([e * (L + 4.6), -H + 1], [e * (L + 4.6), H - 1], 12); board([-L + 2, -H - 3.6], [L - 2, -H - 3.6], 18); board([-L + 2, H + 4], [-14, H + 4], 7); board([14, H + 4], [L - 2, H + 4], 7);
  for (const [u, w] of [[-9.5, 7], [0, 4.4], [9.5, 7]]) { const q = (a, v, h) => P(u + a, H + v, h); for (const a of [-w / 2, w / 2]) { s.bar(STEEL, q(a, 3.3, 0), q(a, 3.3, 2.1), 0.08); s.bar(STEEL, q(a, 3.3, 2.1), q(a, 1.6, 2.25), 0.08); for (const z of [0, 1]) { const g = [q(a, 3.3, 0.1), q(a, 1.9, 0.1), q(a, 1.6, 2.2), q(a, 3.3, 2.1)]; s.quad("glass #9fb6bb", ...(z ? g : g.reverse())); } } s.bar("paint #e9e6dc", q(-w / 2 - 0.1, 2.45, 2.22), q(w / 2 + 0.1, 2.45, 2.22), 1.9, 0.07); s.bar(BLUE, q(-w / 2, 3.35, 1.05), q(w / 2, 3.35, 1.05), 0.06, 2); for (let a = -w / 2 + 0.5; a < w / 2 - 0.2; a += 0.6) { s.bar(YEL, q(a - 0.22, 2.75, 0.45), q(a + 0.22, 2.75, 0.45), 0.42, 0.08); s.bar(YEL, q(a - 0.22, 2.98, 0.78), q(a + 0.22, 2.98, 0.78), 0.07, 0.6); } }
  // Outside: the white fence with its gates, and the parking lots with their lamps.
  const on = (p, h) => { const [x, y] = f.flat(p); return [x, ground(x, y) + h, -y]; };
  DORADOS.fence.slice(1).forEach((q, i) => { const p = DORADOS.fence[i], l = len(p, q), n = Math.round(l / 2.6); s.bar(WHITE, on(p, 0.2), on(q, 0.2), 0.2, 0.5); for (const h of [1.1, 2.1]) s.bar(WHITE, on(p, h), on(q, h), 0.07); for (let k = 0; k < n; k++) s.bar(WHITE, on(lerp(p, q, k / n), 0), on(lerp(p, q, k / n), 2.3), 0.16); for (let k = 1; k < l / 0.45; k++) s.bar(WHITE, on(lerp(p, q, (k * 0.45) / l), 0.4), on(lerp(p, q, (k * 0.45) / l), 2.1), 0.035); });
  for (const [u, v, a] of [[-99, 63.8, 0.95], [-36, 82.9, 0], [11, 91.4, 0.33], [48, 88, -0.68]]) { const q = (i, j) => [u + i * cos(a) - j * sin(a), v + i * sin(a) + j * cos(a)]; for (const i of [-3, 0, 3]) for (const j of [-1.6, 1.6]) s.bar(WHITE, on(q(i, j), 0), on(q(i, j), 2.9), 0.2); s.bar(WHITE, on(q(-3.6, 0), 3), on(q(3.6, 0), 3), 4.2, 0.24); for (const i of [-1.5, 1.5]) { s.bar(STEEL, on(q(i, -0.5), 0), on(q(i, -0.5), 1.05), 0.3); s.bar(STEEL, on(q(i - 0.9, -0.5), 0.9), on(q(i + 0.9, -0.5), 0.9), 0.05); } }
  for (const lot of DORADOS.lots) {
    const r = ccw(lot), us = r.map((p) => p[0]), vs = r.map((p) => p[1]), inside = inset(r, 3), within = (p) => inside.every((a, i) => { const b = inside[(i + 1) % inside.length]; return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0; }); field(r, "concrete #86847f", 0.05);
    for (let u = min(...us) + 6; u < max(...us); u += 17) for (let v = min(...vs); v < max(...vs); v += 2.7) if (within([u - 5, v]) && within([u + 5, v])) field(strip([u - 5, v], [u + 5, v], 0.12), "paint #e4e2da", 0.08);
    for (let u = min(...us) + 14.5; u < max(...us); u += 34) for (let v = min(...vs) + 12; v < max(...vs); v += 32) if (within([u, v])) { s.bar("concrete #cfc9bd", on([u, v], 0), on([u, v], 0.7), 0.6); s.bar(STEEL, on([u, v], 0.5), on([u, v], 9), 0.16); for (const e of [-1, 1]) { s.bar(STEEL, on([u, v], 8.9), on([u + e * 1.3, v], 9.1), 0.09); s.bar("lamp #ffe9b8", on([u + e * 1, v], 9.05), on([u + e * 1.7, v], 9.1), 0.3, 0.1); } }
  }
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

// ---------------------------------------------------------------- the airport
// Lines from OpenStreetMap, read on December 28, 2026. u runs northeast along the terminal, v from the parking lot toward the runway.
const AIR = JSON.parse(readFileSync(new URL("culiacan-airport.json", import.meta.url), "utf8")), HALL = [24.766716, -107.469719];
/** Spots in the airport's own directions, with heights above the ground right there. */
function airport() {
  const f = turned(HALL, 56.8), [x0, y0] = xy(HALL), a = (56.8 * PI) / 180, uv = (p) => { const [x, y] = xy(p), e = x - x0, n = y - y0; return [e * cos(a) + n * sin(a), n * cos(a) - e * sin(a)]; };
  return { ...f, uv, on: (u, v, h) => { const [x, y] = f.flat([u, v]); return [x, ground(x, y) + h, -y]; } };
}
/** A box between two spots of the airport's own directions. */
const block = (t, m, P, u0, v0, u1, v1, h0, h1) => t.skin(m, [h0, h1].map((h) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => P(u, v, h))), { base: h0 > 0.2 });
const pipe = (t, m, P, u, v, r, h0, h1, n = 14, r1 = r) => t.skin(m, [[r, h0], [r1, h1]].map(([q, h]) => Array.from({ length: n }, (_, i) => P(u + q * cos((i / n) * 2 * PI), v + q * sin((i / n) * 2 * PI), h))), { base: h0 > 0.2 });
/** The terminal: a long hall under an arched roof, a deep porch over the road with two round glass stairs, and a glass front toward the planes. */
function terminal() {
  const { g, p, flat } = airport(), s = shape(), light = shape(), P = (u, v, h) => p([u, v], h), PANEL = "metal #c4c8ca", DARK = "metal #8d9397", ROOF = "metal #b9bfc2", WHITE = "paint #eceeed", GLASS = "glass #6f9da3", TEAL = "glass #5f9aa0", FRAME = "metal #dfe3e3";
  for (const [t, fine] of [[s, true], [light, false]]) {
    // The hall, low toward the street, and its roof, which rises toward the planes and bends down at both ends.
    block(t, PANEL, P, -80.8, -7.8, 70.4, 34, -0.4, 8.6); const top = (u) => 12.6 - 2 * ((u + 5) / 76) ** 2, prof = [[-8.4, 8.9], [6, 10.2], [22, 11.8], [38, 12.6], [46, 12.5], [48.6, 11.9], [49.4, 11.2]], n = fine ? 26 : 8, U = (i) => -82 + (i * 153.6) / n, H = (u, h) => h - (12.6 - top(u)) * ((h - 8) / 4.6);
    for (let i = 0; i < n; i++) {
      const [q, r] = [U(i), U(i + 1)], from = P((q + r) / 2, 24, 8.4); for (let k = 0; k + 1 < prof.length; k++) { const [[v0, h0], [v1, h1]] = [prof[k], prof[k + 1]]; away(t, k > 2 ? "metal #aab1b5" : ROOF, from, P(q, v0, H(q, h0)), P(r, v0, H(r, h0)), P(r, v1, H(r, h1)), P(q, v1, H(q, h1))); }
      // Its underside slopes back to the glass.
      away(t, DARK, P((q + r) / 2, 40, 30), P(q, 49.4, H(q, 11.2)), P(r, 49.4, H(r, 11.2)), P(r, 41, H(r, 10.2)), P(q, 41, H(q, 10.2))); away(t, PANEL, from, P(q, -8.4, H(q, 8.9)), P(r, -8.4, H(r, 8.9)), P(r, -8.4, 7.9), P(q, -8.4, 7.9));
    }
    for (const u of [-82, 71.6]) { for (let k = 0; k + 1 < prof.length; k++) { const [[v0, h0], [v1, h1]] = [prof[k], prof[k + 1]]; away(t, DARK, P(-5, 20, 9), P(u, v0, H(u, h0)), P(u, v1, H(u, h1)), P(u, v1, 8), P(u, v0, 8)); } }
    // Toward the planes: a tall band of glass over a white ledge, and doors behind slanted columns below.
    block(t, GLASS, P, -79.6, 33.5, 69.2, 41, 5.2, 9.9); block(t, WHITE, P, -80.6, 33.5, 70.2, 43.4, 4.5, 5.2); block(t, "glass #41575c", P, -79.6, 33.5, 69.2, 38, -0.4, 4.5);
    if (fine) {
      for (let u = -79.6; u <= 69.3; u += 3.1) s.bar(FRAME, P(u, 41.05, 5.2), P(u, 41.05, 9.9), 0.09); for (const h of [6.7, 8.2]) s.bar(FRAME, P(-79.6, 41.05, h), P(69.2, 41.05, h), 0.08); for (let u = -78; u < 69; u += 3.1) s.bar(FRAME, P(u, 38.05, 0), P(u, 38.05, 4.5), 0.08);
      for (let u = -76; u <= 67; u += 9.5) for (const e of [-1, 1]) s.bar(WHITE, P(u + e * 0.25, 41.6, 0), P(u + e * 1.7, 42.6, 4.6), 0.32); for (let u = -76; u <= 67; u += 9.5) s.bar(WHITE, P(u, 41.2, 5.2), P(u, 46.5, H(u, 11.4)), 0.24);
      for (let u = -78.5; u < 70; u += 6.4) s.bar("metal #9ea5a9", P(u, 6, H(u, 10.25)), P(u, 38, H(u, 12.65)), 0.12, 0.1); for (let k = 0; k < 9; k++) { const u = -70 + k * 15.6; block(s, "metal #9da3a6", (a, b, h) => P(a, b, h + H(u, 9.7)), u, 1.5, u + 3, 4.2, 0, 1.4); }
    }
    // The street side: doors and windows on two floors, and a canopy on both sides of the porch.
    if (fine) for (const [q, r] of [[-79, -30], [19.5, 69]]) { const c = Math.round((r - q) / 4.1); for (let k = 0; k < c; k++) { const u = q + ((r - q) * (k + 0.5)) / c; s.bar("glass #48616a", P(u - 1.75, -7.86, 6.1), P(u + 1.75, -7.86, 6.1), 0.1, 1.9); s.bar(k % 3 === 1 ? "glass #7fb0b4" : "glass #48616a", P(u - 1.75, -7.86, 1.5), P(u + 1.75, -7.86, 1.5), 0.1, 2.9); s.bar("metal #a3a9ac", P(u + 2.05, -7.84, -0.2), P(u + 2.05, -7.84, 8.6), 0.12); } }
    for (const [q, r] of [[-72, -30.5], [20, 64]]) { away(t, WHITE, P((q + r) / 2, -10, 0), P(q, -7.9, 4.2), P(r, -7.9, 4.2), P(r, -13, 3.5), P(q, -13, 3.5)); away(t, "paint #d5d8d6", P((q + r) / 2, -10, 60), P(q, -7.9, 4.12), P(r, -7.9, 4.12), P(r, -13, 3.42), P(q, -13, 3.42)); if (fine) for (let k = 0; k <= 7; k++) { const u = lerp([q + 0.5], [r - 0.5], k / 7)[0]; s.bar(WHITE, P(u, -12.4, 0), P(u, -12.4, 3.5), 0.16); s.bar(WHITE, P(u, -12.4, 2.6), P(u, -9.5, 3.9), 0.09); } }
    // The porch. Its roof slopes down inside to a wide window, between two walls that open outward.
    const A = -29, B = 18.5, F = -33.7, from = P(-5, -20, 7); block(t, PANEL, P, A, F, B, -7.9, 11.2, 12.6); block(t, WHITE, P, A - 0.15, F - 0.2, B + 0.15, F + 0.2, 11.9, 12.3); block(t, WHITE, P, A, -26, B, -7.9, 3.7, 4.7); block(t, PANEL, P, A, -24.5, B, -7.9, 4.7, 11.2);
    away(t, DARK, P(-5, -29, 40), P(A, F, 11.2), P(B, F, 11.2), P(B - 6, -25, 8.9), P(A + 6, -25, 8.9)); block(t, TEAL, P, A + 5.8, -25.1, B - 5.8, -24.4, 4.7, 8.9);
    for (const [e, i, k] of [[A, A + 6, -1], [B, B - 6, 1]]) { away(t, "metal #d3d6d7", P(k * 60 - 5, -28, 7), ...[P(e, F, 3.5), P(i, -25, 3.9), P(i, -25, 8.9), P(e, F, 11.2)]); away(t, "metal #d3d6d7", P(-5, -29, 7), P(i, -25, 3.9), P(e, F, 3.5), P(e, F, 11.2), P(i, -25, 8.9)); away(t, PANEL, from, P(e, F, 3.5), P(e, -7.9, 3.5), P(e, -7.9, 11.2), P(e, F, 11.2)); away(t, DARK, P(e, -28, 60), P(e, F, 3.5), P(e, -24.5, 3.5), P(i, -25, 3.9), P(i, -25, 3.9)); }
    for (const u of [-22, -13.5, 3, 11.5]) for (const v of [-24, -10.5]) pipe(t, WHITE, P, u, v, 0.8, -0.3, 3.8, fine ? 18 : 8);
    if (fine) { for (let u = A + 5.8; u <= B - 5.7; u += 2.53) s.bar(FRAME, P(u, -25.15, 4.7), P(u, -25.15, 8.9), 0.08); s.bar(FRAME, P(A + 5.8, -25.15, 6.2), P(B - 5.8, -25.15, 6.2), 0.08); for (let k = 1; k < 8; k++) { const q = lerp([A], [B], k / 8)[0], r = lerp([A + 6], [B - 6], k / 8)[0]; s.bar("metal #7b8185", P(q, F + 0.1, 11.14), P(r, -25.1, 8.86), 0.07); } for (const h of [6, 8.6]) for (const u of [A, B]) s.bar("metal #a9aeb1", P(u + (u < 0 ? -0.03 : 0.03), F, h), P(u + (u < 0 ? -0.03 : 0.03), -8, h), 0.07); for (const u of [-20, -11, 0.5, 9.5]) for (const v of [-20, -14]) s.bar("lamp #fff0d0", P(u - 0.6, v, 3.68), P(u + 0.6, v, 3.68), 0.3, 0.06); }
    // Two round glass stairs that touch, under one white cap.
    for (const u of [-8.55, -1.95]) { pipe(t, "glass #79b4b6", P, u, -31.4, 3.55, 0.1, 10.5, fine ? 28 : 12); pipe(t, WHITE, P, u, -31.4, 3.85, 10.5, 11.5, fine ? 28 : 12); if (fine) { for (let k = 0; k < 14; k++) { const w = (k / 14) * 2 * PI, q = (h) => P(u + 3.6 * cos(w), -31.4 + 3.6 * sin(w), h); s.bar(FRAME, q(0), q(10.5), 0.11); } for (const h of [2.6, 4.7, 7.2, 9.4]) for (let k = 0; k < 28; k++) { const q = (i) => P(u + 3.6 * cos((i / 28) * 2 * PI), -31.4 + 3.6 * sin((i / 28) * 2 * PI), h); s.bar(FRAME, q(k), q(k + 1), 0.1); } } }
    block(t, WHITE, P, -8.5, -34.6, -2, -31.4, 10.55, 11.45);
    // Fixed walkways lead from the upper floor to the gates.
    for (const u of GATES) walkBox(t, P, [u + 14, 41, 4.9], [u + 14, 64, 4.7], fine);
    if (!fine) continue;
    // The island in front, with a yellow curb, posts and the lanes beside it.
    const lay = (r, m, h) => pave(s, ccw(r.map(flat)), m, h); lay([[-33, -38.2], [22.5, -38.2], [22.5, -17.6], [-33, -17.6]], "stone #c9c4b8", 0.12); lay([[-80, -13.2], [70, -13.2], [70, -7.8], [-80, -7.8]], "stone #c9c4b8", 0.12);
    for (const [q, r] of [[[-33, -38.2], [22.5, -38.2]], [[22.5, -38.2], [22.5, -17.6]], [[22.5, -17.6], [-33, -17.6]], [[-33, -17.6], [-33, -38.2]], [[-80, -13.2], [70, -13.2]]]) s.bar("paint #e2b22e", P(...q, 0.06), P(...r, 0.06), 0.25, 0.22);
    for (let u = -31.5; u <= 21.5; u += 2.65) { s.bar("metal #3b3f42", P(u, -37.4, 0.1), P(u, -37.4, 0.95), 0.16); s.bar("paint #f1f1ec", P(u, -37.4, 0.78), P(u, -37.4, 0.9), 0.18); }
    for (let k = 0; k < 9; k++) lay([[-27.6 + k * 1.1, -17.4], [-27 + k * 1.1, -17.4], [-27 + k * 1.1, -13.4], [-27.6 + k * 1.1, -13.4]], "paint #eeece4", 0.1);
    // Lawns with low palms between the hall and the apron.
    for (const [q, r] of [[-78, -53], [-49, -12], [-8, 18], [24, 55], [61, 69]]) { lay([[q, 45.5], [r, 45.5], [r, 56], [q, 56]], "plain #568a41", 0.08); s.bar("paint #dcb63c", P(q, 56, 0.1), P(r, 56, 0.1), 0.2, 0.2); for (let u = q + 3; u < r - 1; u += 7.4) palmTuft(s, P, u, 48.2); }
  }
  return { s, light, at: xy(HALL) };
}
/** A low palm like the ones beside the terminal: a thick stem and a crown of stiff leaves. */
function palmTuft(s, P, u, v) { s.bar("dull #6b5640", P(u, v, 0), P(u, v, 0.9), 0.45); for (let k = 0; k < 16; k++) { const w = (k / 16) * 2 * PI + u, r = k % 2 ? 1.25 : 0.9, h = k % 2 ? 1.15 : 1.75; s.bar("plain #3f6e35", P(u, v, 0.9), P(u + r * 0.6 * cos(w), v + r * 0.6 * sin(w), h + 0.1), 0.2, 0.05); s.bar("plain #477a3b", P(u + r * 0.6 * cos(w), v + r * 0.6 * sin(w), h + 0.1), P(u + r * cos(w), v + r * sin(w), h - 0.35), 0.14, 0.04); } }
/** Stands that a walkway reaches, by how far along the terminal they are. The photos show three. */
const GATES = [-64.8, 7.2, 44.3];
/** A closed walkway with glass sides and white braces, between two spots with the height of its floor. */
function walkBox(t, P, a, b, fine, wide = 2.5, high = 2.7) {
  const l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (k, o, h) => { const q = lerp(a, b, k); return P(q[0] - d[1] * o, q[1] + d[0] * o, q[2] + h); }, w = wide / 2, mid = at(0.5, 0, high / 2);
  for (const [m, h0, h1] of [["metal #c9cdce", 0, 0.45], ["glass #5fa3a6", 0.45, high - 0.35], ["metal #c9cdce", high - 0.35, high]]) for (const e of [-w, w]) away(t, m, mid, at(0, e, h0), at(1, e, h0), at(1, e, h1), at(0, e, h1));
  for (const [h, m] of [[0, "metal #8f9598"], [high, "metal #d7dada"]]) away(t, m, mid, at(0, -w, h), at(1, -w, h), at(1, w, h), at(0, w, h)); for (const k of [0, 1]) away(t, "metal #b4b9bb", mid, at(k, -w, 0), at(k, w, 0), at(k, w, high), at(k, -w, high));
  if (!fine) return; const n = max(2, Math.round(l / 2.1)); for (const e of [-w - 0.04, w + 0.04]) for (let k = 0; k <= n; k++) { t.bar("metal #dfe3e3", at(k / n, e, 0.4), at(k / n, e, high - 0.3), 0.1); if (k < n) t.bar("metal #dfe3e3", at((k + (k % 2)) / n, e, 0.45), at((k + 1 - (k % 2)) / n, e, high - 0.35), 0.09); }
}
/** A plain narrow-body airliner with two engines, about 37 m long and without any airline's colors. Its nose is at (0, 0) and it looks toward -v. */
function airliner(t, P, tail, fine) {
  const BODY = "paint #eef0f1", GREY = "paint #c3c9cd", n = fine ? 18 : 8, tube = (m, rings) => t.skin(m, rings.map(([v, h, r, u = 0]) => Array.from({ length: n }, (_, i) => { const w = (i / n) * 2 * PI; return P(u + r * sin(w), v, h + r * cos(w)); })), { base: true });
  tube(BODY, [[0.1, 3.1, 0.15], [0.5, 3.15, 0.75], [1.3, 3.3, 1.25], [2.6, 3.5, 1.65], [4.4, 3.65, 1.93], [6, 3.7, 1.98], [25, 3.7, 1.98], [29, 3.95, 1.65], [33, 4.35, 1], [36.6, 4.7, 0.35], [37.2, 4.75, 0.12]]);
  const wing = (pts, m = GREY) => { for (const e of [-1, 1]) { const up = pts.map(([u, v, h, k]) => [P(e * u, v, h + k / 2), P(e * u, v, h - k / 2)]), mid = P(e * pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length, pts.reduce((a, q) => a + q[2], 0) / pts.length); away(t, m, mid, ...up.map((q) => q[0])); away(t, m, mid, ...up.map((q) => q[1])); up.forEach((q, i) => { const r = up[(i + 1) % up.length]; away(t, m, mid, q[0], r[0], r[1], q[1]); }); } };
  wing([[1.4, 12.2, 2.9, 0.7], [16.8, 21.4, 4.1, 0.2], [16.8, 23.1, 4.1, 0.15], [1.4, 19.6, 2.9, 0.4]]); wing([[0.5, 32, 5, 0.25], [6.2, 35.4, 5.4, 0.12], [6.2, 36.8, 5.4, 0.1], [0.5, 35.6, 5, 0.2]]); wing([[16.7, 21.5, 4.1, 0.1], [17.1, 22.6, 5.9, 0.1], [17.1, 23.2, 5.9, 0.1], [16.7, 23, 4.1, 0.1]], tail);
  { const q = [[29.4, 5.5], [34.4, 11.7], [36.6, 11.7], [35.9, 5.3]]; for (const e of [-0.14, 0.14]) away(t, tail, P(0, 33, 7), ...q.map(([v, h]) => P(e, v, h))); q.forEach(([v, h], i) => { const [w, k] = q[(i + 1) % 4]; away(t, tail, P(0, 34, 8.5), P(-0.14, v, h), P(0.14, v, h), P(0.14, w, k), P(-0.14, w, k)); }); }
  for (const e of [-1, 1]) { tube("paint #dde1e3", [[10.9, 1.75, 0.95, e * 5.75], [11.4, 1.75, 1.13, e * 5.75], [13.6, 1.8, 1.1, e * 5.75], [15.2, 1.9, 0.72, e * 5.75]]); t.bar(GREY, P(e * 5.75, 13, 2.75), P(e * 5.75, 15.6, 3.15), 0.35, 0.6); }
  if (!fine) return;
  for (const e of [-1, 1]) {
    for (let k = 0; k < 30; k++) { const v = 6.6 + k * 0.76; if (Math.abs(k - 13) < 1) continue; const q = (d, h) => P(e * (1.99 - (h - 3.7) ** 2 / 4.2), v + d, h); away(t, "glass #2b3338", P(0, v, 3.9), q(0, 4.05), q(0.32, 4.05), q(0.32, 4.45), q(0, 4.45)); }
    for (const [v, h] of [[4.4, 1.9], [27, 1.9]]) for (const d of [0, 0.84]) t.bar("paint #9da4a8", P(e * 1.96, v + d, 3), P(e * 1.8, v + d, 3 + h), 0.05);
    away(t, "glass #252c31", P(0, 3, 3.6), P(0, 1.62, 4.36), P(e * 0.95, 1.95, 4.22), P(e * 0.85, 2.75, 4.86), P(0, 2.5, 4.98)); away(t, "glass #252c31", P(0, 3, 3.6), P(e * 1.02, 2.02, 4.18), P(e * 1.46, 2.9, 4.12), P(e * 1.2, 3.3, 4.75), P(e * 0.92, 2.8, 4.84));
    tube("dull #22262a", [[10.86, 1.75, 0.86, e * 5.75], [10.92, 1.75, 0.88, e * 5.75]]); t.bar(GREY, P(e * 3.8, 17.6, 0.6), P(e * 3.6, 17.6, 2.6), 0.24); for (const d of [-0.32, 0.32]) t.bar("dull #26292c", P(e * 3.8 + d - 0.18, 17.6, 0.58), P(e * 3.8 + d + 0.18, 17.6, 0.58), 1.1, 1.1);
  }
  t.bar(GREY, P(0, 5, 0.5), P(0, 5, 2), 0.18); for (const d of [-0.22, 0.22]) t.bar("dull #26292c", P(d - 0.12, 5, 0.4), P(d + 0.12, 5, 0.4), 0.76, 0.76);
}
const NUMERALS = { 0: [0, 1, 2, 3, 4, 5], 2: [0, 1, 6, 4, 3] }, STROKES = [[[-1, 2], [1, 2]], [[1, 2], [1, 0]], [[1, 0], [1, -2]], [[1, -2], [-1, -2]], [[-1, -2], [-1, 0]], [[-1, 0], [-1, 2]], [[-1, 0], [1, 0]]];
/** The apron with its stands, planes, walkways, carts and floodlights, and the control tower beside the terminal. */
function apron() {
  const { on, p, uv, flat } = airport(), s = shape(), light = shape(), W = "paint #eceae2", Y = "paint #dfb63a", RED = "paint #b2483d", lay = (t, r, m, h) => pave(t, ccw(r.map(flat)), m, h), line = (a, b, w, m, h = 0.1) => lay(s, strip(a, b, w), m, h);
  const ring = AIR.apron.slice(0, -1).map(uv), stands = AIR.stands.map((q) => q.map(uv));
  for (const [t, fine] of [[s, true], [light, false]]) {
    lay(t, ring, "concrete #737478", 0.05);
    // One plane at every other stand, so their wings stay apart. Three are at a walkway.
    [[44.3, "paint #44617f"], [7.2, "paint #7d8a94"], [-64.8, "paint #3f6f6a"], [164.5, "paint #8a5a4a"], [108.6, "paint #44617f"], [-128.8, "paint #7d8a94"]].forEach(([u0, tail]) => { const q = stands.find((r) => Math.abs(r[0][0] - u0) < 0.6), [u, v] = q.at(-1), c = [u, v + 18], up = on(...c, 0)[1] + 0.08; airliner(t, (a, b, h) => { const e = on(u + a, v + b, 0); return [e[0], up + h, e[2]]; }, tail, fine); });
    for (const g of GATES) {
      const [u, v] = stands.find((r) => Math.abs(r[0][0] - g) < 0.6).at(-1), up = on(u, v + 18, 0)[1], Q = (a, b, h) => { const e = on(a, b, 0); return [e[0], up + h, e[2]]; }, R = [u + 14, 66], D = [u + 3.6, v + 5], k = 0.52, M = [R[0] + (D[0] - R[0]) * k, R[1] + (D[1] - R[1]) * k];
      pipe(t, "metal #c9cdce", Q, ...R, 2.4, 4.4, 7.7, fine ? 18 : 8); pipe(t, "metal #d7dada", Q, ...R, 0.7, -0.3, 4.4, 10); walkBox(t, Q, [...R, 4.6], [...M, 4], fine, 2.9, 2.95); walkBox(t, Q, [...M, 4.1], [...D, 3.35], fine, 2.4, 2.55);
      const l = len(M, D), d = [(D[0] - M[0]) / l, (D[1] - M[1]) / l]; block(t, "metal #c2c7c9", Q, D[0] - 1.9, D[1] - 1.8, D[0] + 1.7, D[1] + 1.8, 3.2, 6.1);
      if (fine) { const F = [D[0] - d[0] * 4.5, D[1] - d[1] * 4.5]; for (const o of [-1.7, 1.7]) { const e = [F[0] - d[1] * o, F[1] + d[0] * o]; s.bar("metal #d7dada", Q(...e, 0.6), Q(...e, 7), 0.34); s.bar("dull #26292c", Q(e[0] - 0.5, e[1], 0.55), Q(e[0] + 0.5, e[1], 0.55), 1.1, 1.1); } s.bar("metal #b9bfc1", Q(F[0] + d[1] * 1.9, F[1] - d[0] * 1.9, 7), Q(F[0] - d[1] * 1.9, F[1] + d[0] * 1.9, 7), 0.4, 0.5); s.bar("metal #8f9598", Q(F[0] + d[1] * 1.9, F[1] - d[0] * 1.9, 0.6), Q(F[0] - d[1] * 1.9, F[1] + d[0] * 1.9, 0.6), 0.4, 0.4);
        for (let i = 0; i < 12; i++) s.bar("metal #aeb4b6", Q(D[0] + 2.2 + i * 0.42, D[1] - 1.2, 3.2 - i * 0.27), Q(D[0] + 2.2 + i * 0.42, D[1] - 0.2, 3.2 - i * 0.27), 0.4, 0.08); for (const o of [-1.25, -0.15]) s.bar("metal #aeb4b6", Q(D[0] + 2, D[1] + o, 4.2), Q(D[0] + 7, D[1] + o, 1), 0.06); for (let i = 0; i < 14; i++) s.bar("dull #2f3336", Q(D[0] - 1.95 - i * 0.03, D[1] - 1.75 + i * 0.25, 3.25), Q(D[0] - 1.95 - i * 0.03, D[1] - 1.75 + i * 0.25, 6), 0.12); }
    }
    // The control tower: a white shaft, a deck with a railing and a glass cab under its aerials. Its height is read from a photo.
    { const X = [-93.3, 30], T = (a, b, h) => on(X[0] + a, X[1] + b, h), oct = (m, r, h0, h1, r1 = r, n = 8) => t.skin(m, [[r, h0], [r1, h1]].map(([q, h]) => Array.from({ length: n }, (_, i) => T(q * cos(((i + 0.5) / n) * 2 * PI), q * sin(((i + 0.5) / n) * 2 * PI), h))), { base: h0 > 0 });
      oct("paint #e9e8e2", 2.6, -0.4, 13); oct("paint #dcdad2", 4.4, 13, 13.5); oct("paint #e9e8e2", 2.9, 13.5, 15); oct("glass #3f6a70", 2.9, 15, 17.6, 3.5); oct("paint #e9e8e2", 4, 17.6, 18.2); oct("paint #dcdad2", 1.6, 18.2, 19);
      if (fine) { for (let i = 0; i < 8; i++) { const q = (k, r, h) => T(r * cos(((k + 0.5) / 8) * 2 * PI), r * sin(((k + 0.5) / 8) * 2 * PI), h); for (const h of [14, 14.6]) s.bar(W, q(i, 4.3, h), q(i + 1, 4.3, h), 0.06); s.bar(W, q(i, 4.3, 13.5), q(i, 4.3, 14.6), 0.08); s.bar(W, q(i, 2.92, 15), q(i, 3.52, 17.6), 0.12); for (const h of [4, 8, 11]) if (i % 2) s.bar("glass #48616a", lerp(q(i, 2.62, h), q(i + 1, 2.62, h), 0.35), lerp(q(i, 2.62, h), q(i + 1, 2.62, h), 0.65), 0.08, 1.4); } for (const [a, b, h] of [[1.4, 0.5, 22], [-1.2, 1, 21.4], [0, -1.5, 23], [-2.4, -1.6, 20.6]]) s.bar("metal #aeb4b6", T(a, b, 18.2), T(a, b, h), 0.07); s.bar(RED, T(0, -1.5, 23), T(0, -1.5, 23.25), 0.2); } }
    // A lattice mast in red and white, and floodlights along the edge of the apron.
    { const q = (i, r, h) => on(-83.6 + r * cos((i / 3) * 2 * PI), 47.6 + r * sin((i / 3) * 2 * PI), h); for (let k = 0; k < 13; k++) { const m = k % 2 ? W : RED; for (let i = 0; i < 3; i++) { if (!fine) { if (!i) t.bar(m, q(0, 0, k * 2.4), q(0, 0, (k + 1) * 2.4), 0.5); continue; } s.bar(m, q(i, 0.45, k * 2.4), q(i, 0.45, (k + 1) * 2.4), 0.09); s.bar(m, q(i, 0.45, k * 2.4), q(i + 1, 0.45, (k + 1) * 2.4), 0.05); s.bar(m, q(i, 0.45, (k + 1) * 2.4), q(i + 1, 0.45, (k + 1) * 2.4), 0.05); } } }
    for (const u of [-150, -90, -24, 27, 92, 140, 186]) { t.bar("metal #aeb4b6", on(u, 58.5, 0), on(u, 58.5, 19), 0.34); if (fine) { s.bar("concrete #c9c4b8", on(u, 58.5, 0), on(u, 58.5, 0.8), 0.9); s.bar("metal #8c9092", on(u - 1.6, 58.9, 19), on(u + 1.6, 58.9, 19), 0.14); } for (const e of [-1.2, 0, 1.2]) t.bar("lamp #fff1cf", on(u + e, 59, 18.75), on(u + e, 59.4, 18.65), 0.6, 0.35); }
  }
  // Markings: a yellow line into every stand, red ones around them, and the white lane that cars and carts keep to.
  for (const q of stands) { for (let k = 0; k + 1 < q.length; k++) line(q[k], q[k + 1], 0.25, Y); const [u, v] = q.at(-1); line([u - 1.6, v + 5], [u + 1.6, v + 5], 0.3, Y); for (const e of [-1, 1]) line([u + e * 3, v - 3.5], [u + e * 3, v + 6], 0.18, W); }
  for (const e of [-1, 1]) for (let u = -165; u < 175; u += 6) line([u, 70 + e * 3.6], [u + (e > 0 ? 6 : 6), 70 + e * 3.6], 0.18, W); for (let u = -165; u < 175; u += 9) line([u, 70], [u + 4, 70], 0.16, W); line([-170, 77.5], [180, 77.5], 0.3, RED, 0.095); line([-170, 122], [180, 122], 0.22, W);
  for (const u of [-55, 21, 58]) for (let k = 0; k < 8; k++) lay(s, [[u + k * 1.3, 66.6], [u + 0.65 + k * 1.3, 66.6], [u + 0.65 + k * 1.3, 73.4], [u + k * 1.3, 73.4]], W, 0.1);
  // Joints in the concrete.
  for (let u = -468; u < 199; u += 14) line([u, 60], [u, 148], 0.07, "concrete #636468", 0.075); for (let v = 68; v < 148; v += 13.3) line([-470, v], [196, v], 0.07, "concrete #636468", 0.075);
  // Carts, tugs, steps and cones between the planes. Their places are made up.
  const gear = (u, v, kind) => { const q = (a, b, h) => on(u + a, v + b, h), wheels = (l, w) => { for (const a of [-l, l]) for (const b of [-w, w]) s.bar("dull #26292c", q(a, b - 0.1, 0.32), q(a, b + 0.1, 0.32), 0.62, 0.62); };
    if (kind === "tug") { s.bar("paint #e6e6e0", q(-1.8, 0, 0.75), q(1.8, 0, 0.75), 1.7, 0.75); s.bar("paint #e6e6e0", q(-1.3, 0, 1.6), q(-0.1, 0, 1.6), 1.5, 1.1); s.bar("glass #48616a", q(-1.34, 0, 1.75), q(-0.06, 0, 1.75), 1.54, 0.55); s.bar("lamp #ffb347", q(-0.7, 0, 2.2), q(-0.7, 0, 2.4), 0.2); wheels(1.15, 0.8); }
    if (kind === "carts") for (let k = 0; k < 3; k++) { const o = k * 3.4; s.bar("metal #9aa0a3", q(o - 1.3, 0, 0.6), q(o + 1.3, 0, 0.6), 1.5, 0.16); s.bar("metal #c9cdce", q(o - 1.3, 0, 1.75), q(o + 1.3, 0, 1.75), 1.5, 0.07); for (const a of [-1.25, 1.25]) for (const b of [-0.7, 0.7]) s.bar("metal #9aa0a3", q(o + a, b, 0.6), q(o + a, b, 1.75), 0.07); if (k < 2) for (const a of [-0.8, 0, 0.75]) s.bar(["paint #59412f", "paint #2f3f5a", "paint #7a2f35"][(k + a * 4 + 6) % 3 | 0], q(o + a - 0.3, 0, 0.95), q(o + a + 0.3, 0, 0.95), 1, 0.5); s.bar("metal #6d7173", q(o - 1.3, 0, 0.45), q(o - 2.1, 0, 0.4), 0.08); for (const a of [-0.9, 0.9]) for (const b of [-0.6, 0.6]) s.bar("dull #26292c", q(o + a, b - 0.08, 0.25), q(o + a, b + 0.08, 0.25), 0.48, 0.48); }
    if (kind === "belt") { s.bar("paint #c9552f", q(-2.6, 0, 0.7), q(1.6, 0, 0.7), 1.5, 0.5); s.bar("dull #33373a", q(-3.2, 0, 1), q(3.6, 0, 2.6), 0.9, 0.2); s.bar("paint #c9552f", q(-3.2, 0.5, 1.05), q(3.6, 0.5, 2.65), 0.08, 0.3); s.bar("paint #c9552f", q(-3.2, -0.5, 1.05), q(3.6, -0.5, 2.65), 0.08, 0.3); wheels(1.5, 0.7); }
    if (kind === "steps") { for (let k = 0; k < 13; k++) s.bar("metal #c2c7c9", q(-2.6 + k * 0.4, -0.8, 0.6 + k * 0.22), q(-2.6 + k * 0.4, 0.8, 0.6 + k * 0.22), 0.4, 0.1); for (const b of [-0.85, 0.85]) { s.bar("paint #eceae2", q(-2.8, b, 1.5), q(2.4, b, 4.4), 0.07); s.bar("metal #9aa0a3", q(-2.8, b, 0.5), q(2.4, b, 3.35), 0.12, 0.25); } s.bar("metal #c2c7c9", q(2.4, 0, 3.4), q(3.7, 0, 3.4), 1.8, 0.1); s.bar("metal #9aa0a3", q(3, 0, 0.5), q(3, 0, 3.4), 0.2); wheels(2, 0.8); }
  };
  for (const [u, v, k] of [[44.3, 79.6, "tug"], [7.2, 79.2, "tug"], [30, 92, "carts"], [52, 101, "belt"], [-72, 96, "carts"], [-56, 101.4, "belt"], [103, 91, "steps"], [159, 88, "steps"], [120, 74, "carts"], [-134, 84.6, "steps"], [-105, 66, "carts"], [-24, 65, "tug"], [80, 66, "carts"]]) gear(u, v, k);
  for (const q of stands) { const [u, v] = q.at(-1); for (const [a, b] of [[-3.6, -2], [3.6, -2], [-18.4, 23], [18.4, 23], [0, 40]]) { s.bar("paint #dd6a2c", on(u + a, v + b, 0.05), on(u + a, v + b, 0.62), 0.17); s.bar("paint #dd6a2c", on(u + a - 0.2, v + b, 0.09), on(u + a + 0.2, v + b, 0.09), 0.4, 0.05); } }
  return { s, light, at: xy([24.767, -107.4714]) };
}
/** A third of the runway, with the taxiways that lie nearest to it. A model may reach 500 m from its own spot, so one can't hold all of it. */
const runway = (part) => () => {
  const { uv, flat, on } = airport(), GREY = "concrete #5c5d60", W = "paint #ecebe4", Y = "paint #dfb63a", ways = AIR.taxiways.map((q) => q.map(uv)), ends = AIR.runway.map(uv).sort((a, b) => a[0] - b[0]), [S, N] = [ends[0], ends.at(-1)], v = (u) => lerp(S, N, (u - S[0]) / (N[0] - S[0]))[1], cutAt = [S[0], S[0] + 808, S[0] + 1616, N[0]], [u0, u1] = [cutAt[part], cutAt[part + 1]], wide = 45, THR = [S[0], S[0] + 2300], mine = (u) => u >= u0 && u < u1;
  const draw = (fine) => {
    const s = shape(), lay = (r, m, h) => pave(s, ccw(r.map(flat)), m, h), row = (a, b, o0, o1, m, h) => { const [p, q] = [max(a, u0), min(b, u1)]; if (q > p) lay([[p, v(p) + o0], [q, v(q) + o0], [q, v(q) + o1], [p, v(p) + o1]], m, h); };
    for (const e of [-1, 1]) row(u0, u1, e > 0 ? wide / 2 + 3 : -wide / 2 - 60, e > 0 ? wide / 2 + 60 : -wide / 2 - 3, "plain #7d8f55", 0.02); row(u0, u1, -wide / 2 - 3, wide / 2 + 3, "concrete #6a6a6b", 0.05); row(u0, u1, -wide / 2, wide / 2, GREY, 0.06);
    // Taxiways, each as wide as its place in the airport asks for. Lines into single stands stay narrow.
    const AP = AIR.apron.slice(0, -1).map(uv), inApron = ([a, b]) => { let c = false; AP.forEach(([x, y], i) => { const [z, w] = AP.at(i - 1); if (y > b !== w > b && a < ((z - x) * (b - y)) / (w - y) + x) c = !c; }); return c; };
    for (const q of ways) for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]], m = lerp(a, b, 0.5); if (!mine(m[0]) || inApron(m) || len(a, b) < 0.3) continue; const l = len(a, b), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = m[1] > 150 ? 21 : m[1] > 40 ? 15 : 9, over = w * 0.22; if (Math.abs(m[1] - v(m[0])) > wide / 2 + 2) lay(strip([a[0] - e[0] * over, a[1] - e[1] * over], [b[0] + e[0] * over, b[1] + e[1] * over], w), "concrete #68686a", 0.045); if (fine) lay(strip(a, b, 0.28), Y, 0.11); }
    // Edges, the dashes down the middle, and at each end the bars, the number and the marks where wheels touch.
    for (const e of [-1, 1]) row(THR[0] + 3, THR[1] - 3, e * (wide / 2 - 1.4) - 0.45, e * (wide / 2 - 1.4) + 0.45, W, 0.1);
    for (let u = THR[0] + 110; u + 30 < THR[1] - 100; u += 50) if (mine(u) && u + 30 <= u1) row(u, u + 30, -0.45, 0.45, W, 0.1);
    THR.forEach((t, end) => { const k = end ? -1 : 1, bar = (a, b, o, w) => { const [p, q] = [t + k * a, t + k * b].sort((x, y) => x - y); row(p, q, o - w / 2, o + w / 2, W, 0.1); };
      for (let i = 0; i < 6; i++) for (const e of [-1, 1]) bar(6, 36, e * (3 + i * 3.1), 1.7); for (const e of [-1, 1]) { bar(300, 345, e * 9, 6); for (const d of [150, 450]) for (let i = 0; i < 2; i++) bar(d, d + 22, e * (8 + i * 3.2), 1.8); }
      if (mine(t + k * 50)) [..."02", ..."20"].slice(end * 2, end * 2 + 2).forEach((c, i) => { for (const n of NUMERALS[c]) { const [p, q] = STROKES[n].map(([x, y]) => [t + k * (50 + y * 2.3), v(t) - k * ((i ? 3.4 : -3.4) + x * 1.7)]); lay(strip(p, q, 0.95), W, 0.105); } }); });
    // The last 124 m to the north lie before the threshold, so yellow arrows cross them.
    for (let u = THR[1] + 14; u < N[0] - 12; u += 28) if (mine(u)) for (const e of [-1, 1]) lay(strip([u, v(u)], [u + 15, v(u) + e * 15], 0.9), Y, 0.1);
    if (!fine) return s;
    for (const q of AIR.holds.map(uv)) if (mine(q[0]) && Math.abs(q[1] - v(q[0])) > 40) for (const [d, dash] of [[-0.9, 0], [-0.45, 0], [0, 1], [0.45, 1]]) for (let k = -10; k < 10; k += dash ? 2 : 20) lay(strip([q[0] + k, q[1] + d], [q[0] + k + (dash ? 1 : 20), q[1] + d], 0.16), Y, 0.115);
    // Low lights along both edges, the four boxes that show pilots their slope, and the windsocks.
    for (let u = Math.ceil(u0 / 60) * 60; u < u1; u += 60) for (const e of [-1, 1]) { s.bar("metal #c9c4a0", on(u, v(u) + e * (wide / 2 + 1.5), 0), on(u, v(u) + e * (wide / 2 + 1.5), 0.35), 0.12); s.bar("lamp #fff3d2", on(u, v(u) + e * (wide / 2 + 1.5), 0.35), on(u, v(u) + e * (wide / 2 + 1.5), 0.5), 0.2); }
    for (const q of AIR.papi.map(uv)) if (mine(q[0])) { s.bar("paint #d8672f", on(q[0] - 0.7, q[1], 0.75), on(q[0] + 0.7, q[1], 0.75), 1, 0.4); for (const e of [-0.5, 0.5]) s.bar("metal #8c9092", on(q[0] + e, q[1], 0), on(q[0] + e, q[1], 0.6), 0.08); }
    for (const q of AIR.windsocks.map(uv)) if (mine(q[0])) { s.bar(W, on(...q, 0), on(...q, 6), 0.12); for (let k = 0; k < 5; k++) s.bar(k % 2 ? W : "paint #dd6a2c", on(q[0] + 0.2 + k * 0.6, q[1], 5.8 - k * 0.07), on(q[0] + 0.8 + k * 0.6, q[1], 5.73 - k * 0.07), 0.75 - k * 0.09); }
    return s;
  };
  const m = [(u0 + u1) / 2, 268]; return { s: draw(true), light: draw(false), at: flat(m) };
};
/** The parking lot in front of the terminal, with its bays, lamps and shelters. */
function airportParking() {
  const { uv, flat, on } = airport(), s = shape(), light = shape(), lay = (t, r, m, h) => pave(t, ccw(r.map(flat)), m, h), W = "paint #eceae2", WHITE = "paint #eceeed", STEEL = "metal #aeb4b6";
  for (const t of [s, light]) { lay(t, [[-55, -64], [-0.8, -63], [0, -49], [-55, -49.5]], "concrete #77767a", 0.05); lay(t, [[2.8, -105], [84, -105], [84, -56], [80, -50], [1.6, -50]], "concrete #77767a", 0.05); lay(t, AIR.staff.slice(0, -1).map(uv), "concrete #7f7e80", 0.05); lay(t, [[13, -123], [75, -123], [75, -152], [66, -156], [60, -154.5]], "concrete #77767a", 0.05); }
  const bays = (u0, u1, v, d, gap = 2.6) => { for (let u = u0; u <= u1 + 0.01; u += gap) lay(s, strip([u, v - d], [u, v + d], 0.12), W, 0.085); lay(s, strip([u0, v], [u1, v], 0.12), W, 0.085); };
  for (const v of [-61, -79.6, -98.6]) bays(5, 75.2, v, 5); bays(34, 74, -132.8, 5); bays(-52, -5, -57.4, 4.6); for (const u of [-107.5]) for (let v = -56; v <= -6; v += 2.6) lay(s, strip([u - 9.5, v], [u + 9.5, v], 0.12), W, 0.085);
  for (const [u, v] of [[22, -61], [58, -61], [22, -79.6], [58, -79.6], [22, -98.6], [58, -98.6], [52, -132.8], [-30, -57.4], [-107.5, -20], [-107.5, -46]]) { s.bar("concrete #cfc9bd", on(u, v, 0), on(u, v, 0.8), 0.6); s.bar(STEEL, on(u, v, 0.5), on(u, v, 9.5), 0.17); for (const e of [-1, 1]) { s.bar(STEEL, on(u, v, 9.4), on(u, v + e * 1.4, 9.6), 0.09); s.bar("lamp #ffe9b8", on(u, v + e * 1.1, 9.55), on(u, v + e * 1.9, 9.6), 0.32, 0.1); } }
  // The way from the cars to the terminal lies under white sails, as in the photos of the front.
  for (let k = 0; k < 8; k++) { const v = -100 + k * 7.6, q = [[40, v, 2.9], [44.8, v, 2.9], [44.8, v + 7, 2.9], [40, v + 7, 2.9]], c = on(42.4, v + 3.5, 4.1); if (v > -47) continue; for (let i = 0; i < 4; i++) { const [a, b] = [on(...q[i]), on(...q[(i + 1) % 4])]; for (const t of [s, light]) { away(t, WHITE, on(42.4, v + 3.5, -9), a, b, c, c); away(t, "paint #d9dcda", on(42.4, v + 3.5, 60), a, b, c, c); } s.bar(STEEL, on(q[i][0], q[i][1], 0), a, 0.13); } }
  // Machines and barriers where cars come in and leave.
  for (const [u, v] of [[79.5, -83], [81, -64], [0.6, -45], [14, -112]]) { s.bar("paint #e2b22e", on(u - 0.5, v, 0), on(u - 0.5, v, 1.1), 0.35); for (let k = 0; k < 6; k++) s.bar(k % 2 ? W : "paint #c0392f", on(u - 0.5 + k * 0.5, v, 0.98), on(u + k * 0.5, v, 0.98), 0.08); s.bar("metal #4a5358", on(u - 0.5, v - 1.6, 0), on(u - 0.5, v - 1.6, 1.4), 0.45); }
  return { s, light, at: flat([20, -80]) };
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
const BIMODAL = [[24.8119761, -107.3986711], [24.8133991, -107.3988943]], DECK1 = Math.round(max(...[[24.8119761, -107.3986711], [24.8133991, -107.3988943]].map((q) => ground(...xy(q)))) * 10 + 5) / 10;
/** The Puente Bimodal: three pairs of leaning masts with cables. */
function bimodal(line = BIMODAL, DECK = DECK1, masts = [[0.09, 14], [0.52, 15.5], [0.89, 13]]) {
  const s = shape(), light = shape(), r = route(line), B = "paint #dfe4ea";
  for (const [t, fine] of [[s, true], [light, false]]) {
    t.bar("concrete #a9a7a1", r.p(0, 0, DECK - 0.55), r.p(r.l, 0, DECK - 0.55), 4.6, 0.5); for (const v of [-2.5, 2.5]) { t.bar(WHITE, r.p(0, v, DECK - 0.2), r.p(r.l, v, DECK - 0.2), 0.3, 0.7); if (fine) { for (const e of [0.5, 0.85, 1.2]) s.bar(B, r.p(0, v, DECK + e), r.p(r.l, v, DECK + e), 0.05); for (let x = 1; x < r.l; x += 2.5) s.bar(B, r.p(x, v, DECK), r.p(x, v, DECK + 1.2), 0.07); } }
    for (const [x, tall] of masts.map(([k, m]) => [k * r.l, m])) {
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
function median(s, ring, curb = "concrete #d8d4c9", green = "plain #648a48") { const r = ccw(ring); pave(s, r, green, 0.2); r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = max(1, Math.round(len(p, q) / 12)); for (let k = 0; k < n; k++) { const a = lerp(p, q, k / n), b = lerp(p, q, (k + 1) / n); if (len(a, b) > 0.05) s.bar(curb, [a[0], ground(...a) + 0.1, -a[1]], [b[0], ground(...b) + 0.1, -b[1]], 0.18, 0.34); } }); }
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

// ---------------------------------------------------------------- Parque Las Riberas: its paths, lamps and playgrounds
/** Paths, footbridges, benches and playgrounds along both rivers, from OpenStreetMap. */
const RIVER = JSON.parse(readFileSync(new URL("./culiacan-river.json", import.meta.url), "utf8"));
/** The park is over 3 km long, and one model may reach 500 m, so each stretch around a spot is its own. */
const STRETCH = { isla: [2080, 1330], sauces: [2480, 1520], centro: [3000, 1550], malecon: [3560, 1650], oriente: [4080, 1950], humaya: [1900, 1800], "humaya-medio": [2080, 2500], "humaya-norte": [2200, 3300] };
const stretchOf = (p) => Object.entries(STRETCH).reduce((a, [k, q]) => { const d = len(p, q); return d < a[1] ? [k, d] : a; }, ["", Infinity])[0];
/** Rounds the corners of a line. */
const eased = (line, times) => { for (let n = 0; n < times; n++) line = [line[0], ...line.slice(1).flatMap((q, i) => [lerp(line[i], q, 0.25), lerp(line[i], q, 0.75)]), line.at(-1)]; return line.filter((p, i, a) => !i || len(p, a[i - 1]) > 0.4); };
/** A line of spots in meters, with points at a distance along it and to its left. */
function track(q) {
  const far = [0]; for (let i = 1; i < q.length; i++) far.push(far[i - 1] + len(q[i - 1], q[i]));
  const side = q.map((p, i) => { const a = q[max(0, i - 1)], b = q[min(q.length - 1, i + 1)], l = len(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  return { l: far.at(-1), q, side, far, at: (t, o = 0) => { let i = 1; while (i < q.length - 1 && far[i] < t) i++; const k = min(1, max(0, (t - far[i - 1]) / (far[i] - far[i - 1] || 1))), p = lerp(q[i - 1], q[i], k), n = lerp(side[i - 1], side[i], k); return [p[0] + n[0] * o, p[1] + n[1] * o]; } };
}
const PATHS = { ride: { half: 2.5, top: "concrete #47474b", ease: 2 }, spur: { half: 1.5, top: "concrete #55555a", ease: 1 }, stone: { half: 1.75, top: "stone #b8a48e", ease: 1 }, walk: { half: 1.6, top: "concrete #8f8a82", ease: 1 } };
const up3 = ([x, y], h = 0) => [x, ground(x, y) + h, -y];
/** The park's lamp: a white post with one short arm. Every third one carries a litter bin, as the photos show. */
function parkLamp(s, p, q, bin) {
  const W = "paint #e9e9e6", l = len(p, q) || 1, e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], arm = (k, h) => { const b = up3(p); return [b[0] + e[0] * k, b[1] + h, b[2] - e[1] * k]; };
  s.bar(W, arm(0, 0), arm(0, 5.4), 0.13); s.bar(W, arm(0, 5.35), arm(0.75, 5.45), 0.08); s.bar(W, arm(0.7, 5.47), arm(1.3, 5.5), 0.26, 0.09); s.bar("lamp #fff3da", arm(0.75, 5.41), arm(1.25, 5.43), 0.2, 0.04);
  if (bin) s.bar("metal #7d8285", arm(-0.32, 0.75), arm(-0.32, 1.35), 0.42);
}
/** The climbing frame of the photos: a yellow and red tower with a pointed roof, a bridge, and two slides. */
function climbing(s, [x, y]) {
  const g = ground(x, y), P = (a, b, h) => [x + a, g + h, -(y + b)], Y = "paint #e8b21f", R = "paint #c5362c";
  for (const [a, h] of [[0, 1.5], [3.4, 1.2]]) { for (const [i, j] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) s.bar(R, P(a + i, j, 0), P(a + i, j, h + 1.9), 0.12); s.bar(Y, P(a - 0.75, 0, h), P(a + 0.75, 0, h), 1.5, 0.1); for (const b of [-0.72, 0.72]) s.bar(Y, P(a - 0.7, b, h + 0.45), P(a + 0.7, b, h + 0.45), 0.05, 0.7); s.skin(a ? R : Y, [[0.95, h + 1.9], [0.06, h + 2.8]].map(([r, k]) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([i, j]) => P(a + i, j, k))), { base: true }); }
  s.bar(R, P(0.7, 0, 1.45), P(2.7, 0, 1.2), 0.9, 0.08); for (const b of [-0.45, 0.45]) s.bar(Y, P(0.7, b, 2.1), P(2.7, b, 1.9), 0.06);
  for (const [a, b, h, c] of [[-0.7, 0, 1.5, Y], [4.1, 0, 1.2, R]]) { const k = a < 0 ? -1 : 1, to = P(a + k * 2.6, b, 0.25); s.bar(c, P(a, b, h), to, 0.6, 0.06); for (const o of [-0.3, 0.3]) s.bar(c, P(a, b + o, h + 0.14), P(a + k * 2.6, b + o, 0.39), 0.05, 0.22); }
}
/** The skate park: a painted slab with a bank, four steps, a rail and a quarter pipe under a barred fence. */
function skating(s, light, at, toward) {
  const l = len(at, toward), u = [(toward[0] - at[0]) / l, (toward[1] - at[1]) / l], n = [-u[1], u[0]], q = (a, b) => [at[0] + n[0] * a + u[0] * b, at[1] + n[1] * a + u[1] * b], g = max(...[[-12, -7], [12, -7], [12, 7], [-12, 7]].map((c) => ground(...q(...c)))), P = (a, b, h) => { const [x, y] = q(a, b); return [x, g + h, -y]; };
  const block = (t, m, a0, a1, b0, b1, h0, c0 = a0, c1 = a1, d0 = b0, d1 = b1) => t.skin(m, [[[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => P(a, b, 0.1)), [[c0, d0], [c1, d0], [c1, d1], [c0, d1]].map(([a, b]) => P(a, b, h0))].map((r) => (area(r.map((p) => [p[0], -p[2]])) > 0 ? r : [...r].reverse())), { base: true });
  for (const t of [s, light]) { t.skin("concrete #9d958c", [-0.5, 0.12].map((h) => { const r = [[-12, -7], [12, -7], [12, 7], [-12, 7]].map(([a, b]) => P(a, b, h)); return area(r.map((p) => [p[0], -p[2]])) > 0 ? r : [...r].reverse(); })); block(t, "paint #c98b86", -3, 3, -3, 3, 1.05, -1.8, 1.8, -1.2, 3); }
  const TONES = ["#c46d62", "#5f9db3", "#d8a23c", "#7a8f86", "#b7786f", "#4d7f9c", "#cfc2ae"];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { const c = [-11 + i * 2, -6 + j * 2], r = 0.95 + ((i * 7 + j * 5) % 3) * 0.16, ring = Array.from({ length: 5 }, (_, k) => { const w = (k / 5) * 2 * PI + i + j * 2; return [min(11.9, max(-11.9, c[0] + r * 1.15 * cos(w))), min(6.9, max(-6.9, c[1] + r * 1.15 * sin(w)))]; }), up = ring.map(([a, b]) => P(a, b, 0.135 + ((i + j) % 2) * 0.004)); const face = area(up.map((p) => [p[0], -p[2]])) > 0 ? up : [...up].reverse(); for (let k = 2; k < face.length; k++) s.tri(`paint ${TONES[(i * 3 + j * 4) % TONES.length]}`, face[0], face[k - 1], face[k]); }
  for (let k = 0; k < 4; k++) { block(s, "paint #2f7a45", 3, 4.4, -1.2 + k * 0.5, 3, 0.28 + k * 0.25); block(s, "paint #b23a2c", 4.4, 5.8, -1.2 + k * 0.5, 3, 0.28 + k * 0.25); }
  s.bar("metal #3a3d40", P(1.2, -3, 0.75), P(1.2, 0.4, 1.8), 0.07); for (const [b, h] of [[-3, 0.1], [-1.2, 1.05], [0.4, 1.05]]) s.bar("metal #3a3d40", P(1.2, b, h), P(1.2, b, b < -2 ? 0.75 : b < 0 ? 1.3 : 1.8), 0.06);
  for (const t of [s, light]) block(t, "paint #a8656c", -4, 4, 4, 6.6, 2, -4, 4, 5.4, 6.6);
  s.bar("paint #3d86a6", P(-4, 6.5, 3.35), P(4, 6.5, 3.35), 0.08, 0.35); s.bar("paint #3d86a6", P(-4, 6.5, 2.1), P(4, 6.5, 2.1), 0.08, 0.14); for (let a = -4; a <= 4; a += 0.4) s.bar("paint #3d86a6", P(a, 6.5, 2), P(a, 6.5, 3.3), 0.05);
}
const riverside = (name) => () => {
  const s = shape(), light = shape(), mine = (p) => stretchOf(p) === name, rides = [];
  for (const { kind, line } of RIVER.paths) {
    const { half, top, ease } = PATHS[kind], r = track(eased(line.map(xy), ease)), n = r.q.length - 1, here = (t) => mine(r.at(t));
    const lay = (t, i, a, b, m, h) => { const e = (j, o) => [r.q[j][0] + r.side[j][0] * o, r.q[j][1] + r.side[j][1] * o]; pave(t, ccw([e(i, a), e(i + 1, a), e(i + 1, b), e(i, b)]), m, h); };
    if (kind === "ride") rides.push(r);
    for (let i = 0; i < n; i++) if (mine(lerp(r.q[i], r.q[i + 1], 0.5))) {
      for (const t of [s, light]) lay(t, i, -half, half, top, 0.08);
      if (kind === "ride") { for (const [a, b] of [[-0.17, -0.06], [0.06, 0.17], [-half, -half + 0.12], [half - 0.12, half]]) lay(s, i, a, b, "paint #dba02b", 0.11); lay(light, i, -0.3, 0.3, "paint #b98f3c", 0.11); }
      else if (kind === "stone") for (const e of [-1, 1]) lay(s, i, e * half - (e > 0 ? 0.22 : 0), e * half + (e > 0 ? 0 : 0.22), "stone #8f7561", 0.1);
    }
    if (kind === "ride") for (let t = 2; t < r.l - 3; t += 7) if (here(t)) for (const o of [-1.25, 1.25]) pave(s, ccw(strip(r.at(t, o), r.at(t + 2.2, o), 0.12)), "paint #e6e5df", 0.112);
    if (kind !== "spur") for (let t = 10, k = 0; t < r.l - 4; t += 32, k++) if (here(t)) { const e = k % 2 ? 1 : -1; parkLamp(s, r.at(t, e * (half + 0.9)), r.at(t), k % 3 === 0); }
  }
  /** The nearest spot of the cycle paths, so a bench looks at them. */
  const nearest = (p) => rides.flatMap((r) => r.q).reduce((a, q) => (len(q, p) < len(a, p) ? q : a));
  for (const b of RIVER.benches.map(xy)) if (mine(b)) { const q = nearest(b), l = len(b, q) || 1, d = [(q[0] - b[0]) / l, (q[1] - b[1]) / l], p = l < 4 ? [q[0] - d[0] * 4, q[1] - d[1] * 4] : b; bench(s, p, [d[1], -d[0]], "concrete #b9b2a6"); }
  const play = xy(RIVER.playground), skate = xy(RIVER.skatepark);
  if (mine(play)) { const q = nearest(play), l = len(play, q) || 1, p = [q[0] + ((play[0] - q[0]) / l) * max(l, 9), q[1] + ((play[1] - q[1]) / l) * max(l, 9)]; pave(s, Array.from({ length: 16 }, (_, i) => [p[0] + 1.6 + 6.5 * cos((i * PI) / 8), p[1] + 5 * sin((i * PI) / 8)]), "dull #c9ab7c", 0.07); climbing(s, p); }
  if (mine(skate)) skating(s, light, skate, [skate[0] + 30, skate[1] - 12]);
  // Footbridges to the island in the Tamazula.
  if (name === "isla") for (const [k, rise] of [["oraba", 3.4], ["orabaSouth", 2.6], ["stairs", 5]]) {
    const r = route(RIVER.bridges[k]), a = ground(...r.spot(0)), b = ground(...r.spot(r.l)), h = (t) => a + ((b - a) * t) / r.l + 0.3 + rise * min(1, min(t, r.l - t) / 16);
    for (const [t, fine] of [[s, true], [light, false]]) { walkway(t, r, h, 1.3, fine ? 3 : 9, fine); for (let x = 14; x < r.l - 8; x += 14) { const [p, q] = r.spot(x); t.bar("concrete #c9c6bf", [p, min(ground(p, q), a, b) - 3, -q], [p, h(x) - 0.3, -q], 0.8); } }
  }
  return { s, light, at: STRETCH[name] };
};
/** The footbridge over the Humaya, the sister of Puente Bimodal: the aerial photos show the same white masts, here in four pairs. */
const HUMAYA = RIVER.bridges.humaya, DECK2 = Math.round((max(...HUMAYA.map((q) => ground(...xy(q)))) + 0.6) * 10) / 10;

// ---------------------------------------------------------------- Las Quintas: the aqueduct and the chimney of the old sugar mill
/** Medians from INEGI, and outlines of the fountain and of the prison's blocks from Overture Maps. */
const DISTRICTS = JSON.parse(readFileSync(new URL("./culiacan-districts.json", import.meta.url), "utf8"));
const CLAY = "brick #c0683d", CLAY2 = "brick #a8552f";
/** The wall of arches down the middle of Bulevar Xicoténcatl, in front of the restaurant that took its name. */
function aqueduct() {
  const s = shape(), light = shape(), A = [4653.6, 1451], B = [4659.4, 1518], L = len(A, B), N = 24, w = L / N, T = 0.75, H = 3.1, e = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], gA = ground(...A), gB = ground(...B);
  const f = { at: (a, h, o = 0) => [A[0] + e[0] * a + e[1] * o, gA + ((gB - gA) * a) / L + h, -(A[1] + e[1] * a - e[0] * o)] };
  for (const [t, fine] of [[s, true], [light, false]]) {
    for (let i = 0; i < N; i++) {
      const c = (i + 0.5) * w, r = 0.98, y0 = 0.62, n = fine ? 10 : 4, curve = Array.from({ length: n + 1 }, (_, k) => [c + r * cos((k * PI) / n), y0 + 0.86 * sin((k * PI) / n)]).reverse();
      plate(t, CLAY, f, [[i * w, -0.6], [c - r, -0.6], ...curve, [c + r, -0.6], [(i + 1) * w, -0.6], [(i + 1) * w, H], [i * w, H]], [], T / 2, T);
      if (fine) for (const o of [-1, 1]) for (let k = 0; k < 11; k++) { const q = ((k + 0.5) * PI) / 11, p = (m) => f.at(c + (r + m) * cos(q), y0 + (0.86 + m) * sin(q), o * (T / 2 + 0.012)); s.bar(CLAY2, p(0.03), p(0.3), 0.17, 0.05); }
    }
    for (const o of [-1, 1]) t.bar(CLAY, f.at(0, 2.42, o * (T / 2 + 0.04)), f.at(L, 2.42, o * (T / 2 + 0.04)), 0.12, 0.14);
    if (fine) for (let a = 0.4; a < L; a += 0.95) for (const o of [-1, 1]) s.bar(CLAY, f.at(a, H + 0.06, o * 0.27), f.at(a + 0.3, H + 0.06, o * 0.27), 0.2, 0.2);
  }
  // River stones lie around the feet of the piers.
  for (let k = 0; k < 190; k++) { const a = (k * 0.618 * 17) % L, o = (k % 2 ? 1 : -1) * (T / 2 + 0.15 + ((k * 0.381) % 1) * 0.9), r = 0.07 + ((k * 0.27) % 1) * 0.1, [x, y, z] = f.at(a, 0, o); s.skin(k % 3 ? "stone #9d978d" : "stone #b7a994", [[r, y - 0.02], [r * 0.95, y + r * 0.7], [r * 0.4, y + r * 1.2]].map(([q, h]) => round(q, h, 6, x, z))); }
  return { s, light, at: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] };
}
/** The brick fountain with four arches at the tip of the wide median. */
function archFountain() {
  const s = shape(), light = shape(), q = DISTRICTS.fountain.map(xy), l = len(q[0], q[1]), u = [(q[1][0] - q[0][0]) / l, (q[1][1] - q[0][1]) / l], g = max(...q.map((p) => ground(...p))), W = 16, a0 = (l - W) / 2, BR = "brick #9b7a69";
  const f = { at: (a, h, o = 0) => [q[0][0] + u[0] * (a + a0) + u[1] * o, g + h, -(q[0][1] + u[1] * (a + a0) - u[0] * o)] };
  for (const [t, fine] of [[s, true], [light, false]]) {
    const holes = [0, 1, 2, 3].map((i) => { const c = 2.2 + i * 3.85, n = fine ? 12 : 6; return [[c - 1.6, 1.25], [c + 1.6, 1.25], ...Array.from({ length: n - 1 }, (_, k) => { const x = 1 - (2 * (k + 1)) / n; return [c + x * 1.6, 1.25 + 2.45 * (1 - Math.abs(x) ** 1.9)]; })]; });
    plate(t, BR, f, [[0, -0.5], [W, -0.5], [W - 0.45, 4.9], [0.45, 4.9]], holes, -0.9, 0.9);
    if (fine) for (const [i, h] of holes.entries()) for (let k = 0; k < 13; k++) { const c = 2.2 + i * 3.85, x = -1 + (2 * k) / 12, y = 1.25 + 2.45 * (1 - Math.abs(x) ** 1.9), d = [x * 1.1, 0.75], m = hypot(...d); s.bar("brick #a98a78", f.at(c + x * 1.62, y + 0.04, -0.89), f.at(c + x * 1.62 + (d[0] / m) * 0.5, y + 0.04 + (d[1] / m) * 0.5, -0.89), 0.2, 0.05); }
    t.bar("paint #4fa3ad", f.at(0.45, 4.93, -1.35), f.at(W - 0.45, 4.93, -1.35), 0.95, 0.08);
    // The basin stands out toward the crossing, on short feet.
    t.bar("paint #ece9e2", f.at(-0.3, 0.72, 0.9), f.at(W + 0.3, 0.72, 0.9), 3.6, 0.26); for (const o of [-0.85, 2.65]) t.bar("paint #ece9e2", f.at(-0.3, 1, o), f.at(W + 0.3, 1, o), 0.16, 0.5); for (const a of [-0.25, W + 0.25]) t.bar("paint #ece9e2", f.at(a, 1, -0.85), f.at(a, 1, 2.65), 0.16, 0.5);
    t.bar("paint #58a9b8", f.at(-0.2, 1.1, 0.9), f.at(W + 0.2, 1.1, 0.9), 3.4, 0.05); for (const a of [1.5, 6, 10, 14.5]) t.bar("concrete #a39c90", f.at(a, -0.3, 1.2), f.at(a, 0.62, 1.2), 0.8, 2.2);
  }
  return { s, light, at: [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2] };
}
/** El Pitón, the mill's brick chimney, on its small round island. */
function chimney() {
  const [x, y] = [4675.6, 1216.1], s = shape(), light = shape(), R = 7.6, g = max(...Array.from({ length: 12 }, (_, i) => ground(x + R * cos((i * PI) / 6), y + R * sin((i * PI) / 6)))), BR = "brick #a2614a", up = (r, h, n) => round(r, g + h, n, x, -y);
  for (const [t, fine] of [[s, true], [light, false]]) {
    const n = fine ? 32 : 12;
    t.skin("concrete #a9a094", [up(R, -0.6, n), up(R, 0.18, n)]); t.skin("paint #d9a62e", [up(R + 0.14, -0.6, n), up(R + 0.14, 0.2, n), up(R - 0.1, 0.2, n)], { cap: false });
    t.skin("dull #a5917a", [up(5.6, 0.18, n), up(2.6, 0.95, n)]);
    t.skin(BR, [up(1.98, 0.3, 8), up(1.88, 7.6, 8), up(2, 7.75, 8), up(2, 8, 8), up(1.5, 8.15, 8)]);
    t.skin(BR, [up(1.42, 8, n), up(0.94, 17.4, n)], { cap: false }); t.skin("brick #8d523f", [up(0.98, 17.35, n), up(1.02, 17.6, n), up(0.95, 17.75, n), up(1.16, 18.3, n), up(1.2, 18.75, n), up(1.05, 19, n)]); t.skin("dull #2b2625", [up(0.72, 19, n), up(0.72, 19.03, n)]);
    if (!fine) continue;
    for (const k of [0, 1, 2, 3]) { const w = (k * PI) / 2 + 0.6, P = (r, h) => [x + r * cos(w), g + h, -(y + r * sin(w))]; s.bar("brick #b06f58", P(2.1, 0.98), P(7.3, 0.24), 1.3, 0.16); }
    for (let k = 0; k < 10; k++) { const w = (k / 10) * 2 * PI + 0.25, r = 4.7, c = [x + r * cos(w), y + r * sin(w)]; if (k % 5 !== 2) s.skin("plain #4c7a3c", [[0.35, 0.2], [0.62, 0.55], [0.55, 0.95], [0.2, 1.15]].map(([q, h]) => round(q, g + h, 8, c[0], -c[1]))); }
  }
  return { s, light, at: [x, y] };
}
/** The planted medians of Bulevar Xicoténcatl, in two models because one may reach 500 m. */
const xicotencatl = (north) => () => {
  const mine = DISTRICTS.medians.map((m) => m.map(xy)).filter((r) => { const [x, y] = midOf(r); return x > 4430 && x < 4720 && y > 740 && y < 2230 && y > 1470 === north; }).map((r) => r.filter((p, i, a) => len(p, a[(i + 1) % a.length]) > 0.6)).filter((r) => r.length > 2);
  const draw = () => { const s = shape(); for (const r of mine) median(s, r, "paint #d9a62e", "plain #6b8a4a"); return s; };
  return { s: draw(), light: draw(), at: midOf([min, max].map((f) => [0, 1].map((k) => f(...mine.flat().map((p) => p[k]))))) };
};

// ---------------------------------------------------------------- the prison at Aguaruto
/** Only what stands to see from outside: a plain wall and plain blocks. No page gives its plan, and none belongs here. */
function prison() {
  const s = shape(), light = shape(), { wall, blocks } = DISTRICTS.prison, r = ccw(wall.map(xy)), GREY = "concrete #c9c3b6", h = 5, tones = ["concrete #d3cdc0", "concrete #c4beb2", "paint #ddd6c6", "concrete #cbc2ae"];
  for (const [t, fine] of [[s, true], [light, false]]) {
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = len(p, q), n = Math.ceil(l / (fine ? 12 : 40)); for (let k = 0; k < n; k++) { const a = lerp(p, q, k / n), b = lerp(p, q, (k + 1) / n), ga = ground(...a), gb = ground(...b); t.bar(GREY, [a[0], ga + h / 2 - 0.3, -a[1]], [b[0], gb + h / 2 - 0.3, -b[1]], 0.3, h + 0.6); if (fine) { t.bar("concrete #b3ada0", [a[0], ga + h / 2 - 0.3, -a[1]], [a[0] + 0.01, ga + h / 2 - 0.3, -a[1]], 0.5, h + 0.5); t.bar("concrete #b3ada0", [a[0], ga + h + 0.05, -a[1]], [b[0], gb + h + 0.05, -b[1]], 0.46, 0.14); } } });
    blocks.forEach(([high, ...line], i) => { const ring = ccw(line.map(xy)), size = area(ring); if (!fine && size < 60) return; hut(t, ring, high, tones[i % tones.length], "concrete #b7b2a7", 0.2);
      if (!fine || size < 70) return; const g = max(...ring.map((p) => ground(...p))), floors = max(1, floor(high / 3)), mid = [midOf(ring)[0], g + 2, -midOf(ring)[1]];
      ring.forEach((p, j) => { const q = ring[(j + 1) % ring.length], l = len(p, q), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = floor((l - 1) / 3.2); for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) { const c = (l - (n - 1) * 3.2) / 2 + k * 3.2, P = (a, y) => [p[0] + u[0] * (c + a) + u[1] * 0.04, g + f * 3 + y, -(p[1] + u[1] * (c + a) - u[0] * 0.04)]; s.quad("glass #454d50", P(-0.5, 1.9), P(0.5, 1.9), P(0.5, 2.45), P(-0.5, 2.45)); } }); });
  }
  return { s, light, at: midOf([min, max].map((f) => [0, 1].map((k) => f(...r.map((p) => p[k]))))) };
}

// ---------------------------------------------------------------- car parks, Costco, underpasses and road bridges
const ZONES = JSON.parse(readFileSync(new URL("./culiacan-zones.json", import.meta.url), "utf8"));
const holds = ([x, y], r) => { let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) is = !is; } return is; };
const besideLine = (p, line) => { let best = { far: Infinity }; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = len(a, b) || 1, t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)), far = len(p, lerp(a, b, t)); if (far < best.far) best = { far, i, t }; } return best; };
const openRing = (r) => (len(r[0], r.at(-1)) < 0.01 ? r.slice(0, -1) : r);
/** A plain car, made up: its body, windows and dark sills. */
function car(s, [x, y], [ux, uy], color) {
  const g = ground(x, y), P = (u, v, h) => [x + ux * u - uy * v, g + h, -(y + uy * u + ux * v)];
  block(s, "dull #26282a", P, -2, -0.8, 2, 0.8, 0.08, 0.36); block(s, color, P, -2.2, -0.88, 2.2, 0.88, 0.34, 0.92);
  s.skin("glass #2c343a", [[-1.7, 1.25, 0.8, 0.92], [-1.25, 0.6, 0.68, 1.46]].map(([a, b, v, h]) => [P(a, -v, h), P(b, -v, h), P(b, v, h), P(a, v, h)])); block(s, color, P, -1.22, -0.66, 0.57, 0.66, 1.46, 1.5);
}
const PAINTS = ["paint #eceae4", "paint #eceae4", "paint #c9ccce", "paint #8e9396", "paint #35393d", "paint #a5342d", "paint #35557c"];
/** Bays on both sides of the aisles that the map has, with lamps and clipped trees between them. */
function carPark(zone, { bay = 2.6, lamps = 34, trees = 0, cars = 0.3, solid = [], blocked = [] } = {}) {
  const lot = openRing(zone.lot.map(xy)), walls = [...[zone.building, ...solid].map((r) => openRing(r.map(xy))), ...blocked], ways = zone.ways.map((w) => ({ ...w, line: w.line.map(xy) })), s = shape(), light = shape(), W = "paint #e8c24a", LINE = "paint #eceae2";
  const all = ways.map((w) => w.line), free = (p, own, room) => holds(p, lot) && !walls.some((r) => holds(p, r) || besideLine(p, [...r, r[0]]).far < 1) && all.every((l) => l === own || besideLine(p, l).far > room);
  pave(s, ccw(lot), "concrete #6f6f73", 0.05); pave(light, ccw(lot), "concrete #6f6f73", 0.05);
  const lit = [], green = [], taken = []; let count = 0;
  for (const { aisle, line } of ways) if (aisle) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = len(a, b); if (l < 6) continue;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.floor((l - 2) / bay);
    for (const side of [-1, 1]) {
      const spot = (t, d) => [a[0] + u[0] * t - u[1] * d * side, a[1] + u[1] * t + u[0] * d * side], from = (l - n * bay) / 2; let run = null;
      const good = (t) => [3.4, 5.6, 8].every((d) => free(spot(t, d), line, 3)) && !taken.some((p) => len(p, spot(t, 5.6)) < 2.2);
      const mine = [];
      for (let k = 0; k <= n; k++) {
        const t = from + k * bay, ok = k < n && good(t + bay / 2);
        if (ok || run !== null) pave(s, strip(spot(t, 3.1), spot(t, 8.1), 0.12), LINE, 0.085);
        if (ok) { mine.push(spot(t + bay / 2, 5.6)); run ??= t; const r = ((Math.sin(++count * 12.9898) * 43758.5453) % 1 + 1) % 1; if (r < cars) car(s, spot(t + bay / 2, 5.7), [-u[1] * (r < cars / 2 ? 1 : -1), u[0] * (r < cars / 2 ? 1 : -1)], PAINTS[count % PAINTS.length]); }
        else if (run !== null) { for (const e of [run, t]) green.push({ p: spot(e + (e === run ? -0.9 : 0.9), 6), u }); for (let q = run + 6; q < t - 3; q += 8) lit.push({ p: spot(q, 8.2), n: [-u[1] * side, u[0] * side] }); run = null; }
      }
      taken.push(...mine);
    }
  }
  const set = [], far = (p, d) => set.every((q) => len(p, q) > d);
  for (const { p, n } of lit) if (free(p, null, 3) && far(p, lamps)) {
    set.push(p); const P = (k, h) => { const b = up3(p); return [b[0] + n[0] * k, b[1] + h, b[2] - n[1] * k]; };
    s.bar("concrete #cfcac0", P(0, 0), P(0, 0.7), 0.5); for (const t of [s, light]) t.bar("paint #e4e4e0", P(0, 0.5), P(0, 9), 0.18); for (const e of [-1, 1]) { s.bar("paint #e4e4e0", P(0, 8.9), P(e * 1.1, 9.05), 0.09); s.bar("lamp #fff0cf", P(e * 0.9, 9), P(e * 1.6, 9.05), 0.34, 0.1); }
  }
  const planted = [];
  if (trees) for (const { p, u } of green) if (free(p, null, 2.6) && planted.every((q) => len(p, q) > trees)) {
    planted.push(p); const n = [-u[1], u[0]], g = ground(...p), ring = (k, w) => [[-w, -k], [w, -k], [w, k], [-w, k]].map(([a, b]) => [p[0] + u[0] * a + n[0] * b, p[1] + u[1] * a + n[1] * b]);
    pave(s, ccw(ring(1.9, 0.75)), W, 0.12); pave(s, ccw(ring(1.7, 0.55)), "plain #58793d", 0.16); s.bar("dull #6b5640", up3(p), up3(p, 1.5), 0.16);
    for (const t of [s, light]) t.skin("dull #4f7a35", [[0.75, 1.35], [1.2, 1.7], [1.2, 2.2], [0.7, 2.6]].map(([r, h]) => round(r, g + h, 8, p[0], -p[1])), { base: true });
  }
  return { s, light, at: midOf([min, max].map((f) => [0, 1].map((k) => f(...lot.map((p) => p[k]))))) };
}
/** The Forum's car park, with the white parking deck and the white block between it and the brick store. */
function forumPark() {
  const o = carPark(ZONES.forum, { trees: 9, cars: 0.12, blocked: [DECKED] }), { s, light } = o, deck = ccw(DECKED), g = max(...deck.map((p) => ground(...p))), W = "concrete #e6e3dc", at = (r, h) => r.map(([x, y]) => [x, h, -y]), [cube, top] = [ccw([[2283, 1684], [2300, 1663], [2331, 1690], [2315, 1712]]), 15.5], [a, b, , d] = deck;
  for (const t of [s, light]) { for (const h of [3.1, 6.4]) { t.skin(W, [at(deck, g + h), at(deck, g + h + 1.3)], { cap: false }); lid(t, "concrete #a5a29b", deck, g + h + 0.45); } t.skin("paint #ebe7de", [at(cube, g - 0.5), at(cube, g + top)]); }
  // The underside of each floor, columns, and bays with a few cars on top.
  for (const h of [3.1, 6.4]) for (const f of ShapeUtils.triangulateShape(deck.map((p) => new Vector2(...p)), [])) { const q = f.map((i) => deck[i]), r = area(q) > 0 ? [...q].reverse() : q; s.tri(W, ...r.map(([x, y]) => [x, g + h, -y])); }
  const l = len(a, b), w = len(a, d), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1], u[0]], P = (i, j) => [a[0] + u[0] * i + v[0] * j, a[1] + u[1] * i + v[1] * j], inside = (p) => holds(p, deck) && besideLine(p, [...deck, deck[0]]).far > 1; let n = 0;
  for (let i = 1.5; i < l + 40; i += 8) for (let j = 1.5; j < w + 20; j += 8) if (inside(P(i, j))) s.bar(W, [P(i, j)[0], g - 0.2, -P(i, j)[1]], [P(i, j)[0], g + 6.4, -P(i, j)[1]], 0.45);
  for (let i = 4; i < l + 40; i += 2.6) for (const j of [6, 22, 38]) { const p = P(i, j - 2.5), q = P(i, j + 2.5); if (![p, q].every(inside)) continue; s.quad("paint #eceae2", ...strip(p, q, 0.12).map(([x, y]) => [x, g + 6.88, -y])); n++; }
  for (const q of [[2345, 1851], [2351, 1844], [2358, 1836], [2374, 1818], [2381, 1810], [2388, 1802], [2328, 1849], [2318, 1840.5], [2298, 1823.5], [2288, 1815], [2278, 1806.5], [2268, 1798]]) fanPalm(s, light, q, 8.5 + ((q[0] * 7) % 5) * 0.3);
  return { ...o, n };
}
/** A tall fan palm: a thin trunk and a round head of drooping leaves. */
function fanPalm(s, light, p, high) {
  const c = up3(p, high); for (const t of [s, light]) t.bar("dull #86735c", up3(p), c, 0.34); s.skin("dull #7d6a4e", [round(0.3, c[1] - 1.4, 6, c[0], c[2]), round(0.55, c[1] - 0.5, 6, c[0], c[2]), round(0.2, c[1], 6, c[0], c[2])]);
  for (let k = 0; k < 18; k++) { const w = (k / 18) * 2 * PI + (k % 2) * 0.1, r = k % 3 === 0 ? 1.1 : 1.9, up = k % 3 === 0 ? 1.4 : k % 3 === 1 ? 0.5 : -0.4, m = [c[0] + cos(w) * r * 0.55, c[1] + up * 0.8 + 0.25, c[2] + sin(w) * r * 0.55], e = [c[0] + cos(w) * r, c[1] + up - 0.45, c[2] + sin(w) * r], n = [-sin(w) * 0.42, 0, cos(w) * 0.42]; for (const f of [1, -1]) { const a = m.map((v, i) => v + n[i] * f), b = m.map((v, i) => v - n[i] * f); s.tri("dull #5f8146", c, a, b); s.tri("dull #56773f", a, e, b); } }
  light.skin("dull #5f8146", [round(1.2, c[1] - 0.5, 6, c[0], c[2]), round(1.5, c[1] + 0.4, 6, c[0], c[2]), round(0.5, c[1] + 1.4, 6, c[0], c[2])], { base: true });
}
/** Ley's car park, with the flat shades over the bays along its long side. */
function leyPark() {
  const o = carPark(ZONES.ley), u = [0.524, 0.852], n = [0.852, -0.524];
  for (const [k, row] of [[0, 0], [31, 0], [0, 1], [31, 1]].map(([k, r]) => [[2113 + u[0] * k + n[0] * (13 + r * 13), 1663 + u[1] * k + n[1] * (13 + r * 13)], r])) { void row; if (!holds(k, openRing(ZONES.ley.lot.map(xy)))) continue; const g = ground(...k), P = (a, b, h) => [k[0] + u[0] * a + n[0] * b, g + h, -(k[1] + u[1] * a + n[1] * b)]; for (const t of [o.s, o.light]) t.skin("metal #b9bcba", [2.7, 2.85].map((h) => [P(0, -2.6, h), P(0, 2.6, h), P(27, 2.6, h), P(27, -2.6, h)].reverse()), { base: true }); for (let a = 1; a < 27; a += 6.2) o.s.bar("metal #8d9294", P(a, 0, 0), P(a, 0, 2.7), 0.16); for (let a = 0.6; a < 27; a += 1.1) o.s.bar("metal #9da2a2", P(a, -2.6, 2.9), P(a, 2.6, 2.9), 0.1); }
  return o;
}
const DECKED = [[2243, 1772], [2233, 1722], [2286, 1655], [2309, 1684], [2306, 1712], [2258, 1772]];
/** A flat cover over any outline. */
const lid = (t, m, ring, y) => { for (const f of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const q = f.map((i) => ring[i]), r = area(q) > 0 ? q : [...q].reverse(); t.tri(m, ...r.map(([a, b]) => [a, y, -b])); } };
/** Costco: a plain warehouse of ribbed panels on a base of blocks, with the entrance porch where the map has it. */
function costco() {
  const s = shape(), light = shape(), { building, porch } = ZONES.costco, r = ccw(openRing(building.map(xy))), q = ccw(openRing(porch.map(xy))), g = max(...r.map((p) => ground(...p))), H = g + 11, low = g + 3.2, BASE = "stone #a89f90", PANEL = "metal #d9d5ca", RIB = "metal #c6c1b4", CAP = "metal #7f8486";
  const at = (ring, h) => ring.map(([x, y]) => [x, h, -y]);
  for (const t of [s, light]) { t.skin(BASE, [at(r, g - 1), at(r, low)], { cap: false }); t.skin(PANEL, [at(r, low), at(r, H)], { cap: false }); lid(t, "concrete #d5d2c9", r, H - 0.7); t.skin("concrete #dcd9d1", [at(q, g + 4.4), at(q, g + 5.4)], { cap: false }); lid(t, "concrete #dcd9d1", q, g + 5.4); }
  r.forEach((p, i) => {
    const b = r[(i + 1) % r.length], l = len(p, b); if (l < 1) return; const u = [(b[0] - p[0]) / l, (b[1] - p[1]) / l], P = (k, o, h) => [p[0] + u[0] * k + u[1] * o, h, -(p[1] + u[1] * k - u[0] * o)];
    s.bar(CAP, P(0, 0, H), P(l, 0, H), 0.45, 0.3); s.bar(CAP, P(0, 0.05, low), P(l, 0.05, low), 0.25, 0.18); s.quad(PANEL, P(l, -0.2, H - 0.7), P(0, -0.2, H - 0.7), P(0, -0.2, H), P(l, -0.2, H));
    const n = Math.floor(l / 1.5); for (let k = 0; k < n; k++) s.bar(RIB, P(((k + 0.5) * l) / n, 0.04, low), P(((k + 0.5) * l) / n, 0.04, H - 0.15), 0.18);
    // Doors for staff, set apart, are the only openings in the long walls.
    if (l > 60) for (const k of [0.25, 0.7]) s.quad("metal #6d7275", P(l * k, 0.1, g - 0.2), P(l * k + 1.2, 0.1, g - 0.2), P(l * k + 1.2, 0.1, g + 2.2), P(l * k, 0.1, g + 2.2));
  });
  // Square posts carry the porch, and glass doors stand behind it.
  q.forEach((p, i) => { const b = q[(i + 1) % q.length], l = len(p, b), n = max(1, Math.round(l / 7)); for (let k = 0; k < n; k++) { const c = lerp(lerp(p, b, k / n), midOf(q), 0.06); if (besideLine(c, [...r, r[0]]).far > 1.2) s.bar("stone #a89f90", up3(c), [c[0], g + 4.4, -c[1]], 0.7); }
    for (let k = 0; k < 3; k++) { const a = lerp(p, b, k / 3), c = lerp(p, b, (k + 1) / 3); if ([a, c].every((v) => besideLine(v, [...r, r[0]]).far < 1.5) && l > 8) s.bar("glass #46565c", [a[0], g + 1.7, -a[1]], [c[0], g + 1.7, -c[1]], 0.7, 3.4); } });
  // Skylights and air machines in rows on the roof.
  const [a, b] = r.map((p, i) => [p, r[(i + 1) % r.length]]).reduce((m, e) => (len(...e) > len(...m) ? e : m)), L = len(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (k, v, h) => [a[0] + u[0] * k - u[1] * v, H - 0.7 + h, -(a[1] + u[1] * k + u[0] * v)];
  for (let k = 9; k < L - 6; k += 13) for (let v = 9; v < 110; v += 12) { const [x, , z] = P(k, v, 0), c = [x, -z]; if (!holds(c, r) || besideLine(c, [...r, r[0]]).far < 5) continue; block(s, "glass #b9c6c8", P, k - 0.7, v - 1.4, k + 0.7, v + 1.4, 0, 0.35); if ((Math.round(k) + Math.round(v)) % 5 === 0) block(s, "metal #b4b8b9", P, k + 3, v - 1.5, k + 6, v + 1, 0, 1.6); }
  return { s, light, at: midOf([min, max].map((f) => [0, 1].map((k) => f(...r.map((p) => p[k]))))) };
}
/** The fuel station: a flat roof on posts over the lanes that the map has. */
function pumps() {
  const s = shape(), light = shape(), r = ccw(openRing(ZONES.costco.pumps.map(xy))), c = midOf(r), [a, b, , d] = r, l = len(a, b), w = len(a, d), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [(d[0] - a[0]) / w, (d[1] - a[1]) / w], g = ground(...c), P = (i, j, h) => [a[0] + u[0] * i * l + v[0] * j * w, g + h, -(a[1] + u[1] * i * l + v[1] * j * w)], ring = (h, m = 0) => [[m, m], [1 - m, m], [1 - m, 1 - m], [m, 1 - m]].map(([i, j]) => P(i, j, h));
  for (const t of [s, light]) t.skin("paint #ecebe6", [ring(4.9), ring(5.9)], { base: true });
  s.skin("metal #8b9093", [ring(5.9, 0.02), ring(5.98, 0.02)]);
  // The lanes run along the longer way through, so islands stand between them.
  const lanes = ZONES.costco.ways.filter((q) => !q.aisle).map((q) => q.line.map(xy)).filter((q) => q.some((p, i) => i && holds(lerp(q[i - 1], p, 0.5), r))), run = lanes.length ? besideLine(c, lanes[0]) : null, dir = run ? [lanes[0][run.i][0] - lanes[0][run.i - 1][0], lanes[0][run.i][1] - lanes[0][run.i - 1][1]] : v, long = Math.abs(dir[0] * u[0] + dir[1] * u[1]) > Math.abs(dir[0] * v[0] + dir[1] * v[1]);
  const Q = (k, t, h) => (long ? P(t, k, h) : P(k, t, h)), n = 4, wide = long ? w : l, deep = long ? l : w;
  for (let k = 0; k < n; k++) for (const t of [0.27, 0.73]) { const x = (k + 0.5) / n; for (const m of [s, light]) m.bar("paint #e2e1dc", Q(x, t, 0), Q(x, t, 4.9), 0.45); s.bar("concrete #c9c5bb", Q(x, t - 2.6 / deep, 0.08), Q(x, t + 2.6 / deep, 0.08), 1.1, 0.18); for (const e of [-1.7, 1.7]) { s.bar("paint #d7d8d6", Q(x, t + e / deep, 0.1), Q(x, t + e / deep, 1.75), 0.62); s.bar("glass #30383c", Q(x, t + e / deep, 1.2), Q(x, t + e / deep, 1.55), 0.66); } s.bar("lamp #fff6e0", Q(x + 0.5 / n - 0.02, t, 4.88), Q(x + 0.5 / n + 0.02, t, 4.88), 0.9, 0.05); }
  return { s, light, at: c, wide };
}
/** Spots along a line with sides that meet at the bends. */
function stations(points) { return points.map((p, i) => { const a = points[max(0, i - 1)], b = points[min(points.length - 1, i + 1)], one = (q, r) => { const l = len(q, r) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; }, m = i ? one(a, p) : one(p, b), n = i < points.length - 1 ? one(p, b) : m, t = [m[0] + n[0], m[1] + n[1]], k = 2 / (t[0] ** 2 + t[1] ** 2); return { p, n: [t[0] * k, t[1] * k] }; }); }
const DEEP = 7.2, HEAD = 5.2, EASE = [0, 0.16, 0.38, 0.62, 0.84, 1];
/** The way under a crossing: a ramp down, the covered stretch as long as the map says, and a ramp up. */
function under(u) {
  const mid = u.tunnel.map(xy), ends = u.ramps.map(xy), half = u.half, covered = mid.slice(1).flatMap((q, i) => { const n = Math.ceil(len(mid[i], q) / 12); return Array.from({ length: n }, (_, k) => lerp(mid[i], q, (k + 1) / n)); }), tunnel = [mid[0], ...covered];
  const line = stations([...EASE.map((_, i) => lerp(ends[0], mid[0], i / 5)).slice(0, -1), ...tunnel, ...EASE.map((_, i) => lerp(mid.at(-1), ends[1], i / 5)).slice(1)]), side = (q, v) => [q.p[0] + q.n[0] * v, q.p[1] + q.n[1] * v];
  let least = Infinity; const first = 5, last = first + tunnel.length - 1; for (let i = first; i <= last; i++) for (let v = -half - 1; v <= half + 1; v += 1) least = min(least, ground(...side(line[i], v)));
  const floor = least - DEEP, street = (q) => min(...[-1, -0.5, 0, 0.5, 1].map((k) => ground(...side(q, k * half))));
  line.forEach((q, i) => { const k = i < first ? EASE[i] : i > last ? EASE[line.length - 1 - i] : 1; q.h = k === 1 ? floor : street(q) - 0.03 + (floor - street(i < first ? line[0] : line.at(-1)) + 0.03) * k; if (k === 0) q.h = street(q) - 0.03; });
  return { line, side, first, last, floor, half, mid };
}
const underpass = (id) => () => {
  const { line, side, first, last, floor, half, mid } = under(ZONES.underpasses[id]), s = shape(), light = shape(), WALL = "concrete #bdb8ad", TOP = "concrete #d2cec4", ROAD = "concrete #4c4c50", IN = "concrete #cbc7bd";
  const P = (q, v, h) => { const [x, y] = side(q, v); return [x, h, -y]; }, over = (q, v) => ground(...side(q, v));
  const top = (t, m, a, b, v0, v1, up) => t.quad(m, P(a, v0, a.h + up), P(b, v0, b.h + up), P(b, v1, b.h + up), P(a, v1, a.h + up)), flat = (t, m, a, b, v0, v1, up) => (v0 < v1 ? top(t, m, a, b, v0, v1, up) : top(t, m, a, b, v1, v0, up));
  /** A solid piece along the way, between two heights at each end. */
  const solid = (t, m, a, b, v0, v1, la, ha, lb, hb) => t.skin(m, [[la, lb], [ha, hb]].map(([x, y]) => [P(a, v0, x), P(b, v0, y), P(b, v1, y), P(a, v1, x)]));
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], covered = i >= first && i < last, l = len(a.p, b.p);
    for (const [t, fine] of [[s, true], [light, false]]) {
      flat(t, ROAD, a, b, -half + 0.2, half - 0.2, 0.04);
      for (const e of [-1, 1]) { const v = [half - 0.3, half].map((k) => k * e).sort((x, y) => x - y), tops = covered ? [floor + HEAD + 0.1, floor + HEAD + 0.1] : [a, b].map((q) => max(over(q, e * half), over(q, e * (half + 0.6))) + 0.9); solid(t, covered ? IN : WALL, a, b, ...v, a.h - 0.2, tops[0], b.h - 0.2, tops[1]);
        if (!fine) continue;
        if (!covered) { solid(s, TOP, a, b, e * half - 0.22 - (e > 0 ? 0.12 : 0), e * half + 0.22 + (e < 0 ? 0.12 : 0), tops[0], tops[0] + 0.12, tops[1], tops[1] + 0.12); railing(s, "metal #9aa0a2", P(a, e * half, tops[0] + 0.12), P(b, e * half, tops[1] + 0.12), 0.45, 2.5); }
        // Joints between the panels of the wall, a curb, and a line of paint along it.
        const n = max(1, Math.round(l / 4)); for (let k = 0; k < n; k++) { const m = lerp([...a.p, a.h, tops[0], ...a.n], [...b.p, b.h, tops[1], ...b.n], k / n), q = { p: m.slice(0, 2), n: m.slice(4) }; if (m[3] - m[2] > 1.2) s.bar("concrete #9b968b", P(q, e * (half - 0.3), m[2]), P(q, e * (half - 0.3), m[3] - 0.05), 0.07); }
        solid(s, TOP, a, b, ...[half - 0.75, half - 0.3].map((k) => k * e).sort((x, y) => x - y), a.h, a.h + 0.2, b.h, b.h + 0.2); flat(s, "paint #e6e2d4", a, b, e * (half - 0.95), e * (half - 1.07), 0.06);
        flat(s, "paint #e8c24a", a, b, e * 0.55, e * 0.67, 0.06);
        const lanes = max(1, Math.round(l / 9)); for (let k = 0; k < lanes; k++) { const w = (k + 0.25) / lanes, z = (k + 0.65) / lanes, mix = (f) => ({ p: lerp(a.p, b.p, f), n: a.n, h: a.h + (b.h - a.h) * f }); flat(s, "paint #e6e2d4", mix(w), mix(z), e * (half / 2 - 0.02), e * (half / 2 + 0.1), 0.06); }
      }
      if (covered) { const c = floor + HEAD; t.quad("concrete #b3aea3", P(a, half, c), P(b, half, c), P(b, -half, c), P(a, -half, c)); }
    }
    solid(s, TOP, a, b, -0.3, 0.3, a.h, a.h + 0.85, b.h, b.h + 0.85);
    if (covered) { const n = max(1, Math.round(l / 6)); for (let k = 0; k < n; k++) { const q = { p: lerp(a.p, b.p, (k + 0.5) / n), n: a.n }; s.bar(IN, P(q, 0, floor + 0.8), P(q, 0, floor + HEAD), 0.55); for (const e of [-1, 1]) s.bar("lamp #fff2d0", P({ ...q, p: lerp(a.p, b.p, (k + 0.3) / n) }, e * half * 0.72, floor + HEAD - 0.08), P({ ...q, p: lerp(a.p, b.p, (k + 0.7) / n) }, e * half * 0.72, floor + HEAD - 0.08), 0.24, 0.1); } solid(s, IN, a, b, -0.4, 0.4, floor + HEAD - 0.5, floor + HEAD, floor + HEAD - 0.5, floor + HEAD); }
  }
  // The head wall over each mouth, with a railing for whoever walks above.
  for (const [i, j] of [[first, first + 1], [last, last - 1]]) {
    const a = line[i], l = len(a.p, line[j].p), b = { p: lerp(a.p, line[j].p, 0.7 / l), n: a.n }, high = max(over(a, -half), over(a, 0), over(a, half)) + 0.9, [f, g] = i === first ? [a, b] : [b, a];
    for (const t of [s, light]) t.skin(WALL, [floor + HEAD, high].map((h) => [P(f, -half, h), P(g, -half, h), P(g, half, h), P(f, half, h)]), { base: true });
    s.skin("paint #e8c24a", [floor + HEAD + 0.05, floor + HEAD + 0.35].map((h) => { const o = i === first ? -0.03 : 0.03, e = { p: [a.p[0] + a.n[1] * o, a.p[1] - a.n[0] * o], n: a.n }, [x, y] = i === first ? [e, a] : [a, e]; return [P(x, -half + 0.3, h), P(y, -half + 0.3, h), P(y, half - 0.3, h), P(x, half - 0.3, h)]; })); railing(s, "metal #9aa0a2", P(a, -half, high), P(a, half, high), 0.45, 2.5);
  }
  return { s, light, at: midOf(mid) };
};
/** The cuts and ways through for place.json, in meters above the sea. */
function cuts() {
  const low = hills.low ?? 0, spot = ([x, y], h) => [LAT + y / KY, LON + x / KX].map((v) => Math.round(v * 1e7) / 1e7).concat(h === undefined ? [] : [Math.round((h + low) * 100) / 100]), pits = [], tunnels = [];
  for (const [id, u] of Object.entries(ZONES.underpasses)) {
    const { line, side, first, last, floor, half, mid } = under(u);
    [line.slice(0, first + 1), line.slice(last)].forEach((r, k) => { const L = (q) => spot(side(q, half)), R = (q) => spot(side(q, -half)); pits.push({ name: `${u.name}, ${k + 1}`, edge: [L(r[0]), L(r.at(-1)), R(r.at(-1)), R(r[0])], floor: r.slice(1).map((q, i) => [spot(side(r[i], half), r[i].h), spot(side(q, half), q.h), spot(side(q, -half), q.h), spot(side(r[i], -half), r[i].h)]) }); });
    for (let i = 1; i < mid.length; i++) tunnels.push({ from: spot(mid[i - 1], floor), to: spot(mid[i], floor), levels: [0], width: half * 2, approach: 1.5, bare: true });
  }
  const file = `${folder}place.json`, text = readFileSync(file, "utf8").replace(/ {2}"tunnels": \[\n[^]*?\n {2}\],\n/, "").replace(/ {2}"pits": \[\n[^]*?\n {2}\],\n/, ""), rows = (list) => list.map((r) => `    ${JSON.stringify(r)}`).join(",\n");
  writeFileSync(file, text.replace('  "sources": [', () => `  "tunnels": [\n${rows(tunnels)}\n  ],\n  "pits": [\n${rows(pits)}\n  ],\n  "sources": [`));
}
/** What a road bridge has under and beside the map's own deck: beams, wall piers, railings, lamps and painted edges. */
const roadBridge = (id) => () => {
  const s = shape(), light = shape(), pts = ZONES.bridges[id].ways.flat().map(xy), banks = new Set(scene.banks), CON = "concrete #b8b3a7", DARK = "concrete #9f9a8e", STEEL = "paint #dcdcd6";
  const decks = scene.decks.map((d, i) => ({ i, w: d[0], line: Array.from({ length: (d.length - 1) / 3 }, (_, k) => [d[1 + k * 3] / 2, d[2 + k * 3] / 2, d[3 + k * 3] / 2]) })), near = (d) => d.w >= 4 && d.line.filter((q) => pts.some((p) => len(p, q) < 3)).length, mine = decks.filter((d) => !banks.has(d.i) && (near(d) >= 2 || (near(d) && d.line.length === 2))), box = [min, max].map((f) => [0, 1].map((k) => f(...pts.map((p) => p[k])))), close = decks.filter((d) => d.line.some((q) => q[0] > box[0][0] - 60 && q[0] < box[1][0] + 60 && q[1] > box[0][1] - 60 && q[1] < box[1][1] + 60));
  const joined = (own, [x, y], z) => close.some((d) => { if (d.i === own) return false; const b = besideLine([x, y], d.line); return b.far < d.w / 2 + 0.8 && Math.abs(lerp(d.line[b.i - 1], d.line[b.i], b.t)[2] - z) < 1.3; });
  const set = [];
  for (const d of mine) {
    const half = d.w / 2 + 0.8, line = d.line.flatMap((q, i) => { if (!i) return [q]; const n = max(1, Math.ceil(len(d.line[i - 1], q) / 9)); return Array.from({ length: n }, (_, k) => lerp(d.line[i - 1], q, (k + 1) / n)); }), st = stations(line), P = (i, v, h) => [line[i][0] + st[i].n[0] * v, line[i][2] + h, -(line[i][1] + st[i].n[1] * v)]; let gone = d.i % 2 ? 0 : 18;
    for (let i = 0; i + 1 < line.length; i++) {
      const clear = min(...[i, i + 1].map((k) => line[k][2] - ground(line[k][0], line[k][1]))), l = len(line[i], line[i + 1]), mid = lerp(line[i], line[i + 1], 0.5); gone += l;
      if (clear > 3.6) { const n = max(2, Math.round(d.w / 2.8)); for (let k = 0; k < n; k++) { const v = -d.w / 2 + 0.7 + ((d.w - 1.4) * k) / (n - 1); s.bar(DARK, P(i, v, -1.85), P(i + 1, v, -1.85), 0.5, 1.1); } light.bar(DARK, P(i, 0, -1.7), P(i + 1, 0, -1.7), d.w - 1, 0.8); }
      for (const e of [-1, 1]) {
        s.quad("paint #e5dfc9", ...(e > 0 ? [d.w / 2 - 0.55, d.w / 2 - 0.42] : [-d.w / 2 + 0.42, -d.w / 2 + 0.55]).flatMap((v, k) => (k ? [P(i + 1, v, 0.05), P(i, v, 0.05)] : [P(i, v, 0.05), P(i + 1, v, 0.05)])));
        const q = [mid[0] + st[i].n[0] * e * half, mid[1] + st[i].n[1] * e * half]; if (clear < 1 || joined(d.i, q, mid[2]) || joined(d.i, [mid[0] + st[i].n[0] * e * (half + 1.5), mid[1] + st[i].n[1] * e * (half + 1.5)], mid[2])) continue;
        const v = e * (half - 0.15), a = P(i, v, 0.85), b = P(i + 1, v, 0.85), up = (p, h) => [p[0], p[1] + h, p[2]], n = max(1, Math.round(l / 3)); s.bar(STEEL, up(a, 0.4), up(b, 0.4), 0.09); s.bar(STEEL, up(a, 0.2), up(b, 0.2), 0.06); for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n); s.bar(STEEL, p, up(p, 0.4), 0.08); }
        if (gone > 34 && !set.some((p) => len(p, q) < 18)) { gone = 0; set.push(q); const o = P(i, v, 0.85), t = [-st[i].n[0] * e, st[i].n[1] * e], R = (k, h) => [o[0] + t[0] * k, o[1] + h, o[2] + t[1] * k]; for (const m of [s, light]) m.bar(STEEL, R(0, 0), R(0, 8), 0.16); s.bar(STEEL, R(0, 7.95), R(1.9, 8.3), 0.09); s.bar("lamp #ffe9bd", R(1.7, 8.25), R(2.6, 8.35), 0.3, 0.1); }
      }
    }
    // Wall piers around the map's own posts.
    for (const [x, y, z, turn] of scene.posts) {
      const p = [x / 2, y / 2], b = besideLine(p, d.line), h = lerp(d.line[b.i - 1], d.line[b.i], b.t)[2]; if (b.far > 1.5 || Math.abs(h - z / 2) > 1) continue;
      const c = [cos(turn), sin(turn)], foot = ground(...p) - 1.6, w = d.w * 0.36, at = (u, v, k) => [p[0] + c[0] * u - c[1] * v, k, -(p[1] + c[1] * u + c[0] * v)], ring = (t, m, k) => [[-t, -m], [t, -m], [t, m], [0, m + t], [-t, m]].map(([u, v]) => at(u, v, k)), full = (t, m, k) => [[0, -m - t], [t, -m], [t, m], [0, m + t], [-t, m], [-t, -m]].map(([u, v]) => at(u, v, k)); void ring;
      if (h - foot < 4) continue; for (const t of [s, light]) { t.skin(CON, [full(0.75, w, foot), full(0.75, w, h - 3.1)]); t.skin(CON, [full(0.8, w, h - 3.5), full(1.05, d.w * 0.46, h - 3), full(1.05, d.w * 0.46, h - 2.4)], { base: true }); }
    }
  }
  return { s, light, at: midOf(box) };
};

// ---------------------------------------------------------------- Campuses, the botanical garden and the two palaces
const CAMPUS = JSON.parse(readFileSync(new URL("./culiacan-campus.json", import.meta.url), "utf8"));
/** Puts everything drawn on one shape onto another. */
const merge = (t, from) => { for (const [m, p] of from.sets) for (let i = 0; i < p.length; i += 9) t.tri(m, p.slice(i, i + 3), p.slice(i + 3, i + 6), p.slice(i + 6, i + 9)); };
/** A paved way along a line of the map, in pieces that follow the ground. */
function pathway(ts, line, half, m, h = 0.08, curb) {
  const r = track(line), n = r.q.length - 1, e = (j, o) => [r.q[j][0] + r.side[j][0] * o, r.q[j][1] + r.side[j][1] * o];
  for (let i = 0; i < n; i++) { for (const t of ts) pave(t, ccw([e(i, -half), e(i + 1, -half), e(i + 1, half), e(i, half)]), m, h); if (curb) for (const k of [-1, 1]) pave(ts[0], ccw([e(i, k * half), e(i + 1, k * half), e(i + 1, k * (half + 0.25)), e(i, k * (half + 0.25))]), curb, h + 0.06); }
  return r;
}
/** Bays for a car park whose aisles the map lacks: aisles 17 m apart along its longest side. */
function aisles(ring) {
  const r = ccw(ring), side = r.map((p, i) => len(p, r[(i + 1) % r.length])), i = side.indexOf(max(...side)), a = r[i], b = r[(i + 1) % r.length], u = [(b[0] - a[0]) / side[i], (b[1] - a[1]) / side[i]], n = [-u[1], u[0]], lines = [];
  for (let v = 9; v < 90; v += 17) { let run = null; for (let t = -90; t <= side[i] + 90; t += 3) { const p = [a[0] + u[0] * t + n[0] * v, a[1] + u[1] * t + n[1] * v], ok = holds(p, r); if (ok) run ??= [p, p], run[1] = p; if ((!ok || t > side[i] + 87) && run) { if (len(...run) > 9) lines.push(run); run = null; } } }
  return lines;
}
const back = ([x, y]) => [LAT + y / KY, LON + x / KX];
/** Paths, service roads and car parks of one campus. `keep` chooses by the middle of each. */
function layCampus(s, light, key, { keep = () => true, walk = "concrete #b7ada0", half = 1.5, cars = 0.4 } = {}) {
  const c = CAMPUS[key], halls = Object.values(c.buildings).map((b) => b.ring);
  // A long line is cut where it leaves the part to draw, since a model must stay within 500 m of its spot.
  const cut = (line) => { const q = line.map(xy), runs = []; let run = null; for (let i = 0; i + 1 < q.length; i++) if (keep(midOf([q[i], q[i + 1]]))) (run ??= (runs.push([q[i]]), runs.at(-1))).push(q[i + 1]); else run = null; return runs; };
  for (const q of c.service.flatMap(cut)) { if (!Object.values(c.parking).some((l) => holds(midOf(q), l.map(xy)))) pathway([s, light], q, 2.9, "concrete #6b6b6f", 0.06, "concrete #c9c4b9"); }
  for (const q of c.paths.flatMap(cut)) { const r = pathway([s, light], q, half, walk, 0.1); for (let t = 9, k = 0; t < r.l - 3; t += 34, k++) globe(s, light, r.at(t, (k % 2 ? 1 : -1) * (half + 0.8))); }
  for (const ring of Object.values(c.parking)) {
    const lot = ring.map(xy), m = midOf(lot); if (!keep(m)) continue; let ways = c.service.map((l) => l.map(xy)).filter((l) => l.some((p) => holds(p, lot))); if (!ways.length) ways = aisles(openRing(lot));
    const near = halls.filter((h) => len(midOf(h.map(xy)), m) < 160), o = carPark({ lot: ring, ways: ways.map((l) => ({ aisle: true, line: l.map(back) })), building: near[0] ?? halls[0] }, { cars, solid: near.slice(1) }); merge(s, o.s); merge(light, o.light);
  }
}
/** The campus lamp: a black post with one white globe. */
function globe(s, light, p) { const M = "metal #26282a", c = up3(p, 3.9); s.bar(M, up3(p), up3(p, 0.35), 0.3); s.bar(M, up3(p), up3(p, 3.7), 0.09); s.skin("lamp #fff4dc", [[0.1, -0.24], [0.24, -0.1], [0.24, 0.1], [0.1, 0.24]].map(([r, h]) => round(r, c[1] + h, 8, c[0], c[2])), { base: true }); void light; }
/** A clipped round tree on a bare trunk. */
function clipped(s, light, p, size = 1.7) { const g = ground(...p); s.bar("dull #6b5640", up3(p), up3(p, 1.7), 0.18); for (const t of [s, light]) t.skin("dull #4b7434", (t === s ? [[0.5, 1.3], [0.95, 1.6], [1, 2.3], [0.75, 2.9], [0.3, 3.2]] : [[0.9, 1.4], [0.9, 2.9]]).map(([r, h]) => round(r * size, g + h * (size / 1.7) + 0.2, t === s ? 9 : 5, p[0], -p[1])), { base: true }); }
/** Running lanes around an oval field: `L` is half of the straight part and `R` the field's half width. */
function oval(s, light, c, deg, L, R, wide, lanes) {
  const a = (deg * PI) / 180, at = (r, n) => Array.from({ length: 2 * n + 2 }, (_, i) => { const e = i <= n ? 1 : -1, w = ((i <= n ? i : i - n - 1) / n) * PI - PI / 2 + (e > 0 ? 0 : PI), u = e * L + r * cos(w), v = r * sin(w); return [c[0] + u * cos(a) - v * sin(a), c[1] + u * sin(a) + v * cos(a)]; });
  for (const [t, n] of [[s, 14], [light, 7]]) { const ring = (r0, r1, m, h) => { const p = at(r0, n), q = at(r1, n); p.forEach((_, i) => { const j = (i + 1) % p.length; pave(t, ccw([p[i], q[i], q[j], p[j]]), m, h); }); }; pave(t, ccw(at(R - 0.3, n)), "plain #5f8f3e", 0.05); ring(R, R + wide, "paint #b0503f", 0.09); if (t === s) for (let k = 0; k <= lanes; k++) ring(R + (wide * k) / lanes - 0.04, R + (wide * k) / lanes + 0.05, "paint #f0efe9", 0.12); }
}
/** Stepped seats along a line, rising away to its left, with a flat roof on posts if `roof` gives its height. */
function seating(ts, a, b, { rows = 7, seat = "paint #4a5563", wall = "paint #2f6fb0", first = 1, roof = 0, cover = "paint #dedbd2", both = false }) {
  const l = len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-u[1], u[0]], g = min(ground(...a), ground(...b)), P = (t, v, h) => [a[0] + u[0] * t + n[0] * v, g + h, -(a[1] + u[1] * t + n[1] * v)], deep = 0.82, up = 0.44, end = rows * deep;
  ts.forEach((t, i) => {
    const step = i ? 3 : 1, one = (m, v0, v1, h0, h1) => block(t, m, P, 0, v0, l, v1, h0, h1);
    for (let k = 0; k < rows; k += step) { one(k === 0 ? wall : "concrete #b5b0a6", k * deep, end, k ? first + (k - step) * up : -0.4, first + k * up); if (!i) block(t, seat, P, 0.2, k * deep + 0.3, l - 0.2, k * deep + 0.7, first + k * up, first + k * up + 0.12); }
    one(wall, end, end + 0.25, -0.4, first + rows * up + 0.9); if (both) for (let k = 0; k < rows; k += step) one("concrete #b5b0a6", end + 0.25, end + 0.25 + (rows - k) * deep, k ? first + (k - step) * up : -0.4, first + k * up);
    if (roof) { const [v0, v1] = both ? [-0.6, 2 * end + 0.8] : [-1, end + 1]; one(cover, v0, v1, roof, roof + 0.35); for (let x = 0.4; x <= l; x += (l - 0.8) / max(1, Math.round(l / (i ? 16 : 7)))) t.bar(wall, P(x, end + 0.1, 0), P(x, end + 0.1, roof), 0.45); }
  });
}
/** A tall blue mast with its floodlights toward a spot. */
function mast(s, light, p, to, high = 22, color = "paint #2f6fb0") { const l = len(p, to) || 1, d = [(to[0] - p[0]) / l, (to[1] - p[1]) / l], b = up3(p, high), at = (k, o, h) => [b[0] + d[0] * o - d[1] * k, b[1] + h, b[2] - d[1] * o - d[0] * k]; for (const t of [s, light]) t.bar(color, up3(p, -0.3), up3(p, high), 0.55); for (const h of [-0.6, 0.5]) { s.bar("metal #8a8f93", at(-1.9, 0.2, h), at(1.9, 0.2, h), 0.14); for (let k = 0; k < 4; k++) { const c = -1.5 + k; s.bar("metal #c9cccd", at(c, 0.25, h), at(c, 0.6, h - 0.12), 0.62, 0.62); s.bar("lamp #fff6e2", at(c, 0.6, h - 0.12), at(c, 0.66, h - 0.14), 0.5, 0.5); } } light.bar("metal #c9cccd", at(-1.9, 0.4, 0), at(1.9, 0.4, 0), 0.4, 1.6); }
/** A low wall or fence along a line, in pieces that follow the ground. */
const wallAlong = (ts, a, b, m, high, thick = 0.18) => { const n = max(1, Math.round(len(a, b) / 9)); for (let i = 0; i < n; i++) for (const t of ts) t.bar(m, up3(lerp(a, b, i / n), high / 2), up3(lerp(a, b, (i + 1) / n), high / 2), thick, high); };
const fieldsOf = (s, light, key) => { for (const { kind, ring } of Object.values(CAMPUS[key].fields)) if (["soccer", "baseball", "tennis"].includes(kind)) for (const t of [s, light]) court(t, openRing(ring), kind); };
const inUas = { north: ([, y]) => y > 2940, south: ([, y]) => y <= 2940 };

/** The sports grounds of Ciudad Universitaria: two ballparks with their stands, the red track, the pool with its white-roofed stand, blue walls and masts, and the orange gate. */
function uasSports() {
  const s = shape(), light = shape(), both = [s, light], BLUE = "paint #2f6fb0"; layCampus(s, light, "uas", { keep: inUas.south }); fieldsOf(s, light, "uas"); oval(s, light, [4343.5, 2833.5], 95, 40.5, 37.3, 9.8, 8);
  const F = Object.fromEntries(Object.entries(CAMPUS.uas.fields).map(([k, v]) => [k, openRing(v.ring.map(xy))]));
  // Blue walls around the outfields, and masts.
  const south = F.w617844941, north = F.w204082226; for (let i = 1; i < south.length - 1; i++) wallAlong(both, south[i], south[i + 1], BLUE, 2.2); for (let i = 0; i < north.length - 1; i++) if (i < 6) wallAlong(both, north[i], north[i + 1], BLUE, 2.2);
  for (const [p, q] of [[[4192, 2660], [4240, 2660]], [[4197, 2608], [4240, 2660]], [[4252, 2597], [4240, 2660]], [[4302, 2650], [4240, 2660]], [[4238, 2712], [4240, 2660]], [[4168, 2806], [4210, 2860]], [[4266, 2828], [4210, 2860]], [[4257, 2908], [4210, 2860]], [[4153, 2868], [4210, 2860]], [[4299, 2768], [4243, 2765]], [[4188, 2770], [4243, 2765]], [[4428, 2882], [4460, 2885]], [[4500, 2888], [4460, 2885]]]) mast(s, light, p, q);
  for (const [a, b] of [[[4190, 2674], [4189, 2695]], [[4189, 2695], [4201, 2708]], [[4201, 2708], [4224, 2709]]]) seating(both, a, b, { rows: 9, first: 1.4, roof: 9.2, cover: "paint #b9a27e" }); seating(both, [4227, 2708], [4252, 2708], { rows: 6 });
  for (const [a, b] of [[[4163, 2838], [4155, 2888]], [[4155, 2894], [4162, 2901]], [[4164, 2902], [4214, 2908]]]) seating(both, a, b, { rows: 5, roof: 5.6, wall: "paint #b9b6ac" });
  // The pool with its lanes, its pale deck, and the stand between it and the small turf field.
  const water = F.w262526482, c = midOf(water); for (const t of both) { pave(t, ccw(grown(water, 5)), "paint #8ccbd6", 0.06); pave(t, ccw(water), "paint #22a3cf", 0.15); } water.forEach((p, i) => { const q = water[(i + 1) % 4]; s.bar("paint #e8eef0", up3(p, 0.12), up3(q, 0.12), 0.45, 0.3); });
  { const [a, b, d, e] = [water[0], water[1], water[2], water[3]]; for (let k = 1; k < 10; k++) { const p = lerp(a, e, k / 10), q = lerp(b, d, k / 10); pave(s, ccw(strip(lerp(p, q, 0.03), lerp(p, q, 0.97), 0.22)), "paint #eaf4f6", 0.19); } void c; }
  seating(both, [4346, 2668], [4354, 2706], { rows: 7, seat: BLUE, first: 1.2, roof: 8.6, cover: "paint #f0efea", wall: BLUE }); const small = F.w285452457; small.forEach((p, i) => { const q = small[(i + 1) % 4]; wallAlong(both, p, q, "paint #eceae4", 1.1); for (let k = 0; k <= 8; k++) s.bar(BLUE, up3(lerp(p, q, k / 8)), up3(lerp(p, q, k / 8), 3.6), 0.09); for (const h of [2.4, 3.6]) s.bar(BLUE, up3(p, h), up3(q, h), 0.06); });
  // Rows of clipped trees along the avenue, and the orange gate over the way in.
  for (let y = 2584; y < 2690; y += 6.2) for (const o of [0, 6, 12]) { const p = [4170 + o - (y - 2584) * 0.08, y]; if (!holds(p, grown(F.w204082244, 3)) && !holds(p, [[4180, 2664], [4260, 2664], [4260, 2720], [4176, 2720]])) clipped(s, light, p); }
  { const g = ground(4159, 2566), P = (u, v, h) => [4159 + u, g + h, -(2566 + v)], O = "paint #c8542f"; for (const t of both) { for (const u of [-9.5, -7, 0, 7, 9.5]) for (const v of [-1.4, 1.4]) block(t, O, P, u - 0.55, v - 0.55, u + 0.55, v + 0.55, -0.4, u === 0 ? 6.4 : 7.4); block(t, O, P, -10.4, -1.9, 10.4, 1.9, 5.2, 6.3); } }
  return { s, light, at: [4310, 2650] };
}
/** The sports hall: a wide vault with white ribs over white walls, a blue base and a long row of windows, and the lower block behind. */
function sportsHall() {
  const s = shape(), light = shape(), A = [4416, 2756], e = [0.667, 0.745], f = [0.77, -0.638], g = ground(4458, 2763), L = 64, W = 53, P = (u, v, h) => [A[0] + e[0] * u + f[0] * v, g + h, -(A[1] + e[1] * u + f[1] * v)], ROOF = "metal #d8d4c8", WHITE = "paint #ebeae5", BLUE = "paint #27579b", rise = (v) => 8.2 + 7 * sin((PI * (v + 3)) / (W + 6));
  for (const [t, n] of [[s, 18], [light, 8]]) {
    block(t, WHITE, P, 0, 0, L, W, -0.5, 7.6); const v = (i) => -3 + ((W + 6) * i) / n;
    for (let i = 0; i < n; i++) { const [a, b] = [v(i), v(i + 1)], q = [P(-4, a, rise(a)), P(L + 2, a, rise(a)), P(L + 2, b, rise(b)), P(-4, b, rise(b))], mid = P(L / 2, W / 2, 0); away(t, ROOF, mid, ...q); away(t, "paint #f0efea", P(L / 2, W / 2, 60), ...q.map(([x, y, z]) => [x, y - 0.5, z])); for (const u of [-4, L + 2]) away(t, WHITE, mid, P(u, a, rise(a) - 0.5), P(u, a, rise(a)), P(u, b, rise(b)), P(u, b, rise(b) - 0.5)); }
    // The two ends under the vault: glass between white posts.
    for (const u of [0.02, L - 0.02]) for (let i = 1; i < n - 1; i++) { const [a, b] = [max(0, v(i)), min(W, v(i + 1))]; if (b > a) away(t, "glass #4a6b80", P(L / 2, W / 2, 9), P(u, a, 7.6), P(u, b, 7.6), P(u, b, rise(b) - 0.5), P(u, a, rise(a) - 0.5)); }
    for (const q of [-3, W + 3]) t.bar(WHITE, P(-4, q, rise(q) - 0.3), P(L + 2, q, rise(q) - 0.3), 0.5, 0.7);
    // The block behind it, with a blue band.
    const back = CAMPUS.uas.buildings.w268795875.ring.slice(0, -1).map(xy).filter((p) => p[0] > 4486), r = ccw([...back.slice(0, 7), ...back.slice(7)]); void r;
    const R = ccw([[4490, 2782], [4504, 2782], [4506, 2768], [4530, 2770], [4528, 2811], [4505, 2809], [4505, 2807], [4486, 2806]]), at = (h) => R.map((p) => [p[0], g + h, -p[1]]); t.skin(WHITE, [at(-0.5), at(13.4)]); const w = ccw(grown(R, 0.3)).map((p) => p); t.skin(BLUE, [10.4, 12.2].map((h) => w.map((p) => [p[0], g + h, -p[1]])), { base: true });
  }
  for (let u = -3; u <= L + 1; u += 5.6) for (let i = 0; i < 18; i++) { const v = (k) => -3 + ((W + 6) * k) / 18; s.bar("paint #f4f3ee", P(u, v(i), rise(v(i)) + 0.12), P(u, v(i + 1), rise(v(i + 1)) + 0.12), 0.5, 0.35); }
  for (const [v, o] of [[W, 1], [0, -1]]) { block(s, BLUE, P, 0.2, min(v, v + o * 0.12), L - 0.2, max(v, v + o * 0.12), 0, 2.6); block(s, "glass #3a4b57", P, 1, min(v, v + o * 0.14), L - 1, max(v, v + o * 0.14), 4.4, 6.4); for (let u = 0.4; u <= L; u += 6.32) s.bar(WHITE, P(u, v + o * 0.7, -0.4), P(u, v + o * 2.4, 8), 0.5, 0.8); block(light, BLUE, P, 0.2, min(v, v + o * 0.12), L - 0.2, max(v, v + o * 0.12), 0, 2.6); }
  for (const [u, o] of [[0, -1], [L, 1]]) { block(s, BLUE, P, min(u, u + o * 0.12), 0.3, max(u, u + o * 0.12), W - 0.3, 0, 3.2); for (let v = 2; v < W; v += 7) { s.bar(WHITE, P(u + o * 0.3, v, -0.3), P(u + o * 0.3, v, rise(v) - 0.6), 0.45); s.bar("dull #26343f", P(u + o * 0.16, v + 1.4, 1.5), P(u + o * 0.16, v + 5.6, 1.5), 0.1, 2.4); } }
  return { s, light, at: [4465, 2766] };
}
const uasWalks = () => { const s = shape(), light = shape(); layCampus(s, light, "uas", { keep: inUas.north }); return { s, light, at: [4310, 3190] }; };

/** Teatro Lince: a leaning brick-red frame, taller on its right, around a wall of glass over wide steps, with the plain hall and the stage tower behind. */
function lince() {
  const s = shape(), light = shape(), o = [-836, 1592], a = Math.atan2(-8, 34), c = cos(a), d = sin(a), g = ground(-818, 1586), P = (u, v, h) => [o[0] + u * c - v * d, g + h, -(o[1] + u * d + v * c)], RED = "paint #c2472c", EDGE = "paint #dd8a62", CREAM = "paint #cbbfa8", DARK = "metal #4b3532", W = 34.9;
  for (const t of [s, light]) {
    block(t, CREAM, P, 1.2, 7, W - 1.2, 41, -0.5, 14.6); block(t, "paint #a7523c", P, 6, 25, W - 5, 39, 14.6, 21.5); block(t, "concrete #cfc8bb", P, 5.6, 24.6, W - 4.6, 39.4, 21.5, 22);
    // The frame leans: its front edge stands farther out at the top, and its right side leans outward.
    const L = (h) => -1.2 + (h - 14) * 0, R = (h) => W + 0.6 + h * 0.13, F = (h) => -1 - h * 0.12, top = [14.4, 17.6], N = 1.7, V = (u, v, h) => P(u, v, h), solid = (m, q) => { const mid = q.flat().reduce((x, p) => x.map((e, i) => e + p[i] / 8), [0, 0, 0]), [A, B] = q; away(t, m, mid, ...A); away(t, m, mid, ...B); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; away(t, m, mid, A[i], A[j], B[j], B[i]); } };
    solid(RED, [[V(L(0), F(0), -0.4), V(L(0) + N, F(0), -0.4), V(L(0) + N, 9, -0.4), V(L(0), 9, -0.4)], [V(L(14), F(14.4), top[0]), V(L(14) + N, F(14.4), top[0]), V(L(14) + N, 9, top[0]), V(L(14), 9, top[0])]]);
    solid(RED, [[V(R(0) - N, F(0), -0.4), V(R(0), F(0), -0.4), V(R(0), 9, -0.4), V(R(0) - N, 9, -0.4)], [V(R(17) - N, F(17.6), top[1]), V(R(17), F(17.6), top[1]), V(R(17), 9, top[1]), V(R(17) - N, 9, top[1])]]);
    solid(RED, [[V(L(14), F(14.4), top[0] - 1.4), V(R(17), F(17.6), top[1] - 1.4), V(R(17), 9, top[1] - 1.4), V(L(14), 9, top[0] - 1.4)], [V(L(14), F(14.4), top[0]), V(R(17), F(17.6), top[1]), V(R(17), 9, top[1]), V(L(14), 9, top[0])]]);
    t.bar(EDGE, V(L(14), F(14.4) - 0.1, top[0] - 0.7), V(R(17), F(17.6) - 0.1, top[1] - 0.7), 0.3, 1.5); t.bar(EDGE, V(L(0) + N / 2, F(0) - 0.1, 0), V(L(14) + N / 2, F(14.4) - 0.1, top[0] - 1), 1.75, 0.3); t.bar(EDGE, V(R(0) - N / 2, F(0) - 0.1, 0), V(R(17) - N / 2, F(17.6) - 0.1, top[1] - 1), 1.75, 0.3);
    // Dark metal above, glass below.
    const hi = (u) => lerp([top[0] - 1.4], [top[1] - 1.4], (u + 1) / (W + 3))[0]; away(t, DARK, P(W / 2, 12, 12), P(0.4, 3.4, 9.6), P(W + 1.2, 3.4, 9.6), P(W + 1.9, 3.4, hi(W + 1.9)), P(0.4, 3.4, hi(0.4))); block(t, "glass #b9ab6a", P, 0.5, 3.6, W + 0.4, 3.8, 1.5, 9.7); block(t, CREAM, P, 0.5, 5.6, W, 7.2, -0.4, 13);
    for (let k = 0; k < (t === s ? 9 : 3); k++) { const n = t === s ? 9 : 3, h = 1.5 * (1 - k / n); block(t, k % 2 ? "stone #b9a596" : "stone #c8b5a6", P, -3, -4 - ((k + 1) * 5.4) / n, W * 0.72, 3.8, -0.4 - k * 0.002, h); }
    block(t, "stone #c4b2a4", P, -1, -3.8, W + 1, 3.8, -0.4, 1.49); block(t, "paint #d9d2c5", P, W * 0.74, -6, W + 3, -5.4, -0.3, 1.9);
  }
  for (let u = 0.5; u <= W + 0.5; u += 2.3) s.bar("metal #8c8b84", P(u, 3.5, 1.5), P(u, 3.5, 9.7), 0.1, 0.22); for (const h of [3.6, 5.7, 7.8]) s.bar("metal #8c8b84", P(0.5, 3.5, h), P(W + 0.4, 3.5, h), 0.14, 0.1);
  for (const u of [11.6, 23.2]) s.bar("metal #3a3634", P(u, 3.3, 1.5), P(u, 3.3, 9.7), 0.3); for (let k = 1; k < 6; k++) s.bar("metal #6b504a", P(0.6 + 0.02 * k, 3.3, 9.6 + k * 0.9), P(W + 1, 3.3, 9.6 + k * 1.15), 0.05); for (const u of [9, 17.4, 25.8]) s.bar("metal #30363a", P(u, 3.4, 2.7), P(u + 1.8, 3.4, 2.7), 0.12, 2.4);
  // The square before it, in large plates of warm stone.
  const flat = (u, v) => { const [x, , z] = P(u, v, 0); return [x, -z]; }; for (const t of [s, light]) pave(t, ccw([flat(-6, -9), flat(W + 6, -9), flat(W + 6, -31), flat(-6, -31)]), "stone #c79d7c", 0.07); for (let u = -6; u <= W + 6; u += 5.85) pave(s, ccw(strip(flat(u, -9), flat(u, -31), 0.09)), "stone #8f6f59", 0.09); for (let v = -9; v >= -31; v -= 5.5) pave(s, ccw(strip(flat(-6, v), flat(W + 6, v), 0.09)), "stone #8f6f59", 0.09);
  return { s, light, at: [-815, 1600] };
}
function uadeo() {
  const s = shape(), light = shape(); layCampus(s, light, "uadeo"); fieldsOf(s, light, "uadeo"); oval(s, light, [-764, 1296], 112.4, 46, 32, 10.4, 8);
  const d = openRing(CAMPUS.uadeo.fields.w660632353.ring.map(xy)); for (let i = 6; i < d.length - 1; i++) wallAlong([s, light], d[i], d[i + 1], "metal #7d8a80", 2);
  for (const q of [[-812, 1525], [-818, 1536], [-790, 1572], [-784, 1545], [-776, 1532], [-846, 1540], [-850, 1555]]) clipped(s, light, q, 2.3); for (const q of [[-845, 1572], [-838, 1566], [-805, 1560]]) palmTuft(s, (u, v, h) => up3([q[0] + u, q[1] + v], h), 0, 0);
  return { s, light, at: [-765, 1380] };
}
function tec() {
  const s = shape(), light = shape(); layCampus(s, light, "tec", { walk: "stone #c9b6a2", half: 2 }); fieldsOf(s, light, "tec");
  // The straight car park between the map's three aisles, and the paved walk to the student center.
  const lot = [[166, 205], [178, 184], [230, 72], [290, 92], [252, 170], [262, 190]], c = CAMPUS.tec, ways = c.service.map((l) => l.map(xy)).filter((l) => holds(midOf(l), lot)), o = carPark({ lot: lot.map(back), ways: ways.map((l) => ({ aisle: true, line: l.map(back) })), building: Object.values(c.buildings)[2].ring }, { cars: 0.45 }); merge(s, o.s); merge(light, o.light);
  for (const line of [[[212, 236], [204, 420], [193, 424]], [[204, 360], [300, 340], [382, 262]], [[300, 340], [330, 400]]]) { const r = pathway([s, light], line, 2.2, "stone #c9b6a2", 0.1, "concrete #d8d0c4"); for (let t = 8; t < r.l - 4; t += 26) { globe(s, light, r.at(t, 3)); if (t + 12 < r.l) bench(s, r.at(t + 10, -3.2), [r.at(t + 11, 0)[0] - r.at(t + 10, 0)[0], r.at(t + 11, 0)[1] - r.at(t + 10, 0)[1]], "concrete #b9b2a6"); } }
  for (const f of Object.values(c.fields)) if (f.kind === "baseball") { const r = openRing(f.ring.map(xy)), m = midOf(r); if (r.length > 8) for (const k of [2, Math.floor(r.length / 2)]) mast(s, light, r[k], m, 16, "metal #a8acae"); }
  return { s, light, at: [330, 290] };
}
function itc() {
  const s = shape(), light = shape(); layCampus(s, light, "itc"); fieldsOf(s, light, "itc");
  // Covered walks between the rows of halls, as straight as the halls stand.
  for (const line of [[[2704, -1112], [2694, -1262]], [[2694, -1190], [2790, -1207]], [[2790, -1207], [2826, -1213]], [[2760, -1160], [2822, -1170]], [[2694, -1262], [2782, -1278]]]) { const r = pathway([s, light], line, 1.6, "concrete #bdb5a8", 0.1); for (const e of [-1, 1]) for (let t = 1; t < r.l; t += 5) s.bar("metal #8f979b", up3(r.at(t, e * 1.4)), up3(r.at(t, e * 1.4), 2.6), 0.12); for (const t of [s, light]) for (let k = 0; k + 1 < r.l / 15; k++) { const a = r.at(k * 15), b = r.at(min(r.l, k * 15 + 15)); t.bar("paint #d9d5ca", up3(a, 2.72), up3(b, 2.72), 3.3, 0.16); } }
  return { s, light, at: [2740, -1290] };
}
function usePark() { const s = shape(), light = shape(); layCampus(s, light, "use", { walk: "stone #c9bfae", half: 2 }); return { s, light, at: [-2020, -1100] }; }

/** The botanical garden: dark paths, a round island with a yellow pergola, the grassy mound under a white disc, a red wooden gate between bamboo, and the car park. */
function garden() {
  const s = shape(), light = shape(), both = [s, light], c = CAMPUS.jardin, inside = (q) => midOf(q)[0] < 4090 && midOf(q)[0] > 3700;
  for (const line of c.paths) { const q = line.map(xy); if (!inside(q)) continue; const ring = len(q[0], q.at(-1)) < 1, r = pathway(both, q, ring ? 2.6 : 2.2, "concrete #57565a", 0.09, "concrete #a9a49a"); if (!ring) for (let t = 14, k = 0; t < r.l - 5; t += 38, k++) { parkLamp(s, r.at(t, (k % 2 ? 1 : -1) * 3), r.at(t)); if (k % 2 && t + 10 < r.l) bench(s, r.at(t + 8, 3.4), [r.at(t + 9)[0] - r.at(t + 8)[0], r.at(t + 9)[1] - r.at(t + 8)[1]], "concrete #b9b2a6"); } }
  for (const line of c.service) { const q = line.map(xy); if (midOf(q)[1] < 2820 && inside(q)) pathway(both, q, 2.8, "concrete #6b6b6f", 0.06); }
  for (const ring of Object.values(c.parking)) { const lot = ring.map(xy), ways = c.service.map((l) => l.map(xy)).filter((l) => l.some((p) => holds(p, lot))), o = carPark({ lot: ring, ways: ways.map((l) => ({ aisle: true, line: l.map(back) })), building: [[3700, 2900], [3701, 2900], [3701, 2901]].map(back) }, { cars: 0.35, trees: 12 }); merge(s, o.s); merge(light, o.light); }
  const circle = ([x, y], r, n = 28) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);
  // The island inside the northern circle of the path: a strip of grass around pale ground, and a pergola of yellow slats that bends along it.
  { const C = [3908, 2731]; for (const t of both) { pave(t, circle(C, 7.2), "plain #679a42", 0.12); pave(t, circle(C, 6), "stone #d2c8b8", 0.15); } const at = (r, i, h) => { const w = -0.3 + (i / 26) * 1.35 * PI; return up3([C[0] + r * cos(w), C[1] + r * sin(w)], h); };
    for (let i = 0; i < 26; i++) { for (const r of [2.6, 5.4]) for (const t of both) if (t === s || i % 5 === 0) t.bar("paint #d9a13a", at(r, i, 2.75), at(r, t === s ? i + 1 : min(26, i + 5), 2.75), 0.12, 0.2); s.bar("paint #e0ab43", at(2.1, i, 2.92), at(5.9, i, 2.92), 0.16, 0.12); s.bar("paint #e0ab43", at(2.1, i + 0.5, 2.92), at(5.9, i + 0.5, 2.92), 0.16, 0.12); if (i % 4 === 0) for (const r of [2.6, 5.4]) s.bar("paint #e6e4dd", at(r, i, 0), at(r, i, 2.7), 0.14); } s.bar("dull #7a6651", up3([C[0] - 1, C[1] - 0.6]), up3([C[0] - 0.7, C[1] - 0.4], 3.4), 0.42); for (let k = 0; k < 9; k++) { const w = k * 0.7, p = [C[0] - 0.7 + 2.6 * cos(w), C[1] - 0.4 + 2.6 * sin(w)]; s.bar("dull #7a6651", up3([C[0] - 0.7, C[1] - 0.4], 2.6 + k * 0.1), up3(p, 5.4 + (k % 3) * 0.7), 0.14); } }
  // The mound: grass over a low cone with a leaning white doorway, and a tilted white disc with a round hole on thin posts.
  { const C = [3797, 2613], g = ground(...C); for (const t of both) { pave(t, circle(C, 13.2), "plain #6fa145", 0.07); const n = t === s ? 32 : 14; pave(t, circle(C, 11.4, n), "concrete #cbbcae", 0.1); t.skin("plain #6d9440", [[9.4, 0], [8.9, 1.2], [7.6, 2.8], [6, 4], [4.6, 4.7]].map(([r, h]) => round(r, g + h, n, C[0], -C[1]))); t.skin("concrete #d8d4c9", [[4.4, 4.6], [4.3, 5.5]].map(([r, h]) => round(r, g + h, n, C[0], -C[1])));
      const disc = (r, h) => Array.from({ length: n }, (_, i) => { const w = (i / n) * 2 * PI, x = r * 1.08 * cos(w), y = r * 0.94 * sin(w); return [C[0] + x, g + h + x * 0.05 + y * 0.03, -(C[1] + y)]; }), [a0, a1, b0, b1] = [disc(1.1, 9.5), disc(7.2, 9.7), disc(1.1, 9.1), disc(7.2, 9.5)], W = "paint #f1ede2", mid = [C[0], g + 9.4, -C[1]];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; away(t, W, [C[0], g, -C[1]], a0[i], a0[j], a1[j], a1[i]); away(t, W, [C[0], g + 40, -C[1]], b0[i], b0[j], b1[j], b1[i]); away(t, W, mid, a1[i], a1[j], b1[j], b1[i]); t.quad(W, a0[i], a0[j], b0[j], b0[i]); t.quad(W, a0[j], a0[i], b0[i], b0[j]); } }
    for (let k = 0; k < 6; k++) { const w = (k / 6) * 2 * PI + 0.4, p = [C[0] + 5.4 * cos(w), C[1] + 5.4 * sin(w)]; s.bar("paint #e9e5da", [p[0], g + 3.6, -p[1]], [p[0], g + 9.3 + (p[0] - C[0]) * 0.05, -p[1]], 0.2); }
    const D = [-0.62, -0.78], N = [0.78, -0.62], Q = (a, b, h) => [C[0] + D[0] * a + N[0] * b, g + h, -(C[1] + D[1] * a + N[1] * b)]; s.quad("dull #2a2a28", Q(9.35, -0.75, 0), Q(9.35, 0.75, 0), Q(7.75, 0.75, 3.6), Q(7.75, -0.75, 3.6)); s.quad("dull #2a2a28", Q(9.35, 0.75, 0), Q(9.35, -0.75, 0), Q(7.75, -0.75, 3.6), Q(7.75, 0.75, 3.6)); for (const e of [-1, 1]) s.bar("paint #eae5d9", Q(9.6, e * 0.95, 0), Q(7.8, e * 0.95, 3.9), 0.4, 0.9); s.bar("paint #eae5d9", Q(7.8, -1.15, 3.85), Q(7.8, 1.15, 3.85), 0.9, 0.4); }
  // The gate of red timber on the southeastern path, and clumps of tall bamboo along it.
  { const r = track([[4040, 2680], [4027, 2669], [3998, 2663], [3973, 2661]]), p = r.at(26), q = r.at(27), u = [q[0] - p[0], q[1] - p[1]], v = [-u[1], u[0]], O = [p[0] + v[0] * 5.4, p[1] + v[1] * 5.4], K = (a, h, o = 0) => up3([O[0] + u[0] * a + v[0] * o, O[1] + u[1] * a + v[1] * o], h), M = "paint #a3352b"; for (const e of [-1, 1]) for (const t of both) t.bar(M, K(e * 2.7, 0), K(e * 2.1, 4.3), 0.3); for (const t of both) { t.bar(M, K(-3.1, 4.5), K(3.1, 4.5), 0.4, 0.34); t.bar(M, K(-2.4, 3.6), K(2.4, 3.6), 0.2, 0.26); } for (const e of [-1, 1]) for (let k = 0; k < 9; k++) s.bar("dull #7c6a4b", K(e * (3 + k * 0.5), 0, 0.8), K(e * (3 + k * 0.5), 2.1, 0.8), 0.42, 0.08);
    let n = 0; for (let t = 4; t < r.l; t += 5.2) for (const e of [-1, 1]) { const c0 = r.at(t, e * 6.6); if (e > 0 && Math.abs(t - 26) < 5) continue; for (let k = 0; k < 11; k++) { const w = k * 2.4 + n, b = [c0[0] + cos(w) * 0.8, c0[1] + sin(w) * 0.8], h = 9 + ((k * 7 + n) % 5), top = [c0[0] + cos(w) * (2.2 + (k % 3) * 0.5), c0[1] + sin(w) * (2.2 + (k % 3) * 0.5)]; s.bar(k % 2 ? "dull #64793a" : "dull #788a48", up3(b), up3(top, h), 0.12); for (let j = 0; j < 7; j++) { const m = lerp(up3(b), up3(top, h), 0.42 + j * 0.095), z = j * 2.1 + k, l = 1.1; for (const y of [0, 1]) { const a = [m[0] + cos(z) * l, m[1] - 0.35, m[2] + sin(z) * l], d = [m[0] + cos(z + 0.7) * l * 0.6, m[1] + 0.35, m[2] + sin(z + 0.7) * l * 0.6]; y ? s.tri("dull #4f7030", m, a, d) : s.tri("dull #4f7030", m, d, a); } } } light.skin("dull #587636", [round(0.9, ground(...c0), 5, c0[0], -c0[1]), round(2.2, ground(...c0) + 7, 5, c0[0], -c0[1]), round(2.6, ground(...c0) + 11, 5, c0[0], -c0[1])], { base: true }); n++; } }
  return { s, light, at: [3890, 2680] };
}

/** The grounds of the state palace: its lawns and walks as the map has them, wide steps to the door, and a square paved with dark plates. */
function palaceSquare() {
  const s = shape(), light = shape(), both = [s, light], f = turned([24.798029, -107.408436], 45.3), flat = (u, v) => f.flat([u, v]), box = (u0, v0, u1, v1) => ccw([flat(u0, v0), flat(u1, v0), flat(u1, v1), flat(u0, v1)]), M = 3.5, { gardens, walks, areas } = CAMPUS.palacio;
  for (const ring of gardens) { const r = ccw(openRing(ring.map(xy))); for (const t of both) pave(t, r, "plain #5c8a3f", 0.07); r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = max(1, Math.round(len(p, q) / 9)); for (let k = 0; k < n; k++) s.bar("concrete #d4cfc4", up3(lerp(p, q, k / n), 0.1), up3(lerp(p, q, (k + 1) / n), 0.1), 0.25, 0.22); }); }
  for (const line of walks) { const q = line.map(xy); if (q.length > 1 && !holds(midOf(q), box(-50, -52, 90, 66))) pathway(both, q, 2, "concrete #bcb3a5", 0.09); }
  const square = ccw(openRing(areas[0].map(xy))); for (const t of both) pave(t, square, "concrete #cbc6bb", 0.11);
  for (let u = 91; u < 165; u += 4.1) for (let v = -40; v < 46; v += 5.2) { const r = box(u, v, u + 3.2, v + 4.4); if (r.every((p) => holds(p, square))) for (const t of both) pave(t, r, "concrete #6e6f73", 0.14); }
  // The walk between the steps and the square, with low walls, lamps and clipped trees beside it.
  for (const t of both) pave(t, box(79, M - 15.5, 90.5, M + 15.5), "stone #cdbfae", 0.12); for (let u = 80; u < 90; u += 3) pave(s, box(u, M - 15.5, u + 0.12, M + 15.5), "stone #a5937f", 0.14);
  for (const e of [-1, 1]) { wallAlong(both, flat(67, M + e * 16.2), flat(88, M + e * 16.2), "stone #d3c6b4", 1, 0.5); for (const u of [72, 86]) { const p = flat(u, M + e * 18.4); s.bar("paint #dfe3e0", up3(p), up3(p, 8), 0.16); s.bar("lamp #fff3da", up3(p, 7.9), up3(flat(u, M + e * 16.4), 8.1), 0.34, 0.12); } }
  for (const [u0, u1, v] of [[14, 76, 86], [14, 76, -72], [12, 78, -84], [94, 113, 60]]) for (let u = u0; u <= u1; u += 7) clipped(s, light, flat(u, v), 1.4);
  const pole = flat(128, M + 24); for (const t of both) t.bar("metal #d9dbdb", up3(pole), up3(pole, 24), 0.2);
  return { s, light, at: flat(105, M) };
}
/** The garden before the city hall: two round fountains among clipped hedges, a low white fence with round tops, a brick walk to the door and old street lamps. The north side is a paved walk under royal palms. */
function cityHallGarden() {
  const s = shape(), light = shape(), both = [s, light], f = turned([24.807015, -107.393839], 1.6), flat = (u, v) => f.flat([u, v]), box = (u0, v0, u1, v1) => ccw([flat(u0, v0), flat(u1, v0), flat(u1, v1), flat(u0, v1)]), M = -5, BRICK = "stone #b88d7c", W = "paint #f2f1ec", ring = (u, v, r, n = 24) => Array.from({ length: n }, (_, i) => flat(u + r * cos((i / n) * 2 * PI), v + r * sin((i / n) * 2 * PI)));
  for (const t of both) { pave(t, box(-49.5, -30, -29.6, 21), BRICK, 0.08); pave(t, box(-49.5, 21, 46, 41.5), BRICK, 0.08); }
  for (let u = -49; u < 46; u += 2.4) pave(s, box(u, u < -30 ? -30 : 21, u + 0.07, 41.5), "stone #96705f", 0.1); for (let v = 21; v < 41; v += 2.4) pave(s, box(-49.5, v, 46, v + 0.07), "stone #96705f", 0.1); for (let v = -29; v < 21; v += 2.4) pave(s, box(-49.5, v, -29.6, v + 0.07), "stone #96705f", 0.1);
  for (const [v0, v1] of [[-28, M - 3.4], [M + 3.4, 18.6]]) {
    const m = (v0 + v1) / 2, plotAt = [[-46.5, v0], [-33.4, v0], [-33.4, v1], [-46.5, v1]]; for (const t of both) { pave(t, ccw(plotAt.map((q) => flat(...q))), "plain #5f9a3d", 0.13); pave(t, ring(-40, m, 4.3), "stone #d9d2c6", 0.16); }
    // A basin of turquoise water with a small jet, inside a ring of hedge.
    for (const t of both) { const n = t === s ? 24 : 10, g = ground(...flat(-40, m)), at = (r, h) => ring(-40, m, r, n).map(([x, y]) => [x, g + h, -y]); t.skin("stone #e4e0d6", [at(3, 0), at(3, 0.75)], { cap: false }); t.skin("stone #e4e0d6", [at(3, 0.75), at(2.65, 0.76)], { cap: false }); lid(t, "paint #3bbdb4", ccw(ring(-40, m, 2.7, n)), g + 0.6); t.skin("dull #47702f", [at(4.3, 0.1), at(4.3, 0.85), at(3.7, 0.86)], { cap: false }); t.skin("stone #dcd7cb", [at(0.35, 0.5), at(0.25, 1.5), at(0.9, 1.75)]); }
    for (let k = 0; k < 10; k++) { const [a, b] = flat(-40, m), w = (k / 10) * 2 * PI, g = ground(a, b); s.bar("glass #cfe6ea", [a, g + 1.8, -b], [a + 0.5 * cos(w), g + 2.7, -(b + 0.5 * sin(w))], 0.05); s.bar("glass #cfe6ea", [a + 0.5 * cos(w), g + 2.7, -(b + 0.5 * sin(w))], [a + 1.2 * cos(w), g + 0.7, -(b + 1.2 * sin(w))], 0.05); }
    // The low fence: thin bars that bend over in pairs.
    plotAt.forEach((p, i) => { const q = plotAt[(i + 1) % 4], a = flat(...p), b = flat(...q), n = Math.round(len(a, b) / 0.42); for (const h of [0.25, 0.7]) s.bar(W, up3(a, h), up3(b, h), 0.05); wallAlong([light], a, b, W, 0.9, 0.05); for (let k = 0; k < n; k++) { const c = lerp(a, b, k / n), d = lerp(a, b, (k + 1) / n), e = lerp(c, d, 0.5); s.bar(W, up3(c, 0.1), up3(c, 0.85), 0.045); s.bar(W, up3(c, 0.85), up3(e, 1.02), 0.045); s.bar(W, up3(e, 1.02), up3(d, 0.85), 0.045); } });
    for (const [u, v] of [[-44.6, v0 + 2], [-35.4, v0 + 2], [-44.6, v1 - 2], [-35.4, v1 - 2]]) palmTuft(s, (x, y, h) => { const [a, b] = flat(u + x, v + y); return up3([a, b], h + 0.1); }, 0, 0);
    for (const v of [v0 + 1, v1 - 1]) { const p = flat(-47.6, v); s.bar("metal #e6e6e2", up3(p), up3(p, 3.4), 0.14); s.skin("lamp #fff1cf", [[0.12, 3.4], [0.26, 3.55], [0.3, 4.05], [0.08, 4.3]].map(([r, h]) => round(r, ground(...p) + h, 6, p[0], -p[1])), { base: true }); }
  }
  // Round planters under the palms of the north side, benches between them, and a bare flagpole at the corner.
  for (let u = -44; u < 44; u += 11) for (const v of [26, 36]) { const p = flat(u, v); for (const t of both) { const at = (r, h) => ring(u, v, r, t === s ? 14 : 7).map(([x, y]) => [x, ground(...p) + h, -y]); t.skin("stone #d9d2c6", [at(1.3, 0), at(1.3, 0.5)], { cap: false }); lid(t, "plain #55803a", ccw(ring(u, v, 1.3, t === s ? 14 : 7)), ground(...p) + 0.45); } if (v === 26) bench(s, flat(u + 5.5, v), [f.flat([1, 0])[0] - f.flat([0, 0])[0], f.flat([1, 0])[1] - f.flat([0, 0])[1]]); }
  const pole = flat(-47.4, 25); for (const t of both) t.bar("metal #d9dbdb", up3(pole), up3(pole, 21), 0.2);
  return { s, light, at: flat(-10, 8) };
}

// ---------------------------------------------------------------- Supermarkets
/** Every Walmart, Soriana and Ley: outlines, car parks and aisles from OpenStreetMap or Overture Maps, heights from the satellites, and the side with the car park as the front. */
const STORES = JSON.parse(readFileSync(new URL("./culiacan-stores.json", import.meta.url), "utf8"));
const CHAIN = {
  walmart: { wall: "paint #cfb08a", low: "paint #a98c6b", band: "paint #56799a", porch: "paint #d8bd99", rim: "paint #e4d3b8", shade: ["paint #b8473d", "paint #35598c"] },
  sams: { wall: "paint #d9dad6", low: "paint #a9adad", band: "paint #2f5f93", porch: "paint #e9e9e4", rim: "paint #6f9a4c", shade: ["metal #c3c7c7", "metal #c3c7c7"] },
  soriana: { wall: "paint #e2d6bd", low: "paint #b3a184", band: "paint #b7b8b6", porch: "paint #ece6d8", rim: "paint #bf4a3d", shade: ["metal #c9cac5", "metal #c9cac5"] },
  homedepot: { wall: "paint #d9cfbd", low: "paint #a99f8f", band: "paint #d9712a", porch: "paint #d9712a", rim: "paint #e9e2d4", shade: ["metal #c3c5c1", "metal #c3c5c1"] },
  cinepolis: { wall: "paint #dcdad4", low: "paint #aeb0b0", band: "paint #27457e", porch: "paint #d5d3cc", rim: "paint #f0efea", shade: ["metal #c3c5c1", "metal #c3c5c1"] },
  ley: { wall: "paint #ebe8df", low: "paint #bcb3a4", band: "paint #c0392f", porch: "paint #c0392f", rim: "paint #f3f1ea", shade: ["metal #c3c5c1", "metal #c3c5c1"] },
};
const meters = (ring) => ccw(ring.map(xy));
/** A ring's straight sides: length, direction, the way outward, and places on it as (along, outward, height). */
const sidesOf = (r) => r.map((a, i) => { const b = r[(i + 1) % r.length], l = len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]]; return { a, b, l, u, n, flat: (t, o) => [a[0] + u[0] * t + n[0] * o, a[1] + u[1] * t + n[1] * o], P: (t, o, h) => [a[0] + u[0] * t + n[0] * o, h, -(a[1] + u[1] * t + n[1] * o)] }; });
/** A roof shaped like a tent over a box: its ridge runs outward from the wall. */
function gable(t, m, P, t0, t1, o0, o1, h, up) { const c = (t0 + t1) / 2, from = P(c, (o0 + o1) / 2, h - 3), q = [P(t0, o0, h), P(t0, o1, h), P(t1, o1, h), P(t1, o0, h)], r = [P(c, o0, h + up), P(c, o1, h + up)]; away(t, m, from, q[0], q[1], r[1], r[0]); away(t, m, from, q[3], q[2], r[1], r[0]); away(t, m, from, q[1], q[2], r[1], r[1]); away(t, m, from, q[0], q[3], r[0], r[0]); }
function store(e) {
  const s = shape(), light = shape(), both = [s, light], C = CHAIN[e.brand], r = meters(e.ring), all = r.map((p) => ground(...p)), low = min(...all) - 0.6, mean = all.reduce((a, b) => a + b, 0) / all.length, sides = sidesOf(r), at = xy(e.at), f = e.front;
  const fronts = sides.filter((q) => q.l > 8 && q.n[0] * f[0] + q.n[1] * f[1] > 0.85), across = (q) => (at[0] - q.a[0]) * q.u[0] + (at[1] - q.a[1]) * q.u[1], main = [...(fronts.length ? fronts : sides)].sort((a, b) => (e.mall ? Math.abs(across(a) - a.l / 2) - a.l / 2 - Math.abs(across(b) - b.l / 2) + b.l / 2 : b.l - a.l))[0];
  const G = max(ground(...main.a), ground(...main.b), ground(...lerp(main.a, main.b, 0.5))), H = max(mean + (e.top ?? 8.5), G + 5.2, max(...all) + 3), K = min(1.2, max(0.72, (H - G) / 9.5)), ring = (h) => r.map((p) => [p[0], h, -p[1]]);
  for (const t of both) { t.skin(C.wall, [ring(low), ring(H + 0.5)], { cap: false }); lid(t, "concrete #cfccc4", r, H); for (const q of sides) if (q.l > 1.5) t.bar(C.rim, q.P(0, 0, H + 0.4), q.P(q.l, 0, H + 0.4), 0.4, 0.8); }
  for (const q of sides) {
    if (q.l < 3) continue; const g = max(ground(...q.a), ground(...q.b)), front = fronts.includes(q);
    s.quad(C.low, ...((w) => w)([q.P(0, 0.06, low), q.P(q.l, 0.06, low), q.P(q.l, 0.06, g + 1.1), q.P(0, 0.06, g + 1.1)]));
    for (let k = 1; k < q.l / 7; k++) if (H - g > 2) s.bar(C.low, q.P((k * q.l) / Math.ceil(q.l / 7), 0.04, g + 1), q.P((k * q.l) / Math.ceil(q.l / 7), 0.04, H), 0.14, 0.12);
    if (front && q !== main && q.l > 14) { // Shops beside the store: glass under a canopy, with plain panels above.
      for (const t of both) { block(t, "glass #46525a", q.P, 1, 0.05, q.l - 1, 0.14, g, g + 3.1); block(t, C.porch === C.band ? "paint #d9d4c8" : C.porch, q.P, 0.4, 0, q.l - 0.4, 2.4, g + 3.4, g + 3.9); }
      const n = Math.floor(q.l / 11), hues = ["paint #8f9fae", "paint #b88f6c", "paint #d8d3c6", "paint #7f8c7a", "paint #c7a35a"]; for (let k = 0; k < n; k++) block(s, hues[(k * 3 + e.key.length) % 5], q.P, (k + 0.12) * (q.l / n), 0.05, (k + 0.88) * (q.l / n), 0.3, g + 4.2, min(H - 0.3, g + 6)); for (let k = 0; k <= n; k++) s.bar(C.low, q.P(min(q.l - 0.5, max(0.5, (k * q.l) / n)), 2.1, g - 0.3), q.P(min(q.l - 0.5, max(0.5, (k * q.l) / n)), 2.1, g + 3.4), 0.3);
    }
    if (q.n[0] * f[0] + q.n[1] * f[1] < -0.85 && q.l > 24) for (let k = 0; k < 3; k++) { block(s, "metal #8b9092", q.P, q.l * 0.3 + k * 5.4, 0.05, q.l * 0.3 + k * 5.4 + 3.4, 0.2, g + 0.9, g + 4.3); block(s, "paint #3a3d3f", q.P, q.l * 0.3 + k * 5.4 - 0.3, 0.05, q.l * 0.3 + k * 5.4 + 3.7, 0.7, g + 0.2, g + 0.9); }
  }
  // The front: a deep porch with doors behind it, the chain's color above, and a tall porch over each way in. A mall gives the store part of its side.
  const mid = e.mall ? min(main.l - 20, max(20, across(main))) : main.l / 2, span = e.mall ? min(76, main.l - 4) : min(main.l - 2, 120), t0 = max(1, mid - span / 2), t1 = min(main.l - 1, t0 + span), P = (t, o, h) => main.P(t, o, G + h * K), w = t1 - t0, top = (H - G) / K;
  for (const t of both) {
    block(t, "glass #30383d", P, t0 + 0.6, 0.06, t1 - 0.6, 0.16, 0, 3.9); block(t, "paint #dcd7cc", P, t0, 0, t1, 3.6, 4, 4.5); block(t, C.rim, P, t0 - 0.05, 3.5, t1 + 0.05, 3.75, 3.9, 4.7);
    const a = t0 + w * (e.brand === "soriana" ? 0.3 : 0.16), b = t1 - w * (e.brand === "soriana" ? 0.3 : 0.16); if (e.brand === "ley") { block(t, C.band, P, t0, 0, t1, 0.35, top - 1.9, top + 0.9); block(t, "paint #f3f1ea", P, a + w * 0.12, 0, b - w * 0.12, 0.8, 4.6, top + 1.7); block(t, C.band, P, a + w * 0.12 - 0.3, 0, b - w * 0.12 + 0.3, 1, top + 1.5, top + 2); } else block(t, C.band, P, a, 0, b, 0.9, 4.7, top + (e.brand === "soriana" ? 2.6 : 1.5));
    if (e.brand === "sams") block(t, C.rim, P, a, 0, b, 1, 4.7, 5.3);
    const wide = min(12, max(6, w * 0.13)), ways = w < 40 ? [mid] : e.brand === "soriana" ? [t0 + w * 0.2, t0 + w * 0.8] : [t0 + w * 0.12, t0 + w * 0.88];
    for (const c of ways) { const h = min(top + 0.4, 7.6), x0 = max(t0, c - wide / 2), x1 = min(t1, c + wide / 2); for (const [q0, q1] of [[x0, x0 + 1.3], [x1 - 1.3, x1]]) block(t, C.porch, P, q0, 0, q1, 5.4, -0.4 / K, h); block(t, C.porch, P, x0, 0, x1, 5.4, 4.4, h); if (e.brand === "walmart" || e.brand === "soriana") gable(t, e.brand === "soriana" ? "metal #cfd2d1" : C.wall, P, x0 - 0.4, x1 + 0.4, 0, 5.8, h, 2.1); }
  }
  for (let t = t0 + 3; t < t1; t += 6.8) s.bar(C.low, P(t, 3.2, -0.3), P(t, 3.2, 4), 0.42); for (let t = t0 + 2; t < t1 - 1; t += 2.4) s.bar("metal #9aa2a5", P(t, 0.2, 0), P(t, 0.2, 3.9), 0.08); s.bar("metal #9aa2a5", P(t0 + 0.6, 0.2, 2.6), P(t1 - 0.6, 0.2, 2.6), 0.08);
  for (let t = t0 + w * 0.3; t < t0 + w * 0.7; t += 0.95) s.bar("metal #8f979a", P(t, 2.2, 0.55), P(t + 0.4, 2.2, 0.55), 0.5, 0.7); // Rows of trolleys.
  // The roof: skylights in rows, and machines.
  { const U = main.u, N = [-main.n[0], -main.n[1]], inner = (p) => [[4, 0], [-4, 0], [0, 4], [0, -4]].every(([x, y]) => holds([p[0] + x, p[1] + y], r)); let n = 0; const big = Math.sqrt(area(r)) / 7, gap = max(9, big); for (let v = 8; v < 260; v += gap) for (let t = -120; t < main.l + 120; t += gap) { const p = [main.a[0] + U[0] * t + N[0] * v, main.a[1] + U[1] * t + N[1] * v]; if (!inner(p)) continue; n++; const Q = (a, b, h) => [p[0] + U[0] * a + N[0] * b, H + h, -(p[1] + U[1] * a + N[1] * b)]; if (n % 3) block(s, "paint #eef2f2", Q, -1.6, -0.7, 1.6, 0.7, 0.02, 0.35); else { block(s, "metal #a9aeb0", Q, -1.5, -1.1, 1.5, 1.1, 0.02, 1.5); block(s, "metal #5c6163", Q, -0.6, -0.6, 0.6, 0.6, 1.5, 1.62); } } }
  return { s, light, at: midOf(r) };
}
/** A store's car park with the flat shades the satellites show over its bays. */
function storeLot(e, l) {
  const lot = openRing(l.ring), m = meters(lot), C = CHAIN[e.brand], ways = l.ways.length ? l.ways : aisles(m).map((q) => q.map(back)), o = carPark({ lot, ways: ways.map((line) => ({ aisle: true, line })), building: e.ring }, { cars: 0.45, trees: 12, solid: l.solid });
  l.shades.forEach((ring, k) => { const q = meters(ring), g = max(...q.map((p) => ground(...p))), long = sidesOf(q).sort((a, b) => b.l - a.l)[0], at = (h) => q.map((p) => [p[0], g + h, -p[1]]); for (const t of [o.s, o.light]) t.skin(C.shade[k % 2], [at(3), at(3.14)], { base: true }); const deep = area(q) / long.l; for (let t = 1; t < long.l; t += 7.5) for (const v of [-0.6, -deep + 0.6]) { const p = long.flat(t, v); if (holds(p, q)) o.s.bar("metal #8d9294", up3(p), [p[0], g + 3, -p[1]], 0.16); } });
  return { ...o, at: midOf(m) };
}

// ---------------------------------------------------------------- Hotel San Luis, Galerías San Miguel and the front of the Tecnológico
const HOTEL = "paint #d9a565", HOTEL2 = "paint #cf9658", SMOKED = "glass #3b3230", FRAMES = "metal #8a6038";
/** The hotel on the hill's slope: a tower with bands of dark glass and slanted bays, the low house at its foot, and the long wing above the pool, which ends in a hanging box of glass. */
function hillHotel() {
  const s = shape(), light = shape(), both = [s, light];
  const A = [3145.6, -918], U = [0.2234, -0.9747], V = [0.9747, 0.2234], F = (u, v) => [A[0] + U[0] * u + V[0] * v, A[1] + U[1] * u + V[1] * v], P = (u, v, h) => { const p = F(u, v); return [p[0], h, -p[1]]; }, g = ground(...F(-3, 6)), roof = g + 25;
  for (const t of both) {
    // The tower: seven floors, dark bands between pale ones, a blue metal roof, and the shaft of the stairs.
    block(t, HOTEL2, P, 0, 0, 45, 12.4, g - 4, roof); block(t, "metal #41607c", P, 0.6, 0.6, 44.4, 11.8, roof, roof + 0.25); block(t, HOTEL, P, 31, 12.2, 45, 17.8, g - 2, roof + 3.4); block(t, "concrete #b9b2a6", P, 31.4, 12.6, 44.6, 17.4, roof + 3.4, roof + 3.5);
    for (let k = 0; k < 6; k++) { const h = g + 6.4 + k * 3.1; block(t, SMOKED, P, -0.12, 0.7, 0.1, 11.8, h, h + 1.55); block(t, SMOKED, P, 1, 12.3, 30.4, 12.55, h, h + 1.55); }
    block(t, HOTEL, P, -0.35, -0.2, 0.3, 12.6, roof - 1.6, roof + 0.7);
    // Eight slanted bays along the western side.
    for (let k = 0; k < 8; k++) { const u = 3 + k * 5.1, from = P(u + 2.5, 2, g + 12), q = [[u, 0], [u + 4.4, 0], [u + 0.5, -1.9]], a = q.map(([x, v]) => P(x, v, g + 5.4)), b = q.map(([x, v]) => P(x, v, roof - 0.4)); for (const [i, j] of [[0, 2], [2, 1]]) away(t, i ? HOTEL : SMOKED, from, a[i], a[j], b[j], b[i]); t.tri("metal #41607c", ...((n) => (n[1] > 0 ? b : [b[0], b[2], b[1]]))(cross(sub(b[1], b[0]), sub(b[2], b[0])))); }
    // The low house in front and beside it, with the door, the way down for cars and steps from the pavement.
    block(t, HOTEL, P, -4.5, -11, 26, 12.6, g - 3, g + 5.2); block(t, "concrete #a39c90", P, -4.2, -10.7, 25.7, 0, g + 5.2, g + 5.3); block(t, "glass #ffd9a0", P, -4.7, 7.2, -4.4, 11.8, g, g + 3.4); block(t, "dull #2f2a27", P, -4.72, 0.4, -4.4, 6.2, g - 0.4, g + 3); block(t, "glass #4a3d35", P, -4.7, -9.5, -4.4, -1.2, g + 0.6, g + 3.6); block(t, HOTEL2, P, -6.4, 6.8, -4.5, 12.4, g + 3.6, g + 4.2);
  }
  for (let k = 0; k < 5; k++) block(s, "stone #cfc6b6", P, -8.6 + k * 0.45, 6.6, -4.5, 12.4, g - 0.5, g - 0.35 + k * 0.14); for (let k = 0; k < 6; k++) for (let v = 2.2; v < 11.6; v += 1.9) s.bar(FRAMES, P(-0.16, v, g + 6.4 + k * 3.1), P(-0.16, v, g + 7.95 + k * 3.1), 0.07); for (let k = 0; k < 6; k++) for (let u = 2.6; u < 30; u += 2.4) s.bar(FRAMES, P(u, 12.6, g + 6.4 + k * 3.1), P(u, 12.6, g + 7.95 + k * 3.1), 0.07); for (let u = 4; u < 44; u += 5.4) block(s, "metal #b9bdbe", P, u, 9.4, u + 1.8, 11, roof + 0.25, roof + 1.4);
  // The upper wing, from the glass box beside the stairs to its eastern end.
  const W0 = [3143, -999], w = turned(back(W0), 0), Q = (x, y, h) => [x, h, -y], top = 88.4, box = (t, m, ring, h0, h1) => { const c = ccw(ring); t.skin(m, [h0, h1].map((h) => c.map((p) => Q(...p, h))), { base: h0 > 80 }); }; void w;
  const glass = [[3142.5, -999], [3157, -999], [3157, -979.5], [3142.5, -979.5]], wing = [[3157, -988.8], [3178.6, -985.3], [3201.4, -976.3], [3196.3, -963.2], [3158.9, -974.5], [3157, -975.5]], deck = [[3141.5, -979.5], [3158.5, -979.5], [3158.5, -963.5], [3150, -960.5], [3141.5, -963.5]], D = 78.6;
  for (const t of both) {
    box(t, HOTEL2, wing, 70, top - 0.6); box(t, HOTEL, grown(wing, 0.35), top - 2, top); lid(t, "concrete #b3aca0", ccw(grown(wing, 0.35)), top + 0.01);
    box(t, "dull #4c423c", grown(glass, -1.6), 74, 82.1); box(t, SMOKED, glass, 81.9, 86.5); box(t, HOTEL, grown(glass, 0.5), 86.5, top + 0.5); lid(t, "concrete #a9a298", ccw(grown(glass, 0.5)), top + 0.51); box(t, HOTEL2, [[3142.5, -1011], [3150, -1011], [3150, -999], [3142.5, -999]], 78, 87);
    box(t, HOTEL2, deck, 70, D + 0.5); lid(t, "stone #d8c9ae", ccw(grown(deck, -0.5)), D + 0.52); lid(t, "paint #2a9fc4", ccw(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * PI; return [3150.4 + 5.6 * cos(a) + 0.9 * sin(2 * a), -972.4 + 3.3 * sin(a)]; })), D + 0.6);
  }
  for (const q of sidesOf(ccw(glass))) { const P2 = (t, o, h) => q.P(t, o, h); for (let t = 0; t <= q.l + 0.01; t += q.l / Math.round(q.l / 1.8)) s.bar(FRAMES, P2(t, 0.08, 81.9), P2(t, 0.08, 86.5), 0.1); for (const h of [81.95, 83.4, 84.4, 85.4]) s.bar(FRAMES, P2(0, 0.08, h), P2(q.l, 0.08, h), h < 82 ? 0.35 : 0.09); for (let t = 0.4; t < q.l; t += (q.l - 0.8) / 3) s.bar(HOTEL2, P2(t, -0.5, 74), P2(t, -0.5, 82), 0.7); }
  for (const q of sidesOf(ccw(wing))) if (q.l > 12) for (const t of both) for (const h of [76.4, 79.6, 82.8]) for (let x = 1.2; x < q.l - 2.6; x += 4) if (ground(...q.flat(x + 1.4, 0.4)) < h + 0.3) block(t, SMOKED, q.P, x, 0.02, x + 2.9, 0.14, h, h + 1.6);
  for (const q of sidesOf(ccw(deck))) if (q.l > 5 && q.n[1] > -0.5) { block(s, "dull #55803a", q.P, 0.3, -0.7, q.l - 0.3, -0.1, D + 0.5, D + 1.2); for (let x = 1; x < q.l - 2; x += 3.2) block(s, SMOKED, q.P, x, 0.02, x + 2.2, 0.12, D - 2.6, D - 1); }
  for (const [x, y] of [[3145, -966.4], [3154.6, -966.2]]) { for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]]) s.bar("dull #3d2f29", [x + a, D + 0.5, -(y + b)], [x + a, D + 2.8, -(y + b)], 0.1); const c = [x, D + 3.9, -y], e = [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]].map(([a, b]) => [x + a, D + 2.7, -(y + b)]); for (let i = 0; i < 4; i++) away(s, "dull #55392f", [x, D + 1, -y], e[i], e[(i + 1) % 4], c, c); }
  for (const [x, y] of [[3164, -980], [3172, -977.5], [3181, -975.5], [3149, -990], [3153, -985]]) s.box("metal #b5babb", x, -y, 2, 1.6, top + (x < 3157 ? 0.5 : 0), top + 1.8);
  return { s, light, at: [3160, -958] };
}
/** The hill below La Lomita: the stone wall around the terrace with its row of warm lamps, a parapet, steps with landings at the street, lamp posts beside the stairs, white tents, and the fence along the avenue. */
function lomitaHill() {
  const s = shape(), light = shape(), both = [s, light], STONE = ["stone #8d7a69", "stone #7e6c5d", "stone #998675"], IRON = "metal #2e3033", CAP = "stone #cfc4b2";
  const rim = [[3131, -1010], [3096.2, -1014.2], [3092, -1032.7], [3089.4, -1079.6], [3118, -1078.6]], out = (i, a, b) => { const l = len(a, b); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  for (let i = 0; i + 1 < rim.length; i++) {
    const [a, b] = [rim[i], rim[i + 1]], l = len(a, b), m = out(i, a, b), side = holds([(a[0] + b[0]) / 2 + m[0], (a[1] + b[1]) / 2 + m[1]], rim) ? -1 : 1, n = Math.max(1, Math.round(l / 3)), o = (p, d) => [p[0] + m[0] * d * side, p[1] + m[1] * d * side];
    for (let k = 0; k < n; k++) {
      const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n), [hp, hq] = [p, q].map((v) => ground(...v) + 0.12), [P0, Q0, P1, Q1] = [o(p, 3), o(q, 3), o(p, 3.5), o(q, 3.5)], [lp, lq] = [P1, Q1].map((v) => ground(...v) - 0.6), mid = [(p[0] + q[0]) / 2, 60, -(p[1] + q[1]) / 2], X = (v, h) => [v[0], h, -v[1]];
      for (const t of both) { away(t, STONE[(k * 7 + i) % 3], mid, X(P1, lp), X(Q1, lq), X(Q1, hq + 0.7), X(P1, hp + 0.7)); const top = [X(p, hp), X(q, hq), X(Q0, hq), X(P0, hp)], c = cross(sub(top[1], top[0]), sub(top[2], top[0])); t.quad("stone #b5aca3", ...(c[1] > 0 ? top : top.reverse())); t.bar(CAP, X(o(p, 3.25), hp + 0.75), X(o(q, 3.25), hq + 0.75), 0.6, 0.25); }
      s.bar("lamp #ffd48a", X(o(lerp(p, q, 0.5), 3.56), (hp + hq) / 2 + 0.35), X(o(lerp(p, q, 0.62), 3.56), (hp + hq) / 2 + 0.35), 0.12, 0.3);
    }
  }
  // The landing at the foot of the stairs: wide steps up from the pavement, two walls and an iron gate.
  { const a = [3126.2, -922.3], d = [-0.077, 0.997], u = [0.997, 0.077], g = ground(...a), X = (p, q, h) => [a[0] + u[0] * p + d[0] * q, h, -(a[1] + u[1] * p + d[1] * q)], f = ground(a[0], a[1] + 11); for (const t of both) { for (let k = 0; k < 8; k++) block(t, k % 2 ? "stone #c6bdae" : "stone #d6cebf", X, -9 + k * 0.35, 1, 9 - k * 0.35, 10.5 - k * 1.1, min(f, g) - 1.5, f + ((g - f) * (k + 1)) / 8); for (const e of [-1, 1]) block(t, "stone #d9cfbd", X, e * 9.4 - 0.4, 0, e * 9.4 + 0.4, 10, min(f, g) - 1.5, g + 0.9); } for (let p = -8.8; p <= 8.8; p += 0.45) s.bar(IRON, X(p, 0.6, g), X(p, 0.6, g + 2.3), 0.05); for (const h of [0.3, 2.2]) s.bar(IRON, X(-9, 0.6, g + h), X(9, 0.6, g + h), 0.07); }
  const way = [[3126.2, -922.3], [3130.5, -977.8], [3132.2, -1011.2]]; for (let i = 0; i < 2; i++) { const [a, b] = [way[i], way[i + 1]], l = len(a, b), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; for (let t = 6; t < l; t += 13) for (const e of [-1, 1]) { const p = [lerp(a, b, t / l)[0] + n[0] * e * 4.6, lerp(a, b, t / l)[1] + n[1] * e * 4.6]; s.bar(IRON, up3(p, -0.2), up3(p, 4), 0.1); s.skin("lamp #fff0d0", [[0.12, 3.95], [0.24, 4.1], [0.2, 4.55], [0.05, 4.7]].map(([r, h]) => round(r, ground(...p) + h, 6, p[0], -p[1])), { base: true }); s.bar("lamp #ffd48a", up3([p[0] - n[0] * e * 1.55, p[1] - n[1] * e * 1.55], 0.5), up3([p[0] - n[0] * e * 1.52, p[1] - n[1] * e * 1.52], 0.52), 0.18, 0.12); } }
  // The iron fence on its low wall, along the avenue's bend.
  const curb = [[3115, -917], [3102, -935], [3091, -957], [3079, -978], [3070, -1000], [3063, -1022], [3062, -1040]]; for (let i = 0; i + 1 < curb.length; i++) { wallAlong(both, curb[i], curb[i + 1], "stone #9b8a78", 0.9, 0.35); const n = Math.round(len(curb[i], curb[i + 1]) / 0.55); for (let k = 0; k < n; k++) { const p = lerp(curb[i], curb[i + 1], k / n); s.bar(IRON, up3(p, 0.8), up3(p, 2.4), 0.05); } for (let k = 0; k < 4; k++) for (const h of [1, 2.3]) s.bar(IRON, up3(lerp(curb[i], curb[i + 1], k / 4), h), up3(lerp(curb[i], curb[i + 1], (k + 1) / 4), h), 0.06); }
  // White tents east of the church, where the photos show stalls.
  for (const [x, y] of [[3158, -1016], [3165, -1015]]) { const g = ground(x, y), c = [x, g + 4.4, -y], e = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => [x + a, g + 2.6, -(y + b)]); for (const t of both) for (let i = 0; i < 4; i++) { away(t, "cloth #f1efe8", [x, g, -y], e[i], e[(i + 1) % 4], c, c); away(t, "cloth #dddacf", [x, g + 9, -y], e[i], e[(i + 1) % 4], c, c); } for (const q of e) s.bar("metal #d5d7d6", [q[0], g, q[2]], q, 0.08); }
  return { s, light, at: [3115, -985] };
}
/** Galerías San Miguel: big plain boxes of pale gray and blue-gray with a rose base, small glass pyramids on the roof, a parking deck under steel shades, and two footbridges over the avenue. */
function galerias() {
  const s = shape(), light = shape(), both = [s, light], PALE = "paint #d9dbdc", BLUE = "paint #9dabb8", ROSE = "paint #cfb3a8", WHITE = "paint #ecebe7", STEEL = "metal #8fb0bd";
  const north = [[3006.3, -1361.2], [3039, -1348.6], [3034.1, -1336], [3066.6, -1325.3], [3065, -1318.3], [3075, -1384], [3062, -1402], [3027.5, -1411.5]], main = [[3065, -1318.3], [3100.3, -1302.5], [3135, -1317.4], [3148.4, -1357.6], [3156.9, -1382], [3164, -1384.5], [3178, -1412], [3075, -1384]], south = [[3075, -1384], [3178, -1412], [3191.2, -1438.8], [3137, -1473.2], [3111, -1494.9], [3096.8, -1483.7], [3072, -1435], [3062, -1402]], deck = [[3027.5, -1411.5], [3062, -1402], [3072, -1435], [3096.8, -1483.7], [3064.5, -1499.5]];
  const box = (t, m, ring, h0, h1) => { const r = ccw(ring); t.skin(m, [h0, h1].map((h) => r.map((p) => [p[0], h, -p[1]])), { cap: false }); };
  for (const [ring, top, wall] of [[north, 79.5, PALE], [main, 86, BLUE], [south, 84.5, PALE]]) {
    const r = ccw(ring), low = min(...r.map((p) => ground(...p))) - 0.8; for (const t of both) { box(t, wall, r, low, top + 0.6); lid(t, "concrete #cfcdc7", r, top); for (const q of sidesOf(r)) t.bar(WHITE, q.P(0, 0, top + 0.5), q.P(q.l, 0, top + 0.5), 0.4, 0.8); }
    for (const q of sidesOf(r)) { if (q.l < 8) continue; const g = max(ground(...q.a), ground(...q.b)), n = Math.ceil(q.l / 9); if (g + 3.6 < top) for (const t of both) { const c = [q.P(0, 0.08, low), q.P(q.l, 0.08, low), q.P(q.l, 0.08, g + 3.4), q.P(0, 0.08, g + 3.4)]; t.quad(ROSE, ...c); } for (let k = 0; k <= n; k++) s.bar("paint #b9bec2", q.P((k * q.l) / n, 0.05, g), q.P((k * q.l) / n, 0.05, top), 0.18, 0.14); if (g + 9 < top) s.bar("paint #b9bec2", q.P(0, 0.05, (g + top) / 2 + 1.5), q.P(q.l, 0.05, (g + top) / 2 + 1.5), 0.14, 0.18); }
  }
  // The way in from the avenue, all glass under a deep white frame.
  { const q = sidesOf(ccw(north)).find((e) => e.n[0] < -0.8 && e.l > 40), g = max(ground(...q.a), ground(...q.b)); if (q) for (const t of both) { block(t, WHITE, q.P, q.l * 0.3, 0, q.l * 0.7, 2.2, g - 3, g + 13); block(t, "glass #5f8796", q.P, q.l * 0.33, 2.15, q.l * 0.67, 2.35, g + 0.1, g + 11.6); block(t, WHITE, q.P, q.l * 0.27, 0, q.l * 0.73, 6, g + 4.4, g + 5.1); } if (q) for (let k = 0; k <= 9; k++) { const t = q.l * (0.33 + 0.34 * (k / 9)); s.bar("metal #dfe3e3", q.P(t, 2.4, g + 0.1), q.P(t, 2.4, g + 11.6), 0.1); } }
  for (const [x, y, h, w] of [[3100, -1345, 86, 5], [3118, -1362, 86, 4], [3088, -1362, 86, 4], [3110, -1432, 84.5, 5], [3130, -1440, 84.5, 4]]) for (const t of both) { const e = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([a, b]) => [x + a, h + 0.05, -(y + b)]), c = [x, h + w * 0.75, -y]; for (let i = 0; i < 4; i++) away(t, "glass #7ba3b5", [x, h - 3, -y], e[i], e[(i + 1) % 4], c, c); }
  for (let k = 0; k < 26; k++) { const x = 3020 + ((k * 47) % 150), y = -1335 - ((k * 31) % 135), ring = [[north, 79.5], [main, 86], [south, 84.5]].find(([r]) => [[3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => holds([x + a, y + b], ccw(r)))); if (ring) s.box("metal #b5babb", x, -y, 2.6, 2, ring[1], ring[1] + 1.6); }
  // The parking deck: a slab on the slope, with bays, cars and shades on light trusses.
  { const r = ccw(deck), D = max(...r.map((p) => ground(...p))) + 0.4, low = min(...r.map((p) => ground(...p))) - 0.8; for (const t of both) { box(t, "concrete #b8b2a7", r, low, D + 0.9); lid(t, "concrete #7b7c7e", r, D); } for (const q of sidesOf(r)) if (q.n[0] < -0.5) for (let t = 2; t < q.l - 4; t += 5.4) if (ground(...q.flat(t + 2, 0.5)) < D - 3.4) block(s, "dull #2b2d2f", q.P, t, 0.02, t + 3.8, 0.12, D - 2.6, D - 0.9);
    const u = [0.388, -0.922], v = [0.922, 0.388], o = [3033, -1412], X = (a, b, h) => [o[0] + u[0] * a + v[0] * b, D + h, -(o[1] + u[1] * a + v[1] * b)]; for (const [b0, b1, a0, a1] of [[5, 13, 6, 82], [20, 28, 8, 74]]) { for (const t of both) block(t, "metal #69757c", X, a0, b0, a1, b1, 4.6, 4.75); for (let a = a0; a < a1; a += 6.3) { for (const b of [b0 + 1, b1 - 1]) s.bar(STEEL, X(a, b, 0), X(a, b, 4.6), 0.18); s.bar(STEEL, X(a, b0, 5.7), X(a, b1, 5.7), 0.14); for (let b = b0; b < b1; b += 2) { s.bar(STEEL, X(a, b, 4.7), X(a, b + 1, 5.7), 0.08); s.bar(STEEL, X(a, b + 1, 5.7), X(a, b + 2, 4.7), 0.08); } } for (let a = a0 + 1; a < a1 - 2; a += 2.7) { s.bar("paint #eceae2", X(a, b0 + 1, 0.05), X(a, b0 + 6, 0.05), 0.1, 0.04); if ((a * 7) % 5 > 1.7) { const p = X(a + 1.35, b0 + 3.4, 0); block(s, ["paint #c9ccce", "paint #7b2f2c", "paint #2f3b4a", "paint #efefec"][Math.floor(a) % 4], (x, y, h) => [p[0] + v[0] * x + u[0] * y, p[1] + h, p[2] - v[1] * x - u[1] * y], -2.1, -0.85, 2.1, 0.85, 0.3, 0.95); block(s, "glass #2d3438", (x, y, h) => [p[0] + v[0] * x + u[0] * y, p[1] + h, p[2] - v[1] * x - u[1] * y], -1.2, -0.75, 1.1, 0.75, 0.95, 1.45); } } } }
  return { s, light, at: [3098, -1400] };
}
/** A footbridge: a deck between two parapets on round posts, and ramps or stairs down at both ends. */
function overpass(line, high) {
  const s = shape(), light = shape(), both = [s, light], q = line, n = q.length, hs = q.map((p, i) => max(ground(...p) + (i === 0 || i === n - 1 ? 0.15 : 0), high[i])), C = "concrete #c3beb3", RED = "metal #5c7f95";
  for (let i = 0; i + 1 < n; i++) { const l = len(q[i], q[i + 1]), k = Math.max(1, Math.round(l / 6)), d = [(q[i + 1][0] - q[i][0]) / l, (q[i + 1][1] - q[i][1]) / l], m = [-d[1], d[0]], X = (t, o, h) => { const p = lerp(q[i], q[i + 1], t); return [p[0] + m[0] * o, hs[i] + (hs[i + 1] - hs[i]) * t + h, -(p[1] + m[1] * o)]; }; for (const t of both) { t.bar(C, X(0, 0, -0.2), X(1, 0, -0.2), 2.3, 0.4); for (const e of [-1.1, 1.1]) t.bar(RED, X(0, e, 1.1), X(1, e, 1.1), 0.08, 0.1); } for (let j = 0; j <= l / 1.5; j++) for (const e of [-1.1, 1.1]) s.bar(RED, X((j * 1.5) / l, e, 0), X((j * 1.5) / l, e, 1.1), 0.05); void k; }
  for (let i = 1; i + 1 < n; i++) if (hs[i] - ground(...q[i]) > 2) for (const t of both) t.bar(C, up3(q[i], -0.4), [q[i][0], hs[i] - 0.3, -q[i][1]], 0.7);
  return { s, light, at: midOf(q) };
}
/** The Tecnológico toward the avenue: its fence of bars between posts, gates, two car parks, trees in rows and lamps. */
function itcFront() {
  const s = shape(), light = shape(), both = [s, light], POST = "paint #e4e0d5", BAR = "metal #51707f", LOW = "paint #c9c3b5", c = Object.values(CAMPUS.itc.buildings), lots = [
    { lot: [[2618, -1364], [2671, -1374], [2673, -1412], [2614, -1401]], ways: [[[2624, -1370], [2664, -1379]], [[2622, -1382], [2670, -1393]], [[2621, -1399], [2666, -1410]]] },
    { lot: [[2888, -1158], [2905, -1152], [2957, -1306], [2938, -1311], [2925, -1262], [2902, -1204]], ways: [[[2896, -1157], [2899, -1169], [2909, -1194], [2918, -1217], [2931, -1247], [2938, -1266], [2941, -1275], [2944, -1292], [2948, -1310]]] }];
  for (const l of lots) { const o = carPark({ lot: l.lot.map(back), ways: l.ways.map((w) => ({ aisle: true, line: w.map(back) })), building: c[0].ring }, { cars: 0.6, trees: 12, solid: c.slice(1).map((b) => b.ring) }); merge(s, o.s); merge(light, o.light); }
  const edge = [[2586, -1082], [2709, -1075], [2871, -1062], [2890, -1084], [2894, -1134], [2963, -1328], [3000, -1428], [3031, -1522], [3016, -1550], [2928, -1559]], gates = [[2880, -1072], [2966, -1300], [2700, -1076]];
  for (let i = 0; i + 1 < edge.length; i++) { const [a, b] = [edge[i], edge[i + 1]], l = len(a, b), n = Math.round(l / 3); for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n); if (gates.some((v) => len(v, lerp(p, q, 0.5)) < 6)) continue; for (const t of both) t.bar(LOW, up3(p, 0.35), up3(q, 0.35), 0.25, 0.8); s.bar(POST, up3(p, -0.2), up3(p, 2.7), 0.3); light.bar(BAR, up3(p, 2.4), up3(q, 2.4), 0.06, 0.1); for (const h of [0.95, 2.4]) s.bar(BAR, up3(p, h), up3(q, h), 0.06); for (let j = 1; j < 10; j++) s.bar(BAR, up3(lerp(p, q, j / 10), 0.75), up3(lerp(p, q, j / 10), 2.5), 0.04); } }
  for (const [v, d] of [[gates[0], [0.65, -0.76]], [gates[1], [0.336, -0.942]]]) { const X = (a, o, h) => [v[0] + d[0] * a - d[1] * o, ground(...v) + h, -(v[1] + d[1] * a + d[0] * o)]; for (const t of both) { for (const a of [-6.5, 6.5]) block(t, POST, X, a - 0.7, -0.7, a + 0.7, 0.7, -0.5, 5.4); block(t, "paint #4d7288", X, -7.6, -1.1, 7.6, 1.1, 4.6, 5.8); block(t, POST, X, -1.3, 2, 1.3, 5.4, -0.4, 2.8); block(t, "paint #4d7288", X, -1.7, 1.6, 1.7, 5.8, 2.8, 3.1); } block(s, "glass #46545c", X, -1.35, 2.5, 1.35, 4.9, 1.1, 2.2); s.bar("paint #c0392f", X(-5.6, 0.6, 1), X(-1.6, 0.6, 1), 0.1); s.bar("paint #c0392f", X(5.6, 0.6, 1), X(1.6, 0.6, 1), 0.1); }
  for (let i = 4; i < 7; i++) { const [a, b] = [edge[i], edge[i + 1]], l = len(a, b), m = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; for (let t = 5; t < l; t += 15) { const p = lerp(a, b, t / l); if (!gates.some((v) => len(v, p) < 12)) clipped(s, light, [p[0] + m[0] * 3.2, p[1] + m[1] * 3.2], 1.9); } }
  return { s, light, at: [2850, -1310] };
}

// ---------------------------------------------------------------- The three river boulevards, the theater, two malls and the hospital
const MALECON = JSON.parse(readFileSync(new URL("./culiacan-malecones.json", import.meta.url), "utf8"));
/** What each boulevard has beside its two roadways: how far the curbs are from their middles, the walk by the river, a cycleway, and its palms, benches and lamps. */
const WALKS = {
  viejo: { curb: 4, walk: [4.4, 7.4], top: "stone #c79a83", edge: "stone #a8a196", palms: 0, trees: 15, bench: 30, lamp: 34 },
  nuevo: { curb: 4, walk: [4.4, 7.2], top: "stone #cbb9a0", edge: "stone #a8a196", palms: 13, trees: 0, bench: 32, lamp: 36 },
  izquierdo: { curb: 4.6, walk: [9, 13], ride: [5.9, 8.3], top: "concrete #cfcac0", edge: "concrete #dedad1", palms: 0, trees: 0, bench: 40, lamp: 36 },
};
const BLOCKS = scene.buildings.map((b) => Array.from({ length: (b.length - 2) / 2 }, (_, i) => [b[2 + i * 2] / 2, b[3 + i * 2] / 2])), STREETS = scene.roads.map((r) => ({ w: Math.abs(r[0]) / 4, line: Array.from({ length: (r.length - 1) / 2 }, (_, i) => [r[1 + i * 2] / 2, r[2 + i * 2] / 2]) }));
/** One stretch of a river boulevard, from `from` to `to` meters along it. */
const malecon = (key, from, to) => () => {
  const s = shape(), light = shape(), W = WALKS[key], r = track(MALECON[key].river.map(xy)), inland = MALECON[key].inland.map(xy), mid = r.at((from + to) / 2), end = min(to, r.l - 1);
  const nearby = (q) => q.some((p) => len(p, mid) < (end - from) * 0.75 + 80), walls = BLOCKS.filter(nearby), own = [MALECON[key].river.map(xy), inland], streets = STREETS.filter((q) => nearby(q.line) && !own.some((o) => besideLine(q.line[floor(q.line.length / 2)], o).far < 2.5)), dug = Object.values(ZONES.underpasses).map((u) => [xy(u.ramps[0]), ...u.tunnel.map(xy), xy(u.ramps[1])]);
  const clear = (p, room = 0.4) => !walls.some((q) => holds(p, q)) && !streets.some((q) => besideLine(p, q.line).far < q.w + 1.2 + room) && !dug.some((q) => besideLine(p, q).far < 7.5) && besideLine(p, inland).far > 3.6;
  const lay = (ts, t0, t1, a, b, m, h) => { for (const t of ts) pave(t, ccw([r.at(t0, a), r.at(t1, a), r.at(t1, b), r.at(t0, b)]), m, h); }, both = [s, light], [w0, w1] = W.walk, STEP = 6;
  /** A lamp with an arm to each side given. */
  const lamp = (t, o, arms) => { const p = r.at(t, o), q = r.at(t, o + 1), n = [q[0] - p[0], q[1] - p[1]], P = (k, h) => { const b = up3(p); return [b[0] + n[0] * k, b[1] + h, b[2] - n[1] * k]; }; s.bar("concrete #c9c5bb", P(0, 0), P(0, 0.5), 0.45); for (const g of both) g.bar("metal #d5d8d8", P(0, 0.3), P(0, 8.8), 0.17); for (const e of arms) { s.bar("metal #d5d8d8", P(0, 8.6), P(e * 1.5, 9), 0.09); s.bar("lamp #fff1d2", P(e * 1.2, 8.97), P(e * 2, 9.03), 0.32, 0.1); } };
  for (let t = from; t < end - 1; t += STEP) {
    const t1 = min(end, t + STEP), c = (t + t1) / 2, ok = (a, b) => [t, c, t1].every((k) => [a, (a + b) / 2, b].every((o) => clear(r.at(k, o)))), sound = ok(w0, w1);
    if (sound) { lay(both, t, t1, w0, w1, W.top, 0.13); lay([s], t, t1, w0 - 0.25, w0, W.edge, 0.17); lay([s], t, t1, w1, w1 + 0.2, W.edge, 0.17); for (let k = 0; k < 2; k++) lay([s], t + k * 3, min(t1, t + k * 3 + 0.12), w0, w1, W.edge, 0.135); }
    if (W.ride && ok(...W.ride)) { const [a, b] = W.ride; lay(both, t, t1, a, b, "concrete #8d8f8c", 0.1); lay([s], t, t1, a - 0.2, a, W.edge, 0.16); lay([s], c - 1, c + 1, (a + b) / 2 - 0.06, (a + b) / 2 + 0.06, "paint #ecebe4", 0.12); if (Math.round(t / STEP) % 14 === 0) for (let k = 0; k < 5; k++) lay([s], t + k * 1.1, t + k * 1.1 + 0.6, a, b, "paint #4f8d62", 0.125); lay(both, t, t1, b, w0 - 0.25, "plain #6d8a4c", 0.07); lay(both, t, t1, W.curb, a - 0.2, "plain #6d8a4c", 0.07); }
    // The strip between the two roadways, where the map leaves room for one.
    const across = [t, t1].map((k) => { const p = r.at(k), far = besideLine(p, inland).far; return besideLine(r.at(k, -far), inland).far < far * 0.25 ? far - W.curb : 0; }), a = -W.curb;
    if (min(...across) - W.curb > 0.7 && max(...across) < 26 && [t, c, t1].every((k) => { const p = r.at(k, -(W.curb + min(...across)) / 2); return !streets.some((q) => besideLine(p, q.line).far < q.w + 1.4) && !dug.some((q) => besideLine(p, q).far < 7.5); })) {
      const ring = ccw([r.at(t, a), r.at(t1, a), r.at(t1, -across[1]), r.at(t, -across[0])]), wide = min(...across) - W.curb; for (const g of both) pave(g, ring, wide > 1.6 ? "plain #648a48" : "concrete #cbc6bb", 0.16);
      for (const [p, q] of [[r.at(t, a), r.at(t1, a)], [r.at(t, -across[0]), r.at(t1, -across[1])]]) s.bar("concrete #d8d4c9", up3(p, 0.1), up3(q, 0.1), 0.22, 0.24);
      if (W.palms && wide > 1.6 && floor(t / W.palms) !== floor(t1 / W.palms)) fanPalm(s, light, r.at(c, -(W.curb + (across[0] + across[1]) / 2) / 2), 7.5 + (floor(t / 6) * 7) % 5 * 0.5);
      if (floor(t / W.lamp) !== floor(t1 / W.lamp)) lamp(t1 - 1.5, -(W.curb + (across[0] + across[1]) / 2) / 2, [-1, 1]);
    } else if (sound && floor(t / W.lamp) !== floor(t1 / W.lamp)) lamp(c, w0 + 0.4, [-1]);
    if (sound && floor(t / W.bench) !== floor(t1 / W.bench)) { const p = r.at(c, w1 - 0.55), u = r.at(c + 1, w1 - 0.55); bench(s, p, [p[0] - u[0], p[1] - u[1]], "concrete #bdb6a9"); s.bar("metal #4a5a55", up3(r.at(c + 1.8, w1 - 0.5), 0.05), up3(r.at(c + 1.8, w1 - 0.5), 0.95), 0.42); }
    // Square openings in the walk, each with a small tree.
    if (sound && W.trees && floor(t / W.trees) !== floor(t1 / W.trees)) { lay([s], t + 0.9, t + 2.1, w0 + 0.2, w0 + 1.4, "dull #6f5b45", 0.14); clipped(s, light, r.at(t + 1.5, w0 + 0.8), 1.5); }
  }
  return { s, light, at: r.at((from + end) / 2) };
};

/** Teatro Pablo de Villavicencio: a closed block of ribbed concrete over a deep concrete eave, with glass and steps under it toward the river. */
function theater() {
  const s = shape(), light = shape(), both = [s, light], HULL = "concrete #b9b0a8", RIB = "concrete #aba29a", EAVE = "concrete #99948c", DARK = "glass #2a2b2c";
  const hall = ccw([[3160.5, 1437], [3143, 1435], [3136, 1418.5], [3145.5, 1407], [3166, 1408], [3171.5, 1422.5]]), stage = ccw([[3145.5, 1407], [3144, 1404.5], [3146, 1389], [3171, 1392.5], [3168, 1407], [3166, 1408]]), G = max(...hall.map((p) => ground(...p))), low = min(...[...hall, ...stage].map((p) => ground(...p))) - 0.8, c = [3154, 1420];
  const lift = (r, h) => r.map((p) => [p[0], h, -p[1]]), pull = (r, k, o = c) => r.map((p) => lerp(o, p, k)), out = pull(hall, 1.24), F = G + 0.95;
  for (const t of both) {
    t.skin("concrete #a9a49b", [lift(pull(hall, 1.18), low), lift(pull(hall, 1.18), F)], { cap: true });
    t.skin(DARK, [lift(pull(hall, 0.92), F), lift(pull(hall, 0.92), F + 3.6)], { cap: false });
    t.skin(EAVE, [lift(out, F + 3.5), lift(out, F + 6.1)], { base: true });
    t.skin(HULL, [lift(pull(hall, 0.99), F + 6), lift(pull(hall, 0.9), F + 18.6)]); t.skin(HULL, [lift(stage, low), lift(pull(stage, 0.97, midOf(stage)), F + 20)]);
  }
  hall.forEach((p, i) => { const q = hall[(i + 1) % hall.length], a = [lerp(c, p, 0.99), lerp(c, q, 0.99)], b = [lerp(c, p, 0.9), lerp(c, q, 0.9)], n = Math.round(len(p, q) / 2.2), at = (v, k, h) => { const m = lerp(v[0], v[1], k), l = len(c, m) || 1; return [m[0] + ((m[0] - c[0]) / l) * 0.05, h, -(m[1] + ((m[1] - c[1]) / l) * 0.05)]; };
    for (let k = 1; k < n; k++) s.bar(RIB, at(a, k / n, F + 6.1), at(b, k / n, F + 18.5), 0.12); for (let k = 0; k <= 1; k += 0.5) { const m = lerp(lerp(c, p, 1.06), lerp(c, q, 1.06), k); if (k < 1) s.bar("concrete #7f7870", [m[0], F, -m[1]], [m[0], F + 3.6, -m[1]], 1.1, 0.7); }
    const g = [lerp(c, p, 0.925), lerp(c, q, 0.925)], m = Math.round(len(...g) / 1.8); for (let k = 0; k <= m; k++) { const v = lerp(g[0], g[1], k / m); s.bar("metal #4b4b4a", [v[0], F, -v[1]], [v[0], F + 3.5, -v[1]], 0.07); } });
  { const q = sidesOf(ccw(stage)); for (const e of q) if (e.l > 6) for (let k = 1; k < e.l / 2.6; k++) s.bar(RIB, e.P(k * 2.6, 0.04, low + 0.4), e.P(k * 2.6, -0.3, F + 19.8), 0.1); }
  // Six wide steps toward the boulevard, two railings and the paved forecourt with its beds.
  const [a, b] = [lerp(c, [3143, 1435], 1.18), lerp(c, [3160.5, 1437], 1.18)], d = [(b[0] - a[0]) / len(a, b), (b[1] - a[1]) / len(a, b)], n = [-d[1], d[0]], X = (u, v, h) => [a[0] + d[0] * u + n[0] * v, h, -(a[1] + d[1] * u + n[1] * v)], l = len(a, b);
  for (let k = 0; k < 6; k++) for (const t of both) if (t === s || k % 2 === 0) block(t, "concrete #b5b0a7", (u, v, h) => X(u, v, h), -5, -0.3, l + 5, 0.4 * (k + 1), low, F - 0.16 * (k + 1)); for (const u of [-3, l + 3]) { s.bar("metal #8d9192", X(u, 0, F + 0.9), X(u, 2.4, F - 0.1), 0.06); s.bar("metal #8d9192", X(u, 0, F), X(u, 0, F + 0.9), 0.06); s.bar("metal #8d9192", X(u, 2.4, F - 1), X(u, 2.4, F - 0.1), 0.06); }
  const at = (u, v) => [a[0] + d[0] * u + n[0] * v, a[1] + d[1] * u + n[1] * v]; for (const t of both) pave(t, ccw([at(-16, 2.4), at(l + 14, 2.4), at(l + 14, 9), at(-16, 9)]), "stone #c79a83", 0.06); for (const u of [-10, 4, l - 2, l + 9]) { bed(s, [at(u, 6), at(u + 5, 6), at(u + 5, 7.6), at(u, 7.6)], "stone #cfc7b8"); clipped(s, light, at(u + 2.5, 6.8), 1.3); }
  return { s, light, at: midOf(hall) };
}

/** A low solid parapet along the edge of a roof, closed on every side. */
const parapet = (ts, r, h, m, high = 0.7) => { for (const q of sidesOf(ccw(r))) if (q.l > 0.8) for (const t of ts) t.bar(m, q.P(0, -0.2, h + high / 2), q.P(q.l, -0.2, h + high / 2), 0.4, high); };
/** A box of a mall: walls with a parapet, a flat or two-sided roof, and panels along its sides. */
function wing(s, light, [x0, x1, y0, y1], h, { wall = "paint #cbc5ba", ridge = 0, along = "x", roof = "concrete #cbc8c0", base = 0, g, rib = 5 }) {
  const P = (u, v, k) => [u, g + k, -v], w = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (const t of [s, light]) {
    t.skin(wall, [w.map(([u, v]) => P(u, v, base ? base : -1)), w.map(([u, v]) => P(u, v, h))], { cap: false, base: base > 0 });
    if (ridge) { const c = [(x0 + x1) / 2, (y0 + y1) / 2], from = P(...c, h - 6), e = 0.8, q = along === "x" ? [[P(x0 - e, c[1], h + ridge), P(x1 + e, c[1], h + ridge)], [P(x0 - e, y0 - e, h), P(x1 + e, y0 - e, h)], [P(x0 - e, y1 + e, h), P(x1 + e, y1 + e, h)]] : [[P(c[0], y0 - e, h + ridge), P(c[0], y1 + e, h + ridge)], [P(x0 - e, y0 - e, h), P(x0 - e, y1 + e, h)], [P(x1 + e, y0 - e, h), P(x1 + e, y1 + e, h)]]; for (const k of [1, 2]) away(t, roof, from, q[k][0], q[k][1], q[0][1], q[0][0]); for (const k of [0, 1]) away(t, "glass #5d7480", from, q[1][k], q[2][k], q[0][k], q[0][k]); } else { lid(t, roof, ccw(w), g + h); parapet([t], w, g + h, wall); }
  }
  if (rib) for (const [a, b] of w.map((p, i) => [p, w[(i + 1) % 4]])) { const n = Math.ceil(len(a, b) / rib), o = [(b[1] - a[1]) / len(a, b), -(b[0] - a[0]) / len(a, b)]; for (let k = 0; k <= n; k++) { const p = lerp(a, b, k / n); s.bar("metal #8c8a85", P(p[0] + o[0] * 0.06, p[1] + o[1] * 0.06, base), P(p[0] + o[0] * 0.06, p[1] + o[1] * 0.06, h), 0.16); } }
  if (!ridge) for (let u = x0 + 7; u < x1 - 5; u += 13) for (let v = y0 + 7; v < y1 - 5; v += 12) { if ((floor(u) * 3 + floor(v)) % 3) s.box("metal #a9aeb0", u, -v, 2.6, 1.9, g + h, g + h + 1.4); else s.box("paint #eef2f2", u, -v, 3.4, 1.4, g + h, g + h + 0.35); }
}
/** Explanada Culiacán: halls with two-sided roofs around open patios, a tall glass front, colored screens, and the tethered balloon on its lawn. */
function explanada() {
  const s = shape(), light = shape(), both = [s, light], g = max(...[[-2600, -5671], [-2553, -5849], [-2204, -5783], [-2213, -5676], [-2400, -5760]].map((p) => ground(...p))), STEEL = "metal #45484c", PANEL = "paint #b9b3a8", SKY = "metal #d2d5d4", P = (u, v, h) => [u, g + h, -v], put = (r, h, o = {}) => wing(s, light, r, h, { g, ...o });
  put([-2600, -2560, -5738, -5671.5], 21, { wall: "paint #ebe8df" }); put([-2560, -2508, -5712, -5670], 11); put([-2508, -2398, -5713, -5666.5], 8.4); put([-2398, -2365, -5718, -5662], 12.6, { wall: PANEL }); put([-2365, -2346, -5714, -5663], 7);
  put([-2590, -2508, -5774, -5738], 16.5, { ridge: 5, wall: "metal #6a6f73", roof: SKY, rib: 0 }); put([-2560, -2508, -5738, -5712], 20, { wall: PANEL }); put([-2553, -2508, -5790, -5774], 20, { wall: PANEL });
  for (const [y0, y1] of [[-5744, -5713], [-5790, -5759]]) put([-2508, -2409, y0, y1], 11, { ridge: 5, wall: "metal #6a6f73", roof: SKY }); // The two halls beside the long patio.
  put([-2553, -2522, -5848, -5790], 15.5, { wall: "paint #d9d4ca" }); put([-2522, -2506, -5846, -5790], 11); put([-2506, -2422, -5845, -5790], 8); put([-2416, -2384, -5850, -5790], 7.4);
  put([-2350, -2276, -5736, -5714], 9.5, { ridge: 4.5, wall: "metal #6a6f73", roof: SKY }); put([-2346, -2318, -5714, -5690], 8.6); put([-2318, -2262, -5714, -5698.5], 11.5); put([-2262, -2213.5, -5722, -5675.5], 12.4, { wall: PANEL }); put([-2276, -2210, -5760, -5722], 14.4, { wall: "paint #d9d4ca" }); put([-2258, -2210, -5833, -5760], 12.8, { wall: "paint #8d2f35" }); put([-2348, -2280, -5783, -5752], 8.5, { ridge: 4.2, wall: "metal #6a6f73", roof: SKY }); put([-2360, -2330, -5851, -5785], 7.8); put([-2330, -2258, -5855, -5784], 8.8);
  // The west front under its gable: glass between dark posts, blue ribbed screens beside it, and a porch.
  for (const t of both) { block(t, "glass #3f5560", P, -2590.4, -5772, -2589.8, -5740, 0.1, 14.6); block(t, STEEL, P, -2598, -5768, -2589.8, -5744, 5, 5.6); block(t, "paint #2b50a5", P, -2591.4, -5786, -2589, -5774, 0, 15); block(t, "paint #2b50a5", P, -2589, -5786, -2553, -5774, 0, 15); }
  for (let v = -5772; v <= -5740; v += 3.2) s.bar(STEEL, P(-2590.7, v, 0), P(-2590.7, v, 16.4 + 5 * (1 - Math.abs(v + 5756) / 18)), 0.28); for (const h of [5.6, 10.6, 15.6]) s.bar(STEEL, P(-2590.7, -5772, h), P(-2590.7, -5740, h), 0.3); for (const v of [-5766, -5746]) for (const t of both) t.bar(STEEL, P(-2597.4, v, -0.5), P(-2597.4, v, 5), 0.5); for (let v = -5785.6; v < -5774; v += 0.8) s.bar("paint #24458f", P(-2591.5, v, 0), P(-2591.5, v, 15), 0.2); for (let u = -2588; u < -2553; u += 1) s.bar("paint #24458f", P(u, -5786.1, 0), P(u, -5786.1, 15), 0.2);
  for (const t of both) { block(t, "paint #c0392f", P, -2600.4, -5736, -2599.8, -5686, 13, 21.8); block(t, "paint #f3f1ea", P, -2600.9, -5724, -2599.8, -5698, 12, 22.6); block(t, "glass #30383d", P, -2600.3, -5734, -2599.9, -5676, 0.1, 4.4); block(t, "paint #c0392f", P, -2604.5, -5735, -2599.9, -5675, 4.6, 5.4); } for (let v = -5734; v <= -5676; v += 7.2) s.bar("paint #bcb3a4", P(-2604, v, -0.4), P(-2604, v, 4.6), 0.45); // Ley, whose name is left out.
  // The south way in between two wings, and shops along that side.
  for (const t of both) { block(t, STEEL, P, -2384, -5856, -2360, -5846, 5, 5.8); block(t, "paint #b32c68", P, -2384.6, -5851, -2383.6, -5822, 0, 10); block(t, "paint #d99a2b", P, -2360.4, -5851, -2359.4, -5822, 0, 10); block(t, "glass #3d4d55", P, -2550, -5848.4, -2524, -5847.8, 0.1, 4.6); block(t, "glass #3d4d55", P, -2503, -5845.6, -2425, -5844.9, 0.1, 4); block(t, "paint #8f9fae", P, -2505, -5847.8, -2423, -5845, 4.3, 4.9); block(t, "glass #3d4d55", P, -2326, -5855.6, -2262, -5854.8, 0.1, 4); block(t, "paint #8f9fae", P, -2328, -5857.8, -2260, -5855, 4.3, 4.9); } for (const u of [-2382, -2362]) for (const t of both) t.bar(STEEL, P(u, -5855, -0.5), P(u, -5855, 5), 0.5);
  // The patios: stone, planted beds, small trees and tilted shades in the colors of the entrance.
  for (const [r, m] of [[[-2508, -2409, -5759, -5744], 0], [[-2409, -2350, -5790, -5718], 1], [[-2348, -2276, -5752, -5736], 0], [[-2384, -2360, -5850, -5790], 0]]) {
    const [x0, x1, y0, y1] = r; for (const t of both) pave(t, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], "stone #c6bfb1", 0.07); const wide = x1 - x0 > y1 - y0; for (let k = 6, i = 0; k < (wide ? x1 - x0 : y1 - y0) - 5; k += 11, i++) { const c = wide ? [x0 + k, (y0 + y1) / 2] : [(x0 + x1) / 2, y0 + k]; bed(s, [[c[0] - 2.4, c[1] - 1.5], [c[0] + 2.4, c[1] - 1.5], [c[0] + 2.4, c[1] + 1.5], [c[0] - 2.4, c[1] + 1.5]]); clipped(s, light, c, 2); }
    if (m) for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const x = x0 + 5 + i * 11.5, y = y0 + 5 + j * 11.5, c = ["paint #c0392f", "paint #b32c68", "paint #d99a2b", "paint #ece8df", "paint #7d3f98"][(i * 2 + j * 3) % 5], h = 7 + ((i + j) % 2) * 0.6; for (const t of both) t.skin(c, [[P(x, y, h), P(x + 9.5, y, h), P(x + 9.5, y + 9.5, h), P(x, y + 9.5, h)], [P(x, y, h + 0.18), P(x + 9.5, y, h + 0.18), P(x + 9.5, y + 9.5, h + 0.18), P(x, y + 9.5, h + 0.18)]], { base: true }); if (i % 2 === 0 && j % 2 === 0) s.bar(STEEL, P(x, y, 0), P(x, y, h), 0.35); }
  }
  // The balloon on its cables over a round deck.
  { const c = [-2683, -5757], b = ground(...c), at = (r, h, n = 16) => round(r, b + h, n, c[0], -c[1]); for (const t of both) { t.skin("concrete #c9c4b8", [at(11, -0.4), at(11, 0.5)]); t.skin("paint #d9d3c6", [at(2.4, 0.5, 10), at(2.4, 1.9, 10)]); }
    const R = 9, n = t => t === s ? 24 : 10, HUES = ["paint #d8453a", "paint #f1ede3", "paint #e59a2c", "paint #f1ede3"]; for (const t of both) { const N = n(t), M = N / 2, q = (i, j) => { const a = (i / N) * 2 * PI, e = -PI / 2 + (j / M) * PI; return [c[0] + R * cos(e) * cos(a), b + 16.5 + R * sin(e), -c[1] + R * cos(e) * sin(a)]; }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) away(t, HUES[floor((i * 8) / N) % 4], [c[0], b + 16.5, -c[1]], q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 2 * PI, e = -0.35; s.bar("metal #6a6d70", [c[0] + R * cos(e) * cos(a), b + 16.5 + R * sin(e), -c[1] + R * cos(e) * sin(a)], [c[0] + 2.2 * cos(a), b + 2.8, -c[1] + 2.2 * sin(a)], 0.05); s.bar("metal #6a6d70", [c[0] + 10.8 * cos(a), b + 0.5, -c[1] + 10.8 * sin(a)], [c[0] + 10.8 * cos(a), b + 1.5, -c[1] + 10.8 * sin(a)], 0.07); } s.skin("metal #7a6a52", [at(2.5, 2.1, 12), at(2.5, 3)], { base: true, cap: false }); }
  return { s, light, at: [-2440, -5760] };
}
/** Explanada's car parks west and north of it. */
function explanadaLots() {
  const s = shape(), light = shape(), solid = [[[-2694, -5746], [-2672, -5746], [-2672, -5768], [-2694, -5768]].map(back)], shop = [[-2600, -5671], [-2590, -5774], [-2553, -5849], [-2540, -5849], [-2540, -5671]].map(back);
  for (const l of [{ lot: [[-2690, -5790], [-2616, -5793], [-2612, -5912], [-2636, -5908], [-2652, -5890], [-2664, -5864], [-2686, -5815]], ways: [[[-2684, -5799], [-2618, -5795]], [[-2682, -5822], [-2616, -5821]], [[-2672, -5844], [-2616, -5842]], [[-2662, -5868], [-2616, -5865]]] }, { lot: [[-2654, -5650], [-2424, -5637], [-2424, -5659], [-2614, -5667], [-2618, -5684], [-2654, -5686]], ways: [[[-2618, -5667], [-2520, -5663], [-2426, -5658]], [[-2650, -5684], [-2620, -5683]], [[-2616, -5651], [-2426, -5641]]] }]) { const o = carPark({ lot: l.lot.map(back), ways: l.ways.map((w) => ({ aisle: true, line: w.map(back) })), building: shop }, { cars: 0.4, trees: 12, solid }); merge(s, o.s); merge(light, o.light); }
  return { s, light, at: [-2580, -5760] };
}
/** Plaza Paseo Azahares: the cinema and the store in one tall block, a terrace with white umbrellas, lower shops in terracotta, wine red and stone, and its car park. */
function azahares() {
  const s = shape(), light = shape(), both = [s, light], g = max(...[[-3335, -2563], [-3233, -2570], [-3310, -2620], [-3258, -2677]].map((p) => ground(...p))), P = (u, v, h) => [u, g + h, -v], put = (r, h, o = {}) => wing(s, light, r, h, { g, rib: 8, ...o }), WINE = "paint #8d2f42", CLAY2 = "paint #b5623c", STONE = "stone #b9a99a", SAND = "paint #d3c3ab", PALE = "paint #dfe0de";
  const lot = [[-3318, -2684], [-3310, -2636], [-3297, -2626], [-3290, -2611], [-3236, -2607], [-3231, -2618], [-3231, -2652], [-3250, -2694], [-3284, -2692]], solid = [[[-3297, -2646], [-3275, -2646], [-3275, -2629], [-3297, -2629]], [[-3288, -2678], [-3257, -2678], [-3257, -2659], [-3288, -2659]], [[-3268, -2633], [-3257, -2633], [-3257, -2621], [-3268, -2621]]];
  { const o = carPark({ lot: lot.map(back), ways: [[[-3238, -2617], [-3266, -2616], [-3268, -2650]], [[-3237, -2617], [-3237, -2652], [-3233, -2655]], [[-3268, -2650], [-3272, -2654], [-3300, -2655]], [[-3301, -2645], [-3302, -2660], [-3306, -2680]]].map((line) => ({ aisle: true, line: line.map(back) })), building: [[-3335, -2562], [-3233, -2570], [-3235, -2602], [-3292, -2609], [-3310, -2626], [-3335, -2622]].map(back) }, { cars: 0.5, trees: 9, solid: solid.map((r) => r.map(back)) }); merge(s, o.s); merge(light, o.light); }
  put([-3335, -3296, -2606, -2562], 19, { wall: PALE }); put([-3296, -3262, -2606, -2563], 20.5, { wall: "paint #e6e6e2" }); put([-3262, -3234, -2603, -2570], 18, { wall: SAND }); put([-3327, -3300, -2621, -2606], 10.5, { wall: STONE }); put([-3300, -3268, -2612, -2606], 6, { wall: "paint #e9e8e3" });
  for (const t of both) { block(t, WINE, P, -3238.5, -2606, -3232.5, -2600, -0.5, 22.5); block(t, "paint #8e9193", P, -3241.5, -2606.6, -3238.5, -2601, -0.5, 20.5); block(t, "glass #3c6a80", P, -3298, -2612.4, -3270, -2611.9, 0.1, 5); block(t, "paint #3f5f86", P, -3300, -2615, -3268, -2612, 5, 5.7); block(t, "glass #33424a", P, -3260, -2603.5, -3243, -2602.9, 0.1, 4.4); block(t, "paint #4b5560", P, -3262, -2606, -3242, -2603, 4.6, 7.4); block(t, "glass #4e7e94", P, -3296, -2606.5, -3264, -2605.9, 6.6, 11.6); }
  for (let u = -3298; u <= -3270; u += 3.5) s.bar("metal #9aa3a8", P(u, -2612.5, 0), P(u, -2612.5, 5), 0.1); for (const u of [-3298, -3284, -3270]) s.bar("paint #dcdcd8", P(u, -2614.6, -0.4), P(u, -2614.6, 5), 0.35); for (let u = -3258; u < -3243; u += 3) s.bar("metal #9aa3a8", P(u, -2603.6, 0), P(u, -2603.6, 4.4), 0.1); for (let u = -3295; u < -3264; u += 2.4) s.bar("metal #aebcc3", P(u, -2606.6, 6.6), P(u, -2606.6, 11.6), 0.08);
  // White umbrellas over the terrace: each an open square cone on a mast.
  for (const [u, v] of [[-3321, -2614], [-3312, -2611], [-3304, -2615]]) { const e = [[-3, -3], [3, -3], [3, 3], [-3, 3]]; for (const t of both) for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) % 4], c = P(u, v, 13), p = P(u + a[0], v + a[1], 14.5), q = P(u + b[0], v + b[1], 14.5); t.tri("paint #f1efe8", c, p, q); t.tri("paint #e3e0d8", c, q, p); } s.bar("metal #dcdcd8", P(u, v, 10.5), P(u, v, 14), 0.2); }
  put([-3295.5, -3278.5, -2645, -2630.5], 7.2, { wall: WINE }); put([-3278.5, -3276, -2644, -2637.5], 9, { wall: STONE, rib: 0 }); for (const t of both) { block(t, "paint #7c2638", P, -3296.5, -2646.4, -3279, -2645, 3.6, 7.6); block(t, "glass #3f4a4f", P, -3293, -2645.5, -3281, -2644.9, 0.3, 3.2); } put([-3335, -3321, -2670, -2647.5], 12, { wall: STONE }); put([-3319.5, -3302, -2638.5, -2633], 4.2, { wall: PALE, rib: 0 }); put([-3267, -3258, -2631.5, -2623], 5.2, { wall: CLAY2, rib: 0 });
  // The café by the corner: terracotta walls and a drive-through behind a lattice under a beamed roof.
  put([-3284, -3265, -2677, -2661], 5.6, { wall: CLAY2, rib: 0 }); put([-3265, -3261, -2676, -2662], 6.8, { wall: "paint #b9b8b6", rib: 0 }); for (const t of both) { block(t, "metal #7a4a36", P, -3261, -2676.5, -3250, -2662, 4.3, 4.6); block(t, "glass #3b4549", P, -3283, -2677.4, -3267, -2676.9, 0.6, 3); } for (let u = -3260.5; u <= -3250; u += 1.7) s.bar("metal #6b3f2d", P(u, -2677, 4.8), P(u, -2661.5, 4.8), 0.16, 0.3); for (let v = -2676; v <= -2662; v += 0.55) s.bar("paint #9a5236", P(-3250.2, v, 0.5), P(-3250.2, v, 4.3), 0.1); for (let h = 0.6; h < 4.3; h += 0.55) s.bar("paint #9a5236", P(-3250.2, -2676.3, h), P(-3250.2, -2662, h), 0.1); for (const v of [-2676.3, -2662]) for (const t of both) t.bar("paint #a5593b", P(-3250.2, v, -0.4), P(-3250.2, v, 4.8), 0.6);
  // The tall plain slab by the corner, in three colors.
  for (const t of both) { block(t, "paint #4f6d92", P, -3246, -2697, -3244.6, -2694.4, -0.5, 15); block(t, "paint #a8677b", P, -3244.6, -2696.6, -3243.4, -2694.8, -0.5, 12); block(t, "paint #3c4247", P, -3246.4, -2696.4, -3246, -2695, 6, 16); } for (const [u, v] of [[-3252, -2690], [-3262, -2687], [-3240, -2664], [-3234, -2636], [-3300, -2682]]) fanPalm(s, light, [u, v], 6.5);
  return { s, light, at: [-3284, -2625] };
}

/** A white block with rows of small square windows, sunk a little into its walls. */
function whiteBlock(s, light, ring, h, { floors, gap = 3.6, g, first = 4.6, WALL = "paint #f0efeb", pane = 1.5 }) {
  const r = ccw(ring), low = min(...r.map((p) => ground(...p))) - 0.8; for (const t of [s, light]) { t.skin(WALL, [r.map((p) => [p[0], low, -p[1]]), r.map((p) => [p[0], g + h, -p[1]])], { cap: false }); lid(t, "concrete #cfcec9", r, g + h); parapet([t], r, g + h, WALL, 0.9); }
  const rise = (h - first - 0.6) / floors; for (const q of sidesOf(r)) { if (q.l < 5) continue; const n = floor((q.l - 2) / gap), at = (k) => (q.l - (n - 1) * gap) / 2 + k * gap; for (let f = 0; f < floors; f++) { const y = g + first + f * rise + rise * 0.3; for (let k = 0; k < n; k++) { block(s, "glass #2c363c", q.P, at(k) - pane / 2, 0.02, at(k) + pane / 2, 0.07, y, y + 1.4); s.bar("paint #d9d8d3", q.P(at(k) - pane / 2 - 0.05, 0.1, y - 0.04), q.P(at(k) + pane / 2 + 0.05, 0.1, y - 0.04), 0.12, 0.08); } if (n > 0) for (let k = 0; k < n; k += 1) block(light, "glass #2c363c", q.P, at(k) - pane / 2, 0.02, at(k) + pane / 2, 0.06, y, y + 1.4); s.bar("paint #dfded9", q.P(0, 0.03, y - rise * 0.3), q.P(q.l, 0.03, y - rise * 0.3), 0.05); } }
  s.box("metal #b3b8ba", midOf(r)[0], -midOf(r)[1], 5, 4, g + h, g + h + 2.4);
}
/** Hospital Ángeles: the six-floor hospital with long bands of windows, and beside it two white towers joined by a dark half-round shaft. */
function hospital() {
  const s = shape(), light = shape(), both = [s, light], g = max(...[[-1325, -349], [-1230, -348], [-1256, -374]].map((p) => ground(...p))), WALL = "paint #efeeea", P = (u, v, h) => [u, g + h, -v];
  const part = (r, h, floors) => { const q0 = ccw(r), low = min(...q0.map((p) => ground(...p))) - 0.8; for (const t of both) { t.skin(WALL, [q0.map((p) => [p[0], low, -p[1]]), q0.map((p) => [p[0], g + h, -p[1]])], { cap: false }); lid(t, "concrete #cbcac5", q0, g + h); parapet([t], q0, g + h, WALL, 0.9); } for (const q of sidesOf(q0)) if (q.l > 6) for (let f = 0; f < floors; f++) { const y = g + 1.1 + f * (h / floors); for (const t of both) block(t, "glass #3b4a53", q.P, 1, 0.02, q.l - 1, 0.08, y, y + 1.5); for (let k = 1; k < q.l / 2.4 - 1; k++) s.bar(WALL, q.P(k * 2.4, 0.09, y), q.P(k * 2.4, 0.09, y + 1.5), 0.22, 0.08); s.bar("paint #d5d4cf", q.P(0.6, 0.12, y - 0.1), q.P(q.l - 0.6, 0.12, y - 0.1), 0.3, 0.12); } };
  part([[-1325.5, -349], [-1325.5, -367], [-1286.5, -366.5], [-1287, -347.5]], 24, 6); part([[-1287.5, -341], [-1286.5, -368], [-1255.5, -366], [-1255.5, -342.5]], 26, 6); part([[-1288.5, -325.5], [-1287.5, -341], [-1255.5, -342.5], [-1256, -324.5]], 19, 5); part([[-1286.5, -367], [-1286.5, -374], [-1254, -373], [-1251, -371], [-1248.5, -365], [-1251, -358.5], [-1255.5, -358.5], [-1255.5, -366]], 14, 3);
  for (const t of both) { t.skin("paint #5b6167", [4.4, 5.6].map((h) => [[-1256, -330.5], [-1241.5, -330.5], [-1231, -342.5], [-1230, -348.5], [-1233.5, -353], [-1239, -355], [-1244.5, -352], [-1239, -347.5], [-1244.5, -342.5], [-1256, -342.5]].reverse().map((p) => P(...p, h))), { cap: false }); lid(t, "concrete #cbcac5", ccw([[-1256, -330.5], [-1241.5, -330.5], [-1231, -342.5], [-1230, -348.5], [-1233.5, -353], [-1239, -355], [-1244.5, -352], [-1239, -347.5], [-1244.5, -342.5], [-1256, -342.5]]), g + 5.6); } for (const p of [[-1243, -332], [-1233, -343.5], [-1232, -349], [-1240, -353], [-1246, -341]]) for (const t of both) t.bar(WALL, P(...p, -0.5), P(...p, 4.4), 0.6);
  for (const [x, y, h] of [[-1310, -358, 24], [-1276, -354, 26], [-1266, -350, 26], [-1272, -333, 19], [-1298, -358, 24]]) s.box("metal #aab0b2", x, -y, 5, 3.4, g + h, g + h + 2.2);
  return { s, light, at: [-1280, -350] };
}
function hospitalTowers() {
  const s = shape(), light = shape(), both = [s, light], old = [[-1269.5, -404.5], [-1269, -430], [-1250, -429.5], [-1249.5, -418], [-1238.5, -418], [-1238.5, -403.5]], young = [[-1231, -408], [-1231, -440], [-1202, -440], [-1202, -408]], g = max(...[...old, ...young].map((p) => ground(...p))), GRAY = "paint #54585c", P = (u, v, h) => [u, g + h, -v];
  whiteBlock(s, light, old, 40, { floors: 9, g }); whiteBlock(s, light, young, 41, { floors: 9, g });
  // The shaft: a dark half cylinder with a tall slot of glass and thin floors across it, and the recess behind it.
  const c = [-1243.5, -431], R = 8, arc = (r, n = 20) => Array.from({ length: n + 1 }, (_, i) => [c[0] + r * cos(PI + (i / n) * PI), c[1] + r * sin(PI + (i / n) * PI)]), body = ccw([...arc(R), [-1235.5, -412], [-1251.5, -412]]);
  for (const t of both) { const low = min(...body.map((p) => ground(...p))) - 0.8; t.skin(GRAY, [body.map((p) => [p[0], low, -p[1]]), body.map((p) => [p[0], g + 45.4, -p[1]])], { cap: false }); lid(t, "concrete #8b8d8f", body, g + 45.4); parapet([t], body, g + 45.4, GRAY, 0.8); t.skin("paint #dcdbd6", [[[-1235.5, -424], [-1231, -424], [-1231, -410], [-1235.5, -410]], [[-1235.5, -424], [-1231, -424], [-1231, -410], [-1235.5, -410]]].map((r, i) => r.map((p) => P(...p, i ? 43 : -0.6)))); t.skin("glass #22383a", [3.2, 38].map((h) => { const a = Array.from({ length: 9 }, (_, i) => PI * 1.36 + (i / 8) * PI * 0.28); return [...a.map((w) => P(c[0] + (R + 0.12) * cos(w), c[1] + (R + 0.12) * sin(w), h)), ...a.reverse().map((w) => P(c[0] + (R - 0.6) * cos(w), c[1] + (R - 0.6) * sin(w), h))]; }), { base: true }); }
  for (let h = 3.2; h <= 38; h += 3.87) for (let i = 0; i < 8; i++) { const w = PI * (1.36 + 0.035 * i), v = PI * (1.36 + 0.035 * (i + 1)); s.bar("metal #8fa0a3", P(c[0] + (R + 0.18) * cos(w), c[1] + (R + 0.18) * sin(w), h), P(c[0] + (R + 0.18) * cos(v), c[1] + (R + 0.18) * sin(v), h), 0.12, 0.35); } for (let h = 4; h < 45; h += 4.1) for (let i = 0; i < 20; i++) { const [p, q] = [arc(R + 0.02)[i], arc(R + 0.02)[i + 1]]; if (i < 7 || i > 12) s.bar("paint #484c50", P(...p, h), P(...q, h), 0.05); }
  for (const t of both) block(t, "glass #26353c", P, -1228, -440.2, -1205, -439.8, 0.8, 4); for (let u = -1228; u <= -1205; u += 3.3) s.bar("metal #8d9599", P(u, -440.3, 0.8), P(u, -440.3, 4), 0.1); for (let u = -1229; u < -1203; u += 2.6) s.bar("metal #6d8aa0", P(u, -439, 41.8), P(u, -439, 44), 0.08); s.bar("metal #6d8aa0", P(-1229, -439, 44), P(-1203, -439, 44), 0.08);
  for (const t of both) pave(t, ccw([[-1262, -452], [-1200, -452], [-1200, -441], [-1233, -441], [-1236, -440], [-1243.5, -442], [-1252, -439], [-1262, -431]]), "plain #5f8a45", 0.09); for (const p of [[-1257, -441], [-1252, -447], [-1229, -447], [-1217, -448], [-1206, -447]]) fanPalm(s, light, p, 5.5); for (const p of [[-1224, -444], [-1211, -444], [-1245, -449]]) clipped(s, light, p, 1.2);
  return { s, light, at: [-1236, -424] };
}

// ---------------------------------------------------------------- Cinemas in malls, and the Oxxo shops
/** A cinema's front on the side of a mall: a tall plain block with a blue band and a yellow line, and a glass lobby under a canopy. */
const cineFront = (key, at, f, h) => () => {
  const s = shape(), light = shape(), e = STORES.find((q) => q.key === key), q = sidesOf(meters(e.ring)).filter((v) => v.l > 24 && v.n[0] * f[0] + v.n[1] * f[1] > 0.75).map((v) => ({ ...v, t: (at[0] - v.a[0]) * v.u[0] + (at[1] - v.a[1]) * v.u[1] })).sort((a, b) => Math.abs(a.t - a.l / 2) - a.l / 2 - Math.abs(b.t - b.l / 2) + b.l / 2)[0];
  const w = min(44, q.l - 3), t0 = min(q.l - w - 1, max(1, q.t - w / 2)), t1 = t0 + w, G = max(ground(...q.flat(t0, 1)), ground(...q.flat(t1, 1))), P = (t, o, k) => q.P(t, o, G + k);
  for (const t of [s, light]) { block(t, "paint #e9e8e4", P, t0, -14, t1, 0.8, -0.6, h); block(t, "paint #27457e", P, t0 + 3, 0.8, t1 - 3, 1.1, 6.6, h - 1.6); block(t, "paint #e3b23c", P, t0 + 3, 0.8, t1 - 3, 1.2, 6.1, 6.6); block(t, "glass #33454f", P, t0 + 4, 0.8, t1 - 4, 0.95, 0.1, 5.2); block(t, "paint #27457e", P, t0 + 2, 0.8, t1 - 2, 4.6, 5.2, 5.9); block(t, "paint #d5d3cc", P, t0, 0.8, t0 + 2, 1.5, -0.6, h + 0.6); block(t, "paint #d5d3cc", P, t1 - 2, 0.8, t1, 1.5, -0.6, h + 0.6); }
  for (let t = t0 + 4; t <= t1 - 4; t += 2) s.bar("metal #a5afb4", P(t, 1, 0.1), P(t, 1, 5.2), 0.09); s.bar("metal #a5afb4", P(t0 + 4, 1, 2.7), P(t1 - 4, 1, 2.7), 0.09); for (let t = t0 + 3; t < t1 - 1; t += (w - 6) / 4) s.bar("paint #d5d3cc", P(t, 4.2, -0.4), P(t, 4.2, 5.2), 0.4); for (let k = 1; k < 9; k++) s.bar("paint #223d70", P(t0 + 3 + ((w - 6) * k) / 9, 1.12, 6.7), P(t0 + 3 + ((w - 6) * k) / 9, 1.12, h - 1.7), 0.08);
  for (let k = 0; k < 4; k++) s.box("metal #a9aeb0", ...((p) => [p[0], -p[1]])(q.flat(t0 + 6 + k * (w - 12) / 3, -7)), 2.4, 2, G + h, G + h + 1.5);
  return { s, light, at: q.flat((t0 + t1) / 2, 0) };
};
const SHOPS = JSON.parse(readFileSync(new URL("./culiacan-shops.json", import.meta.url), "utf8"));
/** What the chains' shops look like: the band over the glass and the line under it, the walls of a shop of its own, and the widest front on a shared building. */
const LOOKS = {
  oxxo: { name: "Oxxo", band: "paint #c4302b", line: "paint #e9b43a", wall: "paint #efe7d6", wide: 13 },
  coppel: { name: "Coppel", band: "paint #27468f", line: "paint #27468f", upper: "paint #ecc62f", wall: "paint #e6e4dd", wide: 34 },
  calzzapato: { name: "Calzzapato", band: "paint #cf2b27", line: "paint #f3f1ec", wall: "paint #ecebe6", wide: 16 },
  panama: { name: "Panamá", band: "paint #b5332d", line: "paint #f0e6cc", wall: "paint #ead9b2", wide: 22 },
  caffenio: { name: "Caffenio", band: "paint #2b2725", line: "paint #c8322f", wall: "paint #ded6c8", wide: 9 },
  pizzeta: { name: "Pizzeta", band: "paint #2c2a29", line: "paint #c93a2c", wall: "paint #d9cdb9", wide: 12 },
};
/** Which side of a building looks at the nearest street from a spot in it. */
function facing(r, p) { const near = STREETS.map((q) => ({ q, far: besideLine(p, q.line).far })).sort((a, b) => a.far - b.far)[0], S = (v) => besideLine(v, near.q.line).far; return { near, side: sidesOf(r).filter((e) => e.l > 4.5).map((e) => ({ e, far: S(e.flat(e.l / 2, 3)) - min(e.l, 12) * 0.35 + toSide(p, e) * 0.5 + (BLOCKS.some((b) => holds(e.flat(e.l / 2, 4), b)) ? 40 : 0) })).sort((a, b) => a.far - b.far)[0]?.e }; }
const toSide = (p, e) => len(p, e.flat(min(e.l, max(0, (p[0] - e.a[0]) * e.u[0] + (p[1] - e.a[1]) * e.u[1])), 0));
/** One group of a chain's shops. A shop with an outline of its own is drawn whole, and the others get their front on the building that holds them. */
const chainShops = (key, group) => () => {
  const s = shape(), light = shape(), both = [s, light], L = LOOKS[key];
  /** Glass, posts, a door and the colored band along part of a wall. Coppel has its canopy lower and a yellow band above. */
  const front = (q, t0, t1, G, top, own = false) => {
    const P = (t, o, h) => q.P(t, o, G + h), low = L.upper ? 3.3 : 3.1, high = L.upper ? 3.9 : 4.2, out = L.upper ? 1.5 : 0.5; for (const t of both) { block(t, "glass #3a474c", P, t0 + 0.4, 0.04, t1 - 0.4, 0.14, 0.5, 2.9); block(t, L.band, P, t0, 0, t1, out, low, high); if (!L.upper) block(t, L.line, P, t0, 0, t1, out + 0.04, low - 0.2, low); }
    if (L.upper && top > 5.4) { const h = own ? top - 0.6 : min(top - 0.3, 6.4); for (const t of both) { block(t, L.upper, P, t0 + 0.3, 0, t1 - 0.3, 0.22, h - 1.5, h); block(t, L.band, P, t0 + (t1 - t0) * 0.3, 0, t0 + (t1 - t0) * 0.3 + 2.2, 0.34, h - 1.6, h + 0.1); } }
    // Red awnings over the windows of the upper floor.
    if (key === "panama" && top > 6) for (let a = t0 + 0.6; a + 2.2 < t1; a += 3) for (const t of both) { block(t, "glass #3d5160", P, a, 0, a + 2.2, 0.12, 4.9, 6.1); block(t, L.band, P, a - 0.1, 0, a + 2.3, 0.75, 5.95, 6.15); }
    if (key === "oxxo") { block(s, L.line, P, t0, 0, t1, 0.54, 4.2, 4.34); block(s, "paint #f4f1ea", P, t0, 0.5, t1, 0.53, 3.55, 3.68); if (t1 - t0 > 8) block(s, "paint #e8ecec", P, t1 - 2.4, 0.25, t1 - 0.8, 1, 0, 1.6); } else if (!L.upper) block(s, L.line, P, t0, 0, t1, 0.54, 4.2, 4.3);
    block(s, "paint #d8d2c5", P, t0, 0, t1, 0.18, -0.4, 0.5); for (let t = t0 + 0.4; t <= t1 - 0.3; t += 1.5) s.bar("metal #b7bdbf", P(t, 0.17, 0.5), P(t, 0.17, 2.9), 0.07); const d = (t0 + t1) / 2; block(s, "glass #26323a", P, d - 0.95, 0.1, d + 0.95, 0.2, 0.05, 2.5); for (const k of [-0.95, 0, 0.95]) s.bar("metal #d5d9da", P(d + k, 0.24, 0.05), P(d + k, 0.24, 2.5), 0.06);
  };
  const whole = (r, p, top) => {
    const { side } = facing(r, p), H = L.upper ? min(12, max(6.4, top ?? 7.5)) : 4.3, G = max(...r.map((q) => ground(...q))), low = min(...r.map((q) => ground(...q))) - 0.6, up = (h) => r.map((q) => [q[0], h, -q[1]]); for (const t of both) { t.skin(L.wall, [up(low), up(G + H)], { cap: false }); lid(t, "concrete #d3d0c8", r, G + H); parapet([t], r, G + H, L.wall, 0.45); } if (!side) return;
    for (const q of sidesOf(r)) if (len(q.a, side.a) + len(q.b, side.b) > 0.1 && q.l > 3) { const P = (t, o, h) => q.P(t, o, G + h), far = q.n[0] * side.n[0] + q.n[1] * side.n[1] > -0.5; if (far) for (const t of both) if (L.upper) block(t, L.upper, P, 0, 0, q.l, 0.1, H - 2, H - 0.6); else block(t, L.band, P, 0, 0, q.l, 0.08, 3.1, 4.2); if (far && !L.upper) block(s, L.line, P, 0, 0, q.l, 0.1, 2.9, 3.1); s.bar("paint #cfc6b2", q.P(0, 0.04, G + 0.25), q.P(q.l, 0.04, G + 0.25), 0.1, 0.5); }
    front(side, 0.2, side.l - 0.2, max(ground(...side.a), ground(...side.b)), H, true); const m = midOf(r); if (holds(m, r)) { s.box("metal #aab0b2", m[0], -m[1], 1.6, 1.2, G + H, G + H + 0.9); s.box("metal #aab0b2", m[0] + 2.4, -m[1], 1.2, 1.2, G + H, G + H + 0.8); }
  };
  // The map presses everything below the ground of a model's own spot flat onto the street, so a front far below its shop stands on a spot of its own.
  let stand = xy(group.at);
  for (const o of group.shops) {
    const p = xy(o.at); if (o.ring) { whole(meters(o.ring), p, o.top); continue; }
    if (o.host) { const { side: q } = facing(meters(o.host), p); if (q) { const w = min(L.wide, q.l - 0.4), t = min(q.l - w - 0.2, max(0.2, (p[0] - q.a[0]) * q.u[0] + (p[1] - q.a[1]) * q.u[1] - w / 2)); const G = max(ground(...q.flat(t, 0.5)), ground(...q.flat(t + w, 0.5))); front(q, t, t + w, G, o.top ?? 4.5); if (group.shops.length === 1 && G + 4.2 < ground(...p)) stand = q.flat(t + w / 2, 0.5); } continue; }
    // No building on the map around it: a shop of the usual size, clear of the street and turned to it.
    const { near } = facing([[p[0] - 5, p[1] - 5], [p[0] + 5, p[1] - 5], [p[0] + 5, p[1] + 5], [p[0] - 5, p[1] + 5]], p), l = near.q.line.slice(1).map((b, i) => [near.q.line[i], b]).sort((a, b) => besideLine(p, a).far - besideLine(p, b).far)[0], u = [(l[1][0] - l[0][0]) / len(...l), (l[1][1] - l[0][1]) / len(...l)]; let n = [-u[1], u[0]]; if ((p[0] - l[0][0]) * n[0] + (p[1] - l[0][1]) * n[1] < 0) n = [-n[0], -n[1]]; const c = [0, 1].map((k) => p[k] + n[k] * max(0, near.q.w + 11 - near.far)); whole(ccw([[-6, -4.5], [6, -4.5], [6, 4.5], [-6, 4.5]].map(([a, b]) => [c[0] + u[0] * a + n[0] * b, c[1] + u[1] * a + n[1] * b])), c);
  }
  return { s, light, at: stand };
};

// ---------------------------------------------------------------- Universities, high schools, secondary schools and private schools
/** Each school's plot, buildings with their heights, courts and front, from OpenStreetMap, Overture Maps and INEGI's business directory. */
const SCHOOLS = JSON.parse(readFileSync(new URL("./culiacan-schools.json", import.meta.url), "utf8"));
/** The map's blocks and streets by squares of 60 m, so a spot is compared only with what is near it. */
const squares = (lines) => { const all = new Map(); lines.forEach((l, i) => { const b = [0, 1].flatMap((k) => [min(...l.map((p) => p[k])), max(...l.map((p) => p[k]))].map((v) => Math.floor(v / 60))); for (let x = b[0]; x <= b[1]; x++) for (let y = b[2]; y <= b[3]; y++) { const k = `${x},${y}`; all.get(k)?.push(i) ?? all.set(k, [i]); } }); return ([x, y], r = 0) => { const out = new Set(); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (const i of all.get(`${Math.floor(x / 60) + a},${Math.floor(y / 60) + b}`) ?? []) out.add(i); return [...out]; }; };
const blocksAt = squares(BLOCKS), streetsAt = squares(STREETS.map((o) => o.line)), built = (p) => blocksAt(p).some((i) => holds(p, BLOCKS[i])), onStreet = (p, more = 0, least = 0) => streetsAt(p, 1).some((i) => STREETS[i].w > least && besideLine(p, STREETS[i].line).far < STREETS[i].w + more);
/** Estimated colors: walls, the painted band along the foot of the wall, and the edge of the roof. */
const SCHEMES = [["#ece7da", "#2f5f8f"], ["#efe9dc", "#8a2f36"], ["#e9e6dc", "#3f7a55"], ["#f0ebe0", "#c07a35"], ["#e6e0d2", "#4a5d74"], ["#f1ede4", "#a8483a"], ["#eae4d4", "#6a7f3f"]].map((p) => p.map((c) => `paint ${c}`));
/** A classroom hall: rows of windows between posts, a painted foot, and open corridors with railings along its longest side. */
function classrooms(s, light, r, top, [wall, trim], { side: chosen, plain = false } = {}) {
  const gs = r.map((q) => ground(...q)), G = max(...gs), low = min(...gs) - 0.6, H = min(max(3.3, top ?? 3.6), 48), floors = max(1, Math.round(H / 3.6)), storey = (H - 0.3) / floors, up = (h) => r.map((q) => [q[0], h, -q[1]]), sides = sidesOf(r), long = max(...sides.map((q) => q.l)), main = chosen ?? sides.find((q) => q.l === long);
  for (const t of [s, light]) { t.skin(wall, [up(low), up(G + H)], { cap: false }); lid(t, "concrete #aaa59a", r, G + H); parapet([t], r, G + H, trim, 0.4); }
  for (const q of sides) {
    if (q.l < 4) continue; const P = (t, o, h) => q.P(t, o, G + h), open = !plain && q.a[0] === main.a[0] && q.a[1] === main.a[1] && q.l > 9, n = max(1, Math.round(q.l / 4.5)), gap = q.l / n;
    if (q.l > 5) block(s, trim, P, 0, 0, q.l, 0.05, 0.1, 0.95);
    for (let k = 0; k < floors; k++) {
      const y = k * storey, h0 = y + 1.15, h1 = y + min(storey - 0.45, 2.75); if (h1 - h0 < 0.5 || q.l < 6) continue; block(light, "glass #46545c", P, 0.6, 0, q.l - 0.6, 0.06, h0, h1);
      for (let j = 0; j < n; j++) { const a = j * gap + 0.45, b = (j + 1) * gap - 0.45; block(s, "glass #46545c", P, a, 0, b, 0.06, h0, h1); s.bar("metal #dfe2e2", P((a + b) / 2, 0.08, h0), P((a + b) / 2, 0.08, h1), 0.06); if (open && j % 2 === 0) block(s, trim, P, a, 0.02, a + 1, 0.09, y + 0.05, y + min(storey - 0.5, 2.3)); }
      if (open && k) { for (const t of [s, light]) block(t, "concrete #c9c4b8", P, 0, 0, q.l, 1.9, y - 0.2, y); s.bar(trim, P(0, 1.85, y + 1), P(q.l, 1.85, y + 1), 0.07); s.bar(trim, P(0, 1.85, y + 0.55), P(q.l, 1.85, y + 0.55), 0.05); for (let t = 0; t <= q.l + 0.1; t += max(1.5, q.l / Math.ceil(q.l / 1.5))) s.bar(trim, P(min(t, q.l), 1.85, y), P(min(t, q.l), 1.85, y + 1), 0.05); }
    }
    for (let j = 0; j <= n; j++) { const t = min(q.l - 0.15, max(0.15, j * gap)); if (q.l > 6) s.bar("concrete #c9c4b8", P(t, 0.1, 0), P(t, 0.1, H - 0.3), 0.3); if (open && j % 2 === 0) s.bar("concrete #c9c4b8", P(t, 1.8, 0), P(t, 1.8, H - 0.1), 0.25); }
    if (open) for (const t of [s, light]) block(t, "concrete #d1cdc3", P, 0, 0, q.l, 2.2, H - 0.2, H);
  }
  const c = midOf(r); if (area(r) > 90 && holds(c, r)) for (const [d, w, m] of [[-1.6, 1.1, "paint #3a3d40"], [1.6, 1, "metal #aab0b2"]]) { const p = [c[0] + main.u[0] * d * 1.6, c[1] + main.u[1] * d * 1.6]; if (holds(p, r)) s.box(m, p[0], -p[1], w, w, G + H, G + H + 1.1); }
}
/** The wall around a plot, with a wide gate under a painted beam on the side of the nearest street. */
function schoolFence(s, light, plot, [wall, trim], solid) {
  const { side } = facing(plot, midOf(plot)), gate = side && { a: side.a, t: side.l / 2 };
  for (const q of sidesOf(plot)) {
    if (q.l < 1) continue; const own = gate && q.a[0] === gate.a[0] && q.a[1] === gate.a[1] && q.l > 12, runs = own ? [[0, gate.t - 3], [gate.t + 3, q.l]] : [[0, q.l]];
    for (const [t0, t1] of runs) { const n = max(1, Math.round((t1 - t0) / 12)); for (let i = 0; i < n; i++) {
      const a = lerp([t0], [t1], i / n)[0], b = lerp([t0], [t1], (i + 1) / n)[0], g = (t) => ground(...q.flat(t, 0)), hi = solid ? 2.3 : 0.7;
      if (built(q.flat((a + b) / 2, 0.3)) || onStreet(q.flat((a + b) / 2, 0), 0, 1.5)) continue;
      for (const t of [s, light]) t.bar(solid ? wall : trim, q.P(a, 0, g(a) + hi / 2 - 0.15), q.P(b, 0, g(b) + hi / 2 - 0.15), 0.2, hi + 0.3);
      if (!solid) { for (const h of [0.95, 2.1]) s.bar("metal #e4e6e6", q.P(a, 0, g(a) + h), q.P(b, 0, g(b) + h), 0.05); for (let t = a; t < b; t += 0.6) s.bar("metal #e4e6e6", q.P(t, 0, g(t) + 0.6), q.P(t, 0, g(t) + 2.15), 0.03); }
    } }
    if (own) { const g = max(ground(...q.flat(gate.t - 3, 0)), ground(...q.flat(gate.t + 3, 0))), P = (t, o, h) => q.P(gate.t + t, o, g + h); for (const t of [s, light]) { for (const k of [-1, 1]) t.bar(wall, P(k * 3.3, 0, -0.3), P(k * 3.3, 0, 3.6), 0.7); t.bar(trim, P(-3.7, 0, 3.9), P(3.7, 0, 3.9), 0.8, 0.6); } for (const k of [-1, 1]) for (let i = 0; i <= 6; i++) { const p = k * 2.95, o = -i * 0.45; s.bar("metal #4b5053", P(p, o, 0.1), P(p, o, 2.3), 0.05); } }
  }
}
/** Hospitals keep pale walls, and a band in the color their institution is known for. */
const CARE = { IMSS: ["paint #ece9e0", "paint #2f6b52"], ISSSTE: ["paint #efebe2", "paint #7c2f3a"], Cruz: ["paint #f3f1ec", "paint #c23a34"], Centro: ["paint #f0ede5", "paint #8a3440"] };
const school = (e, i) => () => {
  const s = shape(), light = shape(), care = e.kind === "h", paint = care ? CARE[e.name.split(" ")[0]] ?? ["paint #f0eee8", "paint #4a7fa5"] : SCHEMES[i % SCHEMES.length], rings = e.buildings.map((b) => ({ ...b, r: ccw(meters(b.ring)) })), plot = e.plot && ccw(meters(e.plot)), heart = plot ? midOf(plot) : midOf(rings[0].r);
  rings.forEach((b, k) => { const alone = !plot && !k, { side } = alone ? facing(b.r, xy(e.at)) : {}; classrooms(s, light, b.r, b.top, paint, alone ? { side, plain: true } : { plain: care });
    // A school without a plot on the map has its door on the street: a canopy, a wide glass door and steps.
    if (alone && side) { const g = max(ground(...side.a), ground(...side.b)), m = side.l / 2, w = min(3.2, side.l / 2 - 0.3), P = (t, o, h) => side.P(m + t, o, g + h); for (const t of [s, light]) block(t, paint[1], P, -w, 0, w, 1.8, 2.9, 3.4); block(s, "glass #2c3940", P, -w * 0.6, 0.04, w * 0.6, 0.16, 0.05, 2.6); for (const d of [-0.6, 0, 0.6]) s.bar("metal #dfe2e2", P(d * w, 0.2, 0.05), P(d * w, 0.2, 2.6), 0.08); for (const d of [-1, 1]) s.bar("concrete #c9c4b8", P(d * (w - 0.15), 1.6, -0.2), P(d * (w - 0.15), 1.6, 2.9), 0.2); } });
  for (const [kind, ring] of e.courts) for (const t of [s, light]) court(t, ring, kind);
  if (plot) schoolFence(s, light, plot, paint, e.kind === "c");
  return { s, light, at: heart };
};

// ---------------------------------------------------------------- Fuel stations and car dealerships
/** Fuel stations, each group within 430 m as one model, and the showrooms of the dealerships. */
const [FUEL, DEALERS] = ["fuel", "dealers"].map((f) => JSON.parse(readFileSync(new URL(`./culiacan-${f}.json`, import.meta.url), "utf8")));
/** The band around a canopy and the line under it. */
const PUMPS = { pemex: ["#1f7a4a", "#c8322f"], chevron: ["#2b5ea8", "#c8322f"], arco: ["#2a5fb0", "#d9572f"], redpetroil: ["#c4302b", "#f1efe9"], smartgas: ["#3f9b57", "#f1efe9"], quickgas: ["#e08a2c", "#f1efe9"], soriana: ["#c4302b", "#4f8a45"], hidrosina: ["#2f6fb0", "#6aa84f"], rendichicas: ["#c2407a", "#f1efe9"], petroaguila: ["#24477f", "#e3b23c"], fajadeoro: ["#d9a62e", "#2c2c2c"], daka: ["#c4302b", "#2c2c2c"], diamante: ["#3a6ea5", "#f1efe9"], otra: ["#e9e7e1", "#3f7f6a"] };
/** The narrowest box around an outline along its longest side: its middle, direction and half sizes. */
function boxOf(r) { const q = sidesOf(r).reduce((a, b) => (b.l > a.l ? b : a)), t = r.map((p) => (p[0] - q.a[0]) * q.u[0] + (p[1] - q.a[1]) * q.u[1]), v = r.map((p) => (p[0] - q.a[0]) * q.n[0] + (p[1] - q.a[1]) * q.n[1]), [t0, t1, v0, v1] = [min(...t), max(...t), min(...v), max(...v)], c = q.flat((t0 + t1) / 2, (v0 + v1) / 2); return { c, u: q.u, n: q.n, L: (t1 - t0) / 2, W: (v1 - v0) / 2, at: (a, b) => [c[0] + q.u[0] * a + q.n[0] * b, c[1] + q.u[1] * a + q.n[1] * b] }; }
const fuel = (group) => () => {
  const s = shape(), light = shape(), both = [s, light];
  for (const o of group.stations) {
    const [band, line] = (PUMPS[o.brand] ?? PUMPS.otra).map((c) => `paint ${c}`);
    o.canopies.forEach((ring, first) => {
      const b = boxOf(ccw(meters(ring))), g = max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ground(...b.at(x * b.L, y * b.W)))), P = (t, v, h) => { const [x, y] = b.at(t, v); return [x, g + h, -y]; }, H = 5.1, W = b.W, L = b.L;
      for (const t of both) { t.skin("paint #f1efe9", [H, H + 0.85].map((h) => [[-L, -W], [L, -W], [L, W], [-L, W]].map(([x, y]) => P(x, y, h))), { base: true }); for (const k of [-1, 1]) { t.bar(band, P(-L - 0.05, k * (W + 0.04), H + 0.5), P(L + 0.05, k * (W + 0.04), H + 0.5), 0.12, 0.72); t.bar(band, P(k * (L + 0.04), -W, H + 0.5), P(k * (L + 0.04), W, H + 0.5), 0.12, 0.72); t.bar(line, P(-L, k * (W + 0.09), H + 0.05), P(L, k * (W + 0.09), H + 0.05), 0.1, 0.2); } }
      pave(s, ccw([[-L, -W], [L, -W], [L, W], [-L, W]].map(([x, y]) => b.at(x, y))), "concrete #b9b5ab", 0.07); const n = max(1, Math.round((2 * L - 2) / 7)), rows = W > 7 ? [-W / 2, W / 2] : [0];
      for (const v of rows) for (let i = 0; i < n; i++) {
        const t = -L + ((i + 0.5) * 2 * L) / n; for (const q of both) q.bar("paint #e4e2dc", P(t, v, -0.2), P(t, v, H), 0.4); s.bar("concrete #d9d5ca", P(t - 1.9, v, 0.14), P(t + 1.9, v, 0.14), 1.1, 0.24);
        for (const d of [-1.1, 1.1]) { s.bar("paint #eceae4", P(t + d - 0.35, v, 1), P(t + d + 0.35, v, 1), 0.5, 1.5); s.bar(band, P(t + d - 0.36, v, 1.95), P(t + d + 0.36, v, 1.95), 0.54, 0.4); s.bar("glass #2b343a", P(t + d - 0.2, v, 1.4), P(t + d + 0.2, v, 1.4), 0.54, 0.32); } for (const d of [-2, 2]) s.bar(line, P(t + d, v, 0), P(t + d, v, 0.8), 0.12);
        s.bar("lamp #fff4dc", P(t - 1, v, H - 0.05), P(t + 1, v, H - 0.05), 0.6, 0.06);
      }
      if (!first) { // The tall price board, left blank, at the corner by the street.
        const near = STREETS.map((q) => ({ q, far: besideLine(b.c, q.line).far })).sort((x, y) => x.far - y.far)[0].q, spots = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => b.at(x * (L + 1.6), y * (W + 1.6))).map((p) => ({ p, far: besideLine(p, near.line).far })).filter((q) => q.far > near.w + 0.8 && !built(q.p)).sort((x, y) => x.far - y.far)[0];
        if (spots) { const [x, y] = spots.p, e = ground(x, y), U = (d, h) => [x + b.u[0] * d, e + h, -(y + b.u[1] * d)]; for (const t of both) { t.bar("paint #e4e2dc", U(-0.75, 0), U(-0.75, 6.4), 0.2); t.bar("paint #e4e2dc", U(0.75, 0), U(0.75, 6.4), 0.2); t.bar(band, U(-0.95, 5.7), U(0.95, 5.7), 0.3, 1.5); t.bar("paint #f1efe9", U(-0.85, 4), U(0.85, 4), 0.24, 1.7); } }
      }
    });
    if (o.shop) { const r = ccw(meters(o.shop)), { side } = facing(r, midOf(ccw(meters(o.canopies[0])))); classrooms(s, light, r, 3.8, ["paint #ece9e1", band], { side, plain: true }); }
  }
  return { s, light, at: xy(group.at) };
};
/** The color of a dealership's band, and of the frame around its door. */
const MAKES = { ford: "#23508f", audi: "#2a2c2e", bmw: "#2f74b5", mini: "#232527", chrysler: "#2f3336", gmc: "#a8322e", chevrolet: "#c9a13a", cadillac: "#2a2c2e", vw: "#1f3f73", hyundai: "#1f4a7f", jac: "#b8322e", kia: "#24282b", mazda: "#24282b", mg: "#b8322e", mitsubishi: "#c4302b", nissan: "#b52d34", peugeot: "#23344f", renault: "#2b2d2f", suzuki: "#2a56a0", toyota: "#c4302b", honda: "#c23a34", mercedes: "#26292c", acura: "#2f3336", otra: "#56636c" };
const dealer = (e, i) => () => {
  const s = shape(), light = shape(), both = [s, light], r = ccw(meters(e.ring)), band = `paint ${MAKES[e.brand] ?? MAKES.otra}`, H = min(12, max(5.2, e.top ?? 6)), gs = r.map((q) => ground(...q)), G = max(...gs), low = min(...gs) - 0.6, up = (h) => r.map((q) => [q[0], h, -q[1]]), { side, near } = facing(r, xy(e.at)), W = "metal #d9dbda";
  for (const t of both) { t.skin(W, [up(low), up(G + H)], { cap: false }); lid(t, "concrete #aaa59a", r, G + H); parapet([t], r, G + H, W, 0.6); }
  for (const q of sidesOf(r)) {
    const main = side && q.a[0] === side.a[0] && q.a[1] === side.a[1], P = (t, o, h) => q.P(t, o, G + h), h1 = min(H - 1.5, 5); if (q.l < 5) continue;
    if (main || (side && q.l > 6 && q.n[0] * side.n[0] + q.n[1] * side.n[1] > -0.3)) { const l0 = main ? 0.5 : q.l * 0.05, l1 = main ? q.l - 0.5 : q.l * 0.95; for (const t of both) block(t, "glass #3d5160", P, l0, 0, l1, 0.08, 0.15, h1); const n = max(1, Math.round((l1 - l0) / 2.4)); for (let k = 0; k <= n; k++) { const t = l0 + ((l1 - l0) * k) / n; s.bar("metal #c9cdce", P(t, 0.12, 0.15), P(t, 0.12, h1), 0.07); } s.bar("metal #c9cdce", P(l0, 0.12, 2.7), P(l1, 0.12, 2.7), 0.07); for (const t of both) block(t, main ? band : "metal #e9eaea", P, 0, 0, q.l, main ? 0.9 : 0.25, h1, min(H - 0.1, h1 + 1.3)); }
    else for (let t = 2; t + 2.4 < q.l; t += 6) block(s, "glass #46545c", P, t, 0, t + 2.4, 0.06, H * 0.55, H * 0.55 + 1);
    if (main) { const c = q.l / 2, w = min(3.4, q.l / 3); for (const t of both) { for (const k of [-1, 1]) block(t, band, P, c + k * w - 0.35, 0, c + k * w + 0.35, 2.4, -0.3, H + 0.7); block(t, band, P, c - w - 0.35, 0, c + w + 0.35, 2.4, H, H + 0.7); } block(s, "glass #26323a", P, c - 1.5, 0.08, c + 1.5, 0.2, 0.05, 2.6);
      // New cars in a row in front, where there is room before the street.
      for (let t = 2, k = i; t < q.l - 1.5; t += 3.1, k++) { if (Math.abs(t - c) < w + 1) continue; const p = q.flat(t, 5.6); if (besideLine(p, near.q.line).far < near.q.w + 3.4 || onStreet(p, 2.6) || [3, 5.6, 8].some((d) => built(q.flat(t, d)))) continue; car(s, p, q.n, PAINTS[k % PAINTS.length]); } }
  }
  return { s, light, at: midOf(r) };
};

// ---------------------------------------------------------------- Shopping plazas, fire stations, police, prosecutors and courts
const [PLAZAS, PUBLIC] = ["plazas", "public"].map((f) => JSON.parse(readFileSync(new URL(`./culiacan-${f}.json`, import.meta.url), "utf8")));
/** The blank bands over the shops of a plaza, and the walls of the plazas. */
const BANDS = ["#b5443a", "#2f5f8f", "#e0a83a", "#3f7a55", "#4a4d52", "#7a4a6b", "#d8d4ca", "#c07a35", "#2b8a92"].map((c) => `paint ${c}`), FRONTS = ["#ece6d8", "#e3d2b4", "#e9e7e1", "#d9c3a2", "#e6d9c8", "#dcd9d1"].map((c) => `paint ${c}`);
/** Where the chains' shops already have their front on a wall, so a plaza leaves that part to them. */
const HOSTED = Object.entries(SHOPS).flatMap(([key, groups]) => groups.flatMap((g) => g.shops.filter((o) => o.host).map((o) => ({ p: xy(o.at), wide: LOOKS[key].wide, host: meters(o.host) }))));
const plaza = (e, i) => () => {
  const s = shape(), light = shape(), both = [s, light], wall = FRONTS[i % FRONTS.length];
  e.buildings.forEach((b, k) => {
    const r = ccw(meters(b.ring)), H = min(30, max(4.6, b.top ?? 5.5)), gs = r.map((q) => ground(...q)), G = max(...gs), low = min(...gs) - 0.6, up = (h) => r.map((q) => [q[0], h, -q[1]]), { side, near } = facing(r, k ? midOf(r) : xy(e.at)), shops = HOSTED.filter((o) => len(midOf(o.host), midOf(r)) < 4).map((o) => ({ ...o, q: facing(o.host, o.p).side }));
    for (const t of both) { t.skin(wall, [up(low), up(G + H)], { cap: false }); lid(t, "concrete #aaa59a", r, G + H); parapet([t], r, G + H, wall, 0.7); } if (!side) return;
    for (const q of sidesOf(r)) {
      const P = (t, o, h) => q.P(t, o, G + h), main = q.a[0] === side.a[0] && q.a[1] === side.a[1], open = q.l > 6 && (main || (q.n[0] * side.n[0] + q.n[1] * side.n[1] > -0.3 && !built(q.flat(q.l / 2, 4)))); if (q.l < 3) continue;
      if (!open) { for (let t = 4; t + 1.6 < q.l; t += 9) block(s, "metal #9da2a4", P, t, 0, t + 1.6, 0.05, 0, 2.3); continue; }
      const n = max(1, Math.round(q.l / 5.2)), gap = q.l / n, taken = shops.filter((o) => o.q && len(o.q.a, q.a) + len(o.q.b, q.b) < 0.2).map((o) => { const w = min(o.wide, q.l - 0.4), t = min(q.l - w - 0.2, max(0.2, (o.p[0] - q.a[0]) * q.u[0] + (o.p[1] - q.a[1]) * q.u[1] - w / 2)); return [t, t + w]; }), y1 = min(H - 0.3, 4.35), y0 = 3.1;
      for (let j = 0; j < n; j++) {
        const a = j * gap, z = a + gap, off = taken.some(([x, y]) => x < z && y > a), band = BANDS[(i * 3 + k * 2 + j * 5 + (j >> 2)) % BANDS.length];
        if (!off) { for (const t of both) { block(t, "glass #3d4d55", P, a + 0.3, 0, z - 0.3, 0.08, 0.35, 2.8); block(t, band, P, a + 0.25, 0, z - 0.25, 0.3, y0, y1); } block(s, "glass #26323a", P, a + gap / 2 - 0.55, 0.06, a + gap / 2 + 0.55, 0.14, 0.03, 2.4); for (const d of [-0.55, 0.55]) s.bar("metal #d5d9da", P(a + gap / 2 + d, 0.15, 0.03), P(a + gap / 2 + d, 0.15, 2.8), 0.06); s.bar("metal #c9cdce", P(a + 0.3, 0.1, 2.45), P(z - 0.3, 0.1, 2.45), 0.05); s.bar(wall, P(a, 0.12, 0), P(a, 0.12, y1), 0.36); }
        for (let y = 4.9; y + 1.7 < H; y += 3.5) { block(s, "glass #46545c", P, a + 0.7, 0, z - 0.7, 0.07, y, y + 1.5); s.bar("metal #dfe2e2", P(a + gap / 2, 0.09, y), P(a + gap / 2, 0.09, y + 1.5), 0.06); }
        if (j % 2 === 0 && main) { const p = q.flat(a + gap / 2, 5.8); if (besideLine(p, near.q.line).far > near.q.w + 3.2 && !onStreet(p, 2.6) && ![2.5, 5.8, 8.6].some((d) => built(q.flat(a + gap / 2, d)))) car(s, p, q.n, PAINTS[(i + j) % PAINTS.length]); }
      }
      for (let y = 4.9; y + 1.7 < H; y += 3.5) block(light, "glass #46545c", P, 0.7, 0, q.l - 0.7, 0.07, y, y + 1.5);
      if (!taken.length) for (const t of both) block(t, "concrete #cfcbc1", P, 0, 0, q.l, 1.5, 2.88, 3.05); s.bar("concrete #cfcbc1", P(q.l, 0.12, 0), P(q.l, 0.12, y1), 0.36);
    }
    const c = midOf(r), n = min(8, 1 + Math.floor(area(r) / 260)); for (let j = 0; j < n; j++) { const p = [c[0] + side.u[0] * (j - (n - 1) / 2) * 7, c[1] + side.u[1] * (j - (n - 1) / 2) * 7]; if (holds(p, r)) s.box("metal #aab0b2", p[0], -p[1], 1.7, 1.3, G + H, G + H + 1); }
  });
  return { s, light, at: xy(e.at) };
};
/** Fire stations, police, prosecutors and courts: walls and trim. */
const CIVIC = { b: ["paint #efe9dc", "paint #b8322c"], p: ["paint #eceeee", "paint #23406f"], f: ["paint #e9e7e0", "paint #5a2e3a"], j: ["paint #ece6d8", "paint #6b5138"] };
const civic = (e) => () => {
  const s = shape(), light = shape(), both = [s, light], [wall, trim] = CIVIC[e.kind];
  e.buildings.forEach((b, k) => {
    const r = ccw(meters(b.ring)), { side: q, near } = facing(r, k ? midOf(r) : xy(e.at)); classrooms(s, light, r, b.top, [wall, trim], { side: q, plain: true }); if (k || !q) return;
    const g = max(ground(...q.a), ground(...q.b)), m = q.l / 2, w = min(e.kind === "j" ? 6 : 3.6, q.l / 2 - 0.3), top = max(3.3, b.top ?? 3.6), P = (t, o, h) => q.P(t, o, g + h);
    if (e.kind === "b") { // Wide red doors for the engines, and one engine in front where there is room.
      const n = max(1, min(4, Math.floor((q.l - 1) / 4.8))), from = m - (n * 4.8) / 2, h = min(3.9, top - 0.3); for (let i = 0; i < n; i++) { const a = from + i * 4.8 + 0.45, z = a + 3.9; for (const t of both) block(t, trim, P, a, 0, z, 0.16, -0.1, h); for (let y = 0.7; y < h - 0.2; y += 0.7) s.bar("paint #8f2621", P(a, 0.18, y), P(z, 0.18, y), 0.05); block(s, "glass #46545c", P, a + 0.4, 0.1, z - 0.4, 0.2, h * 0.55, h * 0.55 + 0.45); s.bar("paint #f1efe9", P(a - 0.2, 0.14, -0.1), P(a - 0.2, 0.14, h), 0.25); }
      const at = (d) => q.flat(from + 2.4, d); if ([2, 5.5, 9].every((d) => !built(at(d)) && !onStreet(at(d), 0.6))) { const T = (t, o, y) => { const [x, z] = q.flat(from + 2.4 + t, o); return [x, ground(...at(5.5)) + y, -z]; }; for (const t of both) { block(t, "paint #c22f29", T, -1.2, 2.2, 1.2, 7, 0.6, 2.9); block(t, "paint #c22f29", T, -1.2, 7.1, 1.2, 9, 0.6, 2.7); } block(s, "paint #f1efe9", T, -1.23, 2.2, 1.23, 9.02, 1.2, 1.4); block(s, "glass #26323a", T, -1.1, 8.9, 1.1, 9.06, 1.6, 2.5); s.bar("metal #c9cdce", T(-0.4, 2.2, 3.1), T(-0.4, 8, 3.1), 0.1); s.bar("metal #c9cdce", T(0.4, 2.2, 3.1), T(0.4, 8, 3.1), 0.1); for (let o = 2.4; o < 8; o += 0.5) s.bar("metal #c9cdce", T(-0.4, o, 3.1), T(0.4, o, 3.1), 0.06); for (const x of [-1.15, 1.15]) for (const o of [3.4, 8]) block(s, "paint #232527", T, x - 0.15, o - 0.5, x + 0.15, o + 0.5, 0, 1); }
      return;
    }
    for (const t of both) block(t, trim, P, m - w, 0, m + w, 2.4, min(3, top - 0.4), min(3.6, top + 0.2)); block(s, "glass #2c3940", P, m - w * 0.6, 0.06, m + w * 0.6, 0.18, 0.05, 2.6); for (const d of [-0.6, -0.2, 0.2, 0.6]) s.bar("metal #dfe2e2", P(m + d * w, 0.22, 0.05), P(m + d * w, 0.22, 2.6), 0.07);
    const n = e.kind === "j" ? 5 : 2; for (let i = 0; i < n; i++) { const t = m - w + 0.25 + ((2 * w - 0.5) * i) / (n - 1); for (const v of both) v.bar(e.kind === "j" ? "stone #d8cdb8" : "concrete #c9c4b8", P(t, 2.1, -0.3), P(t, 2.1, min(3, top - 0.4)), e.kind === "j" ? 0.45 : 0.28); } for (let i = 0; i < 3; i++) block(s, "concrete #c9c4b8", P, m - w, 0, m + w, 2.4 + i * 0.35, -0.5, 0.02 - i * 0.12);
    for (let t = 2.5; t < q.l - 2; t += 3.2) { if (Math.abs(t - m) < w + 1.4) continue; const p = q.flat(t, 6); if (besideLine(p, near.q.line).far < near.q.w + 3.4 || onStreet(p, 2.6) || [3, 6, 8.5].some((d) => built(q.flat(t, d)))) continue; car(s, p, q.n, e.kind === "p" ? "paint #eceeee" : PAINTS[Math.round(t) % PAINTS.length]); }
  });
  return { s, light, at: xy(e.at) };
};

// ---------------------------------------------------------------- Bus stops
/** The stops that OpenStreetMap has, each group within 430 m as one model. */
const STOPS = JSON.parse(readFileSync(new URL("./culiacan-bus.json", import.meta.url), "utf8"));
const busStops = (group) => () => {
  const s = shape(), light = shape(), GREEN = "paint #2f6b52", M = "metal #8d9396";
  for (const o of group.stops) {
    const p = xy(o.at), { near } = facing([[p[0] - 5, p[1] - 5], [p[0] + 5, p[1] - 5], [p[0] + 5, p[1] + 5], [p[0] - 5, p[1] + 5]], p), l = near.q.line.slice(1).map((b, i) => [near.q.line[i], b]).sort((a, b) => besideLine(p, a).far - besideLine(p, b).far)[0], u = [(l[1][0] - l[0][0]) / len(...l), (l[1][1] - l[0][1]) / len(...l)]; let n = [-u[1], u[0]]; if ((p[0] - l[0][0]) * n[0] + (p[1] - l[0][1]) * n[1] < 0) n = [-n[0], -n[1]];
    const out = max(0, near.q.w + 1.6 - besideLine(p, l).far), c = [p[0] + n[0] * out, p[1] + n[1] * out], g = ground(...c), P = (t, v, h) => [c[0] + u[0] * t + n[0] * v, g + h, -(c[1] + u[1] * t + n[1] * v)];
    for (const t of [s, light]) { t.bar(M, P(-2.4, -0.4, -0.2), P(-2.4, -0.4, 2.9), 0.09); t.bar(GREEN, P(-2.4, -0.7, 2.55), P(-2.4, -0.1, 2.55), 0.06, 0.6); } s.bar("paint #f1efe9", P(-2.4, -0.6, 2.55), P(-2.4, -0.2, 2.55), 0.08, 0.36);
    if (o.roof) { for (const t of [s, light]) { block(t, GREEN, P, -2, -0.6, 2, 1.1, 2.55, 2.7); for (const k of [-1.8, 1.8]) t.bar(M, P(k, 0.9, -0.2), P(k, 0.9, 2.55), 0.1); } block(s, "glass #9fb2b8", P, -1.8, 0.92, 1.8, 0.98, 0.5, 2.2); s.bar("metal #6d7276", P(-1.4, 0.5, 0.45), P(1.4, 0.5, 0.45), 0.4, 0.07); for (const k of [-1.1, 1.1]) s.bar(M, P(k, 0.5, 0), P(k, 0.5, 0.42), 0.08); }
  }
  return { s, light, at: xy(group.at) };
};

const S360 = (page) => `https://www.sinaloa360.com/${page}/ (Fotografía: Miguel Angel Victoria / Sinaloa 360, CC BY 4.0)`, FROM = "Outlines and paths are from OpenStreetMap.";
const ALL = {
  "plazuela-obregon": { make: square, open: true, building: "w1480969314", name: "Quiosco de la Plazuela Obregón", notes: `${FROM} The bandstand's shape and colors are estimated from ${photo("Kiosko de la Obregon.jpg")}, and the side with its steps is a guess. The paving, planted beds and benches of the square and the paving of Paseo del Ángel are simplified, with estimated widths and colors.` },
  "mia-culiacan": { make: mia, building: "w292374355", name: "Museo y Teatro MIA", notes: `${FROM} The glass front with its slanted braces, the beam and the balcony are drawn from ${photo("Teatro MIA.jpg")}. The height of about 15.5 m is from Google Open Buildings 2.5D Temporal (2023). The other sides are plain.` },
  "parque-revolucion-culiacan": { make: revolution, open: true, building: "w183266131", name: "Parque Revolución", notes: `${FROM} The clock tower is drawn from ${photo("Torre reloj monumental del Parque Revolución.jpg")}. Its height of about 11 m and its place beside the mapped fountain are estimated. The chess tables are from ${photo("Mesas de ajedrez al aire libre.jpg")}, and their places are estimated.` },
  "la-lomita-culiacan": { make: lomita, building: "w281789881", name: "La Lomita", notes: `${FROM} The folded roof, the entrance and the tall windows are drawn from photos at ${S360("la-lomita")} and ${photo("Vista panorámica de Culiacán.jpg")}. Heights of 19 to 22 m are estimated from its length on the map. The pictures in the stained glass are works of art, so the glass is plain. The low annex at the south end is left out.` },
  "la-lomita-terraza": { make: terrace, open: true, building: "w281789883", name: "Mirador de La Lomita", notes: `${FROM} The cross, the railing, the clipped trees and the stairs are drawn from photos at ${S360("la-lomita")}. The cross's height of about 33 m, its place and the places of the trees are estimated.` },
  "estadio-dorados": { make: dorados, open: true, building: "w665630739", name: "Estadio Dorados", notes: `${FROM} The stands, the roof and the colors are drawn from photos at ${S360("estadio-banorte-los-dorados-sinaloa")}. All heights are estimated, with Google Open Buildings 2.5D Temporal (2023) as a guide. Advertising is left out.` },
  "aeropuerto-terminal": { make: terminal, building: "w27033890", name: "Aeropuerto Internacional de Culiacán", gates: () => { const { flat } = airport(), to = (p) => { const [x, y] = flat(p); return [LAT + y / KY, LON + x / KX].map((v) => Math.round(v * 1e7) / 1e7); }; return [{ width: 20, height: 3.4, ends: [[20, -21], [-30.5, -21]].map(to) }]; }, notes: `${FROM} The porch, its two round glass stairs, the arched roof and the glass front toward the planes are drawn from photos at ${S360("aeropuerto-internacional-de-culiacan")}. The height of about 12.6 m agrees with Google Open Buildings 2.5D Temporal (2023). Lettering, logos and the statue are left out.` },
  "aeropuerto-plataforma": { make: apron, open: true, building: "w27033880", name: "Plataforma del Aeropuerto de Culiacán", notes: `${FROM} Plain planes without an airline's colors stand at mapped stands. The walkways, the control tower (about 19 m) and the mast are drawn from photos at ${S360("aeropuerto-internacional-de-culiacan")}, and their sizes and places are estimated, as are the carts.` },
  ...Object.fromEntries(["sur", "centro", "norte"].map((part, i) => [`aeropuerto-pista-${part}`, { make: runway(i), open: true, partly: true, building: "w27033852", name: "Pista del Aeropuerto de Culiacán", notes: `${FROM} Its 45 m of width and 2,300 m between the thresholds are from https://www.airport-technology.com/projects/federal-de-bachigualato-international-airport-culiacn-airport/. The map's line is 124 m longer, and which end those meters belong to is estimated. Markings, lights and the widths of the taxiways are typical ones.` }])),
  "aeropuerto-estacionamiento": { make: airportParking, open: true, building: "w417053853", name: "Estacionamiento del Aeropuerto de Culiacán", notes: `${FROM} The lines of the bays, the lamps and the sails over the path are estimated.` },
  "estadio-tomateros": { make: tomateros, open: true, building: "w615782484", name: "Estadio de los Tomateros de Culiacán", notes: `${FROM} The stands, the roof in waves, the screen over the entrance and the scoreboard are drawn from photos at ${S360("estadio-de-los-tomateros-de-culiacan")} and simplified. All heights are estimated, with Google Open Buildings 2.5D Temporal (2023) as a guide. The field is placed by the shape of the outline.` },
  "puente-negro": { make: blackBridge, open: true, building: "w139144821", name: "Puente Negro", notes: `${FROM} The arched trusses, girders and piers are drawn from photos at ${S360("puente-negro-en-culiacan-sinaloa")}. The length of each truss (56 m), its height (11 m) and where the third one stands are estimated.` },
  "asta-monumental": { make: pole, open: true, building: "n1460579476", name: "Asta Monumental", notes: `Its place is from OpenStreetMap. The mast's 75 m, and 77 m with its lightning rod, are from the page below. Wikipedia gives 50 m for the whole program of such flagpoles, not for this one. Its thickness and base are estimated from photos at ${S360("asta-bandera-monumental")}. The flag is left out.` },
  "parque-constitucion": { make: constitution, open: true, building: "w469328712", name: "Parque Constitución", notes: `${FROM} The courts, fields and pools lie where the map has them. Their colors and lines are typical ones, and the roof over the pools is estimated from the satellites' 10 m.` },
  "parque-87-juegos": { make: fair, open: true, building: "w469330047", name: "Parque Culiacán 87", notes: `The Ferris wheel, the deck on scaffolding and the tables are drawn from ${photo("Parque 87.jpg")} (CC BY-SA 4.0), whose coordinates give the place. Heights and the exact spots are estimated.` },
  "parque-87-tobogan": { make: slide, open: true, building: "w1446639803", name: "Tobogán del Parque 87", notes: `${FROM} The slide's height of about 7.5 m and its colors are estimated.` },
  "parque-87-beisbol": { make: diamonds, open: true, building: "w1481441550", name: "Campos de béisbol del Parque 87", notes: `${FROM} Which corner is home is read from the shape of each field.` },
  "central-estacionamiento": { make: parking, open: true, building: "w287835765", name: "Estacionamiento de la Central de Autobuses", notes: `${FROM} The lines of the bays are typical ones.` },
  "puente-bimodal": { make: () => bimodal(), open: true, building: "w230787298", name: "Puente Bimodal", road: { height: DECK1, width: 4.6, ends: BIMODAL }, notes: `${FROM} The masts and cables are drawn from photos at ${S360("parque-las-riberas-de-culiacan")} and ${S360("torre-tres-rios")}. The masts' height of about 15 m over the deck is estimated from them.` },
  "puente-arcos-tamazula": { make: arches, open: true, building: "w475153307", name: "Puente peatonal del río Tamazula", notes: `${FROM} The arches and the winding ramp are drawn from photos at ${S360("parque-las-riberas-de-culiacan")} and ${photo("Culiacan bridge2019.jpg")} (CC BY-SA 4.0), whose coordinates give the bridge. Heights are estimated.` },
  ...Object.fromEntries(Object.keys(STRETCH).map((k) => [`riberas-${k}`, { make: riverside(k), open: true, partly: true, building: k === "isla" ? "w132768064" : "r12140667", name: k === "isla" ? "Isla de Orabá" : "Parque Las Riberas", notes: `${FROM} The lanes and lines of the cycle path, its lamps, bins, the climbing frame and the painted skate park are drawn from photos at ${S360("parque-las-riberas-de-culiacan")}. The widths of the paths, the distance between lamps, the size of the skate park and the heights of the footbridges are estimated. Walks that no photo shows have plain colors.` }])),
  "puente-humaya": { make: () => bimodal(HUMAYA, DECK2, [[0.09, 13], [0.36, 14.5], [0.64, 14.5], [0.91, 13]]), open: true, building: "w1067696347", name: "Puente peatonal del río Humaya", road: { height: DECK2, width: 4.6, ends: HUMAYA }, notes: `${FROM} The white masts and cables are drawn from aerial photos at ${S360("parque-las-riberas-de-culiacan")}, which show it beside its sister, Puente Bimodal. The number of masts, their height and the deck's are estimated.` },
  "quintas-acueducto": { make: aqueduct, open: true, building: "w139610113", name: "Arcos de Las Quintas", notes: `The wall of arches on the median of Bulevar Xicoténcatl, whose outline is from INEGI. Only news photos show it (luznoticias.mx, July 22, 2023, and tusbuenasnoticias.com), so they served for its general shape and color, and nothing was copied. They show about 17 arches. The 24 drawn here, the height of about 3.1 m and where the wall starts and ends are estimated.` },
  "quintas-fuente": { make: archFountain, building: "w139632202", name: "Fuente de los Arcos de Las Quintas", notes: `Outline: Overture Maps. The four arches, the brick and the white basin follow one news photo (luznoticias.mx, July 22, 2023) for their general shape. Nothing was copied. The height of about 5 m is estimated from the cars beside it.` },
  "quintas-chimenea": { make: chimney, open: true, building: "w139632250", name: "El Pitón de La Aurora", notes: `The round street is from OpenStreetMap. The chimney's foot with eight sides, its shaft and crown follow news photos (luznoticias.mx, July 22, 2023, and tusbuenasnoticias.com, May 25, 2026) for their general shape. Nothing was copied. No source gives its height, so the 19 m are estimated from the width of the island.` },
  "quintas-camellones-sur": { make: xicotencatl(false), open: true, partly: true, building: "w139610113", name: "Bulevar Xicoténcatl", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "quintas-camellones-norte": { make: xicotencatl(true), open: true, partly: true, building: "w139632202", name: "Bulevar Xicoténcatl", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "aguaruto-penitenciaria": { make: prison, open: true, building: "w1100700995", name: "Centro Penitenciario de Aguaruto", notes: `OpenStreetMap has no outline of the prison yet, so this uses the number of the street beside it. Name and spot: INEGI's DENUE (2026). Blocks: Overture Maps, as high as Google Open Buildings 2.5D Temporal (2023) reads. Which blocks belong to it, the line of the wall and its 5 m are estimated, and colors and windows are typical ones. Watchtowers, gates and everything inside are left out on purpose.` },
  "costco": { make: costco, building: "w314799262", replaces: ["w615721288"], name: "Costco", notes: `${FROM} The height of about 11 m is from Google Open Buildings 2.5D Temporal (2023). No open photo of it was found, so the panels, their colors, the porch and what stands on the roof are typical ones. Its signs are left out.` },
  "costco-estacionamiento": { make: () => carPark(ZONES.costco, { solid: [ZONES.costco.porch, ZONES.costco.pumps] }), open: true, building: "w592841643", name: "Estacionamiento de Costco", notes: `${FROM} The aisles are the map's. The bays beside them, the lamps and the plain cars are estimated.` },
  "costco-gasolinera": { make: pumps, open: true, building: "w1464251250", name: "Gasolinera de Costco", notes: `${FROM} The roof's outline and the lanes are the map's. Its height, posts and pumps are typical ones, and its signs are left out.` },
  "forum-estacionamiento": { make: forumPark, open: true, building: "w139817196", name: "Estacionamiento de Forum Culiacán", notes: `${FROM} The aisles are the map's. The clipped trees in yellow curbs, the palms and the white lamps are drawn from photos at ${S360("forum-culiacan")}. The white parking deck beside the store is from an aerial photo at ${S360("parque-las-riberas-de-culiacan")}, and its outline is read from Google Open Buildings 2.5D Temporal (2023). Their places, the bays and the plain cars are estimated.` },
  "uas-deportes": { make: uasSports, open: true, building: "w291847753", name: "Ciudad Universitaria", notes: `${FROM} The ballparks and their stands, the track, the pool, the blue masts, the clipped trees and the orange gate follow aerial photos at ${S360("universidad-autonoma-de-sinaloa")}. The sizes of the stands, the exact spots of the masts and trees, the parking bays and the cars are estimated. Lettering is left out.` },
  "uas-polideportivo": { make: sportsHall, building: "w268795875", replaces: ["w268795875"], name: "Polideportivo de la UAS", notes: `${FROM} The vault, its white ribs, the blue base and the glass ends follow an aerial photo at ${S360("universidad-autonoma-de-sinaloa")}. The height of about 15 m is from Google Open Buildings 2.5D Temporal (2023). The number of ribs and windows is estimated.` },
  "uas-andadores": { make: uasWalks, open: true, building: "w132768116", name: "Universidad Autónoma de Sinaloa", notes: `${FROM} The walks, service roads and car parks of Ciudad Universitaria are the map's. Their widths, the lamps, the bays and the plain cars are estimated.` },
  "uadeo-teatro-lince": { make: lince, building: "w1570572652", replaces: ["w1570572652"], name: "Teatro Lince", notes: `${FROM} The leaning red frame, the glass front, the steps and the paved square follow photos at ${S360("universidad-de-occidente")}, without the lettering. The height of about 22 m of the stage tower is from Google Open Buildings 2.5D Temporal (2023). That the front looks south, and the sides and the back, are estimated.` },
  "uadeo-campus": { make: uadeo, open: true, building: "w131575198", name: "Universidad Autónoma de Occidente", notes: `${FROM} The walks, service roads, car park, track and ball field of the UAdeO are the map's. The bays, lamps, clipped trees and plain cars are estimated.` },
  "tec-monterrey-campus": { make: tec, open: true, building: "w584077531", name: "Tecnológico de Monterrey", notes: `${FROM} The sports fields, the aisles of the car park and one walk are the map's. The paved walks, black lamps with white globes and benches follow photos at ${S360("campus-sinaloa-del-tec-de-monterrey")}, and their places are estimated.` },
  "tecnologico-culiacan-campus": { make: itc, open: true, building: "w177421427", name: "Tecnológico de Culiacán", notes: `${FROM} The service roads and the ball field of the Tecnológico de Culiacán are the map's. No openly licensed photo was found, so the covered walks between the halls are estimated.` },
  "use-estacionamiento": { make: usePark, open: true, building: "w191518825", name: "Estacionamiento de la Unidad de Servicios Estatales", notes: `${FROM} The car park, its aisles and the walk to the door are the map's. The bays, the lamps and the plain cars are estimated.` },
  "jardin-botanico-senderos": { make: garden, open: true, building: "w293249494", name: "Jardín Botánico Culiacán", notes: `${FROM} The paths and the car park are the map's. The pergola, the mound under a white disc, the red gate and the bamboo follow photos at ${S360("jardin-botanico-culiacan")}. The mound stands where Google Open Buildings 2.5D Temporal (2023) shows a roof of about 10 m. The spots of the pergola, the gate and the bamboo are estimated. The garden's artworks are left out.` },
  "palacio-gobierno-explanada": { make: palaceSquare, open: true, building: "w292128694", name: "Explanada del Palacio de Gobierno", notes: `${FROM} The lawns, the walks and the edge of the square are the map's. The dark plates, the low walls and the steps follow an aerial photo at ${S360("palacio-de-gobierno-de-sinaloa")}. The lamps, the clipped trees and the size of the plates are estimated. The flagpole stands bare.` },
  "ayuntamiento-jardin": { make: cityHallGarden, open: true, building: "w292374363", name: "Jardín del Ayuntamiento", notes: `The two fountains, the white fence, the brick walk, the lamps and the paved side under palms follow photos at ${S360("palacio-municipal-de-culiacan")}. Sizes and spacing are estimated. The advertising screen is left out, and the flagpole stands bare.` },
  "hotel-san-luis-lindavista": { make: hillHotel, building: "w292109049", replaces: ["w292109049", "w292109051"], name: "Hotel San Luis Lindavista", notes: `${FROM} The tower with its bands of glass, slanted bays and blue roof, the upper wing with its hanging glass box, and the pool follow aerial photos at ${S360("la-lomita")}, without the lettering. Heights follow Google Open Buildings 2.5D Temporal (2023). The inner courts, the back and the number of windows are estimated.` },
  "la-lomita-ladera": { make: lomitaHill, open: true, building: "w190387319", name: "Escalinata de La Lomita", notes: `${FROM} The stone wall with its lamps, the wide steps at the street, the lamp posts, the tents and the fence follow photos at ${S360("la-lomita")}. Their sizes and spacing are estimated. The wall looks lower than it is, since the ground here is smoother than the real hill.` },
  "galerias-san-miguel": { make: galerias, building: "w177421432", name: "Galerías San Miguel", notes: `${FROM} The plain pale boxes, the glass pyramids and the steel shades follow the background of aerial photos at ${S360("la-lomita")}, without signs. The heights of the parts follow Google Open Buildings 2.5D Temporal (2023). No open photo of the front was found, so the way in, the base and the parking deck are estimated.` },
  "puente-peatonal-galerias": { make: () => overpass([[3007.4, -1434.1], [3005.7, -1428.8], [3031.4, -1420.1], [3036, -1418.4]], [0, 63.6, 65.4, 70.8]), open: true, building: "w130718883", name: "Puente peatonal de Galerías", notes: `${FROM} Its height, posts and railings are estimated.` },
  "tecnologico-culiacan-frente": { make: itcFront, open: true, building: "w140045355", name: "Acceso del Tecnológico de Culiacán", notes: `${FROM} The edge of the campus and the service roads are the map's. No openly licensed photo was found, so the fence, the gates, the bays, the trees and the plain cars are estimated.` },
  "ley-tres-rios-estacionamiento": { make: leyPark, open: true, building: "w190387320", name: "Estacionamiento de Ley Tres Ríos", notes: `${FROM} The aisles are the map's. The shades over the bays follow an aerial photo at ${S360("parque-las-riberas-de-culiacan")}. Their places, the bays, the lamps and the plain cars are estimated.` },
  ...Object.fromEntries(Object.entries(ZONES.underpasses).map(([k, u]) => [`paso-${k}`, { make: underpass(k), open: true, building: u.way, name: u.name, notes: `${FROM} The covered stretch is as long as the map's tunnel. The map gives no depth, so the 7.2 m, the ramps of 62 to 70 m, the walls, the railings and the lamps are estimated.` }])),
  ...Object.fromEntries(Object.entries(ZONES.bridges).map(([k, b]) => [`vial-${k}`, { make: roadBridge(k), open: true, building: b.way, name: b.name, notes: `${FROM} The road's height is the map's estimate. Beams, wall piers and railings follow aerial photos of the city's river bridges at ${S360("parque-las-riberas-de-culiacan")}. The piers' places, the lamps and all sizes are estimated.` }])),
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
  "teatro-pablo-de-villavicencio": { make: theater, building: "w196585090", name: "Teatro Pablo de Villavicencio", notes: `The outline is from OpenStreetMap, and the heights of the hall and the stage are from Google Open Buildings 2.5D Temporal (2023). The closed ribbed block, the concrete eave, the glass and the steps follow a photo by the Instituto Sinaloense de Cultura at isic.gob.mx/con-mas-de-4-millones-de-pesos-remodelaran-camerinos-del-teatro-pablo-de-villavicencio. Its lettering is left out. The other sides and the forecourt are estimated.` },
  "explanada-culiacan": { make: explanada, open: true, building: "w1455082415", name: "Explanada Culiacán", notes: `The outline is from OpenStreetMap, and every hall's height is from Google Open Buildings 2.5D Temporal (2023), which also shows the open patios and the balloon. The glass front, dark steel and blue ribbed panels follow a news photo at bieninformado.mx/abre-sus-puertas-explanada-culiacan. The balloon is named at centrourbano.com/revista/inmobiliario/gicsa-explanada-culiacan-malltertainment. Its colors, the shades and the other walls are estimated. Signs are left out.` },
  "explanada-estacionamiento": { make: explanadaLots, open: true, building: "w773555480", name: "Estacionamiento de Explanada Culiacán", notes: `${FROM} The edges, bays, lamps, trees and plain cars are estimated around the aisles.` },
  "paseo-azahares": { make: azahares, open: true, building: "w1071943819", name: "Plaza Paseo Azahares", notes: `OpenStreetMap has only its aisles, so this uses the number of one of them. The plaza's spot is from Overture Maps' places and its address, Calzada Aeropuerto 7071, from arcomexico.com/arco-mexico-paseo-azahares. Outlines are from Overture Maps and heights from Google Open Buildings 2.5D Temporal (2023). Colors, umbrellas, lattice and the tall slab follow photos on that page. Signs are left out, and the sides that no photo shows are estimated.` },
  "hospital-angeles": { make: hospital, building: "w290641332", name: "Hospital Ángeles Culiacán", notes: `The outline and its six floors are from OpenStreetMap, and the height of each wing from Google Open Buildings 2.5D Temporal (2023). The white walls with long rows of windows follow a photo at tusbuenasnoticias.com/noticias/sinaloa/2026/10/01/65184-hospital-angeles-culiacan-inaugura-nueva-torre-de-alta-especialidad, where only one side shows. The rest is estimated.` },
  "hospital-angeles-torres": { make: hospitalTowers, building: "w290641334", name: "Torres de consultorios del Hospital Ángeles", notes: `The older tower's outline is from OpenStreetMap and its height from Google Open Buildings 2.5D Temporal (2023). The second tower opened in October 2026 and no open map has it yet, so its place, size and height are estimated from photos at tusbuenasnoticias.com/noticias/sinaloa/2026/10/01/65184-hospital-angeles-culiacan-inaugura-nueva-torre-de-alta-especialidad and noroeste.com.mx. They also show the dark shaft and the square windows. The sign is left out.` },
  "cinepolis-sendero": { make: cineFront("casa-ley-2", [-160, 2790], [0.58, -0.81], 14), open: true, building: "n12551976436", name: "Cinépolis Sendero", notes: `The mall's outline and the cinema's spot are from OpenStreetMap, and the height is from Google Open Buildings 2.5D Temporal (2023). Which wall holds its front, and the front itself, are estimated. Signs are left out.` },
  "cinepolis-san-isidro": { make: cineFront("casa-ley-san-isidro", [2311, -4800], [0.0168, -0.9999], 13), open: true, building: "n13431519158", name: "Cinépolis Paseo San Isidro", notes: `The mall's outline and the cinema's spot are from OpenStreetMap, and the height is from Google Open Buildings 2.5D Temporal (2023). The front is estimated. Signs are left out.` },
  "iglesia-del-carmen": { make: carmen, building: "w131846676", name: "Iglesia del Carmen", notes: `${FROM} The pointed arch, its colors and the screen behind it are drawn from photos at ${S360("parroquia-de-nuestra-senora-del-carmen")}. The height of about 20 m is estimated from its width, and the length of the vault is a guess. The picture over the door is left out.` },
};
/** The stores and their car parks, each from its own row of the file. */
const CHAINS = { walmart: `The tan walls, blue band and gabled porches follow openly licensed photos of other stores of the chain: ${photo("Walmart avila camacho .jpg")} and ${photo("Walmart Valle real.jpg")}.`, soriana: `The cream walls, the gray panel over the doors and the porch follow openly licensed photos of other stores of the chain: ${photo("Soriana San Jose del Cabo.jpg")} and ${photo("SorianaOriente.jpg")}.`, ley: `The red band on pale walls follows an aerial photo of Ley Tres Ríos at ${S360("parque-las-riberas-de-culiacan")}.`, sams: "Its colors are estimated, since no openly licensed photo was found.", homedepot: "The orange band on pale walls is the chain's usual color. No openly licensed photo of a store of the chain in the region was found, so its look is estimated.", cinepolis: "The cinema shares this building with shops. The pale walls and blue band are estimated." };
for (const e of STORES) {
  if (e.key !== "ley-explanada") ALL[`tienda-${e.key}`] = { make: () => store(e), building: e.id, name: e.name, notes: `${e.street ? "The outline is from Overture Maps, and the number is that of the street beside it, since the map has only a point for the store." : "The outline is from OpenStreetMap."} ${e.top ? "The height is from Google Open Buildings 2.5D Temporal (2023)." : "It was built after the satellite heights of 2023, so its height is estimated."} ${CHAINS[e.brand]} Signs are left out. The doors, porches, roof and windows of this store are estimated.${e.mall ? " The building holds other shops too, and the store's place in it is approximate." : ""}` };
  e.lots.forEach((l, i) => { ALL[`tienda-${e.key}-estacionamiento${i ? `-${i + 1}` : ""}`] = { make: () => storeLot(e, l), open: true, building: l.id, name: `Estacionamiento de ${e.name}`, notes: `${l.drawn ? "The aisles are from OpenStreetMap, and the edge of the car park is estimated around them." : "The car park and its aisles are from OpenStreetMap."} ${l.shades.length ? "The shades stand where Overture Maps has long narrow outlines, and their height and colors are estimated. " : ""}The bays, lamps, trees and plain cars are estimated.` }; });
}
/** The three river boulevards, in stretches that stay within reach of one model. */
const RIVERS = {
  viejo: { name: "Malecón Viejo", ids: ["w1357644302", "w130846668", "w286557476", "w130846667"], notes: "The two roadways are from OpenStreetMap. Photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) at https://www.sinaloa360.com/rio-tamazula/ show the walk with trees and lamps along it. The paving, benches, lamps and the size of the trees are estimated." },
  nuevo: { name: "Malecón Nuevo", ids: ["w131258357", "w288319892", "w1065370907", "w1065370908", "w1065370909"], notes: "Boulevard Diego Valadés Ríos, whose two roadways are from OpenStreetMap. A photo on Wikimedia Commons calls it the Malecón Nuevo. The planted strip, palms, paving, benches and lamps are estimated." },
  izquierdo: { name: "Malecón Margen Izquierdo", ids: ["w1590607497", "w193020652", "w1592185211", "w1592185213"], notes: "The two roadways are from OpenStreetMap. The state government says its first 4.5 of 6 km opened on December 6, 2026, 32 m wide with a 4 m walk by the river, a cycleway, benches and LED lamps: https://sinaloa.gob.mx/con-el-malecon-margen-izquierdo-no-solo-buscamos-la-materializacion-sino-impulsar-obras-que-reconstruyan-el-tejido-social-gobernadora-graciela-dominguez/. Where each part lies within that width is estimated." },
};
for (const [key, r] of Object.entries(RIVERS)) { const l = track(MALECON[key].river.map(xy)).l, n = r.ids.length; r.ids.forEach((id, i) => { ALL[`malecon-${key}-${i + 1}`] = { make: malecon(key, (l * i) / n, (l * (i + 1)) / n), open: true, building: id, name: r.name, notes: r.notes }; }); }
const SEEN = { caffenio: "Most are small drive-through coffee shops. The dark band with a red line is estimated.", panama: "The cream walls and red awnings follow news photos of other restaurants of the chain, which served for the general look only.", oxxo: "The red and yellow band is the chain's usual color.", coppel: `The pale walls, the yellow band and the blue canopy follow openly licensed photos: ${photo("Coppel Obregón, Culiacán, 14 de julio de 2022.jpg")} and ${photo("Coppel Aviación.jpg")}.`, calzzapato: "No openly licensed photo of a shop was found. Red and white are the colors of its own website.", pizzeta: "No openly licensed photo of a shop was found. Black and red are the colors of its own website." };
for (const [key, groups] of Object.entries(SHOPS)) groups.forEach((group, i) => { ALL[`${key}-${i + 1}`] = { make: chainShops(key, group), open: true, building: group.id, replaces: group.replaces, name: LOOKS[key].name, notes: `The shops' spots, and the outlines of those that have one, are from OpenStreetMap, and some spots from Overture Maps' places. ${SEEN[key]} Doors and windows are estimated, and so is which wall holds the shop where only a spot is known. Signs are left out.` }; });
const INEGI = "Its name and spot are from INEGI's business directory, DENUE (November 2026), or from OpenStreetMap, and heights from Google Open Buildings 2.5D Temporal (2023).";
SCHOOLS.forEach((e, i) => { ALL[`${e.kind === "h" ? "salud" : "escuela"}-${e.key}`] = { make: school(e, i), open: true, building: e.id, replaces: e.replaces, name: e.name, notes: `${INEGI} ${e.plot ? "The buildings are the open outlines inside its plot on OpenStreetMap." : "Its plot isn't on the map, so it stands on the nearest large open outlines, and which ones belong to it is estimated."} No openly licensed photo was found, so colors, windows, doors${e.plot ? ", the fence and the gate" : ""} are estimated.${e.courts.length ? " The courts are the map's." : ""} Signs are left out.` }; });
FUEL.forEach((g, i) => { ALL[`gasolinera-${i + 1}`] = { make: fuel(g), open: true, building: g.id, replaces: g.replaces, name: "Gasolinera", notes: "The stations' spots are from OpenStreetMap or INEGI's business directory, DENUE (November 2026), and so are most canopies' outlines. Where no roof is on any open map, a canopy of the usual size stands beside the street. Pumps, posts, colors and the blank price board are estimated. Signs are left out." }; });
PLAZAS.forEach((e, i) => { ALL[`plaza-${e.key}`] = { make: plaza(e, i), open: true, building: e.id, replaces: e.replaces, name: e.name, notes: `${INEGI} Where the map doesn't say, the building is the open outline that holds most of the plaza's shops in that directory. No openly licensed photo was found, so the shop fronts, colors and parked cars are estimated. Signs are left out.` }; });
PUBLIC.forEach((e) => { ALL[`publico-${e.key}`] = { make: civic(e), open: true, building: e.id, replaces: e.replaces, name: e.name, notes: `${INEGI} Where the map doesn't say, which outline is the building is estimated from that spot. No openly licensed photo was found, so colors, doors and vehicles are estimated. Signs and flags are left out.` }; });
STOPS.forEach((g, i) => { ALL[`paradas-${i + 1}`] = { make: busStops(g), open: true, building: g.id, name: "Parada de autobús", notes: "The spots, and which stops have a roof, are from OpenStreetMap, which has only a few of the city's stops. The post, the blank sign and the roof are typical ones." }; });
DEALERS.forEach((e, i) => { ALL[`agencia-${i + 1}`] = { make: dealer(e, i), open: true, building: e.id, replaces: e.replaces, name: e.name, notes: `${INEGI} Which outline is the showroom is estimated where the map doesn't say. No openly licensed photo was found, so the glass front, the band and the cars are estimated. Signs are left out.` }; });
for (const d of ["models", "near"]) mkdirSync(folder + d, { recursive: true });
const chosen = process.argv.slice(2), facts = read("facts.json");
for (const [id, o] of Object.entries(ALL)) {
  if (chosen.length && !chosen.includes(id)) continue;
  const { s, light, at: [x, y] } = o.make(), foot = Math.round(smooth([2 * x, 2 * y]) * 10) / 10;
  const soup = async (t) => { for (const p of t.sets.values()) for (let j = 0; j < p.length; j += 3) { p[j] -= x; p[j + 1] -= foot; p[j + 2] += y; } return readGlb(glb(t)); };
  const { soup: fine, ...pictures } = await soup(s), { full, small, faces, smallFaces } = await packNear(fine, pictures);
  const model = { id, building: o.building, name: o.name, by: "eduardoemb", at: [LAT + y / KY, LON + x / KX].map((v) => Math.round(v * 1e7) / 1e7), near: true, ...(o.open && { open: true }), ...(o.partly && { partly: true }), ...(o.gates && { gates: o.gates() }), ...(o.road && { road: o.road }), replaces: o.replaces ?? [], source: `https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[o.building[0]]}/${o.building.slice(1)}`, license: "ODbL-1.0", notes: o.notes, ...(await lightShape((await soup(light)).soup)) };
  saveModel(folder, model); writeFileSync(`${folder}near/${id}.bin`, full); writeFileSync(`${folder}near/${id}-small.bin`, small);
  scene = addToScene(scene, model, place.center); facts[o.building] = { ...facts[o.building], name: facts[o.building]?.name ?? o.name };
  console.log(`${o.name}: ${faces} triangles up close (${Math.round(full.length / 1024)} KB), ${smallFaces} on a phone (${Math.round(small.length / 1024)} KB)`);
}
writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
cuts();
// The map gives the terminal no name of its own, so a rebuild drops it.
facts.w27033890 = { name: "Aeropuerto Internacional de Culiacán", use: "transportation", ...facts.w27033890 };
writeFileSync(`${folder}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
