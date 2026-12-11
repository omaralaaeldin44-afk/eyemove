import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock3, Heart, Keyboard, MessageSquare, Search, Star, Volume2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Image } from "@/components/ui/image";
import { Input } from "@/components/ui/input";
import { LetterKeyboard } from "@/components/communicate/LetterKeyboard";
import { PhraseComposer } from "@/components/communicate/PhraseComposer";
import { SentenceBar } from "@/components/communicate/SentenceBar";
import { IMAGES } from "@/components/site/images";
import { PHRASE_CATEGORIES, PHRASE_LIBRARY } from "@/lib/phrase-library";
import { PHRASE_SEED } from "@/lib/defaults";
import { useAuth } from "@/lib/AuthContext";
import { useOwned } from "@/lib/useOwned";
import { useProfile } from "@/lib/useProfile";
import { canReplay, primeVoices, replayLastSpeech, say, stopSpeaking, subscribeSpeechStatus, unlockAudio } from "@/lib/speak";
import { SPEECH_PROMPTS } from "@/lib/speech-clip-texts";

const INITIAL_PHRASE_COUNT = 24;
const MAX_RECENT = 30;
const CATEGORY_IMAGES = {
  food: IMAGES.smile,
  hygiene: IMAGES.face,
  health: IMAGES.face,
  rest: IMAGES.audience,
  movement: IMAGES.head,
  family: IMAGES.audience,
  emergency: IMAGES.emergency,
  emotions: IMAGES.smile,
  activities: IMAGES.phone,
  home: IMAGES.keyboard,
  visits: IMAGES.phone,
  other: IMAGES.keyboard,
};

function readStoredIds(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(value) || value.some((id) => typeof id !== "string")) {
      return { ids: [], error: "بيانات المفضلة أو الجمل الأخيرة غير صالحة؛ ابدأ قائمة جديدة." };
    }
    return { ids: value, error: "" };
  } catch {
    return { ids: [], error: "تعذّرت قراءة المفضلة أو الجمل الأخيرة من هذا الجهاز." };
  }
}

function writeStoredIds(key, ids) {
  localStorage.setItem(key, JSON.stringify(ids));
}

export const Route = createFileRoute("/_authed/communicate")({
  head: () => ({ meta: [{ title: "EyeMove — التواصل" }] }),
  component: CommunicatePage,
});

function CommunicatePage() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { items, isLoading, create, update } = useOwned("Phrase", { seed: PHRASE_SEED });
  const [sentence, setSentence] = useState("");
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [phraseView, setPhraseView] = useState("all");
  const [visibleCount, setVisibleCount] = useState(INITIAL_PHRASE_COUNT);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [recentIds, setRecentIds] = useState([]);
  const [storageMessage, setStorageMessage] = useState("");
  const [speechMessage, setSpeechMessage] = useState("");
  const [hasLastSpeech, setHasLastSpeech] = useState(false);

  const rate = profile?.voice_rate ?? 0.9;
  const volume = profile?.voice_volume ?? 1;
  const voiceGender = profile?.voice_gender ?? "auto";
  const favoriteKey = `eyemove.phrase-favorites.${user?.id || "guest"}`;
  const recentKey = `eyemove.phrase-recents.${user?.id || "guest"}`;

  useEffect(() => {
    const favorites = readStoredIds(favoriteKey);
    const recents = readStoredIds(recentKey);
    setFavoriteIds(favorites.ids);
    setRecentIds(recents.ids);
    setStorageMessage(favorites.error || recents.error);
  }, [favoriteKey, recentKey]);

  useEffect(() => {
    primeVoices();
    const unsubscribe = subscribeSpeechStatus((state) => {
      if (state.message) setSpeechMessage(state.message);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    setVisibleCount(INITIAL_PHRASE_COUNT);
  }, [search, categoryId, phraseView]);

  const phrases = useMemo(() => {
    const byText = new Map(PHRASE_LIBRARY.map((phrase) => [phrase.text, phrase]));
    items.forEach((phrase) => {
      if (!phrase.text || byText.has(phrase.text)) return;
      byText.set(phrase.text, {
        ...phrase,
        categoryLabel: phrase.category === "medical" ? "الصحة" : phrase.category === "custom" ? "جملة مخصصة" : "جملة محفوظة",
        icon: phrase.category === "medical" ? "🩺" : "💬",
        source: "user",
      });
    });
    return [...byText.values()];
  }, [items]);

  const phraseById = useMemo(() => new Map(phrases.map((phrase) => [phrase.id, phrase])), [phrases]);

  const visiblePhrases = useMemo(() => {
    let result = phrases;
    if (phraseView === "favorites") result = favoriteIds.map((id) => phraseById.get(id)).filter(Boolean);
    if (phraseView === "recent") result = recentIds.map((id) => phraseById.get(id)).filter(Boolean);
    if (categoryId !== "all") result = result.filter((phrase) => phrase.category === categoryId);
    const query = search.trim().toLocaleLowerCase("ar");
    if (query) result = result.filter((phrase) => phrase.text.toLocaleLowerCase("ar").includes(query));
    return result;
  }, [categoryId, favoriteIds, phraseById, phraseView, phrases, recentIds, search]);

  const speakText = async (text) => {
    if (!text.trim()) {
      setSpeechMessage("اكتب أو اختر جملة أولًا.");
      return;
    }
    setSpeechMessage("جارٍ تجهيز النطق...");
    const result = await say(text, { rate, volume, voiceGender });
    setHasLastSpeech(canReplay());
    setSpeechMessage(result.message);
  };

  const replaySpeech = async () => {
    const result = await replayLastSpeech();
    setSpeechMessage(result.message);
  };

  const updateFavorites = (next) => {
    setFavoriteIds(next);
    try {
      writeStoredIds(favoriteKey, next);
      setStorageMessage("");
    } catch {
      setStorageMessage("تعذّر حفظ المفضلة على هذا الجهاز.");
    }
  };

  const toggleFavorite = (phrase) => {
    const next = favoriteIds.includes(phrase.id)
      ? favoriteIds.filter((id) => id !== phrase.id)
      : [phrase.id, ...favoriteIds];
    updateFavorites(next);
  };

  const rememberPhrase = (phraseId) => {
    const next = [phraseId, ...recentIds.filter((id) => id !== phraseId)].slice(0, MAX_RECENT);
    setRecentIds(next);
    try {
      writeStoredIds(recentKey, next);
      setStorageMessage("");
    } catch {
      setStorageMessage("تعذّر حفظ سجل الجمل الأخيرة على هذا الجهاز.");
    }
  };

  const trackUsage = (phrase) => {
    const savedPhrase = items.find((item) => item.id === phrase.id);
    if (!savedPhrase) return;
    update(savedPhrase.id, { use_count: (savedPhrase.use_count || 0) + 1 }).catch(() => {
      setStorageMessage("تعذّر حفظ عدد مرات استخدام الجملة.");
    });
  };

  const selectPhrase = (phrase) => {
    setSentence((current) => (current ? `${current} ${phrase.text}` : phrase.text));
    rememberPhrase(phrase.id);
    trackUsage(phrase);
    void speakText(phrase.text);
  };

  const listenPhrase = (phrase) => {
    rememberPhrase(phrase.id);
    trackUsage(phrase);
    void speakText(phrase.text);
  };

  const saveComposedPhrase = async (text) => {
    const existing = phrases.find((phrase) => phrase.text === text);
    if (existing) {
      if (favoriteIds.includes(existing.id)) {
        setSpeechMessage("الجملة موجودة بالفعل في المفضلة.");
      } else {
        toggleFavorite(existing);
        setSpeechMessage("أُضيفت الجملة إلى المفضلة.");
      }
      return;
    }
    try {
      const phrase = await create({ text, category: "custom", order_index: items.length });
      updateFavorites([phrase.id, ...favoriteIds.filter((id) => id !== phrase.id)]);
      setSpeechMessage("حُفظت الجملة في المفضلة.");
    } catch {
      setSpeechMessage("تعذّر حفظ الجملة. تحقّق من الاتصال ثم حاول مرة أخرى.");
    }
  };

  const useComposedPhrase = (text) => {
    setSentence(text);
    void speakText(text);
  };

  const fontSizeClass = {
    normal: "text-base",
    large: "text-lg",
    xlarge: "text-xl",
  }[profile?.text_scale || "large"];
  const cardSizeClass = profile?.phrase_button_size === "xlarge"
    ? "min-h-32 p-5"
    : profile?.phrase_button_size === "normal"
      ? "min-h-20 p-3"
      : "min-h-28 p-4";

  return (
    <div className="space-y-5">
      <PageHeader title="التواصل بدون كلام" subtitle="اختر جملة باللمس أو بالمؤشر؛ تُنطق بعد تأكيد الاختيار." />

      <div className="tile-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-base font-semibold">مكتبة التواصل</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {PHRASE_LIBRARY.length} جملة عربية موزعة على {PHRASE_CATEGORIES.length} أقسام.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            unlockAudio();
            void speakText(SPEECH_PROMPTS.communicateTest);
          }}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" />
          تفعيل واختبار الصوت
        </button>
      </div>

      {speechMessage && (
        <p role="status" aria-live="polite" className="rounded-2xl border border-border/70 bg-card px-4 py-3 text-sm leading-relaxed">
          {speechMessage}
        </p>
      )}
      {storageMessage && <p role="alert" className="text-sm text-destructive">{storageMessage}</p>}

      <SentenceBar
        text={sentence}
        onSpeak={() => (sentence.trim() ? void speakText(sentence) : void replaySpeech())}
        canReplay={hasLastSpeech}
        onStop={() => {
          stopSpeaking();
          setSpeechMessage("تم إيقاف الصوت.");
        }}
        onClear={() => setSentence("")}
      />

      <PhraseComposer onSpeak={useComposedPhrase} onSave={saveComposedPhrase} />

      <section className="space-y-3" aria-labelledby="phrase-library-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="phrase-library-title" className="flex items-center gap-2 text-base font-semibold">
            <MessageSquare className="h-5 w-5 text-primary" aria-hidden="true" />
            جمل جاهزة
          </h2>
          <button
            type="button"
            onClick={() => setShowKeyboard((value) => !value)}
            className="flex min-h-12 items-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground"
            aria-expanded={showKeyboard}
          >
            <Keyboard className="h-5 w-5" aria-hidden="true" />
            {showKeyboard ? "إخفاء الحروف" : "لوحة الحروف"}
          </button>
        </div>

        <label className="relative block">
          <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث عن جملة..."
            aria-label="ابحث عن جملة"
            className="min-h-14 rounded-2xl ps-12 text-base"
          />
        </label>

        <div className="grid grid-cols-3 gap-2" role="group" aria-label="تصفية الجمل">
          {[
            { id: "all", label: `الكل (${phrases.length})`, icon: null },
            { id: "favorites", label: `المفضلة (${favoriteIds.length})`, icon: Heart },
            { id: "recent", label: "الأخيرة", icon: Clock3 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setPhraseView(id);
                setCategoryId("all");
              }}
              aria-pressed={phraseView === id}
              className={`flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-center text-xs font-semibold sm:gap-2 sm:px-4 sm:text-sm ${phraseView === id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
            >
              {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
              <span>{label}</span>
            </button>
          ))}
        </div>

        {phraseView === "all" && (
          <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3" role="group" aria-label="أقسام الجمل">
            <button
              type="button"
              onClick={() => setCategoryId("all")}
              aria-pressed={categoryId === "all"}
              className="communicate-category-card communicate-category-card--all snap-start"
            >
              <span className="relative z-10 grid h-9 w-9 place-items-center rounded-full bg-white/15 text-2xl" aria-hidden="true">✨</span>
              <span className="relative z-10 text-xs font-semibold">كل الأقسام</span>
              <span className="relative z-10 text-[0.65rem] opacity-75">{phrases.length} جملة</span>
            </button>
            {PHRASE_CATEGORIES.map((category, index) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                aria-pressed={categoryId === category.id}
                className="communicate-category-card group snap-start"
                style={{ "--item-index": Math.min(index, 6) }}
              >
                <Image src={CATEGORY_IMAGES[category.id] || IMAGES.keyboard} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                <span className="communicate-category-card__veil" aria-hidden="true" />
                <span className="relative z-10 grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/20 text-2xl backdrop-blur-sm" aria-hidden="true">{category.icon}</span>
                <span className="relative z-10 flex min-h-8 max-w-full items-center justify-center text-center text-xs font-semibold leading-tight">{category.label}</span>
                <span className="relative z-10 text-[0.65rem] text-white/75">{category.count} جملة</span>
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-3">
            {[0, 1, 2, 3].map((index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-muted" />)}
          </div>
        ) : visiblePhrases.length === 0 ? (
          <p className="rounded-2xl border border-border/70 bg-card px-4 py-6 text-center text-sm text-muted-foreground">
            لا توجد جمل مطابقة لهذا الاختيار.
          </p>
        ) : (
          <>
            <div className="grid gap-3">
              {visiblePhrases.slice(0, visibleCount).map((phrase, index) => {
                const favorite = favoriteIds.includes(phrase.id);
                return (
                  <article
                    key={phrase.id}
                    className={`communicate-phrase-card tile-surface flex items-center gap-2 ${cardSizeClass}`}
                    style={{ "--item-index": Math.min(index, 7) }}
                  >
                    <span className="communicate-phrase-icon grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-border/70 text-3xl" aria-hidden="true">
                      {phrase.icon}
                    </span>
                    <button
                      type="button"
                      onClick={() => selectPhrase(phrase)}
                      className={`min-w-0 flex-1 text-start font-semibold leading-relaxed ${fontSizeClass}`}
                      aria-label={`اختر وانطق: ${phrase.text}`}
                    >
                      {phrase.text}
                      <span className="mt-1 block text-xs font-normal text-muted-foreground">{phrase.categoryLabel}</span>
                    </button>
                    <div className="flex shrink-0 flex-col justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => listenPhrase(phrase)}
                        aria-label={`استمع إلى: ${phrase.text}`}
                        title="استمع إلى الجملة"
                        className="grid min-h-12 min-w-12 place-items-center rounded-xl bg-secondary text-primary"
                      >
                        <Volume2 className="h-6 w-6" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(phrase)}
                        aria-label={favorite ? `إزالة من المفضلة: ${phrase.text}` : `أضف إلى المفضلة: ${phrase.text}`}
                        aria-pressed={favorite}
                        title={favorite ? "إزالة من المفضلة" : "أضف إلى المفضلة"}
                        className="grid min-h-12 min-w-12 place-items-center rounded-xl border border-border bg-card"
                      >
                        <Star className={`h-5 w-5 ${favorite ? "fill-amber-400 text-amber-500" : "text-muted-foreground"}`} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {visibleCount < visiblePhrases.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + INITIAL_PHRASE_COUNT)}
                className="min-h-14 w-full rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold"
              >
                عرض المزيد ({visiblePhrases.length - visibleCount} جملة)
              </button>
            )}
          </>
        )}
      </section>

      {showKeyboard && (
        <section>
          <h2 className="mb-3 text-base font-semibold">لوحة الحروف</h2>
          <LetterKeyboard
            onLetter={(letter) => setSentence((current) => current + letter)}
            onBackspace={() => setSentence((current) => current.slice(0, -1))}
          />
        </section>
      )}

      <p className="rounded-2xl border border-border/60 bg-card/60 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
        لمس الجملة أو تثبيت المؤشر عليها بحركة الرأس يؤكد الاختيار وينطقها فورًا. زر السماعة بجانبها ينطقها فقط دون إضافتها إلى شريط الجملة. «أعد النطق» يكرر الجملة، و«إيقاف» يوقف الصوت.
      </p>
    </div>
  );
}
