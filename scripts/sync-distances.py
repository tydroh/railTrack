import json, re, time, urllib.request, concurrent.futures
from pathlib import Path
from bs4 import BeautifulSoup
from datetime import datetime, timezone

p = Path(__file__).resolve().parent.parent
d = json.loads((p / "data/official-timetable.json").read_text(encoding="utf8"))
base = d["embeddedSource"]


def one(t):
    try:
        s = BeautifulSoup(
            urllib.request.urlopen(
                base + "?tid=" + t["id"] + "&dateR=0", timeout=25
            ).read(),
            "html.parser",
        )
        rows = []
        for a in s.select("a[href]"):
            m = re.search(r"[?&]sid=(\d+)", a["href"])
            if not m:
                continue
            cs = a.find_parent("tr").find_all("td", recursive=False)
            if len(cs) != 8:
                continue
            raw = cs[7].get_text(" ", strip=True).replace(",", ".")
            km = float(raw) if re.fullmatch(r"\d+(?:\.\d+)?", raw) else None
            rows.append({"stationCode": m[1], "distanceKm": km})
        if [r["stationCode"] for r in rows] != [s["stationCode"] for s in t["stops"]]:
            raise ValueError("Route differs from imported version")
        known = [r["distanceKm"] for r in rows if r["distanceKm"] is not None]
        if any(b < a for a, b in zip(known, known[1:])):
            raise ValueError("Distance goes backwards")
        return {"id": t["id"], "sourceUrl": t["sourceUrl"], "stops": rows}
    except Exception as e:
        return {"id": t["id"], "error": str(e)}


results = []
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
    for i, r in enumerate(ex.map(one, d["trains"])):
        results.append(r)
        if i % 50 == 0:
            print("Checked", i + 1, flush=True)
(p / "data/official-distances.json").write_text(
    json.dumps(
        {"checkedAt": datetime.now(timezone.utc).isoformat(), "results": results},
        ensure_ascii=False,
        indent=2,
    ),
    encoding="utf8",
)
print("Done", len(results), "errors", sum("error" in r for r in results), flush=True)
