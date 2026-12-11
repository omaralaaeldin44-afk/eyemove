// القيم الافتراضية التي تُنشأ لأول مرة لكل مستخدم.

export const DEFAULT_PROFILE = {
  control_mode: "mixed",
  dwell_ms: 2000,
  sensitivity: 1,
  cursor_speed: 1,
  blink_click: false,
  confirm_safety: true,
  invert_x: false,
  voice_rate: 0.9,
  voice_volume: 1,
  voice_gender: "auto",
  phrase_button_size: "large",
  text_scale: "large",
  calibrated: false,
  emergency_message: "محتاج مساعدة حالًا",
};

export const QUICK_PHRASES = [
  "محتاج مساعدة",
  "أنا عطشان",
  "أنا تعبان",
  "أريد الحمام",
  "الجو حر",
  "الجو برد",
  "أريد أن أنام",
  "شكرًا",
  "نعم",
  "لا",
  "أشعر بالوحدة",
  "اتصل بوالدتي",
];

export const MEDICAL_PHRASES = [
  "أشعر بألم",
  "أحتاج دواء",
  "أريد الطبيب",
  "أريد الممرضة",
  "ساعدني في الجلوس",
  "أشعر بالدوار",
  "أريد الماء",
  "أشعر بضيق في التنفس",
];

export const PHRASE_SEED = [
  ...QUICK_PHRASES.map((text) => ({ text, category: "quick" })),
  ...MEDICAL_PHRASES.map((text) => ({ text, category: "medical" })),
];

export const SHORTCUT_SEED = [
  { name: "واتساب", url: "https://wa.me/", icon: "message" },
  { name: "يوتيوب", url: "https://m.youtube.com", icon: "play" },
  { name: "المتصفح", url: "https://www.google.com", icon: "globe" },
  { name: "الهاتف", url: "tel:", icon: "phone" },
  { name: "الرسائل", url: "sms:", icon: "sms" },
];

export const TEXT_SCALE_PX = { normal: "16px", large: "17.5px", xlarge: "19px" };