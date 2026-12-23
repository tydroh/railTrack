import urllib.request, urllib.parse, json, re, time, concurrent.futures, argparse
from pathlib import Path
from bs4 import BeautifulSoup
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parent.parent / "data"
CACHE = ROOT / "official-cache"
CACHE.mkdir(exist_ok=True)
BASE = "https://swrailway.gov.ua/timetable/eltrain3-3/"
from zoneinfo import ZoneInfo

DAY = datetime.now(ZoneInfo("Europe/Kyiv")).date().isoformat()
errors = []
parser = argparse.ArgumentParser()
parser.add_argument("--output", default=str(ROOT / "official-candidate.json"))
args = parser.parse_args()


def fetch(q):
    key = re.sub(r"[^a-zA-Z0-9_-]", "_", q)
    p = CACHE / (key + ".html")
    for attempt in range(2):
        try:
            req = urllib.request.Request(
                BASE + "?" + q,
                headers={"User-Agent": "RailTrackUA/1.0 (public timetable import)"},
            )
            with urllib.request.urlopen(req, timeout=25) as r:
                b = r.read()
            p.write_bytes(b)
            time.sleep(0.2)
            return BeautifulSoup(b, "html.parser")
        except Exception:
            if attempt:
                raise
            time.sleep(1)


def direction(opt):
    rid, name = opt
    try:
        s = fetch("rid=" + rid + "&reverse=0&dateR=0")
        tids = {
            re.search(r"tid=(\d+)", a["href"]).group(1)
            for a in s.select("a[href]")
            if re.search(r"tid=(\d+)", a["href"])
        }
        return {"id": rid, "name": name, "trainIds": sorted(tids)}
    except Exception as e:
        return {"id": rid, "name": name, "error": str(e), "trainIds": []}


def train(tid):
    try:
        s = fetch("tid=" + tid + "&dateR=0")
        rows = []
        for a in s.select("a[href]"):
            m = re.search(r"sid=(\d+)", a["href"])
            if not m:
                continue
            tr = a.find_parent("tr")
            cells = tr.find_all("td", recursive=False)
            if len(cells) != 8:
                continue
            rows.append(
                {
                    "stationCode": m.group(1),
                    "name": a.get_text(" ", strip=True),
                    "arrival": cells[2].get_text(" ", strip=True),
                    "departure": cells[3].get_text(" ", strip=True),
                    "region": cells[5].get_text(" ", strip=True),
                    "distanceKm": (
                        float(cells[7].get_text(strip=True).replace(",", "."))
                        if re.fullmatch(
                            r"\d+(?:[.,]\d+)?", cells[7].get_text(strip=True)
                        )
                        else None
                    ),
                }
            )
        if len(rows) < 2:
            raise ValueError("No complete stop table for selected date")
        img = s.select_one('img[title*="по 20"]')
        if not img:
            raise ValueError("No explicit validity interval")
        dates = re.findall(r"\d{4}-\d{2}-\d{2}", img["title"])
        if len(dates) != 2:
            raise ValueError("Date outside validity")
        cell = img.find_parent("td")
        number = cell.select_one("b").get_text(strip=True)
        calendar = cell.get_text(" ", strip=True).replace(number, "", 1).strip()
        # Import a dated observation only. No inferred recurrence for ambiguous calendars.
        minutes = 0
        for row in rows:
            for key in ["arrival", "departure"]:
                text = row[key]
                if text in ["–", "—", "-", ""]:
                    row[key + "Minutes"] = None
                    continue
                if not re.fullmatch(r"\d{1,2}:\d{2}", text):
                    raise ValueError("Unknown clock " + text)
                h, m = map(int, text.split(":"))
                if h > 23 or m > 59:
                    raise ValueError("Invalid clock")
                val = h * 60 + m
                while val < minutes:
                    val += 1440
                if val - minutes > 1000 and minutes:
                    raise ValueError("Unexpected time rollover")
                minutes = val
                row[key + "Minutes"] = val
        return {
            "id": tid,
            "number": number,
            "title": rows[0]["name"] + " — " + rows[-1]["name"],
            "sourceUrl": BASE + "?tid=" + tid,
            "startsOn": dates[0],
            "endsOn": dates[1],
            "observedDay": DAY,
            "calendarText": calendar,
            "stops": rows,
        }
    except Exception as e:
        return {"id": tid, "error": str(e)}


s = BeautifulSoup(urllib.request.urlopen(BASE, timeout=25).read(), "html.parser")
opts = [
    (o["value"], o.get_text(" ", strip=True))
    for o in s.select("#rid option")
    if o["value"] != "0"
]
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    dirs = list(pool.map(direction, opts))
print("Directions", len(dirs), "failures", sum("error" in d for d in dirs), flush=True)
tids = sorted({t for d in dirs for t in d["trainIds"]})
trains = []
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    for i, t in enumerate(pool.map(train, tids)):
        trains.append(t)
        if i % 25 == 0:
            print("Trains", i + 1, "/", len(tids), flush=True)
out = {
    "sourceUrl": "https://lv.uz.gov.ua/?page_id=24",
    "embeddedSource": BASE,
    "checkedAt": datetime.now(timezone.utc).isoformat(),
    "observedDay": DAY,
    "directions": dirs,
    "trains": [t for t in trains if "error" not in t],
    "excluded": [t for t in trains if "error" in t],
}
if (
    not dirs
    or any("error" in d for d in dirs)
    or out["excluded"]
    or len(out["trains"]) < 1
):
    raise RuntimeError("Incomplete official snapshot; previous data retained")
previous_path = ROOT / "official-timetable.json"
if previous_path.exists():
    previous = json.loads(previous_path.read_text(encoding="utf-8"))
    if (
        len(dirs) < len(previous.get("directions", [])) * 0.8
        or len(out["trains"]) < len(previous.get("trains", [])) * 0.8
    ):
        raise RuntimeError("Unexpected coverage drop; previous data retained")
# The same public coordinate endpoint used by the official map.
coordinates = []
station_ids = sorted({s["stationCode"] for t in out["trains"] for s in t["stops"]})
for start in range(0, len(station_ids), 60):
    group = station_ids[start : start + 60]
    q = urllib.parse.urlencode({"JSON": "get_sids", "sid[]": group}, doseq=True)
    try:
        points = json.loads(urllib.request.urlopen(BASE + "?" + q, timeout=25).read())
        for point in points:
            if str(point.get("sid")) not in group:
                continue
            try:
                lat = float(point["lat"])
                lon = float(point["lng"])
            except (TypeError, ValueError):
                continue
            if -90 <= lat <= 90 and -180 <= lon <= 180 and lat and lon:
                coordinates.append(
                    {
                        "stationCode": str(point["sid"]),
                        "latitude": lat,
                        "longitude": lon,
                    }
                )
    except Exception:
        pass  # Missing map coordinates must not invalidate a complete timetable.
    time.sleep(0.2)
out["coordinates"] = coordinates
output = Path(args.output)
output.parent.mkdir(exist_ok=True, parents=True)
temporary = output.with_suffix(output.suffix + ".tmp")
temporary.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
temporary.replace(output)
print(
    "Complete:",
    len(out["trains"]),
    "trains;",
    len({s["stationCode"] for t in out["trains"] for s in t["stops"]}),
    "stations;",
    len(out["excluded"]),
    "excluded",
    flush=True,
)
