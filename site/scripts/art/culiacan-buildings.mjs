// Buildings of Culiacán as sections: the art museum, the state government palace, the bus station, the Forum mall and the towers of Tres Ríos.
// Outlines are from OpenStreetMap (ODbL). Shapes and colors are estimated from openly licensed photos, most by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0). Statues, coats of arms, lettering and advertising are left out.
// Run with: node site/scripts/art/culiacan-buildings.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const { cos, sin, PI } = Math, KY = 111320, r2 = (n) => Math.round(n * 100) / 100, out = new URL("../../../places/mx/culiacan/buildings/", import.meta.url);
const osm = (id) => `https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`, photo = (n) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.replaceAll(" ", "_"))}`, page = (p) => `https://www.sinaloa360.com/${p}/`;
const TOPS = "Google Open Buildings 2.5D Temporal (2023)", BY = "Photos: Miguel Angel Victoria / Sinaloa 360, CC BY 4.0.";

/** Sections around a spot. `turn` is how far the building's u direction is turned from east, counterclockwise in degrees, and v is to its left. */
function draw([lat, lon], turn) {
  const list = [], c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), kx = KY * cos((lat * PI) / 180), at = ([u, v]) => [lat + (u * s + v * c) / KY, lon + (u * c - v * s) / kx].map((n) => Math.round(n * 1e7) / 1e7);
  const add = (ring, base, top, wall, more = {}) => list.push({ outline: ring.map(at), ...(base > 0 && { base: r2(base) }), top: r2(top), windows: "none", wall, roofColor: wall, ...more });
  const box = (u0, v0, u1, v1, base, top, wall, more) => add([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], base, top, wall, more);
  const ring = (u, v, r, base, top, wall, { n = 12, ...more } = {}) => add(Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * PI; return [u + r * cos(a), v + r * sin(a)]; }), base, top, wall, more);
  const dome = (u, v, r, base, top, color, n = 16) => ring(u, v, r, base, top, color, { n, roof: "dome", roofHeight: r2(top - base - 0.05), roofColor: color });
  /** A flat piece on a wall that faces u or v: `side` is "u" or "v", `w` its line, `t` the middle along the wall. */
  const on = (side, w, t, half, base, top, color, out = 0.12) => side === "u" ? box(w - out, t - half, w + out, t + half, base, top, color) : box(t - half, w - out, t + half, w + out, base, top, color);
  /** A window or door with a round top, in steps. */
  const arch = (side, w, t, half, base, top, color, out = 0.12) => { on(side, w, t, half, base, top - half, color, out); on(side, w, t, half * 0.9, top - half, top - half * 0.55, color, out); on(side, w, t, half * 0.62, top - half * 0.55, top - half * 0.15, color, out); };
  return { list, add, box, ring, dome, on, arch };
}
mkdirSync(out, { recursive: true });
const save = (id, name, d, shapeSources, notes, facts) => { writeFileSync(new URL(`${id}.json`, out), JSON.stringify({ id, name, by: "eduardoemb", ...(facts && { facts }), shapeSources: [osm(id), ...shapeSources], notes, sections: d.list }, null, 1) + "\n"); console.log(`${name}: ${d.list.length} sections`); };
const steps = (a, b, gap) => { const n = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: n }, (_, k) => a + ((b - a) * (k + 0.5)) / n); };
const DARK = "#4a4038";

// The shop building on Avenida Obregón across from La Lonja: a blank concrete box with nine wide panels on each street, over a glass ground floor. Its signs and its billboard are blank.
{
  const d = draw([24.8098901, -107.3953275], 8), W = "#b9b2a8", PANEL = "#dcd8d2", GAP = "#4d4a48", RED = "#b2343a", GLASS = "#56605f", LIGHT = "#e8e2d4", ROOF = { roofColor: "#dedcd6" }, [L, D, H, B] = [45.4, 45, 14, 4.1];
  d.box(0, 1.6, L - 2.4, D, 0, B, GLASS, ROOF); d.box(0, 0, L, D, B, H - 0.7, W, ROOF); for (const [a, b, e, f] of [[0, 0, L, 0.4], [0, D - 0.4, L, D], [0, 0.4, 0.4, D - 0.4], [L - 0.4, 0.4, L, D - 0.4]]) d.box(a, b, e, f, H - 0.7, H, W);
  for (const [side, w, from] of [["u", L, 2], ["v", 0, 1]]) { d.on(side, w, from + 18.9, 19, B + 0.4, H - 1.9, GAP, 0.08); for (let k = 0; k < 9; k++) d.on(side, w, from + 4.2 * k + 2.1, 1.98, B + 0.5, H - 2, PANEL, 0.16); }
  for (const u of [1, 9.5, 18, 26.5, 35, L - 0.5]) d.box(u - 0.35, 0.1, u + 0.35, 0.8, 0, B, W); for (const v of [8, 16, 24, 32, 40, D - 0.5]) d.box(L - 0.8, v - 0.35, L - 0.1, v + 0.35, 0, B, W);
  d.box(27, -0.45, L + 0.45, 0, 2.9, 4, RED); d.box(L, 0, L + 0.45, 9, 2.9, 4, RED); d.box(L, 14, L + 0.4, 21, 3, 3.9, LIGHT); d.box(L, 28, L + 0.4, D, 3.2, 3.9, RED);
  // On the roof: low skylights, a white room along the north side, and a billboard with its frame.
  for (const [u, v] of [[14, 9], [24, 7], [34, 10], [13, 20], [23, 19], [33, 22], [20, 29]]) d.box(u - 2.2, v - 0.8, u + 2.2, v + 0.8, H - 0.7, H - 0.2, "#c6cac9"); d.box(2, 37, 30, 44, H - 0.7, H + 1.5, "#e2ded4", ROOF);
  d.box(24.5, D - 1.2, 44.5, D - 0.7, H + 0.6, H + 8.6, "#dfe1df"); d.box(24.7, D - 1.5, 44.3, D - 1.2, H + 0.8, H + 8.4, "#5c6164"); for (const u of steps(24.5, 44.5, 4)) { d.box(u - 0.12, D - 1.9, u + 0.12, D - 1.5, H - 0.7, H + 8.2, "#6b7073"); d.box(u - 0.1, D - 4.2, u + 0.1, D - 1.9, H + 2.6, H + 2.8, "#6b7073"); d.box(u - 0.1, D - 4.3, u + 0.1, D - 4.1, H - 0.7, H + 2.8, "#6b7073"); }
  save("w197462430", "Shops on Avenida Obregón", d, [page("catedral-de-culiacan"), page("avenida-alvaro-obregon")], `The height of about 14 m, the nine panels on both streets, the blank corner, the red strips and the billboard are read from drone photos. The shop fronts, the skylights and the plain north and west sides are estimated. Signs are blank. ${BY}`);
}

// The hotel tower behind it: a white slab with rows of paired windows and dark bands at the top, a stair shaft, and a lower wing to the north. Its sign is left out.
{
  const d = draw([24.8098155, -107.3958421], 9.7), W = "#e4e1db", SIDE = "#dcd9d3", BAND = "#2f3133", GLASS = "#43484b", LINE = "#cfcbc4", ROOF = { roofColor: "#c9c6bf" }, F = 3.05, [L, S0, S1, H] = [29.2, 7.7, 20, 35], [A, B, N, LOW] = [10, 21.6, 38, 23.6];
  d.box(0, 0, L, S0, 0, 5, SIDE, ROOF); d.box(L, S0, L + 7.8, S1, 0, 5, SIDE, ROOF); d.box(0, S1, A, 43, 0, 5, SIDE, ROOF); d.box(B, S1, 26, 43, 0, 5, SIDE, ROOF); d.box(A, N, B, 43, 0, 5, SIDE, ROOF);
  d.box(0, S0, L, S1, 0, H, W, ROOF); d.box(A, S1, B, N, 0, LOW, W, ROOF); d.box(15, S1 - 2, 20.6, S1 + 1.5, 0, H + 5, W);
  // Two dark bands under the roof, on the long sides, and one on the end.
  for (const [a, b, half, m] of [[H - 3.6, H - 2.2, L / 2 - 0.15, L / 2], [H - 6.6, H - 5, L / 2 - 1.2, L / 2]]) d.on("v", S0, m, half, a, b, BAND, 0.1);
  for (const [a, b] of [[H - 3.6, H - 2.2], [H - 6.6, H - 5]]) { d.on("v", S1, 24.9, 4.2, a, b, BAND, 0.1); d.on("v", S1, 5.6, 5.4, a, b, BAND, 0.1); } d.on("u", L, (S0 + S1) / 2, (S1 - S0) / 2 - 0.15, H - 3.6, H - 2.2, BAND, 0.1);
  d.on("v", S0, L / 2, L / 2 + 0.1, H - 4.5, H - 4.2, LINE, 0.16); d.on("u", L, (S0 + S1) / 2, (S1 - S0) / 2 + 0.1, H - 4.5, H - 4.2, LINE, 0.16);
  for (let k = 0; k < 8; k++) { const h = H - 8.8 - F * k; for (const u of [3, 10.4, 18, 25.4]) for (const e of [-0.75, 0.75]) d.on("v", S0, u + e, 0.5, h - 0.7, h + 0.7, GLASS, 0.07); for (const u of [21.9, 26.4]) d.on("v", S1, u, 0.65, h - 0.75, h + 0.75, GLASS, 0.07); d.on("v", S1, 3.3, 0.65, h - 0.75, h + 0.75, GLASS, 0.07); }
  // The lower wing: a band around its top and three rows of windows that look east.
  d.on("u", B, 30.2, 7.7, LOW - 2.4, LOW - 1, BAND, 0.1); d.on("v", N, (A + B) / 2, (B - A) / 2 - 0.1, LOW - 2.4, LOW - 1, BAND, 0.1); d.on("u", B, 29.9, 8.15, LOW - 3, LOW - 2.7, LINE, 0.16); for (let k = 0; k < 6; k++) for (const v of [23.1, 30.7, 34.8]) d.on("u", B, v, 0.6, LOW - 5.8 - F * k, LOW - 4.4 - F * k, GLASS, 0.07);
  d.box(12, 30, 14, 32, LOW, LOW + 1.4, SIDE); d.box(4, 10, 8, 14, H, H + 1.6, SIDE); d.on("v", 0, L / 2, L / 2 - 1, 0.6, 3.6, GLASS, 0.07);
  save("w197462427", "Hotel tower", d, [page("catedral-de-culiacan"), page("avenida-alvaro-obregon")], `Drone photos from the north and the southeast show the parts, the bands and the rows of windows. The height of 35 m is counted from the floors and may be off by 3 m. The west side, the low parts at its foot and the entrance are estimated: no openly licensed photo shows them. ${BY}`);
}

// The bus station: brown block walls with a cream band, and a low canopy on pairs of steel posts all along the bus bays.
{
  const d = draw([24.79745, -107.432091], 20.6), B = "#7d5f4e", CREAM = "#dfd3b8", GL = "#3b464b", STEEL = "#8b8d90", ROOF = "#cfcabf", more = { roofColor: ROOF };
  const plan = [[-48.1, 158.7], [-86.1, 158.8], [-86.2, -10.3], [-86.6, -47.8], [-36.3, -98.5], [-27.1, -101.8], [160.2, -101.8], [160.5, -70.6], [160.9, -33.3], [109.7, -33.9], [109.7, -44.8], [9.8, -43.9], [-31.2, -43.8], [-41.1, -34], [-41.1, 7.7], [-49.2, 7.3], [-48.5, 64.2], [-40.6, 64.7], [-40.2, 101.7], [-48.5, 101.3]], halls = [[-71, -42, -49.4, 156], [-30, -86, 158, -45]];
  d.add(plan, 5.4, 6.6, CREAM, more); d.add([[-71, -42], [-30, -86], [-30, -45], [-42, -34], [-49.4, -34]], 0, 9.4, B, more);
  for (const [a, b, c, e] of halls) { d.box(a, b, c, e, 0, 9.4, B, more); d.box(a - 0.15, b - 0.15, c + 0.15, e + 0.15, 7.6, 9.2, CREAM, more); }
  for (const t of steps(-36, 154, 9)) { d.on("u", -71, t, 3.1, 1.1, 4.4, GL); d.on("u", -49.4, t, 3.1, 0.4, 4.4, GL); } for (const t of steps(-26, 156, 9)) { d.on("v", -86, t, 3.1, 1.1, 4.4, GL); d.on("v", -45, t, 3.1, 0.4, 4.4, GL); }
  const pair = (u, v) => { for (const e of [-0.7, 0.7]) d.box(u + e - 0.28, v - 0.28, u + e + 0.28, v + 0.28, 0, 5.4, STEEL); };
  for (const t of steps(-44, 157, 14)) pair(-83, t); for (const t of steps(-24, 158, 14)) pair(t, -98.6); for (const k of [0.25, 0.5, 0.75]) pair(-84 + 49 * k, -46 - 49 * k);
  save("w187560844", "Central de Autobuses Millenium Culiacán", d, [photo("Central Internacional de Autobuses, Culiacán, 14 de julio de 2022 05.jpg"), photo("Central Internacional de Autobuses, Culiacán, 14 de julio de 2022 39.jpg")], `The walls, the canopy and its posts are drawn from photos of the bus bays (CC0). The height of 9.4 m is the middle one of ${TOPS}. No photo shows the side toward the parking lot, so it is estimated.`);
}

const GLASS = "#3f4d58";
/** Turns meters east and north of the map's center into a drawing's own u and v. */
const local = ([lat, lon], turn) => { const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), x0 = (lon + 107.4245) * 101050, y0 = (lat - 24.799) * KY; return (x, y) => [(x - x0) * c + (y - y0) * s, -(x - x0) * s + (y - y0) * c]; };
// The towers of Tres Ríos. The satellites give where each part stands and how high it is.
/** Panes in rows on one side of a tower. */
const panes = (d, side, w, from, to, n, half, base, floors, storey, tall, color, out) => { for (let k = 0; k < floors; k++) for (const t of steps(from, to, (to - from) / n)) d.on(side, w, t, half, base + k * storey, base + k * storey + tall, color, out); };
{
  // Cuatro Ríos: two towers on a shopping center beside the Humaya.
  const d = draw([24.82371, -107.400751], 0), BROWN = "#b98a62", STONE = "#d3c7b6", RED = { roofColor: "#a3604f" }, PALE = { roofColor: "#cfc9bd" };
  d.add([[-48, -4], [58, -9], [58, 50], [-46, 50]], 0, 31, BROWN, PALE); d.box(-36, 20, 24, 46, 31, 43, BROWN, PALE); d.box(-46, 88, 12, 107, 0, 11, STONE, PALE);
  d.add([[-55, -100], [-52, -60], [-47, -28], [-41, -20], [-41, -4], [13, -6], [13, -16], [1, -24], [-11, -37], [-22, -54], [-24.5, -63], [-26, -100]], 0, 19, BROWN, RED); d.box(-57, -135, -27, -100, 0, 21, BROWN, RED);
  for (const [v0, v1, w] of [[-132, -103, -57], [-97, -66, -55], [-60, -32, -52]]) for (const h of [0.6, 6.4, 12.2]) { d.on("u", w, (v0 + v1) / 2, (v1 - v0) / 2, h, h + 4, GLASS, 0.5); d.on("u", w, (v0 + v1) / 2, (v1 - v0) / 2 + 0.6, h + 4, h + 5.2, STONE, 1.6); }
  for (const [u0, v0, u1, v1, top] of [[-34, 50, 3, 86, 118], [24, 54, 53, 87, 100]]) {
    d.box(u0, v0, u1, v1, 0, top, STONE, PALE); const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
    for (const [side, w, m, half] of [["v", v0, mu, (u1 - u0) / 2], ["v", v1, mu, (u1 - u0) / 2], ["u", u0, mv, (v1 - v0) / 2], ["u", u1, mv, (v1 - v0) / 2]]) {
      const low = side === "v" && w === v0 ? 46 : 9; // The shopping center hides the lower floors of the south side.
      for (const t of [0.34, 0.5, 0.66, 0.82]) for (const e of [-1, 1]) d.on(side, w, m + e * half * t, 0.55, low, top - 2, GLASS, 0.15);
      d.on(side, w, m, 3, low, top - 2, "#5a5650", 0.12); for (let h = low; h < top - 4; h += 4.1) d.on(side, w, m, 3, h, h + 0.9, STONE, 0.5);
    }
  }
  d.box(-24, 60, -7, 76, 118, 120.43, STONE, PALE);
  save("w582752323", "Cuatro Ríos", d, [page("parque-las-riberas-de-culiacan")], `Two towers on a shopping center, drawn from a photo taken during construction. Where the towers and wings stand, and the heights of the wings, are from ${TOPS}. The satellites stop near 100 m, so the second tower may be higher. No source says which tower is Torre Miletto, so the 120.43 m is given to the western one, which was finished first. ${BY}`,
    { height: { value: 120.43, source: "https://www.luznoticias.mx/2025-06-05/sinaloa/este-es-el-edificio-mas-alto-de-culiacan-cuanto-mide-y-cuantos-pisos-tiene/247368", checked: "2026-12-28" } });
}
{
  // Torre Santa María: a stepped white block with green glass, on a low base.
  const d = draw([24.815191, -107.398683], -36.1), WHITE = "#ece7dc", GREEN = "#5f857c", ROOF = { roofColor: "#d8d3c8" };
  d.add([[-22.2, -24], [33.4, -24], [33.3, 17.1], [-22.2, 17.1]], 0, 12.6, WHITE, ROOF); d.box(6, -5, 28, 16, 12.6, 46, WHITE, ROOF); d.box(9, -1, 25, 13, 46, 52, WHITE, ROOF);
  for (const [side, w, a, b] of [["v", -5, 7, 27], ["v", 16, 7, 27], ["u", 6, -4, 15], ["u", 28, -4, 15]]) panes(d, side, w, a, b, 5, 1.5, 14, 8, 4, 2.7, GREEN, 0.15);
  for (const [side, w, a, b] of [["v", -1, 10, 24], ["v", 13, 10, 24], ["u", 9, 0, 12], ["u", 25, 0, 12]]) d.on(side, w, (a + b) / 2, (b - a) / 2, 47.4, 50.6, GREEN, 0.15);
  for (const [side, w, a, b] of [["v", -24, -21, 32], ["v", 17.1, -21, 32], ["u", -22.2, -23, 16], ["u", 33.4, -23, 16]]) for (const h of [1, 5, 9]) d.on(side, w, (a + b) / 2, (b - a) / 2, h, h + 2, GREEN, 0.15);
  save("w1361174720", "Torre Santa María", d, [page("torre-tres-rios")], `Drawn from photos. Heights and the place of each part are read from ${TOPS}. ${BY}`);
}
{
  // Hotel Lucerna: a long sand-colored slab with an arched top floor and small domes.
  const d = draw([24.813755, -107.398267], -11.1), SAND = "#dcc59d", ROOF = { roofColor: "#cbb894" };
  d.box(-24, -12.3, 24, 7.7, 0, 37, SAND, ROOF); d.box(-24.5, -12.8, 24.5, 8.2, 32.4, 33, "#cbb086"); d.box(-24.5, -12.8, 24.5, 8.2, 4.4, 5, "#cbb086"); d.box(-28.5, -8, -24, 3.6, 0, 34, SAND, ROOF); d.box(24, -6, 28, 5, 0, 12, SAND, ROOF);
  for (const w of [-12.3, 7.7]) { panes(d, "v", w, -23, 23, 12, 1.1, 5.8, 8, 3.3, 2, "#5b4d3f", 0.15); for (const t of steps(-23, 23, 3.83)) d.arch("v", w, t, 1.3, 33.4, 36.4, "#5b4d3f", 0.15); d.on("v", w, 0, 22, 0.6, 3.8, "#5b4d3f", 0.15); }
  for (const u of [-21, 21]) { d.ring(u, -2.3, 3, 37, 39.4, SAND, { n: 12 }); d.dome(u, -2.3, 2.8, 39.4, 41.6, "#b9855a"); }
  save("w194368444", "Hotel Lucerna", d, [page("torre-tres-rios")], `Drawn from photos. The height is read from ${TOPS}. ${BY}`);
}
{
  // Hotel One: cream ends and a blue middle, beside the mall's entrance.
  const at = [(1807.5 / KY) + 24.799, 2456.5 / 101050 - 107.4245], d = draw(at, 41.2), CREAM = "#e9e1cd", BLUE = "#2f6cab", ROOF = { roofColor: "#b8a79b" }, H = 27;
  d.box(-15.8, -9.4, 15.8, 9.4, 0, H, CREAM, ROOF); for (const v of [-9.5, 9.5]) d.box(-5.6, Math.min(v, v * 0.9), 6.4, Math.max(v, v * 0.9), 0, H + 0.8, BLUE, ROOF); d.box(-3, -5, 4, 5, H, H + 3, BLUE, ROOF); d.box(15.6, -5, 16.1, 1.6, 2, H - 1.5, BLUE); d.box(16, -2.6, 16.3, -0.8, 3, H - 2.5, "#dfe6e2");
  for (const w of [-9.5, 9.5]) panes(d, "v", w, -15, 15, 9, 0.6, 3.9, 7, 3.2, 1.4, "#c3ced4", 0.12); for (const w of [-9.5, 9.5]) d.on("v", w, 0, 6, 0.3, 3, GLASS, 0.2);
  save("w1053721264", "Hotel One", d, [page("forum-culiacan"), page("torre-tres-rios")], `Drawn from photos, without its sign. The height is read from ${TOPS}. ${BY}`);
}
{
  // Unidad de Gobierno, on the bank of the Humaya: a long white wing with narrow windows, a passage under it, a corner of glass, and a second wing.
  const at = [(3236 / KY) + 24.799, 2121 / 101050 - 107.4245], WHITE = "#f0eeea", TEAL = "#46696a", DARKW = "#4b5557", ROOF = { roofColor: "#a5493d" };
  {
    const d = draw(at, 2.95), E = 13.3, H = 24;
    d.box(-13.3, -56.4, E, -42, 0, 17.5, WHITE, ROOF); d.box(-13.3, -42, E, -2, 0, H - 1.5, WHITE, ROOF); d.box(-13.3, -2, E, 25, 13.5, H, WHITE, ROOF); d.box(-13.3, 25, E, 57, 0, H, WHITE, ROOF); d.box(-13.3, -2, -9.5, 25, 0, 13.5, WHITE);
    for (const [w, lines] of [[E, 1], [-13.3, 0]]) { for (const v of steps(-55, -43, 2.4)) d.on("u", w, v, 0.45, 3.6, 15.6, DARKW, 0.1); for (const v of steps(-40, -5, 2.6)) d.on("u", w, v, 0.5, 8, 18.4, DARKW, 0.1); for (const v of steps(-40, -5, 3)) d.on("u", w, v, 0.55, 20, 21.2, DARKW, 0.1); for (const v of steps(-38, -6, 5)) d.on("u", w, v, 0.7, 2.2, 3.8, DARKW, 0.1); if (lines) d.on("u", w, 11.5, 12, 18.6, 22, TEAL, 0.12); }
    for (const v of [30, 33]) d.on("u", E, v, 0.35, 18, 20.4, DARKW, 0.1); for (const [x, y] of [[-9, 57], [E - 10, 57]]) d.box(x, y - 1, x + 8, y + 0.2, 4, H - 2, TEAL);
    // The glass corner toward the car park, and the open stairs beside it.
    d.box(3, 57, 13, 76, 0, H + 1.6, WHITE, ROOF); for (const [side, w, t, half] of [["u", 13, 69, 5], ["v", 76, 8.4, 3.6]]) { d.on(side, w, t, half, 0.4, H - 1.6, TEAL, 0.14); for (const h of steps(3.5, H - 3, 3.4)) d.on(side, w, t, half, h, h + 0.22, "#dfe3df", 0.2); }
    for (const [u, v] of [[-8, -48], [-6, -30], [-6, -14], [-5, 8], [-6, 36], [-6, 46]]) d.box(u, v, u + 4, v + 9, H - (v < -42 ? 6.6 : v < -2 ? 1.6 : 0.1), H + (v < -42 ? -4.8 : v < -2 ? 0.2 : 1.7), "#9da19f");
    save("w190381036", "Unidad de Gobierno", d, [page("parque-las-riberas-de-culiacan"), "https://www.luznoticias.mx/2021-06-14/sinaloa/inaugura-quirino-ordaz-la-unidad-de-gobierno-en-culiacan/117852"], `Drawn from an aerial photo, without its sign. The map still has an earlier owner's name. The news page places it in Tres Ríos in front of the stadium's car park, which fits this outline. The height of about 24 m is read from ${TOPS}. ${BY}`);
  }
  {
    const d = draw([(3307.4 / KY) + 24.799, 2076 / 101050 - 107.4245], 0.2), H = 24;
    d.box(-26.3, -10.2, 26.3, 10.4, 0, H, WHITE, ROOF); for (const w of [-10.2, 10.4]) for (const u of steps(-21, 21, 2.8)) d.on("v", w, u, 0.45, 1.2, H - 3.4, DARKW, 0.1); for (const u of [-18, -4, 10]) d.box(u, -4, u + 10, 0, H, H + 1.7, "#9da19f");
    save("w190381047", "Unidad de Gobierno, ala poniente", d, [page("parque-las-riberas-de-culiacan")], `Drawn from an aerial photo, without its sign. The height of about 24 m is read from ${TOPS}. ${BY}`);
  }
}
{
  // Torre Tres Afluencias: three heights on the map's outline. No open photo shows it, so it stays plain.
  const d = draw([24.818424, -107.405014], 0), W = "#d6d3cb", more = { windows: "auto", roofColor: "#c9c4b8" };
  d.add([[-24, -5.4], [38.1, -24.1], [39.8, -18.2], [47.1, -21], [55.1, 3.5], [-17.7, 26.6]], 0, 68, W, more); d.add([[-41.7, -0.4], [-24, -5.4], [-17.7, 26.6], [-26.9, 20.6], [-31.4, 8.4], [-38.4, 10]], 0, 74, W, more); d.add([[-12, -7], [14, -14], [19, 6], [-6, 15]], 68, 79, W, more);
  save("w584075853", "Torre Tres Afluencias", d, [], `No openly licensed photo was found, so only the outline and the three heights, read from ${TOPS}, are true to the place. Windows and color are typical ones.`);
}

// ---------------------------------------------------------------- Campuses
// Ciudad Universitaria, the Tecnológico de Culiacán, the Tec de Monterrey, the UAdeO and the USE. Outlines are from OpenStreetMap, and the height of each building was read from the satellites into culiacan-campus.json.
const CAMPUS = JSON.parse(readFileSync(new URL("culiacan-campus.json", import.meta.url), "utf8"));
/** A drawing in meters east and north of an outline's first corner, with the outline counterclockwise. */
function plot({ ring }) {
  const [o] = ring, kx = KY * cos((o[0] * PI) / 180), d = draw(o, 0), open = ring.slice(0, -1).map(([lat, lon]) => [(lon - o[1]) * kx, (lat - o[0]) * KY]), size = open.reduce((n, [x, y], i) => { const [a, b] = open[(i + 1) % open.length]; return n + x * b - a * y; }, 0), r = size > 0 ? open : [...open].reverse();
  return { d, r, xy: (x, y) => [x - (o[1] + 107.4245) * 101050, y - (o[0] - 24.799) * KY] };
}
/** Every straight side as its length and a way to put a piece on it: `t` along the side and `o` outward, in meters. */
const sidesOf = (d, r) => r.map((a, i) => {
  const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]], at = (t, o) => [a[0] + u[0] * t + n[0] * o, a[1] + u[1] * t + n[1] * o];
  return { l, u, n, at, put: (t0, t1, o0, o1, base, top, color, more) => d.add([at(t0, o0), at(t0, o1), at(t1, o1), at(t1, o0)].reverse(), base, top, color, more) };
});
/** The outline moved outward by `by` meters. */
const widen = (r, by) => r.map((p, i) => { const a = r.at(i - 1), b = r[(i + 1) % r.length], n = (q, s) => { const l = Math.hypot(s[0] - q[0], s[1] - q[1]) || 1; return [(s[1] - q[1]) / l, -(s[0] - q[0]) / l]; }, [m, k] = [n(a, p), n(p, b)], c = Math.max(0.35, 1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + ((m[0] + k[0]) * by) / c, p[1] + ((m[1] + k[1]) * by) / c]; });
/** A school building: floors with bands of windows between posts, open corridors along its longest side, and a flat roof with water tanks. */
function hall(b, { wall, trim = wall, post = wall, glass = "#48545a", roof = "#d3d0c8", walk = true, fascia = 0.9, every = 6 }) {
  const { d, r } = plot(b), H = Math.max(3.4, b.top), floors = Math.max(1, Math.round(H / 3.6)), storey = (H - 0.4) / floors, sides = sidesOf(d, r), long = Math.max(...sides.map((s) => s.l)), first = sides.findIndex((s) => s.l === long);
  d.add(r, 0, H, wall, { roofColor: roof }); d.add(widen(r, walk ? 0.5 : 0.25), H - fascia, H + 0.35, trim, { roofColor: roof });
  sides.forEach((s, i) => {
    if (s.l < 7) return; const out = walk && (i === first || (s.l > long * 0.85 && i % 2 === first % 2 && floors > 1 && r.length > 5)), n = Math.max(1, Math.round(s.l / every)), gap = s.l / n;
    for (let k = 0; k < floors; k++) { const y = k * storey; if (s.l > 12) s.put(0.9, s.l - 0.9, 0.02, 0.1, y + (out ? 0.2 : 1.1), y + Math.min(storey - 0.5, 2.9), glass); if (out && k) { s.put(0, s.l, 0, 2, y - 0.25, y, trim); s.put(0, s.l, 1.88, 2, y, y + 1, trim); } }
    for (let k = 0; k <= n; k++) { const t = Math.min(s.l - 0.25, Math.max(0.25, k * gap)); s.put(t - 0.2, t + 0.2, 0, out ? 0.22 : 0.3, 0, H - 0.5, post); if (out && floors > 1) s.put(t - 0.17, t + 0.17, 1.66, 2, 0, H - 0.5, post); }
    if (out) s.put(0, s.l, 0, 2.2, H - 0.45, H + 0.35, trim, { roofColor: roof });
  });
  const c = [0, 1].map((k) => r.reduce((t, p) => t + p[k], 0) / r.length), s = sides[first], in1 = r.length < 6; // Tanks and air conditioners, only where the middle of the outline is surely roof.
  if (in1) for (const [t, k, w] of [[-0.3, 0.1, 1.1], [-0.05, -0.12, 0.8], [0.22, 0.08, 1.1], [0.34, -0.1, 0.8]]) { const p = [c[0] + s.u[0] * s.l * t + s.n[0] * s.l * k * 0.4, c[1] + s.u[1] * s.l * t + s.n[1] * s.l * k * 0.4]; d.add([[-w, -w], [w, -w], [w, w], [-w, w]].map(([x, y]) => [p[0] + s.u[0] * x + s.n[0] * y * 0.7, p[1] + s.u[1] * x + s.n[1] * y * 0.7]), H + 0.2, H + 1.4, w > 1 ? "#c5c8c8" : "#4b4e50"); }
  return d;
}
const campus = (key, names, page, look, special = {}) => { for (const [id, b] of Object.entries(CAMPUS[key].buildings)) if (b.top && special[id] !== null) (special[id] ?? ((x) => save(id, x.name ?? names, hall(x, look(x, id)), page, look.notes)))(b, id); };

// Ciudad Universitaria: white halls with flat pale roofs, some with blue, and the brick-red Torre Académica.
{
  const from = [page("universidad-autonoma-de-sinaloa")], look = (b, id) => { const k = Number(id.slice(-2)) % 5; return { wall: ["#e9e5da", "#e3ddcf", "#ece9e1", "#dfd9cc", "#e9e5da"][k], trim: ["#f1eee6", "#e8e3d7", "#3a68a6", "#f1eee6", "#ded7c8"][k], roof: k === 4 ? "#a99a8f" : "#dbd9d2" }; };
  look.notes = `The outline is from OpenStreetMap and the height from ${TOPS}. The white walls, pale roofs and open corridors follow aerial photos of the campus. The number of windows and posts, and which halls have blue edges, are estimated. ${BY}`;
  campus("uas", "Universidad Autónoma de Sinaloa", from, look, {
    w268795875: null, w289026180: null,
    w262526484: (b, id) => {
      const { d, r } = plot(b), RED = "#b8512f", DARK = "#9c4226", ROOF = { roofColor: "#d9d2c6" }, s = sidesOf(d, r);
      const { xy } = plot(b), P = (list) => list.map(([x, y]) => xy(x, y));
      d.add(r, 0, 11, RED, ROOF); d.add(widen(r, 0.15), 10.2, 11.4, DARK, ROOF);
      // The stage tower in the west, the sloping hall in front of it, a low vault and the wing of classrooms.
      d.add(P([[4186, 2525], [4204, 2534], [4213, 2516], [4195, 2507]]), 0, 21, RED, ROOF); d.add(P([[4206, 2527], [4226, 2536], [4240, 2508], [4214, 2495], [4202, 2519]]), 0, 16.5, RED, { ...ROOF, roof: "slope", roofHeight: 2.4, slopeToward: 120 });
      d.add(P([[4228, 2537], [4243, 2543], [4256, 2517], [4241, 2510]]), 11, 15, "#c9c2ae", { roofColor: "#c4bfae", roof: "gable", roofHeight: 2.6 }); d.add(P([[4246, 2500], [4262, 2508], [4270, 2491], [4254, 2483]]), 0, 13.5, RED, ROOF);
      for (const q of s) if (q.l > 12) { for (const h of [1.2, 5]) for (const t of steps(2, q.l - 2, 4.2)) q.put(t - 1.1, t + 1.1, 0.02, 0.12, h, h + 1.7, "#3d3a3c"); q.put(0, q.l, 0, 0.25, 8.2, 8.5, DARK); }
      save(id, "Torre Académica UAS", d, from, `Drawn from three aerial photos: brick-red blocks, a high stage tower, a sloping hall, a low vault and a wing with small windows. Where each part stands and how high it is are read from ${TOPS} and simplified. ${BY}`);
    },
    w268795882: (b, id) => {
      const { d, r } = plot(b), s = sidesOf(d, r); d.add(r, 0, 10.4, "#d9d4c8", { roofColor: "#d2cfc6" }); d.add(widen(r, 1.2), 8.7, 11.2, "#ece8de", { roofColor: "#d9d6cd" }); d.add(widen(r, 1.6), 4.6, 5.3, "#ece8de");
      for (const q of s) if (q.l > 10) { q.put(1, q.l - 1, 0.02, 0.12, 0.5, 4.4, "#3f4c52"); q.put(1, q.l - 1, 0.02, 0.12, 5.4, 8.5, "#3f4c52"); for (const t of [0.4, ...steps(1, q.l - 1, 4.5), q.l - 0.4]) q.put(t - 0.18, t + 0.18, 0, 1.35, 0, 8.8, "#e6e1d5"); }
      save(id, b.name, d, from, `The outline is from OpenStreetMap and the height of about 11 m from ${TOPS}. No open photo shows the library up close, so its glass front between white fins under a heavy flat roof is estimated from an aerial photo. ${BY}`);
    },
  });
}

// The UAdeO: cream walls under broad brick-red roofs. The theater is a model.
{
  const from = [page("universidad-de-occidente")], CREAM = "#e6dfcf", RED = "#8e3d2c", look = (b) => ({ wall: CREAM, trim: RED, post: CREAM, roof: "#cfc8ba", walk: b.top > 6, fascia: 1.3 });
  look.notes = `The outline is from OpenStreetMap and the height from ${TOPS}. The cream walls and the brick-red edge of the roof follow photos of the campus. The number of windows and posts is estimated. ${BY}`;
  const red = (b, id) => { // Two floors of cream and glass, with a brick-red block in the middle and a red band all around the top.
    const { d, r } = plot(b), s = sidesOf(d, r), H = b.top; d.add(r, 0, H, CREAM, { roofColor: "#cfc8ba" }); d.add(widen(r, 0.8), H - 1.9, H + 0.5, RED, { roofColor: "#cfc8ba" });
    for (const q of s) if (q.l > 14) { const m = q.l / 2; for (const [t0, t1] of [[1, m - 5.4], [m + 5.4, q.l - 1]]) { if (t1 - t0 < 1.5) continue; q.put(t0, t1, 0.02, 0.12, H * 0.42, H - 2, "#46616e"); q.put(t0, t1, 0.02, 0.12, 0.4, H * 0.3, "#46616e"); q.put(t0 - 0.4, t1 + 0.4, 0, 0.7, H * 0.3, H * 0.42, "#efe9db"); } q.put(m - 5.2, m + 5.2, 0, 1.1, 0, H - 1.6, "#9a4a35"); q.put(m - 1.8, m + 1.8, 1.1, 1.2, 0, 3, "#39434a"); q.put(m - 4.4, m + 4.4, 1.1, 1.2, H * 0.5, H - 2.4, "#46616e"); }
    save(id, b.name, d, from, `Drawn from a photo of one front, and repeated on the other long sides. The outline is from OpenStreetMap and the height from ${TOPS}. ${BY}`);
  };
  campus("uadeo", "Universidad Autónoma de Occidente", from, look, { w1570572652: null, w1594780976: null, w1594780977: null, w1594780978: null, w1573154212: null, w189803239: red, w189803218: red });
}

// The Tec de Monterrey: the two halls and the café that no open photo shows from near. The student center, the covered court and two classroom buildings are models, drawn by culiacan-tecmty.mjs.
{
  const from = [page("campus-sinaloa-del-tec-de-monterrey")], WHITE = "#ebe7db", TAN = "#d5c6a2", GRAYLINE = "#96a0a4", PANE = "#3f4b53", RIM = "#c3c9ca", LESS = `${TOPS}, less the 2.5 m that it reads too much on the buildings of this campus that photos show`;
  // Floors of 3.1 m like those of the classrooms that photos show: a gray line at the sills and a tan band over the windows.
  const floors = (id, top, notes) => {
    const { d, r } = plot(CAMPUS.tec.buildings[id]), n = Math.round((top - 1.2) / 3.1); d.add(r, 0, top - 0.6, WHITE, { roofColor: "#c9c5ba" }); d.add(widen(r, 0.02), top - 0.6, top, WHITE, { roofColor: "#c9c5ba" });
    for (const s of sidesOf(d, r)) for (let k = 0; k < n; k++) {
      const y = k * 3.1; if (s.l < 3) continue; s.put(0, s.l, 0.01, 0.05, y + 2.55, y + 3.1, TAN); s.put(0, s.l, 0.01, 0.05, y + 0.95, y + 1.05, GRAYLINE);
      if (s.l > 6) for (const t of steps(0.4, s.l - 0.4, 7.1)) { const w = Math.min(3.1, s.l / 2 - 0.7); s.put(t - w, t + w, 0.01, 0.06, y + 1.05, y + 2.55, PANE); if (n < 5) { for (const m of [-0.5, 0, 0.5]) s.put(t + m * w - 0.07, t + m * w + 0.07, 0, 0.16, y + 1.05, y + 2.55, RIM); s.put(t - w, t + w, 0.03, 0.1, y + 2.05, y + 2.12, RIM); } else s.put(t - 0.07, t + 0.07, 0, 0.16, y + 1.05, y + 2.55, RIM); }
    }
    const long = sidesOf(d, r).reduce((a, c) => (c.l > a.l ? c : a)); for (const t of steps(3, long.l - 3, 6)) long.put(t - 0.8, t + 0.8, -4.6, -3.4, top - 0.1, top + 0.9, "#b9bdbd"); save(id, "Tecnológico de Monterrey", d, from, notes);
  };
  floors("w186545819", 10.5, `The outline is from OpenStreetMap. No open photo shows this building, so its bands and windows are those of the classrooms beside it, and are estimated. The height is ${LESS}. ${BY}`);
  floors("w1482672100", 22.9, `The outline is from OpenStreetMap. No open photo shows this building, so its floors, colors and windows are estimated after the other ones of the campus. The height is ${LESS}. ${BY}`);
  {
    // The café's low hall, behind the turquoise umbrellas.
    const d = draw([24.8019734, -107.4219122], -11.3), H = 3.9; d.box(-10.2, -10.7, 10.2, 10.7, 0, H, "#e8dabd", { roofColor: "#c9c5ba" }); d.box(-12, -12, 11, 11.4, H, H + 0.45, "#ddcfb2", { roofColor: "#c9c5ba" });
    for (const w of [-10.7, 10.7]) for (const u of steps(-9.4, 9.4, 4.7)) { d.on("v", w, u, 1.95, 0.4, 3, PANE, 0.08); for (const e of [-0.65, 0.65]) d.on("v", w, u + e, 0.05, 0.4, 3, RIM, 0.12); } for (const w of [-10.2, 10.2]) for (const v of steps(-9.8, 9.8, 4.9)) { d.on("u", w, v, 2.05, 0.4, 3, PANE, 0.08); for (const e of [-0.7, 0.7]) d.on("u", w, v + e, 0.05, 0.4, 3, RIM, 0.12); }
    save("w584077532", "Tecnológico de Monterrey", d, from, `A photo shows the tables under umbrellas beside this hall, but only its dark openings behind the trees. The outline is from OpenStreetMap, simplified to a rectangle. The walls, windows and roof are estimated, and the height is ${LESS}. That it is the café is likely, not certain. ${BY}`);
  }
}
// The Unidad de Servicios Estatales: a wide office building around an open court toward the car park.
{
  const { d, r } = plot(CAMPUS.use.buildings.w191518799), s = sidesOf(d, r), { xy } = plot(CAMPUS.use.buildings.w191518799), W = "#d9d2c4", ROOF = { roofColor: "#c8c2b6" }, P = (list) => list.map(([x, y]) => xy(x, y)), H = 15.4;
  // The satellites show a court of 28 by 18 m in the middle, so the building is drawn as pieces around it.
  const c = [-2037, -1131], u = [0.842, -0.54], n = [0.54, 0.842], at = (a, b) => [c[0] + u[0] * a + n[0] * b, c[1] + u[1] * a + n[1] * b];
  d.add(r, 0, 5, W, ROOF);
  const court = [at(-14, 4), at(14, 4), at(14, 24), at(-14, 24)], cut = (ring, f) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q); return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [p.map((v, k) => v + ((q[k] - v) * a) / (a - b))] : [])]; }), of = (p, k) => (p[0] - c[0]) * k[0] + (p[1] - c[1]) * k[1], whole = CAMPUS.use.buildings.w191518799.ring.slice(0, -1).map(([lat, lon]) => [(lon + 107.4245) * 101050, (lat - 24.799) * KY]);
  const west = cut(whole, (p) => -14 - of(p, u)), east = cut(whole, (p) => of(p, u) - 14), mid = cut(cut(cut(whole, (p) => of(p, u) + 14), (p) => 14 - of(p, u)), (p) => 4 - of(p, n));
  for (const [ring, top] of [[west, 18], [east, 16], [mid, H]]) { const q = P(ring); d.add(q, 5, top, W, ROOF); d.add(q, top, top + 0.7, "#eae5da", ROOF); }
  for (const q of s) if (q.l > 6) { const top = [18, 16, H][Math.abs(of([q.at(q.l / 2, 0)[0] - xy(0, 0)[0], q.at(q.l / 2, 0)[1] - xy(0, 0)[1]], u)) <= 14 ? 2 : of([q.at(q.l / 2, 0)[0] - xy(0, 0)[0], q.at(q.l / 2, 0)[1] - xy(0, 0)[1]], u) < 0 ? 0 : 1]; for (let h = 1; h < top - 2.4; h += 3.8) q.put(0.7, q.l - 0.7, 0.02, 0.14, h, h + 1.9, "#46545c"); for (const t of steps(0, q.l, 5.5)) q.put(t - 0.25, t + 0.25, 0, 0.4, 0, top, "#eae5da"); }
  void court; const door = P([at(-9, 27), at(9, 27), at(9, 19), at(-9, 19)]); d.add(door, 4.1, 4.9, "#eae5da"); for (const a of [-8, 0, 8]) d.add(P([at(a - 0.35, 26.4), at(a + 0.35, 26.4), at(a + 0.35, 25.7), at(a - 0.35, 25.7)]), 0, 4.1, "#eae5da");
  save("w191518799", "Unidad de Servicios Estatales", d, [], `The outline and name are from OpenStreetMap. The two high wings, the middle part and the open court between them follow ${TOPS}. No openly licensed photo was found, so the colors, the rows of windows and the entrance roof are estimated.`);
}
