async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "تعذّر حفظ البيانات");
  return result;
}

export async function listUserRecords(entity, { sort = "created_date", limit = 100 } = {}) {
  const query = new URLSearchParams({ sort, limit: String(limit) });
  const result = await request(`/api/data/${encodeURIComponent(entity)}?${query}`);
  return result.items;
}

export async function createUserRecords(entity, records) {
  const result = await request(`/api/data/${encodeURIComponent(entity)}`, {
    method: "POST",
    body: JSON.stringify(records),
  });
  return result.items;
}

export async function updateUserRecord(entity, id, patch) {
  const result = await request(`/api/data/${encodeURIComponent(entity)}/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
  return result.item;
}

export async function deleteUserRecord(entity, id) {
  return request(`/api/data/${encodeURIComponent(entity)}/${encodeURIComponent(id)}`, { method: "DELETE" });
}
