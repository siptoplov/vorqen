import type { Metadata } from "next";
import { Panel } from "@/components/vindex/ui";
import { FEATURES, GROUPS } from "@/lib/vindex/features";
import { TECH, TECH_CATEGORIES } from "@/lib/vindex/tech";
import { UA } from "@/lib/vindex/fetcher";
import { INDUSTRY_SCOPE, industryName } from "@/lib/vindex/taxonomy";

export const metadata: Metadata = { title: "Методология оценки" };
// Rendered per request: Next writes prerendered pages under /index to index/index/…, a path the Netlify Next.js plugin cannot find.
export const dynamic = "force-dynamic";

const techCount = new Set(TECH.map((t) => t.id)).size;

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-[980px] px-[var(--pad-x)] pt-12">
      <p className="vx-label mb-3">Методология</p>
      <h1 className="text-[clamp(30px,3.6vw,48px)] font-light tracking-[-0.035em] text-fg">Как VORQEN INDEX оценивает продукты</h1>
      <p className="mt-4 max-w-[70ch] text-[15px] leading-relaxed text-fg-3">
        Каждая оценка воспроизводима: тот же сайт в тот же день даёт тот же результат. Ниже — что именно мы собираем, как считаем и чего сознательно не утверждаем.
      </p>

      <div className="mt-10 space-y-6 text-[14.5px] leading-relaxed text-fg-2">
        <Panel title="1. Сбор данных">
          <ul className="list-disc space-y-2 pl-5">
            <li>Только публичные страницы, доступные без входа. Обход ограничен: главная, robots.txt, sitemap и до семи внутренних страниц разных типов (каталог, корзина, вход, поиск, тарифы, о компании, блог и т. д.).</li>
            <li>Правила robots.txt соблюдаются: закрытые разделы не загружаются.</li>
            <li>Анализ укладывается примерно в 9 секунд; страница больше 1,5 МБ обрезается.</li>
            <li>Запросы идут с подписью <code className="text-fg">{UA}</code>.</li>
          </ul>
        </Panel>

        <Panel title={`2. Функциональность — ${FEATURES.length} модулей`}>
          <p>
            Каждый модуль описан набором признаков с весами: элементы разметки и форм, формулировки интерфейса на русском и английском, структура адресов, подключённые сервисы. Сумма весов даёт уровень: <span className="text-fg">базовый</span>, <span className="text-fg">развитый</span> или <span className="text-fg">продвинутый</span>. На паспорте видно, какие признаки сработали.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {Object.entries(GROUPS).map(([g, label]) => (
              <div key={g}>
                <p className="vx-label mb-2">{label}</p>
                <p className="text-[13px] text-fg-3">{FEATURES.filter((f) => f.group === g).map((f) => f.label).join(", ")}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title={`3. Технологии — ${techCount} сигнатур`}>
          <p>
            Технологии определяются по заголовкам ответа, разметке, адресам скриптов и именам cookie. Категории: {Object.values(TECH_CATEGORIES).join(", ").toLowerCase()}.
          </p>
          <p className="mt-3">
            Мы не утверждаем, какой у сайта бэкенд-фреймворк, база данных или внутренняя инфраструктура, если сервер не раскрывает это сам. Отсутствие технологии в паспорте значит «не обнаружена», а не «не используется».
          </p>
        </Panel>

        <Panel title="4. Масштаб">
          <p>
            Учитываются: страницы в публичной карте сайта, число разделов, количество функциональных модулей и подсистем, языки, сторонние сервисы, несколько типов пользователей. Количество страниц само по себе не приравнивается к сложности: каталог из ста тысяч однотипных карточек проще, чем сервис с десятью сложными сценариями.
          </p>
        </Panel>

        <Panel title="5. Дизайн, UX и скорость">
          <p>
            Измеряется только проверяемое: мобильная адаптация, альтернативный текст изображений, подписи полей, иерархия заголовков, семантическая структура, число гарнитур, язык документа, объём навигации, время ответа, размер HTML, число скриптов, сжатие, кеширование, отложенная загрузка, HTTPS. Каждая метрика показана на паспорте вместе с исходным значением.
          </p>
          <p className="mt-3">Эстетика, композиция и бренд автоматически не оцениваются — это предмет экспертного разбора.</p>
        </Panel>

        <Panel title="6. Индекс">
          <p>Пять оценок от 0 до 100 сводятся в Индекс VORQEN с весами:</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-5">
            {[["Функциональность", 30], ["Масштаб", 20], ["Дизайн и UX", 20], ["Технологии", 15], ["Скорость", 15]].map(([l, w]) => (
              <li key={l} className="rounded-[10px] border border-line px-3 py-2.5 text-[13px]"><span className="block text-fg">{w}%</span><span className="text-fg-3">{l}</span></li>
            ))}
          </ul>
          <p className="mt-4">
            Сайт сравнивается с сайтами своей отрасли. Функциональность, масштаб и технологии меряются относительно того, каким обычно бывает полноценный сайт в этой отрасли: сайту спортзала не нужны функции маркетплейса. Ориентир отрасли (1 — полноценная платформа):
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5 text-[12.5px]">
            {Object.entries(INDUSTRY_SCOPE).map(([id, k]) => (
              <li key={id} className="rounded border border-line px-2 py-1 text-fg-2">{industryName(id)} · {String(k).replace(".", ",")}</li>
            ))}
          </ul>
          <p className="mt-3">Удобство и скорость от отрасли не зависят.</p>
        </Panel>

        <Panel title="7. Оценка проекта">
          <p>
            Оценка — диапазон, а не цена: сколько студии на рынке возьмут за похожий сайт. Каждая часть цены опирается на то, что видно на самом сайте:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li><span className="text-fg">Дизайн и вёрстка</span> — простой, средний или сложный по признакам в коде: анимации, видео, 3D, свои шрифты, количество изображений, своя дизайн-система, разные типы страниц, число разделов.</li>
            <li><span className="text-fg">Сервер и админка</span> — только если найдены функции, которым они нужны: корзина, оплата, запись, личный кабинет, поиск по каталогу. Простому сайту хватает хостинга.</li>
            <li><span className="text-fg">Интеграции</span> — подключённые CRM (amoCRM, Битрикс24, HubSpot и др.), оплата, онлайн-чаты, счётчики аналитики.</li>
            <li><span className="text-fg">Наполнение</span> — если в карте сайта десятки и сотни страниц.</li>
            <li><span className="text-fg">Функции</span> — каждая найденная функция и насколько она развита; языки добавляют до 30%.</li>
          </ul>
          <p className="mt-3">
            Оригинал с аудиторией стоит в разы дороже: в него вложено время на доработки, бренд и текущий трафик.
          </p>
          <p className="mt-3">Та же модель работает в Digital Builder. Цена разработки в VORQEN обсуждается отдельно.</p>
        </Panel>

        <Panel title="8. Страна и индустрия">
          <p>
            Страна определяется по национальному домену, региону в атрибуте языка, телефонам и валюте на странице — основание указано в паспорте. Индустрия — по ключевым словам и набору функций. Если признаков мало, платформа пишет «не определена», а не угадывает.
          </p>
        </Panel>
      </div>
    </div>
  );
}
