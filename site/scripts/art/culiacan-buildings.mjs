// Buildings of Culiacán as sections: the cathedral, the Santuario, the art museum, the city hall, the state government palace, the Garmendia market, the university's old main building, the airport, the bus station, the Forum mall, the towers of Tres Ríos and the science center.
// Outlines are from OpenStreetMap (ODbL). Shapes and colors are estimated from openly licensed photos, most by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0). Statues, coats of arms, lettering and advertising are left out.
// Run with: node site/scripts/art/culiacan-buildings.mjs
import { mkdirSync, writeFileSync } from "node:fs";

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

// The cathedral: u runs from the west front to the east.
{
  const d = draw([24.8087879, -107.3944394], 8), CREAM = "#ece2c8", STONE = "#c08d79", WHITE = "#f1ece0", TRIM = "#a98577", ROOF = "#cfc9bc", AX = -12.7, H = 18, roof = { roofColor: ROOF };
  d.box(0, -24.8, 21, -0.2, 0, H - 0.4, CREAM, roof); d.box(-0.4, -25.2, 21.3, 0.2, H - 1, H, TRIM, roof);
  d.box(21, -21, 62, -5.6, 0, 16.4, CREAM, roof); d.box(20.9, -21.3, 44, -5.3, 15.7, 16.3, TRIM, roof);
  d.box(44, -32.5, 75.5, 6.2, 0, 16.2, CREAM, roof); d.box(43.7, -32.8, 75.8, 6.5, 15.5, 16.1, TRIM, roof); d.box(34.5, -32.5, 44, -21, 0, 5.4, CREAM, { ...roof, windows: "separate" });
  for (const v of [-21, -5.6]) { for (const u of [24, 27.4, 34, 40.5]) { d.arch("v", v, u, 0.95, 9.6, 13.4, TRIM, 0.12); d.arch("v", v, u, 0.62, 10, 13, DARK, 0.18); } for (const u of [21.6, 30.6, 37.4]) d.on("v", v, u, 0.5, 0, 16, CREAM, 0.5); }
  for (const v of [-32.5, 6.2]) for (const u of [48, 51.4, 61, 64.4]) { d.arch("v", v, u, 0.95, 9.6, 13.4, TRIM, 0.12); d.arch("v", v, u, 0.62, 10, 13, DARK, 0.18); }
  // Four strips of pink stone up the front, small round openings between them, and the door.
  for (const v of [-24, -19.5, -5.9, -1.2]) d.on("u", 0, v, 0.85, 0, H - 1, STONE, 0.3);
  for (const v of [-21.7, -3.5]) for (const h of [2, 6.4, 10.8, 15.2]) d.on("u", 0, v, 0.55, h, h + 0.8, TRIM, 0.16);
  d.on("u", 0, AX, 3.3, 0, 8.2, "#b9a7a3", 0.3); d.arch("u", 0, AX, 1.7, 0, 5.4, "#6e2b26", 0.42); d.on("u", 0, AX, 4.1, 9.6, 10.1, TRIM, 0.4);
  for (const v of [AX - 2.2, AX + 2.2]) { d.arch("u", 0, v, 1.2, 10.4, 15.2, TRIM, 0.2); d.arch("u", 0, v, 0.8, 10.8, 14.4, DARK, 0.3); }
  // The curved gable with the clock.
  for (const [h, t] of [[6.1, 19.4], [4.7, 20.8], [4, 22], [3.2, 22.9], [1.7, 25], [0.8, 26.6]]) d.box(0.1, AX - h, 1.3, AX + h, H, t, CREAM, { roofColor: TRIM });
  d.ring(0.7, AX, 0.35, 26.6, 28.4, STONE, { n: 6 }); d.on("u", 0.1, AX, 0.85, 22, 23.7, TRIM, 0.14); d.on("u", 0.1, AX, 0.6, 22.25, 23.45, "#33475e", 0.2);
  // Two towers: two square stages, a round one with open arches, and a small dome.
  for (const v of [-21.5, -3.6]) {
    const c = 3.8, sq = (h, a, b, color, more) => d.box(c - h, v - h, c + h, v + h, a, b, color, more), posts = (r, half, a, b) => { for (const x of [-1, 1]) for (const y of [-1, 1]) d.box(c + x * r - half, v + y * r - half, c + x * r + half, v + y * r + half, a, b, TRIM); };
    for (const [h, a, b] of [[3.05, H, 24.6], [2.85, 25, 32.2]]) { sq(h, a, b, CREAM); posts(h, 0.42, a, b); sq(h + 0.6, b - 0.1, b + 0.45, TRIM); for (const [side, w, t] of [["u", c - h, v], ["u", c + h, v], ["v", v - h, c], ["v", v + h, c]]) { d.arch(side, w, t, 1.35, a + 0.7, a + 5.4, TRIM, 0.15); d.arch(side, w, t, 0.95, a + 0.8, a + 4.8, DARK, 0.24); } }
    d.ring(c, v, 1.5, 32.6, 39.2, DARK, { n: 8 }); for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * 2 * PI; d.ring(c + 2.15 * cos(a), v + 2.15 * sin(a), 0.45, 32.6, 39.2, WHITE, { n: 6 }); }
    d.ring(c, v, 2.55, 38, 39.4, CREAM, { n: 8 }); d.ring(c, v, 2.75, 39.4, 39.9, TRIM, { n: 8 }); d.ring(c, v, 2.2, 39.9, 41, CREAM, { n: 8 }); d.dome(c, v, 2.15, 41, 43, WHITE); d.ring(c, v, 0.45, 42.9, 44, WHITE, { n: 8 });
    d.box(c - 0.09, v - 0.09, c + 0.09, v + 0.09, 44, 47, DARK); d.box(c - 0.08, v - 0.6, c + 0.08, v + 0.6, 45.8, 46, DARK);
  }
  // The great dome over the crossing.
  d.ring(51, AX - 0.4, 6.2, 16.2, 22, CREAM, { n: 8 }); d.ring(51, AX - 0.4, 6.5, 21.7, 22.4, TRIM, { n: 8 });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI, u = 51 + 5.75 * cos(a), v = AX - 0.4 + 5.75 * sin(a); d.ring(u, v, 0.75, 17.6, 20.8, DARK, { n: 8 }); }
  d.dome(51, AX - 0.4, 6, 22.4, 28.9, WHITE, 24); d.ring(51, AX - 0.4, 1, 28.7, 31, CREAM, { n: 8 }); d.dome(51, AX - 0.4, 1.15, 31, 32, WHITE, 10);
  save("w139261069", "Catedral de Nuestra Señora del Rosario", d, [page("catedral-de-culiacan"), photo("Catedral de Culiacán.jpg"), photo("Catedral basílica de Nuestra Señora del Rosario 01.JPG"), photo("Catedral basílica de Nuestra Señora del Rosario 02.JPG"), photo("Catedral de San Miguel Árcangel, Culiacán.jpg")], `All heights are estimated from a photo of the front and its width on the map, about 47 m to the crosses. One web page gives 24.75 m without saying to which point, but that can't be the towers: the front would be twice as wide as in the photos, and ${TOPS} reads up to 38 m here. ${BY}`);
}

// The Santuario: a wide front of pink stone with one tall bell tower and two small ones. The front faces southwest, where the map's outline is round.
{
  const d = draw([24.808215, -107.400559], 45.2), PINK = "#c4877b", GRAY = "#c9ccca", CREAM = "#efe9dc", GOLD = "#d2a63c", BLUE = "#31486b", AX = -0.8, F = -13.5;
  d.box(-8, -9, 29, 9.6, 0, 13.5, "#a8674f", { windows: "separate", roofColor: "#bdb6a9" }); d.box(F, AX - 8, -7, AX + 8, 0, 17.6, GRAY, { roofColor: PINK });
  for (const [a, b] of [[7.6, 8.2], [17, 17.9]]) d.box(F - 0.4, AX - 8.4, -6.7, AX + 8.4, a, b, PINK);
  for (const v of [-7.6, -4.9, -2.7, 2.7, 4.9, 7.6]) d.on("u", F, AX + v, 0.42, 0, 17, PINK, 0.35);
  // The porch with three arches, and the balcony on it.
  d.box(F - 2.4, AX - 6.6, F, AX + 6.6, 0, 8.4, CREAM, { roofColor: PINK }); d.box(F - 2.7, AX - 6.9, F, AX + 6.9, 7.7, 8.4, PINK); d.box(F - 2.6, AX - 6.7, F - 2.2, AX + 6.7, 8.4, 9.5, PINK);
  for (const v of [-6.2, -2.2, 2.2, 6.2]) d.on("u", F - 2.4, AX + v, 0.45, 0, 7.7, PINK, 0.3);
  for (const [v, h, t] of [[-4.2, 1.35, 5], [0, 1.6, 5.6], [4.2, 1.35, 5]]) { d.arch("u", F - 2.4, AX + v, h + 0.35, 0, t + 0.4, PINK, 0.16); d.arch("u", F - 2.4, AX + v, h, 0, t, v ? "#8f8a82" : "#4c2f22", 0.26); }
  d.box(F - 1, AX - 3, F, AX + 3, 8.4, 19, PINK); d.arch("u", F - 1, AX, 1.9, 9.4, 16.2, "#7d7f80", 0.2); for (const v of [-4, 4]) d.arch("u", F, AX + v, 0.95, 10.2, 14.4, "#aeb3b3", 0.2);
  d.box(F - 1.3, AX - 3.3, -7.5, AX + 3.3, 18.6, 19.6, PINK);
  // The bell tower.
  const c = F + 2; d.box(c - 2.5, AX - 2.5, c + 2.5, AX + 2.5, 19.6, 25.3, PINK); for (const [side, w, t] of [["u", c - 2.5, AX], ["u", c + 2.5, AX], ["v", AX - 2.5, c], ["v", AX + 2.5, c]]) for (const e of [-1, 1]) d.arch(side, w, t + e * 0.95, 0.68, 20.6, 24.5, DARK, 0.15);
  d.box(c - 2.8, AX - 2.8, c + 2.8, AX + 2.8, 25, 25.7, PINK); d.ring(c, AX, 2, 25.7, 29, PINK, { n: 8 }); for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI; d.ring(c + 1.85 * cos(a), AX + 1.85 * sin(a), 0.4, 26.2, 28.4, DARK, { n: 6 }); }
  d.ring(c, AX, 2.3, 29, 29.5, GRAY, { n: 8 }); d.dome(c, AX, 2.05, 29.5, 31.6, GOLD); d.ring(c, AX, 0.35, 31.5, 32.2, BLUE, { n: 6 }); d.box(c - 0.07, AX - 0.07, c + 0.07, AX + 0.07, 32.2, 33.2, DARK);
  for (const e of [-1, 1]) { const v = AX + e * 6.4, u = F + 1.7; d.ring(u, v, 1.55, 17.9, 21.4, PINK, { n: 8 }); for (let k = 0; k < 4; k++) d.ring(u + 1.35 * cos((k * PI) / 2), v + 1.35 * sin((k * PI) / 2), 0.38, 19, 20.8, DARK, { n: 6 }); d.ring(u, v, 1.75, 21.4, 21.8, GRAY, { n: 8 }); d.ring(u, v, 1.6, 21.8, 22, BLUE); d.dome(u, v, 1.5, 22, 23.5, GOLD); d.ring(u, v, 0.22, 23.4, 24.3, BLUE, { n: 6 }); }
  save("w197867180", "Santuario del Sagrado Corazón de Jesús", d, [page("parroquia-del-sagrado-corazon-de-jesus-en-culiacan")], `All heights are estimated from a photo of the front and its width, about 33 m to the cross. That the front stands on the southwest side, and the plain nave behind it, are estimated. Its exposed brick is from https://www.tusbuenasnoticias.com/noticias/culiacan/2022/01/04/11765-santuario-del-sagrado-corazon-de-jesus. ${BY}`);
}

// The art museum: two floors in yellow with white frames and iron balconies.
{
  const d = draw([24.810742, -107.394309], 8.8), Y = "#e0ab4e", W = "#f2eee6", IRON = "#2f2b2a", WOOD = "#8a4b2c", H = 10.6, [u0, v0, u1, v1] = [-22.3, -18.4, 33.4, 12.2], M = (u0 + u1) / 2;
  d.box(u0, v0, u1, v1, 0, H, Y, { roofColor: "#c3bcae" });
  for (const [a, b, o] of [[0, 1.2, 0.1], [5.2, 5.6, 0.14], [9.2, 9.8, 0.3], [10.4, 10.7, 0.2]]) { d.box(u0 - o, v0 - o, u1 + o, v1 + o, a, b, W, { roofColor: b > 10 ? "#c3bcae" : W }); if (b > 10) d.box(u0 + 0.4, v0 + 0.4, u1 - 0.4, v1 - 0.4, 10.6, 10.75, "#c3bcae"); }
  const wall = (side, w, list) => { for (const t of list) { d.on(side, w, t, 1.05, 6, 9, W, 0.18); d.on(side, w, t, 0.62, 6, 8.3, WOOD, 0.26); d.on(side, w, t, 1.3, 5.6, 6.6, IRON, 0.55); d.on(side, w, t, 1, 1.2, 4.4, W, 0.18); d.on(side, w, t, 0.62, 1.4, 3.9, WOOD, 0.26); } };
  for (const v of [v0, v1]) { wall("v", v, steps(u0, u1, 4.6).filter((t) => Math.abs(t - M) > 3)); for (const e of [-1, 1]) d.on("v", v, M + e * 2.3, 0.75, 0, 10.6, W, 0.35); d.on("v", v, M, 1.2, 0, 4.7, "#a9826f", 0.3); d.on("v", v, M, 0.95, 0, 4.4, WOOD, 0.38); d.on("v", v, M, 0.62, 6, 8.3, WOOD, 0.3); d.on("v", v, M, 5.4, 5.6, 6.6, IRON, 0.7); for (const [h, t] of [[2.4, 11.4], [1.6, 12.4], [1, 13.2]]) d.on("v", v, M, h, 10.6, t, W, 0.4); }
  for (const u of [u0, u1]) wall("u", u, steps(v0, v1, 4.6));
  save("w1481210272", "Museo de Arte de Sinaloa (MASIN)", d, [page("museo-de-arte-de-sinaloa")], `The front is drawn from one photo and repeated on the opposite side, with plainer sides that are estimated. The height of about 10.6 m agrees with ${TOPS}. The building's courtyard isn't on the map, so it is left out. ${BY}`);
}

// The city hall: two high floors in white around a courtyard with arches.
{
  const d = draw([24.807015, -107.393839], 1.6), W = "#eceaea", TRIM = "#f8f7f5", ROOF = "#c4beb2", IN = "#5b5550", H = 13.6, o = [-29.3, -30.3, 44, 20.2], c = [-18.6, -23.4, 12.1, 3.6];
  for (const [a, b, e, f] of [[o[0], o[1], o[2], c[1]], [o[0], c[3], o[2], o[3]], [o[0], c[1], c[0], c[3]], [c[2], c[1], o[2], c[3]]]) { d.box(a, b, e, f, 0, H, W, { roofColor: ROOF }); }
  for (const [a, b, e, f] of [[o[0], o[1], o[2], o[1]], [o[0], o[3], o[2], o[3]], [o[0], o[1], o[0], o[3]], [o[2], o[1], o[2], o[3]]]) for (const [x, h, k] of [[0.18, 7, 7.4], [0.35, 12.4, 13], [0.15, 13.6, 14.7]]) d.box(a - x, b - x, e + x, f + x, h, k, TRIM);
  for (const u of [o[0], o[2]]) for (const v of [o[1], o[3]]) d.box(u - 0.55, v - 0.55, u + 0.55, v + 0.55, 0, 12.4, TRIM);
  const wall = (side, w, list) => { for (const t of list) for (const h of [2, 8.4]) { d.on(side, w, t, 0.95, h - 0.3, h + 3.4, TRIM, 0.16); d.on(side, w, t, 0.6, h, h + 2.8, IN, 0.24); } };
  for (const v of [o[1], o[3]]) wall("v", v, steps(o[0], o[2], 6)); for (const u of [o[0], o[2]]) wall("u", u, steps(o[1], o[3], 6));
  // Each short front has a low gable, and the west one a porch.
  for (const u of [o[0], o[2]]) for (const [h, t] of [[7, 15.2], [4.5, 16], [2, 16.8]]) d.on("u", u, -5, h, H, t, TRIM, 0.35);
  d.box(o[0] - 3, -8.4, o[0], -1.6, 6.8, 7.4, TRIM); for (const v of [-8, -5.9, -4.1, -2]) d.ring(o[0] - 2.6, v, 0.32, 0, 6.8, TRIM, { n: 8 }); d.on("u", o[0], -5, 1.2, 0, 4.4, "#6a432c", 0.3);
  // Arches around the courtyard, on both floors.
  for (const [h, half] of [[0, 1.35], [7.2, 1.35]]) { for (const v of [c[1], c[3]]) for (const t of steps(c[0], c[2], 3.9)) d.arch("v", v, t, half, h, h + 5.2, IN, 0.14); for (const u of [c[0], c[2]]) for (const t of steps(c[1], c[3], 3.9)) d.arch("u", u, t, half, h, h + 5.2, IN, 0.14); }
  save("r3826769", "Ayuntamiento de Culiacán", d, [page("palacio-municipal-de-culiacan")], `The height of about 13.6 m to the roof is from ${TOPS} and the photos. The spacing of the windows and arches, and the porch on the west side, are estimated. ${BY}`);
}

// The state government palace: a huge flat concrete roof on tall columns, over stepped floors around a courtyard.
{
  const d = draw([24.798029, -107.408436], 45.3), CON = "#b9b4aa", LIGHT = "#cfcac0", GLASS = "#4b555b", ROOF = "#c9c8c6", o = [-48.3, -50.1, 65.7, 64.1], c = [-8, -7, 18, 18.6];
  const ringOf = (a, b, base, top, wall, more) => { for (const [x0, y0, x1, y1] of [[a[0], a[1], a[2], b[1]], [a[0], b[3], a[2], a[3]], [a[0], b[1], b[0], b[3]], [b[2], b[1], a[2], b[3]]]) d.box(x0, y0, x1, y1, base, top, wall, more); }, inside = (r, e) => [r[0] + e, r[1] + e, r[2] - e, r[3] - e];
  ringOf(inside(o, 1), c, 0, 1, "#a8a095"); ringOf(inside(o, 15), c, 1, 6.4, GLASS);
  for (const [h, e] of [[6.4, 9], [11.6, 10.5], [16.8, 12]]) { ringOf(inside(o, e), c, h, h + 2.4, LIGHT); ringOf(inside(o, e + 2), c, h + 2.4, h + 5.2, GLASS); }
  ringOf(o, inside(c, -1), 22, 27.4, CON, { roofColor: ROOF }); ringOf(inside(o, 5), inside(c, -4), 27.4, 28, LIGHT, { roofColor: ROOF });
  for (const u of [o[0] + 3.5, o[0] + 40, o[2] - 40, o[2] - 3.5]) for (const v of [o[1] + 3.5, o[1] + 40, o[3] - 40, o[3] - 3.5]) if (u < o[0] + 5 || u > o[2] - 5 || v < o[1] + 5 || v > o[3] - 5) d.box(u - 1.6, v - 1.6, u + 1.6, v + 1.6, 0, 22, CON);
  save("r20246015", "Palacio de Gobierno de Sinaloa", d, [page("palacio-de-gobierno-de-sinaloa")], `The height of about 28 m is from ${TOPS} and the proportions in the photos. It is a modern building, so it is a plain shape: the number of columns and the steps of the floors are simplified. ${BY}`);
}

// The Garmendia market: a high hall with an arched window at each end, and a low ring of shops around it.
{
  const d = draw([24.808235, -107.396358], 95.1), W = "#efece4", CREAM = "#e6d7a8", WALL = "#ddd0c2", ROOF = "#b8b1a6", M = -3.8;
  d.add([[-31.6, 17.2], [-33, -24.8], [49.3, -24.8], [46.9, 15.4]], 3.4, 5.2, W, { roofColor: "#d3cec4" }); d.add([[-29, 14.6], [-30.2, -22.2], [46.7, -22.2], [44.4, 12.9]], 0, 3.4, "#7c6f62");
  for (const t of steps(-31, 47.5, 6.2)) for (const v of [-24, 14.8]) d.box(t - 0.45, v - 0.45, t + 0.45, v + 0.45, 0, 3.4, CREAM); for (const u of [-31.2, 46.5]) for (const t of steps(-23, 14, 6.2)) d.box(u - 0.45, t - 0.45, u + 0.45, t + 0.45, 0, 3.4, CREAM);
  d.box(-25, M - 14.5, 41, M + 14.5, 0, 14, WALL, { roofColor: ROOF });
  for (const v of [M - 14.5, M + 14.5]) { for (const [x, a, b] of [[0.3, 6.2, 6.6], [0.35, 12.8, 13.4], [0.2, 14, 15.1]]) d.box(-25, v - x, 41, v + x, a, b, W); for (const t of steps(-23, 39, 3.4)) { d.on("v", v, t, 0.75, 7, 12.2, W, 0.14); d.on("v", v, t, 0.48, 7.3, 11.9, "#4c4a4a", 0.22); } }
  for (const [u, e] of [[-25, -1], [41, 1]]) {
    d.box(Math.min(u, u + e * 1.6), M - 9, Math.max(u, u + e * 1.6), M + 9, 0, 15, CREAM); for (const [h, t] of [[7, 16.4], [4.8, 17.6], [2.4, 18.6]]) d.box(Math.min(u, u + e * 1.4), M - h, Math.max(u, u + e * 1.4), M + h, 15, t, CREAM, { roofColor: W });
    for (const k of [-1, 1]) { d.box(Math.min(u, u + e * 2.4), M + k * 7.6 - 1.5, Math.max(u, u + e * 2.4), M + k * 7.6 + 1.5, 0, 17, W); d.box(Math.min(u, u + e * 2.8), M + k * 7.6 - 1.9, Math.max(u, u + e * 2.8), M + k * 7.6 + 1.9, 16.2, 17.2, CREAM); }
    d.arch("u", u + e * 1.6, M, 4.2, 6.2, 15, W, 0.14); d.arch("u", u + e * 1.6, M, 3.6, 6.4, 14.2, "#3f474c", 0.24); for (const v of [-1.8, 0, 1.8]) d.on("u", u + e * 1.6, M + v, 0.1, 6.4, 12.6, W, 0.32);
  }
  save("w1356281586", "Mercado Garmendia", d, [page("mercado-garmendia-en-culiacan")], `The height of about 14 m, and 18.6 m at the two ends, agrees with ${TOPS}. The photos show one end, and the other is drawn the same. The spacing of windows and posts is estimated. ${BY}`);
}

// The university's old main building: two floors of arches in white with pink stone, around three courtyards.
{
  const d = draw([24.8082, -107.401419], 92.3), W = "#efe9df", PINK = "#c39a88", ROOF = "#c1b9ac", IN = "#4d4743", H = 11.4, more = { roofColor: ROOF };
  for (const [a, b, e, f] of [[-44.9, 21.7, 45, 28.7], [-36.5, 3.7, 45, 14.6], [-20.5, -12.4, 43.4, -3.4], [21.7, 14.6, 45, 21.7], [21.7, -3.4, 43.6, 3.7], [-36.5, 14.6, -4.9, 21.7], [-45, -12, -36.5, 21.7]]) d.box(a, b, e, f, 0, H, W, more); d.box(-48.3, -29.1, -20.9, -12, 0, 7, W, more);
  const line = (side, w, a, b, e) => { for (const t of steps(a, b, 3.6)) { d.arch(side, w, t, 1.5, 0.3, 4.9, PINK, 0.14); d.arch(side, w, t, 1.12, 0.3, 4.5, IN, 0.22); d.arch(side, w, t, 1.4, 6, 10.3, PINK, 0.14); d.arch(side, w, t, 1.05, 6.3, 9.9, IN, 0.22); } side === "v" ? d.box(a, w - 0.3, b, w + 0.3, 5.3, 5.7, PINK) : d.box(w - 0.3, a, w + 0.3, b, 5.3, 5.7, PINK); side === "v" ? d.box(a, w - 0.35, b, w + 0.35, 10.9, 12.3, W) : d.box(w - 0.35, a, w + 0.35, b, 10.9, 12.3, W); };
  line("v", 28.7, -44, 44.4); line("u", 45, -11, 28.4);
  // The gable with the old bells over the middle of the west side.
  for (const [h, t] of [[3.6, 13.4], [2.4, 14.6], [1.2, 15.6]]) d.on("v", 28.5, 0, h, 12.3, t, W, 0.45); d.arch("v", 28.5, 0, 0.7, 12.6, 14.6, IN, 0.55);
  save("r20258281", "Edificio Central de la Universidad Autónoma de Sinaloa", d, [page("universidad-autonoma-de-sinaloa")], `The height of about 12 m to the parapet is estimated from the photos and ${TOPS}. The arches are drawn on the west and north sides, toward the square and the street, and their number and the place of the gable are estimated. ${BY}`);
}

// The airport's terminal: a long hall, and a deep porch over the entrance with two round glass towers. It is modern, so it is a plain shape.
{
  const d = draw([24.766716, -107.469719], 56.8), G = "#c3c6c8", MID = "#9a9fa3", GL = "#7fb0b4", ROOF = "#d6d6d3";
  d.box(-81, -7.9, 70.6, 43.7, 0, 9.6, G, { windows: "bands", roofColor: ROOF }); d.box(-60, 2, 52, 34, 9.6, 11.6, MID, { roofColor: ROOF });
  d.box(-29, -33.7, 18.5, -7.9, 10, 12.6, MID, { roofColor: ROOF }); for (const [a, b] of [[-29, -24.5], [14, 18.5]]) d.box(a, -33.7, b, -7.9, 3.4, 10, G); d.box(-24.5, -13, 14, -7.9, 3.4, 10, GL, { windows: "glass" });
  for (const u of [-19, 8.6]) for (const v of [-30, -16]) d.ring(u, v, 0.85, 0, 3.4, "#d9d9d6"); for (const u of [-28, -25.5, 15, 17.5]) for (const v of [-32.5, -22]) d.ring(u, v, 0.3, 0, 3.4, "#d9d9d6", { n: 8 });
  for (const u of [-8.4, -2.1]) { d.ring(u, -31.5, 3.6, 0, 10.9, GL, { n: 20, windows: "glass" }); d.ring(u, -31.5, 3.75, 10.9, 11.7, "#d5d9da", { n: 20 }); }
  save("w27033890", "Aeropuerto Internacional de Culiacán", d, [page("aeropuerto-internacional-de-culiacan")], `The height of about 12.6 m agrees with ${TOPS}. The porch and its two glass towers are estimated from a photo of the front, and the lettering is left out. ${BY}`);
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

// The Forum mall: one flat hall on the map's outline, with the terracotta walls that the photos show.
{
  const d = draw([24.814015, -107.400458], 40.2), U = [[-118.2, -38.9], [-85, -55.3], [-86.9, -60.2], [-81, -63.8], [-70.6, -65.9], [-65.3, -74.2], [-53, -68.2], [-49.9, -72.8], [-43.3, -69], [-37.7, -78.5], [7.2, -101.1], [9.6, -96.8], [66, -128.7], [76, -125.1], [116.1, -55.6], [64.1, -26.6], [62.2, -29.6], [57.2, -27], [45.2, -11.4], [56.7, -4.7], [63.9, -12.9], [87.7, -25.5], [129.3, -51.8], [152.7, -53.1], [152.6, -24.2], [132.9, 40.3], [118, 41.5], [116.2, 78.8], [94.8, 78.4], [94.4, 97.9], [53.8, 97.4], [53.9, 91.7], [43.3, 93.1], [41.4, 93.2], [41.4, 122.4], [48.4, 122.4], [47.4, 196.7], [-58.2, 196.7], [-59, 105.6], [-63.9, 105.4], [-63.1, 29.1], [-74.3, 6.8], [-38.5, -12.9], [-41.4, -17.7], [-53.4, -10.8], [-56.2, -14.7], [-76.1, -3.7], [-77.1, -5.6], [-85, -9.9], [-83.7, -12.7], [-91.5, -16.5], [-95.5, -8.8], [-102.3, -12.5], [-104.2, -11.3]];
  d.add(U, 0, 12.3, "#c47a4c", { roofColor: "#d9d4ca" });
  save("w189152801", "Forum Culiacán", d, [page("centro-comercial-forum-culiacan")], `One plain shape: the height is the middle one of ${TOPS}, and the color is from a photo. ${BY}`);
}

// The towers of Tres Ríos. The satellites give where each part stands and how high it is.
const GLASS = "#3f4d58";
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
  // Torre Tres Ríos: a slim cream tower with rounded balconies, a lower shoulder and a mast, on a two-storey base.
  const d = draw([24.815717, -107.399455], -36.6), CREAM = "#e8dabf", BASE = "#e3dccd", ROOF = { roofColor: "#d5cfc3" };
  d.add([[-43.7, -17.6], [18.5, -17.7], [19.5, 4.6], [24.9, 4.6], [24.7, 13], [-43.8, 13]], 0, 9, BASE, ROOF); d.box(-20, -14, 18, 12.4, 9, 13, BASE, ROOF); d.ring(-41, -2.3, 14, 0, 9, BASE, { n: 20, ...ROOF });
  for (const h of [0.6, 5]) { d.on("v", -17.7, -12, 28, h, h + 3, GLASS, 0.2); d.on("v", 13, -12, 28, h, h + 3, GLASS, 0.2); }
  for (const [u0, u1, v0, v1, top, side] of [[-12, 9, -8.5, 13, 80, 1], [9, 19, -6, 11, 49, 0]]) {
    d.box(u0, v0, u1, v1, 0, top, CREAM, ROOF); const n = Math.round((top - 14) / 3.95);
    for (let k = 0; k < n; k++) { const h = 14 + k * 3.95; d.on("v", v0, (u0 + u1) / 2, (u1 - u0) / 2 - 1.2, h + 1.1, h + 3, GLASS, 0.15); d.box(u0 - (side ? 1.1 : 0), v0 - 1.6, u1 + (side ? 0 : 1.1), v0 + 0.1, h, h + 0.9, CREAM); d.on("u", side ? u0 : u1, (v0 + v1) / 2 - 2, 5.5, h + 1.1, h + 3, GLASS, 0.15); if (k % 2) d.ring(side ? u0 + 1 : u1 - 1, v0 + 0.6, 2.6, h, h + 0.9, CREAM, { n: 12 }); }
  }
  d.box(-13, -9.6, 10, 13.6, 80, 81, CREAM, ROOF); d.ring(-4, 2, 5, 81, 84.5, CREAM, { n: 16, ...ROOF }); d.ring(-4, 2, 0.45, 84.5, 97, "#d8d8d4", { n: 6 });
  save("w596773302", "Torre Tres Ríos", d, [page("torre-tres-rios")], `Drawn from photos. The roof at about 80 m and the shoulder at 49 m are read from ${TOPS}, and the mast is estimated from a photo. ${BY}`);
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
  // Hotel One: cream ends and a blue middle.
  const d = draw([24.816304, -107.399875], 52.3), CREAM = "#e9e1cd", BLUE = "#2f6cab", ROOF = { roofColor: "#d5d0c5" };
  d.box(-9.4, -6, 9.4, 6, 0, 33, CREAM, ROOF); d.box(-3.2, -6.25, 4.2, 6.25, 0, 33.6, BLUE, ROOF); d.box(-1.5, -3, 2.5, 3, 33.6, 36, BLUE, ROOF);
  for (const w of [-6.25, 6.25]) panes(d, "v", w, -9, 9, 6, 0.65, 4, 8, 3.6, 1.5, "#c3ced4", 0.12);
  save("w601999171", "Hotel One", d, [page("torre-tres-rios")], `Drawn from photos, without its sign. The height is read from ${TOPS}. ${BY}`);
}
{
  // Torre Tres Afluencias: three heights on the map's outline. No open photo shows it, so it stays plain.
  const d = draw([24.818424, -107.405014], 0), W = "#d6d3cb", more = { windows: "auto", roofColor: "#c9c4b8" };
  d.add([[-24, -5.4], [38.1, -24.1], [39.8, -18.2], [47.1, -21], [55.1, 3.5], [-17.7, 26.6]], 0, 68, W, more); d.add([[-41.7, -0.4], [-24, -5.4], [-17.7, 26.6], [-26.9, 20.6], [-31.4, 8.4], [-38.4, 10]], 0, 74, W, more); d.add([[-12, -7], [14, -14], [19, 6], [-6, 15]], 68, 79, W, more);
  save("w584075853", "Torre Tres Afluencias", d, [], `No openly licensed photo was found, so only the outline and the three heights, read from ${TOPS}, are true to the place. Windows and color are typical ones.`);
}
{
  // The science center: white halls around an open court.
  const d = draw([24.829199, -107.385311], 0), W = "#efece4", R = { roofColor: "#dedad0" };
  d.add([[-63, 14.8], [-64.4, 28.1], [-50.4, 38.9], [-35.2, 32.5], [-22.5, 41.4], [-13, 37], [-13, 13], [-42.8, 6.6]], 0, 12.5, W, R); d.add([[-13, 8], [-13, 37], [3.1, 30.3], [11, 36], [11, 3], [-6, -0.6]], 0, 15.5, W, R);
  d.add([[11, -2], [11, 36], [25.3, 46.8], [35.7, 41.9], [45.1, 48.6], [46.6, 37.7], [51.5, 37.5], [52.7, 21.6], [50.4, 19.2], [32, 12], [30, -4]], 0, 17, W, R); d.ring(-1, 20, 7, 15.5, 21.5, "#a9adb0", { n: 16, roof: "pointed", roofHeight: 5.9, roofColor: "#a9adb0" });
  d.add([[-48.6, -22.6], [-47.6, -25.3], [-10, -21.6], [-12.2, -4.5], [-42.6, 1.4], [-49.1, -1.3]], 0, 3.2, W, R); d.add([[32, -6], [38.8, -21.9], [50.5, -27.5], [61.4, -20.2], [59.4, -8.6], [52.7, 12]], 0, 3.2, W, R);
  save("w185395338", "Centro de Ciencias de Sinaloa", d, [photo("Centro de Ciencias de Sinaloa.jpg"), photo("CCdeS.jpg")], `White halls and a gray cone, drawn from two photos (CC BY-SA 4.0), without its lettering. The heights of the halls are read from ${TOPS}. Which hall carries the cone is estimated.`);
}
