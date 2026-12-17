import assert from "node:assert/strict";
import test from "node:test";
import {
  createCalibrationState,
  getCalibrationSnapshot,
  processCalibrationSample,
} from "./headCalibration.js";

function feed(state, x, y, count = 1) {
  for (let i = 0; i < count; i += 1) {
    processCalibrationSample(state, {
      faceDetected: true,
      features: { x, y },
      mag: 0,
      frames: state.frames + 1,
    });
  }
}

test("captures the center after a stable rolling window despite earlier movement", () => {
  const state = createCalibrationState();

  for (let i = 0; i < 24; i += 1) {
    feed(state, 0.4 + (i / 23) * 0.2, 0.5);
  }
  assert.equal(state.index, 0);

  for (let i = 0; i < 24; i += 1) {
    const jitter = (i % 5) * 0.001;
    feed(state, 0.5 + jitter, 0.5 - jitter);
  }

  assert.equal(state.index, 1);
  assert.ok(Math.abs(state.points.center.x - 0.502) < 0.002);
  assert.ok(Math.abs(state.points.center.y - 0.498) < 0.002);
});

test("automatically advances through all five stable head directions", () => {
  const state = createCalibrationState();

  feed(state, 0.5, 0.5, 24);
  assert.equal(state.index, 1);
  feed(state, 0.56, 0.5, 12);
  assert.equal(state.index, 2);
  feed(state, 0.44, 0.5, 12);
  assert.equal(state.index, 3);
  feed(state, 0.5, 0.44, 12);
  assert.equal(state.index, 4);
  feed(state, 0.5, 0.56, 12);

  const snapshot = getCalibrationSnapshot(state);
  assert.equal(snapshot.complete, true);
  assert.equal(snapshot.percent, 100);
  assert.deepEqual(Object.keys(snapshot.points), ["center", "right", "left", "up", "down"]);
});

test("does not advance or invent progress without detected face samples", () => {
  const state = createCalibrationState();

  for (let i = 0; i < 30; i += 1) {
    processCalibrationSample(state, {
      faceDetected: false,
      features: { x: 0.5, y: 0.5 },
      mag: 0,
    });
  }

  assert.equal(state.index, 0);
  assert.equal(getCalibrationSnapshot(state).percent, 0);
});
