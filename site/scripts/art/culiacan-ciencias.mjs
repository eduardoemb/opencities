// The Centro de Ciencias de Sinaloa in Culiacán as it stands since its renovation of 2018 to 2020, for culiacan.mjs: the building with its forecourt walls, and the grounds around it.
// Measured in and drawn from open data and openly licensed photos only:
// - https://commons.wikimedia.org/wiki/File:CCdeS.jpg (Centro de Ciencias de Sinaloa, October 15, 2022, CC BY-SA 4.0): the finned front, the end wall and the forecourt wall. A camera fitted to it stands on the sidewalk of Calzada de las Américas.
// - https://www.sinaloa360.com/universidad-autonoma-de-sinaloa/ (Miguel Angel Victoria / Sinaloa 360, April 9, 2022, CC BY 4.0): the south side from a drone 1 km away, fitted to the campus on the map.
// - Google Open Buildings 2.5D Temporal (2023, CC BY 4.0): the plan of both roofs. OpenStreetMap (ODbL): the paths, plazas and car park.
// OpenStreetMap still outlines the building of before the works. A photo of 2015 shows that one, with a gray cone over its entrance. No photo of 2022 has the cone, so it isn't drawn.
// The name, the round emblem and the signs are left out. Keep them so.
const { PI, cos, sin, min, max, abs, hypot, floor, sqrt } = Math;
const WHITE = "paint #f3f0e8", SOFFIT = "paint #dad8d0", FASCIA = "paint #d5d5cd", GRAY = "concrete #b3b2af", SHADE = "concrete #63625f", ROOF = "concrete #cdc3b8", RED = "concrete #a87a70", GLASS = "glass #3c5a86", TOP = "glass #2b3a4c", TEAL = "glass #2f5560", BAR = "metal #30363c", JOINT = "dull #b9b7b0", BASE = "concrete #8f8e8a", DARK = "dull #3a3a39";
const SMOOTH = "concrete #c6c4bd", PALE = "concrete #d5cec1", WALK = "concrete #cfc7b8", SEAM = "dull #a6a39b", POST = "metal #7e8486", LAMP = "lamp #fff1d6", BARK = "dull #7b6a57", CURB = "concrete #bdb9af", ASPHALT = "concrete #98948c";
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }, many = (n, f) => Array.from({ length: n }, (_, k) => f(k));

// ---------------------------------------------------------------- the plan, in meters east and north of the map's middle
const TIP = [3972.5, 3362.5], A = (34 * PI) / 180, U = [cos(A), sin(A)], N = [sin(A), -cos(A)];
/** A spot on the finned front: `s` along it from the south tip of the roof, and `v` outward from the glass. The edge of the roof is at v = 4.38. */
const front = (s, v) => [TIP[0] + U[0] * s + N[0] * (v - 4.38), TIP[1] + U[1] * s + N[1] * (v - 4.38)];
/** Corners of each roof with the height of its upper edge above the forecourt on Calzada de las Américas. */
const EAST = [[3943, 3377.6, 10.7], [3972.5, 3362.5, 11.7], [...front(49, 4.38), 10.9], [4013.4, 3397.7, 10.6], [3987.5, 3412.6, 10.2], [3965, 3395.7, 10], [3939.4, 3407, 9.8]];
const WEST = [[3892.5, 3381, 7.4], [3919.5, 3363.5, 7.7], [3933.3, 3369.6, 7.7], [3943.6, 3378.2, 7.7], [3940, 3407, 7.4], [3925, 3396.7, 7.4], [3910, 3404.2, 7.4], [3892.2, 3391.4, 7.4]];
const flat = (r) => r.map(([x, y]) => [x, y]);
/** Moves each side of an outline inward by its own distance. */
const drawIn = (r, d) => r.map((p, i) => { const n = r.length, a = r[(i + n - 1) % n], b = r[(i + 1) % n], line = (q, s, k) => { const l = hypot(s[0] - q[0], s[1] - q[1]), m = [-(s[1] - q[1]) / l, (s[0] - q[0]) / l]; return [m[0], m[1], m[0] * q[0] + m[1] * q[1] + k]; }, [e, f, g] = line(a, p, d[(i + n - 1) % n]), [h, j, k] = line(p, b, d[i]), D = e * j - f * h; return [(g * j - f * k) / D, (e * k - g * h) / D]; });
const FIN = 2.72, FIRST = 46.17, COUNT = 15, WIDE = 1.71, EDGE = 0.36, OUT = 0.42, WALL_H = 2.87;
/** The forecourt wall: from the gray block to its corner, and north to its end. */
const CORNER = [4022.4, 3381.6], FORE = [[3993.3, 3362], CORNER, [4022.2, 3398.8]];
const LOW = [[4022.2, 3398.2], [4026.1, 3396.4], [4031, 3400.4]];

/** A straight wall from `a` to `b`, seen from its right side. `P` places a spot by meters along it, outward and up. */
function side(Z, a, b) { const l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]]; return { l, P: (t, o, h) => [a[0] + u[0] * t + n[0] * o, Z + h, -(a[1] + u[1] * t + n[1] * o)] }; }
/** A piece of wall in smaller tiles, because shade is kept only at corners. */
function tiles(t, m, w, t0, t1, h0, h1, o = 0, size = 5) { const n = t.coarse ? 1 : max(1, Math.ceil(abs(t1 - t0) / size)), k = t.coarse ? 1 : max(1, Math.ceil((typeof h1 === "function" ? h1(t0) : h1) - h0 > size ? 2 : 1)), top = (x) => (typeof h1 === "function" ? h1(x) : h1), at = (x, j) => h0 + ((top(x) - h0) * j) / k; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const [p, q] = [t0 + ((t1 - t0) * i) / n, t0 + ((t1 - t0) * (i + 1)) / n]; t.quad(m, w.P(p, o, at(p, j)), w.P(q, o, at(q, j)), w.P(q, o, at(q, j + 1)), w.P(p, o, at(p, j + 1))); } }
/** A box on a wall. */
const block = (t, m, w, t0, t1, o0, o1, h0, h1) => t.skin(m, [h0, h1].map((h) => [w.P(t0, o1, h), w.P(t1, o1, h), w.P(t1, o0, h), w.P(t0, o0, h)]), { base: true });

/** A thin roof whose corners have their own heights: the top, the edge and the underside. */
function plate(K, t, Z, ring, thick, fine) {
  const xy = flat(ring), up = (p, k = 0) => { const q = ring.find((c) => c[0] === p[0] && c[1] === p[1]); return [p[0], Z + q[2] - k, -p[1]]; };
  // The top and the underside, cut along the same lines.
  const s = K.plain(); K.lid(s, "x #000000", xy, 0);
  for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 9) { const c = [0, 3, 6].map((j) => up(xy.find((q) => abs(q[0] - p[i + j]) < 1e-6 && abs(q[1] + p[i + j + 2]) < 1e-6))); t.tri(ROOF, ...c); const d = c.map(([x, y, z]) => [x, y - thick, z]); t.tri(SOFFIT, d[0], d[2], d[1]); }
  xy.forEach((p, i) => { const q = xy[(i + 1) % xy.length]; t.quad(FASCIA, up(p, thick), up(q, thick), up(q), up(p)); if (fine) { const a = up(p), b = up(q); t.bar(FASCIA, [a[0], a[1] + 0.04, a[2]], [b[0], b[1] + 0.04, b[2]], 0.2, 0.08); } });
}
/** How high the underside of a roof is over a spot, from the triangles that `plate` draws. */
function under(K, ring, thick) {
  const s = K.plain(), xy = flat(ring); K.lid(s, "x #000000", xy, 0); const T = []; for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 9) T.push([0, 3, 6].map((j) => { const k = xy.findIndex((q) => abs(q[0] - p[i + j]) < 1e-6 && abs(q[1] + p[i + j + 2]) < 1e-6); return ring[k]; }));
  return ([x, y]) => { let best = null; for (const [a, b, c] of T) { const D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]), u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / D, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / D, w = 1 - u - v, off = -min(u, v, w); if (!best || off < best.off) best = { off, h: u * a[2] + v * b[2] + w * c[2] }; } return best.h - thick; };
}

/** Tall narrow windows between white wedges: each has a thin front, a straight side toward the south and a slanted one toward the north. `at` lists where each window starts, along the wall. */
function fins(t, w, at, high, fine, mull = [2.3, 4.84, 7.36]) {
  for (const a of at) {
    const b = a + WIDE, p = a - (FIN - WIDE), q = p + EDGE, h = min(high(a), high(b)) - 0.02, o = -OUT, split = h - 0.95;
    if (!fine) { t.quad(GLASS, w.P(a, 0.03, 0.4), w.P(b, 0.03, 0.4), w.P(b, 0.03, h), w.P(a, 0.03, h)); continue; }
    // The upper pane shows the dark space behind the ceiling.
    t.quad(GLASS, w.P(a, o, 0.2), w.P(b, o, 0.2), w.P(b, o, split), w.P(a, o, split)); t.quad(TOP, w.P(a, o, split), w.P(b, o, split), w.P(b, o, high(b)), w.P(a, o, high(a)));
    for (const m of mull) if (m < h - 0.3) t.quad(BAR, w.P(a, o + 0.03, m - 0.03), w.P(b, o + 0.03, m - 0.03), w.P(b, o + 0.03, m + 0.03), w.P(a, o + 0.03, m + 0.03));
    for (const [c, d] of [[a, a + 0.06], [b - 0.06, b]]) t.quad(BAR, w.P(c, o + 0.03, 0.2), w.P(d, o + 0.03, 0.2), w.P(d, o + 0.03, h), w.P(c, o + 0.03, h));
    for (let k = 0; k < 2; k++) { const lo = (h * k) / 2, hi = (x) => (k ? high(x) : h / 2); for (const [c, u, d, v] of [[p, 0, q, 0], [q, 0, a, o], [b, o, b, 0]]) t.quad(WHITE, w.P(c, u, lo), w.P(d, v, lo), w.P(d, v, hi(d)), w.P(c, u, hi(c))); }
    t.quad(SMOOTH, w.P(a, 0, 0.18), w.P(b, 0, 0.18), w.P(b, o, 0.2), w.P(a, o, 0.2));
  }
}
/** A strip of dark glass right under the roof, with its posts. */
function band(t, w, t0, t1, h0, high, every, fine, m = TEAL, o = 0.06) {
  const n = fine ? max(1, Math.round((t1 - t0) / every)) : 1; for (let k = 0; k < n; k++) { const [a, b] = [t0 + ((t1 - t0) * k) / n, t0 + ((t1 - t0) * (k + 1)) / n]; t.quad(m, w.P(a, o, h0), w.P(b, o, h0), w.P(b, o, high(b)), w.P(a, o, high(a))); }
  if (!fine) return; for (let k = 0; k <= n; k++) { const x = min(t1 - 0.05, max(t0 + 0.05, t0 + ((t1 - t0) * k) / n)); t.bar(BAR, w.P(x, o + 0.03, h0), w.P(x, o + 0.03, high(x)), 0.09); } for (const f of [0, 0.5]) t.bar(BAR, w.P(t0, o + 0.03, h0 + f * (high(t0) - h0)), w.P(t1, o + 0.03, h0 + f * (high(t1) - h0)), 0.08);
}
/** An upright block on an outline, with its roof a little below the edge. */
function bunker(K, t, Z, ring, foot, top, m, lid, fine) {
  const r = K.ccw(ring); r.forEach((p, i) => { const w = side(Z, p, r[(i + 1) % r.length]); tiles(t, m, w, 0, w.l, foot, top, 0, fine ? 5 : 99); if (fine && w.l > 6) for (let x = 3; x < w.l - 1.5; x += 3) t.quad(SHADE, w.P(x - 0.02, 0.012, 0), w.P(x + 0.02, 0.012, 0), w.P(x + 0.02, 0.012, top), w.P(x - 0.02, 0.012, top)); });
  if (!fine) return K.lid(t, lid, r, Z + top);
  const q = drawIn(r, r.map(() => 0.3)); K.lid(t, lid, q, Z + top - 0.35); r.forEach((p, i) => { const j = (i + 1) % r.length, P = (v, h) => [v[0], Z + h, -v[1]]; t.quad(m, P(p, top), P(r[j], top), P(q[j], top), P(q[i], top)); t.quad(m, P(q[j], top - 0.35), P(q[i], top - 0.35), P(q[i], top), P(q[j], top)); });
}
/** A free-standing wall along a line. */
const stand = (t, m, Z, line, thick, foot, top) => { for (let i = 0; i + 1 < line.length; i++) { const w = side(Z, line[i], line[i + 1]), n = t.coarse ? 1 : max(1, Math.ceil(w.l / 6)); for (let k = 0; k < n; k++) block(t, m, w, (w.l * k) / n - (k ? 0 : i ? thick / 2 : 0), (w.l * (k + 1)) / n, -thick, 0, foot, top); } };

/** Where the ground is lowest, which is where a model must stand: whatever lies below its own spot is pressed flat. */
const lowest = (K, spots) => spots.reduce((a, b) => (K.ground(a[0], a[1]) < K.ground(b[0], b[1]) ? a : b)).slice(0, 2);
const level = (K) => K.ground(4024, 3390) + 0.04;
export function center(K) {
  const s = K.shape(), light = K.shape(), Z = level(K), DEEP = -3.2, THICK = 0.42;
  light.coarse = true; const eastWall = drawIn(flat(EAST), [1, 4.1, 0.06, -0.3, 0.3, 0.3, 0.3]), westWall = drawIn(flat(WEST), [3.51, 1, 1, 0.3, 0.3, 0.3, 0.3, 0.3]), roofE = under(K, EAST, THICK), roofW = under(K, WEST, THICK);
  for (const [t, fine] of [[s, true], [light, false]]) {
    plate(K, t, Z, EAST, THICK, fine); plate(K, t, Z, WEST, THICK, fine);
    // ---- the east hall
    eastWall.forEach((p, i) => {
      const q = eastWall[(i + 1) % eastWall.length], w = side(Z, p, q), H = (x) => roofE([w.P(x, 0, 0)[0], -w.P(x, 0, 0)[2]]);
      if (i === 0) { // Southwest: glass under the roof over a dark leaning wall, and the glazed entrance beside the west hall.
        const h0 = 7.2, open = 9.5; band(t, w, 0, w.l, h0, H, 3.4, fine);
        tiles(t, TEAL, w, 0, open + 1.4, DEEP, h0, 0.02, 3.2); if (fine) for (let x = 0; x <= open; x += open / 4) t.bar(BAR, w.P(x, 0.06, 0), w.P(x, 0.06, h0), 0.1);
        for (const h of fine ? [2.5, 4.9] : []) t.bar(BAR, w.P(0, 0.06, h), w.P(open, 0.06, h), 0.09);
        const n = fine ? 5 : 1, x0 = (h) => open - 1.2 + ((h0 - h) / h0) * 2.4; for (let k = 0; k < n; k++) for (const [lo, hi] of fine ? [[DEEP, 0], [0, 3.6], [3.6, h0]] : [[DEEP, h0]]) { const at = (h, f) => x0(h) + (w.l - x0(h)) * f, lean = (h) => 0.12 + 0.75 * (1 - h / h0); t.quad(SHADE, w.P(at(lo, k / n), lean(lo), lo), w.P(at(lo, (k + 1) / n), lean(lo), lo), w.P(at(hi, (k + 1) / n), lean(hi), hi), w.P(at(hi, k / n), lean(hi), hi)); }
        t.quad(SHADE, w.P(x0(h0), 0.12, h0), w.P(w.l, 0.12, h0), w.P(w.l, 0, h0), w.P(x0(h0), 0, h0)); for (const [x, y, turn] of [[x0(DEEP), x0(h0), 1], [w.l, w.l, 0]]) { const q = [w.P(x, 0, DEEP), w.P(x, 1.2, DEEP), w.P(y, 0.12, h0), w.P(y, 0, h0)]; t.quad(SHADE, ...(turn ? q : q.reverse())); }
      } else if (i === 1) { // The finned front. `along` turns meters from the tip of the roof into meters along this wall.
        const s0 = (p[0] - TIP[0]) * U[0] + (p[1] - TIP[1]) * U[1], a0 = FIRST - (COUNT - 1) * FIN - s0, at = many(COUNT, (k) => a0 + k * FIN), first = a0 - (FIN - WIDE), end = at.at(-1) + WIDE;
        fins(t, w, at, H, fine);
        if (fine) { tiles(t, WHITE, w, end, w.l, DEEP, H, 0, 3.5); tiles(t, WHITE, w, first, end, DEEP, 0.19); } else tiles(t, WHITE, w, first, w.l, DEEP, H, 0, 99);
        band(t, w, 0, first, 7.2, H, 3, fine); tiles(t, SHADE, w, 0, first, DEEP, 7.2, 0.02);
      } else if (i === 2) { // The end wall, cut off at its upper far corner.
        const e = w.l, m = e - 0.32; tiles(t, WHITE, w, 0, m, DEEP, H, 0, 2); tiles(t, WHITE, w, m, e, DEEP, 8.45); t.tri(WHITE, w.P(m, 0, 8.45), w.P(e, 0, 8.45), w.P(m, 0, H(m)));
      } else tiles(t, i === 6 ? WHITE : WHITE, w, 0, w.l, i === 6 ? 6 : DEEP, H);
    });
    // ---- the west hall, the same the other way around
    westWall.forEach((p, i) => {
      const q = westWall[(i + 1) % westWall.length], w = side(Z, p, q), H = (x) => roofW([w.P(x, 0, 0)[0], -w.P(x, 0, 0)[2]]);
      if (i === 0) { const n = 9, end = w.l - 1.4, a0 = end - WIDE - (n - 1) * FIN, first = a0 - (FIN - WIDE); fins(t, w, many(n, (k) => a0 + k * FIN), H, fine, [2.3, 4.84]); if (fine) { tiles(t, WHITE, w, 0, first, DEEP, H); tiles(t, WHITE, w, end, w.l, DEEP, H); tiles(t, WHITE, w, first, end, DEEP, 0.19); } else tiles(t, WHITE, w, 0, w.l, DEEP, H, 0, 99); }
      else if (i === 1) { band(t, w, 0, w.l, 5.35, H, 4.6, fine); tiles(t, SHADE, w, 0, w.l, DEEP, 5.35); }
      else if (i === 2) { band(t, w, 0, w.l, 5.35, H, 3, fine); tiles(t, TEAL, w, 0, w.l, DEEP, 5.35, 0.02, 3); if (fine) { const n = 4; for (let k = 0; k <= n; k++) t.bar(BAR, w.P((w.l * k) / n, 0.06, -1), w.P((w.l * k) / n, 0.06, 5.35), 0.1); for (const h of [1.6, 3.5]) t.bar(BAR, w.P(0, 0.06, h), w.P(w.l, 0.06, h), 0.09); } }
      else if (i !== 3) tiles(t, WHITE, w, 0, w.l, DEEP, H);
    });
    // ---- the gray blocks before both halls, and the lower one under the glass of the west hall
    bunker(K, t, Z, [[3973.8, 3364.8], [3987, 3357.4], [3993.7, 3362.3], [3990.4, 3370.4], [3978.5, 3368.9], [3971.2, 3367.6]], DEEP, 6.9, GRAY, RED, fine);
    bunker(K, t, Z, [[3901, 3361], [3905.5, 3355], [3921, 3362.6], [3917.8, 3367.6]], DEEP, 5.4, GRAY, RED, fine);
    const low = side(Z, [3921.5, 3362.4], [3936, 3368.8]); bunker(K, t, Z, [[0, -2.2], [0, 0], [low.l, 0], [low.l, -2.2]].map(([x, o]) => { const v = low.P(x, o, 0); return [v[0], -v[2]]; }), DEEP, 3.2, GRAY, ROOF, fine);
    if (fine) { block(t, DARK, low, 11, 14.2, -0.05, 0.03, 0.3, 2.3); t.quad(GLASS, low.P(11.1, 0.05, 0.4), low.P(14.1, 0.05, 0.4), low.P(14.1, 0.05, 2.2), low.P(11.1, 0.05, 2.2)); t.bar(BAR, low.P(12.6, 0.07, 0.4), low.P(12.6, 0.07, 2.2), 0.06); }
    // ---- the white forecourt wall toward the avenue, the low gray one at its end, and the wall on the west side
    stand(t, WHITE, Z, FORE, 0.32, DEEP, WALL_H); stand(t, GRAY, Z, LOW, 0.25, DEEP, 1.31); stand(t, WHITE, Z, [[3874.5, 3379.5], [3900.6, 3361.2]], 0.32, DEEP, 3.1);
    if (!fine) continue;
    const l = side(Z, FORE[0], FORE[1]), r = side(Z, FORE[1], FORE[2]);
    // A frame of thin ledges that runs around the corner, the joints, a gray foot, drains and two bare cameras.
    const ledge = (w, a, b, h) => block(t, WHITE, w, a, b, 0, 0.09, h - 0.03, h + 0.03); for (const h of [2.33, 0.53]) { ledge(l, l.l - 9.6, l.l + 0.09, h); ledge(r, -0.09, 1.02, h); } block(t, WHITE, l, l.l - 9.6, l.l - 9.54, 0, 0.09, 0.5, 2.36); block(t, WHITE, r, 0.99, 1.05, 0, 0.09, 0.5, 2.36);
    for (const x of [4.5, 6.7, 9]) t.quad(SEAM, r.P(x, 0.008, 0.1), r.P(x + 0.03, 0.008, 0.1), r.P(x + 0.03, 0.008, 2.8), r.P(x, 0.008, 2.8)); for (let x = 4; x < l.l - 10; x += 4.5) t.quad(SEAM, l.P(x, 0.008, 0.1), l.P(x + 0.03, 0.008, 0.1), l.P(x + 0.03, 0.008, 2.8), l.P(x, 0.008, 2.8));
    t.quad(BASE, r.P(0, 0.01, -0.5), r.P(r.l, 0.01, -0.5), r.P(r.l, 0.01, 0.13), r.P(0, 0.01, 0.1)); for (const x of [l.l - 1.4, l.l - 5, l.l - 9.4]) block(t, DARK, l, x, x + 0.2, -0.05, 0.012, 0.05, 0.2); block(t, SEAM, r, 2.7, 3.2, 0, 0.16, 0.02, 0.13);
    for (const [w, x, e] of [[l, l.l - 0.3, -1], [r, 0.5, 1]]) { t.bar(WHITE, w.P(x, 0, 2.62), w.P(x, 0.14, 2.62), 0.07); t.bar(WHITE, w.P(x, 0.15, 2.62), w.P(x + 0.34 * e, 0.3, 2.56), 0.1); }
  }
  return { s, light, at: lowest(K, [CORNER, [3905.5, 3355], [3901, 3361], [3874.5, 3379.5], [3892.5, 3381], ...westWall, ...eastWall]), gates: gates(K.LAT, K.LON, K.KX, K.KY) };
}
/** Ways to walk under the edges of the roofs, which would stop people otherwise, and around the south tip. */
const gates = (LAT, LON, KX, KY) => { const ll = ([x, y]) => [LAT + y / KY, LON + x / KX].map((v) => Math.round(v * 1e7) / 1e7); return [{ width: 3.2, height: 8.5, ends: [front(17.5, 2.75), front(50.5, 2.75)].map(ll) }, { width: 5, height: 5, ends: [[3936.5, 3366.5], [3943.6, 3375.6]].map(ll) }]; };

// ---------------------------------------------------------------- the grounds
/** The paths, the plaza by the car park and its low steps, all from OpenStreetMap. */
const PATHS = [[[3893.1, 3341.5], [3921.4, 3353.1], [3925.4, 3355.4], [3928, 3358.3], [3933.6, 3361.7], [3942, 3363.5], [3949.6, 3362.2], [3956, 3357.9], [3960.3, 3353.3], [3962.9, 3347.6], [3967, 3345.5], [3974.3, 3344.6], [3984.5, 3345.5], [3988.2, 3349.3], [3993.4, 3350.7], [3998.9, 3349.6], [4013.8, 3345.1], [4023.4, 3343.1], [4033.3, 3343.4]], [[4025.6, 3312.7], [4033, 3318]], [[3857, 3414.1], [3865, 3376.3], [3866.7, 3367.1], [3866.7, 3360.7], [3868.5, 3350.9], [3871.2, 3347.1], [3878.7, 3345.3], [3886.7, 3344.6], [3893.1, 3341.5], [3888.3, 3337], [3883.9, 3331.8], [3879.6, 3323.4], [3876.9, 3316.3], [3875.3, 3304.1], [3878, 3294.4], [3883.9, 3289.1], [3891.5, 3284.3], [3902.8, 3277.9], [3910.6, 3274.8], [3946, 3268.3]]];
/** The asphalt sidewalk of the avenue, 3 m wide on the map. */
const SIDEWALK = [[4044.9, 3320.7], [4044.4, 3325.9], [4043.9, 3330.7], [4034.3, 3336.6], [4033.3, 3343.4], [4032.3, 3350.9], [4031.7, 3371.7], [4034.1, 3386.8], [4031.7, 3402.1], [4028.1, 3411.8], [4020.8, 3423.8], [4011.2, 3433.7], [3998.2, 3441.6], [3986.2, 3447.7]];
const PLAZA = [[3984.2, 3308], [3963.3, 3291], [3939.9, 3301.3], [3937.5, 3299.6], [3980.6, 3280], [4027.4, 3311.9], [4025.6, 3312.7], [4013.6, 3318.5], [4006.9, 3317.2], [4007.3, 3313.3], [4002.6, 3315.6], [3994.5, 3309.4]], STEPS = [[[3984.2, 3308], [3994.5, 3309.4], [4002.6, 3315.6]], [[3983.7, 3312.6], [3995.7, 3314.1], [3999.3, 3317.1]]];
/** Flat things that the map draws as blocks of 9 m. The satellites' heights show nothing standing on them in 2018, 2020 and 2023. */
const FLATS = [[[3937.6, 3404.6], [3934.7, 3424.8], [3958.4, 3426.4], [3962.4, 3396.6], [3950, 3402.5]], [[3917.1, 3409.7], [3911.5, 3416.6], [3915.2, 3425.3], [3924.2, 3426.5], [3930.2, 3420], [3926.4, 3411]]];
/** Spots of lamps and trees, read from the drone photo and the one from the sidewalk: place, height and width of the crown. */
const LAMPS = [[3982, 3314.5], [3947, 3329], [3954, 3334.5], [3955, 3306], [4004.5, 3371.8], [4010, 3407.5]], TREES = [[4020, 3408.5, 13.2, 6.2], [4009, 3413, 8.5, 3.8], [4018.4, 3374.6, 6.8, 2.5], [4018.6, 3370.4, 8.5, 2.9], [3999, 3358.6, 3, 1.4], [3968, 3322.5, 8.5, 4.2], [3976.5, 3327, 9, 4.6], [3965.5, 3337, 8.8, 4], [3941, 3316, 8.4, 3.9], [3921, 3326, 7.6, 3.7]], PALM = [3934, 3339.5, 7.5];

/** A shade tree: a trunk that forks and a crown of small leaf clusters with gaps between them. */
function tree(K, s, light, [x, y, high, r], seed) {
  const g = K.ground(x, y), tones = [["planting #587243", "planting #667f4b"], ["planting #546c3e", "planting #617a47"], ["planting #6a7d48", "planting #7a8a53"]][seed % 3], P = (a, b, h) => [x + a, g + h, -(y + b)], fork = high * 0.3, thick = 0.1 + high * 0.017;
  s.skin(BARK, [[thick * 1.7, -0.3], [thick * 1.1, 0.4], [thick, fork]].map(([q, h]) => K.round(q, g + h, 7, x, -y)), { cap: false }); light.bar(BARK, P(0, 0, -0.2), P(0, 0, high * 0.5), thick * 1.7);
  const clumps = [[0, 0, high * 0.86, r * 0.42]]; for (const [m, d, h] of [[5, 0.42, 0.74], [8, 0.74, 0.56]]) for (let k = 0; k < m; k++) { const w = seed + ((k + 0.6 * hash(seed, k + m)) / m) * 2 * PI, e = r * d * (0.85 + 0.3 * hash(seed, k + 20 + m)); clumps.push([e * cos(w), e * sin(w), high * (h + 0.12 * (hash(seed, k + 30 + m) - 0.5)), r * 0.38 * (0.85 + 0.35 * hash(seed, k + 40 + m))]); }
  for (const [a, b, h, q] of clumps.slice(1).filter((_, k) => k % 2 === 0)) { const mid = P(a * 0.4, b * 0.4, fork + (h - fork) * 0.55); s.bar(BARK, P(0, 0, fork * 0.92), mid, thick * 0.9); s.bar(BARK, mid, P(a * 0.85, b * 0.85, h), thick * 0.5); }
  const put = (m, c, n, ...q) => { for (let i = 2; i < q.length; i++) { const t = [q[0], q[i - 1], q[i]], e = K.cross(K.sub(t[1], t[0]), K.sub(t[2], t[0])), o = e[0] * n[0] + e[1] * n[1] + e[2] * n[2] >= 0 ? [0, 1, 2] : [0, 2, 1]; s.tri(m, ...o.map((k) => t[k])); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...n, ...n, ...n); } };
  clumps.forEach(([a, b, h, q], j) => { const c = P(a, b, h), full = max(30, Math.round(20 * q * q + 34)); for (let i = 0; i < full; i++) {
    const w = i * 2.399 + j, z = 1 - (2 * (i + 0.5)) / full, f = sqrt(1 - z * z), e = q * (0.62 + 0.46 * hash(seed + i, j)), o = [cos(w) * f, z * 0.82, sin(w) * f], p = o.map((v, k) => c[k] + v * e), v = [o[0] * 0.75 + (a / r) * 0.3, max(0.12, o[1] + 0.55), o[2] * 0.75 - (b / r) * 0.3], L = hypot(...v), n = v.map((k) => k / L), turn = hash(i, seed + j) * 6.28, size = (0.42 + 0.34 * hash(i + 9, j)) * min(1, 0.55 + q * 0.3), u = [cos(turn) * size, (hash(i, j + 5) - 0.5) * 1.5 * size, sin(turn) * size], t = [-sin(turn) * size * 0.55, (hash(i + 3, j) - 0.4) * size * 1.7, cos(turn) * size * 0.55], at = (k, l) => p.map((d, i2) => d + u[i2] * k + t[i2] * l);
    put(tones[(i + j) % 2], c, n, at(-1, 0), at(0, -1), at(1, 0), at(0, 1));
  } });
  light.skin(tones[0], [[0.62, 0.42], [1, 0.62], [0.5, 0.93]].map(([e, h]) => K.round(r * e, g + high * h, 5, x, -y)), { base: true });
}
/** The lamp of the photo: a thin post whose two arms carry a flat ring that shines down. */
function lamp(K, s, [x, y], high = 6.2) {
  const g = K.ground(x, y), P = (a, b, h) => [x + a, g + h, -(y + b)], ring = (r, h) => K.round(r, g + h, 16, x, -y); s.skin(POST, [ring(0.13, 0).filter((_, i) => i % 2 === 0), ring(0.055, high - 0.75).filter((_, i) => i % 2 === 0)], { cap: false }); s.skin(POST, [[0.2, -0.1], [0.2, 0.05]].map(([r, h]) => K.round(r, g + h, 8, x, -y)));
  for (const e of [-1, 1]) s.bar(POST, P(0, 0, high - 0.78), P(0.42 * e, 0, high - 0.06), 0.07); const [a, b, c, d] = [ring(0.5, high - 0.08), ring(0.34, high - 0.08), ring(0.5, high), ring(0.34, high)]; a.forEach((_, i) => { const j = (i + 1) % 16; s.quad(LAMP, a[i], b[i], b[j], a[j]); s.quad(POST, c[i], c[j], d[j], d[i]); s.quad(POST, a[i], a[j], c[j], c[i]); s.quad(POST, b[j], b[i], d[i], d[j]); });
}
export function grounds(K) {
  const s = K.shape(), light = K.shape(), both = [s, light], floors = [], Z = level(K); s.normals = new Map();
  const lay = (ring, m, h, far = true) => { for (const t of far ? both : [s]) K.pave(t, K.ccw(ring), m, h); }, line = (pts, m, w, h) => { for (let i = 0; i + 1 < pts.length; i++) K.pave(s, K.strip(pts[i], pts[i + 1], w), m, h); };
  // The forecourt on the avenue in large smooth slabs, the court behind its wall, and the terrace before the entrance.
  const FORECOURT = [[4014.4, 3376.3], [4019.4, 3366.4], [4024.6, 3364], [4031.2, 3368], [4032.2, 3387], [4030.6, 3400], [4025.8, 3396.1], [4022.2, 3398.2], CORNER], COURT = [[3989, 3371], [3985.6, 3357.6], [3993.5, 3362], [4022.1, 3381.7], [4021.9, 3398.5], [4013.4, 3398], [4013.3, 3394.3], front(12, 0.8)], TERRACE = [[3905.8, 3354.8], [3912.5, 3336.4], [3950.1, 3340.1], [3954, 3357], [3968, 3363.6], [3944, 3377], [3936, 3369.4], [3921.3, 3362.5]];
  lay(FORECOURT, SMOOTH, 0.045); lay(COURT, PALE, 0.045); lay(TERRACE, PALE, 0.045); lay(PLAZA, SMOOTH, 0.045); for (const r of FLATS) lay(r, PALE, 0.045, false);
  for (const [a, b] of [[[4022.4, 3381.6], [4031.7, 3386.2]], [[4022.3, 3390.6], [4031.8, 3392.4]], [[4014.6, 3376.2], [4031.6, 3376.6]], [[3992, 3366], [4003, 3381]], [[4003, 3368.6], [4011, 3388]], [[4021.8, 3389.6], [4013.6, 3390.4]], [[3915, 3349], [3952.4, 3352]], [[3925, 3337.8], [3923, 3363]], [[3938, 3339], [3938, 3369.6]]]) line([a, b], SEAM, 0.05, 0.062);
  for (const [k, p] of PATHS.entries()) { const w = k === 2 ? 2 : 2.4; for (let i = 0; i + 1 < p.length; i++) K.pave(s, K.strip(p[i], p[i + 1], w), WALK, 0.05 + 0.002 * (i % 2) + 0.004 * k); if (k < 2) for (const q of p.slice(1, -1)) K.pave(s, many(8, (j) => [q[0] + cos((j / 8) * 2 * PI) * w * 0.5, q[1] + sin((j / 8) * 2 * PI) * w * 0.5]), WALK, 0.056); }
  line(SIDEWALK, ASPHALT, 3, 0.04); for (const q of SIDEWALK.slice(1, -1)) K.pave(s, many(10, (j) => [q[0] + cos((j / 10) * 2 * PI) * 1.5, q[1] + sin((j / 10) * 2 * PI) * 1.5]), ASPHALT, 0.042);
  // Two broad concrete steps to sit on, facing the plaza by the car park. The map says where they are, and their number is estimated.
  const base = min(...STEPS.flat().map((p) => K.ground(...p))); for (let k = 0; k < 2; k++) { const at = (i, f) => K.lerp(STEPS[0][i], STEPS[1][i], f), h = K.ground(3994, 3311) + 0.42 * (k + 1); for (let i = 0; i < 2; i++) { const [a, b, c, d] = [at(i, k / 2), at(i + 1, k / 2), at(i + 1, 1), at(i, 1)]; s.skin(CURB, [base - 0.4, h].map((y) => K.ccw([a, b, c, d]).map((p) => [p[0], y, -p[1]]))); if (k === 1) light.skin(CURB, [base - 0.4, h - 0.3].map((y) => K.ccw([at(i, 0), at(i + 1, 0), c, d]).map((p) => [p[0], y, -p[1]]))); floors.push({ width: 2, line: [at(i, (k + 0.5) / 2), at(i + 1, (k + 0.5) / 2)].map(([x, y]) => [x, y, h]) }); } }
  TREES.forEach((t, k) => tree(K, s, light, t, k + 1)); for (const p of LAMPS) lamp(K, s, p); K.fanPalm(s, light, PALM.slice(0, 2), PALM[2]);
  return { s, light, floors, at: lowest(K, [...PATHS.flat(), ...PLAZA, ...TREES, ...LAMPS]), Z };
}

/** The car park south of the center: its outline and aisles are from OpenStreetMap, and a photo of 2014 shows it full of cars between trees. */
const LOT = [[4047, 3325.7], [4027.4, 3311.9], [3980.6, 3280], [3973.1, 3273.5], [3968.3, 3271.2], [3947.6, 3279.7], [3939.1, 3244], [4051.7, 3209.7], [4043, 3289.3], [4034.7, 3295.6], [4033.8, 3298.2], [4034.1, 3301.2], [4036.3, 3304.2], [4039.9, 3306], [4043.5, 3306.1], [4046.5, 3305], [4049.4, 3302.1]];
const AISLES = [[[4044.9, 3320.7], [4027.1, 3308.1], [4014.2, 3299], [3999.3, 3288.4], [3985.8, 3279.4]], [[3985.8, 3279.4], [3988.3, 3242.8], [3990.3, 3240.4], [4006.1, 3233.4], [4023.9, 3228.1], [4040.3, 3224.9], [4043, 3227.5], [4032.9, 3287.2], [4029.4, 3302.1]], [[3999.3, 3288.4], [4006.1, 3233.4]], [[4014.2, 3299], [4023.9, 3228.1]], [[3985.8, 3279.4], [3981.3, 3276.7], [3975.5, 3262.3], [3971.6, 3260.6], [3951.3, 3267.1]]];
export function parking(K) {
  const ll = ([x, y]) => [K.LAT + y / K.KY, K.LON + x / K.KX], o = K.carPark({ lot: LOT.map(ll), ways: AISLES.map((l) => ({ aisle: true, line: l.map(ll) })), building: flat(EAST).map(ll) }, { cars: 0.45, trees: 11, lamps: 30 });
  // From far away its small clipped trees and thin posts can't be seen.
  for (const m of [...o.light.sets.keys()]) if (!m.startsWith("concrete")) o.light.sets.delete(m); return { ...o, at: lowest(K, LOT) };
}
