export const USER_RECORD_TYPES = new Set(["AppShortcut", "Contact", "EmergencyAlert", "Phrase", "Profile", "TrainingProgress"]);

export function isUserRecordType(entity) {
  return USER_RECORD_TYPES.has(entity);
}

function publicData(record) {
  return {
    ...JSON.parse(record.data),
    id: record.id,
    created_date: record.created_at,
    updated_date: record.updated_at,
  };
}

function cleanInput(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("بيانات السجل غير صالحة");
  }
  const { id, created_by_id, created_date, updated_date, ...data } = value;
  const serialized = JSON.stringify(data);
  if (serialized.length > 20000) throw new Error("حجم البيانات أكبر من المسموح");
  return data;
}

export async function listUserRecords(db, userId, entity) {
  const result = await db.prepare(
    "SELECT id, user_id, entity, data, created_at, updated_at FROM user_records WHERE user_id = ? AND entity = ?",
  ).bind(userId, entity).all();
  return (result.results ?? []).map(publicData);
}

export async function createUserRecords(db, userId, entity, values) {
  const now = new Date().toISOString();
  const records = values.map((value) => ({
    id: crypto.randomUUID(),
    data: cleanInput(value),
    createdAt: now,
  }));
  await db.batch(records.map(({ id, data, createdAt }) => db.prepare(
    "INSERT INTO user_records (id, user_id, entity, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).bind(id, userId, entity, JSON.stringify(data), createdAt, createdAt)));
  return records.map(({ id, data, createdAt }) => ({
    ...data,
    id,
    created_date: createdAt,
    updated_date: createdAt,
  }));
}

export async function updateUserRecord(db, userId, entity, id, patch) {
  const existing = await db.prepare(
    "SELECT id, user_id, entity, data, created_at, updated_at FROM user_records WHERE user_id = ? AND entity = ? AND id = ?",
  ).bind(userId, entity, id).first();
  if (!existing) return null;
  const updatedAt = new Date().toISOString();
  const data = { ...JSON.parse(existing.data), ...cleanInput(patch) };
  await db.prepare(
    "UPDATE user_records SET data = ?, updated_at = ? WHERE user_id = ? AND entity = ? AND id = ?",
  ).bind(JSON.stringify(data), updatedAt, userId, entity, id).run();
  return { ...data, id, created_date: existing.created_at, updated_date: updatedAt };
}

export async function deleteUserRecord(db, userId, entity, id) {
  const result = await db.prepare(
    "DELETE FROM user_records WHERE user_id = ? AND entity = ? AND id = ?",
  ).bind(userId, entity, id).run();
  return result.meta.changes > 0;
}
