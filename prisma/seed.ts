import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { dayDate, minutesOfClock } from "../lib/dates";

const prisma = new PrismaClient();
const stations: [string, string, string, number, number][] = [
  ["LVIV", "Львів", "lviv", 49.8397, 24.0297],
  ["LVIV-PR", "Львів-Приміський", "lviv-prymiskyi", 49.8382, 24.0104],
  ["PIDZAMCHE", "Підзамче", "pidzamche", 49.8536, 24.0445],
  ["SKNYLIV", "Скнилів", "sknyliv", 49.8134, 23.9523],
  ["PUSTOMYTY", "Пустомити", "pustomyty", 49.7172, 23.9076],
  [
    "MYKOLAIV",
    "Миколаїв-Дністровський",
    "mykolaiv-dnistrovskyi",
    49.5261,
    23.9846,
  ],
  ["STRYI", "Стрий", "stryi", 49.2625, 23.8474],
  ["DROHOBYCH", "Дрогобич", "drohobych", 49.3504, 23.5056],
  ["TRUSKAVETS", "Трускавець", "truskavets", 49.2782, 23.5061],
  ["SAMBIR", "Самбір", "sambir", 49.5159, 23.199],
  ["HORODOK", "Городок-Львівський", "horodok-lvivskyi", 49.7811, 23.6499],
  ["MOSTYSKA", "Мостиська", "mostyska", 49.7949, 23.1515],
  ["ZOLOCHIV", "Золочів", "zolochiv", 49.8061, 24.8941],
  ["TERNOPIL", "Тернопіль", "ternopil", 49.5535, 25.595],
];

type DemoRoute = {
  number: string;
  title: string;
  days: string;
  stops: [string, string | null, string | null][];
};
// IMPORTANT: all times below are deliberately fabricated demo data, NOT actual UZ schedules.
const routes: DemoRoute[] = [
  {
    number: "DEMO-101",
    title: "Львів — Трускавець",
    days: "1111111",
    stops: [
      ["LVIV", "06:40", "06:40"],
      ["PUSTOMYTY", "07:05", "07:07"],
      ["STRYI", "08:05", "08:11"],
      ["DROHOBYCH", "08:45", "08:49"],
      ["TRUSKAVETS", "09:14", "09:14"],
    ],
  },
  {
    number: "DEMO-102",
    title: "Львів — Стрий",
    days: "1111100",
    stops: [
      ["LVIV", "07:20", "07:20"],
      ["SKNYLIV", "07:34", "07:36"],
      ["PUSTOMYTY", "07:57", "07:59"],
      ["STRYI", "08:35", "08:35"],
    ],
  },
  {
    number: "DEMO-103",
    title: "Стрий — Трускавець",
    days: "1111111",
    stops: [
      ["STRYI", "08:52", "08:52"],
      ["DROHOBYCH", "09:25", "09:29"],
      ["TRUSKAVETS", "09:55", "09:55"],
    ],
  },
  {
    number: "DEMO-104",
    title: "Львів — Самбір",
    days: "1111111",
    stops: [
      ["LVIV", "07:10", "07:10"],
      ["HORODOK", "07:47", "07:50"],
      ["SAMBIR", "08:35", "08:35"],
    ],
  },
  {
    number: "DEMO-105",
    title: "Самбір — Дрогобич",
    days: "1111111",
    stops: [
      ["SAMBIR", "08:54", "08:54"],
      ["DROHOBYCH", "09:45", "09:45"],
    ],
  },
  {
    number: "DEMO-106",
    title: "Дрогобич — Львів",
    days: "1111111",
    stops: [
      ["DROHOBYCH", "12:10", "12:10"],
      ["STRYI", "12:48", "12:54"],
      ["PUSTOMYTY", "13:37", "13:39"],
      ["LVIV", "14:05", "14:05"],
    ],
  },
  {
    number: "DEMO-107",
    title: "Трускавець — Львів",
    days: "1111111",
    stops: [
      ["TRUSKAVETS", "18:20", "18:20"],
      ["DROHOBYCH", "18:44", "18:48"],
      ["STRYI", "19:25", "19:30"],
      ["PUSTOMYTY", "20:10", "20:12"],
      ["LVIV", "20:42", "20:42"],
    ],
  },
  {
    number: "DEMO-108",
    title: "Львів — Мостиська",
    days: "1111111",
    stops: [
      ["LVIV", "10:15", "10:15"],
      ["HORODOK", "10:51", "10:54"],
      ["MOSTYSKA", "11:45", "11:45"],
    ],
  },
  {
    number: "DEMO-109",
    title: "Львів — Стрий (денний)",
    days: "1111111",
    stops: [
      ["LVIV", "12:20", "12:20"],
      ["PUSTOMYTY", "12:45", "12:47"],
      ["MYKOLAIV", "13:16", "13:18"],
      ["STRYI", "13:55", "13:55"],
    ],
  },
  {
    number: "DEMO-110",
    title: "Стрий — Львів",
    days: "1111111",
    stops: [
      ["STRYI", "17:20", "17:20"],
      ["MYKOLAIV", "17:57", "17:59"],
      ["PUSTOMYTY", "18:27", "18:29"],
      ["LVIV", "18:55", "18:55"],
    ],
  },
  {
    number: "DEMO-111",
    title: "Львів — Золочів",
    days: "1111111",
    stops: [
      ["LVIV", "16:15", "16:15"],
      ["PIDZAMCHE", "16:26", "16:28"],
      ["ZOLOCHIV", "17:45", "17:45"],
    ],
  },
  {
    number: "DEMO-112",
    title: "Золочів — Львів",
    days: "1111111",
    stops: [
      ["ZOLOCHIV", "19:00", "19:00"],
      ["PIDZAMCHE", "20:12", "20:15"],
      ["LVIV", "20:28", "20:28"],
    ],
  },
  {
    number: "DEMO-113",
    title: "Львів — Самбір (вечірній)",
    days: "1111111",
    stops: [
      ["LVIV", "15:40", "15:40"],
      ["HORODOK", "16:20", "16:22"],
      ["SAMBIR", "17:09", "17:09"],
    ],
  },
  {
    number: "DEMO-114",
    title: "Самбір — Львів",
    days: "1111111",
    stops: [
      ["SAMBIR", "20:10", "20:10"],
      ["HORODOK", "20:52", "20:54"],
      ["LVIV", "21:36", "21:36"],
    ],
  },
  {
    number: "DEMO-115",
    title: "Львів — Тернопіль",
    days: "1111111",
    stops: [
      ["LVIV", "08:10", "08:10"],
      ["PIDZAMCHE", "08:21", "08:23"],
      ["ZOLOCHIV", "09:33", "09:36"],
      ["TERNOPIL", "10:45", "10:45"],
    ],
  },
  {
    number: "DEMO-116",
    title: "Тернопіль — Львів",
    days: "1111111",
    stops: [
      ["TERNOPIL", "17:00", "17:00"],
      ["ZOLOCHIV", "18:06", "18:09"],
      ["PIDZAMCHE", "19:19", "19:21"],
      ["LVIV", "19:33", "19:33"],
    ],
  },
];

async function main() {
  for (const [code, name, slug, lat, lon] of stations) {
    await prisma.station.upsert({
      where: { code },
      update: {},
      create: { code, name, slug, latitude: lat, longitude: lon },
    });
  }
  let source = await prisma.dataSource.findFirst({
    where: { name: "Демонстраційний набір RailTrack UA" },
  });
  if (!source)
    source = await prisma.dataSource.create({
      data: {
        name: "Демонстраційний набір RailTrack UA",
        kind: "DEMO",
        verified: false,
      },
    });
  for (const route of routes) {
    let train = await prisma.train.findFirst({
      where: { number: route.number },
    });
    if (!train)
      train = await prisma.train.create({
        data: {
          number: route.number,
          title: route.title,
          type: "Приміський (демо)",
          active: false,
        },
      });
    const count = await prisma.schedule.count({ where: { trainId: train.id } });
    if (count > 0) continue;
    const routeRow = await prisma.trainRoute.create({
      data: { trainId: train.id, name: route.title },
    });
    for (let i = 0; i < route.stops.length; i++) {
      const [stationCode, arrival, departure] = route.stops[i];
      const station = await prisma.station.findUniqueOrThrow({
        where: { code: stationCode },
      });
      await prisma.routeStop.create({
        data: {
          routeId: routeRow.id,
          stationId: station.id,
          sequence: i + 1,
          arrivalMinutes:
            i === 0 ? null : arrival ? minutesOfClock(arrival) : null,
          departureMinutes:
            i === route.stops.length - 1
              ? null
              : departure
                ? minutesOfClock(departure)
                : null,
        },
      });
    }
    const calendar = await prisma.serviceCalendar.create({
      data: {
        name: `Календар ${route.number}`,
        weekdays: route.days,
        startsOn: dayDate("2026-01-01"),
        endsOn: dayDate("2028-12-31"),
      },
    });
    await prisma.schedule.create({
      data: {
        trainId: train.id,
        routeId: routeRow.id,
        calendarId: calendar.id,
        sourceId: source.id,
        startsOn: dayDate("2026-01-01"),
        endsOn: dayDate("2028-12-31"),
        version: 1,
        status: "DRAFT",
        note: "Синтетичні дані виключно для демонстрації алгоритмів.",
      },
    });
  }
  const notices = await prisma.changeNotice.count();
  if (!notices) {
    await prisma.changeNotice.create({
      data: {
        title: "Демонстраційні графіки",
        description:
          "Наведені на сайті рейси DEMO-* і їхній час вигадані для перевірки функціоналу. Не використовуйте їх для планування реальних поїздок.",
        kind: "INFO",
        verified: false,
        active: true,
      },
    });
  }
  console.log(
    `Демонстраційні дані: ${stations.length} станцій і ${routes.length} рейсів. Розклади ВИГАДАНІ.`,
  );
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
