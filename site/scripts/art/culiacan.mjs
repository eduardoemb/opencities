// Landmarks of Culiacán as 3D models: the bandstand and paving beside the cathedral, Paseo del Ángel, the MIA theater, the clock of Parque Revolución, La Lomita, the river park with its footbridges, the lily pond and the sports grounds.
// Outlines and paths are from OpenStreetMap (ODbL). Heights and details are estimated from openly licensed photos: by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) and on Wikimedia Commons. Each model names its own.
// Stained glass, lettering, advertising and flags are left out. Keep them so.
// Run after npm run new, with: node site/scripts/art/culiacan.mjs [model id ...]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { CAPS, cap } from "./culiacan-dorados.mjs";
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

/** Moves every side of a convex ring outward. */
function grow(ring, d) {
  const r = ccw(ring), line = r.map((p, i) => { const q = r[(i + 1) % r.length], l = len(p, q), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; return [[p[0] + n[0] * d, p[1] + n[1] * d], [q[0] + n[0] * d, q[1] + n[1] * d]]; });
  return line.map(([a, b], i) => { const [c, e] = line[(i + r.length - 1) % r.length], D = (a[0] - b[0]) * (c[1] - e[1]) - (a[1] - b[1]) * (c[0] - e[0]), P = a[0] * b[1] - a[1] * b[0], Q = c[0] * e[1] - c[1] * e[0]; return [(P * (c[0] - e[0]) - (a[0] - b[0]) * Q) / D, (P * (c[1] - e[1]) - (a[1] - b[1]) * Q) / D]; });
}

/** A box in a building's own directions: u along `a` to `b`, v to the left of it. */
function frame(a, b) {
  const l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]], p = (u, v, h) => [a[0] + d[0] * u + n[0] * v, h, -(a[1] + d[1] * u + n[1] * v)];
  return { l, p, box: (s, m, u0, v0, u1, v1, h0, h1) => s.skin(m, [h0, h1].map((h) => [p(u0, v0, h), p(u1, v0, h), p(u1, v1, h), p(u0, v1, h)]), { base: true }) };
}

/** A flat piece that faces away from a spot. Its back is left out, because two sides in one place darken each other up close. */
function away(t, m, from, ...q) {
  const n = cross(sub(q[1], q[0]), sub(q[2], q[0])), l = hypot(...n) > 1e-6 ? n : cross(sub(q[2], q[0]), sub(q[3], q[0])), c = [0, 1, 2].map((k) => q.reduce((a, p) => a + p[k], 0) / q.length - from[k]);
  t.quad(m, ...(l[0] * c[0] + l[1] * c[1] + l[2] * c[2] >= 0 ? q : [...q].reverse()));
}

// ---------------------------------------------------------------- La Lomita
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
/** A low palm like the ones beside the terminal: a thick stem and a crown of stiff leaves. */
function palmTuft(s, P, u, v) { s.bar("dull #6b5640", P(u, v, 0), P(u, v, 0.9), 0.45); for (let k = 0; k < 16; k++) { const w = (k / 16) * 2 * PI + u, r = k % 2 ? 1.25 : 0.9, h = k % 2 ? 1.15 : 1.75; s.bar("plain #3f6e35", P(u, v, 0.9), P(u + r * 0.6 * cos(w), v + r * 0.6 * sin(w), h + 0.1), 0.2, 0.05); s.bar("plain #477a3b", P(u + r * 0.6 * cos(w), v + r * 0.6 * sin(w), h + 0.1), P(u + r * cos(w), v + r * sin(w), h - 0.35), 0.14, 0.04); } }
const NUMERALS = { 0: [0, 1, 2, 3, 4, 5], 2: [0, 1, 6, 4, 3] }, STROKES = [[[-1, 2], [1, 2]], [[1, 2], [1, 0]], [[1, 0], [1, -2]], [[1, -2], [-1, -2]], [[-1, -2], [-1, 0]], [[-1, 0], [-1, 2]], [[-1, 0], [1, 0]]];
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

// ---------------------------------------------------------------- the river park
const RAMP = [[24.814932, -107.38415], [24.814972, -107.384154], [24.81501, -107.384149], [24.815031, -107.384137], [24.815041, -107.384115], [24.815038, -107.384089], [24.815019, -107.384077], [24.814996, -107.384066], [24.81496, -107.384068], [24.814916, -107.384094], [24.814903, -107.384128], [24.814908, -107.384167], [24.814932, -107.384195], [24.814985, -107.384205], [24.815021, -107.384191], [24.815069, -107.384156], [24.815126, -107.384126], [24.81516, -107.384119], [24.815212, -107.384116], [24.815271, -107.384122], [24.815352, -107.38415], [24.815437, -107.3842], [24.815538, -107.384274], [24.815466, -107.384397], [24.815418, -107.384474], [24.815383, -107.384505], [24.815338, -107.38452], [24.815301, -107.38453], [24.815261, -107.384551], [24.815198, -107.384606], [24.815155, -107.384672], [24.815144, -107.384711], [24.815138, -107.384779], [24.815127, -107.384824]];
const ARCHES = [[24.814808, -107.385133], [24.815174, -107.385414], [24.815323, -107.385531], [24.815924, -107.385984]];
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
/** The town's square: walks to the middle, beds with a curb, and the kiosk. The high roof beside it is the map's own plain block. */
function townSquare() {
  const draw = (fine) => {
    const s = shape(), edge = ccw(TOWN.plaza.map(xy)), c = midOf(ccw(TOWN.kiosk.map(xy))), roof = ccw(TOWN.roof.map(xy)), shade = midOf(roof), g = ground(...c), z = -c[1], n = edge.length, PATH = "stone #c4b49c", IRON = "metal #3b4a45", oct = (r, h) => round(r, g + h, 8, c[0], z);
    pave(s, edge, PATH, 0.05);
    // A bed in each quarter, except under the high roof.
    edge.forEach((p, i) => { const q = edge[(i + 1) % n], m = lerp(p, q, 0.5), before = lerp(edge[(i + n - 1) % n], p, 0.5); for (const tri of [[p, m, c]]) { const r = inset(ccw([lerp(tri[0], c, 0.04), tri[1], lerp(c, tri[1], 0.24), lerp(c, tri[0], 0.2)]), 1.7); if (r.length > 2 && Math.abs(area(r)) > 20 && len(midOf(r), shade) > 19) bed(s, r); } const r = inset(ccw([lerp(p, c, 0.04), lerp(c, p, 0.2), lerp(c, before, 0.24), before]), 1.7); if (r.length > 2 && Math.abs(area(r)) > 20 && len(midOf(r), shade) > 19) bed(s, r); });
    pave(s, Array.from({ length: 20 }, (_, i) => [c[0] + 7.5 * cos((i * PI) / 10), c[1] + 7.5 * sin((i * PI) / 10)]), "stone #b3a288", 0.08);
    // The kiosk: a base with steps, eight posts, a railing and a low roof.
    s.skin("stone #d9cdb6", [oct(3.7, -0.3), oct(3.6, 0.9)], { base: true }); for (let k = 0; k < 4; k++) s.box("stone #cbbfa8", c[0] + 3.5 + (4 - k) * 0.17, z, (4 - k) * 0.34, 1.7, g - 0.1, g + 0.22 * (k + 1));
    const post = oct(3.3, 0); post.forEach(([a, , b], i) => { s.bar("paint #e9e6dc", [a, g + 0.9, b], [a, g + 3.7, b], 0.18); const [d, , e] = post[(i + 1) % 8]; if (i && i !== 7) { for (const h of [1.1, 1.75]) s.bar(IRON, [a, g + h, b], [d, g + h, e], 0.06); if (fine) for (let k = 1; k < 9; k++) s.bar(IRON, [a + ((d - a) * k) / 9, g + 1.1, b + ((e - b) * k) / 9], [a + ((d - a) * k) / 9, g + 1.75, b + ((e - b) * k) / 9], 0.035); } });
    s.skin("paint #e9e6dc", [oct(3.95, 3.65), oct(3.95, 3.9)], { base: true, cap: false }); s.skin("metal #9c5342", [oct(4.05, 3.9), oct(0.5, 5.2), oct(0.1, 5.9)]);
    if (fine) for (let k = 0; k < 8; k++) { const t = (k * PI) / 4 + PI / 8; bench(s, [c[0] + 6.6 * cos(t), c[1] + 6.6 * sin(t)], [-sin(t), cos(t)]); }
    // Lamps and benches along the walks, turned toward the kiosk.
    for (const e of edge.flatMap((p, i) => [p, lerp(p, edge[(i + 1) % n], 0.5)])) { const l = len(c, e), d = [(e[0] - c[0]) / l, (e[1] - c[1]) / l], o = [-d[1], d[0]]; for (const at of [13, 23, 33]) { const p = [c[0] + d[0] * at + o[0] * 1.5, c[1] + d[1] * at + o[1] * 1.5], b = [c[0] + d[0] * (at + 4) - o[0] * 1.45, c[1] + d[1] * (at + 4) - o[1] * 1.45]; if (at > l - 4 || len(p, shade) < 17) continue; if (at !== 23) { const h = ground(...p); s.skin(IRON, [round(0.13, h, 6, p[0], -p[1]), round(0.06, h + 0.7, 6, p[0], -p[1]), round(0.05, h + 3.3, 6, p[0], -p[1])]); s.skin("lamp #ffe9bd", [round(0.1, h + 3.3, 6, p[0], -p[1]), round(0.2, h + 3.5, 6, p[0], -p[1]), round(0.05, h + 3.75, 6, p[0], -p[1])]); } if (fine && len(b, shade) > 17) bench(s, b, d); } }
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
const rect = (a, b, h, k) => [[a, h], [b, h], [b, k], [a, k]], arch = (c, w, h, k, n = 8) => [[c - w / 2, h], [c + w / 2, h], ...Array.from({ length: n + 1 }, (_, i) => [c + (w / 2) * cos((i * PI) / n), k - w / 2 + (w / 2) * sin((i * PI) / n)])];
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
/** A line of spots in meters, with points at a distance along it and to its left. */
function track(q) {
  const far = [0]; for (let i = 1; i < q.length; i++) far.push(far[i - 1] + len(q[i - 1], q[i]));
  const side = q.map((p, i) => { const a = q[max(0, i - 1)], b = q[min(q.length - 1, i + 1)], l = len(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  return { l: far.at(-1), q, side, far, at: (t, o = 0) => { let i = 1; while (i < q.length - 1 && far[i] < t) i++; const k = min(1, max(0, (t - far[i - 1]) / (far[i] - far[i - 1] || 1))), p = lerp(q[i - 1], q[i], k), n = lerp(side[i - 1], side[i], k); return [p[0] + n[0] * o, p[1] + n[1] * o]; } };
}
const up3 = ([x, y], h = 0) => [x, ground(x, y) + h, -y];
/** The footbridge over the Humaya, the sister of Puente Bimodal: the aerial photos show the same white masts, here in four pairs. */
const HUMAYA = RIVER.bridges.humaya, DECK2 = Math.round((max(...HUMAYA.map((q) => ground(...xy(q)))) + 0.6) * 10) / 10;

// ---------------------------------------------------------------- Las Quintas: its planted medians
/** Medians from INEGI, and outlines of the prison's blocks from Overture Maps. */
const DISTRICTS = JSON.parse(readFileSync(new URL("./culiacan-districts.json", import.meta.url), "utf8"));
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

// ---------------------------------------------------------------- car parks, underpasses and road bridges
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
/** A tall fan palm: a thin trunk and a round head of drooping leaves. */
function fanPalm(s, light, p, high) {
  const c = up3(p, high); for (const t of [s, light]) t.bar("dull #86735c", up3(p), c, 0.34); s.skin("dull #7d6a4e", [round(0.3, c[1] - 1.4, 6, c[0], c[2]), round(0.55, c[1] - 0.5, 6, c[0], c[2]), round(0.2, c[1], 6, c[0], c[2])]);
  for (let k = 0; k < 18; k++) { const w = (k / 18) * 2 * PI + (k % 2) * 0.1, r = k % 3 === 0 ? 1.1 : 1.9, up = k % 3 === 0 ? 1.4 : k % 3 === 1 ? 0.5 : -0.4, m = [c[0] + cos(w) * r * 0.55, c[1] + up * 0.8 + 0.25, c[2] + sin(w) * r * 0.55], e = [c[0] + cos(w) * r, c[1] + up - 0.45, c[2] + sin(w) * r], n = [-sin(w) * 0.42, 0, cos(w) * 0.42]; for (const f of [1, -1]) { const a = m.map((v, i) => v + n[i] * f), b = m.map((v, i) => v - n[i] * f); s.tri("dull #5f8146", c, a, b); s.tri("dull #56773f", a, e, b); } }
  light.skin("dull #5f8146", [round(1.2, c[1] - 0.5, 6, c[0], c[2]), round(1.5, c[1] + 0.4, 6, c[0], c[2]), round(0.5, c[1] + 1.4, 6, c[0], c[2])], { base: true });
}
/** A flat cover over any outline. */
const lid = (t, m, ring, y) => { for (const f of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const q = f.map((i) => ring[i]), r = area(q) > 0 ? q : [...q].reverse(); t.tri(m, ...r.map(([a, b]) => [a, y, -b])); } };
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
  { const f = turned([24.799 - 28.1 / 111320, -107.4245 + 3446.3 / 101050], 5.85), ring = [[-47.3, -97], [-49.8, 20], [-27, 47.5], [62, 47], [73, 48.5], [96, 27.5], [116, 7.5], [121.5, -75], [78.5, -117], [-10, -116.3]].map(f.flat); pits.push({ name: "Estadio de los Tomateros", edge: ring.map((q) => spot(q)), floor: [ring.map((q) => spot(q, 48))] }); }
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
function usePark() { const s = shape(), light = shape(); layCampus(s, light, "use", { walk: "stone #c9bfae", half: 2 }); return { s, light, at: [-2020, -1100] }; }

/** A ring's straight sides: length, direction, the way outward, and places on it as (along, outward, height). */
const sidesOf = (r) => r.map((a, i) => { const b = r[(i + 1) % r.length], l = len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]]; return { a, b, l, u, n, flat: (t, o) => [a[0] + u[0] * t + n[0] * o, a[1] + u[1] * t + n[1] * o], P: (t, o, h) => [a[0] + u[0] * t + n[0] * o, h, -(a[1] + u[1] * t + n[1] * o)] }; });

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

// ---------------------------------------------------------------- The three river boulevards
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

const S360 = (page) => `https://www.sinaloa360.com/${page}/ (Fotografía: Miguel Angel Victoria / Sinaloa 360, CC BY 4.0)`, FROM = "Outlines and paths are from OpenStreetMap.";
/** What the files of the five best-known landmarks share with this one. Each has a file of its own: culiacan-catedral.mjs, culiacan-lomita.mjs, culiacan-dorados.mjs, culiacan-constitucion.mjs and culiacan-aeropuerto.mjs. */
const KIT = { LAT, LON, KX, KY, xy, ground, scene, shape, plain: plainShape, pave, cut, area, ccw, inset, grow, strip, lerp, len, away, turned, frame, slab, tier, bank, railing, floods, block, pipe, bed, bench, bollard, up3: typeof up3 === "undefined" ? undefined : up3, wallAlong, clipped, fanPalm, palmTuft, car, carPark, holds, sidesOf, lid, cross, sub, round, BLOCKS, PAINTS, STREETS, aisles, back, besideLine, court, midOf, openRing, parapet, photo };
/** A model from one of those files, read only when it is drawn. */
const { gates: TERMINAL_GATES } = await import("./culiacan-terminal.mjs");
const from = (file, name) => async () => (await import(`./culiacan-${file}.mjs`))[name](KIT);
const { notes: RIBERAS_NOTES } = await import("./culiacan-riberas.mjs");
const { gates: TRES_RIOS } = await import("./culiacan-tresrios.mjs");
const { gates: PALACIO, square: PALACE_SQUARE } = await import("./culiacan-palacio.mjs");
const { gates: OBREGON_A } = await import("./culiacan-centro-a.mjs");
const { gates: CENTRO_B } = await import("./culiacan-centro-b.mjs");
const { gates: LONJA } = await import("./culiacan-centro-c.mjs");
const { MIA_GATES } = await import("./culiacan-mia.mjs");
const ALL = {
  "plazuela-obregon": { make: from("plazuela", "plazuela"), open: true, building: "w1480969314", name: "Quiosco de la Plazuela Obregón", notes: `${FROM} The bandstand's columns, railing and roof were measured in ${photo("Kiosko de la Obregon.jpg")}; its stairs, stone base and lantern, and the planters, lamps and trees, follow ${S360("plaza-alvaro-obregon")}. Tree spots, bed edges and the back of the square are estimated. The statue, plaques and advertising are left out.` },
  "mia-culiacan": { make: from("mia", "mia"), most: 34_000, building: "w292374355", gates: () => MIA_GATES(KIT), name: "Museo Interactivo contra las Adicciones", notes: `Outline: OpenStreetMap. A camera fitted to ${photo("Teatro MIA.jpg")} gives the front's bays, rows, struts and porch to about 2 pixels; the height, 15.4 m, agrees with Google Open Buildings 2.5D (2023). Sides, roof, doors and paving follow photos at ${S360("catedral-de-culiacan")} and its page junta-de-asistencia-privada-de-sinaloa. The sidewalk is narrower than in reality, as the map leaves less room. Estimated: the north ground floor, roof machines and plants. Signs are left out.` },
  "parque-revolucion-culiacan": { make: from("revolucion", "park"), open: true, most: 20000, building: "w183266131", name: "Parque Revolución", notes: `${FROM} Tower, tables, fountain and west beds are measured in ${photo("Torre reloj monumental del Parque Revolución.jpg")} and ${photo("Mesas de ajedrez al aire libre.jpg")} (FAL56, CC BY-SA 4.0); the pond follows ${S360("avenida-alvaro-obregon")}. Trees are from the canopy map of Meta and WRI. Estimated: the shop, the east half, the tower's south and west sides. No sculptures or lettering.` },
  "parque-revolucion-topes": { make: from("revolucion", "guard"), plain: true, building: "w289501747", name: "Parque Revolución", notes: "Flat tops just inside the park's shop, clock tower, tables, bins, stools, benches and raised bed, measured with it. They are a model of their own because the park's is open, and people have to bump into these or step up on them." },
  "polideportivo-millan": { make: from("polideportivo", "hall"), building: "w189797832", name: "Polideportivo Juan S. Millán", notes: `Outline: OpenStreetMap. Cameras fitted to four photos at ${S360("avenida-alvaro-obregon")} give the west front, red box, pillars and south slats to about 0.5 m, and the arches to about 1 m. The north arch is 11.8 m high in a photo, 9 m in Google Open Buildings 2.5D. Estimated: the arches' unseen halves and how deep each roof goes. No photo shows the east side or the roof from above: they are plain, with heights from Open Buildings. Murals, bronzes, emblem and lettering are left out.` },
  "polideportivo-millan-explanada": { make: from("polideportivo", "court"), open: true, partly: true, most: 24_000, building: "w189797832", name: "Polideportivo Juan S. Millán", notes: `Photos: ${S360("avenida-alvaro-obregon")}. Cameras fitted to them give the pool, the round bed with its bench, the palm, two lamps, the plinth and the path beside the glass box, to about 1 m. Trees: canopy height map (CHMv2). Car park: OpenStreetMap. The pool's rim is 0.13 m high in the photo; its basin is sunk there, and lies on the ground here. Estimated: the north end of the pool, the other lamps, the dark slabs and the low plants. Bronzes, plaques and the boxer's monument are left out.` },
  "catedral-de-culiacan": { make: from("catedral", "cathedral"), building: "w139261069", name: "Catedral de Nuestra Señora del Rosario", notes: `${FROM} The outline is from the map. The heights, windows, towers and dome were measured in photos at ${S360("catedral-de-culiacan")}: the front straight on, with its 25 m on the map as the scale, and an aerial view fitted to the outline. That gives about 52 m to the crosses, give or take 2 m. The north side is drawn like the south one. The statue on the gable, the inscription and the pictures in the stained glass are left out.` },
  "santuario-sagrado-corazon": { make: from("santuario", "sanctuary"), building: "w197867180", replaces: ["w197867180"], name: "Santuario del Sagrado Corazón de Jesús", gates: () => [{width: 2.3, height: 6.4, ends: [[24.8084471, -107.4002588], [24.8084227, -107.4002806]]}, {width: 2.8, height: 6.4, ends: [[24.8084682, -107.4002873], [24.8084438, -107.4003092]]}, {width: 2.3, height: 6.4, ends: [[24.8084893, -107.4003158], [24.808465, -107.4003377]]}, {width: 3.3, height: 6.4, ends: [[24.8083966, -107.4002571], [24.8084806, -107.4003706]]}], notes: `The street corner and the nave's width are from OpenStreetMap. Cameras fitted to three photos at ${S360("parroquia-del-sagrado-corazon-de-jesus-en-culiacan")}, one with its drone's position, give the rest: 34.5 m to the cross, towers, arches, stairs, fence and parish house, to about 1 m. They set the front 3 to 4 m southeast of the map's outline. Estimated: the southeast flank and chapel, the back, the nave's roof, trees and pots. The statue and lettering are left out.` },
  "centro-obregon-a": { make: from("centro-a", "obregonWest"), building: "w289501728", name: "Avenida Álvaro Obregón", gates: () => OBREGON_A(LAT, LON, KX, KY), notes: `Outlines: OpenStreetMap, Overture Maps. Photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0): sinaloa360.com/plaza-alvaro-obregon/, /avenida-alvaro-obregon/, /catedral-de-culiacan/, and his CC BY video https://youtu.be/xhDBTQCe6X4. One photo fitted to the outline gave heights to about 1 m. The fins are from before the store was clad (2023). Estimated, as no open photo shows it: the Hidalgo side, backs, shop fronts, low houses behind, spots of lamps, trees and roof machines. Signs are blank.` },
  "centro-la-lonja": { make: from("centro-c", "lonja"), building: "w191964487", name: "La Lonja", gates: () => LONJA(LAT, LON, KX, KY), notes: `${FROM} Photos: ${S360("avenida-alvaro-obregon")}, and the pages plaza-alvaro-obregon and catedral-de-culiacan of the same site. Cameras fitted to the outline give the box (14 m, 3.45 m clear below), its fins, windows, ribbons, bays and billboard to about 0.5 m. Estimated: the shops, most of the ground floor on Rosales and Paliza, roof machines and night lamps. Signs are blank. No tour panoramas were used.` },
  "catedral-atrio": { make: from("catedral", "forecourt"), open: true, building: "w196801460", name: "Atrio de la Catedral de Culiacán", notes: `${FROM} The stairs, the fence and its gates, the lanterns, the red bed and the palms stand where photos at ${S360("catedral-de-culiacan")} show them, measured from one aerial view. The map's ground is higher along the avenue than it really is, so the number of steps you see changes from end to end. The north side of the fence is estimated.` },
  "centro-obregon-b": { make: from("centro-b", "block"), building: "w1149802747", replaces: ["w292109022", "w1149802748"], name: "Avenida Álvaro Obregón", gates: () => CENTRO_B(KIT), notes: `${FROM} Drawn from photos at ${S360("plaza-alvaro-obregon")} and the same author's drone video of 2023 (CC BY, https://youtu.be/xhDBTQCe6X4). Four views fitted to the map give the tower, 23 m to its top band and 26 m to its piers, within 2 m. The other heights follow Google Open Buildings 2.5D (2023). Estimated: the tower's back, the glass behind the pillars, roof machines, trees, the car park and the plain neighbors on Flores and Rosales. Signs are left out.` },
  "la-lomita-culiacan": { make: from("lomita", "church"), building: "w281789881", name: "La Lomita", notes: `${FROM} The rest is drawn from the photos at ${S360("la-lomita")} alone. Six matched to the outline at once give feet 19.5 m apart and 23 m wide, peaks 18 to 20 m high and the side windows, to within about a meter. Estimated: the roof's thickness, the folds of the side walls, doors, steps, the east side and the parish house. The stained glass shows works of art, so its panes are a plain mosaic. Banners and lettering are left out.` },
  "la-lomita-terraza": { make: from("lomita", "terrace"), open: true, building: "w281789883", name: "Mirador de La Lomita", notes: `${FROM} Everything else is drawn from the photos at ${S360("la-lomita")} alone. The cross, 30.5 m high with arms 13 m wide, its place and the places of the trees and lamp posts were measured in them, to within a meter or two. The terrace is level, as in the photos, so its stone wall is as high as the map's smoother hill lets it be, and lower than the real one. Estimated: how thick the cross is from front to back, the bells, the size of the paving slabs, the planters and the railing.` },
  "estadio-dorados": { make: from("dorados", "stadium"), open: true, building: "w665630739", name: "Estadio Dorados", notes: `${FROM} Drawn from photos at ${S360("estadio-banorte-los-dorados-sinaloa")}, ${photo("DoradosSinaloa.jpg")} (Arcklp, CC BY-SA 4.0) and ${photo("Estadio Banorte.jpg")} (JonnyMayoral89, CC BY-SA 4.0). Measured in them, scaled by the field's lines: stands, rows, aisles, roof, floodlights. Estimated: rooms and stairs under the stands, ticket windows, parking and the level ground it stands on. Names and ads are left out.` },
  "torre-tres-rios": { make: from("tresrios", "tower"), building: "w596773302", name: "Torre Tres Ríos", gates: () => TRES_RIOS(LAT, LON, KX, KY), notes: `${FROM} Drawn from photos at ${S360("torre-tres-rios")} and https://www.sinaloa360.com/centro-comercial-forum-culiacan/. Six photos fitted to the outline give 15 floors of 4.4 m over the podium, a terrace at 81 m, the roof at 86 m and the mast at 108 m, to within about 2 m. Estimated: the side toward the southeast, the inside of the entrance, doors, machines, cars, plants and the car park's ramp, which stays level. Signs and names are left out.` },
  "aeropuerto-terminal": { make: from("terminal", "terminal"), building: "w27033890", name: "Aeropuerto Internacional de Culiacán", gates: () => TERMINAL_GATES(KIT), notes: `Place, porch width: OpenStreetMap. Photos: https://www.sinaloa360.com/volaris-flight/ and ${S360("aeropuerto-internacional-de-culiacan")}; https://commons.wikimedia.org/wiki/File:Aeropuerto_Culiacan.jpg (public domain). Cameras fitted to two give the hall and the porch to about 0.3 m. The roof ends 8 m inside the map's outline at both ends. Estimated: second walkway, street wall, top of the roof. No photo shows the porch's sides and back, so they are plain. Left out: lettering, logos, statue.` },
  "aeropuerto-terminal-porche": { make: from("terminal", "drums"), partly: true, building: "w27033890", name: "Aeropuerto Internacional de Culiacán", notes: `The two glass drums with the stairs, and the round columns under the porch, measured with it in a photo at ${S360("aeropuerto-internacional-de-culiacan")}. They are a model of their own because people walk under the porch, and these have to stop them. Estimated: the back of the drums, their lift and lamps, and the rear columns. Left out: a machine and the statue beside them.` },
  "aeropuerto-plataforma": { make: from("aeropuerto", "apron"), open: true, most: 32_000, long: 8, building: "w27033880", replaces: ["w669909600", "w669909601", "w669909602"], name: "Plataforma del Aeropuerto de Culiacán", notes: `Outline, stands and the tower's outline: OpenStreetMap. Photos: ${S360("aeropuerto-internacional-de-culiacan")}; https://commons.wikimedia.org/wiki/File:Hpim2153zd7.jpg and https://commons.wikimedia.org/wiki/File:Hpim2154kn4.jpg (CC BY-SA 3.0). Estimated from them: the tower (16.7 m to its roof), offices, masts, bridges, carts, lines and lawns. Made up: which stands are taken and where carts wait. Planes have no airline's colors.` },
  ...Object.fromEntries(["sur", "centro", "norte"].map((part, i) => [`aeropuerto-pista-${part}`, { make: runway(i), open: true, partly: true, building: "w27033852", name: "Pista del Aeropuerto de Culiacán", notes: `${FROM} Its 45 m of width and 2,300 m between the thresholds are from https://www.airport-technology.com/projects/federal-de-bachigualato-international-airport-culiacn-airport/. The map's line is 124 m longer, and which end those meters belong to is estimated. Markings, lights and the widths of the taxiways are typical ones.` }])),
  "aeropuerto-estacionamiento": { make: from("aeropuerto", "parking"), open: true, most: 36_000, building: "w417053853", name: "Estacionamiento del Aeropuerto de Culiacán", notes: `Aisles, roads and crossings: OpenStreetMap. Photos: ${S360("aeropuerto-internacional-de-culiacan")}; https://commons.wikimedia.org/wiki/File:Aeropuerto_Culiacan.jpg (public domain). Lamps, mast, curbs, palms, hedges and trees follow them. Estimated: where those stand, the bays, sails, barriers, fence and plain cars.` },
  "estadio-tomateros": { make: from("tomateros", "stadium"), open: true, building: "w615782484", name: "Estadio de los Tomateros de Culiacán", notes: `Measured in photos at ${S360("estadio-de-los-tomateros-de-culiacan")}, within 1 to 3 m: diamond, fence, rows, aisles, boxes, roof, boards and scoreboard. The ground is cut open here, because the map's own rises 6 m under the infield. The field's level is estimated from the streets around it (47 to 52 m) and the meter of steps at the entrance. Also estimated: hall, inside stairs, backs of the outfield stands, ramps, car park and bullpen. Advertising, lettering and letters made of seats are left out.` },
  "puente-negro": { make: from("puentenegro", "bridge"), open: true, building: "w139144821", name: "Puente Negro", road: { height: 21.9, width: 4, ends: [[24.8073343, -107.408125], [24.8103385, -107.4117168]], along: [[24.8073343, -107.408125, 31.7], [24.8078151, -107.4086907, 29], [24.8081709, -107.4091083, 27.9], [24.8085976, -107.409611, 28.2], [24.8088688, -107.4099415, 29.1], [24.8096153, -107.41085, 28.5], [24.8099774, -107.4112834, 27.7], [24.8102657, -107.4116297, 27.7], [24.8103385, -107.4117168, 27.3]] }, notes: `${FROM} Drawn from photos at ${S360("puente-negro-en-culiacan-sinaloa")}. Three matched to the bridge give two trusses of 7 panels of 9.1 m, 11.4 m high and 5.3 m apart, with piers every 22.6 m between them and the third. That one's height, the south abutment and all hidden joints are estimated. The heights follow the map's track, which slopes where the real one is level. Lamps stay violet, and the year, wall paintings and writing are left out.` },
  "puente-negro-orilla": { make: from("puentenegro", "park"), open: true, building: "w1132016804", name: "Parque Acuático Tres Ríos", notes: `${FROM} The lawn, the riverside walk, tables, seats, bins, lamp mast and young trees under the Puente Negro are placed from aerial photos at ${S360("puente-negro-en-culiacan-sinaloa")} and https://www.sinaloa360.com/the-black-bridge/, to about 2 m. Plants and sizes of the furniture are estimated. Text on boards is left out.` },
  "asta-monumental": { make: from("asta", "mast"), open: true, building: "n1460579476", name: "Asta Monumental", notes: `Its place is from OpenStreetMap, moved 0.8 m to fit three drone photos. The 75 m, 77 m with the lightning rod, and the thirteen steel sections are from the text of ${S360("asta-bandera-monumental")}. A camera fit of its photos gives the ball at 73.6 m and the rod's tip at 75 m above the paving, give or take 1.5 m. The width, 1.3 m at the foot, is measured there too. Estimated: the head, the door and the bolts. It stands on level paving, without a base. The flag is left out.` },
  "parque-constitucion": { make: from("constitucion", "park"), open: true, building: "w469328712", name: "Parque Constitución", notes: `${FROM} Courts, fields, track, pools, roofs, walks and car park are measured from its outlines. The tennis courts, frontón, pool roof, open-air theater, plaza and Salón de la Fama follow an aerial photo by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), https://www.sinaloa360.com/parque-las-riberas-de-culiacan/. Estimated: heights, the look and colors of the southern courts and their roofs, gates, fence, lamps, benches, bins, small stands and planted beds.` },
  "zoologico-culiacan": { make: from("zoologico", "zoo"), open: true, building: "w197322396", name: "Zoológico de Culiacán", most: 24000, notes: `${FROM} Drawn from photos at ${S360("parque-las-riberas-de-culiacan")}, https://www.sinaloa360.com/rio-tamazula/ and https://commons.wikimedia.org/wiki/File:Culiacan_bridge2019.jpg (Carlos Valenzuela, CC BY-SA 4.0). Roofs, aviary, basin, pit, cages and palms are measured there. Estimated: what is under the roofs, walls, the way to the mapped path, most yards, the pond's far side, west fence, benches and lamps.` },
  "zoologico-culiacan-topes": { make: from("zoologico", "guard"), partly: true, plain: true, building: "w197322396", name: "Zoológico de Culiacán", notes: "Flat tops just inside the zoo's walls, fences, cages and closed buildings, measured with it. They are a model of their own because the zoo's is open, and these have to stop people." },
  "estadio-borrego": { make: from("constitucion", "baseball"), open: true, building: "w1482653553", name: "Estadio Gloria Guadalupe Borrego", notes: `${FROM} The field and the bent grandstand lie on their outlines there, and the grandstand's height of about 7 m is the one that the map had. No open photo was found, so its steps and roof, the infield, the nets, dugouts, fence and colors are typical ones.` },
  "parque-87-juegos": { make: fair, open: true, building: "w469330047", name: "Parque Culiacán 87", notes: `The Ferris wheel, the deck on scaffolding and the tables are drawn from ${photo("Parque 87.jpg")} (CC BY-SA 4.0), whose coordinates give the place. Heights and the exact spots are estimated.` },
  "parque-87-tobogan": { make: slide, open: true, building: "w1446639803", name: "Tobogán del Parque 87", notes: `${FROM} The slide's height of about 7.5 m and its colors are estimated.` },
  "parque-87-beisbol": { make: diamonds, open: true, building: "w1481441550", name: "Campos de béisbol del Parque 87", notes: `${FROM} Which corner is home is read from the shape of each field.` },
  "central-estacionamiento": { make: parking, open: true, building: "w287835765", name: "Estacionamiento de la Central de Autobuses", notes: `${FROM} The lines of the bays are typical ones.` },
  "puente-bimodal": { make: () => bimodal(), open: true, building: "w230787298", name: "Puente Bimodal", road: { height: DECK1, width: 4.6, ends: BIMODAL }, notes: `${FROM} The masts and cables are drawn from photos at ${S360("parque-las-riberas-de-culiacan")} and ${S360("torre-tres-rios")}. The masts' height of about 15 m over the deck is estimated from them.` },
  "puente-arcos-tamazula": { make: arches, open: true, building: "w475153307", name: "Puente peatonal del río Tamazula", notes: `${FROM} The arches and the winding ramp are drawn from photos at ${S360("parque-las-riberas-de-culiacan")} and ${photo("Culiacan bridge2019.jpg")} (CC BY-SA 4.0), whose coordinates give the bridge. Heights are estimated.` },
  ...Object.fromEntries(Object.keys(RIBERAS_NOTES).map((k) => [`riberas-${k}`, { make: async () => (await import("./culiacan-riberas.mjs")).stretch(k)(KIT), open: true, partly: true, building: k === "isla" ? "w132768064" : "r12140667", name: k === "isla" ? "Isla de Orabá" : "Parque Las Riberas", notes: RIBERAS_NOTES[k] }])),
  "puente-humaya": { make: () => bimodal(HUMAYA, DECK2, [[0.09, 13], [0.36, 14.5], [0.64, 14.5], [0.91, 13]]), open: true, building: "w1067696347", name: "Puente peatonal del río Humaya", road: { height: DECK2, width: 4.6, ends: HUMAYA }, notes: `${FROM} The white masts and cables are drawn from aerial photos at ${S360("parque-las-riberas-de-culiacan")}, which show it beside its sister, Puente Bimodal. The number of masts, their height and the deck's are estimated.` },
  "quintas-camellones-sur": { make: xicotencatl(false), open: true, partly: true, building: "w139610113", name: "Bulevar Xicoténcatl", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "quintas-camellones-norte": { make: xicotencatl(true), open: true, partly: true, building: "w139632202", name: "Bulevar Xicoténcatl", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "aguaruto-penitenciaria": { make: prison, open: true, building: "w1100700995", name: "Centro Penitenciario de Aguaruto", notes: `OpenStreetMap has no outline of the prison yet, so this uses the number of the street beside it. Name and spot: INEGI's DENUE (2026). Blocks: Overture Maps, as high as Google Open Buildings 2.5D Temporal (2023) reads. Which blocks belong to it, the line of the wall and its 5 m are estimated, and colors and windows are typical ones. Watchtowers, gates and everything inside are left out on purpose.` },
  "forum-estacionamiento": { make: from("forum", "park"), open: true, building: "w139817196", name: "Estacionamiento de Forum Culiacán", notes: `${FROM} The aisles are the map's. Fourteen lamps, their height of 10 m, the glass pavilion and the tall sign were measured in an aerial photo at ${S360("centro-comercial-forum-culiacan")}, and trees, curbs and blue bays follow photos there. The white deck's outline and the block's height are read from Google Open Buildings 2.5D Temporal (2023). The bays, the number of trees, the deck's floors and the plain cars are estimated. Panels stay blank.` },
  "forum-culiacan": { make: from("forum", "mall"), building: "w189152801", name: "Forum Culiacán", notes: `${FROM} Eight photos at ${S360("centro-comercial-forum-culiacan")} and ${S360("torre-tres-rios")} were matched to the outline. They give the roofs, the brick store's 17.7 m, its round openings and its green glass, to about 1 to 2 m. Other heights agree with Google Open Buildings 2.5D Temporal (2023). Doors at street level, machines, the river terrace and the deck side are estimated. No shop names.` },
  "uas-deportes": { make: async () => (await import("./culiacan-cu.mjs")).track({ ...KIT, layCampus }), open: true, most: 34_000, most: 40_000, building: "w291847753", name: "Ciudad Universitaria", notes: `Track, fields, walks and car parks: OpenStreetMap. The straight with its two run-outs, the jumps, the two throwing cages, the plaza, the benches and the tennis court's fence were placed from two aerial photos at ${S360("universidad-autonoma-de-sinaloa")} with fitted cameras, to about 2 m. The gate over the way in is orange as in the older photos; its color today was not seen. Estimated: the number of clipped trees, the size of the crowns, fences, lamps and cars, and everything below 2 m.` },
  "uas-beisbol": { make: from("cu", "southPark"), open: true, building: "w617844941", name: "Ciudad Universitaria", notes: `Field: OpenStreetMap. The stand, its roof (9.6 m) on blue pillars 12.3 m high, the lower stand, dugouts, walls and masts of 16 to 28 m were placed from two aerial photos at ${S360("universidad-autonoma-de-sinaloa")} with fitted cameras, to about 1.5 m. The map's ground slopes about 4 m where the photos show a level field, so the field slopes with it. Estimated: 13 rows (only their total depth could be measured), the stairs, and everything below 2 m. Shields, banners and lettering are left out.` },
  "uas-beisbol-norte": { make: from("cu", "northPark"), open: true, building: "w204082226", name: "Ciudad Universitaria", notes: `Field: OpenStreetMap. The stand, its roof (9.6 m) on blue pillars 12.3 m high, the lower stand, dugouts, walls and masts of 16 to 28 m were placed from two aerial photos at ${S360("universidad-autonoma-de-sinaloa")} with fitted cameras, to about 4 m. It is 500 m from the camera, so its stand repeats the better seen south one. The steel frame beside it stood unfinished in April 2022. Estimated: the 13 rows, the stairs, and everything below 2 m. Shields, banners and lettering are left out.` },
  "uas-beisbol-topes": { make: from("cu", "southGuard"), partly: true, plain: true, building: "w617844941", name: "Ciudad Universitaria", notes: "The solid parts of the southern ballpark: back and end walls of the stand, dugouts, and the white offices behind it. They are a model of their own because the field's is open, and these have to stop people. Measured with it; the houses' heights are estimated." },
  "uas-beisbol-norte-topes": { make: from("cu", "northGuard"), partly: true, plain: true, building: "w204082226", name: "Ciudad Universitaria", notes: "The solid parts of the northern ballpark: back and end walls of the stand, dugouts, and the houses beside the track. They are a model of their own because the field's is open, and these have to stop people. Measured with it; the houses' heights are estimated." },
  "uas-cancha-sintetica": { make: from("cu", "turf"), open: true, building: "w268795876", name: "Ciudad Universitaria", notes: `Pitch: OpenStreetMap. The covered stands stand where Overture Maps has their outlines; their white roofs, the gabled shelters, the blue wall and the masts follow two aerial photos at ${S360("universidad-autonoma-de-sinaloa")}. Estimated: the five rows of seats, the masts' places on the west side, the yard toward the hall, and everything below 2 m. Lettering on the wall is left out.` },
  "uas-cancha-sintetica-topes": { make: from("cu", "turfGuard"), partly: true, plain: true, building: "w268795876", name: "Ciudad Universitaria", notes: "The backs of the two covered stands and the blue wall at the north end of the artificial pitch. They are a model of their own because the pitch's is open, and these have to stop people. Heights are estimated." },
  "uas-estacionamiento": { make: from("cu", "carPark"), open: true, building: "w285452458", name: "Ciudad Universitaria", notes: `Car park: OpenStreetMap, with its corners rounded as in an aerial photo at ${S360("universidad-autonoma-de-sinaloa")}. A camera fitted to it gives the lawns, walk, walls, lamps and palms to about 2 m. Estimated: the number of bays, the cars, hedges, the slate steps to the hall and everything below 2 m. The boards are blank, and the letters on the lawn are left out.` },
  "uas-polideportivo": { make: from("cu", "hall"), building: "w268795875", replaces: ["w268795875"], name: "Polideportivo de la UAS", notes: `Outline: OpenStreetMap. Two aerial photos at ${S360("universidad-autonoma-de-sinaloa")} with fitted cameras give the two half vaults (16.3 and 14.3 m high, eaves at 9 m), the step between them, the bands at the ends, eight skylights, 14 windows and the open frame above, to about 1 m. The photos put the hall some 8 m farther west; the map's outline is kept. Estimated: the northeast block, seen only at the edge of a photo, the doors, the depth of the galleries, and everything below 2 m. Lettering is left out.` },
  "uas-alberca": { make: from("cu", "pool"), open: true, building: "w262526482", name: "Ciudad Universitaria", notes: `Outlines of the pool and the small pitch: OpenStreetMap. Deck, stand, canopy, steps, palms and masts were placed from two aerial photos at ${S360("universidad-autonoma-de-sinaloa")} with fitted cameras, to about 2 m. Nine rows on each side were counted. The map's ground rises 3 m along the pool, so the level deck stands on grass banks that the real one lacks. Estimated: everything below 2 m, the rooms under the stand, the lanes' colors and the heights of the palms. Lettering, banners and pictures are left out.` },
  "uas-alberca-barandales": { make: from("cu", "poolGuard"), partly: true, plain: true, building: "w262526482", name: "Ciudad Universitaria", notes: "Railings, end walls and small houses of the pool's stand, and the wall around the small pitch, measured with them. They are a model of their own because the stand's is open, and these have to stop people. The railings are drawn 1.7 m high; the real ones look about 1 m." },
  "uas-andadores": { make: uasWalks, open: true, building: "w132768116", name: "Universidad Autónoma de Sinaloa", notes: `${FROM} The walks, service roads and car parks of Ciudad Universitaria are the map's. Their widths, the lamps, the bays and the plain cars are estimated.` },
  "uadeo-teatro-lince": { make: lince, building: "w1570572652", replaces: ["w1570572652"], name: "Teatro Lince", notes: `${FROM} The leaning red frame, the glass front, the steps and the paved square follow photos at ${S360("universidad-de-occidente")}, without the lettering. The height of about 22 m of the stage tower is from Google Open Buildings 2.5D Temporal (2023). That the front looks south, and the sides and the back, are estimated.` },
  "uadeo-campus": { make: uadeo, open: true, building: "w131575198", name: "Universidad Autónoma de Occidente", notes: `${FROM} The walks, service roads, car park, track and ball field of the UAdeO are the map's. The bays, lamps, clipped trees and plain cars are estimated.` },
  "centro-ciencias-sinaloa": { make: from("ciencias", "center"), building: "w185395338", replaces: ["w617844947", "w293249493"], name: "Centro de Ciencias de Sinaloa", notes: `Drawn as rebuilt from 2018 to 2020, not as OpenStreetMap outlines it. The finned front, the end wall and the forecourt wall are measured in https://commons.wikimedia.org/wiki/File:CCdeS.jpg (2022, CC BY-SA 4.0), the south side in a photo at ${S360("universidad-autonoma-de-sinaloa")} and the roofs in Google Open Buildings 2.5D Temporal (2023), to 1 or 2 m. Estimated: the whole north side, the entrance, the far ends. The gray cone of 2015 is gone.` },
  "centro-ciencias-jardin": { make: from("ciencias", "grounds"), open: true, most: 9_000, building: "w617850180", name: "Jardines del Centro de Ciencias", notes: `${FROM} Trees and lamps stand where photos of 2022 show some, and their number, kinds and sizes are estimated, as are the slabs, the paving behind the building and the two low steps.` },
  "centro-ciencias-estacionamiento": { make: from("ciencias", "parking"), open: true, most: 5_000, building: "w204082231", name: "Estacionamiento del Centro de Ciencias", notes: `The car park and its aisles are from OpenStreetMap. Bays, lamps, small trees and the plain cars are estimated.` },
  "tec-monterrey-campus": { make: async () => (await import("./culiacan-tecmty.mjs")).campus({ ...KIT, layCampus, court, mast, merge, back, midOf }), open: true, most: 20_000, building: "w584077531", name: "Tecnológico de Monterrey", notes: `Fields, aisles and service roads: OpenStreetMap. The rest follows photos at ${S360("campus-sinaloa-del-tec-de-monterrey")}. Cameras fitted to three of them put the plaza, its half-round steps, the two walks, tables, lamps (3.55 m), palms and the yellow goal within about 3 m. Estimated: the walks south of the classrooms, the car park, baseball lights, the court behind the roof, number of trees and tables. The grass bank north of the plaza, which keeps it level, is made up. Signs are left out.` },
  "tec-mty-aulas": { make: from("tecmty", "classrooms"), building: "w186545799", name: "Tecnológico de Monterrey, aulas", notes: `Outline: OpenStreetMap. Photos: ${S360("campus-sinaloa-del-tec-de-monterrey")}. Measured with a camera fitted to the outline, to about 5%: four floors of 3.1 m, gray lines at the sills, tan bands over the windows, the glazed entrance on the north side and the blank west end. The satellites read about 2 m more. Estimated: south and east sides, roof and its machines.` },
  "tec-mty-aulas-sur": { make: from("tecmty", "southHall"), building: "w186545805", name: "Tecnológico de Monterrey, aulas sur", notes: `Outline: OpenStreetMap. Photos: ${S360("campus-sinaloa-del-tec-de-monterrey")}, where trees hide much of its north side. Measured there: three floors of 3.6 m, ribbons of dark windows, brick foot, gray parapet at 12.4 m and the blank panel in its steel frame. The satellites read about 4 m more. Estimated: the other sides, the roof and its machines.` },
  "tec-mty-centro-estudiantil": { make: from("tecmty", "studentCenter"), building: "w584077533", name: "Centro Estudiantil, Tecnológico de Monterrey", notes: `Outline: OpenStreetMap. Photos: ${S360("campus-sinaloa-del-tec-de-monterrey")}. Measured in a front view scaled to the outline: 9.5 m high, upper wall from 6 m standing 1.35 m forward, glass front 10 m wide and 4 m high. The banner is a blank panel. Estimated: the other sides, with windows that photos show only from inside, and the roof.` },
  "tec-mty-cancha-techada": { make: from("tecmty", "coveredCourt"), open: true, building: "w1482672107", name: "Cancha techada, Tecnológico de Monterrey", notes: `Outline: OpenStreetMap. Photos: ${S360("campus-sinaloa-del-tec-de-monterrey")}. Six white columns on each long side, a vault about 6 m high at its edges and 2 m more in the middle, steel arches and the salmon hut follow two photos and a fitted camera. Estimated: the side that faces away, lines, hoops, fence and lamps.` },
  ...(await import("./culiacan-tecnologico.mjs")).entries(KIT),
  "use-estacionamiento": { make: usePark, open: true, building: "w191518825", name: "Estacionamiento de la Unidad de Servicios Estatales", notes: `${FROM} The car park, its aisles and the walk to the door are the map's. The bays, the lamps and the plain cars are estimated.` },
  "jardin-botanico-senderos": { make: from("botanico", "paths"), open: true, building: "w293249494", name: "Jardín Botánico Culiacán", notes: `${FROM} The paths, the two circles, the car park and the talipot palm are the map's. Paving, plants and lamps follow photos at ${S360("jardin-botanico-culiacan")}. Estimated: which of the two circles holds the wide parota, and where each plant stands. The artworks are left out, so the round lawn in the west and the pale circle in the north stand empty.` },
  "jardin-botanico-bambu": { make: from("botanico", "bamboos"), open: true, building: "w1280479529", name: "Jardín Botánico Culiacán", notes: `${FROM} The path is the map's. The bamboo, the red gate, the bonsai yard, and the pond with its platform and small waterfall follow photos at ${S360("jardin-botanico-culiacan")}. No map shows the gate or the pond: their spots and sizes are estimated from the photos and the slope of the ground.` },
  "palacio-gobierno-sinaloa": { make: from("palacio", "palace"), building: "r20246015", name: "Palacio de Gobierno de Sinaloa", gates: () => PALACIO(LAT, LON, KX, KY), notes: `Outline: OpenStreetMap. Photos: ${S360("palacio-de-gobierno-de-sinaloa")}. One from the air, fitted to the outline, gives the front, the balcony, the terrace, the 15 steps and the roof; one in the patio gives its bands and paving. Heights come from the steps and floors, and may be off by 1 m. The sides and the rear are in no open photo: the front goes on around them, and their steps, the rooms on the ground floor and the masts' heights are estimated. Murals, emblems, banners, flags and lettering are left out.` },
  "palacio-gobierno-explanada": { make: () => PALACE_SQUARE(CAMPUS.palacio)(KIT), open: true, most: 24_000, building: "w292128694", name: "Explanada del Palacio de Gobierno", notes: `Lawns and walks: OpenStreetMap. Photo: ${S360("palacio-de-gobierno-de-sinaloa")}. Fitted to the building's outline, it gives the square's edge and slabs, the walls, the drive, the two tall lamps, the flagpole and the first palms, to about 1 m. The square begins 9 m farther out than on the map. Estimated: the other palms, trees, lamps and plants, and everything beside and behind the building. The flagpole is bare, and event tents are left out.` },
  "ayuntamiento-culiacan": { make: from("ayuntamiento", "building"), building: "r3826769", name: "Ayuntamiento de Culiacán", gates: () => [[2.9, [24.8069609, -107.3941972], [24.8069644, -107.3940547]], [4.2, [24.8070896, -107.3940517], [24.8071099, -107.3940305]], [4.2, [24.8071176, -107.3937186], [24.8070984, -107.3936962]], [4.2, [24.8068397, -107.3940442], [24.8068204, -107.3940218]], [4.2, [24.8068282, -107.3937099], [24.8068485, -107.3936887]], [30, [24.8069715, -107.3937718], [24.8069717, -107.3937599]], [30, [24.8068269, -107.393911], [24.8071089, -107.3939195]], [30, [24.8068291, -107.393821], [24.8071111, -107.3938294]], [4.2, [24.8071048, -107.394048], [24.8071134, -107.3937008]], [4.2, [24.8068246, -107.3940396], [24.8068332, -107.3936924]]].map(([width, ...ends]) => ({ width, height: 5.6, ends })), notes: `Outline: OpenStreetMap. Photos: ${S360("palacio-municipal-de-culiacan")}. Two aerial ones fitted to the outline put the courtyard on the door's axis, 5 m north of the map's, and the high part 52 m deep. Measured to about 0.5 m: cornice (11.9 m), windows, porch, seven arches on each side. Estimated: north and east sides, low wing (7.8 m), roof machines, back of the stairs. The black shade is half open. Murals, plaques and lettering are left out. People walk only on the ground floor.` },
  "ayuntamiento-jardin": { make: from("ayuntamiento", "garden"), open: true, building: "w292374363", name: "Jardín del Ayuntamiento", notes: `Photos: ${S360("palacio-municipal-de-culiacan")}. Two aerial ones fitted to the building's outline give the places of the beds, fountains, palms, lamps, flagpole and screen, to about 1 m. The map has the fountains 6 m farther north. Estimated: plants, the palms hidden behind others, sizes of fence and lamps, and paving. The screen is blank, the flagpole is bare, and the sculptures and Christmas lights are left out.` },
  "hotel-san-luis-lindavista": { make: hillHotel, building: "w292109049", replaces: ["w292109049", "w292109051"], name: "Hotel San Luis Lindavista", notes: `${FROM} The tower with its bands of glass, slanted bays and blue roof, the upper wing with its hanging glass box, and the pool follow aerial photos at ${S360("la-lomita")}, without the lettering. Heights follow Google Open Buildings 2.5D Temporal (2023). The inner courts, the back and the number of windows are estimated.` },
  "la-lomita-ladera": { make: from("lomita", "stairs"), open: true, building: "w190387319", name: "Escalinata de La Lomita", notes: `${FROM} Everything else is drawn from the photos at ${S360("la-lomita")} alone: flights with landings between blue-gray side walls, small lamps in them, the gate, eight wide steps at the street, lamp posts, low dry walls and the fence on its stone wall. The stairs have 115 steps in nine flights here. Their number, the landings and the slope are estimated, since they follow the map's smoother hill. So are the places of the trees.` },
  "galerias-san-miguel": { make: galerias, building: "w177421432", name: "Galerías San Miguel", notes: `${FROM} The plain pale boxes, the glass pyramids and the steel shades follow the background of aerial photos at ${S360("la-lomita")}, without signs. The heights of the parts follow Google Open Buildings 2.5D Temporal (2023). No open photo of the front was found, so the way in, the base and the parking deck are estimated.` },
  "puente-peatonal-galerias": { make: () => overpass([[3007.4, -1434.1], [3005.7, -1428.8], [3031.4, -1420.1], [3036, -1418.4]], [0, 63.6, 65.4, 70.8]), open: true, building: "w130718883", name: "Puente peatonal de Galerías", notes: `${FROM} Its height, posts and railings are estimated.` },
  ...Object.fromEntries(Object.entries(ZONES.underpasses).map(([k, u]) => [`paso-${k}`, { make: underpass(k), open: true, building: u.way, name: u.name, notes: `${FROM} The covered stretch is as long as the map's tunnel. The map gives no depth, so the 7.2 m, the ramps of 62 to 70 m, the walls, the railings and the lamps are estimated.` }])),
  ...Object.fromEntries(Object.entries(ZONES.bridges).map(([k, b]) => [`vial-${k}`, { make: roadBridge(k), open: true, building: b.way, name: b.name, notes: `${FROM} The road's height is the map's estimate. Beams, wall piers and railings follow aerial photos of the city's river bridges at ${S360("parque-las-riberas-de-culiacan")}. The piers' places, the lamps and all sizes are estimated.` }])),
  "explanada-asta": { make: from("asta", "plaza"), open: true, most: 24_000, building: "w1480977647", name: "Explanada del Asta Bandera", notes: `Three drone photos at ${S360("asta-bandera-monumental")} and the page parque-las-riberas-de-culiacan, fitted together, give the plan and heights to about 0.5 m. Beds and fountains follow a photo on foot. The square is level; the map's ground falls 4 m under it. Estimated: the ends of the walks, the backs of the rocks, plants, small furniture and the fountains' heights. The photos show the pool full and empty; it is drawn full. Its plinth is bare: letters and the flag are left out.` },
  ...Object.fromEntries(["front", "north", "south", "lookout-north", "lookout-south"].map((k) => [`explanada-asta-${k}`, { make: async () => (await import("./culiacan-asta.mjs")).railings(k)(KIT), partly: true, building: "w1480977647", name: "Explanada del Asta Bandera", notes: "Railings, brick piers and low walls of the esplanade, measured with it. They are models of their own because the esplanade is open, and these have to stop people at the pool, the river wall and the lookouts." }])),
  "jardin-botanico-estanque": { make: from("botanico", "pond"), open: true, building: "w179930786", name: "Jardín Botánico Culiacán", notes: `${FROM} The pond, its platform, beds, walks and palms were measured in a drone photo at ${S360("jardin-botanico-culiacan")}, scaled to the map's walks. Heights are estimated. The pond lies level; the lawns slope down to the ground. An artwork stands on the round spot of dark stones east of the pond. It is left out.` },
  "jardin-botanico-paseo": { make: from("botanico", "promenade"), open: true, building: "w204082227", name: "Jardín Botánico Culiacán", notes: `${FROM} Drawn as Niccrowley's photo of December 2023 shows it (Wikimedia Commons, CC BY-SA 4.0): sand 8.4 m wide between beds of palms. The gate and older plants follow ${S360("jardin-botanico-culiacan")}, where a long channel still ran down the middle. The number of palms and the gate's details are estimated. The artwork on the walk is left out.` },
  "jardin-botanico-avenida": { make: from("botanico", "avenue"), open: true, building: "w179930813", name: "Jardín Botánico Culiacán", notes: `${FROM} The royal palms, lawns and lamps follow photos at ${S360("culiacan-botanical-garden")}. That they stand on this stretch is likely, not certain. The entrance follows photos by the Universidad Autónoma de Sinaloa (Wikimedia Commons, CC BY-SA 4.0). Heights and the number of palms are estimated. Lettering is left out.` },
  ...Object.fromEntries(Object.entries(GROUNDS).map(([id, g]) => [id, { make: grounds(g), open: true, building: g.building, name: g.name, notes: `${FROM} Colors and lines are typical ones.` }])),
  "aguaruto-plazuela": { make: townSquare, open: true, building: "w273009379", name: "Plazuela de Aguaruto", notes: `${FROM} The kiosk's spot and size are from Overture Maps. No open photo of it was found, so its shape, the walks, beds and lamps are typical ones.` },
  "aguaruto-panteon": { make: cemetery, open: true, building: "w294293568", name: "Panteón Aguaruto", notes: `${FROM} Each tomb stands where Overture Maps has an outline, as high as Google Open Buildings 2.5D Temporal (2023) reads, within 1.3 to 3.2 m. Their colors and crosses are typical ones. The name is from INEGI's business directory (DENUE, 2026).` },
  "aguaruto-cam-10": { make: schoolYard, open: true, building: "w294293590", name: "Centro de Atención Múltiple 10", notes: `${FROM} Roofs and heights are from Overture Maps and Google Open Buildings 2.5D Temporal (2023). Colors and windows are typical ones. The name is from INEGI's business directory (DENUE, 2026).` },
  "aguaruto-beisbol": { make: townDiamond, open: true, building: "w294293581", name: "Campo de béisbol de Aguaruto", notes: `${FROM} Which corner is home is read from the shape of the field.` },
  "aguaruto-lopez-mateos": { make: avenue, open: true, building: "w765951831", name: "Avenida Adolfo López Mateos", notes: `${FROM} The map has two roadways 6 to 9 m apart. The grass between them is estimated.` },
  "aguaruto-carretera": { make: highway("west"), open: true, building: "w776254366", name: "Carretera Culiacán - Altata", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "aguaruto-carretera-oriente": { make: highway("east"), open: true, building: "w129171259", name: "Carretera Culiacán - Altata", notes: `${FROM} The planted medians are from INEGI's Marco Geoestadístico (2025).` },
  "casa-cultura-uas": { make: from("casacultura", "casa"), most: 40_000, building: "w290509250", name: "Casa de la Cultura de la Universidad Autónoma de Sinaloa", notes: `Corner, streets and wings: OpenStreetMap. A camera fitted to an aerial photo at ${S360("casa-la-cultura-uas")}, scaled by five parked cars, gives the front, roof and garden to about 5%; other photos show the patio. The front measures 28 m; the map's outline is 33 m, so 5 m north is a garden wall. Estimated: north and west sides, patio size, hidden windows, plants. Name: Secretaría de Cultura, sic.cultura.gob.mx/ficha.php?table=monumento_icahe&table_id=1346. Lettering, posters and sculpture are left out.` },
  "escuela-libre-derecho": { make: from("derecho", "school"), open: true, most: 45_000, building: "n2779920334", name: "Escuela Libre de Derecho de Sinaloa", notes: `Rosales 266, found by INEGI's DENUE street numbers, the map's node and outlines of Overture and Open Buildings. Cameras fitted to photos at ${S360("escuela-libre-derecho")}, scaled by 60 cm floor tiles, give the front to about 5% and the patios to about 10%; MightyKC's photo on Wikimedia Commons (public domain) shows the front by day. Estimated: roofs, rear, outer walls, both ends of the front. Lettering, seal, flag and passage paintings are left out.` },
  "escuela-libre-derecho-topes": { make: from("derecho", "guard"), partly: true, plain: true, building: "n2779920334", name: "Escuela Libre de Derecho de Sinaloa", notes: "Flat tops just inside the school's rooms and front wall, measured with it. They are a model of their own because the school's is open, so people can walk into its patios, and these have to stop them at the walls." },
  "uas-edificio-central": { make: from("uascentral", "building"), building: "r20258281", replaces: ["r20258281"], name: "Edificio Central", notes: "Outline and patios: OpenStreetMap. Photos: https://www.sinaloa360.com/universidad-autonoma-de-sinaloa/ (Miguel Angel Victoria, CC BY 4.0). The straight one gives 13 arches below, 5 + 1 + 5 above and all sizes of the front, with its 44.5 m on the map as the scale; two more, with fitted cameras, agree to 0.5 m: 13 m to the towers, 15.6 m to the gable, an arcade 5 m deep. Estimated: the flights inside both entrances, roof rooms. No photo shows the patios and the back: plain. The emblem's plate is blank; lettering, flags and signs are left out." },
  "plazuela-rosales": { make: from("uascentral", "plazuela"), open: true, building: "w469328697", name: "Plazuela Rosales", notes: "The edges, the walks and the bandstand's round place: OpenStreetMap. Photos at https://www.sinaloa360.com/universidad-autonoma-de-sinaloa/ (Miguel Angel Victoria, CC BY 4.0) show only its south side. A camera fitted to one gives the red-brown paving, three trees, a bench, the pale poles, the posts with chains and the red call post, to about 1 m. Estimated: three more trees, the palms, the lamps, three benches, and the widths of the walks. No open photo shows the bandstand or the fountains, so they are not drawn. Decorations, busts and lettering are left out." },
  "masin-culiacan": { make: from("masin", "masin"), building: "w1481210272", name: "Museo de Arte de Sinaloa (MASIN)", notes: "Outline: OpenStreetMap. Photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0): sinaloa360.com/museo-de-arte-de-sinaloa/ and, from the air, /orquesta-sinfonica-sinaloa-las-artes-ossla/. Measured with cameras fitted to them: bays, moldings, ironwork, the roof over the patio, and a parapet of 13.6 m, within 1 m (Google Open Buildings 2.5D reads 10.6 m). Estimated: the patio's size (38 by 9 m), roof machines, the west and south walls. The coat of arms, banners and lettering are left out." },
  "teatro-villavicencio": { make: from("teatro", "buildings"), building: "w196585090", replaces: ["w292374353", "w292374354", "w196585083", "w196585093"], name: "Teatro Pablo de Villavicencio", notes: `${FROM} Two aerials at dusk at ${S360("orquesta-sinfonica-sinaloa-las-artes-ossla")}, with cameras fitted to the outlines, gave plans and heights to about 1 m. Page catedral-de-culiacan shows the south side from afar. Estimated: the east side (plain, never seen), much of the west behind trees, true colors. Signs and art are left out.` },
  "teatro-villavicencio-agora": { make: from("teatro", "agora"), open: true, most: 24_000, building: "w196585089", name: "Agora Isic", notes: `${FROM} Stage and seats: ${photo("Ágora Rosario Castellanos.jpg")}, by FAL56 (CC BY-SA 4.0). Square, canopy, lamps, palms: two dusk aerials at ${S360("orquesta-sinfonica-sinaloa-las-artes-ossla")}. The map's ground climbs 4 m where the photos show a nearly level square, so levels differ by up to 1.5 m. Estimated: most trunks, paving bands, plants.` },
  "mercado-garmendia": { make: from("garmendia", "market"), open: true, most: 36_000, building: "w1356281586", name: "Mercado Garmendia", notes: `The outline is from the map (OpenStreetMap). The rest was measured in photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) and one in the public domain: 18 windows on Avenida Rubí, the arched fronts about 20 m high, the cornices, the shops' posts. No photo shows the east side or the roofs from above: they are plain, with heights from Google Open Buildings 2.5D. Estimated: the middle posts on Hidalgo and what the shops hold. The map's ground falls 3 m where the photos show less than 1 m, so the portal steps down with it. Boards are blank.` },
  "iglesia-del-carmen": { make: from("carmen", "church"), building: "w131846676", name: "Iglesia del Carmen", notes: `Plot: OpenStreetMap. Cameras fitted to two photos of December 2020 at ${S360("parroquia-de-nuestra-senora-del-carmen")}, one with its drone's position, give the arch, 17.9 m high and 14.4 m wide to about 1 m, and the slats, cross, doors, arms, fences, palm and parish house. The purple paint is from then; it was ocher in 2019. The church's length and the houses behind follow Google Open Buildings 2.5D. Estimated: rear, side windows, west houses and garden. The Virgin's picture with its altar is left out.` },
  "iglesia-del-carmen-esquina": { make: from("carmen", "corner"), open: true, building: "w140045221", name: "Avenida Jesús G. Andrade", notes: `The corner in front of the Iglesia del Carmen. Streets: OpenStreetMap. Steps, ramp, stone cross, posts, traffic light, lamp, poles and trees were placed from two photos at ${S360("parroquia-de-nuestra-senora-del-carmen")} with fitted cameras, to about 1 m. The size of the crowns and the sidewalk away from the corner are estimated. Signs, advertising and the carving on the cross are left out.` },
  "congreso-sinaloa": { make: from("congreso", "building"), building: "w187560799", name: "Congreso del Estado", notes: `Hall: OpenStreetMap. Cameras fitted to two Wikimedia Commons photos, by Alberto0617 (CC0, 2020) and MightyKC (public domain, 2005), give the hall's 12.7 m, the wings' fronts and their 8.2 m, to about 0.5 m. The wings lie outside the mapped outline: their length and the taller parts on their roofs follow Google Open Buildings 2.5D Temporal (2023). Estimated or plain, as no open photo shows them: rear, roofs, long sides, rooms. The map's ground is up to 3 m too high behind the hall. Seals and letters are left out.` },
  "congreso-sinaloa-portico": { make: from("congreso", "portico"), open: true, partly: true, most: 30_000, building: "w187560799", name: "Congreso del Estado", notes: `Cameras fitted to two Wikimedia Commons photos, by Alberto0617 (CC0, 2020) and MightyKC (public domain, 2005), give the plan and heights to about 0.5 m: columns 5.7 m apart and 6.85 m high, a roof edge of 1.36 m, six steps of 16 cm, paving squares of 2.87 m, low walls, fountain, palms. The forecourt is level across; the map's ground tilts under it. Estimated: the far end of the ramp and planted ground, kinds and sizes of plants, tiles, lamps at night. Seals and letters are left out; the photos show no flagpoles.` },
  "seminario-culiacan": { make: from("seminario", "chapel"), most: 24_000, building: "n4586045964", name: "Seminario Diocesano de Culiacán", notes: `Photos: ${S360("seminario-de-culiacan")} and ${photo("Seminario de culiacan.jpg")} (Cursi 23, CC BY-SA 3.0). A camera fitted to one aerial (error 3.6 pixels) gives porch, dome (14 m, 17 m with its cross), fan-shaped hall, pool, walks, terrace, flagpoles and palms to about 0.5 m. Estimated: the back of the hall, posts of the covered walks, small plants. Left out: figures, carved shields and the pictures in the windows. The ground was lowered to a slope of 1.8%, as in the photos.` },
  "seminario-reloj": { make: from("seminario", "clock"), most: 24_000, building: "n9886255410", name: "Seminario Diocesano de Culiacán, edificio del reloj", notes: `Photos: ${S360("seminario-de-culiacan")}. A fitted camera and a photo from straight ahead give seven bays east of the portico and six in the wing, the clock's gable 12 m high, cornices, skylights and hedges, to about 0.3 m. The eight-sided patio follows two photos taken inside; its fountain is only basin and bowl. Estimated: size of the patio's rooms, trees of the grove. No photo shows the east, south and west sides, so they are plain, after Google Open Buildings 2.5D. Lettering is left out.` },
  "seminario-residencia": { make: from("seminario", "residence"), most: 24_000, building: "w526480186", name: "Seminario Diocesano de Culiacán, residencia", notes: `Photos: ${S360("seminario-de-culiacan")}. A fitted camera gives the front: three floors, 9.4 m, a gable of 12.5 m, windows, balconies and a portico bent like half an ellipse, to about 0.3 m. The court has seven arches on each side and floor, as counted in a photo taken there, with its fountain, lamps and two fan palms. Estimated: the north and south sides, drawn like the only side seen at the twin house behind; the west side is plain.` },
  "seminario-alberca": { make: from("seminario", "pool"), most: 24_000, building: "w526476881", name: "Seminario Diocesano de Culiacán, alberca y casa", notes: `Pool: OpenStreetMap. The rest: the aerial at ${S360("seminario-de-culiacan")}, with a fitted camera, to about 1 m. The house has the same size as the residence in front, with a triangular gable; its front, north side and roof show in the photo. Estimated: its court, drawn like the residence's, the lower part of the portico behind trees, the south side, the pool house and the exact spots of palms and trees.` },
  "seminario-entrada": { make: from("seminario", "entrance"), most: 24_000, building: "w526476870", name: "Seminario Diocesano de Culiacán, entrada", notes: `Circle, avenue and plot: OpenStreetMap. A camera fitted to a second aerial at ${S360("seminario-de-culiacan")} gives the gatehouse, hut, iron gate, wall and row of trees, to about 2 m. Estimated: heights of the gate and wall, the trees and lamps of the avenue, and the small building south of the gate. The statue on the circle is left out: its plinth is bare. So are signs.` },
  "seminario-canchas": { make: from("seminario", "courts"), most: 20_000, building: "w526480196", name: "Seminario Diocesano de Culiacán, canchas", notes: `Court: OpenStreetMap. Lines, colors, steel hoops, lights, goal and trees follow an aerial at ${S360("seminario-de-culiacan")}, with a fitted camera, to about 1 m. The hall with a gable roof on blue posts shows from afar at ${S360("centro-espiritualidad-buen-pastor")}; its outline is Overture's, its height and floor are estimated. Estimated too: the second goal and the trees along the wall.` },
};
/** The three river boulevards, in stretches that stay within reach of one model. */
const RIVERS = {
  viejo: { name: "Malecón Viejo", ids: ["w1357644302", "w130846668", "w286557476", "w130846667"], notes: "The two roadways are from OpenStreetMap. Photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) at https://www.sinaloa360.com/rio-tamazula/ show the walk with trees and lamps along it. The paving, benches, lamps and the size of the trees are estimated." },
  nuevo: { name: "Malecón Nuevo", ids: ["w131258357", "w288319892", "w1065370907", "w1065370908", "w1065370909"], notes: "Boulevard Diego Valadés Ríos, whose two roadways are from OpenStreetMap. A photo on Wikimedia Commons calls it the Malecón Nuevo. The planted strip, palms, paving, benches and lamps are estimated." },
  izquierdo: { name: "Malecón Margen Izquierdo", ids: ["w1590607497", "w193020652", "w1592185211", "w1592185213"], notes: "The two roadways are from OpenStreetMap. The state government says its first 4.5 of 6 km opened on December 6, 2026, 32 m wide with a 4 m walk by the river, a cycleway, benches and LED lamps: https://sinaloa.gob.mx/con-el-malecon-margen-izquierdo-no-solo-buscamos-la-materializacion-sino-impulsar-obras-que-reconstruyan-el-tejido-social-gobernadora-graciela-dominguez/. Where each part lies within that width is estimated." },
};
for (const [key, r] of Object.entries(RIVERS)) { const l = track(MALECON[key].river.map(xy)).l, n = r.ids.length; r.ids.forEach((id, i) => { ALL[`malecon-${key}-${i + 1}`] = { make: malecon(key, (l * i) / n, (l * (i + 1)) / n), open: true, building: id, name: r.name, notes: r.notes }; }); }
for (const key of ["east", "south"]) ALL[`estadio-tomateros-${key}`] = { make: async () => (await import("./culiacan-tomateros.mjs")).cap(key)(KIT), partly: true, plain: true, building: "w615782484", name: "Estadio de los Tomateros de Culiacán", notes: "The walk of steel grating inside the frame that holds the boards behind a stand, with the height estimated from photos. It is a model of its own because the stadium's is open, and this one has to stop people at the top of the stand." };
for (const key of Object.keys(CAPS)) ALL[`estadio-dorados-${key}`] = { make: async () => cap(key)(KIT), partly: true, plain: true, building: "w665630739", name: "Estadio Dorados", notes: "A narrow cap on a wall or railing that the stadium's own model draws, measured there. It is a model of its own because that one is open, and this one has to stop people at the end of the stands." };
// Shops, fuel stations, schools, clinics, bus stops and the like. No everyday place takes the number or the block of a landmark.
for (const [id, o] of Object.entries((await import("./culiacan-lugares.mjs")).everyday(KIT))) { if (ALL[id] || Object.values(ALL).some((m) => !m.everyday && [m.building, ...(m.replaces ?? [])].some((b) => b === o.building || o.replaces?.includes(b)))) throw new Error(`${id} is already a landmark`); ALL[id] = o; }
for (const d of ["models", "near"]) mkdirSync(folder + d, { recursive: true });
/** Terraces and stairs that people can walk on, model by model. The map itself keeps them as one list. */
const PAVED = new URL("culiacan-floors.json", import.meta.url), FLOORS = existsSync(PAVED) ? JSON.parse(readFileSync(PAVED, "utf8")) : {};
const chosen = process.argv.slice(2), facts = read("facts.json");
for (const [id, o] of Object.entries(ALL)) {
  if (chosen.length && !chosen.includes(id)) continue;
  const { s, light, at: [x, y], floors, houses, gates = o.gates?.() } = await o.make(), foot = Math.round(smooth([2 * x, 2 * y]) * 10) / 10;
  const soup = async (t) => { for (const p of t.sets.values()) for (let j = 0; j < p.length; j += 3) { p[j] -= x; p[j + 1] -= foot; p[j + 2] += y; } return readGlb(glb(t)); };
  const { soup: fine, ...pictures } = await soup(s), { full, small, faces, smallFaces } = await packNear(fine, { ...pictures, ...(o.most && { most: o.most }), ...(o.long && { long: o.long }) });
  const model = { id, building: o.building, name: o.name, by: "eduardoemb", at: [LAT + y / KY, LON + x / KX].map((v) => Math.round(v * 1e7) / 1e7), ...(!o.plain && { near: true }), ...(o.open && { open: true }), ...(o.partly && { partly: true }), ...(gates && { gates }), ...(houses && { houses: houses.map((outline) => ({ building: o.building, outline })) }), ...(o.road && { road: o.road }), replaces: o.replaces ?? [], source: `https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[o.building[0]]}/${o.building.slice(1)}`, license: "ODbL-1.0", notes: o.notes, ...(await lightShape((await soup(light)).soup)) };
  saveModel(folder, model); if (!o.plain) { writeFileSync(`${folder}near/${id}.bin`, full); writeFileSync(`${folder}near/${id}-small.bin`, small); }
  // The two stadiums have more than one model with the same map id. Hold the others back, or the new drawing takes the place of one of them and the old one stays beside it.
  const all = scene.models ?? [], others = all.filter((m) => m.id === o.building && m.name !== id && ALL[m.name]);
  scene = addToScene({ ...scene, models: all.filter((m) => m.name !== id && !others.includes(m)) }, model, place.center); scene.models.push(...others); facts[o.building] = { ...facts[o.building], name: (!o.everyday && facts[o.building]?.name) || o.name };
  if (floors) FLOORS[id] = floors.map(({ width, line }) => [width, ...line.flatMap(([a, b, h]) => [a, b, h].map((v) => Math.round(v * 200) / 100))]);
  console.log(`${o.name}: ${faces} triangles up close (${Math.round(full.length / 1024)} KB), ${smallFaces} on a phone (${Math.round(small.length / 1024)} KB)`);
}
writeFileSync(PAVED, `{\n${Object.entries(FLOORS).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
const raised = Object.values(FLOORS).flat(); if (raised.length) scene.floors = raised; else delete scene.floors;
writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
cuts();
// The map gives the terminal no name of its own, so a rebuild drops it.
facts.w27033890 = { name: "Aeropuerto Internacional de Culiacán", use: "transportation", ...facts.w27033890 };
writeFileSync(`${folder}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
