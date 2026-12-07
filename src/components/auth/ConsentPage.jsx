import { ShieldCheck } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";

export function ConsentPage() {
  return (
    <AuthLayout
      icon={ShieldCheck}
      title="موافقة تطبيق خارجي غير متاحة"
      subtitle="لم يتم إعداد خادم OAuth/MCP مستقل لهذا المشروع."
    >
      <p className="text-center text-sm leading-relaxed text-muted-foreground">
        تسجيل الدخول وبيانات EVEMOVE تعمل محليًا، لكن ربط عملاء MCP يحتاج خادمًا مستقلًا وإعدادًا منفصلًا.
      </p>
    </AuthLayout>
  );
}
