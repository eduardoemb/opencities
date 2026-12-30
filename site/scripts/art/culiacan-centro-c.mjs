// La Lonja, the office building on the north side of the Plazuela Obregón in Culiacán, for culiacan.mjs.
// The outline is from OpenStreetMap (ODbL). Everything else is measured or read in photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), at https://www.sinaloa360.com/avenida-alvaro-obregon/, https://www.sinaloa360.com/plaza-alvaro-obregon/ and https://www.sinaloa360.com/catedral-de-culiacan/. The panoramas of the site's virtual tour show no license, so nothing here comes from them.
// Signs, the billboard and the shop windows are blank. Lettering, logos and graffiti are left out. Keep them so.
const { PI, cos, sin, min, max, floor, hypot, round: near } = Math;
/** The southwest corner. u runs along the front on the plazuela, to the east, and v to the north, into the building. */
const SPOT = [24.8097041, -107.3946151], TURN = 10.8, L = 79, D = 13.8;
/** The level that heights count from. The map's ground rises 0.8 m toward the middle of the building, which the photos don't show, so this lies between. */
const BASE = 39.08;
const STONE = "stone #aba8a1", STONES = ["stone #aba8a1", "stone #a39f98", "stone #b3b0a8", "stone #a9a298"], UNDER = "concrete #a9a49a", OCHRE = "paint #d0943a", TOPS = "concrete #dcd8cd", RED = "paint #b23a40", CLOTH = ["paint #c5232f", "paint #b81f2b"], POST = "paint #c0a75c", WHITE = "paint #d9d5cb", BAY = "paint #cbc6bb", PINK = "stone #cbb5a6", ROOF = "concrete #dedbd2", STEEL = "metal #6b7073", IRON = "metal #2b2e30", CREAM = "paint #ddd2b8", BLANK = "paint #dfe1df";
const BLUE = ["glass #6cb6ea", "glass #5aa8e2", "glass #82c4f0"], SEA = ["glass #7d9ea4", "glass #6d8f97", "glass #86a7ab"], DARK = ["glass #36474a", "glass #2f3f43", "glass #41544f", "glass #4d5f5c"], AIR = ["glass #9fbccb", "glass #8fb0c2", "glass #a9c3cf"], PALE = ["glass #a9b6bb", "glass #98a7ae", "glass #7e93a6"], SHOP = ["glass #2f3437", "glass #3c4243", "glass #4a4642"], LAMP = "lamp #ffe6b4";
const TILE = ["stone #c9baa6", "stone #c2b29d", "stone #cfc1ae"], BRICK = "stone #b9796a", CURB = "stone #a3937d";
/** Floors of the ribbon of balconies: from, to. Then the roof. */
const BANDS = [[3.7, 4.62], [6.5, 7.44], [9.29, 10.2]], EAVES = [12.5, 12.95], TOP = 14, SOFFIT = 3.45, W1 = 5.6, POLE = 8.9, E0 = 70.7, E1 = 71.7, BAYS = [8.2, 64], BAYW = 5.3, OUT = 16.9;
const hash = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 7.3) * 43758.5453; return v - floor(v); }, pick = (list, i, j = 0) => list[floor(hash(i, j) * list.length)], many = (n, f) => Array.from({ length: n }, (_, k) => f(k));

export function lonja(K) {
  const s = K.shape(), light = K.shape(), f = K.turned(SPOT, TURN), P = (u, v, h) => { const [x, y] = f.flat([u, v]); return [x, BASE + h, -y]; };
  // ---- tools
  /** A rectangle on a wall that looks south, north, west or east. `w` is the wall's line, `a` runs along u or v, whichever way. */
  const face = (t, m, side, w, a0, a1, h0, h1) => { const [p, q] = side === "s" || side === "e" ? [a0, a1] : [a1, a0], at = side === "s" || side === "n" ? (a, h) => P(a, w, h) : (a, h) => P(w, a, h); t.quad(m, at(p, h0), at(q, h0), at(q, h1), at(p, h1)); };
  const flat = (t, m, u0, v0, u1, v1, h, up = true) => { const q = [P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h)]; t.quad(m, ...(up ? q : q.reverse())); };
  /** A box with only the faces that can be seen: s n w e, t for its top and b for its underside. */
  const box = (t, m, u0, v0, u1, v1, h0, h1, sides = "snwet") => { for (const c of sides) c === "s" ? face(t, m, "s", v0, u0, u1, h0, h1) : c === "n" ? face(t, m, "n", v1, u0, u1, h0, h1) : c === "w" ? face(t, m, "w", u0, v0, v1, h0, h1) : c === "e" ? face(t, m, "e", u1, v0, v1, h0, h1) : flat(t, m, u0, v0, u1, v1, c === "t" ? h1 : h0, c === "t"); };
  /** Where the inside of a wall lies: `d` meters behind its line. */
  const back = (side, w, d) => (side === "s" || side === "w" ? w + d : w - d);
  /** A window set back into a wall, with its four reveals, a frame and bars. */
  const window = (side, w, a0, a1, h0, h1, { deep = 0.18, glass = DARK[0], reveal = STONE, frame = IRON, bars = 0, rows = [] } = {}) => {
    const b = back(side, w, deep), lon = side === "s" || side === "n", [lo, hi] = [min(w, b), max(w, b)], X = (a) => (lon ? [a, lo, a, hi] : [lo, a, hi, a]);
    face(s, glass, side, b, a0, a1, h0, h1);
    const l = X(a0), r = X(a1); face(s, reveal, lon ? "e" : "n", a0, l[lon ? 1 : 0], l[lon ? 3 : 2], h0, h1); face(s, reveal, lon ? "w" : "s", a1, r[lon ? 1 : 0], r[lon ? 3 : 2], h0, h1);
    flat(s, reveal, lon ? a0 : lo, lon ? lo : a0, lon ? a1 : hi, lon ? hi : a1, h0, true); flat(s, reveal, lon ? a0 : lo, lon ? lo : a0, lon ? a1 : hi, lon ? hi : a1, h1, false);
    if (!frame) return; const o = back(side, b, -0.03), e = 0.06; for (const [p, q, x, y] of [[a0, a1, h0, h0 + e], [a0, a1, h1 - e, h1], [a0, a0 + e, h0, h1], [a1 - e, a1, h0, h1]]) face(s, frame, side, o, p, q, x, y);
    for (let k = 1; k <= bars; k++) { const a = a0 + ((a1 - a0) * k) / (bars + 1); face(s, frame, side, o, a - e / 2, a + e / 2, h0, h1); } for (const h of rows) face(s, frame, side, o, a0, a1, h - e / 2, h + e / 2);
  };
  /** A wall with holes, in pieces small enough to be shaded evenly. */
  const wall = (m, side, w, a0, a1, h0, h1, holes = [], step = 4, list) => {
    const cut = (vals, lo, hi) => [...new Set([lo, ...vals.filter((v) => v > lo + 1e-3 && v < hi - 1e-3), hi].map((v) => near(v * 1000) / 1000))].sort((p, q) => p - q), rows = cut(holes.flatMap((q) => [q[2], q[3]]), h0, h1);
    for (let i = 0; i + 1 < rows.length; i++) {
      const mid = (rows[i] + rows[i + 1]) / 2, open = holes.filter((q) => q[2] < mid && q[3] > mid).sort((p, q) => p[0] - q[0]); let from = a0;
      for (const [p, q] of [...open, [a1, a1]]) { if (p - from > 0.01) { const n = max(1, near((p - from) / step)); for (let k = 0; k < n; k++) face(s, list ? pick(list, near(from * 7) + k * 3, i) : m, side, w, from + ((p - from) * k) / n, from + ((p - from) * (k + 1)) / n, rows[i], rows[i + 1]); } from = max(from, q); }
    }
  };
  /** The same, faced with stone slabs of slightly different tones. */
  const stone = (side, w, a0, a1, h0, h1, holes = []) => {
    const high = 1.055, n = near((h1 - h0) / high), rows = many(n + 1, (k) => h0 + ((h1 - h0) * k) / n), len = 1.9;
    for (let k = 0; k < n; k++) { const [x, y] = [rows[k], rows[k + 1]], near2 = holes.filter((q) => q[2] < y && q[3] > x), cuts = [a0]; for (let a = a0 + len * (0.35 + 0.65 * hash(k, w)); a < a1 - 0.4; a += len) cuts.push(a); cuts.push(a1); for (let i = 0; i + 1 < cuts.length; i++) { const inside = near2.filter((q) => q[0] < cuts[i + 1] && q[1] > cuts[i]); wall(pick(STONES, k * 5 + i, w), side, w, cuts[i], cuts[i + 1], x, y, inside, 9); } }
  };
  const sign = (side, w, a0, a1, h0, h1, out, m, edge = IRON) => { const o = back(side, w, -out), lon = side === "s" || side === "n", [lo, hi] = [min(w, o), max(w, o)]; lon ? box(s, edge, a0, lo, a1, hi, h0, h1, "wetb") : box(s, edge, lo, a0, hi, a1, h0, h1, "sntb"); face(s, m, side, o, a0, a1, h0, h1); };

  // ---- paving: from the plazuela's own north edge to the curbs, in the square's directions and at its height
  const plaza = K.turned([24.8090536, -107.3945102], 10.2), AV = -8.06, PAL = 87.52, NORTH = 73.1, ROS = 94, SIZE = 1.35;
  const S = (a, b) => { const g = K.ground(...plaza.flat([a, b])) + 0.22; return a < 4.5 - 1e-6 ? g : max(g, 38.6 - max(0, a - 38) * 0.0153); }, Q = (a, b, h = 0) => { const [x, y] = plaza.flat([a, b]); return [x, S(a, b) + h, -y]; };
  const toPlaza = (u, v) => { const [x, y] = f.flat([u, v]), [cx, cy] = plaza.flat([0, 0]), w = (10.2 * PI) / 180; return [(x - cx) * cos(w) + (y - cy) * sin(w), (y - cy) * cos(w) - (x - cx) * sin(w)]; }, floorAt = (u, v) => S(...toPlaza(u, v)) - BASE;
  const R = 5, ring = [[AV, NORTH], [PAL, NORTH], ...many(6, (k) => { const w = (k / 5) * (PI / 2); return [PAL - R + R * cos(w), ROS - R + R * sin(w)]; }), ...many(6, (k) => { const w = PI / 2 + (k / 5) * (PI / 2); return [AV + R + R * cos(w), ROS - R + R * sin(w)]; })];
  const core = (a, b) => { const [p, q] = [toPlaza(3.4, 3.2), toPlaza(L - 0.3, D - 0.2)]; return a > p[0] && a < q[0] && b > p[1] + 0.9 && b < q[1] - 0.9; };
  for (let i = floor((AV - 4.5) / SIZE); 4.5 + i * SIZE < PAL; i++) for (let j = floor((NORTH - 4.5) / SIZE); 4.5 + j * SIZE < ROS; j++) {
    const a = 4.5 + i * SIZE, b = 4.5 + j * SIZE; if (core(a, b) && core(a + SIZE, b + SIZE)) continue; let r = [[a, b], [a + SIZE, b], [a + SIZE, b + SIZE], [a, b + SIZE]];
    ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length]; if (r.length) r = K.cut(r, ([x, y]) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])); }); if (r.length < 3) continue;
    const m = a < AV + 1.3 || b > ROS - 1.3 ? BRICK : pick(TILE, i, j), q = r.map(([x, y]) => Q(x, y)); for (let k = 2; k < q.length; k++) s.tri(m, q[0], q[k - 1], q[k]);
  }
  ring.forEach((p, k) => { if (!k) return; const q = ring[(k + 1) % ring.length], n = max(1, near(hypot(q[0] - p[0], q[1] - p[1]) / 6)); for (let i = 0; i < n; i++) { const x = K.lerp(p, q, i / n), y = K.lerp(p, q, (i + 1) / n); s.quad(CURB, Q(...x, -0.55), Q(...y, -0.55), Q(...y), Q(...x)); } });

  // ---- the stone box at the corner, on its pillars
  const open = [1.75, 9.75, 4.1, 12.7];
  stone("w", 0, 0, D, SOFFIT, TOP, [open]);
  {
    // The opening on the avenue: eleven deep fins and two crossbars, with narrow blue panes behind them.
    const [a0, a1, h0, h1] = open, deep = 0.85, fins = many(11, (k) => 2.25 + 0.67 * k), g = 0.7;
    face(s, STONES[1], "n", a0, 0, deep, h0, h1); face(s, STONES[1], "s", a1, 0, deep, h0, h1); flat(s, TOPS, 0, a0, deep, a1, h0); flat(s, UNDER, 0, a0, deep, a1, h1, false);
    const edges = [a0, ...fins, a1], levels = [[h0, 6.72], [7.02, 9.55], [9.85, h1]];
    edges.slice(1).forEach((b, k) => levels.forEach(([x, y], j) => { const a = edges[k]; face(s, pick(BLUE, k, j), "w", deep, a, b, x, y); const at = x + (y - x) * (0.3 + 0.22 * hash(k >> 1, j)); for (const h of [at, at + 0.27, at + 0.55]) face(s, IRON, "w", deep - 0.03, a, b, h, h + 0.045); }));
    // They slant: from the southwest the glass shows between them, and from the northwest they hide it.
    for (const v of fins) for (const [p, q] of [[[0.12, v + 0.07], [0.12, v - 0.07]], [[0.12, v - 0.07], [g, v + 0.5]], [[g, v + 0.64], [0.12, v + 0.07]]]) for (const [x, y] of [[h0, (h0 + h1) / 2], [(h0 + h1) / 2, h1]]) s.quad(PINK, P(...p, x), P(...q, x), P(...q, y), P(...p, y)); for (const [, h] of levels.slice(0, 2)) box(s, PINK, 0.2, a0, deep, a1, h, h + 0.3, "wtb");
  }
  const south = [[2, 4.9, 8.05, 8.78], [2.5, 4.9, 4.95, 5.75]]; stone("s", 0, 0, W1, SOFFIT, TOP, south); for (const q of south) window("s", 0, ...q, { glass: SEA[2], bars: 1 });
  sign("s", 0, 0.25, 5, 10.2, 12.4, 0.42, BLANK); sign("s", 0, 2.45, W1 - 0.05, 5.95, 7.55, 0.06, "paint #6d8fb0", "paint #56738f"); sign("w", 0, 11.3, 13.5, 5.35, 6.4, 0.3, "paint #dcdfe2"); sign("n", D, 0.25, 3.1, 5.35, 6.4, 0.3, "paint #dcdfe2");
  const north = [[0.3, 1.5, 12, 12.75], [1.75, W1 + 0.1, 12, 12.75], [0.3, 1.5, 8.85, 9.5], [1.75, W1 + 0.1, 8.85, 9.5], [0.3, 1.5, 5.95, 6.65], [1.75, W1 + 0.1, 5.95, 6.65]]; stone("n", D, 0, 6, SOFFIT, TOP, north); north.forEach((q, k) => window("n", D, ...q, { glass: k % 2 ? PALE[1] : DARK[1], bars: k % 2 ? 2 : 1 }));
  // Undersides over the walk along the avenue and the one along the plazuela.
  for (let k = 0; k < 4; k++) flat(s, UNDER, 0, (D * k) / 4, 3.4, (D * (k + 1)) / 4, SOFFIT, false); for (let u = 3.4; u < L - 0.1; u += 3.78) flat(s, UNDER, u, 0, u + 3.78, 3.2, SOFFIT, false);

  // ---- the glass corner, the ribbons of balconies and the glass between them
  const bay = 1.31, glassLine = 0.14; stone("s", 0, W1, POLE + 0.3, SOFFIT, 3.95); flat(s, TOPS, W1, 0, POLE + 0.3, glassLine, 3.95); face(s, STONE, "e", POLE + 0.3, 0, 0.5, SOFFIT, 3.7); face(s, STONES[1], "e", W1, 0, glassLine, 3.95, EAVES[0]);
  for (let k = 0; k < 5; k++) [[3.95, 5.5], [5.5, 7.6], [7.6, 9.93], [9.93, EAVES[0]]].forEach(([a, b], j) => face(s, pick(SEA, k, j), "s", glassLine, W1 + 0.66 * k, W1 + 0.66 * (k + 1), a, b));
  for (let k = 0; k < 5; k++) box(s, STEEL, W1 + 0.66 * k - 0.02, glassLine - 0.05, W1 + 0.66 * k + 0.02, glassLine, 3.95, EAVES[0], "swe"); for (const h of [5.5, 7.6, 9.93]) box(s, STEEL, W1, glassLine - 0.05, POLE, glassLine, h - 0.03, h + 0.03, "stb"); box(s, IRON, POLE - 0.12, -0.1, POLE + 0.14, glassLine, 3.95, EAVES[0], "swe");
  const n = near((E0 - POLE) / bay), step = (E0 - POLE) / n, rows = [[BANDS[0][1], BANDS[1][0]], [BANDS[1][1], BANDS[2][0]], [BANDS[2][1], EAVES[0]]];
  for (let k = 0; k < n; k++) { const u = POLE + step * k; rows.forEach(([a, b], j) => { face(s, hash(k, j + 3) < 0.07 ? "glass #b9ab7c" : pick([DARK, SEA, AIR][j], k, j), "s", glassLine, u, u + step, j < 2 ? a : a + 0.75, b); if (j === 2) face(s, pick(SEA, k, 9), "s", glassLine, u, u + step, a, a + 0.75); if (k) face(s, STEEL, "s", glassLine - 0.05, u - 0.03, u + 0.03, a, b); }); }
  const parts = near((E0 - POLE) / 3.9), run = (E0 - POLE) / parts, OUTB = -1.3, OUTR = -1.08;
  BANDS.forEach(([a, b], j) => { for (let k = 0; k < parts; k++) { const u = POLE + 0.05 + run * k, w = min(E0, u + run); face(s, OCHRE, "s", OUTB, u, w, a, b); flat(s, TOPS, u, OUTB, w, glassLine, b); flat(s, UNDER, u, OUTB, w, glassLine, a, false); if (j && k % 2 === 0) box(s, LAMP, u + 1.8, -0.75, u + 1.98, -0.57, a - 0.03, a, "snweb"); } box(s, OCHRE, POLE + 0.05, OUTB, E0, glassLine, a, b, "we"); });
  { const u0 = W1, cuts = many(17, (k) => u0 + ((E0 + 0.2 - u0) * k) / 16); for (let k = 0; k < 16; k++) { face(s, OCHRE, "s", OUTR, cuts[k], cuts[k + 1], ...EAVES); flat(s, TOPS, cuts[k], OUTR, cuts[k + 1], 0.3, EAVES[1]); flat(s, UNDER, cuts[k], OUTR, cuts[k + 1], glassLine, EAVES[0], false); wall("concrete #bab5aa", "s", 0.3, cuts[k], cuts[k + 1], EAVES[1], TOP - 0.1, [], 5); if (k % 2 === 0) box(s, LAMP, cuts[k] + 2, -0.6, cuts[k] + 2.18, -0.42, EAVES[0] - 0.03, EAVES[0], "snweb"); } box(s, OCHRE, u0, OUTR, E0 + 0.2, 0, ...EAVES, "we"); }

  // ---- the stone end on Avenida Paliza
  const end = [[74.4, 76.4, 8.2, 8.9], [73.6, 77.4, 4.9, 5.7]]; for (const [a, b] of [[3.95, 6.6], [6.6, 9.6], [9.6, EAVES[1]]]) face(s, pick(SEA, a * 9), "s", glassLine, E0, E1, a, b); face(s, STONES[1], "s", 0, E0, E1, SOFFIT, 3.95); face(s, STONES[1], "w", E1, 0, glassLine, 3.95, TOP); face(s, STONES[1], "s", 0.05, E0, E1, EAVES[1], TOP);
  stone("s", 0, E1, L, SOFFIT, TOP, end); for (const q of end) window("s", 0, ...q, { bars: 2 }); const paliza = [[1.2, 12, 11, 12.3], [1.2, 12, 7.8, 9.1], [1.2, 12, 4.9, 6.2]]; stone("e", L, 0, D, SOFFIT, TOP, paliza); for (const q of paliza) window("e", L, ...q, { bars: 8 });
  const small = [11.2, 8.3, 5.4].flatMap((h) => [[75.7, 76.9, h, h + 0.7], [77.3, 78.5, h, h + 0.7]]); stone("n", D, 75, L, SOFFIT, TOP, small); for (const q of small) window("n", D, ...q);

  // ---- the north front on Rosales: white, with rows of windows, two bays that stand forward, and red trim
  const LEVELS = [[4.9, 6.25], [7.35, 9], [10, 12.3]], n4 = 13, from = BAYS[0] + BAYW, w4 = (BAYS[1] - from) / n4, holes = many(n4, (k) => LEVELS.map(([a, b]) => [from + w4 * k + 0.3, from + w4 * (k + 1) - 0.3, a, b])).flat();
  wall(WHITE, "n", D, from, BAYS[1], SOFFIT, EAVES[0], holes, 4); holes.forEach((q, i) => { const c = pick(PALE, i, 2), mid = q[2] + (q[3] - q[2]) * 0.52; window("n", D, ...q, { glass: c, reveal: WHITE, bars: 1, frame: "metal #7a7f82", deep: 0.22, rows: [mid] }); if (i % 3 === 2 && hash(i, 5) < 0.75) face(s, "paint #8d8a86", "n", D - 0.2, q[0] + 0.07, q[1] - 0.07, mid + 0.03, q[3] - 0.07); });
  for (let k = 0; k < n4; k++) { const [a, b] = [from + w4 * k, from + w4 * (k + 1)]; face(s, RED, "n", D + 1.15, a, b, EAVES[0], 13); flat(s, UNDER, a, D, b, D + 1.15, EAVES[0], false); flat(s, TOPS, a, D - 0.3, b, D + 1.15, 13); face(s, "concrete #cfcbc1", "n", D - 0.3, a, b, 13, TOP - 0.3); }
  for (const [u0, u1, side] of [[6, BAYS[0], 0], [BAYS[1] + BAYW, 75, 1]]) { const q = [[10.3, 12.3], [7.6, 9.6], [4.95, 6.9]].map(([a, b]) => [u0 + 0.12, u1 - 0.12, a, b]); wall(WHITE, "n", D, u0, u1, SOFFIT, 12.75, q, 6); for (const w of q) window("n", D, ...w, { bars: side ? 3 : 1, reveal: WHITE }); box(s, RED, side ? u0 : W1, D, u1, D + 1.4, 12.75, 13.25, side ? "nebt" : "nwbt"); box(s, RED, side ? u0 : W1, D, u1, D + 1.4, 3.9, 4.95, side ? "nebt" : "nwbt"); wall(WHITE, "n", D, u0, u1, 13.25, TOP, [], 6); }
  s.bar("metal #cfcfcb", P(6.1, D + 0.12, 4.95), P(6.1, D + 0.12, 12.75), 0.11);
  for (const u of BAYS) {
    const e = u + BAYW, west = [[14.55, 15.4, 10.4, 12.2], [14.55, 15.4, 7.85, 9.6], [14.55, 15.4, 5, 6.7]], front = [[u + 0.75, e - 0.8, 10.5, 12.2], [u + 0.75, e - 0.8, 8, 9.6], [u + 0.75, e - 0.8, 5, 6.5]];
    wall(BAY, "w", u, D, OUT, 3, TOP, west, 4); wall(BAY, "e", e, D, OUT, 3, TOP, [], 4); wall(BAY, "n", OUT, u, e, 3, TOP, front, 6); for (const q of west) window("w", u, ...q, { reveal: BAY, bars: 1 }); for (const q of front) window("n", OUT, ...q, { reveal: BAY, bars: 2, glass: "glass #c3ced4", frame: "metal #8b9093", deep: 0.1 });
    flat(s, UNDER, u, D, e, OUT, 3, false); flat(s, ROOF, u, D - 0.3, e, OUT, TOP);
  }
  // Red boxes over the shops on Rosales.
  for (const [a, b, h0, h1, o] of [[from, 24.3, 3.1, 4.75, 1.5], [24.3, 41.5, 4.05, 4.75, 1.15], [46, BAYS[1], 3.45, 4.4, 1.15]]) { const k = near((b - a) / 6); for (let i = 0; i < k; i++) box(s, RED, a + ((b - a) * i) / k, D, a + ((b - a) * (i + 1)) / k, D + o, h0, h1, `nbt${i ? "" : "w"}${i === k - 1 ? "e" : ""}`); }

  // ---- the ground floor, set back behind pillars on two sides
  const V = 3.2, U = 3.4, low = (u, v) => floorAt(u, v) - 0.12;
  /** Shop fronts between piers: dark glass over a tiled base, some with a door, and a pale strip of light inside. */
  const shops = (side, w, a0, a1, wide, seed, pier = CREAM, kinds = 4) => { const c = near((a1 - a0) / wide), d = (a1 - a0) / c; for (let k = 0; k < c; k++) { const a = a0 + d * k, b = a + d, m = (a + b) / 2, foot = side === "s" || side === "n" ? min(low(a, w), low(b, w)) : min(low(w, a), low(w, b)), kind = floor(hash(k, seed) * kinds), base = foot + 0.12 + (kind === 1 ? 0.02 : 0.62), top = foot + 2.75; const hole = [a + 0.3, b - 0.3, base, top]; wall(pier, side, w, a, b, foot, SOFFIT, [hole], 5); if (kind === 3) { window(side, w, ...hole, { glass: "metal #a4a19a", reveal: pier, frame: null, deep: 0.14 }); for (let h = base + 0.25; h < top - 0.05; h += 0.25) face(s, "metal #8b8983", side, back(side, w, 0.12), hole[0], hole[1], h, h + 0.035); continue; } window(side, w, ...hole, { glass: pick(SHOP, k, seed + 1), reveal: pier, bars: kind === 1 ? 3 : 2, deep: 0.16 }); if (kind !== 1) face(s, "stone #4c4a48", side, back(side, w, -0.02), a + 0.3, b - 0.3, foot, base - 0.04); face(s, LAMP, side, back(side, w, 0.12), a + 0.45, b - 0.45, top - 0.2, top - 0.1); if (kind === 2) face(s, pick(["paint #8c5a50", "paint #d8d2c4", "paint #55656f"], k, seed), side, back(side, w, 0.11), m - 0.5, m + 0.4, base + 0.5, top - 0.5); } };
  shops("w", U, V, D, 3.5, 1, "concrete #b3aea4", 3); shops("s", V, U, L - 1.4, 3.95, 2, CREAM, 4); shops("e", L - 1.4, V, D, 3.5, 4, "concrete #b3aea4", 3); shops("n", D, 4.6, L - 1.4, 3.9, 3, CREAM, 4); wall("concrete #b3aea4", "n", D, U, 4.6, low(4, D), SOFFIT); flat(s, UNDER, L - 1.4, V, L, D, SOFFIT, false);
  const pillar = (u, v, m = POST) => { const g = low(u, v); box(s, m, u - 0.28, v - 0.28, u + 0.28, v + 0.28, g, SOFFIT, "snwe"); };
  for (const v of [4.35, 8.35, 12.4]) pillar(0.42, v); const posts = many(21, (k) => 0.42 + ((L - 0.84) * k) / 20); for (const u of posts) pillar(u, 0.42); for (const v of [4.8, 9.1, 13.4]) pillar(L - 0.42, v);
  box(s, LAMP, L - 0.02, 5.6, L + 0.25, 7.6, SOFFIT + 0.25, SOFFIT + 0.4, "nsewtb"); for (const v of [2.4, 6.4, 10.4]) box(s, LAMP, 1.6, v, 1.8, v + 0.2, SOFFIT - 0.03, SOFFIT, "snweb"); for (let k = 0; k < 20; k += 2) box(s, LAMP, posts[k] + 1.8, 1.8, posts[k] + 2, 2, SOFFIT - 0.03, SOFFIT, "snweb");
  // Red awnings under the lowest ribbon.
  posts.forEach((u, k) => { if (k < 2 || k > 17 || k === 7 || k === 12) return; const a = max(POLE + 0.35, u + 0.08), b = posts[k + 1] - 0.08, m = CLOTH[k % 2], [t, d, e] = [3.68, 2.95, 2.7], [y, x] = [-0.25, -2.05]; s.quad(m, P(a, x, d), P(b, x, d), P(b, y, t), P(a, y, t)); face(s, m, "s", x, a, b, e, d); s.tri(m, P(a, y, d), P(a, x, d), P(a, y, t)); s.tri(m, P(b, x, d), P(b, y, d), P(b, y, t)); s.quad("paint #7c2027", P(a, y, t - 0.03), P(b, y, t - 0.03), P(b, x, d - 0.03), P(a, x, d - 0.03)); });

  // ---- the roof
  const deck = 13.25; for (let k = 0; k < 8; k++) flat(s, ROOF, 0.25 + ((L - 0.5) * k) / 8, 0.3, 0.25 + ((L - 0.5) * (k + 1)) / 8, D - 0.3, deck);
  const rim = (side, w, a0, a1, o) => { const b = back(side, w, 0.25), lon = side === "s" || side === "n"; lon ? flat(s, TOPS, a0, min(w, b), a1, max(w, b), TOP) : flat(s, TOPS, min(w, b), a0, max(w, b), a1, TOP); face(s, "concrete #cbc6bb", { s: "n", n: "s", w: "e", e: "w" }[side], b, a0 + o, a1 - o, deck, TOP); };
  rim("w", 0, 0, D, 0.25); rim("s", 0, 0.25, W1, 0); rim("n", D, 0.25, 6, 0); rim("e", L, 0, D, 0.25); rim("s", 0, E1, L - 0.25, 0); rim("n", D, 75, L - 0.25, 0);
  for (let k = 0; k < 8; k++) { const [a, b] = [W1 + ((E1 - W1) * k) / 8, W1 + ((E1 - W1) * (k + 1)) / 8]; flat(s, TOPS, a, 0.3, b, 0.55, TOP - 0.1); face(s, "concrete #cbc6bb", "n", 0.55, a, b, deck, TOP - 0.1); if (a < BAYS[1]) { const c = max(a, from), e = min(b, BAYS[1]); flat(s, TOPS, c, D - 0.55, e, D - 0.3, TOP - 0.3); face(s, "concrete #cbc6bb", "s", D - 0.55, c, e, deck, TOP - 0.3); } }
  // The white rooms on the roof, with a dark ribbon of windows under a wide flat roof.
  { const [a, b, c, d, h] = [38.8, 1.3, 48, 8.2, 16]; box(s, WHITE, a, b, c, d, deck, h, "snwe"); box(s, "concrete #e6e3da", a - 0.5, b - 0.5, c + 0.5, d + 0.5, h, h + 0.3, "snwetb"); for (const [x, y] of [[a + 0.5, a + 4.2], [a + 4.6, c - 0.4]]) { face(s, DARK[1], "s", b - 0.03, x, y, h - 0.95, h - 0.15); face(s, DARK[1], "n", d + 0.03, x, y, h - 0.95, h - 0.15); } face(s, DARK[1], "w", a - 0.03, b + 0.4, d - 0.5, h - 0.95, h - 0.15); box(s, WHITE, a - 3.4, b + 2, a, d - 0.6, deck, h - 0.9, "snwt"); face(s, IRON, "w", a - 3.43, 4.6, 5.5, deck, deck + 1.6); }
  // Tanks, air conditioners and the lattice mast with its red and white stretches.
  const drum = (m, u, v, r, h) => { const y = [0, 0.82, 1].map((k) => many(9, (i) => P(u + r * (k === 1 ? 0.6 : 1) * cos((i / 9) * 2 * PI), v + r * (k === 1 ? 0.6 : 1) * sin((i / 9) * 2 * PI), deck + 0.1 + h * k))); s.skin(m, y); }; drum("dull #2c2f31", 25.6, 4.2, 0.62, 1.35); drum("dull #2c2f31", 27.1, 4.5, 0.62, 1.35); box(s, "paint #a4483f", 22.4, 3.8, 23.9, 5, deck, deck + 1.3); drum("metal #d9dcda", 18.2, 8.6, 0.7, 1.1);
  [[15.2, 3, 1.5, 1.5, 1.5], [19.6, 2.4, 1.1, 0.9, 0.9], [29.6, 7.6, 1.3, 1, 1], [32.4, 3.4, 1.2, 0.9, 1], [51.2, 4, 1.5, 1.2, 1.2], [54.6, 8.4, 1.2, 1, 1], [59.4, 3.6, 1.3, 1, 1], [63.2, 7.4, 1.4, 1.2, 1.1], [72.5, 5.2, 1.6, 1.2, 1.2], [21, 10.4, 1.4, 1, 1], [36, 10.6, 1.2, 1, 0.9]].forEach(([u, v, a, b, h], i) => { box(s, i % 3 ? "metal #c3c5c1" : "metal #d6d6d0", u, v, u + a, v + b, deck, deck + h); if (i) { flat(s, "metal #54585a", u + 0.15, v + 0.12, u + a - 0.15, v + b - 0.12, deck + h + 0.02); } });
  { const [u, v] = [49.8, 10.2], h1 = 24.2, legs = many(3, (k) => { const w = (k / 3) * 2 * PI; return (h) => P(u + 0.3 * cos(w), v + 0.3 * sin(w), h); }), parts2 = 9; for (let k = 0; k < parts2; k++) { const [a, b] = [deck + ((h1 - deck) * k) / parts2, deck + ((h1 - deck) * (k + 1)) / parts2], m = k % 2 ? "metal #e4e2dc" : "metal #b5463c"; legs.forEach((g, i) => { s.bar(m, g(a), g(b), 0.055); s.bar(m, g(a), legs[(i + 1) % 3](b), 0.035); }); } for (const [h, d] of [[22, 0.5], [20.4, -0.5]]) s.bar("metal #d9dad7", P(u + d, v, h - 0.5), P(u + d, v, h + 0.5), 0.2); s.bar(STEEL, P(u, v, h1), P(u, v, h1 + 1.2), 0.04); }

  // ---- the billboard over the corner: two blank panels back to back on a steel frame
  const [b0, b1, h0, h1] = [0.35, 12.2, 15.3, 22.3], lines = [3.6, 6.6];
  lines.forEach((v, i) => { const o = i ? 1 : -1; for (let k = 0; k < 4; k++) { const [a, b] = [b0 + ((b1 - b0) * k) / 4, b0 + ((b1 - b0) * (k + 1)) / 4]; face(s, BLANK, i ? "n" : "s", v + o * 0.12, a, b, h0, h1); face(s, "metal #63686b", i ? "s" : "n", v, a, b, h0, h1); } box(s, STEEL, b0, min(v, v + o * 0.12), b1, max(v, v + o * 0.12), h0, h1, "wetb"); for (let k = 0; k <= 4; k++) { const u = b0 + 0.3 + ((b1 - b0 - 0.6) * k) / 4; s.bar(STEEL, P(u, v - o * 0.14, deck), P(u, v - o * 0.14, h1), 0.16); } for (const h of [h0 + 0.3, (h0 + h1) / 2, h1 - 0.3]) s.bar(STEEL, P(b0, v - o * 0.08, h), P(b1, v - o * 0.08, h), 0.09); box(s, "metal #84888a", b0, min(v + o * 0.15, v + o * 0.85), b1, max(v + o * 0.15, v + o * 0.85), h0 - 0.42, h0 - 0.36, "snwetb"); for (const u of [2.2, 6.2, 10.2]) { s.bar(STEEL, P(u, v + o * 0.8, h0 - 0.38), P(u, v + o * 1.5, h0 - 0.2), 0.05); box(s, LAMP, u - 0.2, v + o * 1.5 - 0.1, u + 0.2, v + o * 1.5 + 0.1, h0 - 0.26, h0 - 0.12); } });
  for (let k = 0; k <= 4; k++) { const u = b0 + 0.3 + ((b1 - b0 - 0.6) * k) / 4, [p, q] = [lines[0] + 0.14, lines[1] - 0.14]; for (const [a, b] of [[deck + 0.2, h0 + 1.6], [h0 + 1.6, h0 + 4], [h0 + 4, h1 - 0.4]]) { s.bar(STEEL, P(u, k % 2 ? p : q, a), P(u, k % 2 ? q : p, b), 0.07); s.bar(STEEL, P(u, p, b), P(u, q, b), 0.07); } }

  // ---- on the sidewalk along the avenue: young trees, lamp posts, cones at the corner, the signal post and the orange booth
  const at = (u, v, h = 0) => P(u, v, floorAt(u, v) + h);
  for (const [u, v] of [[-7.8, 3.2], [-7.8, 10.6], [20, 19.4], [36, 19.4], [54, 19.4]]) {
    const q = [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]].map(([a, b]) => at(u + a, v + b, 0.015)); s.quad("stone #55504a", ...q); s.bar("dull #7c6c59", at(u, v), at(u + 0.1, v, 2), 0.09);
    for (let i = 0; i < 5; i++) { const w = i * 2.5 + u, r = 0.5 + 0.25 * hash(i, u); s.bar("dull #7c6c59", at(u + 0.08, v, 1.5 + 0.1 * i), at(u + r * cos(w), v + r * sin(w), 2.5 + 0.35 * hash(i, v)), 0.04); for (let j = 0; j < 11; j++) { const e = 0.6 * hash(j, i + v), x = u + r * cos(w) + e * cos(j * 2), y = v + r * sin(w) + e * sin(j * 2), h = 2.35 + 0.8 * hash(i, j + u), c = pick(["planting #6c8f48", "planting #5c7f3e"], i, j), z = 0.3; s.tri(c, at(x - z, y, h), at(x + z * 0.6, y - z, h + 0.1), at(x + z * 0.5, y + z, h + 0.05)); s.tri(c, at(x, y - z, h - 0.1), at(x + z, y + z * 0.5, h), at(x - z * 0.4, y + z, h + 0.18)); } }
  }
  { const [u, v, dir] = [-9.4, 7.2, -1]; s.bar("metal #dcdcd6", at(u, v), at(u, v, 9), 0.17); s.bar("metal #dcdcd6", at(u, v, 8.9), at(u + 2.3 * dir, v, 9.4), 0.09); box(s, "metal #5b5f61", u + 2.2 * dir - 0.35, v - 0.14, u + 2.2 * dir + 0.35, v + 0.14, floorAt(u, v) + 9.36, floorAt(u, v) + 9.48); box(s, "lamp #fff0cf", u + 2.2 * dir - 0.28, v - 0.1, u + 2.2 * dir + 0.28, v + 0.1, floorAt(u, v) + 9.33, floorAt(u, v) + 9.36, "snweb"); }
  { for (let k = 0; k < 6; k++) { const w = PI / 2 + ((k + 0.5) / 6) * (PI / 2), a = AV + R + (R - 0.55) * cos(w), b = ROS - R + (R - 0.55) * sin(w), g = (r, h) => many(6, (i) => Q(a + r * cos((i / 6) * 2 * PI), b + r * sin((i / 6) * 2 * PI), h)); s.skin(IRON, [g(0.24, 0), g(0.2, 0.12), g(0.11, 0.5), g(0.12, 0.56)]); } }
  { const [u, v] = [-6.6, 16.6]; s.bar(IRON, at(u, v), at(u, v, 6.2), 0.2); box(s, IRON, u - 0.28, v - 0.28, u + 0.28, v + 0.28, floorAt(u, v) - 0.02, floorAt(u, v) + 0.25); s.bar(IRON, at(u, v, 5.7), at(u + 0.6, v - 7, 6.5), 0.13); s.bar(IRON, at(u, v, 5.7), at(u + 6.6, v + 1.2, 6.5), 0.13); for (const [a, b] of [[u + 0.55, v - 6.2], [u + 5.8, v + 1.05]]) box(s, "dull #1f2122", a - 0.17, b - 0.17, a + 0.17, b + 0.17, floorAt(u, v) + 5.6, floorAt(u, v) + 6.7, "snwetb"); }
  { const g = floorAt(-2, 5); box(s, "paint #d2652b", -2.9, 3.7, -1.5, 5.8, g - 0.05, g + 1.75); box(s, "paint #a94e20", -3, 3.6, -1.4, 5.9, g + 1.75, g + 1.83); }

  // ---- from far away
  box(light, STONE, 0, 0, W1, D, SOFFIT, TOP, "snweb"); face(light, BLUE[0], "w", -0.05, open[0], open[1], open[2], open[3]); for (const v of [3, 5, 7, 9]) face(light, PINK, "w", -0.1, v - 0.1, v + 0.1, open[2], open[3]);
  box(light, DARK[0], W1, 0.1, E1, D, SOFFIT, EAVES[1], "s"); box(light, WHITE, W1, 0.1, 75, D, SOFFIT, 13, "n"); box(light, STONE, E1, 0, L, D, SOFFIT, TOP, "snwe"); flat(light, ROOF, 0, 0, L, D, TOP - 0.1); face(light, "concrete #bab5aa", "s", 0.1, W1, E1, EAVES[1], TOP - 0.1); face(light, WHITE, "n", D, W1, 75, 13, TOP - 0.1);
  for (const [a, b] of BANDS) box(light, OCHRE, POLE, OUTB, E0, 0.1, a, b, "swetb"); box(light, OCHRE, W1, OUTR, E0, 0.1, ...EAVES, "swetb"); for (const [a, b] of LEVELS) face(light, PALE[2], "n", D + 0.05, from, BAYS[1], a, b); box(light, RED, from, D, BAYS[1], D + 1.15, EAVES[0], 13, "nbt"); box(light, RED, from, D, 41.5, D + 1.2, 3.6, 4.75, "nbtwe"); for (const u of BAYS) box(light, BAY, u, D, u + BAYW, OUT, 3, TOP, "nwetb");
  box(light, SHOP[1], U, V, L - 1.4, D, -0.6, SOFFIT, "snwe"); flat(light, UNDER, W1, 0, L, D, SOFFIT, false); for (const u of [0.42, 8.3, 16.2, 24.1, 32, 39.5, 47, 55, 63, 71, 78.6]) box(light, POST, u - 0.3, 0.14, u + 0.3, 0.7, -0.5, SOFFIT, "swe"); for (const v of [4.35, 8.35, 12.4]) box(light, POST, 0.14, v - 0.3, 0.7, v + 0.3, -0.5, SOFFIT, "nsw"); light.quad(CLOTH[0], P(POLE, -2.05, 2.95), P(E0 - 4, -2.05, 2.95), P(E0 - 4, -0.1, 3.68), P(POLE, -0.1, 3.68));
  box(light, WHITE, 38.3, 0.8, 48.5, 8.7, TOP - 0.1, 16.3); for (const v of lines) box(light, BLANK, b0, v - 0.1, b1, v + 0.1, h0, h1); for (const q of paliza) face(light, DARK[0], "e", L + 0.05, ...q); for (const u of [1, 11.5]) light.bar(STEEL, P(u, 5.1, 13.9), P(u, 5.1, h0 + 3), 0.4); light.bar(STEEL, P(49.8, 10.2, 13.9), P(49.8, 10.2, 24.6), 0.3);

  // ---- where people walk
  const line = (width, ...pts) => ({ width, line: pts.map(([u, v]) => [...f.flat([u, v]), BASE + floorAt(u, v)]) }), along = (v, a, b) => { const out = []; for (let u = a; u < b; u += 8) out.push([u, v]); return [...out, [b, v]]; };
  const floors = [line(3.6, ...along(1.5, -1, 85)), line(4.6, ...along(16.2, -8, 83)), line(3, ...along(19.6, -5, 81)), line(4.2, [-8, 0.2], [-8, 9], [-8, 16.5]), line(6.4, [-2.9, 0.4], [-2.9, 9], [-2.9, 18.5]), line(3.4, [1.7, 0.4], [1.7, 9], [1.7, 18]), line(5.6, [82, -0.5], [82, 9], [82, 18])];
  return { s, light, at: f.flat([85, 21]), floors };
}
/** The ways under the building: the walk along the plazuela, with its awnings, the one along the avenue, and the one on Rosales under the two bays. */
export const gates = (LAT, LON, KX, KY) => {
  const w = (TURN * PI) / 180, x0 = (SPOT[1] - LON) * KX, y0 = (SPOT[0] - LAT) * KY, to = ([u, v]) => [LAT + (y0 + u * sin(w) + v * cos(w)) / KY, LON + (x0 + u * cos(w) - v * sin(w)) / KX].map((n) => Math.round(n * 1e7) / 1e7);
  return [[5.9, 4.9, [-1.5, 0.1], [L + 1.5, 0.1]], [3.6, 4.9, [1.5, -3], [1.5, 18]], [3.6, 4.9, [-1.5, 15.7], [L + 1.5, 15.7]]].map(([width, height, ...ends]) => ({ width, height, ends: ends.map(to) }));
};
