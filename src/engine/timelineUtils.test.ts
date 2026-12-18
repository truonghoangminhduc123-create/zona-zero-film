import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeTrafficStopFactor,
  damp,
  findSceneAtTime,
  fmtTime,
  getSetsForPart,
  headProfilePoint,
  normAngle,
} from './timelineUtils.ts';
import { PBR_MATERIAL_DEFS } from './pbrMaterials.ts';
import { SCENES_P1 } from '../scenes/scenesP1.ts';
import { SCENES_P2 } from '../scenes/scenesP2.ts';
import { SCENES_P3 } from '../scenes/scenesP3.ts';

test('fmtTime formats boundary and mid-timeline seconds', () => {
  assert.equal(fmtTime(-5), '00:00');
  assert.equal(fmtTime(0), '00:00');
  assert.equal(fmtTime(65.9), '01:05');
  assert.equal(fmtTime(300), '05:00');
  assert.equal(fmtTime(600), '10:00');
  assert.equal(fmtTime(900), '15:00');
  assert.equal(fmtTime(999), '15:00');
});

test('normAngle wraps angles cleanly into [-PI, PI]', () => {
  assert.ok(Math.abs(normAngle(Math.PI * 3) - Math.PI) < 1e-9);
  assert.ok(Math.abs(normAngle(-Math.PI * 2.5) - -Math.PI * 0.5) < 1e-9);
  assert.equal(normAngle(0), 0);
});

test('damp converges monotonically toward target', () => {
  const v1 = damp(0, 10, 8, 0.1);
  assert.ok(v1 > 0 && v1 < 10);
  const v2 = damp(v1, 10, 8, 0.1);
  assert.ok(v2 > v1 && v2 < 10);
});

test('18 film scenes cover 0..900s continuously without gaps', () => {
  const all = [...SCENES_P1, ...SCENES_P2, ...SCENES_P3];
  assert.equal(all.length, 18);
  assert.equal(all[0].start, 0);
  for (let i = 1; i < all.length; i++) {
    assert.equal(all[i].start, all[i - 1].end, `Scene ${all[i].id} should start where scene ${all[i - 1].id} ends`);
  }
  assert.equal(all[all.length - 1].end, 900);

  assert.equal(findSceneAtTime(all, 0)?.id, 1);
  assert.equal(findSceneAtTime(all, 42)?.id, 2);
  assert.equal(findSceneAtTime(all, 300)?.id, 7);
  assert.equal(findSceneAtTime(all, 600)?.id, 13);
  assert.equal(findSceneAtTime(all, 900)?.id, 18);
});

test('getSetsForPart separates Part 1, Part 2, and Part 3 environments for lazy loading', () => {
  assert.deepEqual(getSetsForPart(1), ['s1', 's2', 's3', 's4', 's5', 's6']);
  assert.deepEqual(getSetsForPart(2), ['s6', 's8', 's9', 's10', 's11', 's12']);
  assert.deepEqual(getSetsForPart(3), ['s13', 's14', 's15', 's16', 's17', 's18']);
});

test('computeTrafficStopFactor stops cars ahead of red light and releases after crossing', () => {
  // Green light always moves at full speed
  assert.equal(computeTrafficStopFactor(-5.0, -3.4, 1, false), 1);
  // Far ahead of red light still full speed
  assert.equal(computeTrafficStopFactor(-14.0, -3.4, 1, true), 1);
  // Approaching red light decelerates smoothly between 0 and 1
  const braking = computeTrafficStopFactor(-6.0, -3.4, 1, true);
  assert.ok(braking > 0 && braking < 1);
  // At stop line stops completely
  assert.equal(computeTrafficStopFactor(-3.5, -3.4, 1, true), 0);
  // Vehicle already past stop line clears intersection
  assert.equal(computeTrafficStopFactor(-2.0, -3.4, 1, true), 1);
  // Opposite direction lane stops before stopPos=3.4
  assert.equal(computeTrafficStopFactor(3.5, 3.4, -1, true), 0);
});

test('PBR_MATERIAL_DEFS formalizes matte clay and reflective glass parameters', () => {
  assert.equal(PBR_MATERIAL_DEFS.clay_skin.params.metalness, 0.0);
  assert.ok((PBR_MATERIAL_DEFS.clay_skin.params.roughness ?? 0) >= 0.7);
  assert.ok((PBR_MATERIAL_DEFS.glass_mirror.params.clearcoat ?? 0) >= 0.9);
  assert.ok((PBR_MATERIAL_DEFS.glass_mirror.params.ior ?? 1) >= 1.5);
});

test('headProfilePoint generates smooth non-protruding chin and tapered female jaw', () => {
  const headR = 0.104;
  const chinMale = headProfilePoint(0, 0.16, headR, { female: false });
  const cheekMale = headProfilePoint(Math.PI / 2, 0.45, headR, { female: false });
  const eyeCenterMale = headProfilePoint(0, 0.54, headR, { female: false });

  assert.ok(chinMale.y > 0 && chinMale.y < eyeCenterMale.y);
  assert.ok(chinMale.z < eyeCenterMale.z + headR * 0.12);
  const jawMale = headProfilePoint(Math.PI / 2, 0.22, headR, { female: false });
  assert.ok(jawMale.x < cheekMale.x);

  const jawFemale = headProfilePoint(Math.PI / 2, 0.22, headR, { female: true });
  const jawBroad = headProfilePoint(Math.PI / 2, 0.22, headR, { broad: true });
  assert.ok(jawFemale.x < jawMale.x && jawMale.x < jawBroad.x);
});
