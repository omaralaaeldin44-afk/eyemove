import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  createUserRecords,
  deleteUserRecord,
  listUserRecords,
  updateUserRecord,
} from "./user-records.js";

const STORAGE_KEY = "eyemove.local-records.v1";
let originalStorageDescriptor;

beforeEach(() => {
  originalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
    },
  });
});

afterEach(() => {
  if (originalStorageDescriptor) {
    Object.defineProperty(globalThis, "localStorage", originalStorageDescriptor);
  } else {
    delete globalThis.localStorage;
  }
});

test("guest records persist locally and support create, sort, update, and delete", async () => {
  const [first, second] = await createUserRecords("Phrase", [
    { text: "الأولى", order_index: 2 },
    { text: "الثانية", order_index: 1 },
  ]);
  assert.notEqual(first.id, second.id);
  assert.equal(first.created_date, first.updated_date);
  assert.deepEqual((await listUserRecords("Phrase", { sort: "order_index" })).map((item) => item.text), [
    "الثانية",
    "الأولى",
  ]);

  const updated = await updateUserRecord("Phrase", first.id, { use_count: 3 });
  assert.equal(updated.use_count, 3);
  assert.equal((await listUserRecords("Phrase")).find((item) => item.id === first.id).use_count, 3);
  assert.equal(await deleteUserRecord("Phrase", first.id), true);
  assert.equal(await deleteUserRecord("Phrase", first.id), false);
  assert.equal((await listUserRecords("Phrase")).length, 1);
});

test("corrupt local data fails explicitly instead of resetting user records", async () => {
  globalThis.localStorage.setItem(STORAGE_KEY, "{");
  await assert.rejects(listUserRecords("Phrase"), /تعذّرت قراءة بيانات التطبيق/);
});
