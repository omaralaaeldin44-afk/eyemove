import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Phone, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useOwned } from "@/lib/useOwned";

export const Route = createFileRoute("/_authed/contacts")({
  head: () => ({ meta: [{ title: "EVEMOVE — جهات الاتصال" }] }),
  component: ContactsPage,
});

const EMPTY = { name: "", relation: "", phone: "" };

function ContactsPage() {
  const { items, isLoading, refresh, create, removeItem } = useOwned("Contact");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const add = async () => {
    if (!form.name.trim() || !form.phone.trim()) return;
    setSaving(true);
    try {
      await create({ ...form, order_index: items.length });
      setForm(EMPTY);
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
        title="الاتصال بالعين"
        subtitle="ثبّت نظرك على الاسم ليفتح الاتصال — أضف أقاربك ومن يساعدك."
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
                <DialogTitle>جهة اتصال جديدة</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="c-name">الاسم</Label>
                  <Input id="c-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثال: والدتي" />
                </div>
                <div>
                  <Label htmlFor="c-relation">صلة القرابة</Label>
                  <Input id="c-relation" value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} placeholder="مثال: الأم" />
                </div>
                <div>
                  <Label htmlFor="c-phone">رقم الهاتف</Label>
                  <Input id="c-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" />
                </div>
                <Button className="w-full" onClick={add} disabled={saving || !form.name || !form.phone}>
                  {saving ? "جارٍ الحفظ..." : "حفظ جهة الاتصال"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="tile-surface px-6 py-10 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-secondary text-primary">
            <Phone className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-medium">لا توجد جهات اتصال بعد</p>
          <p className="mt-1 text-xs text-muted-foreground">أضف اسمًا ورقمًا ليظهر هنا بحجم كبير.</p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {items.map((contact) => (
            <li key={contact.id} className="tile-surface flex items-center gap-3 p-3">
              <a href={`tel:${contact.phone}`} className="flex flex-1 items-center gap-3.5 py-1">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-secondary font-heading text-lg font-semibold text-primary">
                  {(contact.name || "?").charAt(0)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[1.02rem] font-semibold">{contact.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {contact.relation ? `${contact.relation} · ` : ""}
                    {contact.phone}
                  </span>
                </span>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                </span>
              </a>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button type="button" aria-label="حذف جهة الاتصال" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted sm:h-9 sm:w-9">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>حذف {contact.name}؟</AlertDialogTitle>
                    <AlertDialogDescription>لن يظهر هذا الاسم في قائمة الاتصال بعد الحذف.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>تراجع</AlertDialogCancel>
                    <AlertDialogAction onClick={() => remove(contact.id)}>حذف</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}