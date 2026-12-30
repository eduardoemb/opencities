// Parque Las Riberas in Culiacán: the river park along the Tamazula and the Humaya, and the wood of Isla de Orabá.
// Paths, steps, footbridges, seats, bins, the playground and the skate park are placed from OpenStreetMap (ODbL). Colors, markings and equipment are drawn from photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0).
// Lettering, murals, sculptures and flags are left out. Keep them so.
import { readFileSync } from "node:fs";
import { inPlaza } from "./culiacan-asta.mjs";

const { PI, cos, sin, min, max, abs, floor, hypot, sign } = Math, TAU = 2 * PI;
const RIVER = JSON.parse(readFileSync(new URL("./culiacan-river.json", import.meta.url), "utf8"));
/** The park is over 3 km long, and one model may reach 500 m, so each stretch around a spot is its own. */
export const STRETCH = { isla: [2080, 1330], sauces: [2480, 1520], centro: [3000, 1550], malecon: [3560, 1650], oriente: [4080, 1950], humaya: [1900, 1800], "humaya-medio": [2080, 2500], "humaya-norte": [2200, 3300] };
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - floor(v); };
const ASPHALT = "concrete #4d4a4a", YELLOW = "paint #dba02b", DASH = "paint #e6e5df", POST = "paint #e9e9e6", LED = "lamp #fff3da", DARK = "metal #3a3d40", GREY = "metal #7d8285", CON = "concrete #bcb6ab", PINK = "concrete #cda294", RED = "paint #c5362c", GOLD = "paint #e8b21f", GREEN = "paint #3f8a4b", WOOD = "wood #8a6f52", DECK = "wood #6d4436", BARK = "dull #6f6252";
/** Each path: half its width, its top, how round its corners are, and the side of its lamps. */
const PATHS = { ride: { half: 2.5, top: ASPHALT, ease: 2, high: 0.08 }, spur: { half: 1.5, top: "concrete #a79f94", ease: 1, high: 0.07 }, stone: { half: 1.9, top: "stone #c0a08f", ease: 1, high: 0.075 }, walk: { half: 2.2, top: ASPHALT, ease: 1, high: 0.078 } };
/** Lamps stand on the land side in the photos, which is to the left (1) or the right (-1) of a line as it is mapped. */
const LAND = { w230787300: 1, w230787303: 1, w130533699: 1, w178601327: 1, w191964461: -1, w191964460: 1, w182516373: 1, w132768061: 1, w132768060: 1 };

const PAGES = (...p) => `Drawn from photos at ${p.map((v) => `https://www.sinaloa360.com/${v}/`).join(" and ")} (Miguel Angel Victoria / Sinaloa 360, CC BY 4.0).`, BASE = "Paths, seats and bins are from OpenStreetMap.", GUESS = "Path widths, lamp spacing and heights are estimated.", PARK = "parque-las-riberas-de-culiacan";
/** What each stretch draws from photos, and what is estimated. */
export const notes = {
  isla: `${BASE} ${PAGES("isla-oraba", "rio-tamazula")} The pink walk, lamps, roots, kiosk, hut, grey slab and floodlights are seen there, placed to about 8 m by fitting a camera. The north walk, table spots, roofs of the two shelters and bridge heights are estimated.`,
  sauces: `${BASE} ${PAGES(PARK, "rio-tamazula")} Markings, lamps, bins, playground and jetty are seen there. The spots of the playground and the jetty, the bay with a railing and all sizes are estimated.`,
  centro: `${BASE} ${PAGES(PARK, "rio-tamazula")} The round slab, the white ramps to the bridge, markings and lamps are seen there. ${GUESS} The mapped playground has no photo: it repeats the one farther west.`,
  malecon: `${BASE} ${PAGES(PARK)} No photo is placed here, so it repeats the markings, lamps and seats of the stretches to the west. ${GUESS} The round slab and the bay with a railing are estimated.`,
  oriente: `${BASE} ${PAGES(PARK)} No photo is placed here, so it repeats the markings, lamps and seats of the stretches to the west. ${GUESS} The bay with a railing and the tables are estimated.`,
  humaya: `${BASE} ${PAGES(PARK, "asta-bandera-monumental")} Markings, playground, skate park, wooden deck and stones are seen there. The west walk is moved onto the map's bank. Sizes, the deck's spot and the fence are estimated. The mural on the skate park is left out.`,
  "humaya-medio": `${BASE} ${PAGES(PARK)} The double yellow line, dashes and blank signs are seen beside this river. ${GUESS} The tables are estimated, and the west walk is moved onto the map's bank.`,
  "humaya-norte": `${BASE} ${PAGES(PARK)} The double yellow line, dashes and blank signs are seen beside this river. ${GUESS} The tables are estimated, and the west walk is moved onto the map's bank.`,
};
export function stretch(name) {
  return (K) => {
    const { xy, ground, pave, ccw, strip, lerp, len, scene, area, round } = K, s = K.shape(), light = K.shape(), both = [s, light], floors = [], trees = [];
    const up3 = ([x, y], h = 0) => [x, ground(x, y) + h, -y], own = (p) => Object.entries(STRETCH).reduce((a, [k, q]) => { const d = len(p, q); return d < a[1] ? [k, d] : a; }, ["", Infinity])[0], mine = (p) => own(p) === name && !inPlaza(p);
    const near = (p, d = 700) => len(p, STRETCH[name]) < d;
    const pairs = (r, from = 0) => { const o = []; for (let i = from; i + 1 < r.length; i += 2) o.push([r[i] / 2, r[i + 1] / 2]); return o; };
    const holds = ([x, y], r) => { let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) is = !is; } return is; };
    const waters = scene.water.map((r) => pairs(r)).filter((r) => r.some((p) => near(p, 6000))), isles = scene.islands.map((r) => pairs(r)).filter((r) => near(r[0])), wet = (p) => waters.some((r) => holds(p, r)) && !isles.some((r) => holds(p, r));
    const blocks = scene.buildings.map((b) => pairs(b, 2)).filter((r) => near(r[0]));
    const toLine = (p, q) => { let best = Infinity; for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], l = len(a, b) || 1, t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)); best = min(best, len(p, lerp(a, b, t))); } return best; };
    const roads = scene.roads.map((r) => ({ w: abs(r[0]) / 4, q: pairs(r, 1) })).filter((r) => r.q.some((p) => near(p)));

    /** Rounds the corners of a line, then drops points that a straight line passes within a few centimeters of. */
    const eased = (line, times) => {
      for (let n = 0; n < times; n++) line = [line[0], ...line.slice(1).flatMap((q, i) => [lerp(line[i], q, 0.25), lerp(line[i], q, 0.75)]), line.at(-1)];
      line = line.filter((p, i, a) => !i || len(p, a[i - 1]) > 0.4); const out = [line[0]]; let from = 0;
      for (let i = 2; i < line.length; i++) if (len(line[from], line[i]) > 26 || line.slice(from + 1, i).some((p) => toLine(p, [line[from], line[i]]) > 0.07)) { out.push(line[i - 1]); from = i - 1; }
      return [...out, line.at(-1)];
    };
    /** A line of spots, with points at a distance along it and to its left. */
    const track = (q) => {
      const far = [0]; for (let i = 1; i < q.length; i++) far.push(far[i - 1] + len(q[i - 1], q[i]));
      const side = q.map((p, i) => { const a = q[max(0, i - 1)], b = q[min(q.length - 1, i + 1)], l = len(a, b) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      const at = (t, o = 0) => { let i = 1; while (i < q.length - 1 && far[i] < t) i++; const k = min(1, max(0, (t - far[i - 1]) / (far[i] - far[i - 1] || 1))), p = lerp(q[i - 1], q[i], k), n = lerp(side[i - 1], side[i], k); return [p[0] + n[0] * o, p[1] + n[1] * o]; };
      return { l: far.at(-1), q, side, far, at, p: (t, o, h) => { const [x, y] = at(t, o); return [x, h, -y]; } };
    };
    /** Directions at a spot: `a` to the right of where it looks, `b` ahead, and up from the ground there. `turn` is a compass bearing. */
    const spot = ([x, y], turn, lift = 0) => { const w = (turn * PI) / 180, c = cos(w), d = sin(w), g = ground(x, y) + lift, flat = (a, b) => [x + a * c + b * d, y - a * d + b * c]; return { g, flat, P: (a, b, h) => { const [e, n] = flat(a, b); return [e, g + h, -n]; }, box: (t, m, a0, b0, a1, b1, h0, h1) => t.skin(m, [h0, h1].map((h) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => { const [e, n] = flat(a, b); return [e, g + h, -n]; })), { base: h0 > 0.1 }) }; };
    /** A surface between points that looks away from `from`, drawn on one side. */
    const face = (t, m, from, ...q) => K.away(t, m, from, ...q);
    const two = (t, m, ...q) => { t.quad(m, ...q); t.quad(m, ...[...q].reverse()); };
    const disc = ([x, y], r, n = 16, w = 0) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * TAU + w), y + r * sin((i / n) * TAU + w)]);

    /** A thin rod with three sides and open ends, for rails, limbs and pickets that no one sees end on. */
    const rod = (t, m, a, b, w) => { const d = K.sub(b, a), l = hypot(...d) || 1, k = d.map((v) => v / l), u = K.cross(k, abs(k[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]), n = hypot(...u), x = u.map((v) => v / n), y = K.cross(x, k), R = [0, 1, 2].map((i) => { const g = (i / 3) * TAU - PI / 2; return [0, 1, 2].map((j) => (x[j] * cos(g) + y[j] * sin(g)) * w * 0.6); }); for (let i = 0; i < 3; i++) { const p = R[i], q = R[(i + 1) % 3], at = (s0, o) => s0.map((v, j) => v + o[j]); t.quad(m, at(a, p), at(b, p), at(b, q), at(a, q)); } };
    // ------------------------------------------------ furniture
    /** The white lamp posts of the paths. The photos show a short flat arm on most, and a bowed head on the tall ones. */
    const lamp = (p, q, { high = 5.4, head = "flat", bin = false } = {}) => {
      const l = len(p, q) || 1, e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], g = ground(...p), arm = (k, h) => [p[0] + e[0] * k, g + h, -(p[1] + e[1] * k)];
      s.box(CON, p[0], -p[1], 0.42, 0.42, g - 0.1, g + 0.22); s.skin(POST, [round(0.085, g + 0.2, 6, p[0], -p[1]), round(0.055, g + high, 6, p[0], -p[1])]);
      if (head === "flat") { s.bar(POST, arm(0, high - 0.06), arm(0.55, high), 0.07); s.bar(POST, arm(0.5, high + 0.03), arm(1.15, high + 0.06), 0.28, 0.07); s.bar(LED, arm(0.55, high - 0.02), arm(1.1, high + 0.01), 0.22, 0.03); }
      else { const HOOD = head === "dark" ? "metal #4a4744" : POST; s.bar(POST, arm(0, high - 0.05), arm(0.35, high + 0.12), 0.07); s.skin(HOOD, [[0.2, 0.36, 0], [0.34, 0.2, 0.12], [0.1, 0.1, 0.2]].map(([a, b, h]) => Array.from({ length: 6 }, (_, i) => { const w = (i / 6) * TAU, u = 0.68 + (0.24 + a) * cos(w), v = b * sin(w); return [p[0] + e[0] * u - e[1] * v, g + high + 0.08 + h, -(p[1] + e[1] * u + e[0] * v)]; }))); s.bar(LED, arm(0.36, high + 0.06), arm(1, high + 0.06), 0.34, 0.03); }
      light.bar(LED, arm(0.5, high), arm(1.1, high), 0.24, 0.08);
      if (bin) litter(p, e);
    };
    /** The square grey bin of punched metal on a post. */
    const litter = (p, e) => { const g = ground(...p), at = (k, h) => [p[0] - e[0] * k, g + h, -(p[1] - e[1] * k)]; s.bar(GREY, at(0.3, 0.72), at(0.3, 1.32), 0.4, 0.4); s.bar(DARK, at(0.3, 1.3), at(0.3, 1.38), 0.44, 0.44); };
    /** Two round bins that hang side by side, as on the south bank. */
    const bins = (p, turn) => { const f = spot(p, turn); for (const a of [-0.36, 0.36]) { const [x, y] = f.flat(a, 0); s.skin(a < 0 ? "paint #3d6f52" : "paint #5c6165", [round(0.2, f.g + 0.25, 8, x, -y), round(0.25, f.g + 0.95, 8, x, -y)], { base: true }); s.skin(DARK, [round(0.21, f.g + 0.955, 8, x, -y), round(0.2, f.g + 0.96, 8, x, -y)]); } for (const a of [-0.7, 0, 0.7]) s.bar(DARK, f.P(a, 0, 0), f.P(a, 0, 1.05), 0.05); s.bar(DARK, f.P(-0.7, 0, 1.05), f.P(0.7, 0, 1.05), 0.05); };
    /** The white slatted seat on two concrete legs. */
    const seat = (p, turn) => { const f = spot(p, turn), W = "paint #dcdad3"; for (const b of [-0.17, 0, 0.17]) s.bar(W, f.P(-0.95, b, 0.46), f.P(0.95, b, 0.46), 0.14, 0.05); for (const h of [0.66, 0.85]) s.bar(W, f.P(-0.95, -0.3 - (h - 0.6) * 0.25, h), f.P(0.95, -0.3 - (h - 0.6) * 0.25, h), 0.04, 0.14); for (const a of [-0.7, 0.7]) { f.box(s, CON, a - 0.07, -0.26, a + 0.07, 0.24, -0.1, 0.44); s.bar(CON, f.P(a, -0.27, 0.4), f.P(a, -0.38, 0.92), 0.08); } };
    /** A picnic table of concrete with painted benches, on a small slab. */
    const table = (p, turn, top = "paint #3f6f9c", side = RED, slab = true) => { const f = spot(p, turn); if (slab) pave(s, ccw([[-1.5, -1.4], [1.5, -1.4], [1.5, 1.4], [-1.5, 1.4]].map((v) => f.flat(...v))), CON, 0.07); f.box(s, CON, -0.5, -0.16, 0.5, 0.16, -0.1, 0.7); f.box(s, top, -0.9, -0.4, 0.9, 0.4, 0.7, 0.78); for (const b of [-0.75, 0.75]) { f.box(s, side, -0.85, b - 0.16, 0.85, b + 0.16, 0.38, 0.46); for (const a of [-0.55, 0.55]) f.box(s, CON, a - 0.08, b - 0.12, a + 0.08, b + 0.12, -0.1, 0.38); } };
    /** The white posts with a blank plate at the edge of the path. Their text is left out. */
    const plate = (p, turn, tone = "paint #e7e5de") => { const f = spot(p, turn); s.bar(POST, f.P(0, 0, 0), f.P(0, 0, 2.1), 0.07); f.box(s, tone, -0.3, 0.03, 0.3, 0.06, 1.35, 2.05); };
    const rocks = (line, from, to, step, seed) => { for (let t = from, k = 0; t < to; t += step * (0.7 + 0.6 * hash(k, seed)), k++) { const [x, y] = line.at(t, 1.6 * (hash(k, seed + 1) - 0.5)), r = 0.3 + 0.5 * hash(k, seed + 2), g = ground(x, y), w = hash(k, seed + 3) * TAU, ring = (q, h) => Array.from({ length: 5 }, (_, i) => { const a = w + (i / 5) * TAU, e = q * (0.8 + 0.4 * hash(i, k + seed)); return [x + e * cos(a), g + h, -(y + e * sin(a))]; }); s.skin(k % 3 ? "stone #8d8577" : "stone #a39a8a", [ring(r, -0.2), ring(r * 0.95, r * 0.35), ring(r * 0.45, r * 0.75)]); } };

    // ------------------------------------------------ playgrounds
    /** The tower of the photos: red posts, yellow panels with a round opening, a pointed yellow roof, one straight slide and one that turns, stairs, and monkey bars. */
    const tower = (p, turn, { panel = GOLD, frame = RED, slide = GOLD, tunnel = false } = {}) => {
      const f = spot(p, turn), { P } = f, H = 1.5;
      pave(s, ccw([[-6, -4.2], [6.5, -4.2], [6.5, 5.6], [-6, 5.6]].map((v) => f.flat(...v))), "dull #b89c72", 0.06); pave(light, ccw([[-6, -4.2], [6.5, -4.2], [6.5, 5.6], [-6, 5.6]].map((v) => f.flat(...v))), "dull #b89c72", 0.06);
      for (const [a, b, h, roof] of [[0, 0, H, true], [2.6, 0, 1.1, false]]) {
        for (const i of [-0.75, 0.75]) for (const j of [-0.75, 0.75]) s.bar(frame, P(a + i, b + j, 0), P(a + i, b + j, roof ? h + 1.95 : h + 1), 0.11);
        f.box(s, "paint #5a4a3c", a - 0.75, b - 0.75, a + 0.75, b + 0.75, h - 0.08, h);
        if (roof) { for (const t of both) t.skin(slide, [[1.05, h + 1.9], [0.06, h + 2.95]].map(([r, k]) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([i, j]) => P(a + i, b + j, k))), { base: true }); for (const j of [-0.72, 0.72]) s.bar(panel, P(a - 0.7, b + j, h + 1.72), P(a + 0.7, b + j, h + 1.72), 0.05, 0.3); }
        // Panels with an arched opening: two cheeks, and a sill below.
        for (const [i, j, u] of [[0, roof ? -0.75 : 0.75, 0], [0, roof ? 0.75 : -0.75, 0]]) if (!(roof && j > 0)) for (const e of [-1, 1]) s.bar(panel, P(a + e * 0.52, b + j, h + 0.42), P(a + e * 0.72, b + j, h + 0.42), 0.05, 0.84), s.bar(panel, P(a - 0.7, b + j, h + 0.12), P(a + 0.7, b + j, h + 0.12), 0.05, 0.24), s.bar(panel, P(a - 0.7, b + j, h + 0.78), P(a + 0.7, b + j, h + 0.78), 0.05, 0.12);
      }
      s.bar(frame, P(0.75, 0, H - 0.06), P(1.85, 0, 1.08), 0.9, 0.07); for (const j of [-0.45, 0.45]) s.bar(GOLD, P(0.75, j, H + 0.7), P(1.85, j, 1.85), 0.05);
      // The straight slide ahead, with its sides.
      { const q = [[0.75, H], [1.1, H - 0.12], [3.1, 0.35], [3.7, 0.25]]; for (let i = 0; i + 1 < q.length; i++) { const [[b0, h0], [b1, h1]] = [q[i], q[i + 1]]; s.bar(slide, P(0, b0, h0), P(0, b1, h1), 0.56, 0.05); for (const a of [-0.29, 0.29]) s.bar(slide, P(a, b0, h0 + 0.12), P(a, b1, h1 + 0.12), 0.05, 0.24); } }
      // The slide that turns, from the low deck.
      { let last = null; for (let k = 0; k <= 7; k++) { const w = -PI / 2 + (k / 7) * PI * 1.25, c = [3.35 + 0.05, 1.05], q = [c[0] + 0.95 + 1.15 * cos(PI - w * 0 - (k / 7) * PI * 1.25) - 0.2, c[1] - 1.05 + 1.15 * sin((k / 7) * PI * 1.25), 1.1 - k * 0.12]; if (last) { s.bar(tunnel ? GREEN : slide, P(...last), P(...q), tunnel ? 0.75 : 0.6, tunnel ? 0.7 : 0.06); if (!tunnel) for (const h of [0.12]) s.bar(slide, P(last[0] + 0.3, last[1], last[2] + h), P(q[0] + 0.3, q[1], q[2] + h), 0.05, 0.24); } last = q; } }
      for (let k = 0; k < 5; k++) f.box(s, GREEN, -1.1 - k * 0.27, -0.4, -0.8 - k * 0.27, 0.4, H - 0.3 - k * 0.27, H - 0.24 - k * 0.27); for (const b of [-0.45, 0.45]) { s.bar(GREEN, P(-0.75, b, H - 0.15), P(-2.3, b, 0), 0.07, 0.16); s.bar(GOLD, P(-0.75, b, H + 0.7), P(-2.3, b, 0.75), 0.05); s.bar(GOLD, P(-2.3, b, 0), P(-2.3, b, 0.75), 0.05); }
      // Monkey bars to one side.
      for (const b of [-2.6, -3.5]) { s.bar(frame, P(-4.4, b, 2.1), P(1.2, b, 2.1), 0.07); for (const a of [-4.4, -1.6, 1.2]) s.bar(frame, P(a, b, 0), P(a, b, 2.1), 0.09); } for (let a = -4.1; a < 1.1; a += 0.42) rod(s, frame, P(a, -2.6, 2.1), P(a, -3.5, 2.1), 0.05);
      return f;
    };

    // ------------------------------------------------ paths
    /** The nearest dry spot to a point: the map's river covers part of the walk on the west bank. */
    const ashore = (p, gap = 3) => { if (!wet(p)) return p; for (let r = 1; r < 60; r += 1) for (let k = 0; k < 48; k++) { const w = (k / 48) * TAU, q = [p[0] + r * cos(w), p[1] + r * sin(w)]; if (!wet(q)) return [q[0] + gap * cos(w), q[1] + gap * sin(w)]; } return p; };
    const lines = [], pathOf = {}, bent = {};
    for (const { id, kind, line } of RIVER.paths) {
      let q = line.map(xy); const island = id === "w137070260";
      if (id === "w1014186069") continue; // The map's river covers nearly all of it.
      if (id === "w182516373") { const fine = []; for (let i = 0; i + 1 < q.length; i++) { const n = max(1, Math.round(len(q[i], q[i + 1]) / 12)); for (let k = 0; k < n; k++) fine.push(lerp(q[i], q[i + 1], k / n)); } q = fine.filter((p) => p[1] > 1655).map((p) => ashore(p, 3.4)).filter((p, i, a) => !i || len(p, a[i - 1]) > 4); }
      // A floor in the map is ground to walk on, with nothing under it, so the promenade passes beside the end of the ramp instead of below it.
      if (id === "w132768061") q = q.flatMap((p) => (len(p, [2921, 1594]) < 2 ? [[2917, 1594.4], [2925, 1593], [2939, 1592.9]] : len(p, [2945, 1597]) < 2 ? [[2947, 1595]] : [p]));
      const o = { ...PATHS[kind], id, kind, island, ...(island && { half: 2, top: PINK, ease: 1 }) }; o.r = track(eased(q, o.ease)); lines.push(o); pathOf[id] = o.r; bent[id] = q;
    }
    const rides = lines.filter((o) => o.kind !== "spur"), nearest = (p) => rides.flatMap(({ r }) => r.q.flatMap((q, i) => (i ? [0, 0.25, 0.5, 0.75].map((k) => lerp(r.q[i - 1], q, k)) : [q]))).reduce((a, q) => (len(q, p) < len(a, p) ? q : a));
    const KEEP = [[3101, 1587, 6.6], [3769.5, 1630, 5.8], [2697, 1591, 7.6], [1889.5, 1561, 7.6], [2152, 1446, 6.4]], clear = (p, room = 0.6, skip) => !wet(p) && !(skip && KEEP.some(([x, y, d]) => len(p, [x, y]) < d)) && !blocks.some((r) => len(r[0], p) < 160 && (holds(p, r) || toLine(p, [...r, r[0]]) < room)) && !roads.some(({ w, q }) => toLine(p, q) < w + room) && !lines.some((o) => o !== skip && len(p, nearest(p)) < 60 && toLine(p, o.r.q) < o.half + 0.35);
    for (const o of lines) {
      const { r, half, top, kind, high, id, island } = o, n = r.q.length - 1, e = (j, v) => [r.q[j][0] + r.side[j][0] * v, r.q[j][1] + r.side[j][1] * v], lay = (t, i, a, b, m, h) => pave(t, ccw([e(i, a), e(i + 1, a), e(i + 1, b), e(i, b)]), m, h), here = (t) => mine(r.at(t)), lined = (kind === "ride" && !island) || kind === "walk", west = id === "w182516373", double = id === "w191964460";
      for (let i = 0; i < n; i++) if (mine(lerp(r.q[i], r.q[i + 1], 0.5))) {
        for (const t of both) lay(t, i, -half, half, top, high);
        if (lined) { for (const [a, b] of [...(west ? [] : double ? [[-0.17, -0.06], [0.06, 0.17]] : [[-0.07, 0.07]]), [-half, -half + 0.13], [half - 0.13, half]]) lay(s, i, a, b, west ? DASH : YELLOW, high + 0.025); if (!west) lay(light, i, -0.25, 0.25, "paint #a98443", high + 0.03); }
        else if (kind === "stone") for (const v of [-1, 1]) lay(s, i, v * half - (v > 0 ? 0.25 : 0), v * half + (v > 0 ? 0 : 0.25), "stone #8f7561", high + 0.02);
        else if (island) lay(s, i, -0.02, 0.02, "concrete #8d7269", high + 0.02);
      }
      // White dashes in the middle of each lane, a meter long.
      if (lined && !west) for (let t = 2; t < r.l - 2; t += 2.4) if (here(t)) for (const v of [-half / 2, half / 2]) pave(s, ccw(strip(r.at(t, v), r.at(t + 1, v), 0.12)), DASH, high + 0.027);
      // Joints of the slabs, and of the paving.
      if (island) for (let t = 2; t < r.l - 1; t += 2.6) if (here(t)) pave(s, ccw(strip(r.at(t, -half), r.at(t, half), 0.04)), "concrete #8d7269", high + 0.02);
      if (kind === "stone") for (let t = 3; t < r.l - 1; t += 6) if (here(t)) pave(s, ccw(strip(r.at(t, -half + 0.25), r.at(t, half - 0.25), 0.25)), "stone #a88672", high + 0.02);
      if (kind === "spur") continue;
      const side = island ? -1 : LAND[id] ?? 1, gap = island ? 13 : kind === "stone" ? 26 : west ? 40 : 15; // The island loop runs counterclockwise seen from above, so the inland side is to its left.
      for (let t = 8, k = 0; t < r.l - 4; t += gap, k++) if (here(t)) {
        const v = island ? 1 : id === "w191964460" ? -side : side, p = r.at(t, v * (half + 0.8)), q = r.at(t); if (!clear(p, 0.5, o)) continue;
        if (kind === "stone") { lamp(p, q, { high: 5, head: "white" }); if (k % 2) { const m = r.at(t + 13, -v * (half + 0.7)); if (clear(m, 0.5, o)) seat(m, (Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / PI + 180); } }
        else lamp(p, q, { high: island ? 5.6 : 5.4, head: island ? "white" : id === "w230787303" || id === "w230787300" ? "dark" : "flat", bin: !island && k % 4 === 1 });
        if (kind === "walk" && !west && k % 9 === 4) { const m = r.at(t + 6, v * (half + 0.7)), a = r.at(t + 5); if (clear(m, 0.4, o)) plate(m, (Math.atan2(a[0] - q[0], a[1] - q[1]) * 180) / PI + 180); }
      }
    }
    const lookAt = (p, q) => (Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / PI;
    /** A thing beside the paths, moved until it stands clear of them. */
    const beside = (p, room) => { const q = nearest(p), l = len(p, q) || 1; return l > room ? p : [q[0] + ((p[0] - q[0]) / l) * room, q[1] + ((p[1] - q[1]) / l) * room]; };
    for (const b of RIVER.benches.map(xy)) if (mine(b)) { const p = beside(b, 3.6); seat(p, lookAt(p, nearest(p))); }
    for (const b of BINS) if (mine(b)) { const p = beside(b, 3.9); bins(p, lookAt(p, nearest(p))); }

    // ------------------------------------------------ raised walks
    /** A raised walk of concrete with a white railing, which people can cross. `h(t)` is its height. */
    const raised = (r, h, half, { from = 0, to = r.l, step = 2.5, every = 0, leg = 0.45, high = 1.1, bars = 3 } = {}) => {
      const line = [], n = max(1, Math.round((to - from) / step)), T = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
      for (let i = 0; i <= n; i++) { const t = T[i]; line.push([...r.at(t), h(t)]); }
      for (const [t, k] of [[s, 1], [light, 3]]) for (let i = 0; i < n; i += k) {
        const a = T[i], b = T[min(n, i + k)], q = (v, u, d) => r.p(v, u, h(v) + d);
        t.quad("concrete #b9b3a8", q(a, half, 0), q(a, -half, 0), q(b, -half, 0), q(b, half, 0)); t.quad("concrete #8f8a81", q(a, -half, -0.3), q(a, half, -0.3), q(b, half, -0.3), q(b, -half, -0.3));
        t.quad(POST, q(a, -half, -0.3), q(b, -half, -0.3), q(b, -half, 0.12), q(a, -half, 0.12)); t.quad(POST, q(b, half, -0.3), q(a, half, -0.3), q(a, half, 0.12), q(b, half, 0.12));
        for (const v of [-half, half]) { if (k > 1) { t.bar(POST, q(a, v, high), q(b, v, high), 0.1); continue; } for (let j = 1; j <= bars; j++) rod(t, POST, q(a, v, (high * j) / bars), q(b, v, (high * j) / bars), j === bars ? 0.08 : 0.045); rod(t, POST, q(a, v, 0), q(a, v, high), 0.07); }
      }
      for (const v of [-half, half]) s.bar(POST, r.p(to, v, h(to)), r.p(to, v, h(to) + high), 0.06);
      if (every) for (let t = from + every; t < to - 2; t += every) { const [x, y] = r.at(t), g = ground(x, y); if (h(t) - g > 1.4) for (const k of both) k.bar(CON, [x, g - 1.5, -y], [x, h(t) - 0.3, -y], leg); }
      floors.push({ width: 2 * half, line });
    };

    if (name === "isla") isle();
    if (name === "sauces") willows();
    if (name === "centro") middle();
    if (name === "humaya") west();
    if (name === "humaya-medio") rest([[pathOf.w191964460, 700, 1]]);
    if (name === "humaya-norte") rest([[pathOf.w191964460, 1750, 1]]);
    if (name === "malecon") { round2([3769.5, 1630], 5.2, [3769, 1612]); lookout([3809, 1637]); rest([[pathOf.w230787303, 900, 1]]); }
    if (name === "oriente") { lookout([4105, 1840]); rest([[pathOf.w230787303, 1500, 1]]); }

    /** Two tables and a seat on the grass, in the stretches that no photo places. */
    function rest(list) { for (const [r, t0, v] of list) for (const [d, o] of [[0, 9], [7, 10.5]]) { let t = t0 + d, p = r.at(t, v * o); for (let k = 0; k < 30 && !(mine(p) && clear(p, 2.5)); k++) { t += 9; p = r.at(t, v * o); } if (mine(p) && clear(p, 2.5)) table(p, 20 + d * 9, d ? "paint #d8a83a" : "paint #3f6f9c", d ? "paint #d8a83a" : RED); } }
    /** The round slab beside the path, as in the photo of the yoga class. */
    function round2(c, r, toward) { for (const t of both) { pave(t, disc(c, r, 24), CON, 0.09); } for (const k of [0, 1, 2, 3]) { const w = (k / 4) * PI; pave(s, ccw(strip([c[0] - r * cos(w), c[1] - r * sin(w)], [c[0] + r * cos(w), c[1] + r * sin(w)], 0.05)), "concrete #928c82", 0.105); } const l = len(c, toward), e = [(toward[0] - c[0]) / l, (toward[1] - c[1]) / l]; for (const a of [2.2, 3, 3.9]) { const w = Math.atan2(e[1], e[0]) + a, p = [c[0] + (r + 0.7) * cos(w), c[1] + (r + 0.7) * sin(w)]; if (clear(p, 0.3)) seat(p, lookAt(p, c)); } }
    /** A paved bay beside the path with a railing toward the water. */
    function lookout(p) { const q = nearest(p), far = (k) => { for (let r = 2; r < 70; r++) for (let i = 0; i < 48; i++) { const w = (i / 48) * TAU, v = [k[0] + r * cos(w), k[1] + r * sin(w)]; if (wet(v)) return v; } return [k[0], k[1] + 9]; }, w = far(q), l = len(q, w), e = [(w[0] - q[0]) / l, (w[1] - q[1]) / l], at = (a, b) => [q[0] + e[0] * b - e[1] * a, q[1] + e[1] * b + e[0] * a], end = min(8.5, l - 1.5); for (const t of both) pave(t, ccw([at(-4, 2.5), at(4, 2.5), at(4, end), at(-4, end)]), "stone #c0a08f", 0.07); for (const [a, b] of [[at(-4, end), at(4, end)], [at(-4, 4), at(-4, end)], [at(4, 4), at(4, end)]]) { K.railing(s, POST, up3(a), up3(b), 1.05, 1.6); } seat(at(0, end - 1.5), lookAt(at(0, 0), at(0, 5))); }

    // ------------------------------------------------ north bank of the Tamazula
    function willows() {
      const RED2 = { panel: GOLD, frame: RED, slide: GOLD }; tower([2697, 1591], 165, RED2);
      jetty([2729.5, 1562.5], 172); for (const [p, w, c] of [[[2712, 1569], 20, "paint #d8a83a"], [[2741, 1567.5], 70, "paint #4d4038"], [[2755, 1569], 100, "paint #d8a83a"]]) table(p, w, c, c, false);
      lookout([2750, 1461]);
    }
    /** The wooden jetty: round posts, planks, and a deck across its end. */
    function jetty(shore, turn) {
      const h = ground(...shore) + 0.55, f = spot(shore, turn, 0.55), L = 12, { P } = f;
      const planks = (a0, a1, b0, b1) => { for (const t of both) { const n = t === s ? Math.round((b1 - b0) / 0.45) : 1; for (let k = 0; k < n; k++) f.box(t, k % 3 ? WOOD : "wood #7c634a", a0, b0 + ((b1 - b0) * k) / n + 0.015, a1, b0 + ((b1 - b0) * (k + 1)) / n - 0.015, -0.07, 0); } };
      planks(-1.1, 1.1, -1.5, L); planks(-4.6, 4.6, L, L + 2.4);
      const log = (a, b, h0, h1) => { const [x, y] = f.flat(a, b); s.skin("wood #7a6248", [round(0.12, f.g + h0, 6, x, -y), round(0.11, f.g + h1, 6, x, -y)]); }, rail = (a, b, c, d) => { for (const k of [0.95, 0.5]) s.bar("wood #937a5a", P(a, b, k), P(c, d, k), 0.09); };
      for (const a of [-1.15, 1.15]) { for (let b = 0; b <= L; b += 3) log(a, b, -3.2, b % 6 ? 1.05 : 1.3); rail(a, 0, a, L); }
      for (const a of [-4.6, -1.6, 1.6, 4.6]) log(a, L + 2.4, -3.4, 1.2); for (const a of [-4.6, 4.6]) { log(a, L, -3.4, 1.2); rail(a, L, a, L + 2.4); } for (const e of [-1, 1]) rail(e * 1.15, L, e * 4.6, L); rail(-4.6, L + 2.4, -1.6, L + 2.4);
      for (const a of [-1.1, 1.1]) s.bar("wood #5f4c39", P(a, -1.5, -0.2), P(a, L, -0.2), 0.12, 0.22);
      floors.push({ width: 2.2, line: [[...f.flat(0, -1.5), h], [...f.flat(0, L + 0.6), h]] }, { width: 2.4, line: [[...f.flat(-4.6, L + 1.2), h], [...f.flat(4.6, L + 1.2), h]] });
      boat(f.flat(4.4, L - 3.4), turn + 78);
    }
    /** A small white skiff with a green inside. Its name and plates are left out. */
    function boat(p, turn) { const f = spot(p, turn), ring = (k, h) => [[-0.8 * k, -2.3 * k], [0.8 * k, -2.3 * k], [0.85 * k, 0.6 * k], [0.35 * k, 2.3 * k], [-0.35 * k, 2.3 * k], [-0.85 * k, 0.6 * k]].map(([a, b]) => f.P(a, b, h)), hull = ring(1, 0.62); s.skin("paint #e4e5e1", [ring(0.72, -0.05), hull], { cap: false }); const inner = ring(0.9, 0.6), low = ring(0.7, 0.2); inner.forEach((q, i) => { const j = (i + 1) % 6; s.quad("paint #3f7d5c", inner[j], q, low[i], low[j]); s.quad("paint #e4e5e1", hull[i], hull[j], inner[j], inner[i]); }); for (let i = 2; i < 6; i++) s.tri("paint #3f7d5c", low[0], low[i - 1], low[i]); for (const b of [-1.2, 0.3]) f.box(s, "paint #4d8f6b", -0.7, b - 0.15, 0.7, b + 0.15, 0.42, 0.48); f.box(s, "metal #c8cbcc", -0.17, -2.6, 0.17, -2.25, 0.35, 1); }

    // ------------------------------------------------ the Tamazula between the Obregón bridge and the mapped playground
    function middle() {
      round2([3101, 1587], 6, [3101, 1579]);
      // The white ramp that turns once and joins the Obregón bridge, and the ramp to the lane on its other side.
      const loop = track(eased(SPIRAL, 1)), g0 = ground(...SPIRAL[0]) + 0.08, end = loop.l - 3.3; raised(loop, (t) => g0 + (30.42 - g0) * max(0, min(1, (t - 1) / (end - 2))), 1.25, { to: end, step: 1.8, every: 9, leg: 0.5 });
      const lane = track([[2977.2, 1613.8], [2983.8, 1627.4], [2988.6, 1643]]), g1 = ground(...lane.q[0]) + 0.08; raised(lane, (t) => g1 + (30.35 - g1) * max(0, min(1, (t - 0.5) / (lane.l - 1.5))), 1.1, { step: 2.2, every: 10, leg: 0.45 });
      const play = xy(RIVER.playground); tower(beside(play, 9), lookAt(play, nearest(play)), {});
      for (const [p, w] of [[[2834, 1577], 80], [[2842, 1579], 95], [[2826, 1577.5], 60]]) table(p, w, "paint #d8a83a", "paint #d8a83a", false);
    }

    // ------------------------------------------------ the Humaya beside the flag plaza
    function west() {
      tower([1889.5, 1561], 300, { panel: GREEN, slide: GOLD, frame: "paint #3d6f8f", tunnel: true });
      const S = xy(RIVER.skatepark); skating(S, [S[0] + 30, S[1] - 12]);
      // The square deck over the water on the west bank, and stones along the edge.
      const w = pathOf.w182516373, edge = ashore([1748, 1672], 0), f = spot([edge[0] + 0.6, edge[1] - 0.5], 138, 0.75), { P } = f, N = 2.7;
      for (const t of both) { const n = t === s ? 14 : 1; for (let k = 0; k < n; k++) f.box(t, k % 2 ? DECK : "wood #754b3c", -N, -N + (2 * N * k) / n + 0.01, N, -N + (2 * N * (k + 1)) / n - 0.01, -0.08, 0); }
      f.box(s, "wood #4f3228", -N, -N, N, N, -0.35, -0.085);
      for (const a of [-N, N]) for (const b of [-N, N]) { s.bar("wood #4f3228", P(a, b, -3), P(a, b, 3.1), 0.17); for (const h of [2.35, 2.75]) s.bar(POST, P(a, b, h), P(a, b, h + 0.12), 0.185); const [x, y] = f.flat(a, b); for (const t of both) t.skin("lamp #fff1d2", [[0.06, 3.1], [0.19, 3.22], [0.19, 3.38], [0.06, 3.5]].map(([r, h]) => round(r, f.g + h, 8, x, -y))); }
      for (const [a, b] of [[[-N, N], [N, N]], [[-N, -N], [-N, N]], [[N, N], [N, -N]]]) for (let k = 0; k < 3; k++) { const p = lerp(a, b, k / 3), q = lerp(a, b, (k + 1) / 3), m = "wood #5f3c30"; for (const h of [0.95, 0.12]) s.bar(m, P(...p, h), P(...q, h), 0.08); s.bar(m, P(...p, 0.12), P(...q, 0.95), 0.05); s.bar(m, P(...p, 0.95), P(...q, 0.12), 0.05); s.bar(m, P(...p, 0), P(...p, 1), 0.09); }
      f.box(s, DECK, -1.2, -N - 1, 1.2, -N, -0.45, -0.3);
      floors.push({ width: 2 * N, line: [[...f.flat(0, -N), f.g], [...f.flat(0, N), f.g]] }, { width: 2.4, line: [[...f.flat(0, -N - 1.1), f.g - 0.32], [...f.flat(0, -N), f.g - 0.3]] });
      const bank = []; for (let t = 0; t < 130; t += 6) bank.push(ashore([1716 + t * 0.667 + 4, 1645 + t * 0.745 - 4], 0.2)); const b = track(bank); rocks(b, 1, b.l * 0.36, 1.5, 3); rocks(b, b.l * 0.42, b.l - 1, 1.7, 9);
      fence(pathOf.w191964460, 215, 320);
    }
    /** The low wall on top of the slope: white pickets between red brick posts with pale caps. */
    function fence(r, from, to) { const o = -11; for (let t = from; t < to; t += 3) { const a = r.at(t, o), b = r.at(t + 3, o), m = lerp(a, b, 0.5); if (![a, b, m].every((p) => clear(p, 0.4))) continue; for (const k of both) k.bar(CON, up3(a, 0.15), up3(b, 0.15), 0.25, 0.5); s.bar("stone #9c5a45", up3(a, -0.1), up3(a, 1.1), 0.36); s.bar(POST, up3(a, 1.1), up3(a, 1.2), 0.44); for (const h of [0.55, 0.95]) rod(s, POST, up3(a, h), up3(b, h), 0.06); for (let j = 1; j < 9; j++) { const p = lerp(a, b, j / 9); rod(s, POST, up3(p, 0.4), up3(p, 1.05), 0.05); } } }

    /** The skate park: a slab of light concrete with a bank, four steps and a rail, and a quarter pipe under a barred fence. The real one is covered in a mural, which is left out, also as patches of color. Keep it so. */
    function skating(at, toward) {
      const f0 = spot(at, 0), turn = lookAt(at, toward), corners = [[-4.6, -3.4], [5.8, -3.4], [5.8, 7.9], [-4.6, 7.9]], f1 = spot(at, turn), g = max(...corners.map((c) => ground(...f1.flat(...c)))), f = spot(at, turn, g - f0.g), { P } = f, SLAB = "concrete #cdc7bc", RAIL = "paint #4f6f80", STEP = "concrete #a98672";
      pave(light, ccw([[-12, -8], [12, -8], [12, 8], [-12, 8]].map((v) => f.flat(...v))), SLAB, 0.08);
      for (const t of both) { f.box(t, SLAB, -4.4, -3, 5.8, 3.4, -1.2, 0.12); f.box(t, SLAB, -4.6, 4.6, 4.6, 7.9, -1.2, 0.12); }
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) pave(s, ccw([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => f.flat(a * 4 - 12, b * 4 - 8))), SLAB, 0.08);
      // The bank with a flat top. Its front slopes up, its back meets the steps.
      const solid = (t, m, base, top, h, h0 = 0.12) => { const c = P((base[0] + base[2]) / 2, (base[1] + base[3]) / 2, h0), R = ([a0, b0, a1, b1], y) => [P(a0, b0, y), P(a1, b0, y), P(a1, b1, y), P(a0, b1, y)], lo = R(base, h0), hi = R(top, h); for (let i = 0; i < 4; i++) face(t, Array.isArray(m) ? m[i] : m, c, lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]); face(t, Array.isArray(m) ? m[4] : m, c, ...hi); };
      for (const t of both) solid(t, SLAB, [-4.4, -3, 2.6, 3.4], [-3.1, -0.6, 2.6, 3.4], 1.1);
      for (let k = 0; k < 4; k++) for (const t of both) solid(t, STEP, [2.6, -1.6 + k * 0.5, 5.8, 3.4], [2.6, -1.6 + k * 0.5, 5.8, 3.4], 0.12 + 0.245 * (k + 1), 0.05);
      s.bar(RAIL, P(1.1, -3.4, 0.95), P(1.1, 0.8, 1.9), 0.08); s.bar(RAIL, P(1.1, -3.4, 0.1), P(1.1, -3.4, 0.95), 0.08); s.bar(RAIL, P(1.1, 0.8, 1), P(1.1, 0.8, 1.9), 0.08); s.bar(RAIL, P(1.1, -1.4, 0.7), P(1.1, -1.4, 1.4), 0.06);
      // The curved quarter pipe, its deck and the fence.
      const Q = Array.from({ length: 6 }, (_, k) => { const w = (k / 5) * 1.25; return [4.6 + 2.1 * sin(w), 0.13 + 2.1 * (1 - cos(w))]; }), hi = Q.at(-1)[1]; for (const t of both) { for (let k = 0; k < 5; k++) for (let i = 0; i < 4; i++) { const a0 = -4.6 + i * 2.3, a1 = a0 + 2.3; t.quad(SLAB, P(a0, ...Q[k]), P(a1, ...Q[k]), P(a1, ...Q[k + 1]), P(a0, ...Q[k + 1])); } f.box(t, SLAB, -4.6, Q[5][0], 4.6, 7.9, 0.05, hi); for (const a of [-4.6, 4.6]) for (let k = 0; k < 5; k++) two(t, SLAB, P(a, Q[k][0], 0.12), P(a, Q[k + 1][0], 0.12), P(a, ...Q[k + 1]), P(a, ...Q[k])); }
      [-4.6, -1.53, 1.54].forEach((a) => { const b = a + 3.07, y = 7.7; for (const h of [hi + 0.15, hi + 1.45]) s.bar(RAIL, P(a, y, h), P(b, y, h), 0.07); s.bar(RAIL, P(a, y, hi + 1.72), P(b, y, hi + 1.72), 0.06, 0.5); s.bar(RAIL, P(a, y, hi), P(a, y, hi + 1.97), 0.11); for (let x = a + 0.22; x < b - 0.1; x += 0.24) rod(s, RAIL, P(x, y, hi + 0.15), P(x, y, hi + 1.45), 0.045); }); for (const a of [-4.6, 4.6]) { s.bar(RAIL, P(a, 6.7, hi + 1), P(a, 7.7, hi + 1.9), 0.07); s.bar(RAIL, P(a, 6.7, hi), P(a, 6.7, hi + 1), 0.07); } s.bar(RAIL, P(4.6, 7.7, hi), P(4.6, 7.7, hi + 1.97), 0.11);
      { const low = min(...[[7.6, 2.2], [11.6, 2.2], [11.6, 7], [7.6, 7]].map((v) => ground(...f.flat(...v)))) - f.g; solid(s, SLAB, [7.6, 2.2, 11.6, 7], [8, 4.4, 11.6, 7], low + 1.5, low); }
      const [px, py] = f.flat(6.6, 9.4); s.skin(CON, [round(0.19, ground(px, py) - 0.2, 8, px, -py), round(0.13, ground(px, py) + 9, 8, px, -py)]);
      const F = (h) => f.g + h; floors.push({ width: 5.7, line: [[...f.flat(-0.25, -3), F(0.12)], [...f.flat(-0.25, -0.6), F(1.1)], [...f.flat(-0.25, 3.4), F(1.1)]] }, ...[0, 1, 2, 3].map((k) => ({ width: 3.2, line: [[...f.flat(4.2, -1.6 + k * 0.5), F(0.12 + 0.245 * (k + 1))], [...f.flat(4.2, k < 3 ? -1.1 + k * 0.5 : 3.4), F(0.12 + 0.245 * (k + 1))]] })), { width: 9.2, line: [...Q.map(([b, h]) => [...f.flat(0, b), F(h)]), [...f.flat(0, 7.6), F(hi)]] });
    }

    // ------------------------------------------------ Isla de Orabá
    function isle() {
      const shore = isles.find((r) => holds([2080, 1390], r)), loop = pathOf.w137070260, walk = lines.find((o) => o.island), edge = (p) => toLine(p, [...shore, shore[0]]);
      // Fallen leaves cover the ground under the trees. Grass grows in the clearings.
      const inner = shore.map((p, i) => { const a = shore[(i + shore.length - 1) % shore.length], b = shore[(i + 1) % shore.length], l = len(a, b) || 1, e = area(shore) > 0 ? 1 : -1; return [p[0] - ((b[1] - a[1]) / l) * 2.4 * e, p[1] + ((b[0] - a[0]) / l) * 2.4 * e]; });
      for (const t of both) pave(t, inner, "planting #7d6a4c", 0.03);
      const blot = ([x, y], r, k, seed, m = "planting #75803f", h = 0.045) => pave(s, Array.from({ length: 11 }, (_, i) => { const w = (i / 11) * TAU, e = r * (0.75 + 0.45 * hash(i, seed)); return [x + e * cos(w), y + e * k * sin(w)]; }), m, h);
      const CLEAR = [[2050, 1379, 17], [2031, 1374, 9], [2150, 1447, 7], [1985, 1329, 8.5], [1931.5, 1369, 7.5], [1957, 1335, 9], [1942, 1328, 8], [2192, 1434, 9], [2205, 1436, 9], [2110, 1408, 7], [1996, 1398, 6.5], [2011, 1400, 7]];
      blot([2050, 1379], 19, 0.8, 1); blot([1960, 1328], 14, 0.5, 2); blot([2196, 1434], 12, 0.7, 3); for (let k = 0; k < 16; k++) { const p = [1900 + 370 * hash(k, 5), 1300 + 155 * hash(k, 6)]; if (holds(p, shore) && edge(p) > 9) blot(p, 5 + 3 * hash(k, 7), 0.8, k + 20); }
      pave(s, disc([2036, 1375], 7, 14), "planting #a08a62", 0.055);
      // The clearing with two floodlights on one mast, and the low posts beside it.
      { const f = spot([2033, 1373], 45), { P } = f; for (const t of both) t.bar(POST, P(0, 0, 0), P(0, 0, 8.4), 0.16); s.bar(POST, P(-0.9, 0, 8.2), P(0.9, 0, 8.2), 0.1); for (const a of [-0.8, 0.8]) for (const t of both) { t.bar(GREY, P(a, 0.05, 8.35), P(a, 0.3, 8.2), 0.6, 0.45); t.bar("flood #fff4d6", P(a, 0.3, 8.2), P(a, 0.34, 8.17), 0.52, 0.38); } for (let k = 0; k < 4; k++) s.bar(GOLD, up3([2020 + k * 2.4, 1384 + k * 1.1], -0.1), up3([2020 + k * 2.4, 1384 + k * 1.1], 1), 0.12); }
      // The grey slab near the north shore, and the white hut with red walls on the south one.
      { const f = spot([1931.5, 1369], 42); for (const t of both) f.box(t, "concrete #a5a39f", -6, -3.6, 6, 3.6, -0.5, 0.12); for (const a of [-3, 0, 3]) s.bar("concrete #85837f", f.P(a, -3.6, 0.12), f.P(a, 3.6, 0.12), 0.05, 0.02); }
      { const f = spot([1986, 1328.5], 336), { P } = f; for (const t of both) { f.box(t, "concrete #c9c3b8", -5.4, -3.6, 5.4, 4.6, -0.4, 0.15); f.box(t, "paint #a63a30", -3.6, -2.4, 3.2, 2, 0.15, 1.15); f.box(t, "paint #e9e4da", -3.6, -2.4, 3.2, 2, 1.15, 2.9); f.box(t, "concrete #dcd6ca", -4.3, -3.1, 3.9, 2.9, 2.9, 3.15); f.box(t, "concrete #cfc8bb", -1.2, -2, 2.8, 1, 3.15, 3.6); } for (const a of [-2.4, 0.9]) f.box(s, "dull #4a4540", a, 2, a + 1.5, 2.05, 1.2, 2.3); f.box(s, "metal #6b6259", -3.64, -1, -3.6, 0, 0.15, 2.25); for (const a of [-4, 3.6]) s.bar("paint #e9e4da", P(a, 2.6, 0.15), P(a, 2.6, 2.9), 0.2); }
      // Two shelters with tiled roofs on brick posts, where the map has plain blocks.
      for (const [c, w, a, b] of [[[2001.5, 1396.2], 4, 3.1, 2.6], [[2009.8, 1400.5], 24, 3.3, 3.9]]) { const f = spot(c, w), { P } = f; for (const t of both) { f.box(t, CON, -a, -b, a, b, -0.4, 0.12); t.skin("stone #a4513b", [[a + 0.5, b + 0.5, 2.5], [0.25, max(0.25, b - a + 0.25), 3.7]].map(([x, y, h]) => [[-x, -y], [x, -y], [x, y], [-x, y]].map(([i, j]) => P(i, j, h))), { base: true }); } for (const i of [-1, 1]) for (const j of [-1, 1]) s.bar("stone #9c5a45", P(i * (a - 0.2), j * (b - 0.2), 0.1), P(i * (a - 0.2), j * (b - 0.2), 2.5), 0.34); table(c, w + 90, "concrete #c9c3b8", "concrete #c9c3b8", false); }
      kiosk([2152, 1446]);
      // Tables and seats along the south walk, with colored tops as in the photos.
      const TOPS = ["paint #3f6f9c", "paint #4f8a55", "paint #b8453a"]; let k = 0;
      for (const p of [[2186, 1411.5], [2196, 1432], [2203, 1437], [2189, 1437.5], [2172, 1404.5], [2158, 1400.5], [2141, 1396], [2100, 1382], [2085, 1375], [2112, 1408], [1953, 1336], [1962, 1340]]) table(beside(p, 5), hash(k, 4) * 180, TOPS[k++ % 3], RED);
      for (const t of [104, 160, 215, 262, 318]) { const p = loop.at(t, -3.1); seat(p, lookAt(p, loop.at(t))); }
      for (const [t, v] of [[150, -3.2], [300, 3.4]]) { const p = loop.at(t, v); plate(p, lookAt(loop.at(t), loop.at(t - 2))); }
      // Twin lamps in the paved bay near the west end.
      for (const p of [[1951, 1333.5], [1957.5, 1336.5]]) lamp(beside(p, 5.4), nearest(p), { high: 6, head: "white" });
      for (const t of both) pave(t, ccw([[1944, 1319.5], [1958, 1325.5], [1956, 1330], [1942, 1324]]), PINK, 0.06);
      { const q = [...shore, shore[0]], r = track(q); rocks(r, 4, r.l - 4, 7, 31); }
      // Three footbridges, at the mapped places.
      for (const [id, rise] of [["oraba", 3.4], ["orabaSouth", 2.2], ["stairs", 5]]) { const r = track(RIVER.bridges[id].map(xy).map((p) => (id === "oraba" && p[1] < 1460 ? [min(p[0], 2230), p[1] + 4] : id === "stairs" && p[1] > 1420 ? [2239, 1417.4] : p)).filter((p, i, a) => !i || len(p, a[i - 1]) > 0.5)), a = ground(...r.at(0)), b = ground(...r.at(r.l)); raised(r, (t) => a + ((b - a) * t) / r.l + 0.12 + (rise + 0.2) * min(1, max(0, min(t - (id === "stairs" ? 9.5 : 0.4), r.l - t - 0.4)) / (rise > 3 ? 16 : 11)), 1.3, { step: 2.4, every: 13, leg: 0.8 }); }
      wood(shore, CLEAR, walk);
    }
    /** The round shelter with a faceted pink roof, in the bend of the north walk. */
    function kiosk(c) { const f = spot(c, 0), g = f.g; for (const t of both) { pave(t, disc(c, 6, 16), PINK, 0.065); t.skin("paint #c48a80", [[4, 2.75], [3.9, 2.9], [0.3, 4.1]].map(([r, h]) => round(r, g + h, 8, c[0], -c[1])), { base: true }); } for (const [x, y] of disc(c, 3.3, 8)) s.bar("concrete #b98d80", [x, g - 0.1, -y], [x, g + 2.75, -y], 0.26); s.skin("concrete #cdbfb2", [round(1.1, g + 0.68, 10, c[0], -c[1]), round(1.1, g + 0.78, 10, c[0], -c[1])], { base: true }); s.bar("concrete #b98d80", [c[0], g, -c[1]], [c[0], g + 0.7, -c[1]], 0.4); pave(s, ccw([[c[0] - 1.6, c[1] - 11.5], [c[0] + 1.6, c[1] - 11.5], [c[0] + 1.6, c[1] - 5], [c[0] - 1.6, c[1] - 5]]), PINK, 0.06); }

    /** The wood of the island. The roots of the big figs beside the south walk are drawn here. The trees go back as `trees`, spots with a height, for the list in mx-culiacan.mjs: the builder plants none there by itself, because its river outline covers the island. */
    function wood(shore, CLEAR, walk) {
      const bridges = scene.decks.map((d) => { const q = []; for (let i = 1; i + 2 < d.length; i += 3) q.push([d[i] / 2, d[i + 1] / 2]); return { w: d[0] / 4, q }; }).filter((d) => d.q.some((p) => near(p, 260))), foot = Object.entries(RIVER.bridges).filter(([k]) => k !== "humaya").map(([, b]) => b.map(xy)), toWalk = (p) => toLine(p, walk.r.q), open = (p, r) => CLEAR.every(([x, y, c]) => len(p, [x, y]) > c + r * 0.55) && bridges.every((d) => toLine(p, d.q) > d.w + r * 0.8 + 1) && foot.every((q) => toLine(p, q) > r * 0.55 + 2.2);
      /** The foot of a big fig: a flared trunk, thin roots that stand like fins, and long ones that run over the ground. */
      const roots = ([x, y], seed) => {
        const g = ground(x, y), BARKS = "dull #6a5f51", w0 = hash(seed, 2) * TAU, on = (w, r, h) => { const u = x + r * cos(w), v = y + r * sin(w); return [u, (h < 0.5 ? ground(u, v) : g) + h, -v]; };
        for (const t of both) t.skin(BARKS, [[1.2, -0.2], [0.85, 0.6], [0.66, 1.5], [0.5, 2.1]].map(([r, h], i) => Array.from({ length: 10 }, (_, k) => on(w0 + (k / 10) * TAU, r * (k % 2 ? 1.12 : 0.82 + 0.05 * i), h < 0 ? h : max(h, 0.5)))), { cap: false });
        for (let k = 0; k < 11; k++) {
          const w = w0 + ((k + 0.5 * hash(seed, k)) / 11) * TAU, L = 1.5 + 1.3 * hash(seed, k + 50), H = 1 + 1.1 * hash(seed, k + 60), bend = 0.35 * (hash(seed, k + 70) - 0.5), P = Array.from({ length: 5 }, (_, i) => { const u = i / 4; return { r: 0.42 + (L - 0.42) * u, w: w + bend * u * u, h: H * (1 - u) ** 2.1 + 0.05, thick: 0.2 - 0.12 * u }; });
          for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const A = P[i], B = P[i + 1], side = (q, h, f) => on(q.w + (e * q.thick * f) / max(q.r, 0.5), q.r, h); two(s, BARKS, side(A, -0.15, 1.7), side(B, -0.15, 1.7), side(B, B.h, 0.35), side(A, A.h, 0.35)); }
          if (k % 3 === 0) { let a = on(w + bend, L, 0.02); for (let i = 1; i < 4; i++) { const b = on(w + bend + 0.16 * i * (hash(seed, k + i) - 0.5), L + i * 0.9, 0.05 - i * 0.03); rod(s, BARKS, a, b, 0.2 - i * 0.04); a = b; } }
        }
      };
      const set = []; let seed = 0;
      // Big figs with roots like fins stand along the south walk, on the side of the channel.
      for (let t = 128; t < 372; t += 27) { const p = walk.r.at(t, -(5.6 + 1.6 * hash(t, 1))).map((v) => Math.round(v * 2) / 2); if (toLine(p, [...shore, shore[0]]) > 2.5 && open(p, 4)) { set.push({ p, r: 7.5, fig: true }); roots(p, ++seed); trees.push([...p, 16.5]); } }
      for (let i = 0; i < 20000 && set.length < 330; i++) {
        const p = [1850 + 455 * hash(i, 11), 1286 + 180 * hash(i, 12)], tall = 10.5 + 6 * hash(i, 14), r = tall * 0.36; if (!holds(p, shore)) continue;
        const e = toLine(p, [...shore, shore[0]]); if (e < 1.5 || (p[0] < 1870 && e < 4) || toWalk(p) < 3.6 || !open(p, r) || set.some((q) => len(p, q.p) < (q.fig ? 9 : 7.9))) continue;
        set.push({ p, r }); trees.push([...p, tall]);
      }
    }
    return { s, light, at: STRETCH[name], ...(floors.length && { floors }), ...(trees.length && { trees }) };
  };
}
/** Mapped bins, in meters from the map's center. */
const BINS = [[2423, 1424], [2698, 1477], [2726, 1469], [2765, 1477], [2809, 1470], [2896, 1494], [3166, 1490], [3180, 1502], [3197, 1505], [3228, 1496], [3241, 1510], [3284, 1510], [3610, 1575], [3670, 1588], [3735, 1611], [3852, 1675], [4064, 1843], [4095, 1860]];
/** The mapped ramp that turns once and climbs to the Obregón bridge (way 189781239). */
const SPIRAL = [[2914.3, 1607.7], [2915.7, 1609.8], [2916.3, 1612.1], [2916.1, 1614.5], [2915.2, 1616.7], [2914.1, 1618.2], [2912.6, 1619.3], [2910.9, 1620], [2908.4, 1620.3], [2905.9, 1619.6], [2903.8, 1618.2], [2902.3, 1616.2], [2901.6, 1614.3], [2901.5, 1612.3], [2902.1, 1610], [2903.3, 1608], [2905.1, 1606.5], [2925.5, 1596.5], [2939.4, 1597.4]];
