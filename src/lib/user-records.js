const STORAGE_KEY = "eyemove.local-records.v1";

function readRecords() {
  const stored = globalThis.localStorage.getItem(STORAGE_KEY);
  if (stored === null) return {};

  let records;
  try {
    records = JSON.parse(stored);
  } catch {
    throw new Error("تعذّرت قراءة بيانات التطبيق من هذا الجهاز.");
  }
  if (!records || typeof records !== "object" || Array.isArray(records)
    || Object.values(records).some((items) => !Array.isArray(items))) {
    throw new Error("بيانات التطبيق المحفوظة على هذا الجهاز غير صالحة.");
  }
  return records;
}

function writeRecords(records) {
  globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function cleanInput(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("بيانات السجل غير صالحة");
  }
  const { id, created_by_id, created_date, updated_date, ...data } = value;
  if (JSON.stringify(data).length > 20000) throw new Error("حجم البيانات أكبر من المسموح");
  return data;
}

function compareRecords(left, right, sort) {
  const descending = sort.startsWith("-");
  const key = descending ? sort.slice(1) : sort;
  const a = left[key];
  const b = right[key];
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  const result = typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b));
  return descending ? -result : result;
}

export async function listUserRecords(entity, { sort = "created_date", limit = 100 } = {}) {
  const records = readRecords()[entity] ?? [];
  const boundedLimit = Math.min(Math.max(Number(limit) || 100, 1), 100);
  return [...records].sort((a, b) => compareRecords(a, b, sort)).slice(0, boundedLimit);
}

export async function createUserRecords(entity, values) {
  if (!Array.isArray(values) || values.length > 100) throw new Error("بيانات السجل غير صالحة");
  const records = readRecords();
  const now = new Date().toISOString();
  const created = values.map((value) => ({
    ...cleanInput(value),
    id: crypto.randomUUID(),
    created_date: now,
    updated_date: now,
  }));
  records[entity] = [...(records[entity] ?? []), ...created];
  writeRecords(records);
  return created;
}

export async function updateUserRecord(entity, id, patch) {
  const records = readRecords();
  const items = records[entity] ?? [];
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) return null;

  const updated = {
    ...items[index],
    ...cleanInput(patch),
    updated_date: new Date().toISOString(),
  };
  records[entity] = items.map((item, itemIndex) => (itemIndex === index ? updated : item));
  writeRecords(records);
  return updated;
}

export async function deleteUserRecord(entity, id) {
  const records = readRecords();
  const items = records[entity] ?? [];
  const remaining = items.filter((item) => item.id !== id);
  if (remaining.length === items.length) return false;
  records[entity] = remaining;
  writeRecords(records);
  return true;
}
