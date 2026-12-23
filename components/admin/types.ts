export type Station = {
  id: string;
  name: string;
  nameEn: string | null;
  code: string;
  slug: string;
  region: string;
  aliases: string;
  latitude: number | null;
  longitude: number | null;
};

export type Schedule = {
  id: string;
  trainId: string;
  version: number;
  status: string;
  startsOn: string;
  endsOn: string;
  note: string;
  train: { number: string; title: string };
  calendar: { id: string; weekdays: string; exceptions: unknown[] };
  route: {
    stops: {
      sequence: number;
      distanceKm: number | null;
      arrivalMinutes: number | null;
      departureMinutes: number | null;
      station: { name: string; code: string };
    }[];
  };
  source: { id: string; name: string; verified: boolean; url: string | null; kind: string };
};

export type RunAction = (fn: () => Promise<unknown>) => Promise<boolean>;
