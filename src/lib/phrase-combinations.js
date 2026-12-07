// أجزاء الجمل في أداة "كوّن جملة". كل جملة ممكنة منها لها ملف صوت عربي مسجّل مسبقًا.
export const COMBINATIONS = {
  أريد: [
    { action: "أن أشرب", endings: ["الماء", "العصير", "الحليب"] },
    { action: "أن أذهب إلى", endings: ["الحمام", "الحديقة", "السرير"] },
    { action: "أن آكل", endings: ["وجبة", "الخبز", "الفاكهة"] },
    { action: "أن أتصل بـ", endings: ["أمي", "أبي", "أسرتي"] },
    { action: "أن أرتاح", endings: ["قليلًا", "الآن", "بعد قليل"] },
  ],
  أحتاج: [
    { action: "إلى", endings: ["مساعدة", "طبيب", "دواء", "ماء"] },
    { action: "أن أشرب", endings: ["ماء", "الماء الآن", "العصير"] },
    { action: "أن أذهب إلى", endings: ["الحمام", "الطبيب", "السرير"] },
    { action: "إلى شخص", endings: ["يبقى بجانبي", "يساعدني", "يتصل بأسرتي"] },
  ],
  أشعر: [
    { action: "بألم في", endings: ["رأسي", "بطني", "ظهري", "صدري"] },
    { action: "بالبرد", endings: ["الآن", "اليوم", "منذ الصباح"] },
    { action: "بالحر", endings: ["الآن", "اليوم", "منذ الصباح"] },
    { action: "بالتعب", endings: ["الآن", "اليوم", "منذ الصباح"] },
    { action: "بالقلق", endings: ["الآن", "اليوم", "منذ الصباح"] },
    { action: "بالعطش", endings: ["الآن", "اليوم", "منذ الصباح"] },
  ],
};

export function composeSentence(starter, action, ending) {
  return `${starter} ${action} ${ending}.`;
}

export function allComposedSentences() {
  return Object.entries(COMBINATIONS).flatMap(([starter, actions]) =>
    actions.flatMap(({ action, endings }) => endings.map((ending) => composeSentence(starter, action, ending))),
  );
}
