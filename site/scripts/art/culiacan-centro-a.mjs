// The west side of Avenida Álvaro Obregón in front of the cathedral of Culiacán, from Calle Ángel Flores to Calle Hidalgo, for culiacan.mjs: the store with white fins, two shops behind blank panels, the portal under all three, their roofs, and the sidewalk with its lamps, trees and benches.
// The outlines are from OpenStreetMap (ODbL) and Overture Maps. The rest follows photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) at https://www.sinaloa360.com/plaza-alvaro-obregon/, https://www.sinaloa360.com/avenida-alvaro-obregon/ and https://www.sinaloa360.com/catedral-de-culiacan/, and the video "Hyperlapse de la Catedral de Culiacán" by the same author (Creative Commons Attribution). One street photo with a camera fitted to the outline gave the sizes.
// Every panel is a blank color. Names, logos and advertising are left out. Keep them so.
const { PI, cos, sin, min, max, abs, hypot, round: near, floor } = Math;
// Meters along the avenue to the south (`s`) and into the block to the west (`t`), from the corner at Ángel Flores. Heights are above the map's zero.
const CORNER = [3007.5, 1096], TURN = (8 * PI) / 180, Sx = sin(TURN), Sy = -cos(TURN), Tx = -cos(TURN), Ty = -sin(TURN);
const STORE = 37, SHOP = 62, END = 86.5, CURB = -4.2, FLORES = -4.6, SKEW = -0.075;
/** The shop fronts stand this far back under the portal. */
const BACK = 5.1;
const WHITE = "paint #ece8dd", WALL = "paint #e2dccd", SOFFIT = "paint #dcd3bf", FIN = "paint #f1eee6", BLIND = "paint #c9c8c1", PANE = "glass #3b4449", FRAME = "metal #eeede8", RED = "paint #b3202c", EDGE = "paint #a62f2f", MEMBRANE = "dull #97473d", BEIGE = "paint #d8c6a4", BROWN = "stone #9a8468", SHUT = "metal #cbbfa7", SLAT = "metal #a99e88", DARK = "dull #2b2927", BLACK = "metal #232426";
const SHEET = "concrete #7f786a", SHEET2 = "concrete #918a7c", SEAM = "concrete #c6c1b3", TIN = "metal #918d85", TIN2 = "metal #a19c93", LIGHT = "metal #a8a499", LIGHT2 = "metal #b8b3a7", CAP = "metal #d9d5cb", TAN = "paint #bf9a78", STRIPE = "paint #5c4334", CREAM = "paint #e6dcc5", BACKING = "metal #cfd9dc", POST = "paint #7f8b8e", COLUMN = "paint #403b37";
const UNIT = "metal #c2bfb4", UNIT2 = "metal #b3b9ae", UNIT3 = "metal #a9a096", FAN = "dull #2f3132", PAVING = "concrete #a7a299", JOINT = "concrete #8d887f", TILE = "stone #c6b698", KERB = "concrete #c7c1b4", YELLOW = "paint #d9ac3b", FLOOR = "stone #bdb3a2", MAST = "paint #eeeeea";
const LEAF = ["planting #5c7f3f", "planting #6d8f48", "planting #4d7037"], BARK = "dull #8d8172";
const hash = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 7.3) * 43758.5453; return v - floor(v); };

const flat = (s, t) => [CORNER[0] + Sx * s + Tx * t, CORNER[1] + Sy * s + Ty * t];
function tools(K) {
  const P = (s, t, z) => { const [x, y] = flat(s, t); return [x, z, -y]; }, G = (s, t) => K.ground(...flat(s, t)), dir = (s, t, z) => [Sx * s + Tx * t, z, -(Sy * s + Ty * t)];
  /** A flat piece turned to look along `d`, given as [south, west, up]. */
  const face = (m3, m, d, ...q) => { let n = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])); if (hypot(...n) < 1e-9) n = K.cross(K.sub(q[2], q[0]), K.sub(q[3], q[0])); const e = dir(...d), r = n[0] * e[0] + n[1] * e[1] + n[2] * e[2] >= 0 ? q : [...q].reverse(); if (r.length === 3) m3.tri(m, ...r); else m3.quad(m, ...r); };
  /** A box without the sides named in `skip`: n, s, e (the avenue), w, u (top) and d (bottom). */
  const box = (o, m, s0, s1, t0, t1, z0, z1, skip = "", top = m) => {
    const q = (a, b, c) => P(a ? s1 : s0, b ? t1 : t0, c ? z1 : z0), put = (k, mm, d, ...c) => { if (!skip.includes(k)) face(o, mm, d, ...c.map((v) => q(...v))); };
    put("n", m, [-1, 0, 0], [0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]); put("s", m, [1, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]); put("e", m, [0, -1, 0], [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]); put("w", m, [0, 1, 0], [0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]);
    put("u", top, [0, 0, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]); put("d", m, [0, 0, -1], [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]);
  };
  /** A flat piece on an upright plane: `e` looks at the avenue at t, `n` at Ángel Flores at s. a runs along it. */
  const pane = (o, m, side, at, a0, a1, z0, z1) => { const q = (a, z) => (side === "e" || side === "w" ? P(a, at, z) : P(at, a, z)); face(o, m, side === "e" ? [0, -1, 0] : side === "w" ? [0, 1, 0] : side === "n" ? [-1, 0, 0] : [1, 0, 0], q(a0, z0), q(a1, z0), q(a1, z1), q(a0, z1)); };
  /** A sloping sheet with ribs. They run into the block, or with `across` along the avenue. z(s, t) is its height. */
  const ribbed = (o, mats, s0, s1, t0, t1, z, pitch, across = false, high = 0.09) => {
    const a0 = across ? t0 : s0, a1 = across ? t1 : s1, b0 = across ? s0 : t0, b1 = across ? s1 : t1, n = max(1, near((a1 - a0) / pitch)), X = (a, b, h) => (across ? P(b, a, z(b, a) + h) : P(a, b, z(a, b) + h));
    for (let i = 0; i < n; i++) { const [a, c] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n], w = (c - a) / 2; face(o, mats[0], [0, 0, 1], X(a, b0, 0), X(a + w, b0, high), X(a + w, b1, high), X(a, b1, 0)); face(o, mats[1] ?? mats[0], [0, 0, 1], X(a + w, b0, high), X(c, b0, 0), X(c, b1, 0), X(a + w, b1, high)); }
  };
  const lathe = (o, m, s, t, rows, n = 8, more = {}) => o.skin(m, rows.map(([r, z]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, [x, y] = flat(s, t); return [x + r * cos(a), z, -(y + r * sin(a))]; })), more);
  const pave = (o, m, ring, h) => K.pave(o, ring.map(([s, t]) => flat(s, t)), m, h);
  return { P, G, face, box, pane, ribbed, lathe, pave };
}

/** An air conditioner on a roof, with round fans on top. */
function cooler(o, G, s, t, ls, lt, z, high, m, fans = 2) {
  G.box(o, m, s, s + ls, t, t + lt, z, z + high, "d"); if (!fans) return;
  G.pane(o, "dull #6f706b", "e", t - 0.012, s + 0.15, s + ls * 0.6, z + high * 0.2, z + high * 0.85); G.pane(o, "dull #6f706b", "n", s - 0.012, t + lt * 0.12, t + lt * 0.55, z + high * 0.2, z + high * 0.85);
  for (let k = 0; k < fans; k++) { const c = s + (ls * (k + 0.5)) / fans, r = min(ls / fans, lt) * 0.36; G.lathe(o, FAN, c, t + lt / 2, [[r, z + high], [r, z + high + 0.06]], 8); }
}
/** Rolling shutters under a beam, between a0 and a1 along the avenue. */
function shutters(o, G, a0, a1, many, z1, lines = 5) {
  const w = (a1 - a0) / many;
  for (let i = 0; i < many; i++) { const [a, b] = [a0 + i * w + 0.12, a0 + (i + 1) * w - 0.12], z0 = G.G((a + b) / 2, BACK) + 0.15; G.pane(o, SHUT, "e", BACK - 0.02, a, b, z0, z1); for (let k = 1; k <= lines; k++) { const z = z0 + ((z1 - z0) * k) / (lines + 1); G.pane(o, SLAT, "e", BACK - 0.035, a, b, z - 0.03, z + 0.03); } G.box(o, "dull #4a4540", b + 0.02, b + 0.22, BACK - 0.1, BACK, z0 - 0.3, z1, "wud"); }
}
const pillar = (o, G, s, t, w, d, top, m, foot) => { const g = G.G(s, t) - 0.3; if (foot) { G.box(o, foot, s - w / 2, s + w / 2, t, t + d, g, g + 2.3, "ud"); G.box(o, m, s - w / 2, s + w / 2, t, t + d, g + 2.3, top, "ud"); } else G.box(o, m, s - w / 2, s + w / 2, t, t + d, g, top, "ud"); };

// ---------------------------------------------------------------- the store at the corner
const LOW = 44.9, SILL = 45.55, HEAD = 50.25, TOP = 51.5, ROOF = 51.3, DEEP = 38.5;
function store(s, l, G) {
  const { P, face, box, pane, ribbed } = G, base = 39.2;
  for (const o of [s, l]) {
    const fine = o === s;
    // Two pale bands run around it, one over the portal and one under the roof, with a red edge on top.
    box(o, WHITE, -0.3, STORE, -0.3, DEEP, LOW, SILL, "d"); box(o, WHITE, -0.3, STORE, -0.3, DEEP, HEAD, TOP - 0.12, "ud"); box(o, EDGE, -0.34, STORE, -0.34, DEEP, TOP - 0.12, TOP, "ud");
    face(o, MEMBRANE, [0, 0, 1], P(-0.1, -0.1, ROOF), P(STORE - 0.1, -0.1, ROOF), P(STORE - 0.1, DEEP - 0.1, ROOF), P(-0.1, DEEP - 0.1, ROOF));
    box(o, SOFFIT, -0.3, STORE, -0.3, DEEP, HEAD, HEAD + 0.02, "neswu");
    if (fine) { for (const [a, b] of [[[-0.34, -0.34], [STORE, -0.34]], [[-0.34, -0.34], [-0.34, DEEP]], [[STORE, -0.34], [STORE, DEEP]], [[-0.34, DEEP], [STORE, DEEP]]]) s.bar(EDGE, P(...a, TOP), P(...b, TOP), 0.3, 0.07); }
    box(o, fine ? BLIND : "paint #b5b4ae", 0.15, STORE - 0.3, 0.35, DEEP - 0.3, SILL, HEAD, "nud"); box(o, WALL, 0.15, STORE - 0.3, 0.35, DEEP - 0.3, SILL, HEAD, "seud");
    box(o, SOFFIT, -0.25, STORE - 0.05, -0.25, DEEP - 0.05, LOW - 0.02, LOW, "neswu");
    // Behind the portal: the wall of the shops on the avenue, then the windows on Ángel Flores.
    box(o, BEIGE, 0.95, STORE, BACK, DEEP - 0.3, base, LOW, "nud"); pane(o, BEIGE, "n", 0.95, BACK, 6.6, base, LOW); pane(o, fine ? DARK : "glass #6b6157", "n", 0.95, 6.6, DEEP - 0.3, base, LOW);
    // The blank red panels.
    box(o, RED, 11.3, 21.7, -0.55, 0.3, 45.35, 49.45, "w"); box(o, RED, -0.35, 0.15, 14.2, 20.1, 45.95, 48.4, "s");
  }
  // White boards stand out between narrow windows with thin bars.
  const n = 21, gap = (STORE - 1) / n;
  for (let i = 0; i < n; i++) {
    const c = 0.75 + gap * (i + 0.5), hidden = c > 12 && c < 21; for (const e of [-1, 1]) box(s, FIN, c + e * 0.38 - 0.06, c + e * 0.38 + 0.06, -0.12, 0.35, SILL, HEAD, "wud");
    pane(s, PANE, "e", 0.3, c - 0.3, c + 0.3, SILL, HEAD); if (hidden) continue;
    for (const x of [-0.29, 0.29]) pane(s, FRAME, "e", 0.27, c + x - 0.035, c + x + 0.035, SILL, HEAD); for (const z of [47.95, 49.2]) pane(s, FRAME, "e", 0.26, c - 0.3, c + 0.3, z - 0.04, z + 0.04);
  }
  for (const [a, b] of [[1.5, 5], [6.5, 10.5], [23, 27.5], [29.5, 34.5]]) pane(l, PANE, "e", 0.3, a, b, SILL, HEAD);
  // Seams of the sheets on the blank wall.
  for (let i = 0; i <= 16; i++) { const t = 10.6 + i * 0.97; if (t < 14 || t > 20.3) pane(s, "paint #bdb5a4", "n", 0.135, t - 0.03, t + 0.03, SILL + 0.1, HEAD - 0.05); } pane(s, DARK, "n", 0.12, 9.5, 26.4, HEAD - 0.09, HEAD - 0.02); for (const z of [47, 49.1]) pane(s, "paint #cdc5b4", "n", 0.13, 9.8, 26.2, z - 0.025, z + 0.025);
  // Eight pillars, brown up to a person's height.
  for (let i = 0; i < 8; i++) { const c = 0.45 + i * 5.13; for (const o of i % 2 ? [s] : [s, l]) pillar(o, G, c, 0.45, 0.95, 0.6, LOW, WALL, o === s ? BROWN : null); if (i) pane(s, "paint #e9e5da", "e", 0.44, c - 0.16, c + 0.16, G.G(c, 0) + 1.75, G.G(c, 0) + 1.92); }
  // Over the shutters a pale beam and a dark slit under the ceiling. The two openings by the corner are glazed and lit.
  pane(s, DARK, "e", BACK - 0.01, 1, STORE - 0.3, LOW - 0.62, LOW - 0.06); box(s, SOFFIT, 1, STORE - 0.2, BACK - 0.35, BACK, 42.95, LOW - 0.62, "wns"); shutters(s, G, 11.4, STORE - 0.3, 6, 42.95);
  for (const [a, b] of [[1.4, 4.4], [4.7, 7.8], [8.1, 11.1]]) { const g = G.G(a, BACK) + 0.15; pane(s, "glass #8d7a62", "e", BACK - 0.03, a, b, g + 0.25, 42.75); pane(s, "lamp #fff0d2", "e", BACK - 0.05, a, b, 42.75, 42.9); for (const x of [a, (a + b) / 2, b]) box(s, BLACK, x - 0.05, x + 0.05, BACK - 0.12, BACK, g, 42.95, "wud"); }
  for (let i = 0; i < 17; i++) { const c = 3 + i * 5.13, z = c < STORE ? LOW - 0.035 : PANEL - 0.035; face(s, "lamp #fff0d2", [0, 0, -1], P(c - 0.5, 2.9, z), P(c + 0.5, 2.9, z), P(c + 0.5, 3.1, z), P(c - 0.5, 3.1, z)); }
  // Shop windows with cloth of plain colors behind them, a low wall and black posts.
  const CLOTH = ["lamp #8fb3ad", "lamp #b9544f", "lamp #d8c69a", "lamp #6f86a6", "lamp #c98f8b", "lamp #e3ddd0", "lamp #8aa06d", "lamp #a9708f"], many = 14, w = (DEEP - 0.5 - 6.8) / many;
  for (let i = 0; i < many; i++) { const a = 6.8 + i * w, g = G.G(0.5, a + w / 2); pane(s, "glass #5e564c", "n", 0.85, a, a + w, g + 0.6, 43.05); for (let k = 0; k < 3; k++) if (hash(i, k) > 0.25) pane(s, CLOTH[floor(hash(i, k + 7) * 8)], "n", 0.83, a + 0.12 + (k * (w - 0.2)) / 3, a + (k + 0.86) * (w / 3), g + 0.72 + 0.5 * hash(k, i), 42.75); box(s, BLACK, 0.68, 0.8, a - 0.05, a + 0.05, g - 0.2, 43.3, "ud"); }
  { const g = G.G(0.5, 22); box(s, BROWN, 0.72, 0.95, 6.7, DEEP - 0.3, g - 1.6, g + 0.55, "sd"); } pane(s, "lamp #fff4dc", "n", 0.8, 6.8, DEEP - 0.5, 43.05, 43.16); pane(s, RED, "n", 0.8, 6.8, DEEP - 0.5, 42.8, 43.05);
  // The long awning, from the wall down toward the curb.
  for (const o of [s, l]) { const u = [P(0.95, 7.2, 43.95), P(0.95, DEEP - 0.3, 43.95), P(-0.95, DEEP - 0.3, 43.25), P(-0.95, 7.2, 43.25)]; face(o, "metal #9b9082", [-0.3, 0, 1], ...u); face(o, "metal #7d7368", [0.3, 0, -1], ...u.map(([x, y, z]) => [x, y - 0.05, z])); if (o === s) box(s, "metal #a99e8f", -0.99, -0.93, 7.2, DEEP - 0.3, 43.05, 43.28); }
  for (let t = 12.4; t < DEEP - 2; t += 5.2) face(s, "metal #857b6e", [-0.3, 0, 1], P(0.9, t, 43.95), P(0.9, t + 0.12, 43.95), P(-0.94, t + 0.12, 43.27), P(-0.94, t, 43.27));

  // The raised roof of corrugated sheets, open at its side toward the avenue behind rows of slats.
  const R = { s0: 1.8, s1: 35.9, t0: 5.6, t1: 37.4 }, z = (_, t) => 52.66 + (t - 4.7) * 0.028, E = 4.7;
  for (const o of [s, l]) {
    box(o, "concrete #c3bcae", R.s0, R.s1, R.t0, R.t1, ROOF, 52.55, "ud" + (o === s ? "e" : "")); face(o, "concrete #a59f93", [0, 0, -1], P(R.s0 - 0.12, E, 52.52), P(R.s1 + 0.12, E, 52.52), P(R.s1 + 0.12, R.t0 + 1, 52.52), P(R.s0 - 0.12, R.t0 + 1, 52.52)); face(o, "concrete #c3bcae", [0, 1, 0], P(R.s0, R.t1, 52.5), P(R.s1, R.t1, 52.5), P(R.s1, R.t1, 53.55), P(R.s0, R.t1, 53.55));
    for (const [a, d] of [[R.s0 - 0.06, -1], [R.s1 + 0.06, 1]]) face(o, "concrete #c9c2b4", [d, 0, 0], P(a, E, 52.5), P(a, R.t1, 52.5), P(a, R.t1, z(0, R.t1) + 0.05), P(a, E, z(0, E) + 0.05));
  }
  ribbed(s, [SHEET, SHEET2], R.s0 - 0.12, R.s1 + 0.12, E, R.t1 + 0.2, z, 0.62, false, 0.11); face(l, SHEET, [0, 0, 1], P(R.s0 - 0.12, E, z(0, E)), P(R.s1 + 0.12, E, z(0, E)), P(R.s1 + 0.12, R.t1 + 0.2, z(0, R.t1)), P(R.s0 - 0.12, R.t1 + 0.2, z(0, R.t1)));
  for (let k = 0; k < 7; k++) { const t = 8.3 + k * 4.35; for (const o of k % 2 ? [s] : [s, l]) face(o, SEAM, [0, 0, 1], ...[[R.s0 - 0.1, t - 0.17], [R.s1 + 0.1, t - 0.17], [R.s1 + 0.1, t + 0.17], [R.s0 - 0.1, t + 0.17]].map(([a, b]) => P(a, b, z(0, b) + 0.125))); }
  for (const [a, b, u, v, m] of [[16.2, 17, 13.2, 16.6, "metal #b87a57"], [13.4, 14.5, 26.2, 28.4, "metal #b5714f"], [7, 7.9, 18, 20.2, "concrete #d2ccbf"], [28, 28.7, 9.4, 11.8, "concrete #cdc6b8"], [23.4, 24.2, 22, 25, "concrete #8f887c"]]) face(s, m, [0, 0, 1], P(a, u, z(0, u) + 0.13), P(b, u, z(0, u) + 0.13), P(b, v, z(0, v) + 0.13), P(a, v, z(0, v) + 0.13));
  // Slats, posts and the beam over them, as someone on this roof photographed them.
  pane(s, DARK, "e", R.t0 + 0.5, R.s0, R.s1, ROOF, 52.5); box(s, "concrete #bbab90", R.s0, R.s1, R.t0 - 0.05, R.t0 + 0.2, 52.15, 52.52, "ud"); box(s, EDGE, R.s0, R.s1, R.t0 - 0.12, R.t0 + 0.1, ROOF, ROOF + 0.16, "wd");
  for (let i = 0; i <= 9; i++) { const c = R.s0 + 0.15 + ((R.s1 - R.s0 - 0.3) * i) / 9; box(s, "concrete #cbb99a", c - 0.14, c + 0.14, R.t0 - 0.1, R.t0 + 0.2, ROOF, 52.2, "wud"); if (i < 9) for (const [y, o] of [[51.62, 0], [51.95, 0.02]]) { const b = c + (R.s1 - R.s0 - 0.3) / 9; face(s, "metal #8c877d", [0, -1, 0.4], P(c + 0.2, R.t0 + 0.02 + o, y - 0.1), P(b - 0.2, R.t0 + 0.02 + o, y - 0.1), P(b - 0.2, R.t0 + 0.22 + o, y + 0.12), P(c + 0.2, R.t0 + 0.22 + o, y + 0.12)); } }
  // Three slatted openings in its long side over Ángel Flores.
  for (let k = 0; k < 3; k++) { const a = 17 + k * 4.75; pane(s, DARK, "n", R.s0 - 0.015, a, a + 4.4, 51.62, 52.38); for (const y of [51.8, 52, 52.2]) pane(s, "metal #68645d", "n", R.s0 - 0.03, a, a + 4.4, y - 0.03, y + 0.03); }
  // What stands on it: the head of the stairs, coolers, and the patched concrete in front.
  for (const o of [s, l]) { box(o, "paint #cdb797", 14.4, 22.4, 32, 37.2, 53.2, 55.6, "d", "concrete #d6d0c3"); box(o, WHITE, 14.3, 22.5, 31.9, 37.3, 55.6, 55.85, "d"); }
  pane(s, "metal #7b7a74", "e", 31.98, 15.4, 16.4, 53.4, 55.4); cooler(s, G, 9.4, 32.6, 2.6, 1.6, 53.35, 1.5, UNIT3); cooler(s, G, 6.1, 33, 1.7, 1.2, 53.35, 1.1, UNIT); cooler(s, G, STORE - 1.75, 1.3, 1.9, 1.7, ROOF + 0.35, 1.35, UNIT2); box(l, UNIT2, STORE - 1.75, STORE + 0.15, 1.3, 3, ROOF, ROOF + 1.7, "d"); for (const a of [STORE - 1.6, STORE]) for (const b of [1.4, 2.9]) s.bar(BLACK, P(a, b, ROOF), P(a, b, ROOF + 0.36), 0.08);
  for (const [a, b, u, v] of [[3, 9.5, 0.9, 2.6], [18, 27, 1.8, 3.9], [12, 14.6, 3, 4.2]]) face(s, "dull #84433b", [0, 0, 1], P(a, u, ROOF + 0.012), P(b, u + 0.3, ROOF + 0.012), P(b - 1, v, ROOF + 0.012), P(a + 0.6, v - 0.2, ROOF + 0.012)); box(s, "metal #b9c2c6", 12.6, 20.6, -0.5, 0, TOP - 0.1, TOP + 0.16, "d");
}

// ---------------------------------------------------------------- the shop in the middle
const PANEL = 44.25, HIGH = 52.15;
function shop(s, l, G) {
  const { P, face, box, pane, ribbed } = G, A = STORE + 0.15, B = SHOP, MID = (A + B) / 2, side = 50.75, z = (a) => side + 0.75 * (1 - abs(a - MID) / ((B - A) / 2)), D = 37.6;
  for (const o of [s, l]) {
    box(o, TAN, A + 0.25, B - 0.3, 0.1, 0.45, PANEL + 0.25, HIGH - 0.22, "wud"); box(o, BLACK, A, A + 0.25, 0.02, 0.5, PANEL, HIGH, "d"); box(o, BLACK, B - 0.3, B, 0.02, 0.5, PANEL, HIGH + 0.3, "d"); box(o, BLACK, A + 0.25, B - 0.3, 0.02, 0.5, HIGH - 0.22, HIGH, ""); box(o, BLACK, A + 0.25, B - 0.3, 0.02, 0.5, PANEL, PANEL + 0.25, "");
    pane(o, BACKING, "w", 0.46, A, B, side - 0.4, HIGH - 0.1); box(o, "paint #cfc9bc", A, B, 0.5, D, PANEL, side, "eud"); face(o, SOFFIT, [0, 0, -1], P(A, 0.4, PANEL), P(B, 0.4, PANEL), P(B, BACK, PANEL), P(A, BACK, PANEL)); pane(o, o === s ? DARK : "dull #75695a", "e", BACK, A, B, 38.9, PANEL); box(o, "paint #cfc9bc", A, B, BACK, D, 38.9, PANEL, "eudn");
    for (const [t, d] of [[0.5, -1], [D, 1]]) face(o, "metal #bdb8ae", [0, d, 0], P(A, t, side - 0.05), P(B, t, side - 0.05), P(MID, t, z(MID)));
    for (let i = 0; i < 5; i += o === s ? 1 : 2) pillar(o, G, A + 0.4 + i * ((B - A - 0.85) / 4), 0.5, 0.7, 0.7, PANEL, POST);
  }
  // Dark lines across the blank panel, broken in the middle.
  for (const [a, b, h] of [[37.7, 42.4, 48.4], [37.7, 41.2, 47.95], [37.7, 40.6, 47.5], [57.4, 61.4, 48.4], [55.9, 61.4, 47.95], [58.6, 61.4, 47.5], [44.6, 47.3, 45.6], [51, 54.4, 51.05]]) for (const o of [s, l]) if (o === s) pane(o, STRIPE, "e", 0.085, a, b, h - 0.07, h + 0.07);
  pane(s, "paint #a98465", "e", 0.09, A + 0.25, B - 0.3, 49.6, 49.63); for (const x of [43.6, 49.6, 55.6]) pane(s, "paint #a98465", "e", 0.09, x, x + 0.03, PANEL + 0.25, HIGH - 0.22);
  // Under the portal: blank boards over three wide shutters.
  shutters(s, G, A + 0.3, B - 0.4, 5, 42.35, 6); for (const [a, b] of [[38.2, 45.8], [46.3, 53.6], [54.1, 61.3]]) { box(s, BEIGE, a, b, BACK - 0.3, BACK, 42.5, 43.8, "wd"); pane(s, "lamp #ffe2ae", "e", BACK - 0.02, a + 0.6, b - 0.6, 43.95, 44.03); }
  // Two slopes of ribbed metal that has gone grey, with paler sheets let in, a cap on the ridge and a seam across.
  for (const [a, b] of [[A, MID], [MID, B]]) { ribbed(s, [TIN, TIN2], a, b, 0.5, D, z, 0.6); face(l, TIN2, [0, 0, 1], P(a, 0.5, z(a)), P(b, 0.5, z(b)), P(b, D, z(b)), P(a, D, z(a))); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const a = A + 1.9 + i * 6.1 + (i > 1 ? 0.7 : 0), t = 2.4 + k * 8.9 + (i % 2) * 1.2; if (hash(i, k + 3) > 0.12) face(s, "metal #c3bfb4", [0, 0, 1], P(a, t, z(a) + 0.115), P(a + 0.62, t, z(a + 0.62) + 0.115), P(a + 0.62, t + 5.4, z(a + 0.62) + 0.115), P(a, t + 5.4, z(a) + 0.115)); }
  for (const o of [s, l]) for (const e of [-1, 1]) { face(o, CAP, [0, 0, 1], P(MID, 0.5, z(MID) + 0.2), P(MID + e * 0.42, 0.5, z(MID + 0.42) + 0.13), P(MID + e * 0.42, D, z(MID + 0.42) + 0.13), P(MID, D, z(MID) + 0.2)); if (o === s) face(s, CAP, [0, 0, 1], P(MID, 21.8, z(MID) + 0.16), P(e < 0 ? A + 0.4 : B - 0.4, 21.8, z(A + 0.4) + 0.13), P(e < 0 ? A + 0.4 : B - 0.4, 22.35, z(A + 0.4) + 0.13), P(MID, 22.35, z(MID) + 0.16)); }
  for (const o of [s, l]) { box(o, LIGHT2, B - 0.9, B + 0.9, 7.2, D, 50.5, 51.15, "d"); }
  // Rows of big coolers and a tin shed.
  const units = [[42.1, 7.6, UNIT3, 2], [42.4, 11.2, UNIT2, 1], [41.9, 15.1, UNIT3, 2], [56.4, 12.8, UNIT3, 2], [56.8, 16.6, UNIT, 1], [56.6, 20.4, UNIT3, 2], [44.2, 26.6, UNIT, 2]];
  for (const [a, t, m, f] of units) { cooler(s, G, a, t, 3.9, 2.1, z(a) + 0.12, 1.75, m, f); if (f > 1) box(l, m, a, a + 3.9, t, t + 2.1, z(a), z(a) + 1.9, "wd"); }
  for (const o of [s, l]) { const [a, b, u, v, g] = [57.7, 61, 5.6, 8.6, 50.8]; box(o, "metal #b5afa3", a, b, u, v, g, g + 2.55, "ud"); face(o, LIGHT, [0, -0.1, 1], P(a - 0.25, u - 0.3, g + 2.45), P(b + 0.25, u - 0.3, g + 2.45), P(b + 0.25, v + 0.3, g + 2.8), P(a - 0.25, v + 0.3, g + 2.8)); for (const [e, d] of [[a, -1], [b, 1]]) face(o, "metal #b5afa3", [d, 0, 0], P(e, u, g + 2.5), P(e, v, g + 2.5), P(e, v, g + 2.77)); }
  pane(s, "metal #7d868b", "w", 8.62, 58, 59.2, 50.95, 53.1); pane(s, "metal #7d868b", "w", 8.62, 59.4, 60.6, 50.95, 53.1); pane(s, "metal #7d868b", "e", 5.58, 58, 59.1, 50.95, 53); pane(s, "metal #7d868b", "e", 5.58, 59.6, 60.7, 50.95, 53);
  for (let k = 0; k < 5; k++) s.bar("metal #8a8377", P(A + 3 + k * 4.9, 0.5, HIGH - 0.4), P(A + 3 + k * 4.9, 2.4, z(A + 3 + k * 4.9) + 0.05), 0.07);
}

// ---------------------------------------------------------------- the shop at Calle Hidalgo
function corner(s, l, G) {
  const { P, face, box, pane, ribbed } = G, A = SHOP, TALL = HIGH + 0.4, D = 37, south = (t) => END + SKEW * t, WELL = 48.7, W = 7.3, S0 = A + 0.9, S1 = 83.2, MID = (S0 + S1) / 2, side = 50.35, z = (a) => side + 1.55 * (1 - abs(a - MID) / ((S1 - S0) / 2)), RET = 8.5;
  /** A piece of the wall along Hidalgo, which runs a little askew. */
  const wall = (o, m, t0, t1, z0, z1, out = 0) => face(o, m, [1, 0, 0], P(south(t0) + out, t0, z0), P(south(t1) + out, t1, z0), P(south(t1) + out, t1, z1), P(south(t0) + out, t0, z1));
  for (const o of [s, l]) {
    const fine = o === s;
    // A tall blank panel of cream boards turns the corner. Behind it lies an open well for machines.
    pane(o, CREAM, "e", 0, A + 0.05, END, PANEL, TALL); wall(o, CREAM, 0, RET, PANEL, TALL); pane(o, BACKING, "w", 0.35, A, END - 0.4, WELL, TALL); face(o, BACKING, [-1, 0, 0], P(END - 0.4, 0.35, WELL), P(END - 0.95, RET, WELL), P(END - 0.95, RET, TALL), P(END - 0.4, 0.35, TALL));
    face(o, CAP, [0, 0, 1], P(A, 0, TALL), P(END, 0, TALL), P(END - 0.4, 0.35, TALL), P(A, 0.35, TALL)); face(o, CAP, [0, 0, 1], P(END, 0, TALL), P(south(RET), RET, TALL), P(END - 0.95, RET, TALL), P(END - 0.4, 0.35, TALL)); face(o, CREAM, [0, 1, 0], P(south(RET), RET, 48.9), P(END - 0.95, RET, 48.9), P(END - 0.95, RET, TALL), P(south(RET), RET, TALL)); if (fine) pane(s, BLACK, "e", -0.015, A + 0.05, A + 0.3, PANEL, TALL);
    face(o, "concrete #8d8a84", [0, 0, 1], P(A, 0.35, WELL), P(END - 0.4, 0.35, WELL), P(END - 0.9, W, WELL), P(A, W, WELL)); pane(o, LIGHT2, "e", W, S0 - 0.9, S1 + 0.6, WELL, side); face(o, LIGHT2, [0, -1, 0], P(S0, W, side), P(S1, W, side), P(MID, W, z(MID))); pane(o, "metal #bdb8ae", "n", A + 0.02, 0.5, W, WELL, HIGH);
    face(o, SOFFIT, [0, 0, -1], P(A, 0, PANEL), P(END, 0, PANEL), P(south(BACK), BACK, PANEL), P(A, BACK, PANEL)); pane(o, fine ? DARK : "dull #75695a", "e", BACK, A, south(BACK), 38.9, PANEL);
    // The lower wall on Hidalgo, its flat edge of roof and the back.
    wall(o, "paint #ded9cd", BACK, D, 38.9, 49.2); wall(o, "paint #ded9cd", RET - 0.05, D, 49.1, 49.3); face(o, "concrete #cbc7bd", [0, 0, 1], P(S1, W, 49.25), P(south(W), W, 49.25), P(south(D), D, 49.25), P(S1, D, 49.25)); face(o, "paint #ded9cd", [1, 0, 0], P(S1, W, 49.2), P(S1, D, 49.2), P(S1, D, side), P(S1, W, side));
    pane(o, "paint #cfc9bc", "w", D, A, south(D), 38.9, 49.25); pane(o, "paint #cfc9bc", "w", D, A, S1, 49.2, side); face(o, "paint #cfc9bc", [0, 1, 0], P(S0, D, side), P(S1, D, side), P(MID, D, z(MID)));
    for (let i = 0; i < 6; i += o === s ? 1 : 5) pillar(o, G, A + 0.7 + i * 4.72, 0.4, 0.55, 0.6, PANEL, COLUMN);
    // Two rooms of sheet metal, one of them green, on the edge toward Hidalgo.
    for (const [a, b, m] of [[13.5, 17.2, "metal #8fa7a2"], [19.4, 24.2, "metal #1f8a63"]]) { box(o, m, 83.3, 84.7, a, b, 49.25, 51.2, "ud"); face(o, LIGHT2, [0.15, 0, 1], P(82.9, a - 0.3, 51.55), P(85.05, a - 0.3, 51.1), P(85.05, b + 0.3, 51.1), P(82.9, b + 0.3, 51.55)); }
  }
  // Brown strips of many lengths between the boards.
  for (let r = 0; r < 12; r++) { const h = PANEL + 0.5 + r * 0.66; pane(s, "paint #cdbf9f", "e", -0.008, A + 0.3, END, h - 0.012, h + 0.012); for (let k = 0; k < 3; k++) { const a = A + 0.6 + hash(r, k) * 21, b = min(END - 0.05, a + 1.2 + 4.2 * hash(k + 5, r)); if (hash(r + 9, k) > 0.35 && !(h > 47.2 && h < 50.6 && b > 67.5 && a < 81)) pane(s, STRIPE, "e", -0.014, a, b, h - 0.075, h + 0.075); } if (r % 2) wall(s, STRIPE, 0.4 + 5 * hash(r, 4), 2.2 + 5.8 * hash(r, 4), h - 0.075, h + 0.075, 0.014); }
    // Slanting struts hold the panel up, over two long rows of dark machines.
  for (let i = 0; i < 7; i++) { const a = A + 1.4 + i * 3.4; s.bar("metal #7d5f4d", P(a, 0.4, TALL - 0.2), P(a + 2, W - 0.6, WELL + 0.3), 0.09); s.bar("metal #8e8a83", P(a, 0.42, WELL), P(a, 0.42, TALL - 0.1), 0.08); }
  for (const a of [A + 2.2, A + 12.4]) { for (let k = 0; k < 5; k++) cooler(s, G, a + k * 1.75, 2.6, 1.55, 1.1, WELL + 0.25, 1.35, "metal #4a5560", 1); box(l, "metal #4a5560", a, a + 8.6, 2.6, 3.7, WELL, WELL + 1.6, "d"); s.bar("metal #6c6a64", P(a - 0.3, 3.1, WELL + 0.18), P(a + 9, 3.1, WELL + 0.18), 0.9, 0.12); }
  // The wide pale roof: sheets that fall from the ridge to both sides.
  for (const [a, b] of [[S0, MID], [MID, S1]]) { ribbed(s, [LIGHT, LIGHT2], a, b, W - 0.25, D, z, 0.75, true, 0.08); face(l, LIGHT, [0, 0, 1], P(a, W - 0.25, z(a)), P(b, W - 0.25, z(b)), P(b, D, z(b)), P(a, D, z(a))); }
  for (const e of [-1, 1]) for (const o of [s, l]) face(o, CAP, [0, 0, 1], P(MID, W - 0.3, z(MID) + 0.17), P(MID + e * 0.35, W - 0.3, z(MID + 0.35) + 0.11), P(MID + e * 0.35, D, z(MID + 0.35) + 0.11), P(MID, D, z(MID) + 0.17)); for (const a of [67.6, 78.4]) face(s, "metal #dcd9d0", [0, 0, 1], P(a, W, z(a) + 0.09), P(a + 0.9, W, z(a + 0.9) + 0.09), P(a + 0.9, D, z(a + 0.9) + 0.09), P(a, D, z(a) + 0.09));
  // Openings on Hidalgo: barred windows above and shutters below, as an earlier photo shows them. Shutters under the portal.
  for (let i = 0; i < 6; i++) { const a = 9.6 + i * 3.1; wall(s, PANE, a, a + 2.7, 45.6, 47.7, 0.02); for (let k = 0; k <= 4; k++) wall(s, FRAME, a + k * 0.675 - 0.05, a + k * 0.675 + 0.05, 45.5, 47.8, 0.05); for (const h of [45.55, 46.65, 47.75]) wall(s, FRAME, a - 0.05, a + 2.75, h - 0.05, h + 0.05, 0.05); } wall(l, PANE, 9.6, 27.8, 45.6, 47.7, 0.03);
  for (let i = 0; i < 6; i++) { const a = 6.4 + i * 5, g = G.G(END, a + 2); wall(s, SHUT, a, a + 4, g, g + 2.9, 0.02); for (let k = 1; k < 5; k++) wall(s, SLAT, a, a + 4, g + k * 0.58 - 0.03, g + k * 0.58 + 0.03, 0.035); }
  shutters(s, G, A + 0.4, END - 0.6, 5, 42.7, 6); box(s, "paint #cfc3ac", A + 0.2, END - 0.6, BACK - 0.25, BACK, 42.75, 43.6, "wd"); for (const a of [66, 74, 82]) pane(s, "lamp #ffe2ae", "e", BACK - 0.02, a, a + 1.6, 43.8, 43.88);
}

// ---------------------------------------------------------------- the low houses behind the store
/** Its front on Ángel Flores is set in line with the houses beside it, because the map has one corner standing 2 m out on the sidewalk. */
const YARD = [[2959, 1052], [2966.5, 1052.5], [2963.5, 1081], [2970, 1081.5], flat(-1.9, 38.6), [2950, 1090], [2951, 1077], [2956.5, 1077.5]], HUT = [[2954.5, 1048.5], [2959.5, 1049], [2958, 1059], [2953, 1058]];
function behind(s, l, K, G) {
  for (const [ring, top] of [[YARD, 47.4], [HUT, 43.7]]) {
    const r = K.ccw(ring);
    for (const o of [s, l]) { r.forEach((p, i) => { const q = r[(i + 1) % r.length]; o.quad("paint #e4dfd4", [p[0], 38.8, -p[1]], [q[0], 38.8, -q[1]], [q[0], top + 0.45, -q[1]], [p[0], top + 0.45, -p[1]]); if (o === s) s.bar("paint #d6d0c4", [p[0], top + 0.45, -p[1]], [q[0], top + 0.45, -q[1]], 0.2, 0.12); }); K.lid(o, "concrete #a9b0b1", r, top); }
  }
  for (const [s0, t0, a, m] of [[4.5, 42, 1.7, UNIT], [8, 47, 1.7, UNIT2], [11, 41.4, 1.4, UNIT], [14.5, 50, 1.6, UNIT3], [26, 44.5, 1.5, UNIT]]) cooler(s, G, s0, t0, a, 1.1, 47.42, 1, m, 1);
  for (const [a, b] of [[7, 52], [9, 52.2], [31, 45.6]]) for (const o of [s]) G.lathe(o, "plain #2c2d2e", a, b, [[0.55, 47.4], [0.58, 48.5], [0.2, 48.85]], o === s ? 9 : 5);
}

// ---------------------------------------------------------------- the sidewalk
/** A tall white post with one arm over the avenue. */
function mast(s, l, G, a, t) {
  const g = G.G(a, t), Q = (d, h) => G.P(a, t + d, g + h); G.box(s, "concrete #b9b4aa", a - 0.22, a + 0.22, t - 0.22, t + 0.22, g, g + 0.3, "d"); s.skin(MAST, [[0.1, 0.25], [0.055, 9.2]].map(([r, h]) => Array.from({ length: 6 }, (_, i) => { const w = (i / 6) * 2 * PI, [x, y] = flat(a, t); return [x + r * cos(w), g + h, -(y + r * sin(w))]; })));
  s.bar(MAST, Q(0, 9.1), Q(-2.6, 9.3), 0.06); s.bar("metal #d7d8d6", Q(-2.4, 9.33), Q(-3.15, 9.35), 0.26, 0.1); G.face(s, "lamp #ffe9bd", [0, 0, -1], ...[[-0.1, -2.5], [0.1, -2.5], [0.1, -3.1], [-0.1, -3.1]].map(([u, v]) => G.P(a + u, t + v, g + 9.26))); l.bar("lamp #ffe9bd", Q(-2.4, 9.3), Q(-3.1, 9.3), 0.24, 0.1);
}
/** A lower post with a bent head, as along Ángel Flores. */
function lantern(s, G, a, t) { const g = G.G(a, t), Q = (d, h) => G.P(a - d, t, g + h); G.box(s, "dull #3a3835", a - 0.3, a + 0.3, t - 0.3, t + 0.3, g, g + 0.4, "d"); s.bar(MAST, Q(0, 0.3), Q(0, 5.2), 0.11); s.bar(MAST, Q(0, 5.2), Q(0.25, 5.4), 0.1); s.bar(MAST, Q(0.2, 5.42), Q(0.95, 5.42), 0.22, 0.1); G.face(s, "lamp #ffd9a0", [0, 0, -1], ...[[0.35, -0.09], [0.92, -0.09], [0.92, 0.09], [0.35, 0.09]].map(([d, w]) => G.P(a - d, t + w, g + 5.35))); }
/** A tree in a square pit: a bent trunk, a few branches and clumps of leaves with loose sprays. */
function tree(s, l, G, a, t, high, r, seed) {
  const g = G.G(a, t), X = (u, v, h) => G.P(a + u, t + v, g + h), lean = [0.3 * (hash(seed) - 0.5), 0.3 * (hash(seed, 1) - 0.5)], fork = high * 0.42; G.pave(s, "dull #5b5248", [[a - 0.55, t - 0.55], [a + 0.55, t - 0.55], [a + 0.55, t + 0.55], [a - 0.55, t + 0.55]], 0.135);
  s.bar(BARK, X(0, 0, 0), X(...lean, fork), 0.05 + high * 0.022);
  const n = 5; for (let k = 0; k < n; k++) {
    const w = (k / n) * 2 * PI + seed, d = k ? r * 0.55 : 0, c = [lean[0] + d * cos(w), lean[1] + d * sin(w), high * (k ? 0.66 + 0.14 * hash(seed, k) : 0.86)], q = r * (0.46 + 0.16 * hash(seed, k + 9)), m = LEAF[(k + floor(seed)) % 3]; s.bar(BARK, X(...lean, fork - 0.1), X(...c), 0.05);
    s.skin(m, [[0.5, -0.5], [1, -0.08], [0.82, 0.42], [0.3, 0.75]].map(([e, y], i) => Array.from({ length: 7 }, (_, j) => { const v = ((j + i * 0.5) / 7) * 2 * PI, o = 0.78 + 0.44 * hash(seed + j * 3 + i * 17, k), [x, yy, z] = X(c[0], c[1], c[2] + q * y * o); return [x + q * e * o * cos(v), yy, z - q * e * o * sin(v)]; })), { base: true });
    for (let i = 0; i < 12; i++) { const v = hash(seed + i, k + 20) * 6.28, u = hash(seed + i, k + 30) * 1.3 - 0.5, e = q * (1 + 0.3 * hash(seed + i, k + 40)), o = [c[0] + e * cos(v) * (1 - abs(u) * 0.5), c[1] + e * sin(v) * (1 - abs(u) * 0.5), c[2] + e * u * 0.8], y = 0.16 + 0.12 * hash(i, k), f = [X(o[0] - y, o[1], o[2]), X(o[0], o[1] - y, o[2] + y * 0.6), X(o[0] + y, o[1], o[2] + 0.05), X(o[0], o[1] + y, o[2] - y * 0.4)]; G.face(s, m, [0, 0, 1], ...f); }
  }
  if (seed > 20) l.skin(LEAF[seed % 3 | 0], [[0.6, 0.5], [1, 0.72], [0.35, 1]].map(([e, h]) => Array.from({ length: 5 }, (_, i) => { const w = (i / 5) * 2 * PI, [x, y, z] = X(0, 0, high * h); return [x + r * e * cos(w), y, z - r * e * sin(w)]; })), { base: true });
}
function sidewalk(s, l, K, G) {
  const { P, face, box, pave, lathe } = G, edge = (t) => 88.7 + SKEW * t, R = 2.2;
  const round = [[FLORES, CURB + R], [FLORES + R * 0.3, CURB + R * 0.3], [FLORES + R, CURB]], turn = [[edge(0) - 1.6, CURB], [edge(0) - 0.45, CURB + 0.5], [edge(0), CURB + 1.6]];
  for (const o of [s]) {
    pave(o, PAVING, [[-0.4, CURB], [edge(0) - 1.6, CURB], ...turn.slice(1), [edge(0), -0.4], [-0.4, -0.4]], 0.12); pave(o, TILE, [...round.slice(0, 2), [FLORES + R, CURB], [-0.4, CURB], [-0.4, 0.9], [FLORES, 0.9]], 0.12); pave(o, TILE, [[FLORES, 0.9], [0.9, 0.9], [0.9, 39], [FLORES, 39]], 0.12);
    pave(o, TILE, [[FLORES, 39], [-1.7, 39], [-1.8, 57.4], [FLORES, 57.4]], 0.12);
    pave(o, PAVING, [[END - 0.6, -0.4], [edge(0), -0.4], [edge(37), 37], [83.6, 37]], 0.12); pave(o, FLOOR, [[-0.4, -0.4], [END, -0.4], [END - 0.1, BACK + 0.1], [0.98, BACK + 0.1], [0.98, 6.6], [-0.4, 6.6]], 0.2);
  }
  for (const [m, q] of [[PAVING, [[-0.4, CURB], [88.7, CURB], [86.5, 37], [83.6, 37], [END, BACK], [-0.4, BACK]]], [TILE, [[FLORES, CURB], [-0.4, CURB], [0.9, 39], [FLORES, 39]]]]) for (let i = 1; i + 1 < q.length; i++) G.face(l, m, [0, 0, 1], ...[q[0], q[i], q[i + 1]].map(([a, b]) => P(a, b, G.G(a, b) + 0.12)));
  // Joints in the concrete, the white edge of the step, and a curb with a yellow line.
  for (let a = 2.6; a < 87; a += 3.05) pave(s, JOINT, [[a, CURB + 0.1], [a + 0.05, CURB + 0.1], [a + 0.05, -0.42], [a, -0.42]], 0.128); pave(s, JOINT, [[-0.3, -2.2], [87.5, -2.2], [87.5, -2.15], [-0.3, -2.15]], 0.128); for (let a = 2.4; a < 38; a += 1.8) pave(s, "stone #ab9b7e", [[FLORES + 0.1, a], [0.68, a], [0.68, a + 0.05], [FLORES + 0.1, a + 0.05]], 0.128);
  const line = (list, m, w, h, lift, off = 0) => { for (let i = 0; i + 1 < list.length; i++) { const [p, q] = [list[i], list[i + 1]], n = max(1, near(hypot(q[0] - p[0], q[1] - p[1]) / 7)); for (let k = 0; k < n; k++) { const at = (x) => { const a = p[0] + (q[0] - p[0]) * x, b = p[1] + (q[1] - p[1]) * x; return P(a, b - off, G.G(a, b) + lift); }; s.bar(m, at(k / n), at((k + 1) / n), w, h); } } };
  const kerb = [[FLORES, 57.4], round[0], round[1], round[2], ...turn, [edge(37), 37]]; line(kerb, KERB, 0.24, 0.3, 0.02); line([[FLORES + R + 0.3, CURB], [edge(0) - 1.7, CURB]], YELLOW, 0.1, 0.06, 0.05, 0.17); line([[-0.42, 6.6], [-0.42, -0.42], [END, -0.42]], "stone #e4dfd3", 0.12, 0.14, 0.14);
  for (const a of [3.8, 20.4, 37.3, 53.8, 70.4, 86.6]) mast(s, l, G, a, CURB + 0.75);
  [[8.4, 3.9, 1.1], [15.2, 4.6, 1.5], [25.6, 4.4, 1.4], [32, 3.7, 1.1], [43.4, 4.8, 1.6], [49.4, 3.6, 1], [60.2, 4.3, 1.4], [66.2, 3.8, 1.1], [77.6, 4.5, 1.4], [82.4, 3.5, 1]].forEach(([a, h, r], i) => tree(s, l, G, a, CURB + 0.85, h, r, i * 1.7 + 1)); for (const [t, h, r, i] of [[15.5, 6.2, 2.1, 21], [21.5, 5.8, 1.9, 23], [30.5, 5.6, 1.8, 26]]) tree(s, l, G, FLORES + 1, t, h, r, i);
  for (const t of [9.2, 18.4, 27.4, 36.4, 46]) lantern(s, G, FLORES + 0.8, t); for (const t of [12.4, 13.9, 23.6, 25.1, 33, 34.5]) { const g = G.G(FLORES + 0.4, t); lathe(s, BLACK, FLORES + 0.45, t, [[0.09, g], [0.09, g + 0.95], [0.03, g + 1]], 6); }
  // Benches of white iron, a few bins, black cones at the corner, and the bare mast of the traffic light.
  for (const a of [11.6, 28.6, 46.2, 56.6, 73.6]) { const t = CURB + 1.25, g = G.G(a, t) + 0.12; box(s, MAST, a - 0.75, a + 0.75, t - 0.22, t + 0.22, g + 0.42, g + 0.48); for (const e of [-0.6, 0.6]) { s.bar(MAST, P(a + e, t - 0.2, g), P(a + e * 1.05, t - 0.2, g + 0.44), 0.05); s.bar(MAST, P(a + e, t + 0.2, g), P(a + e * 1.05, t + 0.2, g + 0.44), 0.05); } }
  for (const a of [13.8, 40.2, 63.4]) { const t = CURB + 0.8, g = G.G(a, t) + 0.1; box(s, MAST, a - 0.24, a + 0.24, t - 0.2, t + 0.2, g + 0.3, g + 0.95); for (const e of [-0.18, 0.18]) s.bar(MAST, P(a + e, t, g), P(a + e, t, g + 0.32), 0.05); }
  for (const [a, t] of [[-3.8, 0.2], [-3.7, -1.3], [-3, -2.9], [-1.6, -3.7], [0.2, -3.8], [87.6, -2.4], [88, -1]]) { const g = G.G(a, t); lathe(s, "dull #242424", a, t, [[0.27, g + 0.1], [0.26, g + 0.2], [0.14, g + 0.7], [0.1, g + 0.76]], 7); }
  for (const o of [s]) { const a = -2.6, t = CURB + 1.3, g = G.G(a, t); o.bar(BLACK, P(a, t, g), P(a, t, g + 5.7), 0.17); o.bar(BLACK, P(a, t, g + 5.55), P(a, t - 5.6, g + 6.1), 0.12); if (o === s) { s.bar(BLACK, P(a, t - 4.2, g + 5.7), P(a, t - 5.5, g + 5.83), 0.3, 0.36); for (let k = 0; k < 4; k++) lathe(s, "dull #55564a", a - 0.02, t - 4.35 - k * 0.33, [[0.1, g + 5.42], [0.1, g + 5.5]], 6, { base: true }); box(s, "dull #3a3835", a - 0.25, a + 0.25, t - 0.25, t + 0.25, g, g + 0.18, "d"); } }
}

/** The whole side of the avenue. */
export function obregonWest(K) {
  const s = K.shape(), light = K.shape(), G = tools(K); store(s, light, G); shop(s, light, G); corner(s, light, G); behind(s, light, K, G); sidewalk(s, light, K, G);
  const line = (list, t) => list.map((a) => [...flat(a, t), G.G(a, t) + 0.2]), floors = [{ width: 5.2, line: line([-0.2, 14, 28, 42, 56, 70, END - 0.6], 2.4) }];
  return { s, light, at: flat(73, CURB), floors };
}
/** The ways under the building. A way pushes people back at its sides, so the short ones between the pillars come first and end right behind them. Then come the ways along the portal, the avenue's sidewalk and the one on Ángel Flores. */
export function gates(LAT, LON, KX, KY) {
  const to = (s, t) => { const [x, y] = flat(s, t); return [LAT + y / KY, LON + x / KX].map((v) => near(v * 1e7) / 1e7); }, way = (width, height, a, b) => ({ width, height, ends: [to(...a), to(...b)] }), out = [];
  for (let i = 0; i < 7; i++) { const c = 0.45 + (i + 0.5) * 5.13; out.push(way(3.6, 5, [c, -2], [c, 1.6])); } for (let i = 0; i < 4; i++) { const c = STORE + 0.55 + (i + 0.5) * 6; out.push(way(4.6, 4.6, [c, -2], [c, 1.6])); } for (let i = 0; i < 5; i++) { const c = SHOP + 0.7 + (i + 0.5) * 4.72; out.push(way(3.6, 4.6, [c, -2], [c, 1.6])); }
  return [...out, way(3.8, 5, [-7, 3.05], [90, 3.05]), way(10, 5, [-7, -4.6], [91, -4.6]), way(5.4, 4, [-3.2, -10], [-3.2, 38.4])];
}
