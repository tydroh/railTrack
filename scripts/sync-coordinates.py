import json, urllib.request, urllib.parse, time
from pathlib import Path
from datetime import datetime, timezone

p = Path(__file__).resolve().parent.parent
d = json.loads((p / "data/official-timetable.json").read_text(encoding="utf8"))
ids = sorted({s["stationCode"] for t in d["trains"] for s in t["stops"]})
base = d["embeddedSource"]
points = []
errors = []
for i in range(0, len(ids), 50):
    group = ids[i : i + 50]
    q = urllib.parse.urlencode({"JSON": "get_sids", "sid[]": group}, doseq=True)
    try:
        data = json.loads(urllib.request.urlopen(base + "?" + q, timeout=25).read())
        if not isinstance(data, list):
            raise ValueError("Unexpected coordinate response")
        for s in data:
            if str(s.get("sid")) not in group:
                raise ValueError("Unexpected station ID")
            try:
                lat = float(s["lat"])
                lon = float(s["lng"])
            except (TypeError, ValueError):
                continue
            if -90 <= lat <= 90 and -180 <= lon <= 180 and lat and lon:
                points.append(
                    {
                        "id": "uz-station-" + str(s["sid"]),
                        "latitude": lat,
                        "longitude": lon,
                        "name": s.get("name", ""),
                    }
                )
    except Exception as e:
        errors.append({"ids": group, "error": str(e)})
    time.sleep(0.2)
(p / "data/official-coordinates.json").write_text(
    json.dumps(
        {
            "sourceUrl": base,
            "checkedAt": datetime.now(timezone.utc).isoformat(),
            "requested": len(ids),
            "points": points,
            "errors": errors,
        },
        ensure_ascii=False,
        indent=2,
    ),
    encoding="utf8",
)
print(json.dumps({"requested": len(ids), "points": len(points), "errors": len(errors)}))
