import * as THREE from "three";
import { bayOf, facadeOf, rollOf } from "../facades.ts";
import { holds, type Solid } from "../pick.ts";
import { FACADE, type Homes, type HomeShares, type Look } from "../shaders.ts";
import type { World } from "./collide.ts";
import type { Roads } from "./roads.ts";
import type { Sign } from "./shops.ts";
import { trimFragment, trimVertex } from "./trim.ts";

/** A single house, and the largest block of joined ones, in square meters. Past that it is a hall or a store. */
const ONE = 420, MOST = 6000;
const FADE = 96, FINE = 48, STEP = 8, DEEP = 26;
/** Sizes and spots along a wall: how far along it, how high, how far out, then width, height and depth. */
type Box = [along: number, y: number, out: number, w: number, h: number, d: number, color: THREE.Color];
/** What one house wears. `fine` is iron too thin to see from down the street. */
type Dress = { plain: Float32Array; fine: Float32Array; tank?: { matrix: THREE.Matrix4; color: THREE.Color } };
const SIZE = 19;

const paint = (hex: string) => { const n = parseInt(hex.slice(1), 16); return new THREE.Color().setRGB((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const STUCCO = "#e9e4d8", GLASS = paint("#3b4146");
const shade = (c: THREE.Color, k: number) => c.clone().multiplyScalar(k);

/** Whether a house may be dressed: a small one of one or two floors or a block of joined ones, whose walls are drawn as ordinary ones. */
export function takesHome({ ring, low, high, flat, house, site, contributed }: Solid) {
  const tall = high - low;
  if (!(flat ?? house) || site || contributed || ring.length > (flat ? 40 : 90) || tall < 2.3 || tall >= (flat ? 8 : 11)) return false;
  const area = Math.abs(THREE.ShapeUtils.area(ring));
  return area >= 24 && area <= (flat ? ONE : MOST);
}

/** The shares for a house here: those of the town it stands in, or else the city's own. */
export function sharesAt(homes: Homes, town: readonly [x: number, z: number] | null, x: number, z: number): HomeShares {
  return homes.town && town && Math.hypot(x - town[0], z - town[1]) < homes.town.reach ? homes.town : homes;
}

/** Works out one house. The same house always gets the same things, whoever walks past. */
export function dressOf(s: Solid, world: World, roads: Roads, look: Look, town: readonly [x: number, z: number] | null): Dress | null {
  const homes = look.homes!, row = (s.flat ?? s.house)!, index = row[0], tall = s.high - s.low, foot = s.low;
  const { ring } = s, joined = !s.flat && Math.abs(THREE.ShapeUtils.area(ring)) > ONE, turn = Math.sign(THREE.ShapeUtils.area(ring)), roll = (salt: number) => rollOf(index, salt);
  const pick = (colors: string[], salt: number) => paint(colors[Math.floor(roll(salt) * colors.length) % colors.length]);
  const share = sharesAt(homes, town, ring[0].x, -ring[0].y);
  // Match the window bays in buildingGeometry, and the panes and floors in the wall shader.
  const punched = facadeOf(row[2] / 2, roll(1), look.glass) === FACADE.punched, bay = bayOf(facadeOf(row[2] / 2, roll(1), look.glass), 0, row[2] / 2, (index * 7.31) % 97, look.front);
  const span = Math.max(2.6, tall - (tall > 7 ? 1.2 : 0.3)), floors = Math.max(1, Math.floor(span / 3.5 + 0.5)), floor = span / floors;
  const sill = (look.front?.sill ?? 0.28) * floor, head = (look.front ? 0.82 : 0.8) * floor, half = bay * (0.53 - (look.front?.inset ?? 0.27));
  const walls: { x: number; z: number; nx: number; nz: number; long: number; from: number; bays: number; room: number; /** Faces the street. */ faces: boolean }[] = [];
  let bays = 0, front = -1, nearest = DEEP;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], long = a.distanceTo(b);
    if (long < 0.05) return;
    const whole = long > bay * 1.5, from = whole ? Math.ceil(bays) : bays, count = whole ? Math.round(long / bay) : long / bay;
    bays = from + count;
    const nx = ((b.y - a.y) / long) * turn, nz = ((b.x - a.x) / long) * turn, x = (a.x + b.x) / 2, z = -(a.y + b.y) / 2;
    const room = roads.edge(x, z);
    if (long < 3 || room >= DEEP + 10 || room < -4) return;
    // A wall against the next house has nothing on it.
    if (world.near(x + nx, z + nz, 1).some((o) => o !== s && holds(o.ring, x + nx, -(z + nz)))) return;
    const faces = room < DEEP && roads.edge(x + nx * 2, z + nz * 2) <= room - 1;
    if (faces && room < nearest - 0.5) { front = walls.length; nearest = room; }
    walls.push({ x, z, nx, nz, long, from, bays: count, room, faces });
  });
  if (front < 0) return null;

  const plain: number[] = [], fine: number[] = [], seat = new THREE.Object3D();
  const put = (into: number[], w: (typeof walls)[number], [along, y, out, wide, high, deep, color]: Box) => {
    seat.position.set(w.x + w.nz * along + w.nx * out, y, w.z - w.nx * along + w.nz * out);
    seat.rotation.y = Math.atan2(w.nx, w.nz);
    seat.scale.set(wide, high, deep);
    seat.updateMatrix();
    into.push(...seat.matrix.elements, color.r, color.g, color.b);
  };
  const coping = pick(homes.coping, 31), iron = pick(homes.iron, 32), base = pick(homes.coping, 34), stucco = paint(STUCCO);
  for (const [k, w] of walls.entries()) {
    const main = k === front, ground = world.ground(w.x + w.nx * 0.5, w.z + w.nz * 0.5);
    put(plain, w, [0, s.high - 0.07, 0.05, w.long + 0.12, 0.2, 0.22, coping]);
    put(plain, w, [0, (ground + foot + 0.42) / 2, 0.015, w.long, Math.max(0.2, foot + 0.42 - ground), 0.07, shade(base, 0.82)]);
    // The middle of every whole window on this wall, in meters from the middle of the wall.
    const spots: number[] = [], last = w.from + w.bays;
    for (let n = Math.ceil(w.from - 0.5); n + 0.5 < last; n++) {
      const u = ((n + 0.5 - w.from) / w.bays - 0.5) * w.long * turn;
      if (Math.abs(u) + half < w.long / 2) spots.push(u);
    }
    const free = new Set(spots), wide = (w.long / w.bays) * 0.86;
    // A block of joined houses has a way in for every front of about 9 m, on each of its streets.
    const each = joined ? Math.max(2, Math.round(9 / (w.long / w.bays))) : spots.length;
    if (main || (joined && w.faces)) for (let first = 0, n = 0; first < spots.length; first += each, n++) {
      const own = spots.slice(first, first + each), dice = (salt: number) => roll(salt + 20 * n + 7 * (joined ? k : 0));
      const at = Math.floor(dice(35) * own.length) % own.length, metal = pick(homes.doors, 33 + 20 * n);
      // A car needs a wide bay of its own, beside the way in.
      if (own.length > 1 && dice(36) < share.gates) {
        const u = own[(at + 1) % own.length], w2 = Math.min(3, wide), top = Math.min(2.35, tall - 0.35), solid = dice(37) < 0.55, rib = solid ? shade(metal, 0.78) : iron;
        free.delete(u);
        put(plain, w, [u, (ground + foot + top) / 2, 0.05, w2, foot + top - ground, 0.1, solid ? metal : shade(iron, 0.35)]);
        put(plain, w, [u, foot + top + 0.07, 0.09, w2 + 0.24, 0.14, 0.2, stucco]);
        // The wall would have a window here, and on a high floor its top would show over the gate.
        if (head > top) put(plain, w, [u, foot + (top + head) / 2 + 0.04, 0.03, half * 2 + 0.16, head - top + 0.08, 0.08, stucco]);
        const bars = solid ? 5 : 11;
        for (let i = 0; i <= bars; i++) put(fine, w, [u + (i / bars - 0.5) * (w2 - 0.08), foot + top / 2, 0.12, solid ? 0.035 : 0.045, top - 0.1, 0.05, rib]);
        put(fine, w, [u, foot + top * 0.5, 0.125, w2, 0.07, 0.05, rib]);
      }
      const u = own[at], top = Math.max(head, 2.1);
      free.delete(u);
      // A metal door with a barred light beside it, over the window that the wall would have there.
      put(plain, w, [u, (ground + foot + top) / 2, 0.035, half * 2 + 0.16, foot + top - ground, 0.09, stucco]);
      put(plain, w, [u - half * 0.32, (ground + foot + 2.05) / 2, 0.07, half * 1.2, foot + 2.05 - ground, 0.09, metal]);
      put(plain, w, [u + half * 0.66, foot + 1.35, 0.07, half * 0.52, 1.4, 0.07, GLASS]);
      for (let i = 0; i < 3; i++) put(fine, w, [u + half * (0.48 + 0.18 * i), foot + 1.35, 0.13, 0.03, 1.4, 0.03, iron]);
    }
    if (punched && roll(38) < share.bars) for (const u of free) for (let f = 0; f < floors; f++) {
      const low = foot + f * floor + sill, high = foot + f * floor + head, mid = (low + high) / 2;
      put(plain, w, [u, low - 0.06, 0.07, half * 2 + 0.16, 0.1, 0.2, stucco]);
      const n = Math.max(4, Math.round((half * 2) / 0.24));
      for (let i = 0; i <= n; i++) put(fine, w, [u + (i / n - 0.5) * half * 2, mid, 0.13, 0.03, high - low, 0.03, iron]);
      for (const y of [low + 0.12, mid, high - 0.12]) put(fine, w, [u, y, 0.13, half * 2, 0.035, 0.035, iron]);
    }
    if (!main || joined) continue;
    // What stands in front of a house stops well short of where people walk.
    const width = roads.near(w.x, w.z, 40), main9 = [...width].some((p) => p.width >= 9 && roads.away(p, w.x, w.z) - p.width / 2 < w.room + 0.1);
    const yard = Math.min(4.2, w.room - (main9 ? 7 : 3) - 0.4), clear = (d: number) => [-0.4, 0, 0.4].every((t) => {
      const x = w.x + w.nz * w.long * t + w.nx * d, z = w.z - w.nx * w.long * t + w.nz * d;
      return roads.edge(x, z) >= (main9 ? 7 : 3) && Math.abs(world.ground(x, z) - ground) < 0.35 && !world.near(x, z, 1).some((o) => o !== s && holds(o.ring, x, -z));
    });
    if (yard >= 1.7 && roll(39) < share.porches && clear(1.7)) {
      const y = foot + Math.min(2.75, tall - 0.3), pw = Math.max(3, w.long * (0.55 + 0.4 * roll(40))), u = (roll(41) - 0.5) * (w.long - Math.min(w.long, pw));
      const size = Math.min(w.long, pw);
      put(plain, w, [u, y, 0.85, size, 0.16, 1.8, stucco]);
      put(plain, w, [u, y + 0.03, 1.76, size + 0.1, 0.24, 0.12, coping]);
      for (const side of size > 5.5 ? [-1, 0, 1] : [-1, 1]) put(plain, w, [u + side * (size / 2 - 0.14), (y + ground) / 2, 1.6, 0.22, y - ground, 0.22, stucco]);
      put(plain, w, [u, ground + 0.06, 0.9, size, 0.14, 1.8, shade(coping, 0.8)]);
    }
    if (yard >= 2.2 && roll(42) < share.fences && clear(yard)) {
      const gap = 1.3, left = w.long - gap - 0.2, a = left * (0.25 + 0.5 * roll(43)), b = left - a, wallTop = ground + 0.62;
      for (const [size, u] of [[a, -w.long / 2 + a / 2 + 0.1], [b, w.long / 2 - b / 2 - 0.1]]) {
        if (size < 0.5) continue;
        put(plain, w, [u, (ground + wallTop) / 2, yard, size, wallTop - ground, 0.16, stucco]);
        for (const side of [-1, 1]) put(plain, w, [u + side * (size / 2), ground + 0.9, yard, 0.26, 1.8, 0.26, stucco]);
        put(plain, w, [u, ground + 1.62, yard, size, 0.045, 0.045, iron]);
        const n = Math.max(2, Math.round(size / 0.32));
        for (let i = 1; i < n; i++) put(fine, w, [u + (i / n - 0.5) * size, ground + 1.12, yard, 0.03, 1.02, 0.03, iron]);
      }
    }
  }
  // The roof of a taller house lies a little below the top of its walls.
  const deck = tall > 7 ? s.high - 1 : s.high;
  let tank: Dress["tank"];
  const w = walls[front], tx = w.x - w.nx * 2.2 + w.nz * w.long * 0.2, tz = w.z - w.nz * 2.2 - w.nx * w.long * 0.2;
  if (!joined && roll(44) < share.tanks && [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].every(([x, z]) => holds(ring, tx + x, -(tz + z)))) {
    put(plain, { ...w, x: tx, z: tz }, [0, deck + 0.2, 0, 1.3, 0.4, 1.3, stucco]);
    tank = { matrix: new THREE.Matrix4().makeTranslation(tx, deck + 0.4, tz), color: pick(homes.tankColors, 45) };
  }
  return { plain: Float32Array.from(plain), fine: Float32Array.from(fine), tank };
}

/** The painted strip behind a shop's sign: how far it reaches to each side, up to the end of the wall or halfway to the next sign. */
export function stripOf(sign: Sign, others: readonly Sign[]): [from: number, to: number] | null {
  const { x, z, nx, nz, wall, wide } = sign, along = (px: number, pz: number) => (px - x) * nz - (pz - z) * nx;
  let from = -wide / 2 - 2.2, to = wide / 2 + 2.2, found = false;
  for (const [i, a] of wall.ring.entries()) {
    const b = wall.ring[(i + 1) % wall.ring.length];
    if ([a, b].some((p) => Math.abs((p.x - x) * nx + (-p.y - z) * nz) > 0.4)) continue;
    const u = along(a.x, -a.y), v = along(b.x, -b.y);
    if (Math.min(u, v) > 0 || Math.max(u, v) < 0) continue;
    from = Math.max(from, Math.min(u, v)); to = Math.min(to, Math.max(u, v)); found = true;
  }
  if (!found) return null;
  for (const o of others) {
    if (o === sign || o.nx * nx + o.nz * nz < 0.95 || Math.abs((o.x - x) * nx + (o.z - z) * nz) > 0.5) continue;
    const u = along(o.x, o.z), edge = u - Math.sign(u) * Math.max(o.wide / 2, Math.abs(u) / 2);
    if (u > 0) to = Math.min(to, edge); else from = Math.max(from, edge);
  }
  return to - from > 1 && from < 0 && to > 0 ? [from, to] : null;
}

/**
 * Small houses up close, in a place whose style asks for them with `homes`: a coping along the roof, a painted foot, a metal door, a car gate, iron over the windows, a water tank, a porch and a front fence.
 * They are typical of the place, not a record of one house. Like the trim, they never stop anyone, and nothing here is made until someone walks.
 */
export function homesOf(scene: THREE.Scene, world: World, roads: Roads, look: Look, uniforms: Record<string, THREE.IUniform>, small: boolean, town: readonly [x: number, z: number] | null) {
  if (!look.homes) return null;
  const limit = small ? 1400 : 5200, tanksMost = small ? 40 : 120, material = new THREE.ShaderMaterial({ vertexShader: trimVertex, fragmentShader: trimFragment, uniforms });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, limit);
  // A ribbed plastic tank with a round shoulder and a lid.
  const barrel = new THREE.LatheGeometry([[0.5, 0], [0.55, 0.05], [0.52, 0.35], [0.55, 0.4], [0.52, 0.75], [0.55, 0.8], [0.5, 1.05], [0.26, 1.22], [0.22, 1.3], [0, 1.31]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
  const tanks = new THREE.InstancedMesh(barrel, material, tanksMost);
  for (const m of [boxes, tanks]) {
    m.setColorAt(0, new THREE.Color());
    m.count = 0; m.frustumCulled = false;
    scene.add(m);
  }
  const known = new WeakMap<Solid, Dress | null>();
  let px = Infinity, pz = Infinity, before: Solid[] | undefined, wanted: Solid[] = [], next = 0, taken: ReadonlySet<Solid> = new Set(), signs = -1;
  const add = (rows: Float32Array) => {
    const n = rows.length / SIZE;
    if (boxes.count + n > limit) return false;
    const at = boxes.instanceMatrix.array, color = boxes.instanceColor!.array;
    for (let i = 0; i < n; i++) {
      at.set(rows.subarray(i * SIZE, i * SIZE + 16), (boxes.count + i) * 16);
      color.set(rows.subarray(i * SIZE + 16, (i + 1) * SIZE), (boxes.count + i) * 3);
    }
    boxes.count += n;
    return true;
  };
  const seat = new THREE.Object3D(), cloths = (look.street?.awnings ?? []).map(paint);
  const stripe = (s: Sign, up: readonly Sign[]) => {
    const reach = cloths.length && s.y + 0.6 < s.wall.high ? stripOf(s, up) : null;
    if (!reach) return new Float32Array(0);
    const [from, to] = reach, mid = (from + to) / 2, color = cloths[[...s.shop.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % cloths.length];
    seat.position.set(s.x + s.nz * mid + s.nx * 0.03, s.y, s.z - s.nx * mid + s.nz * 0.03);
    seat.rotation.y = Math.atan2(s.nx, s.nz);
    seat.scale.set(to - from, 1.15, 0.08);
    seat.updateMatrix();
    return Float32Array.from([...seat.matrix.elements, color.r, color.g, color.b]);
  };
  return {
    /** `shops` holds the buildings with a shop sign, which keep their walls free. `revision` says when they changed. */
    follow(x: number, z: number, contact: Solid[], shops?: { revision: () => number; up: () => Sign[] } | null) {
      const revision = shops?.revision() ?? -1;
      if (before !== contact || revision !== signs || Math.hypot(x - px, z - pz) >= STEP) {
        px = x; pz = z; before = contact;
        if (revision !== signs) { signs = revision; taken = new Set(shops!.up().map((s) => s.wall)); }
        const far = new Map<Solid, number>();
        for (const s of world.near(x, z, FADE)) if (!taken.has(s) && takesHome(s)) far.set(s, Math.hypot(Math.max(s.box.min.x - x, 0, x - s.box.max.x), Math.max(s.box.min.z - z, 0, z - s.box.max.z)));
        wanted = [...far.keys()].filter((s) => far.get(s)! < FADE).sort((a, b) => far.get(a)! - far.get(b)!);
        next = 0; boxes.count = 0; tanks.count = 0;
        const up = shops?.up() ?? [];
        for (const s of up) if (Math.hypot(s.x - x, s.z - z) < FADE) add(stripe(s, up));
        boxes.instanceMatrix.needsUpdate = boxes.instanceColor!.needsUpdate = true;
      }
      if (next >= wanted.length) return;
      // Houses seen before go up at once, and new ones a few at a time, so nobody feels it.
      const until = performance.now() + 1.5;
      while (next < wanted.length) {
        const s = wanted[next];
        let dress = known.get(s);
        if (dress === undefined) {
          if (performance.now() > until) break;
          known.set(s, (dress = dressOf(s, world, roads, look, town)));
        }
        next++;
        if (!dress) continue;
        if (!add(dress.plain)) { next = wanted.length; break; }
        if (Math.hypot(Math.max(s.box.min.x - x, 0, x - s.box.max.x), Math.max(s.box.min.z - z, 0, z - s.box.max.z)) < FINE) add(dress.fine);
        if (dress.tank && tanks.count < tanksMost) { tanks.setMatrixAt(tanks.count, dress.tank.matrix); tanks.setColorAt(tanks.count++, dress.tank.color); }
      }
      for (const m of [boxes, tanks]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
    },
    dispose() { for (const m of [boxes, tanks]) { m.removeFromParent(); m.dispose(); m.geometry.dispose(); } material.dispose(); },
  };
}
