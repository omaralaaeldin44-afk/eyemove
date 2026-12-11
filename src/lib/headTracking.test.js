import assert from "node:assert/strict";
import test from "node:test";
import { getClickMethods, mapHeadToScreen, smoothCursorPoint } from "./headTracking.js";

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

test("cursor speed adjusts response while keeping the pointer within the screen", () => {
  const current = { x: 0.5, y: 0.5 };
  const target = { x: 0.9, y: 0.1 };
  const slow = smoothCursorPoint(current, target, 1 / 24, 0.5);
  const fast = smoothCursorPoint(current, target, 1 / 24, 2.5);

  assert.ok(slow.x > current.x && slow.x < fast.x);
  assert.ok(slow.y < current.y && slow.y > fast.y);
  assert.ok(fast.x <= 0.99 && fast.y >= 0.01);
});

test("control modes enable the matching click methods", () => {
  assert.deepEqual(getClickMethods("eye"), { dwell: false, blink: true });
  assert.deepEqual(getClickMethods("face"), { dwell: true, blink: false });
  assert.deepEqual(getClickMethods("mixed"), { dwell: true, blink: true });
  assert.deepEqual(getClickMethods("unknown"), { dwell: true, blink: true });
});
