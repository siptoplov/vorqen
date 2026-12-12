/** Countries and industries used for classification and rankings. */

export const COUNTRY_TLD: Record<string, string> = {
  ru: "RU", su: "RU", "рф": "RU", by: "BY", kz: "KZ", ua: "UA", uz: "UZ", am: "AM", ge: "GE", az: "AZ", kg: "KG",
  de: "DE", fr: "FR", it: "IT", es: "ES", nl: "NL", se: "SE", no: "NO", fi: "FI", dk: "DK", pl: "PL", cz: "CZ",
  at: "AT", ch: "CH", be: "BE", pt: "PT", ie: "IE", gr: "GR", tr: "TR", il: "IL", ae: "AE", sa: "SA", in: "IN",
  cn: "CN", jp: "JP", kr: "KR", sg: "SG", au: "AU", nz: "NZ", ca: "CA", br: "BR", mx: "MX", ar: "AR", cl: "CL",
  za: "ZA", ng: "NG", eg: "EG", id: "ID", vn: "VN", th: "TH", my: "MY", ph: "PH", ee: "EE", lv: "LV", lt: "LT",
  uk: "GB", "co.uk": "GB", "com.au": "AU", "co.jp": "JP", "com.br": "BR", "co.kr": "KR", "com.cn": "CN", "co.in": "IN",
  "com.tr": "TR", "com.mx": "MX", "co.za": "ZA",
};

export const COUNTRY_NAMES: Record<string, string> = {
  RU: "Россия", BY: "Беларусь", KZ: "Казахстан", UA: "Украина", UZ: "Узбекистан", AM: "Армения", GE: "Грузия",
  AZ: "Азербайджан", KG: "Киргизия", DE: "Германия", FR: "Франция", IT: "Италия", ES: "Испания", NL: "Нидерланды",
  SE: "Швеция", NO: "Норвегия", FI: "Финляндия", DK: "Дания", PL: "Польша", CZ: "Чехия", AT: "Австрия",
  CH: "Швейцария", BE: "Бельгия", PT: "Португалия", IE: "Ирландия", GR: "Греция", TR: "Турция", IL: "Израиль",
  AE: "ОАЭ", SA: "Саудовская Аравия", IN: "Индия", CN: "Китай", JP: "Япония", KR: "Южная Корея", SG: "Сингапур",
  AU: "Австралия", NZ: "Новая Зеландия", CA: "Канада", BR: "Бразилия", MX: "Мексика", AR: "Аргентина", CL: "Чили",
  ZA: "ЮАР", NG: "Нигерия", EG: "Египет", ID: "Индонезия", VN: "Вьетнам", TH: "Таиланд", MY: "Малайзия",
  PH: "Филиппины", EE: "Эстония", LV: "Латвия", LT: "Литва", GB: "Великобритания", US: "США", INT: "Международные",
};

export const countryName = (code: string | null | undefined) => (code ? COUNTRY_NAMES[code] ?? code : "Не определена");

export type Industry = { id: string; label: string; keywords: RegExp[]; featureHint?: string[] };

export const INDUSTRIES: Industry[] = [
  { id: "ecommerce", label: "E-commerce", featureHint: ["cart", "catalog"], keywords: [/интернет-магазин|online store|add to cart|в корзину|доставка|free shipping/g] },
  { id: "marketplace", label: "Маркетплейсы", featureHint: ["marketplace"], keywords: [/маркетплейс|стать продавцом|become a seller|sold by/g] },
  { id: "fintech", label: "Финтех и банки", keywords: [/банк\b|банка|bank\b|banking|кредитн|вклад|loans?\b|deposits?\b|investing|инвестиц|payments?|платеж|wallet|кошел|ипотек/g] },
  { id: "saas", label: "SaaS и софт", featureHint: ["subscriptions", "signup"], keywords: [/free trial|пробный период|start for free|for teams|workspace|api\b|integrations|dashboard|developers/g] },
  { id: "media", label: "Медиа и новости", featureHint: ["media"], keywords: [/новости|news|редакци|статьи|статей|публикаци|articles|journalism|авторы|read more|читать далее|подписаться на рассылку/g] },
  { id: "travel", label: "Путешествия", keywords: [/отел|hotel|авиабилет|flights?|туры|tour|travel|путешеств|booking|бронирован/g] },
  { id: "education", label: "Образование", keywords: [/курс(ы|ов)|courses?|обучени|learning|университет|university|школ[аы]|school|student/g] },
  { id: "sport", label: "Спорт и фитнес", keywords: [/фитнес|fitness|тренировк|тренер|спортзал|\bgym\b|единоборств|бокс|кикбоксинг|йог[аи]|yoga|бассейн|workout|crossfit|кроссфит/g] },
  { id: "health", label: "Здоровье и медицина", keywords: [/клиник|clinic|врач|doctor|медицин|health|аптек|pharmacy|анализы|patients?/g] },
  { id: "realestate", label: "Недвижимость", keywords: [/недвижимост|real estate|квартир|apartments?|новостройк|аренда|rent\b|ипотек|mortgage/g] },
  { id: "auto", label: "Авто и мобильность", keywords: [/автомобил|cars?\b|авто\b|такси|taxi|каршеринг|test drive|тест-драйв|vehicle/g] },
  { id: "food", label: "Еда и рестораны", keywords: [/ресторан|restaurant|доставка еды|food delivery|меню|menu|пицц|pizza|кафе|cafe|recipes?/g] },
  { id: "events", label: "События и развлечения", featureHint: ["tickets"], keywords: [/концерт|concert|билеты|tickets|афиша|театр|theatre|кино|cinema|events?\b/g] },
  { id: "telecom", label: "Телеком", keywords: [/тариф|мобильная связь|интернет для дома|sim|роуминг|roaming|operator|оператор/g] },
  { id: "social", label: "Соцсети и сообщества", featureHint: ["ugc", "accounts"], keywords: [/сообщество|community|followers|подписчик|friends|друзья|posts?\b|лента/g] },
  { id: "jobs", label: "Работа и HR", keywords: [/ваканси|jobs?\b|careers|резюме|resume|hiring|работодател|employer/g] },
  { id: "logistics", label: "Логистика", keywords: [/доставк[аи] грузов|logistics|tracking|отслеживание|склад|warehouse|shipping|курьер/g] },
  { id: "gaming", label: "Игры", keywords: [/игр[аы]|games?\b|gaming|esports|киберспорт|steam|play now/g] },
  { id: "gov", label: "Госсектор", keywords: [/госуслуг|government|министерств|ministry|правительств|official site of/g] },
  { id: "agency", label: "Агентства и студии", keywords: [/агентство|agency|studio|студия|portfolio|портфолио|our work|кейсы|case studies/g] },
];

/**
 * How big a complete product usually is in each industry, relative to a full platform (1).
 * A gym or studio site does its job with far fewer modules than a marketplace, so its scores
 * are measured against that norm instead of against Amazon. Editorial, published on the methodology page.
 */
export const INDUSTRY_SCOPE: Record<string, number> = {
  marketplace: 1, ecommerce: 0.9, social: 0.9, travel: 0.9, saas: 0.8, fintech: 0.8, jobs: 0.8, realestate: 0.8,
  education: 0.7, auto: 0.7, events: 0.7, telecom: 0.7, gaming: 0.7, gov: 0.7, media: 0.6, logistics: 0.6,
  health: 0.5, food: 0.5, sport: 0.4, agency: 0.35,
};
export const industryScope = (id: string | null | undefined) => (id ? INDUSTRY_SCOPE[id] ?? 1 : 1);

export const INDUSTRY_LABEL: Record<string, string> = Object.fromEntries(INDUSTRIES.map((i) => [i.id, i.label]));
export const industryName = (id: string | null | undefined) => (id ? INDUSTRY_LABEL[id] ?? id : "Не определена");
