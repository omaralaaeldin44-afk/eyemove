const GROUPS = [
  {
    id: "produce",
    prompt: "اختر صورة {label}",
    items: [
      ["apple", "التفاحة", "🍎"], ["banana", "الموزة", "🍌"], ["orange", "البرتقالة", "🍊"], ["grapes", "العنب", "🍇"],
      ["strawberry", "الفراولة", "🍓"], ["watermelon", "البطيخ", "🍉"], ["pear", "الكمثرى", "🍐"], ["pineapple", "الأناناس", "🍍"],
      ["mango", "المانجو", "🥭"], ["cherry", "الكرز", "🍒"], ["lemon", "الليمونة", "🍋"], ["peach", "الخوخ", "🍑"],
      ["avocado", "الأفوكادو", "🥑"], ["carrot", "الجزر", "🥕"], ["tomato", "الطماطم", "🍅"], ["cucumber", "الخيار", "🥒"],
      ["broccoli", "البروكلي", "🥦"], ["eggplant", "الباذنجان", "🍆"], ["corn", "الذرة", "🌽"], ["onion", "البصل", "🧅"],
    ],
  },
  {
    id: "food",
    prompt: "أي صورة تمثل {label}؟",
    items: [
      ["bread", "الخبز", "🍞"], ["rice", "الأرز", "🍚"], ["cheese", "الجبن", "🧀"], ["milk", "الحليب", "🥛"],
      ["juice", "العصير", "🧃"], ["tea", "الشاي", "🍵"], ["coffee", "القهوة", "☕"], ["egg", "البيضة", "🥚"],
      ["chicken", "الدجاج", "🍗"], ["fish-meal", "وجبة السمك", "🍛"], ["soup", "الحساء", "🍲"], ["pizza", "البيتزا", "🍕"],
      ["sandwich", "الشطيرة", "🥪"], ["cake", "الكعكة", "🍰"], ["cookie", "البسكويت", "🍪"], ["honey", "العسل", "🍯"],
      ["butter", "الزبدة", "🧈"], ["pasta", "المعكرونة", "🍝"], ["ice-cream", "الآيس كريم", "🍦"], ["water", "الماء", "💧"],
    ],
  },
  {
    id: "animals",
    prompt: "أين صورة {label}؟",
    items: [
      ["cat", "القطة", "🐈"], ["dog", "الكلب", "🐕"], ["rabbit", "الأرنب", "🐇"], ["horse", "الحصان", "🐎"],
      ["cow", "البقرة", "🐄"], ["sheep", "الخروف", "🐑"], ["goat", "الماعز", "🐐"], ["lion", "الأسد", "🦁"],
      ["elephant", "الفيل", "🐘"], ["monkey", "القرد", "🐒"], ["panda", "الباندا", "🐼"], ["tiger", "النمر", "🐅"],
      ["fox", "الثعلب", "🦊"], ["bear", "الدب", "🐻"], ["bird", "العصفور", "🐦"], ["duck", "البطة", "🦆"],
      ["rooster", "الديك", "🐓"], ["parrot", "الببغاء", "🦜"], ["owl", "البومة", "🦉"], ["butterfly", "الفراشة", "🦋"],
    ],
  },
  {
    id: "colors-shapes",
    prompt: "ابحث عن {label}",
    items: [
      ["red-circle", "الدائرة الحمراء", "🔴"], ["blue-circle", "الدائرة الزرقاء", "🔵"], ["yellow-circle", "الدائرة الصفراء", "🟡"],
      ["green-circle", "الدائرة الخضراء", "🟢"], ["purple-circle", "الدائرة البنفسجية", "🟣"], ["orange-circle", "الدائرة البرتقالية", "🟠"],
      ["black-square", "المربع الأسود", "⬛"], ["white-square", "المربع الأبيض", "⬜"], ["red-triangle", "المثلث الأحمر", "🔺"],
      ["blue-diamond", "المعين الأزرق", "🔷"], ["yellow-star", "النجمة الصفراء", "⭐"], ["pink-heart", "القلب الوردي", "💗"],
      ["crescent", "الهلال", "🌙"], ["sun-symbol", "الشمس", "☀️"], ["red-square", "المربع الأحمر", "🟥"],
      ["blue-square", "المربع الأزرق", "🟦"], ["green-square", "المربع الأخضر", "🟩"], ["yellow-square", "المربع الأصفر", "🟨"],
      ["orange-diamond", "المعين البرتقالي", "🔶"], ["brown-square", "المربع البني", "🟫"],
    ],
  },
  {
    id: "home",
    prompt: "أشر إلى صورة {label}",
    items: [
      ["chair", "الكرسي", "🪑"], ["window", "النافذة", "🪟"], ["door", "الباب", "🚪"], ["broom", "المكنسة", "🧹"],
      ["basket", "السلة", "🧺"], ["bucket", "الدلو", "🪣"], ["sponge", "الإسفنجة", "🧽"], ["key", "المفتاح", "🔑"],
      ["lock", "القفل", "🔒"], ["mirror", "المرآة", "🪞"], ["extinguisher", "طفاية الحريق", "🧯"], ["toolbox", "صندوق الأدوات", "🧰"],
      ["ladder", "السلم", "🪜"], ["bathtub", "حوض الاستحمام", "🛁"], ["toilet", "المرحاض", "🚽"], ["shower", "الدش", "🚿"],
      ["toothbrush", "فرشاة الأسنان", "🪥"], ["soap", "الصابون", "🧼"], ["candle", "الشمعة", "🕯️"], ["bed", "السرير", "🛏️"],
    ],
  },
  {
    id: "transport",
    prompt: "ما وسيلة المواصلات التي تراها: {label}؟",
    items: [
      ["car", "السيارة", "🚗"], ["bus", "الحافلة", "🚌"], ["train", "القطار", "🚆"], ["airplane", "الطائرة", "✈️"],
      ["bicycle", "الدراجة", "🚲"], ["motorcycle", "الدراجة النارية", "🏍️"], ["speedboat", "القارب السريع", "🚤"], ["ship", "السفينة", "🚢"],
      ["truck", "الشاحنة", "🚚"], ["taxi", "سيارة الأجرة", "🚕"], ["ambulance", "سيارة الإسعاف", "🚑"], ["police-car", "سيارة الشرطة", "🚓"],
      ["fire-engine", "سيارة الإطفاء", "🚒"], ["tractor", "الجرار", "🚜"], ["subway", "قطار المترو", "🚇"], ["scooter", "السكوتر", "🛴"],
      ["rocket", "الصاروخ", "🚀"], ["helicopter", "المروحية", "🚁"], ["cable-car", "التلفريك", "🚡"], ["canoe", "الزورق", "🛶"],
    ],
  },
  {
    id: "clothes",
    prompt: "أين قطعة الملابس: {label}؟",
    items: [
      ["shirt", "القميص", "👕"], ["trousers", "البنطال", "👖"], ["dress", "الفستان", "👗"], ["coat", "المعطف", "🧥"],
      ["shoe", "الحذاء", "👞"], ["sneaker", "الحذاء الرياضي", "👟"], ["sock", "الجورب", "🧦"], ["top-hat", "القبعة", "🎩"],
      ["cap", "القبعة الرياضية", "🧢"], ["scarf", "الوشاح", "🧣"], ["gloves", "القفازات", "🧤"], ["handbag", "حقيبة اليد", "👜"],
      ["backpack", "حقيبة الظهر", "🎒"], ["sunglasses", "النظارة الشمسية", "🕶️"], ["crown", "التاج", "👑"], ["ring", "الخاتم", "💍"],
      ["tie", "ربطة العنق", "👔"], ["boot", "الحذاء الطويل", "👢"], ["kimono", "الكيمونو", "👘"], ["purse", "المحفظة", "👛"],
    ],
  },
  {
    id: "nature",
    prompt: "اختر من الطبيعة: {label}",
    items: [
      ["oak", "الشجرة الكبيرة", "🌳"], ["tulip", "زهرة التوليب", "🌷"], ["rose", "الوردة", "🌹"], ["leaf", "الورقة الخضراء", "🍃"],
      ["cactus", "الصبار", "🌵"], ["mountain", "الجبل", "⛰️"], ["volcano", "البركان", "🌋"], ["cloud", "السحابة", "☁️"],
      ["rain", "المطر", "🌧️"], ["snowflake", "ندفة الثلج", "❄️"], ["lightning", "البرق", "⚡"], ["rainbow", "قوس قزح", "🌈"],
      ["wave", "موجة البحر", "🌊"], ["seashell", "صدفة البحر", "🐚"], ["fire", "النار", "🔥"], ["seedling", "النبتة الصغيرة", "🌱"],
      ["sunflower", "عباد الشمس", "🌻"], ["desert", "الصحراء", "🏜️"], ["pine-tree", "شجرة الصنوبر", "🌲"], ["island", "الجزيرة", "🏝️"],
    ],
  },
  {
    id: "numbers-letters",
    prompt: "اختر الرمز {label}",
    items: [
      ["number-one", "الرقم واحد", "١"], ["number-two", "الرقم اثنين", "٢"], ["number-three", "الرقم ثلاثة", "٣"], ["number-four", "الرقم أربعة", "٤"],
      ["number-five", "الرقم خمسة", "٥"], ["number-six", "الرقم ستة", "٦"], ["number-seven", "الرقم سبعة", "٧"], ["number-eight", "الرقم ثمانية", "٨"],
      ["number-nine", "الرقم تسعة", "٩"], ["number-zero", "الرقم صفر", "٠"], ["letter-alif", "حرف الألف", "أ"], ["letter-ba", "حرف الباء", "ب"],
      ["letter-ta", "حرف التاء", "ت"], ["letter-tha", "حرف الثاء", "ث"], ["letter-jeem", "حرف الجيم", "ج"], ["letter-ha", "حرف الحاء", "ح"],
      ["letter-kha", "حرف الخاء", "خ"], ["letter-dal", "حرف الدال", "د"], ["letter-ra", "حرف الراء", "ر"], ["letter-seen", "حرف السين", "س"],
    ],
  },
  {
    id: "everyday",
    prompt: "أين الشيء اليومي: {label}؟",
    items: [
      ["mobile", "الهاتف", "📱"], ["laptop", "الحاسوب المحمول", "💻"], ["book", "الكتاب", "📕"], ["pen", "القلم", "🖊️"],
      ["clock", "الساعة", "🕒"], ["camera", "الكاميرا", "📷"], ["television", "التلفاز", "📺"], ["headphones", "سماعات الرأس", "🎧"],
      ["umbrella", "المظلة", "☂️"], ["glasses", "النظارة", "👓"], ["wallet", "حافظة النقود", "👝"], ["envelope", "الظرف", "✉️"],
      ["calendar", "التقويم", "📅"], ["scissors", "المقص", "✂️"], ["pencil", "قلم الرصاص", "✏️"], ["newspaper", "الجريدة", "📰"],
      ["light-bulb", "المصباح", "💡"], ["battery", "البطارية", "🔋"], ["alarm-clock", "المنبه", "⏰"], ["gift", "الهدية", "🎁"],
    ],
  },
];

export const IMAGE_QUESTION_BANK = GROUPS.flatMap((group) => group.items.map(([id, label, visual]) => ({
  id: `${group.id}-${id}`,
  category: group.id,
  label,
  visual,
})));

export const IMAGE_QUESTION_COUNTS = [10, 20, 30, 50, 100, "all"];

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function getDistractors(answer, difficulty) {
  const sameCategory = IMAGE_QUESTION_BANK.filter((item) => item.category === answer.category && item.id !== answer.id);
  const otherCategories = IMAGE_QUESTION_BANK.filter((item) => item.category !== answer.category);
  if (difficulty === "advanced") return shuffle(sameCategory).slice(0, 3);
  if (difficulty === "medium") {
    return [
      ...shuffle(sameCategory).slice(0, 2),
      ...shuffle(otherCategories).slice(0, 1),
    ];
  }
  return shuffle(otherCategories).slice(0, 3);
}

export function createImageQuestionRound({ difficulty = "easy", count = 10 } = {}) {
  const requested = count === "all" ? IMAGE_QUESTION_BANK.length : Number(count);
  const questionCount = Math.max(1, Math.min(IMAGE_QUESTION_BANK.length, Number.isFinite(requested) ? requested : 10));
  return shuffle(IMAGE_QUESTION_BANK).slice(0, questionCount).map((answer) => ({
    id: answer.id,
    category: answer.category,
    answer: answer.visual,
    answerLabel: answer.label,
    prompt: GROUPS.find((group) => group.id === answer.category).prompt.replace("{label}", answer.label),
    options: shuffle([answer, ...getDistractors(answer, difficulty)]).map((item) => item.visual),
  }));
}
