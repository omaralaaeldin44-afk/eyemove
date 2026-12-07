import assert from "node:assert/strict";
import test from "node:test";
import { mapHeadToScreen } from "./headTracking.js";

const points = {
  center: { x: 0.5, y: 0.5 },
  right: { x: 0.78, y: 0.5 },
  left: { x: 0.22, y: 0.5 },
  up: { x: 0.5, y: 0.23 },
  down: { x: 0.5, y: 0.78 },
};
const calibration = { points };

test("maps measured head movement to all four screen directions", () => {
  const right = mapHeadToScreen(points.right, calibration);
  const left = mapHeadToScreen(points.left, calibration);
  const up = mapHeadToScreen(points.up, calibration);
  const down = mapHeadToScreen(points.down, calibration);

  assert.ok(right.x > 0.9);
  assert.ok(left.x < 0.1);
  assert.ok(up.y < 0.1);
  assert.ok(down.y > 0.9);
});

test("keeps the pointer centered until all calibration directions are valid", () => {
  const result = mapHeadToScreen(points.right, {
    points: { ...points, down: { ...points.up } },
  });

  assert.deepEqual(result, { x: 0.5, y: 0.5 });
});
