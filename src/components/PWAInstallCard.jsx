import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { SettingCard } from "@/components/settings/SettingRows";
import { Button } from "@/components/ui/button";

export function PWAInstallCard() {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || window.navigator.standalone === true;
    setInstalled(standalone);
    setIsIOS(/iPad|iPhone|iPod/.test(window.navigator.userAgent));

    const handlePrompt = (event) => {
      event.preventDefault();
      setPrompt(event);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  };

  return (
    <SettingCard title="تطبيق EVEMOVE" hint="ثبّت EVEMOVE على هاتفك للعمل بشكل أقرب إلى تطبيق محمول.">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          {installed ? <Smartphone className="h-5 w-5" /> : <Download className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          {installed ? (
            <p className="text-sm font-medium">EVEMOVE مثبت حاليًا على الجهاز</p>
          ) : prompt ? (
            <Button className="w-full" onClick={install}>تثبيت التطبيق</Button>
          ) : isIOS ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              افتح زر المشاركة في Safari، ثم اختر «إضافة إلى الشاشة الرئيسية».
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">
              افتح قائمة المتصفح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».
            </p>
          )}
        </div>
      </div>
    </SettingCard>
  );
}
