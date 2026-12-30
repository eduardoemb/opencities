// Estadio de los Tomateros, for culiacan.mjs.
// Measured in and drawn from photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), and from no other pictures:
// - https://www.sinaloa360.com/estadio-de-los-tomateros-de-culiacan/ and the pages listed in SOURCES.md
// The bases, the 410 feet to center field and the streets around gave the place of each camera, and the cameras gave the widths and heights.
// Names, advertising, the letters made of seats and the ball by the door are left out. Keep them so.
const { PI, cos, sin, min, max, abs, hypot, floor: whole, round: near } = Math;
/** Home plate. `u` runs along the line to third base, about east, `v` to its left, and heights count from the field. */
const SPOT = [24.799 - 28.1 / 111320, -107.4245 + 3446.3 / 101050], TURN = 5.85;
/** The field's height on the map. The satellite measured the stands, so the map's ground rises 6 m under the infield, and `cuts` in culiacan.mjs opens it there, 10 cm lower than this. The streets around lie at 47 to 52 m, and the entrance has six steps. */
const FIELD = 48.1;
/** A low spot beside the entrance, 10 cm over the lowest corner. */
// It has to lie inside the map's own outline of the stadium too, or the map draws its plain bowl through this one.
const LOWEST = [-57, 34];

const WINE = "paint #7c2334", WINE2 = "paint #6d1e2d", WINE3 = "paint #8a2b3d", CREAM = "paint #e8e4de", RED = "paint #b3293a", RED2 = "paint #a22434", CON = "concrete #a59e93", PALE = "concrete #c4beb3", DARK = "concrete #6f6a63", STEP = "concrete #b8b1a5", BLOCK = "concrete #8f8a81", GREEN = "paint #1f4f42", DEEP = "paint #17392f", WHITE = "paint #eeebe5", STEEL = "metal #dedbd3", IRON = "metal #3a3f45", BLACK = "dull #26262a", GLASS = "glass #3b4a53", RUST = "metal #5b3a35", FABRIC = "paint #ece8df", UNDER = "paint #d9d3c6", CLAY = "plain #b9774c", SAND = "plain #cb9a72", YELLOW = "paint #e2b42e", LAMP = "lamp #fff1cc", TURF = "lawn #5f8f35", TURF2 = "lawn #6c9c3d", BLUE = "paint #2c5aa0";
/** Colors for boards that carry advertising in the photos. They stay blank. */
const BLANK = ["paint #dedad2", "paint #8f3a41", "paint #43597a", "paint #d0cbc1", "paint #46464a", "paint #b89a52", "paint #75303c", "paint #d6d2ca", "paint #5b7a5e", "paint #7e95ab"];
const many = (n, f) => Array.from({ length: n }, (_, k) => f(k)), chance = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - whole(v); };

/** The foot of the main seats, from the right-field pole behind home plate to the left-field pole, and the aisles of each stretch in meters along it. */
const FOOT = [[-4.9, -77.7], [-21, -62.7], [-23.6, 8.1], [-7.8, 24.2], [62.5, 20.1], [77, 6.2]];
const AISLES = [[-1.5, 7.4, 14.8], [11.1, 22, 34.9, 48.7, 59.3], [7.5, 15], [7.8, 21.7, 35, 47.8, 61.4], [6.2, 13.4, 21.6]];
const BOWL = { rows: 19, deep: 0.75, rise: 0.247, h: 2.5 }, UPPER = { d: 11, rows: 7, deep: 0.8, rise: 0.42, h: 9.5 }, HALL = 7.2, BACK = 26.5;
/** The fence around the field. */
const FENCE = [[-17.6, 3.6], [-5.7, 16.7], [21, 14.2], [62.3, 14], [70.8, 5.2], [78.8, 3.6], [90, 3.6], [97.6, 0.6], [104, -72], [75.7, -102], [-0.5, -98.3], [-3.9, -91], [-4.5, -70.7], [-13, -62.2], [-14, -50.6], [-14.7, -38.1], [-16, -18.3], [-17.1, -5.8]];
/** A walk from the lower boxes, behind the fence, to the stand beyond left field. */
const LINK = [[76.4, 5.3, 2.27], [80, 5, 2.35], [95.5, 5, 3.6], [105, 4.6, 3.7]];
/** The grass inside the warning track, in two pieces without inner corners. */
const GRASS = [[[-3.7, 12.8], [60.2, 8.7], [70.2, -0.9], [1.1, -70], [-8.9, -60.2], [-11.8, 4.9]], [[70.2, -0.9], [92.8, -1], [98.6, -70.6], [73.9, -96.7], [1.4, -93.1], [1.1, -70]]];

const minus = (a, b) => [a[0] - b[0], a[1] - b[1]], unit = ([x, y]) => { const l = hypot(x, y); return [x / l, y / l]; };

/** A stretch along a line: `a` meters along it, `d` meters back, on its left. */
const stretch = (p, q) => { const l = hypot(q[0] - p[0], q[1] - p[1]), e = unit(minus(q, p)), n = [-e[1], e[0]], at = (a, d) => [p[0] + e[0] * a + n[0] * d, p[1] + e[1] * a + n[1] * d]; return { l, e, n, at }; };
/** The stands beyond the outfield: the front line, and how far their steel frames reach behind it. */
const FAR = { east: [[106.3, 6.7], [110.8, -74.3]], south: [[77.6, -109], [-8, -107]] };
/** The stadium is open, so none of its walls stops anyone. A walk of steel grating inside each of the two frames is a small solid model of its own, which keeps people from walking off the back of those stands. */
export const CAPS = Object.keys(FAR);
export const cap = (key) => (K) => {
  const f = K.turned(SPOT, TURN), { l, at } = stretch(...FAR[key]), P = (a, d, h) => f.p(at(a, d), h + FIELD - f.g), make = (n) => { const t = K.shape(); K.block(t, "metal #7d8285", P, -0.2, 12.02, l + (key === "south" ? 1.6 : 0.2), 15.2, 21.6, 21.7); for (let k = 0; k <= n; k++) for (const d of [12.3, 15]) t.bar("metal #8f9496", P(0.3 + ((l - 0.6) * k) / n, d, -1.4), P(0.3 + ((l - 0.6) * k) / n, d, 21.6), 0.2); return t; };
  return { s: make(6), light: make(6), at: f.flat(LOWEST) };
};

export function stadium(K) {
  const s = K.shape(), light = K.shape(), both = [s, light], f = K.turned(SPOT, TURN), P = (u, v, h) => f.p([u, v], h + FIELD - f.g), floors = [], { lerp, block, railing, len } = K;
  const floor = (width, ...line) => floors.push({ width, line: line.map(([u, v, h]) => [...f.flat([u, v]), FIELD + h]) });
  /** The map's own ground at a spot, above the field. */
  const soil = (p) => K.ground(...f.flat(p)) - FIELD, on = ([u, v], h = 0) => P(u, v, soil([u, v]) + h);
  const flat = (t, m, ring, h) => K.lid(t, m, ring.map(f.flat), FIELD + h), paved = (t, m, ring, h = 0.05) => K.pave(t, K.ccw(ring.map(f.flat)), m, h), prism = (t, m, ring, h0, h1) => K.slab(t, f, m, ring, h0 + FIELD - f.g, h1 + FIELD - f.g);
  const twice = (t, m, ...q) => { t.quad(m, ...q); t.quad(m, ...[...q].reverse()); };
  const box = (t, m, M, a0, a1, d0, d1, h0, h1) => block(t, m, M, min(a0, a1), min(d0, d1), max(a0, a1), max(d0, d1), h0, h1);
  const disc = ([u, v], r, n = 24) => many(n, (i) => [u + r * cos((i / n) * 2 * PI), v + r * sin((i / n) * 2 * PI)]);
  /** A flat direction as [east, south], for the floodlights. */
  const way = ([u, v]) => { const o = P(0, 0, 0), q = P(u, v, 0); return [q[0] - o[0], q[2] - o[2]]; };
  const along = (p, q) => { const b = stretch(p, q); return { ...b, M: (a, d, h) => P(...b.at(a, d), h) }; }, BAYS = FOOT.slice(1).map((q, i) => along(FOOT[i], q));
  // Where each stretch begins and ends at some depth: half way round a bend, or at the line of the pole.
  const bend = (c, e) => Math.tan(-Math.atan2(c.e[0] * e.e[1] - c.e[1] * e.e[0], c.e[0] * e.e[0] + c.e[1] * e.e[1]) / 2);
  BAYS.forEach((b, i) => { const t0 = i ? bend(BAYS[i - 1], b) : 0, t1 = i < 4 ? bend(b, BAYS[i + 1]) : 0; b.lo = i ? (d) => -d * t0 : (d) => (d < 0 ? 0 : (-5.2 - FOOT[0][0] - b.n[0] * d) / b.e[0]); b.hi = i < 4 ? (d) => b.l + d * t1 : (d) => (d < 0 ? b.l : (5.7 - b.at(0, d)[1]) / b.e[1]); });
  const [W0, W, HOME, N, N0] = BAYS;

  /** Rows of single seats between two ends that may slant, with half steps in the aisles. */
  function rows(b, { d0, h0, deep, rise, n, aisles, seat, wide = 1.2, lo = b.lo, hi = b.hi, ends = [], tread = CON }) {
    const { M } = b;
    for (let k = 0; k < n; k++) {
      const d = d0 + k * deep, h = h0 + k * rise, e = d + deep, [A, B, C, D] = [lo(d), hi(d), hi(e), lo(e)]; if (B - A < 0.4) continue;
      s.quad(tread, M(A, d, h), M(B, d, h), M(C, e, h), M(D, e, h)); s.quad(tread, M(A, d, h - rise), M(B, d, h - rise), M(B, d, h), M(A, d, h));
      const mine = aisles.filter((a) => a > A + 1 && a < B - 1), x0 = max(A, D) + (ends.includes(0) ? 0.15 : wide / 2), x1 = min(B, C) - (ends.includes(1) ? 0.15 : wide / 2), stops = [x0, ...mine.flatMap((a) => [a - wide / 2, a + wide / 2]), x1];
      for (let i = 0; i < stops.length; i += 2) {
        const [l, r] = [stops[i], stops[i + 1]], c = max(1, near((r - l) / 0.53)), w = (r - l) / c, x = d + deep * 0.4, z = d + deep * 0.8, y = h + 0.42; if (r - l < 0.4) continue;
        s.quad(WINE2, M(r, z + 0.13, y - 0.12), M(l, z + 0.13, y - 0.12), M(l, z + 0.17, y + 0.38), M(r, z + 0.17, y + 0.38)); s.quad(BLACK, M(l, x + 0.05, y - 0.13), M(r, x + 0.05, y - 0.13), M(r, x, y), M(l, x, y));
        for (let j = 0; j < c; j++) { const u = l + j * w + 0.03, v = u + w - 0.06, m = seat(u, d, k); s.quad(m, M(u, x, y), M(v, x, y), M(v, z, y - 0.03), M(u, z, y - 0.03)); s.quad(m, M(u, z, y - 0.03), M(v, z, y - 0.03), M(v - 0.03, z + 0.12, y + 0.4), M(u + 0.03, z + 0.12, y + 0.4)); }
      }
      const lanes = mine.map((a) => [a - wide / 2, a + wide / 2, a - wide / 2, a + wide / 2]); if (!ends.includes(0)) lanes.push([A, A + wide / 2, D, D + wide / 2]); if (!ends.includes(1)) lanes.push([B - wide / 2, B, C - wide / 2, C]);
      for (const [l, r, l1, r1] of lanes) for (const j of [0, 1]) { const t0 = d + (deep * j) / 2, t1 = t0 + deep / 2, y = h - rise / 2 + (rise * j) / 2 + 0.02, x = (a, c, o) => a + ((c - a) * (o - d)) / deep; s.quad(STEP, M(x(l, l1, t0), t0, y), M(x(r, r1, t0), t0, y), M(x(r, r1, t1), t1, y), M(x(l, l1, t1), t1, y)); s.quad(STEP, M(x(l, l1, t0), t0, y - rise / 2), M(x(r, r1, t0), t0, y - rise / 2), M(x(r, r1, t0), t0, y), M(x(l, l1, t0), t0, y)); }
    }
    const [e0, y1] = [d0 + n * deep, h0 + n * rise];
    light.quad(WINE, M(lo(d0), d0, h0), M(hi(d0), d0, h0), M(hi(e0), e0, y1), M(lo(e0), e0, y1)); for (const a of aisles) light.bar(STEP, M(a, d0, h0 + 0.12), M(a, e0, y1 + 0.12), wide, 0.12);
  }
  /** Level strips to walk on, one for every `each` rows, so the whole stand holds and not only its aisles. A strip reaches 0.8 m past its width. */
  const tread = (b, { d0, h0, deep, rise, n }, each, lo = b.lo, hi = b.hi, trim = [0, 0]) => { for (let k = 0; k < n; k += each) { const d = d0 + k * deep + 1.8; floor(2, [...b.at(lo(d) + trim[0], d), h0 + k * rise], [...b.at(hi(d) - trim[1], d), h0 + k * rise]); } };
  /** Something too high to step onto. In the cut, people can't walk into it, so it works as a railing. */
  const stop = (b, a0, d0, h0, a1, d1, h1) => floor(2, [...b.at(a0, d0), h0], [...b.at(a1, d1), h1]);
  /** The wall that closes the end of a stand, facing along it. */
  const side = (b, which, d0, h0, deep, rise, n, foot, m = CON) => { const x = which ? b.hi : b.lo; for (let k = 0; k < n; k++) { const [d, e, h] = [d0 + k * deep, d0 + (k + 1) * deep, h0 + k * rise], q = [b.M(x(d), d, foot(d)), b.M(x(e), e, foot(e)), b.M(x(e), e, h), b.M(x(d), d, h)]; for (const t of both) t.quad(m, ...(which ? q : [...q].reverse())); } };

  stands(); hall(); entrance(); facade(); roof(); field(); outfield(); board(); ends(); outside();
  return { s, light, at: f.flat(LOWEST), floors };

  // ------------------------------------------------ The seats behind home plate and along both lines.
  function stands() {
    const pick = (a, k) => { const c = chance(near(a * 2), k); return c < 0.1 ? WINE2 : c > 0.92 ? WINE3 : WINE; };
    /** The white seats of the two outer blocks, with two red seams across them. */
    const outer = (i) => (a, d, k) => { const w = (i ? a : W0.l - a) + 2, seam = abs(((d * 0.9 + 114 - w) % 9.5) - 4.7); if (hypot(w - 13.5, (d - 4) * 0.95) > 11.6) return pick(a, k); return seam < 0.55 || (seam < 1.3 && (k + near(a / 0.53)) % 3 === 0) ? RED : CREAM; };
    BAYS.forEach((b, i) => {
      const { M, lo, hi } = b, wing = i === 0 || i === 4, aisles = AISLES[i], bowl = { d0: 0, h0: BOWL.h, deep: BOWL.deep, rise: BOWL.rise, n: BOWL.rows }, end = i === 0 ? [0] : i === 4 ? [1] : [];
      rows(b, { ...bowl, aisles, seat: wing ? outer(i) : (a, d, k) => pick(a, k), ends: end }); tread(b, bowl, 2, lo, hi, [i === 0 ? 1.8 : 0, i === 4 ? 1.8 : 0]);
      // The cross-aisle, and the boxes between it and the fence. Only two rows fit behind the shelters.
      const low = wing ? 3 : i === 2 ? 6 : 5, gate = i === 1 ? [[24.2, 50.8]] : i === 3 ? [[27.2, 45.6]] : [];
      for (const t of both) t.quad(PALE, M(lo(-1.8), -1.8, 2.27), M(hi(-1.8), -1.8, 2.27), M(hi(0), 0, 2.27), M(lo(0), 0, 2.27));
      floor(2, [...b.at(lo(0), 0), 2.27], [...b.at(hi(0), 0), 2.27]);
      const cells = [], ds = [lo(-2), ...gate.flat(), hi(-2)]; for (let k = 0; k < ds.length; k += 2) cells.push([ds[k], ds[k + 1], low, k > 0, k + 2 < ds.length]); for (const [p, q] of gate) cells.push([p, q, 2, true, true]);
      for (const [p, q, n, cutL, cutR] of cells) {
        const d0 = -1.8 - n * 0.82, L = cutL ? () => p : lo, R = cutR ? () => q : hi, half = aisles.flatMap((a, k) => [a, (a + (aisles[k + 1] ?? b.l)) / 2]).concat(aisles[0] / 2).filter((a) => a > p + 1.2 && a < q - 1.2).sort((x, y) => x - y), spec = { d0, h0: 2.27 - n * 0.235, deep: 0.82, rise: 0.235, n };
        rows(b, { ...spec, aisles: half, seat: wing ? (a, d, k) => (abs(a - b.l / 2) < 6 ? (k === 1 && near(a) % 5 < 2 ? RED : CREAM) : pick(a, k)) : (a, d, k) => pick(a, k), wide: 0.95, lo: L, hi: R }); tread(b, spec, 2, L, R);
        // The narrow walk in front of the first row.
        if (n > 2) { const h = spec.h0 - 0.235; for (const t of both) t.quad(PALE, M(L(d0 - 1.5), d0 - 1.5, h), M(R(d0 - 1.5), d0 - 1.5, h), M(R(d0), d0, h), M(L(d0), d0, h)); floor(2, [...b.at(L(d0) + 1, d0 + 0.9), h], [...b.at(R(d0) - 1, d0 + 0.9), h]); }
        for (const [x, yes, o] of [[p, cutL, 0.1], [q, cutR, -0.1]]) if (yes && n > 2) for (const t of both) box(t, GREEN, M, x, x + o, d0 - 1.5, -3.44, -0.1, 1.9);
      }
      for (const a of aisles) { s.bar(IRON, M(a, 0.1, 3.4), M(a, 2.6, 4.2), 0.05); s.bar(IRON, M(a, 0.1, 2.3), M(a, 0.1, 3.4), 0.05); s.bar(IRON, M(a, 2.6, 3.1), M(a, 2.6, 4.2), 0.05); }
      if (wing) side(b, i ? 1 : 0, 0, BOWL.h, BOWL.deep, BOWL.rise, BOWL.rows, () => -0.1, PALE);

      // The hall behind the last row, and the upper seats that hang over it.
      const top = UPPER.d + UPPER.rows * UPPER.deep, high = UPPER.h + UPPER.rows * UPPER.rise, reach = wing ? 21 : BACK, hl = i === 0 ? (d) => lo(d) + 2.6 : lo, hh = i === 4 ? (d) => hi(d) - 2.6 : hi, across = (t, m, d0, y0, d1, y1) => t.quad(m, M(hl(d0), d0, y0), M(hh(d0), d0, y0), M(hh(d1), d1, y1), M(hl(d1), d1, y1)), below = (t, m, d0, y0, d1, y1) => t.quad(m, M(hh(d0), d0, y0), M(hl(d0), d0, y0), M(hl(d1), d1, y1), M(hh(d1), d1, y1));
      for (const t of both) {
        t.quad(PALE, M(lo(14.25), 14.25, HALL), M(hi(14.25), 14.25, HALL), M(hh(reach), reach, HALL), M(hl(reach), reach, HALL)); below(t, DARK, 10, 8.85, top, high - 0.7); below(t, BLOCK, top, high - 0.7, reach, high - 0.7);
        across(t, "paint #ddd6ca", 10, 8.85, 10, 10.25); across(t, PALE, 10, 10.25, 10.2, 10.25); below(t, PALE, 10.2, 9.5, 10.2, 10.25); across(t, PALE, 10.2, 9.5, 11, 9.5);
        // The boxes at the back of the upper seats: a floor, dark glass and a thick roof slab.
        across(t, PALE, top, high, reach, high); across(t, "concrete #cfc8bc", top + 0.2, 15.25, top + 0.2, 15.95); below(t, BLOCK, top + 0.2, 15.25, reach, 15.25); across(t, PALE, top + 0.2, 15.95, reach, 15.95); across(t, i === 2 ? BLACK : GLASS, top + 1.25, high, top + 1.25, 15.25);
      }
      s.bar(WHITE, M(hl(10.1), 10.1, 10.5), M(hh(10.1), 10.1, 10.5), 0.06); for (let a = hl(10) + 0.5; a < hh(10); a += 2.2) { s.bar(WHITE, M(a, 10.1, 10.2), M(a, 10.1, 10.5), 0.05); s.bar(PALE, M(a, 9.9, 9.1), M(a, 10, 9.1), 0.35, 0.45); }
      const marks = [0, ...aisles, b.l].filter((a) => a >= 0), beds = marks.slice(1).flatMap((a, k) => (a - marks[k] > 9 ? [(a + marks[k]) / 2, a] : [a])).filter((a) => a < b.l - 0.5 || wing), spec = { d0: UPPER.d, h0: UPPER.h, deep: UPPER.deep, rise: UPPER.rise, n: UPPER.rows };
      if (i) rows(b, { ...spec, aisles: beds, seat: (a, d, k) => pick(a, k + 40), wide: 1, lo: hl, hi: hh, ends: end });
      else {
        // The right-field end is a terrace with tables under strings of lamps.
        for (let k = 0; k < 3; k++) { const d = UPPER.d + k * 1.87, h = UPPER.h + k * 0.98; for (const t of both) { across(t, "wood #8a6a4c", d, h, d + 1.87, h); if (k) across(t, PALE, d, h - 0.98, d, h); } for (let a = hl(d) + 1.6; a < hh(d) - 1.6; a += 2.7) { box(s, "wood #a57a4e", M, a - 0.5, a + 0.5, d + 0.55, d + 1.15, h + 0.98, h + 1.05); s.bar(IRON, M(a, d + 0.85, h), M(a, d + 0.85, h + 1), 0.08); for (const x of [-0.8, 0.8]) { s.bar(IRON, M(a + x, d + 0.85, h), M(a + x, d + 0.85, h + 0.68), 0.06); box(s, "wood #7c5838", M, a + x - 0.18, a + x + 0.18, d + 0.67, d + 1.03, h + 0.68, h + 0.74); } } railing(s, WHITE, M(hl(d) + 0.1, d + 0.12, h), M(hh(d) - 1.6, d + 0.12, h), 1, 2.2); }
        for (const d of [12.4, 14.6, 16.4]) for (let a = hl(d) + 1; a < hh(d) - 1; a += 1.1) { s.bar(LAMP, M(a, d, 14.45), M(a, d, 14.6), 0.13); s.bar(IRON, M(a, d, 14.62), M(a + 1.1, d, 14.62), 0.02); }
      }
      if (wing) side({ ...b, lo: hl, hi: hh }, i ? 1 : 0, UPPER.d, UPPER.h, UPPER.deep, UPPER.rise, UPPER.rows, (d) => 8.2 + (d - 10) * 0.45);

      // Concrete fins between the boxes, a white shelf in front and small plates on the slab, left blank.
      const home = i === 2, D = top + 0.9, [sl, sh] = [hl(D) + (i ? 0 : 0.5), hh(D) - (i === 4 ? 0.5 : 0)], n = max(3, near((sh - sl) / 6.6)), w = (sh - sl) / n;
      for (let k = 0; k <= n; k++) { const a = sl + k * w; box(s, CON, M, a - 0.17, a + 0.17, D - 0.75, D + 0.4, high, 15.3); if (k === n) break; const c = a + w / 2; if (!home) { box(s, "paint #e3dfd6", M, a + 0.2, a + w - 0.2, D - 0.55, D + 0.1, high + 0.85, high + 0.98); box(s, "paint #d6d0c4", M, a + 0.2, a + w - 0.2, D + 0.18, D + 0.34, high, high + 0.85); } for (const x of [0.33, 0.67]) s.bar(IRON, M(a + w * x, D + 0.3, high + 0.9), M(a + w * x, D + 0.3, 15.25), 0.08); box(s, WHITE, M, c - 0.42, c + 0.42, D - 0.78, D - 0.7, 15.35, 15.85); if (k % 2) s.bar(LAMP, M(c - 0.6, D + 0.1, 15.16), M(c + 0.6, D + 0.1, 15.16), 0.12, 0.06); }
      if (!wing) {
        // The long white-framed windows of the level above, over home plate.
        const [p, q] = home ? [hl(D), hh(D)] : i === 1 ? [hh(D) - 17, hh(D)] : [hl(D), hl(D) + 17], c = near((q - p) / 1.5); for (const t of both) { t.quad(GLASS, M(p, D + 0.6, 15.95), M(q, D + 0.6, 15.95), M(q, D + 0.6, 18), M(p, D + 0.6, 18)); t.quad(WHITE, M(p, D, 18), M(q, D, 18), M(q, D, 18.4), M(p, D, 18.4)); t.quad(PALE, M(p, D, 18.4), M(q, D, 18.4), M(q, D + 2.6, 18.4), M(p, D + 2.6, 18.4)); t.quad(BLOCK, M(q, D, 18), M(p, D, 18), M(p, D + 2.6, 18), M(q, D + 2.6, 18)); t.quad(BLOCK, M(q, D + 2.6, 15.95), M(p, D + 2.6, 15.95), M(p, D + 2.6, 18.4), M(q, D + 2.6, 18.4)); } for (let k = 0; k <= c; k++) s.bar(WHITE, M(p + ((q - p) * k) / c, D + 0.55, 15.95), M(p + ((q - p) * k) / c, D + 0.55, 18), 0.1); for (const h of [16.05, 17.1]) s.bar(WHITE, M(p, D + 0.52, h), M(q, D + 0.52, h), 0.1);
        for (const [a, yes] of [[p, i === 1], [q, i === 3]]) if (yes) for (const t of both) twice(t, WHITE, M(a, D, 15.95), M(a, D + 2.6, 15.95), M(a, D + 2.6, 18.4), M(a, D, 18.4));
      }
      if (home) { const [p, q] = [b.l / 2 - 8, b.l / 2 + 8]; box(s, WINE, M, p, q, D - 0.85, D - 0.7, 15.2, 16); for (let a = p + 0.4; a < q - 0.4; a += 0.72) { box(s, CREAM, M, a, a + 0.52, D - 0.7, D - 0.62, high + 0.5, high + 1.05); box(s, WINE, M, a, a + 0.52, D - 0.62, D - 0.17, high + 0.42, high + 0.5); } }
      // Columns of the hall, counters along it and lamps under its ceiling.
      if (!wing) { const from = max(lo(20), 0) + 2, to = min(hi(20), b.l) - 2, c = near((to - from) / 6.7); for (let k = 0; k <= c; k++) { const a = from + ((to - from) * k) / c; for (const [d, r] of [[15.6, 0.34], [25.4, 0.42]]) K.pipe(s, CON, M, a, d, r, HALL, high - 0.7, 10); s.bar(CON, M(a, 15.6, 11.35), M(a, 26.4, 11.35), 0.4, 0.7); if (k === c) break; for (const d of [18.6, 23]) box(s, LAMP, M, a + 2.8, a + 4, d, d + 0.16, 11.62, 11.7); if (k % 2 && !home) { box(s, BLOCK, M, a + 1, a + 5.6, 25, 25.7, HALL, 10); box(s, k % 4 === 1 ? STEEL : WINE, M, a + 1.4, a + 5.2, 24.94, 25, HALL + 1, HALL + 2.4); box(s, PALE, M, a + 1.2, a + 5.4, 24.6, 25, HALL + 0.9, HALL + 1); } } }
    });
  }

  // ------------------------------------------------ Where people walk behind the seats: the hall, its edges, and the upper level of both ends.
  function hall() {
    const mid = 20.4, e = 25.25, h = HALL + 1.2, c = HOME.l / 2;
    floor(10.8, [...W.at(5, mid), HALL], [...W.at(W.hi(mid), mid), HALL], [...N.at(N.lo(mid), mid), HALL], [...N.at(N.l - 5, mid), HALL]);
    stop(W, -3, e, h, W.hi(e), e, h); stop(N, N.lo(e), e, h, N.l + 3, e, h); stop(HOME, HOME.lo(e), e, h, c - 5.1, e, h); stop(HOME, c + 5.1, e, h, HOME.hi(e), e, h); stop(W, -3.6, 23, h, -3.6, e, h); stop(N, N.l + 3.6, 23, h, N.l + 3.6, e, h);
    // The cut's edge behind the poles, where the street is up to 3 m higher than the yards.
    for (const line of [[[62, 48], [73.6, 48.1], [98.2, 27.2], [116.4, 7.4]], [[-48.1, -99.2], [-12, -115.3]]]) floor(2, ...line.map((p) => [...p, 8]));
    // From the last boxes by the left-field pole along the fence to the stand beyond the outfield.
    floor(2, ...LINK); floor(2, [79.6, 1.5, 3.7], [95.5, 1.5, 4.9], [99.4, 0.8, 4.9]);
    for (const [b, i] of [[W0, 0], [N0, 1]]) {
      const spec = { d0: UPPER.d, h0: UPPER.h, deep: UPPER.deep, rise: UPPER.rise, n: UPPER.rows }, L = i ? (d) => b.lo(d) + 3 : (d) => b.lo(d) + 5, H = i ? (d) => b.hi(d) - 5 : (d) => b.hi(d) - 3, [tip, inner] = i ? [H, L] : [L, H], o = i ? 3.4 : -3.4;
      tread(b, spec, 1, L, H); floor(3.4, [...b.at(L(19) + 1, 19), 12.44], [...b.at(H(19) - 1, 19), 12.44]); stop(b, L(9.1), 9.1, 10.8, H(9.1), 9.1, 10.8); stop(b, L(23) - 1, 23.3, 13.7, H(23) + 1, 23.3, 13.7); stop(b, tip(9) + o, 9, 10.8, tip(22) + o, 22, 13.7); stop(b, inner(9) - o, 9, 10.8, inner(14.6) - o, 14.6, 13); stop(b, inner(22.8) - o, 22.8, 13.7, inner(24) - o, 24, 13.7);
      // A flight of stairs along the hall leads up there.
      const B = i ? N : W, at = (k) => (i ? B.l - 13 + 13 * k : 13 - 13 * k); for (let k = 0; k < 28; k++) box(s, STEP, B.M, at(k / 28), at((k + 1) / 28), 17.9, 20.1, HALL + ((k + 1) * 5.24) / 28 - 0.3, HALL + ((k + 1) * 5.24) / 28); light.bar(STEP, B.M(at(0), 19, HALL), B.M(at(1), 19, 12.44), 2.2, 0.4); for (const d of [17.9, 20.1]) railing(s, IRON, B.M(at(0), d, HALL), B.M(at(1), d, 12.44), 1, 1.8);
      floor(2, [...B.at(at(0), 19), HALL], [...B.at(at(1), 19), 12.44], [...b.at((L(19) + H(19)) / 2, 19), 12.44]); for (const d of [15.4, 22.6]) stop(B, at(0.3), d, 10.4, at(1), d, 13.7);
    }
  }

  // ------------------------------------------------ The entrance: six steps, the doors, the stairs inside, slanted columns and the round screen.
  function entrance() {
    const { M, l } = HOME, c = l / 2, E = (a, d, h) => M(c + a, d, h), WALL = "concrete #a7a198", D = 42.4, steps = 40;
    for (const t of both) box(t, PALE, E, -13, 13, 38.5, 47, -1.6, 0);
    for (let k = 0; k < 6; k++) for (const t of k % 2 ? [s] : both) box(t, k % 2 ? PALE : "concrete #d0cabf", E, -9.4, 9.4, 46.98 + k * 0.38, 47.36 + k * 0.38, -1.6, -((k + 1) * 0.98) / 7);
    for (const e of [-1, 1]) { for (const t of both) box(t, WALL, E, e * 9.4, e * 9.95, 45, 50, -1.6, 0.75); for (const h of [0.5, 0.95]) s.bar(IRON, E(e * 3.1, 46.6, h), E(e * 3.1, 49.6, h - 0.98), 0.06); for (const [d, h] of [[46.6, 0], [48, -0.45], [49.6, -0.98]]) s.bar(IRON, E(e * 3.1, d, h), E(e * 3.1, d, h + 0.98), 0.07); }
    floor(18, [...HOME.at(c, 47.1), 0], [...HOME.at(c, 49.4), -0.98]); floor(5.4, [...HOME.at(c - 9.4, 43.6), 0], [...HOME.at(c + 9.4, 43.6), 0]);
    // The glass front with its shutters half up, turnstiles, a dark canopy truss and the lit board over it, left blank.
    for (const t of both) { for (const [p, q] of [[6.8, 3.2], [-3.2, -6.8]]) t.quad("glass #5d4a45", E(p, D, 0), E(q, D, 0), E(q, D, 4.3), E(p, D, 4.3)); t.quad("metal #a9a6a0", E(6.8, D + 0.02, 2.9), E(-6.8, D + 0.02, 2.9), E(-6.8, D + 0.02, 4.3), E(6.8, D + 0.02, 4.3)); t.quad("metal #a9a6a0", E(-6.8, D - 0.02, 2.9), E(6.8, D - 0.02, 2.9), E(6.8, D - 0.02, 4.3), E(-6.8, D - 0.02, 4.3)); }
    for (let k = 0; k < 7; k++) s.bar("metal #8d8a85", E(-6.8, D + 0.05, 3 + k * 0.2), E(6.8, D + 0.05, 3 + k * 0.2), 0.03); for (let k = 0; k <= 8; k++) { const a = -6.8 + k * 1.7; s.bar(IRON, E(a, D + 0.06, k === 4 ? 2.9 : 0), E(a, D + 0.06, 4.3), k % 4 ? 0.08 : 0.24); if (k < 2 || (k > 5 && k < 8)) s.bar(IRON, E(a, D + 0.06, 1.1), E(a + 1.7, D + 0.06, 1.1), 0.05); }
    for (const a of [-2.5, -0.9, 0.9, 2.5]) { s.bar(STEEL, E(a, 41.6, 0), E(a, 41.6, 1), 0.3); for (const h of [0.45, 0.75, 1]) s.bar(STEEL, E(a, 41.6, h), E(a + 0.7, 41.6, h), 0.05); }
    for (const t of both) { box(t, WHITE, E, -5.2, 5.2, 46.4, 46.65, 5.75, 7.75); box(t, IRON, E, -5.4, 5.4, 46.2, 46.45, 5.6, 7.9); } s.quad("lamp #f3efe2", E(5, 46.67, 5.9), E(-5, 46.67, 5.9), E(-5, 46.67, 7.6), E(5, 46.67, 7.6));
    for (const d of [43, 46.4]) { for (const h of [4.4, 5.5]) s.bar(IRON, E(-11, d, h), E(11, d, h), 0.18); for (let k = 0; k < 14; k++) { const a = -11 + (k * 22) / 14; s.bar(IRON, E(a, d, k % 2 ? 4.4 : 5.5), E(a + 22 / 14, d, k % 2 ? 5.5 : 4.4), 0.1); } } for (let k = 0; k <= 7; k++) { const a = -11 + (k * 22) / 7; s.bar(IRON, E(a, 43, 5.5), E(a, 46.4, 5.5), 0.12); s.bar(IRON, E(a, 43, 4.4), E(a, 46.4, 5.5), 0.08); if (k % 2) s.bar(LAMP, E(a - 0.4, 44.6, 5.36), E(a + 0.4, 44.6, 5.36), 0.18, 0.07); }
    // Solid walls on both sides of the doors, and the stairs behind them up to the hall.
    for (const e of [-1, 1]) for (const t of both) box(t, BLOCK, E, e * 6.8, e * 13, 41.9, 42.4, -1.6, 6.7);
    for (let k = 0; k < steps; k++) { const r = 14.5 / steps, d = 41 - (k + 1) * r, h = ((k + 1) * HALL) / steps; s.quad(STEP, E(-3.35, d, h), E(3.35, d, h), E(3.35, d + r, h), E(-3.35, d + r, h)); s.quad(PALE, E(3.35, d + r, h - HALL / steps), E(-3.35, d + r, h - HALL / steps), E(-3.35, d + r, h), E(3.35, d + r, h)); } light.quad(STEP, E(-3.35, BACK, HALL), E(3.35, BACK, HALL), E(3.35, 41, 0), E(-3.35, 41, 0));
    for (const e of [-1, 1]) { for (const t of both) twice(t, BLOCK, E(e * 3.4, 41, -0.2), E(e * 3.4, BACK, -0.2), E(e * 3.4, BACK, HALL + 0.1), E(e * 3.4, 41, 0.1)); railing(s, STEEL, E(e * 3.3, 41, 0), E(e * 3.3, BACK, HALL), 1, 1.8); stop(HOME, c + e * 5, 40.6, 1.4, c + e * 5, BACK, HALL + 1.2); e > 0 ? stop(HOME, c + 8.4, 40.4, 2, c + 14, 40.4, 2) : stop(HOME, c - 8.2, 37, 2, c - 9.4, 36, 2); }
    floor(4.6, [...HOME.at(c, 43), 0], [...HOME.at(c, 41), 0], [...HOME.at(c, BACK), HALL], [...HOME.at(c, BACK - 3), HALL]);
    // Walls that turn from the doors to the two long sides, with dark openings.
    const left = [[-49.6, 17], [-51.5, 28], [-50, 38], HOME.at(c - 13, 42)], right = [HOME.at(c + 13, 42), [-33, 55.5], [-24, 56], [-14, 54.5], [-7, 51.6]];
    for (const r of [left, right]) for (let k = 0; k + 1 < r.length; k++) { const [p, q] = [r[k], r[k + 1]]; for (const t of both) t.bar(BLOCK, P(...p, 2.6), P(...q, 2.6), 0.5, 8.4); for (const x of [0.25, 0.6]) s.bar(k ? BLACK : IRON, P(...lerp(p, q, x), 1.3), P(...lerp(p, q, x + 0.18), 1.3), 0.6, 2.6); }
    // Two open decks around the front, one over the doors and one higher up, each with a railing.
    const O = [-23.5, 26.9], arc = (r, w, h) => P(O[0] + r * cos(w), O[1] + r * sin(w), h), turn = (k, n) => (188 - (104 * k) / n) * (PI / 180), n = 22;
    for (const [r0, r1, h] of [[13, 28.6, 6.7], [13, 25.6, 12]]) for (let k = 0; k < n; k++) { const [a, b] = [turn(k, n), turn(k + 1, n)], pair = (r, y) => [arc(r, a, y), arc(r, b, y)], start = h < 10 && k > n / 2 - 4 && k < n / 2 + 3 ? 24 : r0, [i0, i1] = pair(start, h + 0.5), [o0, o1] = pair(r1, h + 0.5), [j0, j1] = pair(start, h - 0.1), [l0, l1] = pair(r1, h - 0.1); for (const t of both) { t.quad(PALE, i0, i1, o1, o0); t.quad(BLOCK, j0, l0, l1, j1); t.quad(CON, l1, l0, o0, o1); if (start > r0) t.quad(CON, j0, j1, i1, i0); } railing(s, STEEL, o0, o1, 1, 1.6); if (k % 2) { const w = (a + b) / 2; s.bar(LAMP, arc(r1 - 3, w - 0.012, h - 0.16), arc(r1 - 3, w + 0.012, h - 0.16), 0.2, 0.08); } }
    for (let k = 0; k <= 8; k++) if (k !== 4) { const w = turn(k, 8); for (const t of both) K.pipe(t, CON, P, O[0] + 24.6 * cos(w), O[1] + 24.6 * sin(w), 0.45, -1, 12, t === s ? 10 : 4); }
    // The screen: rust-brown sheets with a pattern of holes on a frame, over the slanted columns.
    const R = 35.6, m = 44, low = 10.9, high = 17.3, mid = (low + high) / 2;
    for (let k = 0; k < m; k++) {
      const [a, b] = [turn(k, m), turn(k + 1, m)], sheet = (h0, h1, x0 = 0, x1 = 1) => { const [p, q] = [a + (b - a) * x0, a + (b - a) * x1]; twice(s, k % 3 ? RUST : "metal #64413a", arc(R, q, h0), arc(R, p, h0), arc(R, p, h1), arc(R, q, h1)); };
      if (k % 2 === 0) { const e = turn(k + 2, m); twice(light, RUST, arc(R, e, low), arc(R, a, low), arc(R, a, high), arc(R, e, high)); }
      // Solid along the bottom and the top, and cells of many sizes between them.
      sheet(low, low + 0.9); sheet(high - 0.7, high); for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { const h = low + 0.9 + j * 0.686, open = 0.35 + 0.5 * chance(k * 3 + i, j + 9), x = i / 4; if (chance(k * 4 + i, j) < 0.3) sheet(h, h + 0.686, x, x + 0.25); else { sheet(h, h + 0.686 * (1 - open), x, x + 0.25); sheet(h + 0.686 * (1 - open), h + 0.686, x, x + 0.25 * (1 - open)); } }
      for (const y of [low + 0.1, mid, high - 0.1]) s.bar(IRON, arc(R - 0.3, a, y), arc(R - 0.3, b, y), 0.12); if (k % 2 === 0) { s.bar(IRON, arc(R - 0.3, a, low), arc(R - 0.3, a, high), 0.14); s.bar(IRON, arc(R - 0.3, a, low + 0.2), arc(R - 1.9, a, mid), 0.09); s.bar(IRON, arc(R - 0.3, a, high - 0.2), arc(R - 1.9, a, mid), 0.09); }
      s.bar(IRON, arc(R - 1.9, a, mid), arc(R - 1.9, b, mid), 0.14);
    }
    for (const [x, lean] of [[0.04, 0], [0.14, 0], [0.345, 1], [0.385, -1], [0.615, 1], [0.655, -1], [0.86, 0], [0.96, 0]]) { const w = (188 - 104 * x) * (PI / 180), foot = [O[0] + 32.6 * cos(w + lean * 0.018), O[1] + 32.6 * sin(w + lean * 0.018)]; for (const t of both) t.bar("metal #2f3a42", P(...foot, soil(foot) - 0.3), arc(R - 1.2, w - lean * 0.012, low + 1.2), 1.05); s.bar(IRON, arc(26, w, 12.2), arc(R - 1.2, w, low + 1.4), 0.3); }
    for (const x of [0.2, 0.3, 0.45, 0.55, 0.7, 0.8]) { const w = (188 - 104 * x) * (PI / 180); s.bar(LAMP, arc(R - 2.2, w - 0.012, low + 0.2), arc(R - 2.2, w + 0.012, low + 0.2), 0.5, 0.2); }
  }

  // ------------------------------------------------ The two long outer walls: blocks below, open decks with dark mesh, and columns.
  function facade() {
    for (const [b, a0, a1] of [[W, 0, W.hi(BACK) - 4], [N, N.lo(BACK) + 9, N.l + 3]]) {
      const { M } = b, n = near((a1 - a0) / 6.7), w = (a1 - a0) / n, d = BACK, tube = "metal #cfcac0";
      for (const t of both) { t.quad(BLOCK, M(a1, d + 0.6, -2.2), M(a0, d + 0.6, -2.2), M(a0, d + 0.6, 6.6), M(a1, d + 0.6, 6.6)); box(t, PALE, M, a0, a1, d, d + 0.75, 6.6, 7.3); box(t, PALE, M, a0, a1, d, d + 0.75, 11.6, 12.6); box(t, "concrete #cfc8bc", M, a0, a1, d - 0.2, d + 0.9, 15.2, 16); t.quad(PALE, M(a1, d - 0.6, 12.6), M(a0, d - 0.6, 12.6), M(a0, d - 0.6, 15.2), M(a1, d - 0.6, 15.2)); }
      railing(s, IRON, M(a0, d + 0.2, 7.3), M(a1, d + 0.2, 7.3), 1.1, 1.7); railing(s, IRON, M(a0, d + 0.2, 12.6), M(a1, d + 0.2, 12.6), 1, 1.7);
      for (let k = 0; k <= n; k++) {
        const a = a0 + k * w; for (const t of k % 2 ? [s] : both) t.bar(CON, M(a, d + 0.7, -2.2), M(a, d + 0.7, 16), 0.7, 0.8);
        // The tubes that hold the edge of the roof.
        if (k % 2 === 0) { for (const e of [-2.4, 2.4]) s.bar(tube, M(a, d + 0.4, 15.6), M(a + e, d + 5.2, 12.9), 0.24); light.bar(tube, M(a, d + 0.4, 15.6), M(a, d + 5.2, 12.9), 0.3); } if (k === n) break;
        if (k % 5 === 2) { box(s, IRON, M, a + 1.2, a + w - 1.2, d + 0.6, d + 0.72, soil(b.at(a + w / 2, d + 2)), 4.4); for (let j = 0; j < 9; j++) s.bar("metal #55595e", M(a + 1.2, d + 0.75, 1.5 + j * 0.33), M(a + w - 1.2, d + 0.75, 1.5 + j * 0.33), 0.05); } else for (let j = 0; j < 3; j++) box(s, BLACK, M, a + 1 + j * 1.7, a + 2 + j * 1.7, d + 0.6, d + 0.66, 4.9, 5.7);
        for (let j = 1; j < 4; j++) s.bar("concrete #7f7a72", M(a + 0.4, d + 0.62, j * 1.6 - 0.6), M(a + w - 0.4, d + 0.62, j * 1.6 - 0.6), 0.05);
        // Dark mesh in most of the bays, on a slanted frame.
        if (k % 3) { for (let j = 0; j < 9; j++) s.bar("metal #4a4744", M(a + 0.5, d + 0.85, 8.3 + j * 0.36), M(a + w - 0.5, d + 0.85, 8.3 + j * 0.36), 0.03, 0.14); twice(light, "metal #4a4744", M(a + w - 0.5, d + 0.85, 8.2), M(a + 0.5, d + 0.85, 8.2), M(a + 0.5, d + 0.85, 11.5), M(a + w - 0.5, d + 0.85, 11.5)); for (const x of [0.5, w / 2, w - 0.5]) s.bar(IRON, M(a + x, d + 0.8, 7.3), M(a + x, d + 0.8, 11.6), 0.1); s.bar(IRON, M(a + 0.5, d + 0.8, 8.2), M(a + w - 0.5, d + 0.8, 11.5), 0.08); }
        for (let j = 0; j < 3; j++) box(s, GLASS, M, a + 0.6 + j * 2, a + 2.2 + j * 2, d - 0.6, d - 0.55, 13.1, 14.8);
      }
    }
  }

  // ------------------------------------------------ The roof: white cloth in waves over lattice beams, higher over home plate.
  function roof() {
    const F = [[-15.8, -99.5, 13.4], [-17, -61.6, 21.6], [-17, 6, 24.3], [-5, 19.4, 24.1], [58, 20.4, 20.9], [94.3, 12, 15.9]], B = [[-49.5, -104, 11.6], [-56.2, -64, 13.2], [-56.2, 13, 14], [-15, 59.6, 14], [75, 58.6, 13.2], [103, 29.5, 11.8]];
    const line = (Q, t) => { const l = Q.slice(1).map((q, i) => len(Q[i], q)); let x = max(0, min(1, t)) * l.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) { if (x <= l[i] + 1e-6) return lerp(Q[i], Q[i + 1], x / l[i]); x -= l[i]; } return Q.at(-1); };
    const HB = [B[2], [-47.5, 30, 14.6], [-34.5, 44.5, 14.6], B[3]], PEAKS = [[-27.5, 17.5], [-18.5, 29.5]];
    /** One field of cloth: waves across, a slow arch from front to back, and two sharp peaks over the corners behind home plate. */
    const lean = (x, t, skew) => skew * t * (1 - t) * 1.4 * min(1, 6 * x, 6 * (1 - x)), cloth = (front, back, waves, skew) => (x, t) => { const c = lerp(line(front, x), line(back, x), t), up = abs(sin(PI * (x * waves + lean(x, t, skew)))) ** 0.75, tip = PEAKS.reduce((z, o) => z + 3.4 * Math.exp(-len(c, o) / 3.4), 0); return [c[0], c[1], c[2] + 2.1 * sin(PI * min(1, t * 1.08)) * (1 - 0.35 * t) + up * (0.55 + 1.15 * sin(PI * (0.12 + t * 0.76))) + tip]; };
    const PARTS = [{ at: cloth(F.slice(0, 3), B.slice(0, 3), 11, 0.9), n: 11, skew: 0.9 }, { at: cloth(F.slice(2, 4), HB, 4, 0), n: 4, skew: 0 }, { at: cloth(F.slice(3), B.slice(3), 11, -0.9), n: 11, skew: -0.9 }];
    const net = (t, at, n, m) => { const q = many(n + 1, (i) => many(m + 1, (j) => at(i / n, j / m))); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = [q[i][j], q[i + 1][j], q[i + 1][j + 1], q[i][j + 1]]; t.quad(FABRIC, ...c.map((p) => P(...p))); t.quad(UNDER, ...[c[2], c[1], c[0], c[3]].map((p) => P(p[0], p[1], p[2] - 0.12))); } };
    for (const { at, n } of PARTS) { net(s, at, n === 4 ? 40 : 88, 14); net(light, at, n === 4 ? 12 : 22, n === 4 ? 6 : 3); for (let i = 0; i < n * 8; i++) for (const t of [0, 1]) s.bar(WHITE, P(...at(i / n / 8, t)), P(...at((i + 1) / n / 8, t)), 0.14); }
    // Three small sails behind, down to the round screen.
    const roots = many(5, (k) => line(HB, 0.06 + k * 0.22));
    [[-57.5, 31, 15.6], [-47.5, 50, 16.6], [-31.5, 59.8, 15.6]].forEach((e, k) => { const [a, b] = [roots[k], roots[k + 2]], sail = (x, t) => { const base = lerp(a, b, x), c = lerp(base, lerp(e, base, 0.12 * abs(x - 0.5) * 2), t), pull = 1 - 0.5 * sin(PI * t) * (abs(x - 0.5) * 2) ** 2 * t; return [e[0] + (c[0] - e[0]) * pull, e[1] + (c[1] - e[1]) * pull, c[2] + 0.4 + k * 0.05 - sin(PI * t) * 0.8 + 0.7 * sin(PI * x) * (1 - t)]; }; net(s, sail, 7, 6); net(light, sail, 2, 2); s.bar(STEEL, P(...e), P(e[0] * 0.985, e[1] * 0.985, 10.5), 0.22); });

    // A deep lattice along the front edge, with floodlights and a walk for the lamps under it.
    const drop = ([a, b, c], o = 0.25) => [a, b, c - o];
    F.slice(1).forEach((q, i) => {
      const p = F[i], e = unit(minus(q, p)), look = [e[1], -e[0]], [a, b] = [drop(p), drop(q)], n = max(1, near(len(a, b) / 2.6)), high = 2.7, wide = 1.7, low = (z) => [z[0] - look[0] * wide * 0.5, z[1] - look[1] * wide * 0.5, z[2] - high], back = (z) => [z[0] - look[0] * wide, z[1] - look[1] * wide, z[2] + 0.05], same = (z) => z;
      for (const g of [same, low, back]) s.bar(STEEL, P(...g(a)), P(...g(b)), 0.2); light.bar(STEEL, P(...lerp(a, low(a), 0.5)), P(...lerp(b, low(b), 0.5)), 0.5, high);
      for (let k = 0; k < n; k++) { const [x, y, z] = [0, 0.5, 1].map((o) => lerp(a, b, (k + o) / n)); for (const g of [same, back]) { s.bar(STEEL, P(...g(x)), P(...low(y)), 0.11); s.bar(STEEL, P(...low(y)), P(...g(z)), 0.11); } s.bar(STEEL, P(...x), P(...back(x)), 0.1); }
      const lit = i === 2 ? 0 : i === 0 || i === 4 ? 2 : 6; for (let k = 0; k < lit; k++) { const c = low(lerp(a, b, (k + 0.6) / lit)); for (const t of both) K.floods(t, P(c[0] + look[0] * 0.3, c[1] + look[1] * 0.3, c[2] - 0.5), way(e), way(look), 4.2, 1, t === s); }
      const [x, y] = [low(a), low(b)]; s.bar("metal #b9b6ae", P(x[0] - look[0] * 0.5, x[1] - look[1] * 0.5, x[2] + 0.1), P(y[0] - look[0] * 0.5, y[1] - look[1] * 0.5, y[2] + 0.1), 0.7, 0.05);
    });
    // One lattice beam behind every fold of the cloth, on pairs of tubes from the slab over the boxes.
    for (const { at, n, skew } of PARTS) for (let k = n === 4 ? 1 : 0; k < (n === 4 ? 4 : n + 1); k++) {
      const x = min(0.999, max(0.001, k / n)), fold = (t) => { let y = x; for (let i = 0; i < 8; i++) y = (x * n - lean(y, t, skew)) / n; return at(min(0.999, max(0.001, y)), t); }, a = at(x, 0), b = at(x, 1), e = unit(minus(b, a)), J = 9, pts = many(J + 1, (j) => drop(fold(j / J), n === 4 ? 0.7 : 0.4)), sag = (o, z) => drop(o, 1.5 * sin(PI * z)); for (let j = 0; j < J; j++) { const [p, q] = [pts[j], pts[j + 1]], [p1, q1] = [sag(p, max(0.12, j / J)), sag(q, min(0.9, (j + 1) / J))]; s.bar(STEEL, P(...p), P(...q), 0.17); s.bar(STEEL, P(...p1), P(...q1), 0.17); s.bar(STEEL, P(...p), P(...q1), 0.09); s.bar(STEEL, P(...p1), P(...p), 0.09); }
      const root = [a[0] + e[0] * 17.5, a[1] + e[1] * 17.5, 15.9], tube = "metal #cfcac0", c = fold(0.52), q = fold(0.12); for (const o of [-3, 3]) s.bar(tube, P(...root), P(q[0] - e[1] * o, q[1] + e[0] * o, q[2] - 1.4), 0.26); s.bar(tube, P(...root), P(c[0], c[1], c[2] - 1.4), 0.22); if (k % 2) light.bar(STEEL, P(...root), P(...a), 0.35);
    }
    // The net behind home plate hangs from the roof between two posts.
    const line2 = [[-15.6, -14], [-17.4, 3.7], [-5.8, 16.9], [18, 14.8]]; line2.slice(1).forEach((q, i) => { const p = line2[i], n = near(len(p, q) / 2), up = (c, h) => { const o = ((h - 1.2) / 18.4) * 0.6; return P(c[0] - o, c[1] + o, h); }; for (let k = 0; k <= n; k++) s.bar(BLACK, up(lerp(p, q, k / n), 1.2), up(lerp(p, q, k / n), 19.6), k % 4 ? 0.014 : 0.035); for (let h = 1.6; h < 19.6; h += 2) s.bar(IRON, up(p, h), up(q, h), 0.014); }); for (const c of line2) s.bar(IRON, P(...c, 0), P(c[0] - 0.6, c[1] + 0.6, 19.8), 0.12);
  }

  // ------------------------------------------------ The field: clay track, mown grass, infield, mound, fence, shelters and poles.
  function field() {
    for (const t of both) { flat(t, CLAY, FENCE, 0); for (const g of GRASS) flat(t, TURF, g, 0.05); }
    for (let k = 0; k < 14; k += 2) for (const g of GRASS) { const [a, b] = [-12 + k * 8, -4 + k * 8], C = K.ccw(g); let r = [[a, -99], [b, -99], [b, 15], [a, 15]]; C.forEach((p, i) => { const q = C[(i + 1) % C.length]; if (r.length > 2) r = K.cut(r, (w) => (q[0] - p[0]) * (w[1] - p[1]) - (q[1] - p[1]) * (w[0] - p[0])); }); if (r.length > 2) flat(s, TURF2, r, 0.062); }
    const plate = [13.04, -13.04], arcs = many(33, (k) => { const a0 = Math.atan2(14.24, 25.86), a1 = Math.atan2(-25.86, -14.24), w = a0 + ((a1 - a0) * k) / 32; return [plate[0] + 29.5 * cos(w), plate[1] + 29.5 * sin(w)]; }), g0 = 1.5, g1 = 25.6, notch = 2.6;
    for (const t of both) { flat(t, SAND, [[-0.9, 0.9], ...arcs], 0.075); flat(t, TURF, [[g0, -g0], [g1 - notch, -g0], [g1 - notch + 0.2, -g0 - notch], [g1, -g0 - notch], [g1, -g1 + notch], [g1 - 1, -g1 + 1], [g1 - notch, -g1], [g0 + notch, -g1], [g0 + notch, -g1 + notch - 0.2], [g0, -g1 + notch]], 0.095); flat(t, SAND, disc([0, 0], 4, t === s ? 28 : 10), 0.108); t.skin(SAND, [[2.75, 0.09], [1.6, 0.24], [0.9, 0.27]].map(([r, h]) => disc([12.72, -12.72], r, t === s ? 24 : 8).map((q) => P(...q, h)))); }
    // The white slab on the mound, the plate, the bases and the lines.
    const LINE = "paint #f4f3ee", draw = (a, b, w = 0.12, h = 0.12) => flat(s, LINE, K.strip(a, b, w), h); s.bar(LINE, P(12.82, -13.26, 0.3), P(13.26, -12.82, 0.3), 0.15, 0.06);
    flat(s, LINE, [[0, 0], [0.3, 0], [0.43, -0.2], [0.2, -0.43], [0, -0.3]], 0.13); draw([1.6, 0], [97.4, 0]); draw([0, -1.6], [0, -98]); for (const [u, v] of [[27.2, -0.2], [27.43, -27.43], [0.2, -27.2]]) s.bar(LINE, P(u - 0.19, v, 0.14), P(u + 0.19, v, 0.14), 0.38, 0.1);
    const r2 = Math.SQRT1_2, q2 = (a, b) => [r2 * (a + b), r2 * (b - a)]; for (const o of [-1, 1]) { const r = [q2(-0.6, o * 0.45), q2(1.2, o * 0.45), q2(1.2, o * 1.65), q2(-0.6, o * 1.65)]; r.forEach((p, i) => draw(p, r[(i + 1) % 4], 0.08)); draw(q2(-0.7, o * 0.6), q2(-2.6, o * 0.6), 0.08); }
    for (const [a, b, c] of [[[21, 4.6], [27.4, 4.6], [27.4, 3]], [[-4.6, -21], [-4.6, -27.4], [-3, -27.4]]]) { draw(a, b, 0.09, 0.075); draw(b, c, 0.09, 0.075); }
    // The fence: low and green near home plate, taller in the corners and beyond the outfield, with blank boards on it.
    FENCE.forEach((p, i) => {
      const q = FENCE[(i + 1) % FENCE.length], l = len(p, q), e = unit(minus(q, p)), far = i > 6 && i < 10, tall = far || [4, 5, 6, 10, 11].includes(i), h = far ? 2.4 : tall ? 2.2 : 1.2, hole = i === 0 ? 0.16 : i === 1 ? 0.12 : 0, X = (a, d, y) => P(p[0] + e[0] * a - e[1] * d, p[1] + e[1] * a + e[0] * d, y);
      // The shelters of the teams stand in its gaps.
      const spans = hole ? [[0, l * hole - 0.9], [l * hole + 0.9, l]] : i === 2 ? [[17, l]] : i === 15 ? [] : i === 16 ? [[5.7, l]] : [[0, l]];
      for (const [a, b] of spans) { for (const t of both) box(t, tall ? DEEP : GREEN, X, a, b, 0, 0.25, -0.1, h); s.bar(far ? YELLOW : "paint #2f6a59", X(a, 0.12, h + 0.04), X(b, 0.12, h + 0.04), 0.3, 0.08); if (!tall && i) { const c = near((b - a) / 5); for (let k = 0; k < c; k++) if ((k + i) % 3 === 1) box(s, [BLUE, WINE, "paint #6b7278"][k % 3], X, a + ((b - a) * (k + 0.05)) / c, a + ((b - a) * (k + 0.95)) / c, -0.05, 0, 0.25, 0.95); } }
      if (far) { const n = near(l / 6.2); for (let k = 0; k < n; k++) if ((k + i) % 3) box(s, BLANK[(k * 3 + i) % 10], X, (l * (k + 0.06)) / n, (l * (k + 0.94)) / n, -0.05, 0, 0.35, 1.75); for (let a = 1; a < l; a += 2.4) s.bar(DEEP, X(a, 0.4, -0.1), X(a, 0.4, h), 0.12); }
      if (!i) for (const a of [0.42, 0.68]) box(s, BLACK, X, l * a, l * a + 2.6, -0.06, 0, 0.2, 1);
      // A gate with four steps from the field to the lower seats.
      if (hole) { const c = l * hole; for (const o of [-0.95, 0.95]) s.bar(IRON, X(c + o, 0.1, 0), X(c + o, 0.1, 1.5), 0.1); for (let k = 0; k < 4; k++) box(s, STEP, X, c - 0.85, c + 0.85, 0.1 + k * 0.3, 1.4, -0.1, 0.17 * (k + 1)); const at = (d) => [p[0] + e[0] * c - e[1] * d, p[1] + e[1] * c + e[0] * d]; floor(2, [...at(-1), 0], [...at(1.4), 0.72]); }
    });
    for (const [u, v] of [[97.9, 0], [0, -98.6]]) { for (const t of both) t.bar(YELLOW, P(u, v, 0), P(u, v, 12), 0.28); for (let k = 0; k < 9; k++) s.bar(YELLOW, P(u, v, 3 + k), P(u + (v ? 0.8 : 0), v - (v ? 0 : 0.8), 3 + k), 0.04); }
    // The shelters, each with a blue edge, a bench and a rail, and a small pit for cameras beside it.
    for (const [b, a0, a1] of [[W, 25, 50], [N, 28, 44.8]]) {
      const { M } = b, wood = "wood #8a5f3c"; for (const t of both) { box(t, "paint #cfd3d6", M, a0, a1, -6.4, -3.44, 1.86, 2); box(t, BLUE, M, a0 - 0.1, a1 + 0.1, -6.55, -6.4, 1.6, 2.06); box(t, "wood #5d4130", M, a0, a1, -3.6, -3.44, -0.1, 1.9); for (const a of [a0, a1]) box(t, GREEN, M, a - 0.1, a + 0.1, -7.4, -3.44, -0.1, 1.95); box(t, "concrete #7a736a", M, a0, a1, -7, -3.5, -0.1, 0.03); }
      box(s, wood, M, a0 + 0.6, a1 - 0.6, -4.3, -3.75, 0.42, 0.5); box(s, wood, M, a0 + 0.6, a1 - 0.6, -3.75, -3.68, 0.5, 1); for (let a = a0 + 1; a < a1; a += 2.4) { s.bar(IRON, M(a, -4, 0), M(a, -4, 0.42), 0.08); s.bar(IRON, M(a, -6.3, 0), M(a, -6.3, 1.86), 0.09); } for (const h of [0.55, 1.05]) s.bar(GREEN, M(a0, -7, h), M(a1, -7, h), 0.09); for (let a = a0; a <= a1; a += 2) s.bar(GREEN, M(a, -7, 0), M(a, -7, 1.05), 0.08); for (let a = a0 + 3; a < a1; a += 5) s.bar(LAMP, M(a, -5, 1.82), M(a + 1.2, -5, 1.82), 0.14, 0.05);
      const [c0, c1] = b === W ? [a0 - 4.4, a0 - 0.6] : [a1 + 0.6, a1 + 4.4]; box(s, IRON, M, c0, c1, -7.1, -7, -0.1, 1); for (const x of [0.2, 0.55, 0.85]) s.bar("paint #e8e4dc", M(c0 + (c1 - c0) * x, -6.7, 0), M(c0 + (c1 - c0) * x, -6.7, 1.2), 0.3);
    }
    // The rolled cover by the left-field bend.
    for (const t of both) t.bar(WHITE, P(68.2, 4, 0.6), P(73.6, 0.8, 0.6), 1.05);
  }

  // ------------------------------------------------ The stands beyond the outfield, with their blank boards on steel frames.
  function outfield() {
    const EAST = along(...FAR.east), SOUTH = along(...FAR.south), FRAME = "metal #8f9496", DECK = 3.7;
    for (const [b, cuts, lamps, flip] of [[EAST, [12.6, 24.5, 35.4, 47.3, 58.9, 69.8], [22, 38], 0], [SOUTH, [10.9, 23, 35.4, 47.9, 60.3, 73.4], [38, 56], 1]]) {
      const { M, l } = b, spec = { d0: 0, h0: 5, deep: 0.8, rise: 0.42, n: 15 }, slant = (p, q) => (a) => p + ((q - p) * a) / l, seats = flip ? slant(4.2, 5.8) : slant(5.6, 4.2), edge = flip ? slant(7, 8.6) : slant(8.2, 7);
      b.lo = () => 0; b.hi = () => l; rows(b, { ...spec, aisles: cuts, seat: (a, d, k) => (chance(near(a * 2), k + 80) < 0.12 ? RED2 : RED), wide: 1.3, tread: PALE, ends: [0, 1] }); tread(b, spec, 1, b.lo, b.hi, [1.9, 1.9]); for (const which of [0, 1]) side(b, which, 0, 5, 0.8, 0.42, 15, () => 3.2, PALE);
      // The wide walk at its foot, its front wall, blank boards and three rows of seats that look over the fence.
      const wall = (t, m, d0, d1, h0, h1) => t.quad(m, M(0, d0(0), h0), M(l, d0(l), h0), M(l, d1(l), h1), M(0, d1(0), h1)), lip = (o) => (a) => o - edge(a), here = (d) => () => d;
      for (const t of both) { wall(t, PALE, lip(0.2), here(0), DECK, DECK); box(t, WINE, M, 0, l, -0.02, 0.2, DECK - 0.3, 5); wall(t, BLACK, lip(0.25), lip(0.25), -0.1, DECK - 0.5); wall(t, PALE, lip(0.2), lip(0.2), DECK - 0.5, DECK); t.quad(CON, M(l, 12, soil(b.at(l, 13)) - 1.5), M(0, 12, soil(b.at(0, 13)) - 1.5), M(0, 12, 11.3), M(l, 12, 11.3)); wall(t, PALE, here(11.9), here(12.02), 11.3, 11.3); }
      for (let k = 0; k < 14; k++) { const [a, c] = [(l * k) / 14, (l * (k + 1)) / 14], q = (x, h) => M(x, 0.15 - edge(x), h); s.quad(BLANK[(k * 7 + flip) % 10], q(a + 0.1, DECK - 0.75), q(c - 0.1, DECK - 0.75), q(c - 0.1, DECK + 0.15), q(a + 0.1, DECK + 0.15)); railing(s, IRON, M(a, 0.3 - edge(a), DECK), M(c, 0.3 - edge(c), DECK), 1, 2); } light.bar(WINE, M(0, 0.2 - edge(0), DECK - 0.2), M(l, 0.2 - edge(l), DECK - 0.2), 0.2, 1);
      for (let a = flip ? 1.2 : 26.4; a + 5 < l - 0.5; a += 6.1) for (let r = 0; r < 3; r++) for (let j = 0; j < 9; j++) { const x = a + j * 0.54, d = 0.8 - edge(x) + r * 0.62, y = DECK + 0.42; box(s, chance(x, r) < 0.12 ? WINE2 : WINE, M, x, x + 0.47, d, d + 0.4, y - 0.08, y); s.quad(WINE, M(x, d + 0.4, y), M(x + 0.47, d + 0.4, y), M(x + 0.45, d + 0.5, y + 0.44), M(x + 0.02, d + 0.5, y + 0.44)); s.quad(WINE2, M(x + 0.47, d + 0.44, y), M(x, d + 0.44, y), M(x + 0.02, d + 0.54, y + 0.44), M(x + 0.45, d + 0.54, y + 0.44)); }
      if (!flip) { // The green lane where pitchers warm up, behind a rail.
        for (const t of both) t.quad("lawn #2f6b52", M(1.2, -7.6, DECK + 0.03), M(25, -7.3, DECK + 0.03), M(25, -4.9, DECK + 0.03), M(1.2, -4.9, DECK + 0.03)); s.skin(SAND, [[1.3, DECK + 0.03], [0.6, DECK + 0.2]].map(([r, h]) => many(12, (i) => M(4 + r * cos((i / 6) * PI), -6.2 + 0.8 * r * sin((i / 6) * PI), h)))); box(s, WHITE, M, 22, 22.45, -6.45, -6, DECK + 0.03, DECK + 0.07); railing(s, GREEN, M(1.2, -4.8, DECK), M(25, -4.8, DECK), 1, 2); }
      floor(2, [...b.at(1.5, -1.8), DECK], [...b.at(l - 1.5, -1.8), DECK]); floor(2, [...b.at(1.5, 1.8 - seats(1.5)), DECK], [...b.at(l - 1.5, 1.8 - seats(l)), DECK]); stop(b, flip ? 0.5 : 4, -seats(0) - 1.55, DECK + 1.2, l - 0.5, -seats(l) - 1.55, DECK + 1.2);
      for (const a of [-1.75, l + 1.75]) stop(b, a, 1.9, 6.2, a, 10.2, 12.4); { const a = flip ? l + 1.75 : -1.75; stop(b, a, -7, DECK + 1.2, a, 1, DECK + 1.2); }
      // A small pair of red stairs at the foot of every aisle.
      for (const a of cuts) {
        box(s, RED2, M, a - 0.75, a + 0.75, -1.15, -0.02, DECK, 4.9); box(s, STEP, M, a - 0.75, a + 0.75, -1.15, 0.25, 4.9, 5.02); box(light, RED2, M, a - 1.8, a + 1.8, -1.15, 0, DECK, 4.6); for (const h of [0.5, 0.95]) s.bar(WHITE, M(a - 0.75, -1.1, 5 + h), M(a + 0.75, -1.1, 5 + h), 0.05);
        for (const q of [-1, 1]) { for (let k = 0; k < 6; k++) { const x = a + q * (0.75 + k * 0.36); box(s, k % 2 ? RED2 : WINE, M, x, x + q * 0.36, -1.15, -0.02, DECK, 5 - (k + 1) * 0.186); } const e = a + q * 2.9; for (const h of [0.5, 0.95]) s.bar(WHITE, M(a + q * 0.75, -1.1, 5 + h), M(e, -1.1, DECK + h), 0.05); s.bar(WHITE, M(e, -1.1, DECK), M(e, -1.1, DECK + 0.95), 0.06); s.bar(WHITE, M(a + q * 0.75, -1.1, 5), M(a + q * 0.75, -1.1, 5.95), 0.06); floor(2, [...b.at(a + q * 4.4, -1.3), DECK], [...b.at(a + q * 0.8, -1.3), 5], [...b.at(a, -1.3), 5]); }
      }
      // Three rows of blank panels, a walk below them, and a deep steel frame behind that stands on the ground.
      const base = 12.9, top = 24, D = 12.3, cols = 12, big = l * 0.1, w = (l - big) / cols, start = flip ? big : 0, a0 = flip ? 0 : l - big; box(s, IRON, M, 0, l, D - 0.1, D + 1.1, base - 0.35, base - 0.25); railing(s, IRON, M(0, D - 0.1, base - 0.25), M(l, D - 0.1, base - 0.25), 0.9, 3);
      for (let r = 0; r < 3; r++) for (let k = 0; k < cols; k++) { const a = start + k * w, [h0, h1] = [r, r + 1].map((x) => base + (x * (top - base)) / 3), m = BLANK[(k * 7 + r * 3 + flip * 2) % 10]; box(s, m, M, a + 0.07, a + w - 0.07, D + 0.2, D + 0.4, h0 + 0.07, h1 - 0.07); if (k % 2 === 0) box(light, m, M, a, a + 2 * w, D + 0.2, D + 0.4, h0, h1); }
      for (const t of both) { box(t, WHITE, M, a0 + 0.07, a0 + big - 0.07, D + 0.2, D + 0.4, base, base + 7.3); box(t, "paint #4d7a4c", M, a0 + 0.07, a0 + big - 0.07, D + 0.2, D + 0.4, base + 7.45, top); }
      for (let k = 0; k <= 14; k++) { const a = 0.2 + ((l - 0.4) * k) / 14, c = 0.2 + ((l - 0.4) * (k + 1)) / 14, G = soil(b.at(a, D + 4)) - 0.4; s.bar(FRAME, M(a, D + 0.65, 11), M(a, D + 0.65, top + 0.2), 0.28); s.bar(FRAME, M(a, D + 3.4, G), M(a, D + 3.4, top - 1), 0.28); s.bar(FRAME, M(a, D + 0.65, top), M(a, D + 3.4, top - 1), 0.14); if (k % 2 === 0) { light.bar(FRAME, M(a, D + 3.4, G), M(a, D + 3.4, top - 1), 0.4); light.bar(FRAME, M(a, D + 0.6, top - 1), M(a, D + 3.4, top - 1), 0.3); }
        for (let j = 0; j < 7; j++) { const h = 3.6 + j * 3; if (h > 11) s.bar(FRAME, M(a, D + 0.65, h), M(a, D + 3.4, h), 0.14); if (h > 9 && h < top - 3) s.bar(FRAME, M(a, D + (j % 2 ? 0.65 : 3.4), max(11, h)), M(a, D + (j % 2 ? 3.4 : 0.65), h + 3), 0.12); if (k < 14) { s.bar("metal #9da2a4", M(a, D + 3.4, h), M(c, D + 3.4, h), 0.16); s.bar("metal #9da2a4", M((k + j) % 2 ? a : c, D + 3.4, h), M((k + j) % 2 ? c : a, D + 3.4, min(top - 1, h + 3)), 0.1); } }
        s.bar(CON, M(a, 1.5, 4.9), M(a, 11.6, 10.4), 0.35, 0.6); }
      for (const a of lamps) for (const t of both) { t.bar(FRAME, M(a, D + 1, top - 2), M(a, D + 1, top + 3.2), 0.24); K.floods(t, M(a, D + 0.8, top + 3.3), way(b.e), way([-b.n[0], -b.n[1]]), 3.4, 1, t === s); }
      // Low closed rooms and doors under the seats, on the street side.
      for (let k = 0; k < 9; k++) if (k % 3 !== 1) { const a = (l * (k + 0.5)) / 9, G = soil(b.at(a, 13)); box(s, k % 2 ? "concrete #b9b2a6" : WINE, M, a - 3.6, a + 3.6, 12, 12.25, G - 0.6, G + 3.4); box(s, STEEL, M, a - 1.4, a + 1.4, 12.25, 12.32, G, G + 2.6); }
    }
  }

  // ------------------------------------------------ The scoreboard on its two lattice towers, dark and blank, and the deck in front of it. Here `d` counts backward from the board.
  function board() {
    const b = along([108, -76.4], [79, -105.6]), { l, M } = b, LAT = "metal #41474d", c = l / 2, FRONT = [[104.6, -71.9], [75.6, -102.4]];
    for (const t of both) { flat(t, PALE, [[104.3, -71.6], [111, -74], [122, -75.4], [78.6, -117.9], [77.3, -109.6], [75.4, -102.2]], 3.7); t.bar(CON, P(...FRONT[0], 3.5), P(...FRONT[1], 3.5), 0.4, 0.6); t.bar(CON, P(122, -75.6, 2.4), P(78.7, -118, 2.4), 0.4, 4); } for (let k = 0; k < 7; k++) s.bar(BLACK, P(...lerp(...FRONT, (k + 0.12) / 7), 2.8), P(...lerp(...FRONT, (k + 0.88) / 7), 2.8), 0.3, 0.8); railing(s, IRON, P(...FRONT[0], 3.8), P(...FRONT[1], 3.8), 1.05, 2.2); railing(s, IRON, P(121.8, -75.8, 4.4), P(78.9, -117.8, 4.4), 1, 2.4);
    for (let k = 0; k < 4; k++) floor(2, [...b.at(-3, 0.1 + k * 2.1), 3.7], [...b.at(l + 3, 0.1 + k * 2.1), 3.7]); stop(b, 1.6, -3.7, 5, l - 1.6, -3.7, 5); for (const [p, q] of [[[107.8, -71.5], [105.6, -77]], [[80.4, -103], [75, -106]]]) floor(2, [...p, 3.7], [...q, 3.7]); stop(b, -10, 8.3, 7.4, l + 5, 8.3, 7.4);
    for (const a of [3, 6.4, 9.8, l - 9.8, l - 6.4, l - 3]) { K.pipe(s, WINE, M, a, -2.6, 0.3, 3.7, 4.5, 8); s.bar(IRON, M(a, -2.6, 4.5), M(a, -2.6, 8.4), 0.1); s.bar(LAMP, M(a, -2.6, 8.4), M(a, -2.6, 8.7), 0.24); }
    // The towers.
    for (const [a, o] of [[-1.1, -1.4], [l + 1.1, 1.4]]) {
      const X = (i, j, h) => M(a + i * 1.35, 0.6 + j * 1.35, h), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const t of both) { box(t, WHITE, M, a - 1.9, a + 1.9, -1.3, 2.5, 3.2, 5.2); box(t, WHITE, M, a - 1.42, a + 1.42, -0.84, -0.76, 32, 38); box(t, WHITE, M, a + o - 0.04, a + o + 0.04, -0.78, 1.98, 32, 38); box(t, LAT, M, a - 2.2, a + 2.2, -1.3, 2.5, 38.9, 39.1); K.floods(t, M(a, -1.4, 39.8), way(b.e), way([-b.n[0], -b.n[1]]), 4.2, 2, t === s); for (const p of q) t.bar(LAT, X(...p, 5), X(...p, 39), 0.3); }
      for (let k = 0; k < 15; k++) { const h = 5 + k * 2.27; q.forEach((p, n) => { const z = q[(n + 1) % 4]; s.bar(LAT, X(...p, h), X(...z, h), 0.14); s.bar(LAT, X(...(k % 2 ? p : z), h), X(...(k % 2 ? z : p), h + 2.27), 0.12); }); } railing(s, LAT, M(a - 2.2, 2.4, 39.1), M(a + 2.2, 2.4, 39.1), 1, 1.5);
    }
    // The board itself: the dark screen, a white strip above, a pale slatted one below and three blank panels on each side.
    const [x0, x1] = [0.6, l - 0.6]; for (const t of both) { box(t, WINE, M, x0, x1, -0.6, 0.2, 13, 31.6); box(t, "glass #14171b", M, x0 + 4.7, x1 - 4.7, -0.72, -0.6, 16.4, 27.6); box(t, WHITE, M, x0 + 4.6, x1 - 4.6, -0.74, -0.6, 28.3, 30.8); box(t, "paint #cfc9c0", M, x0 + 0.3, x1 - 0.3, -0.7, -0.6, 13.3, 14.4); for (const [p, q] of [[x0 + 0.35, x0 + 4.2], [x1 - 4.2, x1 - 0.35]]) ["paint #4a86b5", WHITE, "paint #3f7a46"].forEach((m, k) => box(t, m, M, p, q, -0.72, -0.6, 15 + k * 5.35, 20.1 + k * 5.35)); }
    for (const h of [15.6, 28, 31.2]) s.bar(RED, M(x0, -0.72, h), M(x1, -0.72, h), 0.16); for (let k = 0; k < 11; k++) if (k < 4 || k > 6) { const a = x0 + 5.5 + ((x1 - x0 - 11) * k) / 10; s.bar("lamp #ffe7a8", M(a - 0.15, -0.78, 29.5), M(a + 0.15, -0.78, 29.5), 0.05, 0.3); }
    // Its back: rows of cabinets in a lattice.
    for (let k = 0; k <= 8; k++) { const h = 13.4 + k * 2.2; for (const t of k % 2 ? [s] : both) t.bar(LAT, M(x0, 2.1, h), M(x1, 2.1, h), 0.18); if (k < 8) box(s, "metal #5a6066", M, x0 + 0.4, x1 - 0.4, 0.2, 0.75, h + 0.25, h + 1.95); s.bar(IRON, M(x0, 1.3, h), M(x1, 1.3, h), 0.9, 0.05); } for (let k = 0; k <= 16; k++) { const w = (x1 - x0) / 16, a = x0 + w * k; s.bar(LAT, M(a, 2.1, 13), M(a, 2.1, 31.4), 0.16); if (k < 16) for (let j = 0; j < 4; j++) { const h = 13.4 + j * 4.4; s.bar(LAT, M((k + j) % 2 ? a : a + w, 2.1, h), M((k + j) % 2 ? a + w : a, 2.1, h + 4.4), 0.1); } }
    for (const d of [-0.4, 2.1]) { for (const h of [11.2, 13]) for (const t of both) t.bar(LAT, M(0, d, h), M(l, d, h), 0.3); for (let k = 0; k < 18; k++) s.bar(LAT, M((l * k) / 18, d, k % 2 ? 13 : 11.2), M((l * (k + 1)) / 18, d, k % 2 ? 11.2 : 13), 0.13); }
    // The arched truss on top, with a blank white shield in its middle, and the dark curtain below.
    const bow = (k) => M(c - 13 + (26 * k) / 14, 0.4, 31.6 + 6.2 * max(0, sin((PI * k) / 14)) ** 0.8); for (let k = 0; k < 14; k++) for (const t of both) t.bar(LAT, bow(k), bow(k + 1), 0.24); for (let k = 1; k < 14; k++) { const foot = M(c - 13 + (26 * k) / 14, 0.4, 31.6); s.bar(LAT, foot, bow(k), 0.13); s.bar(LAT, foot, bow(k < 7 ? k + 1 : k - 1), 0.1); }
    const shield = (d) => [M(c - 3.6, d, 32.6), M(c + 3.6, d, 32.6), M(c + 5.2, d, 38.6), M(c - 5.2, d, 38.6)], [p, q] = [shield(-0.5), shield(0.1)]; for (const t of both) { t.quad(WHITE, ...p); t.quad("metal #8a8f93", ...[...q].reverse()); for (let k = 0; k < 4; k++) t.quad("metal #8a8f93", p[(k + 1) % 4], p[k], q[k], q[(k + 1) % 4]); box(t, "dull #2c2a2b", M, c - 10.5, c + 10.5, 0.1, 0.25, 4.4, 11.2); for (const [a, e] of [[1.6, 7.8], [l - 7.8, l - 1.6]]) box(t, WINE, M, a, e, 2.6, 2.9, 3.7, 6.6); } for (let k = 0; k <= 14; k++) s.bar("dull #383536", M(c - 10.5 + k * 1.5, 0, 4.4), M(c - 10.5 + k * 1.5, 0, 11.2), 0.12); box(s, "metal #5a6066", M, c - 16, c - 13, 0.5, 2.4, 3.7, 6.2);
  }

  // ------------------------------------------------ The two ends of the roofed stand, with the steel that carries the roof and a bridge to the outfield.
  function ends() {
    for (const [foot, tips] of [[[-14, -98.5, 11.6], [[-15.8, -99.3, 13.2], [-30, -101, 13.4]]], [[-24, -100, 11.6], [[-17, -84, 15], [-40, -102, 12]]], [[95, 16, 11.6], [[94.2, 12.2, 15.4], [97.5, 20, 14.4]]], [[97, 25, 11.6], [[82, 15.5, 16.5], [102, 28, 11.6]]]]) for (const e of tips) for (const t of both) t.bar(STEEL, P(...foot), P(...e), 0.38);
    // The block under each end of the upper deck, closed on all sides below, with mesh between its columns above.
    for (const [r, h0] of [[[[-8.6, -97], [-14, -101.5], [-49, -101], [-49, -62], [-40, -62], [-36, -72], [-24, -84]], -2], [[[95.5, 9.5], [99, 13], [98.5, 28], [74, 50], [64, 50], [68.5, 40], [82, 26]], -1]]) {
      const ring = K.ccw(r), ceiling = K.shape(); flat(ceiling, BLOCK, r, 11.7); for (const [m, p] of ceiling.sets) for (let i = 0; i < p.length; i += 9) s.tri(m, p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6)); for (const t of both) { flat(t, PALE, r, HALL - 0.03); flat(t, PALE, r, 12.4); }
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], n = near(len(p, q) / 6); for (const t of both) { t.quad(BLOCK, P(...p, h0), P(...q, h0), P(...q, 6.6), P(...p, 6.6)); t.bar(PALE, P(...p, 6.9), P(...q, 6.9), 0.5, 0.55); t.bar(PALE, P(...p, 12), P(...q, 12), 0.4, 0.7); } if (n > 1) for (let k = 0; k <= n; k++) { const [c, e] = [lerp(p, q, k / n), lerp(p, q, (k + 1) / n)]; s.bar(CON, P(...c, h0), P(...c, 11.6), 0.55); if (k < n) for (let j = 0; j < 8; j++) s.bar("metal #4a4744", P(...lerp(c, e, 0.08), 8.2 + j * 0.4), P(...lerp(c, e, 0.92), 8.2 + j * 0.4), 0.03, 0.14); } railing(s, IRON, P(...p, 7.2), P(...q, 7.2), 1.05, 2); railing(s, WHITE, P(...p, 12.4), P(...q, 12.4), 1.05, 2); });
    }
    for (const t of both) { t.quad(PALE, P(75.7, 4.9, 2.27), P(78.5, 3.75, 2.27), P(78.5, 5.7, 2.27), P(77, 6.2, 2.27)); LINK.slice(2).forEach((q, i) => { const p = i ? LINK[2] : [78.5, 4.75, 2.27]; t.bar(PALE, P(p[0], i ? 4.9 : 4.75, p[2] - 0.15), P(q[0], 4.75, q[2] - 0.15), 1.9, 0.3); railing(s, IRON, P(p[0], 3.85, p[2]), P(q[0], 3.85, q[2]), 1.05, 2); }); } railing(s, IRON, P(97, 5.7, 3.62), P(105, 5.65, 3.7), 1.05, 2);
    for (const [a, c] of [[[-7.5, -94], [-3.5, -107.5]]]) { for (const t of both) t.bar(PALE, P(...a, 3.55), P(...c, 3.55), 3, 0.3); const e = unit(minus(c, a)); for (const k of [-1.5, 1.5]) railing(s, IRON, P(a[0] - e[1] * k, a[1] + e[0] * k, 3.7), P(c[0] - e[1] * k, c[1] + e[0] * k, 3.7), 1.05, 2); }
    // Service yards beside the poles, and the walls that close them toward the street.
    for (const r of [[[90, 9], [98, 1], [106, 7], [117.6, 7.6], [98.5, 30], [96, 12]], [[-5, -91], [-0.5, -98.3], [-8, -107], [-9, -118], [-49, -101], [-14, -100]]]) for (const t of both) flat(t, "concrete #9a9388", r, 0.02);
    for (const [p, q] of [[[-49, -101], [-9, -118.8]], [[118.3, 6.8], [98.8, 29]]]) { const n = near(len(p, q) / 5); for (const t of both) t.bar("concrete #b3aca0", P(...p, 2.2), P(...q, 2.2), 0.45, 7.6); for (let k = 0; k <= n; k++) s.bar(CON, P(...lerp(p, q, k / n), -1.6), P(...lerp(p, q, k / n), 6.2), 0.6); }
  }

  // ------------------------------------------------ Outside: the paved corner, lawns, lamps, trees, the ramps and the car park.
  function outside() {
    const GRAYP = "stone #77757a", BAND = "stone #b7a99b", O = [-23.5, 26.9], turn = (r, deg) => { const a = (deg * PI) / 180; return [O[0] + r * cos(a), O[1] + r * sin(a)]; };
    for (const t of both) { paved(t, GRAYP, [[-58, 14], [-67, 14], [-68.5, 46], [-68, 60], [-61, 66.3], [-46, 67.2], [-12, 66], [-12, 57], [-24, 56.5], [-32, 56.5], [-51, 42]], 0.05); for (const r of [[[-50, -100], [-57.5, -103], [-64, -103], [-66.8, 14], [-49.8, 14]], [[-12, 52], [-12, 66], [84, 63.5], [108, 40], [104, 30], [76, 50]], [[-9, -119], [-50, -101.5], [-58, -103], [-57, -113], [30, -119.8], [77, -121.6], [77, -121]]]) paved(t, "concrete #b0a99d", r, 0.04); }
    for (let k = 0; k < 14; k++) paved(s, BAND, [turn(41.4, 118 + (k * 34) / 14), turn(42.5, 118 + (k * 34) / 14), turn(42.5, 118 + ((k + 1) * 34) / 14), turn(41.4, 118 + ((k + 1) * 34) / 14)], 0.075); for (const a of [120, 150]) paved(s, BAND, K.strip(turn(38, a), turn(47, a), 1.1), 0.08);
    // Lawns with low hedges beside the steps, and a railing around them.
    const c = HOME.l / 2, E = (a, d) => HOME.at(c + a, d); for (const e of [-1, 1]) { const r = [E(e * 10.2, 44), E(e * 10.2, 49.8), E(e * 16.5, 47.4), E(e * 20.5, 42.6), E(e * 16, 42.6)]; for (const t of both) paved(t, "lawn #5b8a3c", r, 0.16); for (let k = 0; k < 11; k++) { const x = k / 11, p = x < 0.5 ? lerp(r[1], r[2], x * 2) : lerp(r[2], r[3], x * 2 - 1); s.skin("planting #5d7f35", [[0.55, 0], [0.62, 0.3], [0.25, 0.55]].map(([q, h]) => disc(p, q * (0.8 + chance(k, e) * 0.5), 6).map((z) => on(z, h)))); } for (const [p, q] of [[r[0], r[4]], [r[4], r[3]]]) railing(s, IRON, on(p, 0.9), on(q, 0.2), 1, 1.6); }
    const lamp = (p, high = 6.5) => { s.bar(IRON, on(p, -0.2), on(p, high), 0.13); for (const [m, r0, h0, r1, h1] of [["lamp #fff3d6", 0.12, high, 0.32, high + 0.45], [IRON, 0.36, high + 0.45, 0.05, high + 0.6]]) s.skin(m, [[r0, h0], [r1, h1]].map(([r, h]) => disc(p, r, 8).map((z) => on(z, h)))); };
    for (const p of [[-66.5, 30], [-66.8, 50], [-44, 66], [-24, 65.6], [-65.5, 6], [-64.5, -22], [-63.8, -50], [-63, -78], [8, 65], [38, 64], [66, 63]]) lamp(p);
    const bed = (p) => { const r = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [p[0] + a, p[1] + b]); r.forEach((a, i) => s.bar(BAND, on(a, 0.07), on(r[(i + 1) % 4], 0.07), 0.24, 0.12)); paved(s, "plain #5a4836", r, 0.09); for (let k = 0; k < 6; k++) s.skin("planting #55782f", [[0.4, 0.05], [0.2, 0.6]].map(([q, h]) => disc([p[0] + 0.55 * cos(k), p[1] + 0.55 * sin(k)], q, 6).map((z) => on(z, h)))); };
    /** A slender young tree with a few open tufts of leaves. */
    const young = (p, high) => { bed(p); for (const t of both) t.bar("dull #6e5a45", on(p, 0), on(p, high * 0.6), 0.14); for (let k = 0; k < 7; k++) { const w = k * 0.9 + p[0], q = [p[0] + 1.1 * cos(w), p[1] + 1.1 * sin(w)], h = high * (0.62 + 0.055 * k); s.bar("dull #6e5a45", on(p, high * 0.5), on(q, h), 0.05); s.skin("planting #5f8a3a", [[0.15, -0.3], [0.62, -0.1], [0.5, 0.15], [0.1, 0.35]].map(([r, o]) => disc(q, r, 7).map((z) => on(z, h + o))), { base: true }); } light.skin("planting #5f8a3a", [[0.5, high * 0.55], [1.7, high * 0.75], [0.4, high]].map(([r, h]) => disc(p, r, 5).map((z) => on(z, h))), { base: true }); };
    for (const [u, v, h] of [[-36, 64.2, 4.4], [-64.2, 22, 4.8], [-63.6, -4, 5], [-62.8, -34, 4.6], [-62, -64, 5.2], [-6, 63.2, 4.6], [24, 62.8, 5], [52, 62, 4.8]]) young([u, v], h);
    // The date palm at the corner of the entrance.
    { const p = [-24, 62.5], g = soil(p), top = 8.2, LEAF = ["planting #4f7338", "planting #648a42"]; bed(p); s.skin("dull #6f5d49", [[0.42, 0], [0.3, 1], [0.27, 6.8], [0.45, 7.9], [0.3, 8.3]].map(([r, h]) => disc(p, r, 9).map((z) => P(...z, g + h)))); light.bar("dull #6f5d49", P(...p, g), P(...p, g + 8), 0.5); for (let k = 0; k < 34; k++) { const w = k * 2.4, up = 1.9 - (k / 34) * 2.6, at = (t, o = 0) => P(p[0] + cos(w) * 3.7 * t - sin(w) * o, p[1] + sin(w) * 3.7 * t + cos(w) * o, g + top + up * 1.5 * t - 3.1 * t * t + (k % 2) * 0.1 - abs(o) * 0.3); for (let j = 0; j < 4; j++) { const [r, q] = [j, j + 1].map((i) => 0.42 * sin(PI * (0.2 + 0.7 * (i / 4)))); for (const x of [1, -1]) twice(s, LEAF[k % 3 ? 0 : 1], at(j / 4), at((j + 1) / 4), at((j + 1) / 4, x * q), at(j / 4, x * r)); } } light.skin(LEAF[0], [[2.4, 7], [3, 8.4], [0.6, 10]].map(([r, h]) => disc(p, r, 6).map((z) => P(...z, g + h))), { base: true }); }
    // The ramps at the northeast corner, back and forth between low walls, up to the hall.
    const ramp = [[[84, 55], [104, 45]], [[106.4, 48.4], [86, 58.8]], [[88.2, 62.2], [108, 52]]], lift = [[7.1, 5.6], [5.6, 4.2], [4.2, 2.9]]; ramp.forEach(([p, q], k) => { const [h0, h1] = lift[k], e = unit(minus(q, p)); for (const t of both) { t.bar(PALE, P(...p, h0), P(...q, h1), 2.7, 0.35); for (const o of [-1.3, 1.3]) t.bar("concrete #b9b2a6", P(p[0] - e[1] * o, p[1] + e[0] * o, h0 + 0.5), P(q[0] - e[1] * o, q[1] + e[0] * o, h1 + 0.5), 0.16, 1); } for (const x of [0.05, 0.35, 0.65, 0.95]) { const d = lerp(p, q, x), h = h0 + (h1 - h0) * x; s.bar(CON, P(...d, min(h - 0.3, soil(d) - 0.4)), P(...d, h), 0.6); } if (k < 2) { const w = lerp(q, ramp[k + 1][0], 0.5); for (const t of both) t.skin(PALE, [h1 - 0.18, h1 + 0.17].map((h) => disc(w, 3.4, t === s ? 16 : 7).map((z) => P(...z, h))), { base: true }); } });
    // The big car park of pale concrete slabs to the east, with worn lanes, lines, a low wall and a few plain cars.
    for (const t of both) paved(t, "concrete #a69f94", [[126.5, 8], [190, 4], [186.5, -106], [127.5, -104], [125, -78]], 0.05); for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { const u = 131 + k * 14.5, v = -1 - j * 25.5; paved(s, j % 2 ? "concrete #b9b2a6" : "concrete #b3aca0", [[u, v], [u + 10, v - 0.5], [u + 10, v - 23], [u, v - 22.5]], 0.065); for (let i = 0; i < 9; i++) paved(s, "paint #dedad0", K.strip([u + 0.3, v - 0.4 - i * 2.75], [u + 9.7, v - 0.7 - i * 2.75], 0.1), 0.08); if (chance(k, j) > 0.35) for (const i of new Set([whole(chance(k, j + 5) * 8), whole(chance(k + 3, j) * 8)])) { const p = f.flat([u + 2.6, v - 1.9 - i * 2.75]), q = f.flat([u + 3.6, v - 1.95 - i * 2.75]); K.car(s, p, minus(q, p), ["paint #eceae4", "paint #c9ccce", "paint #35393d", "paint #a5342d", "paint #35557c"][(k * 3 + j + i) % 5]); } }
    for (const p of [[126.8, -20], [127.5, -60], [158, -14], [158, -64], [186, -40]]) lamp(p, 8.5); for (let k = 0; k < 9; k++) s.bar(CON, on([188.4 - k * 0.35, 4 - k * 12], 0.4), on([188.1 - k * 0.35, -7.6 - k * 12], 0.4), 0.3, 1.2);
    // Behind the scoreboard: a paved yard, a wall along the street and three low rooms.
    for (const t of both) paved(t, "concrete #b1aa9e", [[122.3, -76], [126, -80], [127.5, -104], [120, -122], [80, -120.5], [79, -118.4]], 0.05);
    for (const [p, q] of [[[80, -121], [121, -123]], [[121, -123], [128.5, -105]]]) for (let k = 0; k < 6; k++) for (const t of both) t.bar("concrete #c5beb2", on(lerp(p, q, k / 6), 1.2), on(lerp(p, q, (k + 1) / 6), 1.2), 0.3, 2.8);
    for (const [u, v, a, b, h] of [[90, -118.6, 9, 3.4, 3.4], [108, -119.6, 10, 3.2, 3], [121.5, -100, 3.4, 9, 3.2]]) { const g = soil([u, v]), e = v + b / 2; for (const t of both) { box(t, "concrete #d3ccc0", P, u - a / 2, u + a / 2, v - b / 2, e, g - 1, g + h); box(t, PALE, P, u - a / 2 - 0.3, u + a / 2 + 0.3, v - b / 2 - 0.3, e + 0.3, g + h, g + h + 0.2); } box(s, BLACK, P, u - 0.6, u + 0.4, e, e + 0.06, g, g + 2.2); if (a > 5) box(s, WINE, P, u + 1, u + a / 2 - 0.5, e, e + 0.05, g + 0.6, g + 2.4); }
  }
}
