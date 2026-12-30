// Torre Tres Ríos, for culiacan.mjs.
// Measured in and drawn from photos with an open license only, by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0). Six of them were matched to the map's outline at once, and that gave the columns, floors, windows, crown and mast:
// - https://www.sinaloa360.com/torre-tres-rios/ and https://www.sinaloa360.com/centro-comercial-forum-culiacan/
// The signs, their names and the banners are left out, and the frames over the roof stay blank. Keep them so.
import { ShapeUtils, Vector2 } from "three";
const { PI, cos, sin, max, min, hypot, atan2, sqrt } = Math;
/** u runs southeast along the avenue, v northeast, away from it. The tower's middle is the spot. */
const SPOT = [24.815717, -107.399455], TURN = -36.6;
const WALL = "paint #dcc7a0", TRIM = "paint #decdae", PANEL = "paint #ccb996", CORE = "paint #e3cfa8", LINE = "concrete #b9a98d", BASE = "paint #ddd2be", ROOF = "concrete #b5ada0", TILE = "stone #b8aea0", GREEN = "glass #6f9d94", DARK = "glass #33434f", FRAME = "metal #55605f", RAIL = "metal #d8cdb8", RED = "paint #a3303a", ORANGE = "paint #cf5f2c", SHUT = "metal #cdc9c0", BLUE = "neon #8a8cc4", MAST = "metal #d9d0bd", GEAR = "metal #a9aba6", BLACK = "dull #2c2b2a", TAR = "dull #56565a", YELLOW = "paint #d9a62e";
/** The columns of the tower and the corners of its smooth back, in meters. */
const P1 = [-12.72, 3.4], P2 = [-3.5, -5.45], P3 = [5.15, -5.45], P4 = [14.1, 3.55], P5 = [14.1, 12.7], PW = [-12.72, -5.8], PS = [14.1, -5.45], K1 = [-4.1, 3.4], Q = [4.8, 12.7], J = [3.6, 15.1], E1 = [-3.1, 18.15], E = [-4.2, 18.45], E2 = [-5.3, 18.05], N0 = [-12.8, 13.8];
/** Four plans, from the podium up: with two corners cut off, the full square, one corner cut off, and the smaller top. */
const BACK = [Q, J, E1, E, E2, N0], CUT = [P1, P2, P3, P4, P5, ...BACK], FULL = [PW, PS, P5, ...BACK], HALF = [P1, P2, PS, P5, ...BACK], TOP = [P1, K1, P3, P4, ...BACK];
/** The top of the band under floor k, and the foot and head of its windows. */
const DH = 4.42, B = (k) => 45.08 + (k - 8) * DH, SILL = (k) => B(k) + 0.3, HEAD = (k) => B(k) + 2.87;
const DECK = 12, plan = (k) => (k < 3 || (k > 7 && k < 14) ? CUT : k < 6 ? FULL : k < 8 ? HALF : TOP);

export function tower(K) {
  const s = K.shape(), light = K.shape(), f = K.turned(SPOT, TURN), P = (u, v, h) => f.p([u, v], h), floors = [], { block, pipe, lerp, len } = K;
  const floor = (width, ...line) => floors.push({ width, line: line.map(([u, v, h]) => [...f.flat([u, v]), f.g + h]) });
  const both = (m, ...q) => { s.quad(m, ...q); s.quad(m, ...[...q].reverse()); };
  /** A spot on the wall from a to b: x meters along it and d meters in front of it. The outside is on the right. */
  const on = (a, b, x, d = 0) => { const l = len(a, b), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + e[0] * x + e[1] * d, a[1] + e[1] * x - e[0] * d]; };
  const face = (t, m, a, b, h0, h1) => { if (h1 - h0 > 0.005 && len(a, b) > 0.005) t.quad(m, P(...a, h0), P(...b, h0), P(...b, h1), P(...a, h1)); };
  /** A level sheet over any ring that runs counterclockwise, seen from above or from below. */
  const sheet = (t, m, ring, h, up = true) => { for (const [a, b, c] of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const q = [ring[a], ring[b], ring[c]], turn = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) > 0; t.tri(m, ...(turn === up ? q : q.reverse()).map((p) => P(...p, h))); } };
  const sides = (t, m, ring, h0, h1) => ring.forEach((p, i) => face(t, m, p, ring[(i + 1) % ring.length], h0, h1));
  const plate = (t, m, ring, h0, h1, top = m) => { sides(t, m, ring, h0, h1); sheet(t, top, ring, h1); sheet(t, m, ring, h0, false); };
  /** A ring moved outward by d, or a different d for each side, with a round balcony of radius r around some corners. */
  function outline(ring, d, discs = {}, { seg = 0.42, ease = 0.8 } = {}) {
    const n = ring.length, out = [], arcs = [], D = (i) => (typeof d === "number" ? d : d[(i + n) % n] ?? 0);
    ring.forEach((p, i) => {
      const a = ring[(i + n - 1) % n], c = ring[(i + 1) % n], l1 = len(a, p), l2 = len(p, c), e1 = [(p[0] - a[0]) / l1, (p[1] - a[1]) / l1], e2 = [(c[0] - p[0]) / l2, (c[1] - p[1]) / l2], d1 = D(i - 1), d2 = D(i), n1 = [e1[1], -e1[0]], n2 = [e2[1], -e2[0]], r = discs[i];
      if (r) {
        const x1 = sqrt(r * r - d1 * d1), x2 = sqrt(r * r - d2 * d2), from = [p[0] + n1[0] * d1 - e1[0] * x1, p[1] + n1[1] * d1 - e1[1] * x1], to = [p[0] + n2[0] * d2 + e2[0] * x2, p[1] + n2[1] * d2 + e2[1] * x2], w0 = atan2(from[1] - p[1], from[0] - p[0]); let w1 = atan2(to[1] - p[1], to[0] - p[0]); while (w1 < w0) w1 += 2 * PI;
        const g = ease ? min(0.35, ease / r / 1.6) : 0, steps = max(2, Math.ceil((w1 - w0 - 2 * g) / seg)), arc = Array.from({ length: steps + 1 }, (_, k) => { const w = w0 + g + ((w1 - w0 - 2 * g) * k) / steps; return [p[0] + r * cos(w), p[1] + r * sin(w)]; });
        if (ease) out.push([from[0] - e1[0] * ease, from[1] - e1[1] * ease]); out.push(...arc); if (ease) out.push([to[0] + e2[0] * ease, to[1] + e2[1] * ease]); arcs.push({ p, r, w0: w0 + g, w1: w1 - g });
      } else { const z = e1[0] * e2[1] - e1[1] * e2[0]; if (Math.abs(z) < 0.02) out.push([p[0] + n2[0] * d2, p[1] + n2[1] * d2]); else { const q = [p[0] + n1[0] * d1, p[1] + n1[1] * d1], w = [p[0] + n2[0] * d2, p[1] + n2[1] * d2], k = ((w[0] - q[0]) * e2[1] - (w[1] - q[1]) * e2[0]) / z; out.push([q[0] + e1[0] * k, q[1] + e1[1] * k]); } }
    });
    return { ring: out, arcs };
  }
  /** A thin railing along a line of points. */
  const fence = (line, h, high = 1, rows = 3, m = RAIL, gap = 1.5) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; for (let k = 1; k <= rows; k++) s.bar(m, P(...a, h + (high * k) / rows), P(...b, h + (high * k) / rows), k === rows ? 0.06 : 0.035); const n = max(1, Math.round(len(a, b) / gap)); for (let k = 0; k < n; k++) { const q = lerp(a, b, k / n); s.bar(m, P(...q, h), P(...q, h + high), 0.045); } } const z = line.at(-1); s.bar(m, P(...z, h), P(...z, h + high), 0.045); };
  const arcLine = ({ p, r, w0, w1 }, back = 0.14, trim = 0.1) => { const n = max(3, Math.ceil((w1 - w0) / 0.45)); return Array.from({ length: n + 1 }, (_, k) => { const w = w0 + trim + ((w1 - w0 - 2 * trim) * k) / n; return [p[0] + (r - back) * cos(w), p[1] + (r - back) * sin(w)]; }); };
  /** A raised edge around a terrace: its outside, top and inside. */
  function rim(t, m, ring, h0, h1, thick = 0.22, some = () => true) {
    const n = ring.length, inner = ring.map((p, i) => { const a = ring[(i + n - 1) % n], c = ring[(i + 1) % n], l1 = len(a, p) || 1, l2 = len(p, c) || 1, x = [-(p[1] - a[1]) / l1 - (c[1] - p[1]) / l2, (p[0] - a[0]) / l1 + (c[0] - p[0]) / l2], l = hypot(...x) || 1; return [p[0] + (x[0] / l) * thick, p[1] + (x[1] / l) * thick]; });
    ring.forEach((p, i) => { const j = (i + 1) % n, q = ring[j]; if (!some(p, q)) return; face(t, m, p, q, h0, h1); face(t, m, inner[j], inner[i], h0, h1); t.quad(m, P(...p, h1), P(...q, h1), P(...inner[j], h1), P(...inner[i], h1)); });
  }
  /** A wall from a to b with openings, each [from, to, foot, head] along it. */
  function wall(m, a, b, h0, h1, holes = []) {
    let x = 0; const L = len(a, b), at = (v, d = 0) => on(a, b, v, d);
    for (const o of [...holes].sort((p, q) => p.a - q.a)) { face(s, m, at(x), at(o.a), h0, h1); face(s, m, at(o.a), at(o.b), h0, o.c); face(s, m, at(o.a), at(o.b), o.d, h1); opening(m, a, b, o); x = o.b; }
    face(s, m, at(x), at(L), h0, h1);
  }
  function opening(m, a, b, o) {
    const { a: x0, b: x1, c, d, deep = 0.32, glass = DARK, cols = max(1, Math.round((x1 - x0) / 1.15)), cross = 0.62, arch, rail, hood, inside, edge = TRIM } = o, at = (x, z = 0) => on(a, b, x, z), pt = (x, z, h) => P(...at(x, z), h), D = -deep;
    // The four sides of the recess.
    s.quad(edge, pt(x0, 0, c), pt(x0, D, c), pt(x0, D, d), pt(x0, 0, d)); s.quad(edge, pt(x1, D, c), pt(x1, 0, c), pt(x1, 0, d), pt(x1, D, d)); s.quad(edge, pt(x0, 0, c), pt(x1, 0, c), pt(x1, D, c), pt(x0, D, c)); s.quad(edge, pt(x0, D, d), pt(x1, D, d), pt(x1, 0, d), pt(x0, 0, d));
    if (inside) wall(PANEL, at(x0, D), at(x1, D), c, d, inside);
    else if (o.shut) { face(s, o.shut, at(x0, D), at(x1, D), c, d); for (let h = c + 0.3; h < d; h += 0.3) s.bar(LINE, pt(x0, D + 0.01, h), pt(x1, D + 0.01, h), 0.03); }
    else {
      face(s, glass, at(x0, D), at(x1, D), c, d);
      for (let k = 0; k <= cols; k++) { const x = min(x1 - 0.04, max(x0 + 0.04, x0 + ((x1 - x0) * k) / cols)); s.bar(FRAME, pt(x, D + 0.04, c), pt(x, D + 0.04, d), 0.06); }
      for (const h of [c + 0.04, d - 0.04, ...(cross ? [c + (d - c) * cross] : [])]) s.bar(FRAME, pt(x0, D + 0.04, h), pt(x1, D + 0.04, h), 0.06);
    }
    if (arch) { const r = (x1 - x0) / 2, c0 = (x0 + x1) / 2, up = min(r, 0.75); for (const z of [1, -1]) for (let k = 0; k < 4; k++) { const [w, v] = [k, k + 1].map((i) => (i / 4) * (PI / 2)), q = (y) => [c0 + z * r * cos(y), d - up + up * sin(y)], [x, h] = q(w), [y, g] = q(v), tri = [pt(c0 + z * r, 0.01, d), pt(x, 0.01, h), pt(y, 0.01, g)]; s.tri(m, ...(z > 0 ? [tri[0], tri[2], tri[1]] : tri)); s.quad(edge, ...(z > 0 ? [pt(x, 0, h), pt(y, 0, g), pt(y, D, g), pt(x, D, h)] : [pt(y, 0, g), pt(x, 0, h), pt(x, D, h), pt(y, D, g)])); } }
    if (hood) for (const [x, z] of [[x0, -1], [x1, 1]]) s.bar(TRIM, pt(x - z * 0.1, 0.2, d + 0.22), pt(x + z * 0.55, 0.2, d - 0.3), 0.4, 0.1);
    if (rail) { const g = c + 0.02; for (const h of [0.35, 0.7, 1.02]) s.bar(RAIL, pt(x0, 0.03, g + h), pt(x1, 0.03, g + h), 0.045); const n = max(2, Math.round((x1 - x0) / 0.9)); for (let k = 0; k <= n; k++) { const x = x0 + 0.03 + ((x1 - x0 - 0.06) * k) / n; s.bar(RAIL, pt(x, 0.03, g), pt(x, 0.03, g + 1.02), 0.04); } }
  }
  const win = (a, b, k, more = {}) => ({ a, b, c: SILL(k), d: HEAD(k), ...more });
  /** A recess as high as the floor, with a window at its back and a railing in front. */
  const bay = (a, b, k, h0, h1, more = {}) => ({ a, b, c: h0, d: h1, deep: 0.38, edge: WALL, inside: [{ a: 0.06, b: b - a - 0.06, c: SILL(k) - 0.2, d: HEAD(k), deep: 0.12, cols: 2, rail: true, ...more }] });

  // ------------------------------------------------ the tower, floor by floor
  for (let k = 1; k <= 15; k++) {
    const ring = plan(k), h0 = k === 1 ? DECK - 0.2 : B(k) - 0.1, h1 = k === 15 ? 81.1 : B(k + 1) - 0.1, glass = k === 6 || k === 7 ? GREEN : DARK, wide = (a, b) => win(a, b, k, { glass: k === 5 ? GREEN : glass, cross: 0 });
    const holes = {}, put = (a, b, ...list) => { holes[ring.findIndex((p) => p === a)] = list; };
    const arch = (a, b) => win(a, b, k, { arch: true, hood: true, cols: 2 }), rails = (a, b, more) => win(a, b, k, { rail: true, ...more }), slit = (a) => win(a, a + 0.5, k, { cols: 1, cross: 0, deep: 0.25 });
    if (ring === FULL) {
      put(PW, PS, ...(k === 3 ? [slit(0.95), arch(3.4, 5.3), arch(11.9, 13.9), arch(20.9, 22.9), slit(25.3)] : k === 4 ? [slit(0.95), rails(4.6, 8.2), wide(10.2, 16.5), rails(18.7, 21.6), slit(25.3)] : [slit(0.95), rails(5.9, 8.2, { arch: true, hood: true }), wide(10.2, 16.5), rails(18.7, 20.3, { arch: true, hood: true }), slit(25.3)]));
      put(PS, P5, ...(k === 3 ? [slit(0.9), arch(3.2, 5.1), arch(12.6, 14.6)] : k === 4 ? [slit(0.9), rails(3.4, 6.3), wide(10.1, 16.3)] : [slit(0.9), rails(4.7, 6.3, { arch: true, hood: true }), wide(10.1, 16.3)]));
      put(N0, PW, ...(k === 3 ? [rails(14.4, 16.3, { arch: true, hood: true }), slit(18.1)] : [wide(11.1, 14.7), slit(18.1)]));
    }
    if (ring === HALF) { put(P1, P2, wide(0.8, 3.5), wide(5.25, 7.15), wide(8.8, 11.85)); put(P2, PS, wide(0.95, 7.35), wide(9.6, 16.8)); put(PS, P5, wide(0.9, 8), wide(10.1, 16.3)); }
    if (ring === CUT && k < 3) { const small = (a) => win(a, a + 0.75, k, { cols: 1, cross: 0 }); for (const [a, b] of [[P1, P2], [P3, P4]]) put(a, b, small(1), wide(3.3, 9.2), small(10.5)); put(P2, P3, wide(0.95, 7.35)); put(P4, P5, wide(1, 7.5)); }
    if (ring === CUT && k > 7) {
      put(P1, P2, bay(0.7, 2.6, k, h0, h1), bay(5.2, 7.15, k, h0, h1), bay(9.75, 11.95, k, h0, h1)); put(P3, P4, bay(0.75, 4.1, k, h0, h1, { cols: 3 }), bay(5.2, 7.4, k, h0, h1), bay(8.9, 11.95, k, h0, h1, { cols: 3 }));
      const full = k === 8 || k === 13; put(P2, P3, full ? { ...wide(0.95, 7.35), rail: k === 13 } : bay(3.6, 5.4, k, h0, h1)); put(P4, P5, full ? { ...wide(1, 7.4), rail: k === 13 } : bay(3.3, 5.1, k, h0, h1));
    }
    if (ring === TOP) {
      const tall = (a, b) => bay(a, b, k, h0, h1, { c: SILL(k) - 0.1, d: SILL(k) + (k === 15 ? 3.1 : 2.6), glass: GREEN, rail: false }), thin = (a, b) => win(a, b, k, { d: SILL(k) + (k === 15 ? 3.1 : 2.6), glass: GREEN, cols: 1 });
      put(P1, K1, thin(5, 6.05), { a: 7.1, b: 7.45, c: SILL(k) + 0.6, d: SILL(k) + 0.95, deep: 0.3, glass: BLACK, cols: 1, cross: 0 }); put(K1, P3, tall(0.9, 2.6), tall(5.7, 7.2), tall(10.3, 12.1)); put(P3, P4, tall(1, 2.8), tall(5.5, 7.3), tall(9.9, 11.7)); put(P4, Q, tall(0.95, 2.8), tall(5.9, 7.7), tall(10.2, 12)); put(N0, P1, thin(3.1, 3.8), thin(5.5, 6.7));
    }
    // The side beside the smooth back: a loggia on the 13th floor, and windows in turns below it.
    if (ring !== TOP) put(P5, Q, k === 13 ? { ...wide(0.9, 8.4), deep: 1.9, rail: true } : k < 3 ? wide(2.2, 7) : k % 2 ? rails(3.9, 6, { arch: true }) : rails(4.2, 5.7));
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (BACK.includes(p) && p !== N0) return; wall(WALL, p, q, h0, h1, holes[i]); });
    // The blank wall toward the northwest: a pilaster, a shadow line at each floor and small round drains.
    const west = ring === FULL ? 8.9 : 10.3; for (const h of [h1 - 0.62, h1 + 0.02]) if (k < 14) s.bar(LINE, P(...on(N0, P1, 2.9, 0.02), h), P(...on(N0, P1, west, 0.02), h), 0.06, 0.09);
    if (k < 14) for (const v of k === 7 ? [9, 7.4, 5] : [9, 5]) s.skin(BLACK, [0, 0.03].map((d) => Array.from({ length: 6 }, (_, j) => P(-12.74 - d, v - 0.13 * cos((j * PI) / 3), h0 + 2.1 + 0.13 * sin((j * PI) / 3)))));
    face(s, TRIM, on(N0, P1, 1.7, 0.16), on(N0, P1, 2.75, 0.16), h0, h1 - 0.65); for (const [x, a, b] of [[1.7, 0, 0.16], [2.75, 0.16, 0]]) face(s, TRIM, on(N0, P1, x, a), on(N0, P1, x, b), h0, h1 - 0.65);
    // The slanted struts beside the columns.
    if (k > 7 && k < 13 && k % 2 === 0) s.bar(TRIM, P(...on(P5, Q, 0.7, 0.45), h0 + 0.3), P(...on(P5, Q, 2.6, 0.3), h1 - 0.7), 0.28); if (k > 8 && k < 13) s.bar(TRIM, P(...on(P4, P5, 0.7, 0.35), h0 + 0.3), P(...on(P4, P5, 1.7, 0.2), h1 - 0.7), 0.26);
  }
  // The smooth, windowless back, in pieces that shade well.
  for (let i = 0; i < 5; i++) { const [a, b] = [BACK[i], BACK[i + 1]], n = max(1, Math.round(len(a, b) / 3)); for (let k = 0; k < 16; k++) for (let j = 0; j < n; j++) face(s, CORE, lerp(a, b, j / n), lerp(a, b, (j + 1) / n), 5 + 76.1 * (k / 16), 5 + 76.1 * ((k + 1) / 16)); }
  for (let k = 0; k < 2; k++) face(s, CORE, N0, [N0[0], 11], 5 + k * 4, 9 + k * 4);
  /** Round columns from one height to another. */
  const column = (p, h0, h1, r = 0.55, t = s, n = 12) => { const q = Array.from({ length: n }, (_, i) => [p[0] + r * cos((i / n) * 2 * PI), p[1] + r * sin((i / n) * 2 * PI)]); sides(t, TRIM, q, h0, h1); };
  for (const [p, a, b] of [[P1, 0, 81], [P2, 0, B(14) - 1], [P3, 0, 81], [P4, 0, 81], [P5, 0, B(14) - 1]]) column(p, a, b);
  for (const [[u, v], top] of [[PW, B(6) - 0.8], [PS, B(8) - 0.8]]) block(s, TRIM, P, u - 0.5, v - 0.5, u + 0.5, v + 0.5, 0, top);

  // ------------------------------------------------ bands and round balconies
  const small = [0, 0, 0, 0, 0, 0, 0, 0, 1.3, 1.35, 1.7, 2.1, 2.1, 2.15], inner = BACK.length, back = (d) => [...Array(inner - 1).fill(d), 0.07], glow = (p, h) => pipe(s, BLUE, P, p[0], p[1], 0.72, h - 0.1, h - 0.02, 10);
  for (let k = 2; k <= 13; k++) {
    const r = small[k], [ring, d, discs, rails] = k === 2 ? [CUT, [0.35, 0.35, 0.35, 0.35, 0.9, ...back(-0.4)], { 0: 1, 1: 1, 2: 1.7, 3: 1.7, 4: 1.3 }, [P3, P4]]
      : k < 7 ? [FULL, [0.38, 0.38, 0.9, ...back(-0.4)], { 0: 0.95, 1: 0.95, 2: 1.35 }, [P5]] : k === 7 ? [HALF, [0.4, 0.38, 0.38, 0.9, ...back(-0.4)], { 0: 1.3, 1: 1, 2: 0.95, 3: 1.35 }, [P1, P5]]
      : k === 8 ? [HALF, [0.45, 0.4, 0.5, 0.9, ...back(-0.4)], { 0: 1.3, 1: 1.3, 2: 2.3, 3: 1.35 }, [P1, P2, PS, P5]] : [CUT, [-0.5, 0.42, -0.5, 0.42, 0.9, ...back(-0.4)], { 0: r, 1: r, 2: r, 3: r, 4: r }, [P1, P2, P3, P4, P5]];
    const o = outline(ring, d, discs, { ease: k > 8 ? 1.1 : 0.6, seg: k > 8 ? 0.36 : 0.6 }); plate(s, TRIM, o.ring, B(k) - 0.8, B(k), k === 6 || k === 8 ? ROOF : TRIM);
    for (const a of o.arcs) { if (rails.includes(a.p)) fence(arcLine(a), B(k), 0.95, 3); if (k > 8) glow(a.p, B(k) - 0.8); }
    if (k !== 8 && k < 13) fence([on(P5, Q, 1.5, 0.78), on(P5, Q, 8.2, 0.78)], B(k), 0.95, 3);
  }
  // A half-round balcony in the middle of the cut corner, and the terrace over the west corner with its slanted strut.
  { const c = on(P1, P2, 6.2), e = [0.721, -0.693], n = [-0.693, -0.721], half = (r) => Array.from({ length: 9 }, (_, i) => { const w = (i / 8) * PI; return [c[0] - e[0] * r * cos(w) + n[0] * (0.3 + r * sin(w) * 0.85), c[1] - e[1] * r * cos(w) + n[1] * (0.3 + r * sin(w) * 0.85)]; }); plate(s, TRIM, half(1.7), B(7) - 0.75, B(7) + 0.05); fence(half(1.55), B(7) + 0.05, 0.9, 3); }
  const corner = outline([PW, P2, P1], [0.38, -1, 0.07], { 0: 1.3 }, { ease: 0.6, seg: 0.4 }).ring; rim(s, TRIM, corner, B(6) - 0.2, B(6) + 0.75, 0.2, (p, q) => max(p[1] + p[0], q[1] + q[0]) < -9.4);
  s.bar(TRIM, P(-12.5, 2.2, B(7) - 1), P(-12.5, -1.8, B(6) + 0.7), 0.24);
  // The terrace over the south corner.
  { const o = outline(HALF, [0.45, 0.4, 0.5, 0.9, ...back(-0.4)], { 2: 2.3 }, { ease: 0.6 }).ring.filter(([u, v]) => u - v > 11.6 && v < 3 && u > 5.5); fence(o, B(8), 1, 3); rim(s, TRIM, outline(HALF, [0.45, 0.4, 0.5, 0.9, ...back(-0.4)], { 2: 2.3 }, { ease: 0.6 }).ring, B(8) - 0.1, B(8) + 0.18, 0.2, (p, q) => min(p[0] - p[1], q[0] - q[1]) > 11.5); }

  // The wide wavy band under the 14th floor, and the smaller balconies of the 15th.
  { const o = outline(CUT, [0.5, 0.6, 0.5, 0.6, 1, ...back(-0.4)], { 0: 3.3, 1: 3.3, 2: 3.1, 3: 3.1, 4: 3.1 }, { ease: 1.1, seg: 0.24 }), h = B(14); plate(s, TRIM, o.ring, h - 1, h - 0.15, ROOF); rim(s, TRIM, o.ring, h - 0.3, h + 0.15, 0.2, (p) => !(p[1] > 13.4)); const keep = o.ring.filter(([u, v]) => v < 13.6 && u > -14.5); const from = keep.findIndex(([u, v]) => u < -9 && v < 0.6); fence([...keep.slice(from), ...keep.slice(0, from)].filter(([u, v]) => u + v > -20), h + 0.15, 0.75, 2, RAIL, 1.8); for (const a of o.arcs) glow(a.p, h - 1); }
  { const o = outline(TOP, [0.95, 0.9, 0.7, 0.7, ...back(-0.4)], { 0: 2.15, 2: 2.2, 3: 2.2 }, { ease: 0.9, seg: 0.3 }), h = B(15); plate(s, TRIM, o.ring, h - 0.65, h + 0.1, ROOF); for (const a of o.arcs) { fence(arcLine(a), h + 0.1, 0.95, 3); glow(a.p, h - 0.65); } fence([on(P1, K1, 2.2, 0.8), on(P1, K1, 8, 0.8)], h + 0.1, 0.95, 3); }

  // ------------------------------------------------ the crown: a wavy terrace, the penthouse and its round roof
  const crown = outline(TOP, [1.25, 1.25, 1, 1, ...Array(inner - 1).fill(0.45), 0.5], { 0: 3.4, 2: 3.4, 3: 3.3 }, { ease: 1.3, seg: 0.22 }); plate(s, TRIM, crown.ring, 80.95, 81.4, ROOF); rim(s, TRIM, crown.ring, 80.95, 82.6, 0.24); for (const a of crown.arcs) glow(a.p, 80.95);
  { const line = crown.ring.map((p, i) => { const q = crown.ring[(i + 1) % crown.ring.length], c = [0, 6], l = len(p, c); return [p[0] + ((c[0] - p[0]) / l) * 0.12, p[1] + ((c[1] - p[1]) / l) * 0.12, q]; }).map(([u, v]) => [u, v]); fence([...line, line[0]], 82.6, 0.85, 2, RAIL, 2); }
  const HOUSE = [[-11.4, 6.6], [-6.8, 3.6], [-1.6, 3.6], [1.2, 6.8], [2.6, 12.6], [1.9, 14.4], [-4.2, 17], [-11.4, 13]], LID = [[-13, 6.8], [-7.4, 3.4], K1, [-0.6, 3.6], [4.6, 9.2], [6.2, 13.4], J, E1, E, E2, N0];
  HOUSE.forEach((p, i) => { const q = HOUSE[(i + 1) % HOUSE.length], l = len(p, q); wall(WALL, p, q, 81.3, 84.8, l < 2.2 ? [] : [{ a: 0.5, b: l - 0.5, c: 81.9, d: 84.3, deep: 0.15, glass: DARK, cross: 0 }]); });
  const lidded = outline(LID, [0.4, 0.4, 0.4, 0.4, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.4], { 2: 3.3, 5: 1.5 }, { ease: 0.9, seg: 0.24 }); plate(s, TRIM, lidded.ring, 84.75, 86.05, ROOF); rim(s, TRIM, lidded.ring, 85.9, 86.3, 0.22);
  for (const [u, v] of [[-12.4, 13.6], [-4.2, 17.9], [3.2, 14.9], [-12.4, 7.2], [-4.1, 1.6], [4.6, 10], [-8.6, 15.9]]) block(s, TRIM, P, u - 0.25, v - 0.25, u + 0.25, v + 0.25, 81.3, 84.8);
  for (const [u, v] of [[-12, 10], [-8.4, 3.9], [-4.1, 1.9], [0.4, 4.6], [3.2, 9.4], [3.8, 13.2], [-0.4, 16], [-8.2, 15.2]]) pipe(s, "lamp #ffd9a0", P, u, v, 0.28, 84.66, 84.74, 8);
  for (const [u0, v0, u1, v1, h] of [[-1.8, 10, 0.4, 12.4, 1.5], [-8.6, 9, -7, 10.6, 1.2], [-10.6, 11.4, -9.4, 13, 1], [1, 12, 2.2, 13.2, 0.9]]) block(s, GEAR, P, u0, v0, u1, v1, 86, 86 + h); pipe(s, "paint #ddd9d0", P, -7.2, 13.2, 0.75, 86, 87.5, 12); pipe(s, "paint #ddd9d0", P, -1.2, 7.4, 0.6, 86, 87.2, 12);
  // The mast on its two bent legs. They are lit in blue and violet after dark, with a red light at the top.
  const LEG = [[-3.7, 16.9, 93], [-3.65, 3.6, 93.2]], TIP = [-3.85, 10.1];
  for (const [t, w] of [[s, 0.62]]) {
    LEG.forEach(([u, v, h], i) => { const join = i ? 94.6 : 96.5; t.bar(MAST, P(u, v, 86), P(u, v, h + 0.25), w); t.bar(MAST, P(u, v, h), P(...TIP, join), w); });
    t.bar(MAST, P(...TIP, 94.2), P(...TIP, 107.8), w + 0.05);
  }
  const TUBE = "neon #8f86ff"; LEG.forEach(([u, v, h], i) => { const join = i ? 94.6 : 96.5; for (const d of [-0.34, 0.34]) { for (const e of [-0.34, 0.34]) s.bar(TUBE, P(u + d, v + e, 86.3), P(u + d, v + e, h), 0.19); for (const e of [-0.34, 0.34]) s.bar(TUBE, P(u + d, v, h + e), P(TIP[0] + d, TIP[1], join + e), 0.19); } }); for (const d of [-0.36, 0.36]) for (const e of [-0.36, 0.36]) s.bar(TUBE, P(TIP[0] + d, TIP[1] + e, 95), P(TIP[0] + d, TIP[1] + e, 107.5), 0.17);
  { const FAR = "neon #b9b4f2"; light.bar(FAR, P(...TIP, 95), P(...TIP, 107.7), 0.76); LEG.forEach(([u, v, h], i) => { light.bar(FAR, P(u, v, 86.3), P(u, v, h), 0.76); light.bar(FAR, P(u, v, h), P(...TIP, i ? 94.6 : 96.5), 0.76); }); } pipe(s, "neon #ff3b30", P, ...TIP, 0.24, 107.9, 108.35, 8); pipe(light, "neon #ff3b30", P, ...TIP, 0.35, 107.85, 108.4, 5);
  { const [u, v] = [TIP[0] + 0.95, TIP[1]]; for (const [a, b] of [[0, 0], [0.26, 0], [0.13, 0.22]]) s.bar(GEAR, P(u + a, v + b, 86), P(u + a, v + b, 107), 0.04); for (let h = 86.5; h < 107; h += 0.9) { s.bar(GEAR, P(u, v, h), P(u + 0.26, v, h + 0.45), 0.025); s.bar(GEAR, P(u + 0.26, v, h + 0.45), P(u, v, h + 0.9), 0.025); } for (let k = 0; k < 6; k++) { const h = 92 + k * 2.9; s.bar(GEAR, P(u + 0.26, v, h), P(u + 1.3, v, h), 0.05); for (const z of [-0.4, 0.4]) s.bar(GEAR, P(u + 1.3, v, h), P(u + 1.55, v, h + z), 0.05); } for (const [a, b] of [[-11, 12], [2, 13], [-2, 2]]) s.bar(GEAR, P(...TIP, 94.4), P(a, b, 86.2), 0.03); }

  // ------------------------------------------------ the podium: two high floors under a wavy roof
  const arc = (c, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const w = ((a + ((b - a) * i) / n) * PI) / 180; return [c[0] + r * cos(w), c[1] + r * sin(w)]; });
  const NDISC = [-44.4, 13.4], WDISC = [-44.2, -13], EDISC = [18.2, 18.4];
  const EAVES = [...arc(WDISC, 5.2, 140, 325, 14), [-37.6, -16.2], [-35, -17.1], [-31.5, -17.3], [-28.5, -16.7], [-26, -16.5], [-23.2, -17.1], [-20.8, -16.8], [-18, -15.5], [-15.6, -16.2], [-13.2, -17.4], [-9.4, -17.5], [-6.6, -16.5], [-4, -16.6], [-1.4, -17.6], [4, -17.8], [8.4, -17.4], [11.4, -16.4], [14, -16.6], [18.6, -17.8], [19.2, -8], [19.9, 4.6], [24.9, 4.6], [24.8, 12.8], ...arc(EDISC, 3.9, -30, 145, 12), [12.4, 20.8], [8, 21], [3.8, 21.1], [-1, 21.2], [-4.4, 20.5], [-9, 18.3], [-12.4, 16.5], [-15.9, 14.9], [-19.7, 14], [-30, 13.7], ...arc(NDISC, 3.8, 8, 218, 14), [-47.9, 8.4], [-48.2, 6], [-47.6, 3], [-47.2, 0], [-47.6, -3.6], [-48, -7]];
  const WALK = [...arc([-44.4, -14.2], 3.7, 180, 275, 6), [-36, -17.6], [-26, -17.3], [-21, -17.6], [-12, -17.7], [-2, -17.5], [8, -17.8], [18.4, -17.8], [19.2, -8], [19.9, 4.6], [24.9, 4.6], [24.8, 13.4], [22, 18.4], [19.6, 21], [10.8, 20.6], [2, 21], [-3.2, 20.7], [-8.6, 18.9], [-13.3, 17.1], [-18, 15.9], [-23.5, 15.6], [-42.6, 15.6], ...arc([-45, 15.4], 2.7, 40, 180, 6), [-47.9, 6], [-47.4, 1], [-47.9, -5]];
  const BODY = [[-43.6, -12.9], [-21, -12.9], [-21, -6.1], [3.5, -6.1], [3.5, -12.9], [18.2, -12.9], [19.6, 4.8], [24.7, 4.8], [24.7, 12.9], [17.4, 15.6], [0.6, 15.6], [0.6, 11.6], [-14, 11.2], [-17.6, 13.1], [-43.6, 13.1]];
  plate(s, BASE, EAVES, 11.55, DECK, ROOF); rim(s, BASE, EAVES, 11.55, 12.6, 0.24); plate(s, BASE, WALK, 6.25, 6.95, TILE); rim(s, BASE, WALK, 6.25, 7.15, 0.18);
  const FLOOR = 0.62, long = (a, b, n, c, d, more = {}) => Array.from({ length: n }, (_, i) => ({ a: a + ((b - a) * i) / n + 0.25, b: a + ((b - a) * (i + 1)) / n - 0.25, c, d, deep: 0.25, ...more })), shop = { glass: DARK, cross: 0.75 };
  const low = { 0: long(0.3, 22.3, 5, 0.9, 3.5, shop), 2: [{ a: 3, b: 5.2, c: FLOOR, d: 3.6, deep: 0.5, cols: 2 }, { a: 8, b: 12.6, c: FLOOR, d: 4.4, deep: 0.6, cols: 4 }, { a: 15.5, b: 21, c: FLOOR + 0.4, d: 4.2, cols: 5 }], 4: long(0.3, 14.4, 3, 0.9, 3.9, shop), 5: long(1, 17, 3, 1, 3.9, shop), 9: [{ a: 1, b: 5.6, c: 0.05, d: 3.6, shut: SHUT }, { a: 6.6, b: 11.2, c: 0.05, d: 3.6, shut: SHUT }, { a: 12.6, b: 15.4, c: 0.8, d: 3, cols: 3 }], 11: [{ a: 1.5, b: 3.7, c: 0.05, d: 2.8, cols: 2 }, { a: 5, b: 8.8, c: 0.9, d: 3, cols: 4 }, { a: 10.2, b: 13.4, c: 0.05, d: 3, cols: 3 }], 13: [{ a: 1.6, b: 2.7, c: 0.05, d: 2.5, shut: SHUT }, { a: 4.2, b: 5.4, c: 0.05, d: 2.5, shut: SHUT }, { a: 7.4, b: 9, c: 0.05, d: 2.6, shut: "paint #6b4a3a" }, { a: 11, b: 15.4, c: 0.05, d: 3.7, shut: SHUT }, { a: 16.6, b: 20.4, c: 0.05, d: 3.7, shut: SHUT }, { a: 21.6, b: 25, c: 0.05, d: 3.7, shut: SHUT }], 14: long(3.6, 25.7, 5, 0.9, 3.5, shop) };
  const high = { 0: long(1.8, 22.3, 6, 7.05, 9.55, shop), 2: long(1.5, 23, 6, 7.05, 10.2, shop), 4: long(0.3, 14.4, 3, 7.05, 9.7, shop), 5: long(1, 17, 4, 7.6, 9.8, shop), 9: [{ a: 6.2, b: 7.4, c: 7, d: 9.3, shut: SHUT }], 11: [{ a: 1.4, b: 2.6, c: 7, d: 9.4, cols: 1 }, { a: 6, b: 9.4, c: 7.6, d: 9.6, cols: 4 }], 13: [{ a: 3, b: 4.1, c: 7, d: 9.3, shut: SHUT }, { a: 6.4, b: 7, c: 8.6, d: 9.2, cols: 1, cross: 0 }], 14: long(8.2, 25.7, 5, 7.05, 9.55, shop) };
  BODY.forEach((p, i) => { const q = BODY[(i + 1) % BODY.length], n = i === 13 || i === 9 ? 1 : 1; for (let k = 0; k < n; k++) { wall(BASE, p, q, -0.6, 6.3, low[i]); wall(BASE, p, q, 6.9, 11.6, high[i]); } });
  /** An awning that slopes out from the wall between two spots, with a straight edge below. */
  const awning = (m, a, b, h, out, drop) => { const q = (x, d, y) => P(...on(a, b, x, d), y), L = len(a, b); both(m, q(0, 0.03, h), q(0, out, h - drop), q(L, out, h - drop), q(L, 0.03, h)); both(m, q(0, out, h - drop), q(0, out, h - drop - 0.28), q(L, out, h - drop - 0.28), q(L, out, h - drop)); for (const x of [0, L]) { s.tri(m, q(x, 0.03, h), q(x, out, h - drop), q(x, 0.03, h - drop)); s.tri(m, q(x, 0.03, h), q(x, 0.03, h - drop), q(x, out, h - drop)); } const n = Math.round(L / 3); for (let k = 0; k <= n; k++) s.bar(RAIL, q((L * k) / n, 0.05, h - drop - 0.6), q((L * k) / n, out, h - drop), 0.05); };
  const WEST = [[-43.6, 5.4], [-43.6, -12.9]], SOUTH = [[-43.6, -12.9], [-20.6, -12.9]]; awning(RED, ...WEST, 9.95, 1.5, 0.45); awning(RED, ...SOUTH, 9.95, 1.5, 0.45); awning(ORANGE, [-43.6, 9.4], [-43.6, -12.9], 4.05, 1.1, 0.4); awning(ORANGE, ...SOUTH, 4.05, 1.1, 0.4);
  // Columns: square ones on the avenue, round ones around the other sides, and the ends of the beams under both edges.
  const FRONT = [-39.4, -30.5, -21.3, -12.2, -3.4, 5.4, 14.4]; for (const u of FRONT) { block(s, TRIM, P, u - 0.42, -13.9, u + 0.42, -13.06, -0.6, 6.3); block(s, TRIM, P, u - 0.42, -13.9, u + 0.42, -13.06, 6.95, 11.6); for (const [h, e] of [[5.75, 3.6], [11, 3.3]]) s.bar(BASE, P(u, -13, h + 0.25), P(u, -13 - e, h + 0.3), 0.42, 0.5); }
  const ROUND = [[-45.9, 3.4], [-45.9, -5.3], [-45.7, -13.9], [-45.4, 12.8], [-11.6, 16.2], [-6.9, 18.3], [2.6, 19.9], [10.6, 19.8], [17.6, 19.5]]; for (const p of ROUND) column(p, -0.6, 11.6, 0.33, s, 10); for (const v of [9, 3.4, -5.3, -10]) for (const h of [6, 11.25]) s.bar(BASE, P(-43.6, v, h), P(-47.4, v, h), 0.4, 0.5); for (const u of [-38, -29, -20]) s.bar(BASE, P(u, 13, 6), P(u, 15.3, 6), 0.4, 0.5);
  // Railings: along the terrace, and thin ones over the roof's edge toward the streets.
  const edge = (ring, d, some) => { const n = ring.length, c = ring.map((p, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], l = len(a, b) || 1; return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d]; }); c.forEach((p, i) => { const q = c[(i + 1) % n]; if (some(p) && some(q)) fence([p, q], ...(ring === WALK ? [7.15, 0.95, 4] : [12.6, 0.85, 2]), RAIL, 1.5); }); };
  edge(WALK, 0.12, ([, v]) => v < -3 || v > 13); edge(WALK, 0.12, ([u, v]) => u < -40 && v >= -6 && v < 14); edge(EAVES, 0.14, ([u, v]) => v < -9 || u < -46);

  // On the roof: water tanks, machines, ducts and the low wall around the tower's foot.
  const ball = (u, v, h, r) => s.skin("paint #e9e6df", [[0.55, 0], [0.95, 0.35], [1, 0.8], [0.85, 1.25], [0.45, 1.55], [0.15, 1.65]].map(([q, y]) => Array.from({ length: 12 }, (_, i) => P(u + r * q * cos((i / 6) * PI), v + r * q * sin((i / 6) * PI), h + y * r)))); ball(-43.3, 12.3, DECK, 0.95); ball(-46, 12.6, DECK, 0.95); ball(18.8, 19.3, DECK, 0.95);
  const machine = (u0, v0, u1, v1, h) => { block(s, GEAR, P, u0, v0, u1, v1, DECK + 0.15, DECK + h); const c = [(u0 + u1) / 2, (v0 + v1) / 2]; pipe(s, BLACK, P, ...c, min(u1 - u0, v1 - v0) * 0.36, DECK + h, DECK + h + 0.05, 10); };
  for (let i = 0; i < 7; i++) machine(-19.9, 0.2 + i * 1.65, -18.9, 1.5 + i * 1.65, 1.35); for (let i = 0; i < 6; i++) machine(-41 + i * 1.55, 11, -39.7 + i * 1.55, 12.3, 1.55); for (const [a, b, c, d, h] of [[6, 13.8, 9.2, 15.4, 2], [9.8, 13.6, 12.8, 15.6, 1.6], [5.6, 16.6, 8, 18.8, 1.3], [9.4, 17, 11.6, 18.8, 1.8], [13.4, 15.6, 15.4, 18, 1.2], [-26.4, 9.6, -24.8, 11.2, 1.3], [-29.4, 9.2, -28.2, 10.4, 1.1]]) machine(a, b, c, d, h);
  for (const q of [[-24.5, 12.2, -20.4, 12.2], [-31, 9.4, -28, 9.4], [-28, 7.6, -28, 10.8], [-23, 8.6, -20.4, 8.6]]) { s.bar(GEAR, P(q[0], q[1], DECK + 0.8), P(q[2], q[3], DECK + 0.8), 0.6); for (const [u, v] of [[q[0], q[1]], [q[2], q[3]]]) s.bar(GEAR, P(u, v, DECK), P(u, v, DECK + 1.5), 0.5); }
  for (const [a, b] of [[[-14.4, 13.2], [-14.4, -7.4]], [[-14.4, -7.4], [15.8, -7.4]], [[15.8, -7.4], [15.8, 4]]]) s.bar(BASE, P(...a, DECK + 0.35), P(...b, DECK + 0.35), 0.3, 0.75);
  // Three floodlights that color the smooth wall at night.
  for (const [u, v] of [[-5.4, 19.6], [-13.8, 14.9], [-15.4, 5.4]]) { block(s, "metal #3a3c3f", P, u - 0.35, v - 0.35, u + 0.35, v + 0.35, DECK, DECK + 0.45); pipe(s, "neon #9aa4ff", P, u, v, 0.27, DECK + 0.45, DECK + 0.52, 8); }
  // The posts and frames over the west corner, with blank panels.
  for (const p of [[-46.2, -5.9], [-46.2, -13.7]]) { pipe(s, "paint #e7e2d8", P, ...p, 0.42, DECK, 25.5, 12); } pipe(s, "paint #e7e2d8", P, -43.4, -10, 0.48, DECK, 29.8, 12); s.bar("paint #e7e2d8", P(-46.2, -5.9, 25.3), P(-46.2, -13.7, 25.3), 0.4); for (const [h0, h1] of [[17.4, 20.6], [14.1, 16.9]]) { block(s, "paint #d4cdc0", P, -46.4, -13.2, -46, -6.4, h0, h1); for (const h of [h0, h1]) s.bar(RAIL, P(-46.2, -13.3, h), P(-46.2, -6.3, h), 0.46, 0.14); }
  { const n = 20, at = (i) => P(-46.2, -9.8 + 1.5 * cos((i / n) * 2 * PI), 23 + 1.5 * sin((i / n) * 2 * PI)); for (let i = 0; i < n; i++) s.bar("paint #e7e2d8", at(i), at(i + 1), 0.28); }

  // ------------------------------------------------ the entrance under the tower: a raised floor, steps, a railing and lamps
  { const [u0, u1, v0] = [-20.6, 3.2, -13.9]; block(s, TILE, P, u0, v0, u1, -6, -0.8, FLOOR); for (let k = 0; k < 4; k++) block(s, "stone #c6bcab", P, -14.8 - k * 0.32, v0 - 0.34 * (k + 1), 0.4 + k * 0.32, v0 - 0.34 * k, -0.9, FLOOR - 0.155 * (k + 1)); for (const [a, b] of [[u0 + 0.2, -15], [0.6, u1 - 0.1]]) fence([[a, v0 + 0.15], [b, v0 + 0.15]], FLOOR, 1, 3); for (const u of [-9.6, -4.6]) for (const y of [0.6, 0.95]) s.bar("metal #b9bcbb", P(u, v0 + 0.1, FLOOR + y), P(u, v0 - 1.5, y), 0.06);
    floor(7.6, [u0 + 0.2, -9.9, FLOOR], [u1 - 0.2, -9.9, FLOOR]); floor(15.2, [-7.2, v0 - 1.5, -0.15], [-7.2, v0 + 0.05, FLOOR]);
    for (const u of [-17, -8, 0]) pipe(s, "lamp #ffe2b0", P, u, -9.6, 0.3, 6.14, 6.24, 10); for (const [u, v] of [[-36, -15.2], [-27, -15.2], [9, -15.2], [15, -15.2], [-12, 13.6], [-6, 15.6 + 3.4], [6, 18], [14, 18], [-45.6, 0], [-45.6, 8]]) { pipe(s, "lamp #ffe2b0", P, u, v, 0.22, 6.15, 6.24, 8); pipe(s, "lamp #ffe2b0", P, u, v, 0.22, 11.45, 11.54, 8); } }

  // ------------------------------------------------ the ground around it
  const pave = (ring, m, h) => K.pave(s, ring.map(f.flat), m, h), g = (u, v) => K.ground(...f.flat([u, v])) - f.g, G = (u, v, h) => P(u, v, g(u, v) + h), WALKS = "stone #bdb4a6";
  pave([[-49.6, 13], [-17.6, 13], [-14, 11], [0.6, 11.4], [0.6, 15.4], [17.4, 15.4], [24.8, 12.8], [24.8, 4.6], [44, 4.6], [44, 30], [15, 28.4], [-1, 30.2], [-37.5, 44.6], [-49.6, 46]], TAR, 0.04);
  pave([[-49.6, -20.4], [44, -20.4], [44, -17.6], [25, -17.6], [25, 4.6], [19.6, 4.8], [18.2, -12.8], [-43.5, -12.8], [-43.5, 15.8], [-49.6, 15.8]], WALKS, 0.05); pave([[-43.5, 13], [-17.6, 13], [-14, 11.1], [0.6, 11.5], [0.6, 15.5], [17.4, 15.5], [24.8, 12.8], [24.8, 16], [20.4, 21.6], [-3.2, 21.4], [-13.3, 17.6], [-19, 15.9], [-43.5, 15.9]], WALKS, 0.06);
  const curb = (m, ...line) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], n = max(1, Math.round(len(a, b) / 6)); for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n); s.bar(m, G(...p, 0.09), G(...q, 0.09), 0.2, 0.2); } } };
  curb(YELLOW, [-49.7, 20], [-49.7, -20.5], [44, -20.5]); curb("concrete #b7b0a3", [-43.5, 16], [-19, 16], [-13.3, 17.7], [-3.2, 21.5], [20.4, 21.7], [24.9, 16]);
  // Bays with yellow lines, some cars, the island with gas tanks and the ramp of the car park below.
  const line = (a, b, w = 0.13) => pave(K.strip(a, b, w), YELLOW, 0.075); for (let u = -46.5; u <= -19; u += 2.75) line([u, 16.4], [u - 1.6, 21.2]); for (let k = 0; k < 4; k++) line([-15 + k * 2.8, 18.4 + k * 1.05], [-17.2 + k * 2.8, 22.8 + k * 1.05]); for (let u = 11; u <= 25; u += 2.75) line([u, 22.3], [u - 1.2, 27]);
  const cars = ["paint #eceae4", "paint #c9ccce", "paint #35393d", "paint #a5342d", "paint #8e9396"], park = (u, v, a, c) => { const w = ((a + TURN) * PI) / 180; K.car(s, f.flat([u, v]), [cos(w), sin(w)], c); }; [[-45.7, 18.9, 0], [-34.7, 18.9, 1], [-26.4, 18.9, 0], [12, 24.7, 2], [20.2, 24.7, 4], [22.9, 24.7, 3]].forEach(([u, v, c]) => park(u, v, 108, cars[c]));
  const planted = (ring, h = 0.75) => { K.bed(s, ring.map(f.flat), "concrete #c3bbac", "planting #55713e"); const c = K.inset(ring, 0.5); if (c.length > 2) { const base = c.map((p) => [p, g(...p)]); s.skin("planting #4c6b36", [base.map(([p, y]) => P(...p, y + 0.28)), base.map(([p, y]) => P(...p, y + h))]); } };
  planted([[9.6, 23.2], [8.4, 26.6], [0.2, 27.4], [-1.4, 24.2], [3.4, 22.6]], 0.6); planted([[-49, -16.8], [-46.9, -16.8], [-46.9, 9], [-49, 9]], 0.9); for (const [a, b] of [[-45.5, -31.5], [-29.4, -21.8], [6, 18]]) planted([[a, -19.8], [b, -19.8], [b, -18.1], [a, -18.1]], 0.85);
  for (const [u, v] of [[21.8, 22.6], [23.2, 22.9], [-47.4, 13.6], [-46.4, 14.6]]) { const y = g(u, v); pipe(s, "paint #e9e6df", P, u, v, 0.42, y, y + 2.1, 10); pipe(s, "paint #e9e6df", P, u, v, 0.42, y + 2.1, y + 2.4, 10, 0.15); }
  { const R = [[-24.4, 27.4], [-21.6, 34.6], [-32.4, 40.4], [-37.8, 33.8]], [a, b, c, d] = R, mix = (p, q, t) => lerp(p, q, t); for (let k = 0; k < 6; k++) pave([mix(a, d, k / 6), mix(b, c, k / 6), mix(b, c, (k + 1) / 6), mix(a, d, (k + 1) / 6)], `dull #${["17171a", "222225", "2d2d30", "39393c", "454548", "505054"][k]}`, 0.07); for (const [p, q] of [[a, d], [b, a], [c, b]]) { const n = 3; for (let k = 0; k < n; k++) { const x = lerp(p, q, k / n), y = lerp(p, q, (k + 1) / n); s.bar(BASE, G(...x, 0.5), G(...y, 0.5), 0.28, 1); } } s.bar(BASE, G(...a, 1.2), G(...b, 1.2), 0.5, 0.6); for (const t of [0.35, 0.68]) pave(K.strip(mix(a, b, t), mix(d, c, t), 0.14), YELLOW, 0.085); }
  // Street lamps, palms and trees.
  const lamp = (u, v, a, high = 8.5) => { const w = (a * PI) / 180, y = g(u, v), e = [u + 1.7 * cos(w), v + 1.7 * sin(w)]; s.bar("metal #c4c2bb", P(u, v, y), P(u, v, y + high), 0.16); s.bar("metal #c4c2bb", P(u, v, y + high - 0.1), P(...e, y + high + 0.35), 0.1); s.bar("lamp #ffdf9e", P(...e, y + high + 0.33), P(e[0] + 0.6 * cos(w), e[1] + 0.6 * sin(w), y + high + 0.4), 0.28, 0.1); };
  lamp(-22, 26.4, 180); lamp(-15.6, 33.6, 250); lamp(-34, 22.6, 90); lamp(5, 28.4, 90); lamp(-48.9, 12, 180); for (const u of [-30.5, 4.6, 32]) lamp(u, -19.9, 270, 9.5);
  for (const [u, v, h] of [[-44, -19, 6.4], [-37.5, -19, 5.2], [-48, -14, 5.4], [-48, -7.5, 4.4], [-48, 0.5, 5], [-24, -19, 6.6], [10, -19, 6.2], [40, -19, 7]]) K.fanPalm(s, K.shape(), f.flat([u, v]), h);
  const tree = (u, v, high, r, i) => {
    const y = g(u, v), m = ["dull #3f5f2c", "dull #4a6a30", "dull #375427"]; s.bar("dull #6b5640", P(u, v, y), P(u, v, y + high * 0.6), 0.28); for (let k = 0; k < 4; k++) { const w = k * 1.6 + i; s.bar("dull #6b5640", P(u, v, y + high * 0.35), P(u + r * 0.55 * cos(w), v + r * 0.55 * sin(w), y + high * 0.62), 0.14); }
    for (let k = 0; k < 13; k++) { const w = k * 2.4 + i, a = k < 7 ? 0.62 : k < 12 ? 0.36 : 0, c = [u + a * r * cos(w), v + a * r * sin(w), y + high * (k < 7 ? 0.56 + 0.05 * (k % 3) : k < 12 ? 0.74 + 0.04 * (k % 2) : 0.86)], z = r * (0.46 + 0.07 * (k % 3)); s.skin(m[(i + k) % 3], [[0.4, -0.7], [0.9, -0.3], [1, 0.1], [0.72, 0.6], [0.3, 0.82]].map(([q, e], l) => Array.from({ length: 8 }, (_, n) => { const o = 1 + 0.17 * sin(n * 2.9 + k * 1.7 + l * 2.1 + i); return P(c[0] + z * q * o * cos((n / 4) * PI), c[1] + z * q * o * sin((n / 4) * PI), c[2] + z * e); })), { base: true }); }
  };
  [[-19.6, -19.2, 8, 3], [-14.5, -19.2, 7.4, 2.7], [1.6, -19.2, 8.6, 3.2], [21.5, -19, 7.6, 2.8], [30, -19.2, 7, 2.7], [3.6, 24.8, 4.6, 1.7]].forEach((t, i) => tree(...t, i));

  // ------------------------------------------------ from far away
  const solid = (m, ring, h0, h1, top) => { sides(light, m, ring, h0, h1); if (top) sheet(light, top, ring, h1); }, sharp = (r) => r.filter((p) => p !== E1 && p !== E2), rough = (ring, d, discs) => outline(sharp(ring), d, discs, { ease: 0, seg: 1.1 }).ring;
  solid(BASE, BODY, -0.6, 11.6); const far = (r) => r.filter((_, i) => i % 2 === 0); for (const [r, a, b, m] of [[far(EAVES), 11.5, 12.6, ROOF], [far(WALK), 6.2, 7.1, BASE]]) { solid(BASE, r, a, b, m); sheet(light, BASE, r, a, false); }
  for (const [r, a, b] of [[CUT, 11, B(3)], [FULL, B(3), B(6)], [HALF, B(6), B(8)], [CUT, B(8), B(14)], [TOP, B(14), 81]]) solid(WALL, sharp(r), a, b, r === TOP ? undefined : ROOF);
  for (const [u, v, a, b] of [[...PW, 11, B(3)], [...PS, 11, B(3)], [...P1, B(14), 81]]) block(light, TRIM, P, u - 0.5, v - 0.5, u + 0.5, v + 0.5, a, b);
  for (const k of [3, 4, 5, 6, 7, 8]) sides(light, TRIM, rough(plan(k - (k === 6 || k === 8 ? 1 : 0)), 0.35, {}).slice(0, k < 7 ? 3 : 4).concat([[0, 9]]), B(k) - 0.8, B(k)); for (let k = 9; k < 14; k++) for (const p of [P1, P2, P3, P4, P5]) { const r = small[k], q = Array.from({ length: 5 }, (_, i) => [p[0] + r * cos(i * 0.4 * PI), p[1] + r * sin(i * 0.4 * PI)]); sides(light, TRIM, q, B(k) - 0.8, B(k)); }
  for (const [ring, d, r, a, b] of [[CUT, 0.5, { 0: 3.3, 1: 3.3, 2: 3.1, 3: 3.1, 4: 3.1 }, B(14) - 1, B(14) + 0.15], [TOP, 1, { 0: 3.4, 2: 3.4, 3: 3.3 }, 80.95, 82.6], [LID, 0.4, { 2: 3.3 }, 84.75, 86.3]]) { const o = rough(ring, d, r); solid(TRIM, o, a, b, ROOF); sheet(light, TRIM, o, a, false); } solid(WALL, HOUSE, 81, 84.9);
  const pane = (a, b, x0, x1, h0, h1, m = DARK) => face(light, m, on(a, b, x0, 0.06), on(a, b, x1, 0.06), h0, h1);
  for (const [a, b] of [[P1, P2], [P3, P4]]) for (const [x, y] of [[0.8, 2.6], [5.2, 7.2], [9.5, 11.9]]) for (const [k, n] of [[8, 3], [11, 3]]) pane(a, b, x, y, SILL(k), HEAD(k + n - 1));
  for (const k of [4, 5, 6, 7, 8, 13]) { pane(PW, PS, 10.2, 16.5, SILL(k), HEAD(k), k > 4 && k < 8 ? GREEN : DARK); pane(PS, P5, 10.1, 16.3, SILL(k), HEAD(k), k > 4 && k < 8 ? GREEN : DARK); if (k === 6 || k === 7) { pane(PW, PS, 18.8, 26, SILL(k), HEAD(k), GREEN); pane(PS, P5, 0.9, 8, SILL(k), HEAD(k), GREEN); pane(P1, P2, 0.8, 11.8, SILL(k), HEAD(k), GREEN); } }
  for (const [a, b] of [[K1, P3], [P3, P4], [P4, Q]]) for (const x of [1, 5.7, 10.2]) pane(a, b, x, x + 1.8, B(14) + 0.3, 80.2); pane([-43.6, -12.9], [-21, -12.9], 0.5, 22, 7.2, 9.6); pane([-43.6, -12.9], [-21, -12.9], 0.5, 22, 0.8, 3.5); pane([-43.6, 5], [-43.6, -12.9], 0.5, 17.5, 7.2, 9.6); pane([-21, -6.1], [3.5, -6.1], 1, 23, 0.8, 10); pane([3.5, -12.9], [18.2, -12.9], 0.5, 14, 7.2, 9.8);
  for (const [a, b, h] of [[...SOUTH, 9.7], [...WEST, 9.7], [...SOUTH, 3.8], [...WEST, 3.8]]) { const [p, q, r, z] = [on(a, b, 0, 1.3), on(a, b, len(a, b), 1.3), on(a, b, len(a, b), 0), on(a, b, 0, 0)]; light.quad(h > 5 ? RED : ORANGE, P(...p, h - 0.5), P(...q, h - 0.5), P(...r, h + 0.2), P(...z, h + 0.2)); }
  for (const p of [[-46.2, -5.9], [-46.2, -13.7]]) light.bar(BASE, P(...p, 12), P(...p, 25.5), 0.8); light.bar(BASE, P(-43.4, -10, 12), P(-43.4, -10, 29.8), 0.9); block(light, "paint #d4cdc0", P, -46.4, -13.2, -46, -6.4, 14.1, 20.6);
  return { s, light, at: f.flat([-52, -24]), floors };
}
/** The ways under the podium: the entrance, the avenue side, the northwest side and the colonnade behind, as [width, height, ends]. */
export const gates = (LAT, LON, KX, KY) => {
  const w = (TURN * PI) / 180, x0 = (SPOT[1] - LON) * KX, y0 = (SPOT[0] - LAT) * KY, to = ([u, v]) => [LAT + (y0 + u * sin(w) + v * cos(w)) / KY, LON + (x0 + u * cos(w) - v * sin(w)) / KX].map((n) => Math.round(n * 1e7) / 1e7);
  return [[23, 6.6, [-8.8, -20], [-8.8, -6.6]], [4.4, 6.6, [-52, -15.8], [23, -15.8]], [4, 6.6, [-46, -20], [-46, 19]], [4.6, 6.6, [1.4, 18.8], [27, 18.8]]].map(([width, height, ...ends]) => ({ width, height, ends: ends.map(to) }));
};
