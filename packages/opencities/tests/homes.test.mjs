import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { solidsOf } from "../src/engine/pick.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { homesOf, sharesAt, stripOf, takesHome } from "../src/engine/explore/homes.ts";
import { postsOf } from "../src/engine/explore/posts.ts";
import { streetsOf } from "../src/engine/explore/streets.ts";
import { STYLES } from "../src/engine/styles.ts";
import { checkStyle, withLook } from "../src/look.mjs";

const culiacan = withLook(fileURLToPath(new URL("../../../places/mx/culiacan/", import.meta.url)), {}).look;
const all = { bars: 1, gates: 1, tanks: 1, porches: 1, fences: 1 }, none = { bars: 0, gates: 0, tanks: 0, porches: 0, fences: 0 };
const styled = (shares) => ({ ...culiacan, homes: { ...culiacan.homes, town: undefined, ...shares } });
const ground = () => 0, road = roadsOf([[6, -200, -40, 200, -40]]);
/** Houses without a map id, as small ones from open outlines are. Coordinates are in half meters. */
function houses(rings, height = 4) {
  const rows = rings.map((ring) => [0, height * 2, ...ring]);
  return solidsOf({ buildings: rows, joinedFrom: 0 }, ground, true, { flat: rows.map((r, i) => [i + 1, ...r]), ordinary: () => true });
}
const one = [0, 0, 24, 0, 24, 20, 0, 20];
function walk(walls, look, small = false, shops = null, roads = road) {
  const scene = new THREE.Scene(), homes = homesOf(scene, worldOf(walls, ground, []), roads, look, {}, small, null);
  for (let i = 0; i < 40; i++) homes?.follow(6, 14, walls, shops);
  const [boxes, tanks] = scene.children;
  return { scene, homes, boxes, tanks };
}
const bounds = (mesh) => Array.from({ length: mesh.count }, (_, i) => { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); return new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)).applyMatrix4(m); });

test("a place without homes gets nothing at all", () => {
  const { scene, homes } = walk(houses([one]), STYLES.city);
  assert.equal(homes, null);
  assert.equal(scene.children.length, 0);
});

test("only small ordinary houses are dressed, and joined blocks may be larger", () => {
  assert.equal(takesHome(houses([one])[0]), true);
  assert.equal(takesHome(houses([one], 12)[0]), false);
  assert.equal(takesHome(houses([[0, 0, 80, 0, 80, 60, 0, 60]])[0]), true);
  assert.equal(takesHome(houses([[0, 0, 200, 0, 200, 200, 0, 200]])[0]), false);
  const [named] = solidsOf({ buildings: [["w1", 8, ...one]] }, ground, true, { flat: [[1, "w1", 8, ...one]], ordinary: () => false });
  assert.equal(takesHome(named), false);
});

test("a house is the same each time, and its things follow the shares", () => {
  const full = walk(houses([one]), styled(all)), again = walk(houses([one]), styled(all)), bare = walk(houses([one]), styled(none));
  assert.deepEqual([...full.boxes.instanceMatrix.array], [...again.boxes.instanceMatrix.array]);
  assert.equal(full.tanks.count, 1);
  assert.equal(bare.tanks.count, 0);
  assert.ok(bare.boxes.count > 0 && full.boxes.count > bare.boxes.count);
});

test("a porch and a fence stay off the sidewalk, and without room there are none", () => {
  // The street's edge is 17 m from this wall, and the drawn sidewalk ends 4 m from the edge.
  const far = bounds(walk(houses([one]), styled(all)).boxes);
  assert.ok(far.some((b) => b.max.z > 2));
  assert.ok(far.every((b) => b.max.z < 13));
  const close = roadsOf([[6, -200, -14, 200, -14]]);
  assert.ok(bounds(walk(houses([one]), styled(all), false, null, close).boxes).every((b) => b.max.z < 0.4));
});

test("nothing is put on the wall between two houses", () => {
  const row = houses([one, [24, 0, 48, 0, 48, 20, 24, 20]]);
  // The shared wall runs at x = 12, from the front at z = 0 to the back at z = -10.
  assert.ok(bounds(walk(row, styled(all)).boxes).every((b) => !(b.min.x < 12.3 && b.max.x > 11.7 && b.max.z < -1 && b.max.y < 3.6 && b.max.x - b.min.x < 0.5)));
});

test("a building with a shop sign keeps its wall free, and gets the painted strip", () => {
  const walls = houses([[0, 0, 40, 0, 40, 20, 0, 20]], 6), sign = { shop: { id: "n1" }, wall: walls[0], x: 10, y: 4.1, z: 0, nx: 0, nz: 1, wide: 4 };
  const { boxes } = walk(walls, styled(all), false, { revision: () => 1, up: () => [sign] });
  assert.equal(boxes.count, 1);
  const [strip] = bounds(boxes);
  assert.ok(strip.min.x > 0 && strip.max.x < 20 && strip.max.x - strip.min.x > 4);
  assert.ok(strip.max.z < 0.14, "the strip stays behind the sign");
});

test("two signs on one wall share it without overlapping, and a strip ends with its wall", () => {
  const [wall] = houses([[0, 0, 40, 0, 40, 20, 0, 20]], 6), at = (x) => ({ wall, x, y: 4, z: 0, nx: 0, nz: 1, wide: 3 });
  const a = at(4), b = at(8), [, right] = stripOf(a, [a, b]), [left] = stripOf(b, [a, b]);
  assert.ok(4 + right <= 8 + left + 1e-9);
  const [from] = stripOf(at(2), []);
  assert.ok(2 + from >= -1e-9);
});

test("the batch never overflows on a phone", () => {
  const rings = Array.from({ length: 60 }, (_, i) => one.map((v, k) => (k % 2 ? v : v + (i - 30) * 26)));
  const { boxes } = walk(houses(rings), styled(all), true);
  assert.ok(boxes.count > 500 && boxes.count <= boxes.instanceMatrix.count);
});

test("a town on the same map has its own shares", () => {
  const homes = { ...culiacan.homes };
  assert.equal(sharesAt(homes, [0, 0], 100, 100), homes.town);
  assert.equal(sharesAt(homes, [0, 0], homes.town.reach + 1, 0), homes);
  assert.equal(sharesAt(homes, null, 0, 0), homes);
});

const divided = [[9, -400, 0, 400, 0], [9, -400, 40, 400, 40]];
test("a median gets one twin lamp for both roadways, only where the style asks", () => {
  const roads = roadsOf(divided), world = worldOf([], ground, []);
  // The curbs that face each other are 4.5 m from each middle line, so the strip is 11 m wide.
  const spots = [[0, 8, -4.5, 9], [0, 8, -15.5, 9], [20, 8, 4.5, 9]], counts = (twins) => {
    const scene = new THREE.Scene(), out = [], posts = postsOf(scene, roads, world, {}, spots, (o) => out.push(o), false, () => {}, false, twins);
    posts.follow(0, 0, 0);
    return { counts: scene.children.map((m) => m.count), out: out.at(-1) };
  };
  assert.deepEqual(counts(false).counts, [3, 0, 0]);
  const both = counts(true);
  assert.deepEqual([both.counts[0], both.counts[3]], [1, 1]);
  assert.equal(both.out.size, 1);
});

test("only the strip between two roadways is marked as a median, and other places keep the shared program", () => {
  const draw = (style) => { const scene = new THREE.Scene(); streetsOf(scene, divided, [], ground, { defines: {}, uniforms: {} }, false, [], undefined, style).follow(0, -10, []); return scene.children[0]; };
  const plain = draw(undefined), own = draw({ curb: "#d9a62e", median: "#64834a" });
  assert.equal(plain.material.defines.LOCAL_STREET, undefined);
  assert.equal(own.material.defines.LOCAL_STREET, 1);
  const marks = (m) => { const p = m.geometry.getAttribute("position"), r = m.geometry.getAttribute("aRoad"), out = []; for (let i = 0; i < p.count; i++) if (r.getZ(i) / 128 < -1.5) out.push(p.getZ(i) * m.scale.z + m.position.z); return out; };
  assert.equal(marks(plain).length, 0);
  const z = marks(own);
  assert.ok(z.length > 0 && z.every((v) => v < 0.1 && v > -20.1));
});

test("the checks name what is wrong with homes and streets", () => {
  assert.deepEqual(checkStyle({ ...culiacan }), []);
  assert.match(checkStyle({ ...culiacan, homes: { ...culiacan.homes, bars: 2 } }).join(), /homes: "bars" must be a number from 0 to 1/);
  assert.match(checkStyle({ ...culiacan, homes: { ...culiacan.homes, town: { ...culiacan.homes.town, at: [200, 0] } } }).join(), /homes, town: "at"/);
  assert.match(checkStyle({ ...culiacan, homes: 1 }).join(), /"homes" must be an object/);
  assert.match(checkStyle({ ...culiacan, street: { curb: "yellow", lamps: 1 } }).join(), /street: "curb" must be a color.*street: has "lamps"/);
});
