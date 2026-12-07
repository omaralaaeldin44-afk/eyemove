import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Globe, Link2, MessageCircle, MessageSquare, Phone, Play, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SHORTCUT_SEED } from "@/lib/defaults";
import { useOwned } from "@/lib/useOwned";

export const Route = createFileRoute("/_authed/apps")({
  head: () => ({ meta: [{ title: "EVEMOVE — التطبيقات" }] }),
  component: AppsPage,
});

const ICONS = { message: MessageCircle, play: Play, globe: Globe, phone: Phone, sms: MessageSquare, link: Link2 };

function openTarget(url) {
  if (/^https?:/i.test(url)) window.open(url, "_blank", "noopener,noreferrer");
  else window.location.href = url;
}

function AppsPage() {
  const { items, isLoading, refresh, create, removeItem } = useOwned("AppShortcut", { seed: SHORTCUT_SEED });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", url: "" });
  const [saving, setSaving] = useState(false);

  const add = async () => {
    if (!form.name.trim() || !form.url.trim()) return;
    setSaving(true);
    try {
      await create({ ...form, order_index: items.length });
      setForm({ name: "", url: "" });
      setOpen(false);
      refresh();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    await removeItem(id);
    refresh();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="التطبيقات"
        subtitle="ثبّت نظرك على تطبيق لفتحه فورًا — ويمكنك إضافة أي تطبيق أو رابط تريده."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-full">
                <Plus className="me-1.5 h-4 w-4" aria-hidden="true" />
                إضافة
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>اختصار جديد</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="a-name">الاسم</Label>
                  <Input id="a-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثال: واتساب" />
                </div>
                <div>
                  <Label htmlFor="a-url">الرابط</Label>
                  <Input id="a-url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." />
                </div>
                <Button className="w-full" onClick={add} disabled={saving || !form.name || !form.url}>
                  {saving ? "جارٍ الحفظ..." : "حفظ الاختصار"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {items.map((shortcut) => {
            const Icon = ICONS[shortcut.icon] || Link2;
            return (
              <div key={shortcut.id} className="tile-surface relative flex flex-col justify-between gap-4 p-4">
                <button type="button" onClick={() => openTarget(shortcut.url)} className="flex flex-1 flex-col items-start gap-3 text-start">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-secondary text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-[0.98rem] font-semibold leading-tight">{shortcut.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => remove(shortcut.id)}
                  aria-label={`حذف ${shortcut.name}`}
                  className="absolute end-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-full text-muted-foreground hover:bg-muted sm:end-2.5 sm:top-2.5 sm:h-8 sm:w-8"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="rounded-2xl border border-border/60 bg-card/60 px-4 py-3 text-[0.72rem] leading-relaxed text-muted-foreground">
        الروابط تفتح داخل المتصفح. لتشغيل تطبيق مثبّت على الهاتف أضف رابطه المباشر مثل tel: أو sms:.
      </p>
    </div>
  );
}