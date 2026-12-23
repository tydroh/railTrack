import json, re, time, urllib.request, concurrent.futures
from pathlib import Path
from bs4 import BeautifulSoup

p = Path(__file__).resolve().parent.parent
data = json.loads((p / "data/official-timetable.json").read_text(encoding="utf8"))
base = data["embeddedSource"]


def one(t):
    try:
        raw = urllib.request.urlopen(base + "?tid=" + t["id"], timeout=25).read()
        s = BeautifulSoup(raw, "html.parser")
        notes = []
        counter = s.select_one("#vac_cnt")
        if (
            s.select_one("#tabs-notes") is None
            or counter is None
            or not counter.get_text(strip=True).isdigit()
        ):
            raise ValueError("Unrecognized movement notices page")
        for li in s.select("#tabs-notes li"):
            n = li.select_one(".note")
            meta = li.select_one(".n_descr")
            if not n or not meta:
                continue
            dates = re.findall(r"\d{4}-\d{2}-\d{2}", meta.get_text(" ", strip=True))
            tids = [
                re.search(r"tid=(\d+)", a["href"]).group(1)
                for a in meta.select("a[href]")
                if re.search(r"tid=(\d+)", a["href"])
            ]
            if len(dates) != 2 or not tids:
                raise ValueError("Unrecognized notice scope")
            text = n.get_text(" ", strip=True)
            cancel = []
            if "відміняється курсування" in text.lower():
                m = re.search(
                    r"в доби:\s*([\d\s,таі]+)\s+(січня|лютого|березня|квітня|травня|червня|липня|серпня|вересня|жовтня|листопада|грудня)\s+(20\d{2})",
                    text,
                    re.I,
                )
                if m:
                    month = [
                        "січня",
                        "лютого",
                        "березня",
                        "квітня",
                        "травня",
                        "червня",
                        "липня",
                        "серпня",
                        "вересня",
                        "жовтня",
                        "листопада",
                        "грудня",
                    ].index(m[2].lower()) + 1
                    cancel = [
                        f"{m[3]}-{month:02d}-{int(d):02d}"
                        for d in re.findall(r"\d+", m[1])
                    ]
            notes.append(
                {
                    "description": text,
                    "startsOn": dates[0],
                    "endsOn": dates[1],
                    "tids": tids,
                    "cancelDays": cancel,
                    "sourceUrl": base + "?tid=" + t["id"] + "#tabs-notes",
                }
            )
        if len(notes) != int(counter.get_text(strip=True)):
            raise ValueError("Incomplete notices list")
        return {"tid": t["id"], "notes": notes}
    except Exception as e:
        return {"tid": t["id"], "error": str(e)}


results = []
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
    for i, r in enumerate(ex.map(one, data["trains"])):
        results.append(r)
        if i % 40 == 0:
            print("Checked", i + 1, flush=True)
(p / "data/official-notices.json").write_text(
    json.dumps(
        {
            "checkedAt": __import__("datetime")
            .datetime.now(__import__("datetime").timezone.utc)
            .isoformat(),
            "results": results,
        },
        ensure_ascii=False,
        indent=2,
    ),
    encoding="utf8",
)
print(
    "Complete",
    len(results),
    "errors",
    sum("error" in r for r in results),
    "notices",
    sum(len(r.get("notes", [])) for r in results),
    flush=True,
)
