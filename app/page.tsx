import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RouteSubscription } from "@/components/route-subscription";
import { FaqItem } from "@/components/faq-item";
import { HomeSearch, HomeSearchResults, RecentSearches } from "@/components/home-search";
import { ServiceTable } from "@/components/service-table";
import { DelayOverview } from "@/components/delay-status";
import { getPublicChanges } from "@/lib/public-changes";
import { ScheduleChanges } from "@/components/schedule-changes";
import { db } from "@/lib/db";
import { lookupServices } from "@/lib/service-lookup";
import { locationScore } from "@/lib/location-search";
import { isIsoDay, todayKyiv } from "@/lib/dates";
import { Suspense } from "react";
export const dynamic = "force-dynamic";

async function HomeChanges() {
  const changes = await getPublicChanges().catch(() => null);
  return changes === null ? (
    <div className="surface p-6 text-sm text-muted">Повідомлення про зміни тимчасово недоступні.</div>
  ) : <ScheduleChanges notices={changes} />;
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    q?: string;
    date?: string;
    stationId?: string;
  }>;
}) {
  const params = await searchParams;
  const lookupMode =
    params.mode === "station" || params.mode === "train" ? params.mode : null;
  const query = (params.q ?? "").trim().slice(0, 120);
  const date = params.date && isIsoDay(params.date) ? params.date : todayKyiv();
  const stations =
    lookupMode === "station" && query.length >= 2
      ? await db.station.findMany({
          where: { code: { startsWith: "UZ-" } },
          select: {
            id: true,
            name: true,
            slug: true,
            aliases: true,
            region: true,
          },
        })
      : [];
  const ranked = stations
    .map((station) => ({ station, score: locationScore(station, query) }))
    .filter((item) => item.score < 99)
    .sort(
      (a, b) =>
        a.score - b.score ||
        a.station.name.localeCompare(b.station.name, "uk-UA"),
    )
    .map((item) => item.station);
  const exact = ranked.filter((station) => locationScore(station, query) === 0);
  const matches = params.stationId
    ? ranked.filter((station) => station.id === params.stationId)
    : exact.length
      ? exact
      : ranked;
  const validQuery =
    lookupMode === "train"
      ? /^\d[\d/а-яa-zієїґ-]*$/i.test(query)
      : query.length >= 2;
  const rows =
    lookupMode &&
    query &&
    validQuery &&
    (lookupMode === "train" || matches.length)
      ? await lookupServices({
          ...(lookupMode === "train"
            ? { number: query }
            : { stationIds: matches.map((station) => station.id) }),
          date,
        })
      : [];
  return (
    <>
      <section
        className="photo-hero photo-hero-integrated"
        aria-labelledby="photo-hero-title"
      >
        <div
          className="photo-hero-visual"
          aria-hidden="true"
          suppressHydrationWarning
        >
          <Image
            src="/images/carpathian-epl2t008-composite-v1.png"
            alt=""
            fill
            priority
            sizes="100vw"
            quality={85}
          />
        </div>
        <div className="container-page photo-hero-content">
          <div className="photo-hero-intro">
            <div className="photo-hero-kicker">
              RAILTRACK UA · ПРИМІСЬКІ ПОДОРОЖІ
            </div>
            <h1 id="photo-hero-title">
              Твій напрямок.
              <br />
              Твій наступний поїзд.
            </h1>
            <p>
              Знайди свій рейс, переглянь зупинки
              <br className="hidden sm:block" /> і вирушай назустріч новим
              місцям.
            </p>
          </div>
          <HomeSearch date={date} query={query}
            stationId={params.stationId ?? (exact.length === 1 ? exact[0].id : undefined)} />
          <div className="photo-hero-footer">
            <span>Прямі рейси · Повні маршрути · Зміни розкладу</span>
          </div>
        </div>
      </section>
      {lookupMode && query && (
        <HomeSearchResults mode={lookupMode} query={query}>
        <section className="container-page py-8" aria-live="polite">
          {!validQuery ? (
            <div className="surface p-5 text-sm text-muted">
              {lookupMode === "station"
                ? "Введіть щонайменше дві літери назви станції."
                : "Введіть номер поїзда цифрами; для складеного номера можна використати /."}
            </div>
          ) : (
            <>
              {lookupMode === "station" && (
                <p className="mb-3 text-sm text-muted">
                  {matches.length
                    ? `Знайдено станцій: ${matches.length}`
                    : "Станцій за таким запитом не знайдено."}
                </p>
              )}
              <ServiceTable
                rows={rows}
                showStation={lookupMode === "station"}
              />
            </>
          )}
        </section>
        </HomeSearchResults>
      )}
      <div className="container-page py-8 space-y-6">
        <RecentSearches />
        <Suspense fallback={<div className="surface p-6 text-sm text-muted">Завантажуємо затримки…</div>}>
          <DelayOverview />
        </Suspense>
        <Suspense fallback={<div className="surface p-6 text-sm text-muted">Завантажуємо зміни розкладу…</div>}>
          <HomeChanges />
        </Suspense>
        <RouteSubscription />
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              href: "/stations",
              title: "Усі станції",
              body: "Знайди свою зупинку та її розклад.",
            },
            {
              href: "/planner",
              title: "Туди й назад",
              body: "Сплануй дорогу і час на власні справи.",
            },
            {
              href: "/changes",
              title: "Зміни руху",
              body: "Повідомлення з датами та джерелами.",
            },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="surface p-6">
              <h2 className="text-lg font-bold">{item.title}</h2>
              <p className="mt-2 text-sm text-muted">{item.body}</p>
              <ArrowRight
                size={20}
                className="mt-5 text-forest"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
        <section className="home-faq" aria-labelledby="home-faq-title">
          <h2 id="home-faq-title">Часті питання</h2>
          <div className="home-faq-grid">
            {[
              ['Як знайти поїзди на моїй станції?', 'Вибери вкладку «Станція», введи назву та дату. У результатах будуть рейси, що зупиняються на знайденій станції.'],
              ['Як знайти рейс за номером?', 'У вкладці «№ поїзда» введи повний номер або його частину. Для парного номера можна використати косу риску, наприклад 831/832.'],
              ['Як працює пошук пересадок?', 'Вкажи станції відправлення й прибуття та дозволь пересадки у фільтрах. У деталях кожного варіанта є місце пересадки й час очікування.'],
              ['Де подивитися всі зупинки?', 'Відкрий «Деталі маршруту» у картці рейсу. Кнопка «Показати всі зупинки поїзда» розгорне повний маршрут.'],
              ['Чому ціна показується «від»?', 'Сума охоплює ділянки, для яких є орієнтовний розрахунок. Вартість регіональних поїздів уточнюй в УЗ.'],
              ['Як повторити попередній пошук?', 'Натисни потрібний напрямок у блоці «Останні пошуки». Історія зберігається в браузері на цьому пристрої.'],
            ].reduce<string[][][]>((columns, item, index) => {
              columns[index % 2].push(item);
              return columns;
            }, [[], []]).map((column, index) => (
              <div className="home-faq-column" key={index}>
                {column.map(([question, answer]) => (
                  <FaqItem key={question} question={question} answer={answer} />
                ))}
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
