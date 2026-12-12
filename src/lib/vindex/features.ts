import type { FeatureHit, Level } from "./types";

/**
 * Functional module registry. Each module is pure data: a list of weighted
 * signals looked for in the crawled pages. Adding a capability = adding one
 * entry here; the engine, scores, estimate and UI pick it up automatically.
 *
 * where:  html   — raw markup (forms, attributes, widget embeds)
 *         text   — visible text (RU + EN wording)
 *         path   — internal link paths
 *         script — external script URLs
 * Points add up; a module's level is decided by `levels` thresholds.
 */

export type Where = "html" | "text" | "path" | "script";
export type Signal = { where: Where; re: RegExp; pts: number; label: string };
export type FeatureModule = {
  id: string;
  label: string;
  group: "commerce" | "account" | "discovery" | "engagement" | "content" | "platform" | "service";
  /** Build effort for a developed implementation, hours [min, max]. */
  hours: [number, number];
  signals: Signal[];
  /** points needed for level 1, 2, 3 */
  levels?: [number, number, number];
};

export const GROUPS: Record<FeatureModule["group"], string> = {
  commerce: "Коммерция",
  account: "Пользователи",
  discovery: "Поиск и навигация",
  engagement: "Вовлечение",
  content: "Контент",
  platform: "Платформа",
  service: "Сервисы",
};

const s = (where: Where, re: RegExp, pts: number, label: string): Signal => ({ where, re, pts, label });

export const FEATURES: FeatureModule[] = [
  // ---------------------------------------------------------- discovery
  { id: "catalog", label: "Каталог", group: "discovery", hours: [40, 120], signals: [
    s("path", /\/(catalog|katalog|shop|collections?|category|categories)\b/, 2, "раздел каталога в URL"),
    s("path", /\/products?\/[^\/\n]+\/[^\/\n]+/, 1, "вложенные карточки продуктов"),
    s("html", /itemtype=["']https?:\/\/schema\.org\/product["']|"@type"\s*:\s*"product"/, 2, "разметка schema.org Product"),
    s("text", /каталог|catalog|all products|все товары|shop all/, 1, "навигация «каталог»"),
    s("html", /class=["'][^"']*(product-card|product-item|productcard|catalog-item)/, 1, "карточки товаров"),
  ] },
  { id: "search", label: "Поиск", group: "discovery", hours: [16, 60], signals: [
    s("html", /<input[^>]+type=["']search["']|role=["']search["']/, 2, "поле поиска"),
    s("html", /"@type"\s*:\s*"searchaction"/, 1, "SearchAction в разметке"),
    s("html", /name=["'](q|query|search|text|s)["']/, 1, "параметр поискового запроса"),
    s("script", /algolia|typesense|meilisearch|elastic|searchanise|klevu|diginetica|anyquery/, 2, "внешний поисковый движок"),
  ] },
  { id: "filters", label: "Фильтрация", group: "discovery", hours: [24, 80], signals: [
    s("html", /class=["'][^"']*(filter|facet)[^"']*["']/, 1, "блоки фильтров"),
    s("text", /фильтр|filters?\b|price range|цена от|refine/, 1, "фильтры в интерфейсе"),
    s("html", /type=["']range["']|data-filter|data-facet/, 1, "элементы фасетного поиска"),
  ] },
  { id: "sorting", label: "Сортировка", group: "discovery", hours: [6, 20], signals: [
    s("text", /сортир|sort by|сначала дешевле|по популярности|price: low/, 2, "выбор сортировки"),
    s("html", /name=["'](sort|order|orderby)["']|[?&]sort=/, 1, "параметр сортировки"),
  ] },
  { id: "compare", label: "Сравнение", group: "discovery", hours: [20, 50], signals: [
    s("text", /сравнени[ея] товаров|к сравнению|add to compare|compare products/, 2, "функция сравнения"),
    s("path", /\/compare\b|\/sravnenie/, 2, "страница сравнения"),
  ] },
  { id: "maps", label: "Интерактивные карты", group: "discovery", hours: [16, 60], signals: [
    s("script", /maps\.googleapis|api-maps\.yandex|mapbox|leaflet|2gis|maplibre/, 3, "картографический API"),
    s("html", /google\.com\/maps\/embed|yandex\.ru\/map-widget/, 2, "встроенная карта"),
  ] },
  { id: "geo", label: "Геолокация", group: "discovery", hours: [8, 30], signals: [
    s("text", /ваш город|выберите город|your location|choose your region|select country|ship to/, 2, "выбор региона"),
    s("html", /navigator\.geolocation|geoip|data-city|ymaps\.geolocation/, 1, "определение местоположения"),
  ] },
  // ---------------------------------------------------------- commerce
  { id: "cart", label: "Корзина", group: "commerce", hours: [30, 80], signals: [
    s("path", /\/(cart|basket|korzina|bag)\b/, 2, "страница корзины"),
    s("text", /в корзину|add to cart|add to bag|add to basket/, 2, "кнопка «в корзину»"),
    s("text", /корзина|basket|shopping bag/, 1, "упоминание корзины"),
    s("html", /data-cart|class=["'][^"']*(minicart|mini-cart|cart-count)/, 1, "виджет корзины"),
  ] },
  { id: "checkout", label: "Оформление заказа", group: "commerce", hours: [40, 120], signals: [
    s("path", /\/(checkout|order|oformlenie)\b/, 2, "страница оформления"),
    s("text", /оформить заказ|checkout|place order|доставка и оплата|shipping/, 1, "сценарий заказа"),
  ] },
  { id: "payments", label: "Онлайн-оплата", group: "commerce", hours: [24, 80], signals: [
    s("script", /js\.stripe\.com|paypal\.com\/sdk|yookassa|cloudpayments|tinkoff|tbank|robokassa|klarna|adyen|braintree|checkout\.com|pay\.google|applepay|sbp/, 3, "скрипт платёжного провайдера"),
    s("text", /apple pay|google pay|visa|mastercard|мир\b|сбп|оплата картой|pay online|klarna/, 1, "способы оплаты"),
  ] },
  { id: "marketplace", label: "Маркетплейс", group: "commerce", hours: [200, 600], levels: [4, 5, 7], signals: [
    s("text", /стать продавцом|начать продавать на|become a seller|sell on [a-z]+|для продавцов|seller central|продавайте на/, 3, "приглашение продавцов"),
    s("path", /\/(seller|sellers|vendor|vendors|merchant)\b/, 2, "раздел продавцов"),
    s("text", /продавец:|sold by|seller rating|рейтинг продавца/, 2, "несколько продавцов на карточке"),
  ] },
  { id: "listings", label: "Пользовательские объявления", group: "commerce", hours: [120, 360], signals: [
    s("text", /разместить объявление|подать объявление|post an ad|post a listing|create a listing|place an ad/, 3, "размещение объявлений"),
    s("path", /\/(ads|listing|listings|obyavleniya|post-ad)\b/, 1, "раздел объявлений"),
  ] },
  { id: "subscriptions", label: "Подписки", group: "commerce", hours: [30, 100], signals: [
    s("text", /подписк[аи] на|subscribe and save|monthly plan|yearly plan|в месяц|per month|\/mo\b|pricing|тариф/, 2, "тарифы и подписки"),
    s("path", /\/(pricing|plans|tariffs?|subscribe)\b/, 2, "страница тарифов"),
  ] },
  { id: "loyalty", label: "Программа лояльности", group: "commerce", hours: [40, 140], signals: [
    s("text", /бонусн(ая|ые) (программа|карта|баллы)|кешбэк|cashback|loyalty program|rewards program|клубная карта|программа лояльности/, 2, "бонусная программа"),
    s("path", /\/(loyalty|bonus|rewards|club)\b/, 1, "раздел программы лояльности"),
  ] },
  // ---------------------------------------------------------- service
  { id: "booking", label: "Бронирование", group: "service", hours: [60, 200], signals: [
    s("text", /забронировать|бронирование|book now|online booking|check availability|записаться онлайн/, 1, "кнопка бронирования"),
    s("script", /yclients|calendly|booksy|simplybook|dikidi|opentable|bnovo|travelline/, 3, "виджет бронирования"),
    s("html", /type=["']date["']|datepicker|flatpickr/, 1, "выбор дат"),
  ] },
  { id: "tickets", label: "Продажа билетов", group: "service", hours: [80, 260], signals: [
    s("text", /купить билет|buy tickets?|билеты от|get tickets/, 1, "продажа билетов"),
    s("path", /\/(tickets|afisha|events|concerts?|bilety)\b/, 1, "раздел афиши"),
    s("script", /ticketmaster|radario|ticketscloud|kassir|intickets|eventbrite|timepad/, 3, "билетная система"),
  ] },
  { id: "schemes", label: "Интерактивные схемы", group: "service", hours: [60, 200], levels: [3, 4, 5], signals: [
    s("text", /схема зала|seat map|выбор мест|choose seats|floor plan|планировк/, 2, "интерактивная схема"),
    s("html", /<svg[^>]+(seat|hall|floor|plan)|data-seat/, 2, "SVG-схема с местами"),
  ] },
  { id: "leads", label: "Онлайн-заявки", group: "service", hours: [8, 24], signals: [
    s("html", /<form[\s\S]{0,3000}?(type=["']tel["']|name=["'](phone|tel)["'])/, 2, "форма с телефоном"),
    s("text", /оставить заявку|отправить заявку|записаться на|заказать звонок|request a (call|demo|quote)|get a quote|book a demo|contact sales/, 1, "кнопка заявки"),
    s("html", /api\.telegram\.org|formspree|getform|amocrm|bitrix24|web3forms|hsforms|forms\.hubspot/, 2, "заявки уходят в CRM или мессенджер"),
  ] },
  { id: "schedule", label: "Расписание", group: "service", hours: [12, 40], signals: [
    s("text", /расписание|timetable|class schedule/, 2, "расписание"),
    s("html", /<table[\s\S]{0,4000}?(пн|вт|ср|mon|tue|wed)\b/i, 1, "таблица по дням"),
  ] },
  { id: "calculator", label: "Калькуляторы", group: "service", hours: [16, 60], signals: [
    s("text", /калькулятор|calculator|рассчитать стоимость|estimate your|ипотечн|кредитн/, 2, "калькулятор"),
    s("path", /\/(calculator|calc|kalkulyator)\b/, 2, "страница калькулятора"),
  ] },
  // ---------------------------------------------------------- account
  { id: "auth", label: "Авторизация", group: "account", hours: [16, 50], signals: [
    s("text", /войти|вход\b|sign in|log in|login/, 2, "вход"),
    s("html", /type=["']password["']/, 1, "поле пароля"),
    s("script", /accounts\.google\.com\/gsi|appleid\.auth|connect\.facebook|vk\.com\/js|id\.vk\.com|auth0|clerk|firebase.*auth|cognito/, 2, "внешний провайдер входа"),
  ] },
  { id: "signup", label: "Регистрация", group: "account", hours: [12, 40], signals: [
    s("text", /регистрац|зарегистрир|sign up|create account|register|join now|get started free/, 2, "регистрация"),
    s("path", /\/(register|signup|sign-up|registration)\b/, 1, "страница регистрации"),
  ] },
  { id: "accounts", label: "Личные кабинеты", group: "account", hours: [40, 160], signals: [
    s("text", /личный кабинет|my account|мой профиль|my orders|мои заказы|dashboard/, 2, "кабинет пользователя"),
    s("path", /\/(account|profile|lk|cabinet|my|dashboard)\b/, 2, "раздел кабинета"),
  ] },
  { id: "roles", label: "Несколько типов пользователей", group: "account", hours: [40, 160], signals: [
    s("text", /для бизнеса|for business|для партнёров|for partners|для компаний|for teams|для продавцов|for sellers|for developers|для разработчиков|юридическим лицам/, 1, "отдельные сценарии для групп"),
    s("path", /\/(business|enterprise|partners?|for-teams|developers?|b2b|corporate)\b/, 1, "разделы для разных групп"),
  ] },
  { id: "favorites", label: "Избранное", group: "engagement", hours: [8, 30], signals: [
    s("text", /в избранное|избранное|wishlist|add to favou?rites|saved items|отложенные/, 2, "избранное"),
    s("path", /\/(wishlist|favorites|favourites|izbrannoe)\b/, 1, "страница избранного"),
  ] },
  // ---------------------------------------------------------- engagement
  { id: "reviews", label: "Отзывы", group: "engagement", hours: [16, 50], signals: [
    s("text", /отзыв(ы|ов)|reviews?\b|testimonials/, 1, "отзывы"),
    s("html", /"@type"\s*:\s*"review"|itemprop=["']review/, 2, "разметка отзывов"),
    s("script", /trustpilot|yotpo|judge\.me|reviews\.io|feefo|bazaarvoice/, 2, "сервис отзывов"),
  ] },
  { id: "ratings", label: "Рейтинги", group: "engagement", hours: [8, 30], signals: [
    s("html", /"@type"\s*:\s*"aggregaterating"|itemprop=["'](ratingvalue|aggregaterating)/, 2, "агрегированный рейтинг"),
    s("html", /class=["'][^"']*(rating|stars)[^"']*["']/, 1, "звёзды рейтинга"),
  ] },
  { id: "notifications", label: "Уведомления", group: "engagement", hours: [16, 60], signals: [
    s("script", /onesignal|pushwoosh|firebase-messaging|sendpulse|gravitec|pushall|webpushr/, 3, "push-уведомления"),
    s("text", /сообщить о поступлении|notify me|уведомить|get notified|price alert/, 1, "подписка на события"),
  ] },
  { id: "chat", label: "Онлайн-чат", group: "engagement", hours: [8, 40], signals: [
    s("script", /intercom|jivo|jivosite|tawk\.to|crisp\.chat|livechat|zendesk|drift|carrotquest|talk-me|usedesk|chatra|hubspot.*conversations|freshchat|helpcrunch|webim/, 3, "виджет чата"),
  ] },
  { id: "ai", label: "AI-ассистент", group: "engagement", hours: [40, 160], signals: [
    s("text", /ai[- ]?ассистент|ai assistant|ask ai|спросите ai|ai chat|ии-помощник|chat with ai/, 1, "упоминание AI-ассистента"),
    s("html", /data-(ai|assistant|copilot)|id=["'][^"']*(ai-chat|assistant|copilot)/, 1, "виджет ассистента в разметке"),
    s("script", /openai|chatbase|voiceflow|botpress|ada\.cx|kore\.ai|yandexgpt|gigachat|anthropic/, 3, "AI-сервис"),
  ] },
  { id: "interactive", label: "Интерактив и мини-игры", group: "engagement", hours: [16, 60], levels: [3, 4, 5], signals: [
    s("html", /id=["'][^"']*(timer|game|quiz|reaction|punch)[^"']*["']/i, 1, "интерактивный виджет"),
    s("text", /проверь реакцию|тест реакции|кликай|бей по груше|таймер раунд|интервальный таймер|викторин|mini-?game|сыграй/, 2, "игра или таймер"),
    s("html", /<canvas|navigator\.vibrate|devicemotion|requestanimationframe/i, 1, "анимация или сенсор"),
  ] },
  { id: "personalization", label: "Персонализация", group: "engagement", hours: [40, 140], signals: [
    s("text", /рекомендуем вам|recommended for you|based on your|вы смотрели|recently viewed|picked for you/, 1, "персональные подборки"),
    s("script", /dynamic yield|optimizely|mindbox|retailrocket|exponea|bloomreach|segment\.com|braze/, 2, "платформа персонализации"),
  ] },
  { id: "recommendations", label: "Рекомендательные системы", group: "engagement", hours: [40, 160], signals: [
    s("text", /похожие товары|similar products|вам может понравиться|you may also like|с этим покупают|frequently bought|customers also/, 2, "блоки рекомендаций"),
    s("script", /retailrocket|recombee|nosto|clerk\.io|algolia.*recommend|rees46|diginetica/, 2, "движок рекомендаций"),
  ] },
  // ---------------------------------------------------------- content
  { id: "media", label: "Медиа и новости", group: "content", hours: [24, 80], signals: [
    s("path", /\/(blog|news|novosti|articles|press|journal|magazine|media)\b/, 2, "раздел публикаций"),
    s("html", /"@type"\s*:\s*"(newsarticle|blogposting|article)"/, 2, "разметка статей"),
  ] },
  { id: "ugc", label: "Пользовательский контент", group: "content", hours: [40, 140], signals: [
    s("text", /комментари|comments?\b|сообщество|community|форум|forum|вопросы и ответы|q&a/, 1, "обсуждения"),
    s("script", /disqus|hypercomment|cackle|commento/, 2, "система комментариев"),
    s("html", /type=["']file["']/, 1, "загрузка файлов пользователем"),
  ] },
  { id: "i18n", label: "Мультиязычность", group: "platform", hours: [24, 80], signals: [
    s("html", /hreflang=["'][a-z]{2}/, 2, "альтернативные языковые версии"),
    s("path", /^\/(en|ru|de|fr|es|it|zh|ja|pt|kk|uk|tr|ar|pl)(\/|$)/m, 1, "языковые разделы в URL"),
    s("text", /\b(english|русский|deutsch|français|español)\b.*\b(english|русский|deutsch|français|español)\b/, 1, "переключатель языка"),
  ], levels: [2, 3, 4] },
  { id: "integrations", label: "Публичные интеграции", group: "platform", hours: [24, 120], signals: [
    s("path", /\/(api|developers?|docs|integrations?|apps|marketplace\/apps)\b/, 2, "раздел для разработчиков"),
    s("text", /\bapi\b|интеграци|integrations?|webhooks?|sdk\b/, 1, "упоминание API/интеграций"),
  ] },
];

export const FEATURE_BY_ID = Object.fromEntries(FEATURES.map((f) => [f.id, f]));

export type FeatureContext = Record<Where, string>;

export function detectFeatures(ctx: FeatureContext): FeatureHit[] {
  const out: FeatureHit[] = [];
  for (const mod of FEATURES) {
    let pts = 0;
    const evidence: string[] = [];
    for (const sig of mod.signals) {
      if (sig.re.test(ctx[sig.where])) {
        pts += sig.pts;
        evidence.push(sig.label);
      }
    }
    const [l1, l2, l3] = mod.levels ?? [2, 3, 5];
    const level: Level = pts >= l3 ? 3 : pts >= l2 ? 2 : pts >= l1 ? 1 : 0;
    if (level > 0) out.push({ id: mod.id, level, evidence });
  }
  return out;
}
