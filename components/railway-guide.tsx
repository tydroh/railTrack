'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  TrainFront,
  BookOpen,
  MessageCircleQuestion,
  Search,
  ArrowUpRight,
  MapPin,
  Clock3,
  Waypoints,
  ChevronDown,
} from 'lucide-react';
type GuideTrain = {
  id: string;
  number: string;
  title: string;
  calendar: string;
  startsOn: string;
  endsOn: string;
  stops: number;
  sourceUrl: string;
  date: string;
};
const faqs = [
  {
    q: 'Як часто оновлюються розклади?',
    a: 'Повний офіційний знімок автоматично перевіряється кожні 6 годин, доки запущена локальна система. При зміні створюється нова версія; при збої зберігається остання успішна. Оголошення перевіряються раз на 15 хвилин, затримки — приблизно кожні 30 секунд. Адміністратор може запустити перевірку вручну.',
    href: 'https://lv.uz.gov.ua/?page_id=24',
    link: 'Офіційне джерело',
  },
  {
    q: 'Як подивитися всі зупинки поїзда?',
    a: 'У результатах пошуку натисніть «Деталі маршруту». Побачите повний шлях поїзда, час прибуття й відправлення, стоянки та вашу станцію виходу.',
    href: '/search',
    link: 'Знайти поїзд',
  },
  {
    q: 'Чому сьогодні поїзда вже немає в пошуку?',
    a: 'На сьогодні показуємо рейси, які за розкладом ще не вирушили зі станції вашої посадки. Також враховуємо календарі курсування й внесені скасування. У довідковій таблиці станції можна переглянути весь день.',
    href: '/lookup?mode=station',
    link: 'Розклад станції',
  },
  {
    q: 'Чи означає відсутність повідомлення, що затримки немає?',
    a: 'Ні. Відсутність повідомлення не підтверджує рух за розкладом. Показуємо лише доступні підтверджені дані джерела й не вигадуємо поточний статус.',
    href: 'https://uz-vezemo.uz.gov.ua/suburban-delayform',
    link: 'Перевірити на сайті УЗ',
  },
  {
    q: 'Як перейти між львівськими вокзалами?',
    a: 'Пошук враховує пішу пересадку між Львів-Головним і Львів-Приміським. У плануванні закладено орієнтовно 15 хв на перехід та загалом щонайменше 25 хв на стикування із запасом на посадку. Фактичний час залежить від вашого темпу й виходу з платформи.',
    href: '/map',
    link: 'Відкрити карту',
  },
  {
    q: 'Як дізнаватися про зміни у своєму маршруті?',
    a: 'Увійдіть, збережіть напрямок і залиште «Стежимо за змінами» увімкненим. Нові оголошення з’являться у дзвіночку. Джерело перевіряється раз на 15 хвилин, відкритий застосунок — кожні 30 секунд. Це повідомлення всередині RailTrack UA.',
    href: '/favorites',
    link: 'Мої маршрути',
  },
  {
    q: 'Що означає зірочка біля номера поїзда?',
    a: 'Є підтверджене оголошення або зміна опублікованої версії розкладу. Натисніть зірочку, щоб побачити дати, подробиці та першоджерело. Майбутня зміна позначається окремо.',
    href: '/changes',
    link: 'Переглянути зміни',
  },
  {
    q: 'Чи показує карта, де зараз поїзд?',
    a: 'Карта показує станції та схему маршруту. Лінії з’єднують зупинки й не повторюють точну геометрію колій. Рух поїзда наживо тут не відстежується.',
    href: '/map',
    link: 'Карта маршрутів',
  },
  {
    q: 'Звідки взято розклад і кілометри?',
    a: 'З доступних офіційних розкладів Львівської залізниці. У деталях рейсу є посилання та дата перевірки. Кілометри показані від початкової станції поїзда; джерело попереджає, що тарифні відстані можуть бути приблизними. Якщо даних немає, показуємо «—».',
    href: 'https://lv.uz.gov.ua/?page_id=24',
    link: 'Офіційне джерело',
  },
];
export function RailwayGuide({ trains }: { trains: GuideTrain[] }) {
  const [tab, setTab] = useState('trains'),
    [query, setQuery] = useState(''),
    [faqQuery, setFaqQuery] = useState(''),
    [limit, setLimit] = useState(12);
  const filtered = trains.filter((t) =>
    (t.number + ' ' + t.title).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const questions = faqs.filter((f) =>
    (f.q + ' ' + f.a).toLowerCase().includes(faqQuery.trim().toLowerCase()),
  );
  const tabs = [
    { id: 'trains', name: 'Поїзди й напрямки', icon: TrainFront },
    { id: 'basics', name: 'Корисно знати', icon: BookOpen },
    { id: 'faq', name: 'Запитання й відповіді', icon: MessageCircleQuestion },
  ];
  function key(e: React.KeyboardEvent) {
    const at = tabs.findIndex((t) => t.id === tab);
    let index: number;
    if (e.key === 'ArrowRight') index = (at + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') index = (at + tabs.length - 1) % tabs.length;
    else if (e.key === 'Home') index = 0;
    else if (e.key === 'End') index = tabs.length - 1;
    else return;
    e.preventDefault();
    setTab(tabs[index].id);
    document.getElementById('guide-tab-' + tabs[index].id)?.focus();
  }
  return (
    <>
      <div className="guide-tabs" role="tablist" aria-label="Розділи довідника" onKeyDown={key}>
        {tabs.map(({ id, name, icon: Icon }) => (
          <button
            role="tab"
            type="button"
            key={id}
            id={'guide-tab-' + id}
            aria-controls={'guide-panel-' + id}
            aria-selected={tab === id}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
          >
            <Icon size={18} />
            {name}
          </button>
        ))}
      </div>
      <section
        role="tabpanel"
        id="guide-panel-trains"
        aria-labelledby="guide-tab-trains"
        hidden={tab !== 'trains'}
      >
        <div className="guide-section-top">
          <div>
            <h2>Поїзди у наявних розкладах</h2>
            <p>
              Напрямки та календарі з офіційного джерела. Курсування перевіряйте на потрібну дату.
            </p>
          </div>
          <Link className="btn btn-light" href="/lookup?mode=train">
            <TrainFront size={16} /> За номером
          </Link>
        </div>
        <label className="guide-search">
          <Search size={18} />
          <input
            aria-label="Пошук поїзда або напрямку"
            placeholder="Номер поїзда або напрямок, наприклад Дрогобич"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(12);
            }}
          />
        </label>
        <p className="guide-count">Знайдено напрямків: {filtered.length}</p>
        <div className="guide-trains">
          {filtered.slice(0, limit).map((t) => (
            <article className="surface guide-train" key={t.id}>
              <span className="guide-train-number">№ {t.number}</span>
              <h3>
                <Link href={`/trains/${t.id}?date=${t.date}`}>{t.title}</Link>
              </h3>
              <div className="guide-train-meta">
                <span>
                  <Clock3 size={14} />
                  {t.calendar}
                </span>
                <span>
                  <MapPin size={14} />
                  {t.stops} зупинок
                </span>
              </div>
              <p className="guide-validity">
                {t.startsOn.split('-').reverse().join('.')} —{' '}
                {t.endsOn.split('-').reverse().join('.')}
              </p>
              <Link className="guide-train-link" href={`/trains/${t.id}?date=${t.date}`}>
                Зупинки та розклад <ArrowUpRight size={15} />
              </Link>
            </article>
          ))}
        </div>
        {!filtered.length && (
          <div className="surface guide-empty">
            За таким запитом поїздів не знайдено. Спробуйте номер або іншу частину назви.
          </div>
        )}
        {filtered.length > limit && (
          <button className="btn btn-light guide-more" onClick={() => setLimit((n) => n + 12)}>
            Показати ще 12
          </button>
        )}
        <p className="guide-note">
          Це перелік рейсів, а не моделей рухомого складу: тип електропоїзда та кількість вагонів у
          використаному джерелі не зазначені.
        </p>
      </section>
      <section
        role="tabpanel"
        id="guide-panel-basics"
        aria-labelledby="guide-tab-basics"
        hidden={tab !== 'basics'}
      >
        <div className="guide-section-top">
          <div>
            <h2>Перед першою поїздкою</h2>
            <p>Коротко про позначення й те, як читати маршрут.</p>
          </div>
        </div>
        <div className="guide-basics">
          {[
            {
              icon: MapPin,
              title: 'Що означає «з.п.»',
              text: 'Це скорочення «зупинний пункт». У пошуку достатньо почати вводити саму назву, наприклад «Болехівці».',
            },
            {
              icon: Clock3,
              title: 'Прибуття, відправлення, стоянка',
              text: 'Прибуття — коли поїзд прибуває на зупинку, відправлення — коли рушає далі. Стоянка — проміжок між ними. Для посадки орієнтуйтеся на відправлення.',
            },
            {
              icon: Waypoints,
              title: 'Звідки рахуються кілометри',
              text: 'Біля зупинок показана відстань від початкової станції повного маршруту поїзда. Вона не починається заново на станції вашої посадки.',
            },
            {
              icon: TrainFront,
              title: 'Прямий рейс або пересадка',
              text: 'Прямий рейс проходить вашу ділянку одним поїздом. Якщо дозволити пересадки, побачите кожен поїзд окремо, час до наступного й піший перехід, коли він потрібний.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <article className="surface guide-basic" key={title}>
              <span className="guide-basic-icon">
                <Icon size={23} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <div className="guide-help-links">
          <Link href="/search">Спланувати поїздку →</Link>
          <Link href="/map">Подивитися карту →</Link>
          <Link href="https://lv.uz.gov.ua/?page_id=24" target="_blank" rel="noopener noreferrer">
            Офіційний розклад ↗
          </Link>
        </div>
      </section>
      <section
        role="tabpanel"
        id="guide-panel-faq"
        aria-labelledby="guide-tab-faq"
        hidden={tab !== 'faq'}
      >
        <div className="guide-section-top">
          <div>
            <h2>Запитання й відповіді</h2>
            <p>Знайдіть потрібне пояснення без довгих інструкцій.</p>
          </div>
        </div>
        <label className="guide-search">
          <Search size={18} />
          <input
            aria-label="Пошук у запитаннях"
            placeholder="Наприклад: пересадка, затримка, карта"
            value={faqQuery}
            onChange={(e) => setFaqQuery(e.target.value)}
          />
        </label>
        <div className="guide-faq">
          {questions.map((f) => (
            <details className="surface" key={f.q}>
              <summary>
                {f.q}
                <ChevronDown size={17} />
              </summary>
              <div>
                <p>{f.a}</p>
                <Link
                  href={f.href}
                  target={f.href.startsWith('https') ? '_blank' : undefined}
                  rel={f.href.startsWith('https') ? 'noopener noreferrer' : undefined}
                >
                  {f.link} →
                </Link>
              </div>
            </details>
          ))}
        </div>
        {!questions.length && (
          <p className="guide-empty">Такого запитання ще немає. Спробуйте інше слово.</p>
        )}
      </section>
    </>
  );
}
