import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { DEFAULT_PROFILE } from "@/lib/defaults";
import { createUserRecords, listUserRecords, updateUserRecord } from "@/lib/user-records";

function profileKey(userId) {
  return ["Profile", "mine", userId];
}

/** إعدادات المستخدم: تُنشأ بالقيم الافتراضية عند أول استخدام. */
export function useProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: profileKey(user?.id),
    enabled: !!user?.id,
    staleTime: 30_000,
    throwOnError: true,
    queryFn: async () => {
      const items = await listUserRecords("Profile", { limit: 1 });
      if (items.length) return items[0];
      try {
        const [profile] = await createUserRecords("Profile", [DEFAULT_PROFILE]);
        return profile;
      } catch (error) {
        if (!error.message.includes("يوجد سجل من هذا النوع بالفعل")) throw error;
        const existing = await listUserRecords("Profile", { limit: 1 });
        if (!existing.length) throw error;
        return existing[0];
      }
    },
  });

  const profile = query.data;

  const update = async (patch) => {
    if (!profile) return;
    queryClient.setQueryData(profileKey(user?.id), { ...profile, ...patch });
    await updateUserRecord("Profile", profile.id, patch);
  };

  return { profile, isLoading: query.isLoading, update };
}