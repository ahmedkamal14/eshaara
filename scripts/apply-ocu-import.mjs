#!/usr/bin/env node
/**
 * Import the Old Cairo Deaf Unit sign material.
 *
 * Source: https://oldcairodeafunit.github.io/ — the teaching site of the Deaf unit in Old Cairo,
 * Egyptian Sign Language fingerspelling and vocabulary GIFs (letters, family, clothing).
 * Frames are extracted from the published GIFs by scripts/fetch-ocu-media.py; this script only
 * copies those frames in and records the provenance in the data files.
 *
 * Usage: node scripts/apply-ocu-import.mjs [framesDir]   (default: /tmp/ocu/frames)
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const FRAMES = process.argv[2] || "/tmp/ocu/frames";
const SITE = "https://oldcairodeafunit.github.io/";
const SOURCE_KEY = "ocu";
const VERIFIED_AT = "2026-12-09";
const CREDIT = "وحدة الصم في مصر القديمة — oldcairodeafunit.github.io";
const VERIFIED_BY = "وحدة الصم في مصر القديمة (Old Cairo Deaf Unit) — مادة تعليمية مصرية بلغة الإشارة المصرية منشورة على موقع الوحدة";
const LICENSE_NOTE =
  "الموقع مفتوح للاطلاع والاستخدام التعليمي، ومفيش ترخيص مكتوب منشور عليه. الاستخدام هنا في تطبيق شخصي بقرار صاحب التطبيق.";
const DATASET = "Old Cairo Deaf Unit — Egyptian Sign Language fingerspelling and vocabulary GIFs";

/** gif basename (folder__name) → dictionary id */
const MAP = {
  // letters
  "letters__ا": "sign-alif",
  "letters__ب": "sign-ba",
  "letters__ت": "sign-ta",
  "letters__ث": "sign-tha",
  "letters__ج": "sign-jeem",
  "letters__ح": "sign-haa",
  "letters__خ": "sign-kha",
  "letters__د": "sign-dal",
  "letters__ذ": "sign-dhal",
  "letters__ر": "sign-ra",
  "letters__ز": "sign-zay",
  "letters__س": "sign-seen",
  "letters__ش": "sign-sheen",
  "letters__ص": "sign-sawd",
  "letters__ض": "sign-dad",
  "letters__ط": "sign-taa",
  "letters__ظ": "sign-dhaa",
  "letters__ع": "sign-ain",
  "letters__غ": "sign-ghain",
  "letters__ف": "sign-fa",
  "letters__ق": "sign-qaf",
  "letters__ك": "sign-kaf",
  "letters__ل": "sign-lam",
  "letters__م": "sign-meem",
  "letters__ن": "sign-noon",
  "letters__ه": "sign-ha",
  "letters__و": "sign-waw",
  "letters__ي": "sign-ya",
  "letters__ء": "sign-hamza",
  // family
  "family_vocab__father_cropped": "sign-father",
  "family_vocab__mother_cropped": "sign-mother",
  "family_vocab__brother_cropped": "sign-brother",
  "family_vocab__sister_cropped": "sign-sister",
  "family_vocab__family_cropped": "sign-family",
  "family_vocab__son_cropped": "sign-son",
  "family_vocab__daughter_cropped": "sign-daughter",
  "family_vocab__friend_cropped": "sign-friend",
  "family_vocab__grandmother_cropped": "sign-grandma",
  "family_vocab__grandfather_cropped": "sign-grandpa",
  "family_vocab__husband_cropped": "sign-husband",
  "family_vocab__wife_cropped": "sign-wife",
  "family_vocab__parents_cropped": "sign-parents",
  "family_vocab__relatives_cropped": "sign-relatives",
  "family_vocab__neighbors_cropped": "sign-neighbors",
  "family_vocab__twins_cropped": "sign-twins",
  "family_vocab__boy_cropped": "sign-boy",
  "family_vocab__baby_cropped": "sign-baby",
  "family_vocab__groom_cropped": "sign-groom",
  "family_vocab__bride_cropped": "sign-bride",
  "family_vocab__children_cropped": "sign-children",
  // clothing
  "clothing_vocab__clothing": "sign-clothes",
  "clothing_vocab__shirt": "sign-shirt",
  "clothing_vocab__t-shirt": "sign-tshirt",
  "clothing_vocab__pants": "sign-pants",
  "clothing_vocab__dress": "sign-dress",
  "clothing_vocab__skirt": "sign-skirt",
  "clothing_vocab__galabiyya": "sign-galabiyya",
  "clothing_vocab__coat": "sign-coat",
  "clothing_vocab__jacket": "sign-jacket",
  "clothing_vocab__pullover": "sign-pullover",
  "clothing_vocab__suit": "sign-suit",
  "clothing_vocab__tie": "sign-tie",
  "clothing_vocab__belt": "sign-belt",
  "clothing_vocab__hat": "sign-hat",
  "clothing_vocab__headscarf": "sign-headscarf",
  "clothing_vocab__scarf": "sign-scarf",
  "clothing_vocab__shawl": "sign-shawl",
  "clothing_vocab__gloves": "sign-gloves",
  "clothing_vocab__socks": "sign-socks",
  "clothing_vocab__shoes": "sign-shoes",
  "clothing_vocab__sandals": "sign-sandals",
  "clothing_vocab__flipflops": "sign-flipflops",
  "clothing_vocab__shorts": "sign-shorts",
  "clothing_vocab__swimsuit": "sign-swimsuit",
  "clothing_vocab__underwear": "sign-underwear",
  "clothing_vocab__blouse": "sign-blouse",
  "clothing_vocab__apron": "sign-apron",
};

/** New dictionary entries. Only words that belong to a topic the app already teaches. */
const NEW_ENTRIES = [
  // ---- letters (complete the 29-letter alphabet) ----
  { id: "sign-hamza", word: "همزة", category: "alphabet", aliases: ["ء", "الهمزة"],
    meaning: "حرف الهمزة، أول حرف في ترتيب الأبجدية، وبيتكتب لوحده أو على حرف تاني.",
    usage: "في تهجئة اسم «آمنة»، أول حرف همزة على ألف.", related: ["sign-alif"] },
  { id: "sign-kha", word: "خاء", category: "alphabet", aliases: ["خ", "الخاء"],
    meaning: "الحرف السابع في الأبجدية العربية، وصوته من أقصى الحلق.",
    usage: "في تهجئة اسم «خالد»، أول حرف خاء.", related: ["sign-haa", "sign-jeem"] },
  { id: "sign-dal", word: "دال", category: "alphabet", aliases: ["د", "الدال"],
    meaning: "الحرف الثامن في الأبجدية العربية.",
    usage: "في تهجئة اسم «داليا»، أول حرف دال.", related: ["sign-dhal", "sign-ta"] },
  { id: "sign-dhal", word: "ذال", category: "alphabet", aliases: ["ذ", "الذال"],
    meaning: "الحرف التاسع في الأبجدية العربية، زي الثاء بس بصوت أغلظ.",
    usage: "في تهجئة كلمة «ذكرى»، أول حرف ذال.", related: ["sign-dal", "sign-tha"] },
  { id: "sign-ra", word: "راء", category: "alphabet", aliases: ["ر", "الراء"],
    meaning: "الحرف العاشر في الأبجدية العربية، وبيتكرر كتير في الأسماء المصرية.",
    usage: "في تهجئة اسم «رمضان»، أول حرف راء.", related: ["sign-zay"] },
  { id: "sign-zay", word: "زاي", category: "alphabet", aliases: ["ز", "الزاي"],
    meaning: "الحرف الحادي عشر في الأبجدية العربية.",
    usage: "في تهجئة اسم «زياد»، أول حرف زاي.", related: ["sign-ra", "sign-seen"] },
  { id: "sign-sawd", word: "صاد", category: "alphabet", aliases: ["ص", "الصاد"],
    meaning: "الحرف الرابع عشر في الأبجدية العربية، وبيتنطق مفخّم.",
    usage: "في تهجئة اسم «صفاء»، أول حرف صاد.", related: ["sign-seen", "sign-dad"] },
  { id: "sign-dad", word: "ضاد", category: "alphabet", aliases: ["ض", "الضاد"],
    meaning: "الحرف الخمستاشر في الأبجدية العربية، والحرف اللي بيميّز العربية عن غيرها.",
    usage: "في تهجئة اسم «ضحى»، أول حرف ضاد.", related: ["sign-sawd", "sign-taa"] },
  { id: "sign-taa", word: "طاء", category: "alphabet", aliases: ["ط", "الطاء"],
    meaning: "الحرف الستاشر في الأبجدية العربية، وهو تاء مفخّمة.",
    usage: "في تهجئة اسم «طارق»، أول حرف طاء.", related: ["sign-ta", "sign-dad"] },
  { id: "sign-dhaa", word: "ظاء", category: "alphabet", aliases: ["ظ", "الظاء"],
    meaning: "الحرف السبعتاشر في الأبجدية العربية، وهو ذال مفخّمة.",
    usage: "في تهجئة كلمة «ظريف»، أول حرف ظاء.", related: ["sign-dhal", "sign-taa"] },
  { id: "sign-ain", word: "عين", category: "alphabet", aliases: ["ع", "العين"],
    meaning: "الحرف التمنتاشر في الأبجدية العربية، وصوته من وسط الحلق.",
    usage: "في تهجئة اسم «عمرو»، أول حرف عين.", related: ["sign-ghain", "sign-haa"] },
  { id: "sign-ghain", word: "غين", category: "alphabet", aliases: ["غ", "الغين"],
    meaning: "الحرف التسعتاشر في الأبجدية العربية.",
    usage: "في تهجئة اسم «غادة»، أول حرف غين.", related: ["sign-ain", "sign-fa"] },
  { id: "sign-fa", word: "فاء", category: "alphabet", aliases: ["ف", "الفاء"],
    meaning: "الحرف العشرين في الأبجدية العربية.",
    usage: "في تهجئة اسم «فاطمة»، أول حرف فاء.", related: ["sign-ghain", "sign-qaf"] },
  { id: "sign-qaf", word: "قاف", category: "alphabet", aliases: ["ق", "القاف"],
    meaning: "الحرف الحادي والعشرين في الأبجدية العربية.",
    usage: "في تهجئة كلمة «قمر»، أول حرف قاف.", related: ["sign-fa", "sign-kaf"] },
  { id: "sign-kaf", word: "كاف", category: "alphabet", aliases: ["ك", "الكاف"],
    meaning: "الحرف التاني والعشرين في الأبجدية العربية.",
    usage: "في تهجئة اسم «كريم»، أول حرف كاف.", related: ["sign-qaf", "sign-lam"] },
  { id: "sign-lam", word: "لام", category: "alphabet", aliases: ["ل", "اللام"],
    meaning: "الحرف التالت والعشرين في الأبجدية العربية.",
    usage: "في تهجئة اسم «ليلى»، أول حرف لام.", related: ["sign-kaf", "sign-meem"] },
  { id: "sign-ha", word: "هاء", category: "alphabet", aliases: ["ه", "الهاء"],
    meaning: "الحرف السادس والعشرين في الأبجدية العربية، وبييجي كتير في آخر الكلمات.",
    usage: "في تهجئة اسم «هدى»، أول حرف هاء.", related: ["sign-haa", "sign-waw"] },
  { id: "sign-waw", word: "واو", category: "alphabet", aliases: ["و", "الواو"],
    meaning: "الحرف السابع والعشرين في الأبجدية العربية، وبيستخدم كحرف عطف كمان.",
    usage: "في تهجئة اسم «وليد»، أول حرف واو.", related: ["sign-ha", "sign-ya"] },
  { id: "sign-ya", word: "ياء", category: "alphabet", aliases: ["ي", "الياء"],
    meaning: "آخر حرف في الأبجدية العربية.",
    usage: "في تهجئة اسم «ياسمين»، أول حرف ياء.", related: ["sign-waw", "sign-alif"] },
  // ---- family ----
  { id: "sign-grandpa", word: "جد", category: "family", aliases: ["جدي", "الجد"],
    meaning: "أبو الأب أو أبو الأم.",
    usage: "«جدي بيحكي حكايات زمان».", related: ["sign-grandma", "sign-family"] },
  { id: "sign-husband", word: "جوز", category: "family", aliases: ["زوج", "جوزي"],
    meaning: "الراجل المتجوز.",
    usage: "«جوزها دكتور».", related: ["sign-wife", "sign-family"] },
  { id: "sign-wife", word: "مرات", category: "family", aliases: ["زوجة", "مراتي"],
    meaning: "الست المتجوزة.",
    usage: "«مراته بتشتغل مدرّسة».", related: ["sign-husband", "sign-family"] },
  { id: "sign-parents", word: "والدين", category: "family", aliases: ["الأب والأم", "أهله"],
    meaning: "الأب والأم مع بعض.",
    usage: "«والدينه ساكنين في الزقازيق».", related: ["sign-father", "sign-mother"] },
  { id: "sign-relatives", word: "قرايب", category: "family", aliases: ["أقارب", "قرابة"],
    meaning: "الناس اللي بينك وبينهم نسب من العيلة الكبيرة.",
    usage: "«قرايبه جم يسلّموا عليه».", related: ["sign-family", "sign-neighbors"] },
  { id: "sign-neighbors", word: "جيران", category: "family", aliases: ["جار", "الجيران"],
    meaning: "الناس اللي ساكنين جنبك.",
    usage: "«جيرانه بيساعدوه في الشغل».", related: ["sign-home", "sign-relatives"] },
  { id: "sign-twins", word: "توأم", category: "family", aliases: ["التوأم"],
    meaning: "اتنين اتولدوا في نفس الولادة.",
    usage: "«عندها توأم ولد وبنت».", related: ["sign-children", "sign-baby"] },
  { id: "sign-boy", word: "ولد", category: "family", aliases: ["طفل", "الولد"],
    meaning: "الطفل الذكر.",
    usage: "«الولد بيروح المدرسة كل يوم».", related: ["sign-daughter", "sign-children"] },
  { id: "sign-baby", word: "بيبي", category: "family", aliases: ["رضيع", "طفل صغير"],
    meaning: "الطفل اللي لسه مولود.",
    usage: "«البيبي بينام كتير في الأول».", related: ["sign-children", "sign-boy"] },
  { id: "sign-groom", word: "عريس", category: "family", aliases: ["العريس"],
    meaning: "الراجل في يوم فرحه.",
    usage: "«العريس لابس بدلة».", related: ["sign-bride", "sign-suit"] },
  { id: "sign-bride", word: "عروسة", category: "family", aliases: ["العروسة"],
    meaning: "الست في يوم فرحها.",
    usage: "«العروسة لابسة فستان أبيض».", related: ["sign-groom", "sign-dress"] },
  { id: "sign-children", word: "أطفال", category: "family", aliases: ["عيال", "ولاد"],
    meaning: "الولاد الصغيرين.",
    usage: "«الأطفال بيلعبوا في الشارع».", related: ["sign-boy", "sign-baby"] },
  // ---- clothing ----
  { id: "sign-clothes", word: "هدوم", category: "clothing", aliases: ["ملابس", "لبس"],
    meaning: "أي حاجة بتتلبس على الجسم.",
    usage: "«لازم أشتري هدوم للشتا».", related: ["sign-shirt", "sign-pants"] },
  { id: "sign-shirt", word: "قميص", category: "clothing", aliases: ["القميص"],
    meaning: "لبس بأكمام بيتلبس على النص العلوي، وبيبقى بقبة وأزرار.",
    usage: "«لبست قميص أبيض في الشغل».", related: ["sign-tshirt", "sign-blouse"] },
  { id: "sign-tshirt", word: "تي شيرت", category: "clothing", aliases: ["تيشرت"],
    meaning: "قميص قطني بأكمام قصيرة ومن غير قبة.",
    usage: "«التي شيرت ده مريح في الصيف».", related: ["sign-shirt"] },
  { id: "sign-pants", word: "بنطلون", category: "clothing", aliases: ["سروال"],
    meaning: "لبس بيغطي الرجلين كل واحدة لوحدها.",
    usage: "«البنطلون ده طويل عليّ».", related: ["sign-skirt", "sign-shorts"] },
  { id: "sign-dress", word: "فستان", category: "clothing", aliases: ["الفستان"],
    meaning: "لبس واحد بيغطي الجسم كله لحد الرجلين.",
    usage: "«فستانها لونه أحمر».", related: ["sign-bride", "sign-skirt"] },
  { id: "sign-skirt", word: "جيبة", category: "clothing", aliases: ["جيبه", "الجيبة"],
    meaning: "لبس بيغطي الجزء السفلي من الجسم بس.",
    usage: "«الجيبة دي قصيرة شوية».", related: ["sign-pants", "sign-dress"] },
  { id: "sign-galabiyya", word: "جلابية", category: "clothing", aliases: ["الجلابية"],
    meaning: "لبس مصري واسع بطول الجسم، بيتلبس في البيت أو في الريف.",
    usage: "«جدي بيلبس جلابية في البيت».", related: ["sign-clothes", "sign-dress"] },
  { id: "sign-coat", word: "بالطو", category: "clothing", aliases: ["معطف"],
    meaning: "لبس تقيل بيتلبس برّه في الشتا.",
    usage: "«الشتا برّه، خد البالطو معاك».", related: ["sign-jacket"] },
  { id: "sign-jacket", word: "جاكيت", category: "clothing", aliases: ["جاكت"],
    meaning: "لبس خفيف بأكمام وسحاب، بيتلبس فوق الهدوم.",
    usage: "«الجاكيت ده دفا».", related: ["sign-coat", "sign-pullover"] },
  { id: "sign-pullover", word: "بلوفر", category: "clothing", aliases: ["سويتر", "بلوفر صوف"],
    meaning: "لبس صوف بيتلبس من فوق الراس.",
    usage: "«البلوفر ده صوف تقيل».", related: ["sign-jacket", "sign-coat"] },
  { id: "sign-suit", word: "بدلة", category: "clothing", aliases: ["البدلة"],
    meaning: "جاكيت وبنطلون من نفس القماش، للشغل والمناسبات.",
    usage: "«لبس بدلة في الفرح».", related: ["sign-tie", "sign-groom"] },
  { id: "sign-tie", word: "كرافتة", category: "clothing", aliases: ["ربطة عنق"],
    meaning: "شريط بيتلف حوالين الرقبة مع القميص.",
    usage: "«الكرافتة دي حرير».", related: ["sign-suit", "sign-shirt"] },
  { id: "sign-belt", word: "حزام", category: "clothing", aliases: ["زمام"],
    meaning: "شريط بيتلف على الوسط بيمسك البنطلون.",
    usage: "«الحزام ده جلد».", related: ["sign-pants"] },
  { id: "sign-hat", word: "طاقية", category: "clothing", aliases: ["كاب", "قبعة"],
    meaning: "حاجة بتتلبس على الدماغ.",
    usage: "«لبس طاقية في الشمس».", related: ["sign-headscarf"] },
  { id: "sign-headscarf", word: "طرحة", category: "clothing", aliases: ["حجاب", "ايشارب"],
    meaning: "قماش بيتلف على الراس والشعر.",
    usage: "«الطرحة دي قطن».", related: ["sign-hat", "sign-scarf"] },
  { id: "sign-scarf", word: "سكارف", category: "clothing", aliases: ["ايشارب"],
    meaning: "قماش طويل بيتلف على الرقبة.",
    usage: "«السكارف ده بيدفّي الرقبة».", related: ["sign-headscarf", "sign-shawl"] },
  { id: "sign-shawl", word: "شال", category: "clothing", aliases: ["الشال"],
    meaning: "قماش واسع بيتغطى بيه الكتاف.",
    usage: "«شال صوف على الكتاف».", related: ["sign-scarf"] },
  { id: "sign-gloves", word: "جوانتي", category: "clothing", aliases: ["قفاز", "جوانتيات"],
    meaning: "لبس للإيدين.",
    usage: "«جوانتي صوف في الشتا».", related: ["sign-socks", "sign-coat"] },
  { id: "sign-socks", word: "شراب", category: "clothing", aliases: ["جوارب", "شرابات"],
    meaning: "لبس للرجلين بيتلبس جوه الجزمة.",
    usage: "«شراب قطن أبيض».", related: ["sign-shoes"] },
  { id: "sign-shoes", word: "جزمة", category: "clothing", aliases: ["حذاء", "جزم"],
    meaning: "لبس للرجلين بيتلبس برّه البيت.",
    usage: "«الجزمة دي جديدة».", related: ["sign-sandals", "sign-socks"] },
  { id: "sign-sandals", word: "صندل", category: "clothing", aliases: ["صندل مفتوح"],
    meaning: "جزمة مفتوحة بسيور، للصيف.",
    usage: "«الصندل ده للصيف».", related: ["sign-shoes", "sign-flipflops"] },
  { id: "sign-flipflops", word: "شبشب", category: "clothing", aliases: ["شبشب أصبع"],
    meaning: "صندل بسيور بين الأصابع، للبيت أو البحر.",
    usage: "«الشبشب ده مريح».", related: ["sign-sandals"] },
  { id: "sign-shorts", word: "شورت", category: "clothing", aliases: ["بنطلون قصير"],
    meaning: "بنطلون قصير لحد الركبة.",
    usage: "«لبس شورت في البحر».", related: ["sign-pants", "sign-swimsuit"] },
  { id: "sign-swimsuit", word: "مايوه", category: "clothing", aliases: ["لبس بحر"],
    meaning: "لبس مخصوص للسباحة.",
    usage: "«المايوه ده جديد».", related: ["sign-shorts"] },
  { id: "sign-underwear", word: "لبس داخلي", category: "clothing", aliases: ["ملابس داخلية"],
    meaning: "اللبس اللي بيتلبس تحت الهدوم.",
    usage: "«غيّر اللبس الداخلي».", related: ["sign-clothes"] },
  { id: "sign-blouse", word: "بلوزة", category: "clothing", aliases: ["بلوزه"],
    meaning: "قميص نسائي خفيف.",
    usage: "«البلوزة دي حرير».", related: ["sign-shirt"] },
  { id: "sign-apron", word: "مريلة", category: "clothing", aliases: ["مريلة المطبخ", "أبرون"],
    meaning: "لبس بيتلف على الجسم بيحمي الهدوم وقت الشغل.",
    usage: "«لبس مريلة قبل ما يطبخ».", related: ["sign-clothes", "sign-kitchen"] },
];

const ALPHABET_ORDER = [
  "sign-hamza", "sign-alif", "sign-ba", "sign-ta", "sign-tha", "sign-jeem", "sign-haa", "sign-kha",
  "sign-dal", "sign-dhal", "sign-ra", "sign-zay", "sign-seen", "sign-sheen", "sign-sawd", "sign-dad",
  "sign-taa", "sign-dhaa", "sign-ain", "sign-ghain", "sign-fa", "sign-qaf", "sign-kaf", "sign-lam",
  "sign-meem", "sign-noon", "sign-ha", "sign-waw", "sign-ya",
];

const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const write = (p, v) => fs.writeFileSync(path.join(ROOT, p), JSON.stringify(v, null, 2) + "\n");

const dictionary = read("data/dictionary.json");
const categories = read("data/categories.json");
const mediaConfig = read("data/media-config.json");

// 1) images
fs.mkdirSync(path.join(ROOT, "public/media/signs"), { recursive: true });
const missing = [];
const placed = [];
for (const [gif, id] of Object.entries(MAP)) {
  const from = path.join(FRAMES, gif + ".jpg");
  if (!fs.existsSync(from)) {
    missing.push(gif);
    continue;
  }
  fs.copyFileSync(from, path.join(ROOT, "public/media/signs", id + ".jpg"));
  placed.push({ id, gif });
}
if (missing.length) {
  console.error("Missing frames:", missing.join(", "));
  process.exit(1);
}

// 2) dictionary: add new entries, keep alphabet in alphabet order
const existingIds = new Set(dictionary.map((e) => e.id));
const added = [];
for (const entry of NEW_ENTRIES) {
  if (existingIds.has(entry.id)) continue;
  dictionary.push({
    id: entry.id,
    word: entry.word,
    category: entry.category,
    meaning: entry.meaning,
    usage: entry.usage,
    aliases: entry.aliases,
    related: entry.related,
  });
  added.push(entry.id);
}
const rank = (e) => {
  if (e.category === "alphabet") {
    const i = ALPHABET_ORDER.indexOf(e.id);
    return i === -1 ? 999 : i;
  }
  return 999;
};
const alphabet = dictionary.filter((e) => e.category === "alphabet").sort((a, b) => rank(a) - rank(b));
let ai = 0;
const ordered = dictionary.map((e) => (e.category === "alphabet" ? alphabet[ai++] : e));
write("data/dictionary.json", ordered);

// 3) categories: clothing topic
if (!categories.some((c) => c.id === "clothing")) {
  const at = categories.findIndex((c) => c.id === "daily");
  categories.splice(at === -1 ? categories.length : at + 1, 0, {
    id: "clothing",
    title: "الملابس",
    icon: "shirt",
    color: "cyan",
  });
  write("data/categories.json", categories);
}

// 4) media config: per-sign provenance
const words = new Map(ordered.map((e) => [e.id, e.word]));
mediaConfig.verified = mediaConfig.verified || {};
for (const { id } of placed) {
  const word = words.get(id) || id;
  mediaConfig.verified[id] = {
    image: `media/signs/${id}.jpg`,
    alt: `صورة توضيحية لإشارة «${word}» بلغة الإشارة المصرية`,
    verifiedBy: VERIFIED_BY,
    verifiedAt: VERIFIED_AT,
    sourceUrl: SITE,
    dataset: DATASET,
    credit: CREDIT,
    license: LICENSE_NOTE,
    source: SOURCE_KEY,
  };
}
for (const entry of Object.values(mediaConfig.verified)) {
  if (!entry.source) entry.source = entry.dataset && entry.dataset.includes("numbers") ? "kaggle-numbers" : "kaggle-words";
}
mediaConfig.sources = [
  {
    key: SOURCE_KEY,
    name: "وحدة الصم في مصر القديمة (Old Cairo Deaf Unit)",
    url: SITE,
    note: "الحروف وكلمات العيلة والملابس — إطار واحد من كل مقطع تعليمي على الموقع",
    license: "مفيش ترخيص مكتوب منشور على الموقع؛ الاستخدام هنا في تطبيق شخصي بقرار صاحب التطبيق",
  },
  {
    key: "kaggle-numbers",
    name: "Arabic Sign Language (ArSL) for numbers — Eslam Ezzat",
    url: "https://www.kaggle.com/datasets/eslamezzat/arabic-sign-language-arsl-for-numbers",
    note: "صور الأرقام من عشرة لصفر",
    license: "CC0 1.0 (Public Domain)",
  },
  {
    key: "kaggle-words",
    name: "Arabic Sign Language (ArSL) for Words — Eslam Ezzat",
    url: "https://www.kaggle.com/datasets/eslamezzat/arabic-sign-language-arsl-for-words",
    note: "صور كلمات من مجموعات الكلمات",
    license: "CC0 1.0 (Public Domain)",
  },
];
write("data/media-config.json", mediaConfig);

const counts = {};
for (const e of Object.values(mediaConfig.verified)) counts[e.source] = (counts[e.source] || 0) + 1;
console.log("images placed:", placed.length);
console.log("dictionary entries:", ordered.length, "| new:", added.length);
console.log("verified total:", Object.keys(mediaConfig.verified).length, counts);
const covered = ordered.filter((e) => mediaConfig.verified[e.id]).length;
console.log(`coverage: ${covered}/${ordered.length} = ${Math.round((covered / ordered.length) * 100)}%`);
const unplacedGifs = fs.readdirSync(FRAMES).filter((f) => !Object.keys(MAP).includes(f.replace(/\.jpg$/, "")));
console.log("frames not mapped:", unplacedGifs.length);
