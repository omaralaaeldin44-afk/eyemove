import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { createUserRecords, deleteUserRecord, listUserRecords, updateUserRecord } from "@/lib/user-records";

/** سجلات المستخدم الخاصة بكيان معيّن، مع إنشاء بذرة أول مرة عند الحاجة. */
export function useOwned(entityName, { seed, sort = "order_index" } = {}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const key = [entityName, "mine", user?.id, sort];

  const query = useQuery({
    queryKey: key,
    enabled: !!user?.id,
    throwOnError: true,
    queryFn: async () => {
      const items = await listUserRecords(entityName, { sort, limit: 100 });
      if (items.length === 0 && seed?.length) {
        return createUserRecords(entityName, seed.map((row, index) => ({ order_index: index, ...row })));
      }
      return items;
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  // إضافة فورية في الواجهة، ثم تأكيد من الخادم، وتراجع كامل عند الفشل.
  const create = async (data) => {
    const tempId = `pending-${Date.now()}`;
    const optimistic = { id: tempId, ...data };
    queryClient.setQueryData(key, (current = []) => [...current, optimistic]);
    try {
      const [record] = await createUserRecords(entityName, [data]);
      queryClient.setQueryData(key, (current = []) =>
        current.map((item) => (item.id === tempId ? record : item)),
      );
      return record;
    } catch (error) {
      queryClient.setQueryData(key, (current = []) => current.filter((item) => item.id !== tempId));
      throw error;
    }
  };

  // حذف فوري من الواجهة، وإعادة العنصر مكانه عند فشل الخادم.
  const removeItem = async (id) => {
    const previous = queryClient.getQueryData(key);
    queryClient.setQueryData(key, (current = []) => current.filter((item) => item.id !== id));
    try {
      await deleteUserRecord(entityName, id);
    } catch (error) {
      queryClient.setQueryData(key, previous);
      throw error;
    }
  };

  const update = (id, patch) => updateUserRecord(entityName, id, patch).then((record) => {
    queryClient.setQueryData(key, (current = []) => current.map((item) => (item.id === id ? record : item)));
    return record;
  });

  return { items: query.data ?? [], isLoading: query.isLoading, refresh, create, update, removeItem };
}