import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import * as THREE from "three";
import { checkNear } from "../src/check.mjs";
import { nearby, readNear } from "../src/engine/near.ts";

const file = (f) => readFileSync(new URL(`../../../places/gb/london/near/${f}`, import.meta.url));
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

function phone(t, boxes) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const camera = new THREE.PerspectiveCamera(55, 1.5, 0.3, 2000), shown = new Set(), requests = [];
  const spots = boxes.map(([index, x, z, width, height, depth = 10]) => {
    const at = new THREE.Vector3(x, 0, z), box = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(width, height, depth));
    return { index, at, box, sections: { triangles: 80_000, get: async () => { requests.push(index); return []; } } };
  });
  const renderer = { compileAsync: async () => {}, info: { programs: [] } };
  let wake;
  const loader = nearby(spots, "", {
    small: true, scene: new THREE.Scene(), skin: { defines: {}, uniforms: { uSun: { value: new THREE.Vector3() } } },
    swap(index, detailed) { if (detailed) shown.add(index); else shown.delete(index); },
    sections(index) { shown.add(index); return () => shown.delete(index); },
  }, () => wake?.());
  t.after(() => loader.dispose());
  const step = async (ms = 0) => { t.mock.timers.tick(ms); loader.step(renderer, camera); await Promise.resolve(); };
  const awakened = () => new Promise((resolve) => { wake = resolve; });
  return { camera, shown, requests, spots, step, awakened, loader };
}

const palace = [2, 0, -300, 280, 100], behind = [3, 0, 50, 60, 40], edge = [4, 180, -100, 200, 120];
test("a landmark keeps its detail through a quick turn but yields when the view settles", async (t) => {
  const { camera, shown, requests, step } = phone(t, [[1, 0, -100, 10, 10], palace, behind, edge]);
  await step();
  await step();
  assert.deepEqual(requests, [2]);
  assert.deepEqual([...shown], [2]);
  for (let i = 1; i <= 24; i++) {
    camera.rotation.y = i * Math.PI / 6;
    await step(100);
  }
  assert.deepEqual(requests, [2]);
  camera.rotation.y = Math.PI;
  await step();
  await step(400);
  assert.deepEqual(requests, [2, 3]);
  assert.deepEqual([...shown], [3]);
  camera.rotation.y = 0;
  await step();
  await step(350);
  assert.deepEqual(requests, [2, 3, 2]);
  assert.deepEqual([...shown], [2]);
});

test("moving 25 meters back to a landmark restores detail after the normal wait", async (t) => {
  const { camera, requests, step } = phone(t, [[4, 0, -15, 10, 10], [5, 25, -15, 10, 10]]);
  await step();
  camera.position.x = 25;
  await step();
  await step(350);
  assert.deepEqual(requests, [4, 5]);
  camera.position.x = 0;
  await step();
  await step(350);
  assert.deepEqual(requests, [4, 5, 4]);
});

for (const speed of [5, 20]) test(`a steady ${speed} degree per second pan can replace detail without stopping`, async (t) => {
  const { camera, shown, step } = phone(t, [palace, behind]);
  await step();
  for (let i = 1; i <= 1800 / speed; i++) {
    camera.rotation.y = i * speed * Math.PI / 1800;
    await step(100);
  }
  assert.deepEqual([...shown], [3]);
});

test("reordering the same two residents doesn't restart the eviction wait", async (t) => {
  const { camera, shown, spots, step } = phone(t, [[6, -40, 100, 20, 30], [7, 40, 100, 20, 30], palace]);
  spots[0].sections.triangles = spots[1].sections.triangles = 60_000;
  spots[2].sections.triangles = 90_000;
  camera.rotation.y = Math.PI;
  await step();
  await step();
  assert.deepEqual([...shown].sort(), [6, 7]);
  camera.rotation.y = 0;
  for (let i = 0; i < 5; i++) {
    camera.position.x = i % 2 ? -0.05 : 0.05;
    await step(100);
  }
  assert.deepEqual([...shown], [2]);
});

test("a delayed download can finish when two winners keep trading the lead", async (t) => {
  const { camera, shown, step, spots } = phone(t, [behind, [8, -40, -100, 20, 30], [9, 40, -100, 20, 30]]);
  let downloads = 0;
  for (const spot of spots.slice(1)) spot.sections.get = () => {
    downloads++;
    return new Promise((resolve) => setTimeout(() => resolve([]), 250));
  };
  camera.rotation.y = Math.PI;
  await step();
  assert.deepEqual([...shown], [3]);
  camera.rotation.y = 0;
  for (let i = 0; i < 40; i++) {
    camera.position.x = i % 2 ? -0.05 : 0.05;
    await step(250);
  }
  assert.ok(shown.has(8) || shown.has(9));
  assert.equal(downloads, 1);
});

test("different-sized winners share a deadline while one resident keeps losing", async (t) => {
  const { camera, shown, spots, step } = phone(t, [behind, [6, 0, 150, 30, 30], [8, -40, -100, 20, 30], [9, 40, -100, 20, 30]]);
  spots[0].sections.triangles = spots[1].sections.triangles = 60_000;
  spots[2].sections.triangles = 70_000;
  spots[3].sections.triangles = 90_000;
  camera.rotation.y = Math.PI;
  await step();
  await step();
  assert.deepEqual([...shown].sort(), [3, 6]);
  camera.rotation.y = 0;
  for (let i = 0; i < 34; i++) {
    camera.position.x = i % 2 ? -0.05 : 0.05;
    await step(250);
  }
  assert.ok(!shown.has(6));
  assert.ok(shown.has(8) || shown.has(9));
});

test("a download into spare room finishes once despite swaying across its loading radius", async (t) => {
  const { camera, shown, spots, step } = phone(t, [[4, 0, -570, 20, 20]]);
  const get = t.mock.method(spots[0].sections, "get", () => new Promise((resolve) => setTimeout(() => resolve([]), 600)));
  for (let i = 0; i < 5; i++) {
    camera.position.z = -0.05;
    await step();
    await step(500);
    camera.position.z = 0.05;
    await step();
    await step(500);
  }
  assert.equal(get.mock.callCount(), 1);
  assert.deepEqual([...shown], [4]);
});

test("a committed download outside reach stays closed even when the resident leaves", async (t) => {
  const { camera, shown, spots, step, awakened } = phone(t, [behind, palace]);
  const pending = Promise.withResolvers();
  spots[1].sections.get = () => pending.promise;
  camera.rotation.y = Math.PI;
  await step();
  assert.deepEqual([...shown], [3]);
  camera.rotation.y = 0;
  await step();
  await step(8000);
  camera.position.z = -970;
  await step();
  const finished = awakened();
  pending.resolve([]);
  await finished;
  assert.equal(shown.size, 0);
});

test("a discarded download wakes a still viewer to load the new winner", async (t) => {
  const { camera, spots, step, shown, awakened } = phone(t, [palace, behind, [9, -50, 0, 30, 40]]);
  const pending = Promise.withResolvers();
  spots[1].sections.get = () => pending.promise;
  await step();
  camera.rotation.y = Math.PI;
  await step();
  await step(400);
  camera.rotation.y = Math.PI / 2;
  await step();
  const finished = awakened();
  pending.resolve([]);
  await finished;
  assert.deepEqual([...shown], [2]);
  await step(400);
  assert.deepEqual([...shown], [9]);
});

test("a lighter landmark can use spare room while the leading replacement waits", async (t) => {
  const { camera, shown, step, spots } = phone(t, [palace, behind, [9, 0, 150, 10, 10]]);
  spots[2].sections.triangles = 40_000;
  await step();
  camera.rotation.y = Math.PI;
  await step();
  assert.deepEqual([...shown], [2, 9]);
  await step(400);
  assert.deepEqual([...shown].sort(), [3, 9]);
});

async function underestimated(t) {
  const state = phone(t, [palace]), { shown, step, spots, awakened } = state;
  spots[0].sections.triangles = 90_000;
  await step();
  const at = new THREE.Vector3(0, 0, -50);
  spots.push({ index: 10, name: "county-hall", at, box: new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(80, 60, 10)) });
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(file("county-hall-small.bin")));
  const decoded = awakened();
  await step();
  await decoded;
  assert.deepEqual([...shown], [2]);
  return { ...state, fetch };
}

test("a model that only seemed to fit waits before eviction without downloading twice", async (t) => {
  const { shown, step, awakened, fetch } = await underestimated(t);
  await step(100);
  assert.deepEqual([...shown], [2]);
  t.mock.timers.tick(400);
  const mounted = awakened();
  await step();
  await mounted;
  assert.deepEqual([...shown], [10]);
  assert.equal(fetch.mock.callCount(), 1);
});

test("parking keeps resident detail but releases the pending model and restarts its wait", async (t) => {
  const { loader, step, shown, awakened, fetch } = await underestimated(t);
  await step();
  loader.park();
  await step(500);
  assert.deepEqual([...shown], [2]);
  assert.equal(fetch.mock.callCount(), 1);
  t.mock.timers.tick(400);
  const mounted = awakened();
  await step();
  await mounted;
  assert.equal(fetch.mock.callCount(), 2);
  assert.deepEqual([...shown], [10]);
});

test("losing the lead during a spare download cancels the pending model and its wait", async (t) => {
  const { camera, spots, step, shown, awakened, fetch } = await underestimated(t);
  const spare = Promise.withResolvers();
  spots.push({ index: 9, box: spots[0].box, sections: { triangles: 40_000, get: () => spare.promise } });
  await step();
  camera.position.x = 700;
  await step(100);
  camera.position.x = 0;
  await step(400);
  spare.resolve([]);
  await step();
  await step();
  assert.deepEqual([...shown], [2, 9]);
  t.mock.timers.tick(400);
  const mounted = awakened();
  await step();
  await mounted;
  assert.equal(fetch.mock.callCount(), 2);
  assert.ok(shown.has(10));
});

test("a sliver crossing the edge of the screen repeatedly doesn't displace steady detail", async (t) => {
  const { camera, requests, step } = phone(t, [edge, [5, 0, -500, 10, 10]]);
  for (let i = 0; i < 12; i++) {
    camera.position.x = i % 2 ? -1.95 : -2.05;
    await step(100);
  }
  assert.deepEqual(requests, [5]);
});

test("lingering at the screen edge doesn't swap a narrow sliver with a visible landmark", async (t) => {
  const { camera, requests, spots, step } = phone(t, [edge, [5, 0, -500, 10, 10], behind]);
  spots[0].sections.triangles = 85_000;
  spots[1].sections.triangles = 65_000;
  camera.position.x = 10;
  await step();
  for (let i = 0; i < 10; i++) {
    camera.position.x = i % 2 ? -1.95 : -2.05;
    await step(100);
    await step(400);
  }
  assert.deepEqual(requests, [4, 5]);
  camera.position.x = 10;
  await step(10_000);
  await step(400);
  assert.deepEqual(requests, [4, 5, 4]);
});

for (const [sway, period] of [[0.05, 1000], [0.05, 1200], [0.2, 1400]]) test(`a ${sway} m sway every ${period} ms doesn't keep downloading both models`, async (t) => {
  const { camera, requests, step } = phone(t, [[4, 12.5, -5, 10, 20], [5, 0, -100, 10, 10]]);
  for (let i = 0; i < Math.floor(20_000 / period); i++) {
    camera.position.x = i % 2 ? -sway : sway;
    await step(period / 2 - 400);
    await step(400);
  }
  assert.deepEqual(requests, [4, 5]);
});

test("a replacement that loses during download backs off, then wakes a still viewer", async (t) => {
  const { camera, spots, shown, requests, step, awakened } = phone(t, [palace, behind]);
  spots[1].sections.get = () => {
    requests.push(3);
    return new Promise((resolve) => setTimeout(() => resolve([]), 250));
  };
  await step();
  for (let i = 0; i < 10; i++) {
    camera.rotation.y = Math.PI;
    await step();
    await step(350);
    camera.rotation.y = 0;
    await step(150);
    await step(100);
    await step(400);
  }
  assert.deepEqual(requests, [2, 3]);
  assert.deepEqual([...shown], [2]);
  camera.rotation.y = Math.PI;
  await step();
  const ready = awakened();
  t.mock.timers.tick(600);
  await ready;
  await step();
  await step(350);
  await step(250);
  assert.deepEqual(requests, [2, 3, 3]);
  assert.deepEqual([...shown], [3]);
});

test("a recently evicted landmark can still take spare room", async (t) => {
  const { camera, requests, step } = phone(t, [[4, 0, -550, 80, 80], [5, 0, 550, 80, 80]]);
  await step();
  camera.rotation.y = Math.PI;
  await step();
  await step(400);
  assert.deepEqual(requests, [4, 5]);
  camera.position.z = -500;
  camera.rotation.y = 0;
  await step();
  assert.deepEqual(requests, [4, 5, 4]);
});

test("looking down the length of an enclosing landmark counts more than its distant end", async (t) => {
  const { requests, step } = phone(t, [palace, [6, 0, -49.5, 2, 4, 101]]);
  await step();
  assert.deepEqual(requests, [6]);
});

test("looking out from the edge of a loose box still favors the palace across the river", async (t) => {
  const { requests, step } = phone(t, [palace, [7, 0, 65, 240, 58, 135]]);
  await step();
  assert.deepEqual(requests, [2]);
});

test("a long wall beside the camera fills the right side even when its near end is behind us", async (t) => {
  const { requests, step } = phone(t, [palace, [8, 6, -45, 10, 12, 110]]);
  await step();
  assert.deepEqual(requests, [8]);
});

test("a detailed landmark unpacks to its real size", () => {
  const n = readNear(buffer(gunzipSync(file("elizabeth-tower.bin")))), box = new THREE.Box3();
  for (let i = 0; i < n.head.corners; i++) box.expandByPoint(new THREE.Vector3(...[0, 1, 2].map((j) => n.head.low[j] + n.place[i * 4 + j] * n.head.step)));
  assert.ok(Math.abs(box.max.y - 96) < 2, `${box.max.y} m tall`);
  assert.ok(n.index.every((v) => v < n.head.corners));
  assert.equal(String.fromCharCode(...n.image.slice(8, 12)), "WEBP");
});
test("a file that is cut short is refused", () => {
  const b = gunzipSync(file("elizabeth-tower-small.bin")).subarray(0, 90_000);
  assert.throws(() => readNear(buffer(b)), /cut short/);
  assert.match(checkNear(["a"], ["a.bin", "a-small.bin"], () => gzipSync(b)).join(), /cut short/);
});
test("each detailed landmark needs a full file and a small one, and nothing else", () => {
  assert.match(checkNear(["a"], ["a.bin", "b.bin"], () => file("tower-bridge.bin")).join(), /b\.bin belongs to no model.*a-small\.bin is missing/);
});
