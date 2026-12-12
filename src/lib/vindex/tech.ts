import type { TechHit } from "./types";

/**
 * Technology signatures. Only publicly observable evidence: response headers,
 * markup, script URLs and cookie names. Back-end frameworks and databases are
 * never inferred unless the server itself announces them in a header.
 */

export type TechCategory =
  | "framework" | "cms" | "commerce" | "library" | "analytics" | "marketing" | "cdn"
  | "hosting" | "server" | "payments" | "fonts" | "support" | "security" | "media" | "crm";

export const TECH_CATEGORIES: Record<TechCategory, string> = {
  framework: "Frontend-фреймворки",
  cms: "CMS",
  commerce: "E-commerce платформы",
  library: "JavaScript-библиотеки",
  analytics: "Аналитика",
  marketing: "Маркетинг и реклама",
  cdn: "CDN",
  hosting: "Хостинг и платформа",
  server: "Веб-серверы",
  payments: "Платежи",
  fonts: "Шрифты",
  support: "Поддержка и коммуникации",
  security: "Безопасность",
  media: "Медиа",
  crm: "CRM и заявки",
};

type Where = "header" | "html" | "script" | "cookie";
export type TechSig = { id: string; name: string; cat: TechCategory; where: Where; re: RegExp; header?: string };

const t = (id: string, name: string, cat: TechCategory, where: Where, re: RegExp, header?: string): TechSig => ({ id, name, cat, where, re, header });

export const TECH: TechSig[] = [
  // frameworks
  t("nextjs", "Next.js", "framework", "html", /\/_next\/static|__next_data__|next-route-announcer/),
  t("nextjs", "Next.js", "framework", "header", /next\.js/, "x-powered-by"),
  t("nuxt", "Nuxt", "framework", "html", /\/_nuxt\/|window\.__nuxt__|data-n-head|id=["']__nuxt/),
  t("react", "React", "framework", "html", /data-reactroot|react-dom|__react|_reactlistening|\/_next\/static/),
  t("vue", "Vue.js", "framework", "html", /data-v-[0-9a-f]{6,}|vue(\.runtime)?(\.min)?\.js|__vue__/),
  t("angular", "Angular", "framework", "html", /ng-version=|_nghost-|_ngcontent-/),
  t("svelte", "Svelte", "framework", "html", /class=["'][^"']*svelte-[a-z0-9]{5,}|__sveltekit/),
  t("gatsby", "Gatsby", "framework", "html", /id=["']___gatsby|\/page-data\/app-data\.json/),
  t("remix", "Remix", "framework", "html", /__remixcontext|__remixmanifest/),
  t("astro", "Astro", "framework", "html", /astro-island|data-astro-cid/),
  t("tailwind", "Tailwind CSS", "library", "html", /class=["'][^"']*\b(flex|grid) [^"']*\b(px|py|mt|mb)-\d[^"']*\b(text|bg)-(gray|slate|zinc|neutral|white|black)/),
  t("bootstrap", "Bootstrap", "library", "html", /bootstrap(\.bundle)?(\.min)?\.(css|js)|class=["'][^"']*\bcol-(md|lg|sm)-\d/),
  // CMS / commerce
  t("wordpress", "WordPress", "cms", "html", /\/wp-content\/|\/wp-includes\/|wp-json/),
  t("bitrix", "1С-Битрикс", "cms", "html", /\/bitrix\/(js|templates|cache)|bx-core|bxsession/),
  t("bitrix", "1С-Битрикс", "cms", "header", /bitrix/, "x-powered-cms"),
  t("tilda", "Tilda", "cms", "html", /tildacdn\.|static\.tildacdn|["'\s]t-records["'\s]|data-tilda-/),
  t("drupal", "Drupal", "cms", "html", /drupal-settings-json|\/sites\/default\/files|drupal\.js/),
  t("joomla", "Joomla", "cms", "html", /\/media\/jui\/|joomla!/),
  t("webflow", "Webflow", "cms", "html", /webflow\.(js|com)|data-wf-page/),
  t("wix", "Wix", "cms", "html", /static\.wixstatic\.com|wix-bolt|_wixcss/),
  t("squarespace", "Squarespace", "cms", "html", /static1\.squarespace\.com|squarespace-cdn/),
  t("taplink", "Taplink", "cms", "html", /taplink\.(cc|ru|at)/),
  t("framer", "Framer", "cms", "html", /framerusercontent\.com|data-framer-|framer\.com\/m\//),
  t("readymag", "Readymag", "cms", "html", /readymag\.com|rm-stat/),
  t("lovable", "Lovable", "cms", "html", /lovable\.(dev|app)|gpteng\.co|gpt-engineer/),
  t("bolt", "Bolt.new", "cms", "html", /bolt\.new|stackblitz/),
  t("carrd", "Carrd", "cms", "html", /carrd\.co/),
  t("flexbe", "Flexbe", "cms", "html", /flexbe\.(com|ru)|fb-cdn/),
  t("nethouse", "Nethouse", "cms", "html", /nethouse\.ru/),
  t("ukit", "uKit", "cms", "html", /ukit\.(com|me)|ucoz/),
  t("craftum", "Craftum", "cms", "html", /craftum\.(com|io)/),
  t("lpmotor", "LPmotor", "cms", "html", /lpmotor\.ru|mottor\.ru/),
  t("googlesites", "Google Sites", "cms", "html", /sites\.google\.com\/view|gstatic\.com\/_\/atari/),
  t("ghost", "Ghost", "cms", "html", /content=["']ghost \d/),
  t("contentful", "Contentful", "cms", "html", /images\.ctfassets\.net/),
  t("sanity", "Sanity", "cms", "html", /cdn\.sanity\.io/),
  t("strapi", "Strapi", "cms", "header", /strapi/, "x-powered-by"),
  t("shopify", "Shopify", "commerce", "html", /cdn\.shopify\.com|shopify\.theme|myshopify\.com/),
  t("woocommerce", "WooCommerce", "commerce", "html", /wp-content\/plugins\/woocommerce|woocommerce-(page|cart|no-js)|wc-ajax/),
  t("magento", "Magento", "commerce", "html", /mage\/cookies|\/static\/version\d+\/frontend|data-mage-init/),
  t("bigcommerce", "BigCommerce", "commerce", "html", /cdn\d*\.bigcommerce\.com/),
  t("insales", "InSales", "commerce", "html", /insales\.ru|static\.insales/),
  t("salesforce-cc", "Salesforce Commerce Cloud", "commerce", "html", /demandware\.(static|store)|\/on\/demandware/),
  // libraries
  t("jquery", "jQuery", "library", "script", /jquery[.-]?(\d|min|\.js)/),
  t("gsap", "GSAP", "library", "script", /gsap|greensock|tweenmax/),
  t("threejs", "Three.js", "library", "script", /three(\.module)?(\.min)?\.js/),
  t("lodash", "Lodash", "library", "script", /lodash/),
  t("swiper", "Swiper", "library", "html", /swiper-(wrapper|slide)|swiper(-bundle)?(\.min)?\.(js|css)/),
  t("recaptcha", "reCAPTCHA", "security", "script", /recaptcha|gstatic\.com\/recaptcha/),
  t("smartcaptcha", "Yandex SmartCaptcha", "security", "script", /smartcaptcha\.yandexcloud/),
  t("hcaptcha", "hCaptcha", "security", "script", /hcaptcha\.com/),
  t("turnstile", "Cloudflare Turnstile", "security", "script", /challenges\.cloudflare\.com\/turnstile/),
  // analytics & marketing
  t("ga4", "Google Analytics", "analytics", "html", /googletagmanager\.com\/gtag\/js|google-analytics\.com|gtag\(['"]config/),
  t("gtm", "Google Tag Manager", "marketing", "html", /googletagmanager\.com\/gtm\.js|gtm-[a-z0-9]{5,}/),
  t("metrika", "Яндекс Метрика", "analytics", "html", /mc\.yandex\.(ru|com)\/(metrika|watch)|ym\(\d+/),
  t("hotjar", "Hotjar", "analytics", "html", /static\.hotjar\.com|hjsetting/),
  t("clarity", "Microsoft Clarity", "analytics", "html", /clarity\.ms\/tag/),
  t("amplitude", "Amplitude", "analytics", "html", /cdn\.amplitude\.com|amplitude\.getinstance/),
  t("mixpanel", "Mixpanel", "analytics", "html", /cdn\.mxpnl\.com|mixpanel\.init/),
  t("segment", "Segment", "analytics", "html", /cdn\.segment\.com\/analytics/),
  t("posthog", "PostHog", "analytics", "html", /posthog\.(com|init)|us\.i\.posthog/),
  t("plausible", "Plausible", "analytics", "html", /plausible\.io\/js/),
  t("matomo", "Matomo", "analytics", "html", /matomo\.(js|php)|piwik\.js/),
  t("fbpixel", "Meta Pixel", "marketing", "html", /connect\.facebook\.net\/[^"']*fbevents|fbq\(['"]init/),
  t("vkpixel", "VK Pixel", "marketing", "html", /vk\.com\/rtrg|top-fwz1\.mail\.ru|_tmr\.push/),
  t("tiktok", "TikTok Pixel", "marketing", "html", /analytics\.tiktok\.com/),
  t("linkedin", "LinkedIn Insight", "marketing", "html", /snap\.licdn\.com/),
  t("hubspot", "HubSpot", "marketing", "html", /js\.hs-scripts\.com|js\.hsforms\.net|hs-analytics/),
  t("mindbox", "Mindbox", "marketing", "script", /mindbox\.(ru|cloud)/),
  t("onetrust", "OneTrust", "security", "html", /cdn\.cookielaw\.org|otsdkstub/),
  t("cookiebot", "Cookiebot", "security", "html", /consent\.cookiebot\.com/),
  // support
  t("amocrm", "amoCRM", "crm", "html", /amocrm\.(ru|com)|gso\.amocrm|amoforms/),
  t("bitrix24", "Битрикс24", "crm", "html", /bitrix24\.(ru|by|com|kz|ua)|b24-[a-z0-9]+\.bitrix24|cdn-ru\.bitrix24/),
  t("retailcrm", "RetailCRM", "crm", "html", /retailcrm\.(ru|pro|tech)/),
  t("salesforce-crm", "Salesforce", "crm", "html", /pardot\.com|pi\.pardot|salesforce\.com\/(servlet|embeddedservice)|my\.salesforce/),
  t("roistat", "Roistat", "analytics", "html", /roistat/),
  t("calltouch", "Calltouch", "marketing", "html", /calltouch/),
  t("envybox", "EnvyBox", "support", "html", /envybox|callbackhunter|leadback/),
  t("intercom", "Intercom", "support", "html", /widget\.intercom\.io|intercomsettings/),
  t("zendesk", "Zendesk", "support", "html", /static\.zdassets\.com|ze-snippet/),
  t("jivo", "JivoSite", "support", "html", /code\.jivo(site)?\.(ru|com)/),
  t("crisp", "Crisp", "support", "html", /client\.crisp\.chat/),
  t("tawk", "tawk.to", "support", "html", /embed\.tawk\.to/),
  t("carrot", "Carrot quest", "support", "html", /cdn\.carrotquest\.(io|app)/),
  // payments
  t("stripe", "Stripe", "payments", "script", /js\.stripe\.com/),
  t("paypal", "PayPal", "payments", "script", /paypal\.com\/sdk|paypalobjects/),
  t("yookassa", "ЮKassa", "payments", "script", /yookassa\.ru|yoomoney\.ru/),
  t("cloudpayments", "CloudPayments", "payments", "html", /widget\.cloudpayments\.ru/),
  t("tbank", "Т-Банк Касса", "payments", "html", /securepay\.tinkoff\.ru|acdn\.tinkoff\.ru\/integration/),
  t("klarna", "Klarna", "payments", "script", /klarna(cdn|services)?\.(com|net)/),
  t("adyen", "Adyen", "payments", "script", /checkoutshopper-live\.adyen|adyen\.com/),
  // fonts & media
  t("googlefonts", "Google Fonts", "fonts", "html", /fonts\.(googleapis|gstatic)\.com/),
  t("adobefonts", "Adobe Fonts", "fonts", "html", /use\.typekit\.net|p\.typekit\.net/),
  t("fontawesome", "Font Awesome", "fonts", "html", /font-?awesome|kit\.fontawesome\.com/),
  t("youtube", "YouTube embeds", "media", "html", /youtube(-nocookie)?\.com\/embed/),
  t("vimeo", "Vimeo", "media", "html", /player\.vimeo\.com/),
  t("cloudinary", "Cloudinary", "media", "html", /res\.cloudinary\.com/),
  t("imgix", "imgix", "media", "html", /\.imgix\.net/),
  // CDN / hosting / server (headers)
  t("cloudflare", "Cloudflare", "cdn", "header", /cloudflare/, "server"),
  t("cloudflare", "Cloudflare", "cdn", "header", /./, "cf-ray"),
  t("fastly", "Fastly", "cdn", "header", /fastly|cache-/, "x-served-by"),
  t("akamai", "Akamai", "cdn", "header", /akamai/, "server"),
  t("cloudfront", "Amazon CloudFront", "cdn", "header", /./, "x-amz-cf-id"),
  t("ngenix", "NGENIX", "cdn", "header", /ngenix/, "server"),
  t("ddosguard", "DDoS-Guard", "cdn", "header", /ddos-guard/, "server"),
  t("qrator", "Qrator", "cdn", "header", /qrator/, "server"),
  t("vercel", "Vercel", "hosting", "header", /./, "x-vercel-id"),
  t("netlify", "Netlify", "hosting", "header", /netlify/, "server"),
  t("github-pages", "GitHub Pages", "hosting", "header", /github\.com/, "server"),
  t("heroku", "Heroku", "hosting", "header", /heroku|vegur/, "via"),
  t("gcp", "Google Cloud", "hosting", "header", /google frontend|gws|gse/, "server"),
  t("aws-s3", "Amazon S3", "hosting", "header", /amazons3/, "server"),
  t("azure", "Microsoft Azure", "hosting", "header", /./, "x-azure-ref"),
  t("nginx", "nginx", "server", "header", /nginx/, "server"),
  t("apache", "Apache", "server", "header", /apache/, "server"),
  t("iis", "Microsoft IIS", "server", "header", /microsoft-iis/, "server"),
  t("litespeed", "LiteSpeed", "server", "header", /litespeed/, "server"),
  t("openresty", "OpenResty", "server", "header", /openresty/, "server"),
  t("caddy", "Caddy", "server", "header", /caddy/, "server"),
  t("envoy", "Envoy", "server", "header", /envoy/, "server"),
  t("php", "PHP", "server", "header", /php/, "x-powered-by"),
  t("aspnet", "ASP.NET", "server", "header", /asp\.net/, "x-powered-by"),
  t("express", "Express", "server", "header", /express/, "x-powered-by"),
  t("php", "PHP", "server", "cookie", /phpsessid/),
  t("aspnet", "ASP.NET", "server", "cookie", /asp\.net_sessionid/),
  t("java", "Java (сервлеты)", "server", "cookie", /jsessionid/),
  t("hsts", "HSTS", "security", "header", /max-age/, "strict-transport-security"),
  t("csp", "Content-Security-Policy", "security", "header", /./, "content-security-policy"),
];

export const TECH_BY_ID: Record<string, TechSig> = {};
for (const sig of TECH) TECH_BY_ID[sig.id] ??= sig;

export type TechContext = { html: string; scripts: string; headers: Record<string, string>; cookies: string };

export function detectTech(ctx: TechContext): TechHit[] {
  const found = new Map<string, string>();
  for (const sig of TECH) {
    if (found.has(sig.id)) continue;
    let ok = false;
    let ev = "";
    if (sig.where === "header" && sig.header) {
      const v = ctx.headers[sig.header];
      if (v !== undefined && sig.re.test(v.toLowerCase())) {
        ok = true;
        ev = `заголовок ${sig.header}`;
      }
    } else if (sig.where === "cookie") {
      ok = sig.re.test(ctx.cookies);
      ev = "имя cookie";
    } else if (sig.where === "script") {
      ok = sig.re.test(ctx.scripts);
      ev = "подключаемый скрипт";
    } else {
      ok = sig.re.test(ctx.html);
      ev = "разметка страницы";
    }
    if (ok) found.set(sig.id, ev);
  }
  // React is implied by Next.js; keep one line per id
  return [...found].map(([id, evidence]) => ({ id, evidence }));
}
