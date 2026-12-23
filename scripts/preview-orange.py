from pathlib import Path
import re, colorsys, json, shutil, datetime

root = Path.cwd()
backup = root / "design-backups" / "blue-before-orange-20261110"
backup.mkdir(parents=True, exist_ok=True)
files = (
    [root / "tailwind.config.ts", root / "app/globals.css"]
    + list((root / "app").rglob("*.tsx"))
    + list((root / "components").rglob("*.tsx"))
)
primary = {
    "1754d1": "b94314",
    "1042aa": "963510",
    "142340": "30251f",
    "f4f6fa": "f8f5ef",
    "65718a": "75695f",
    "dfe5f0": "e8dfd4",
    "eaf0fe": "fcebdd",
    "56709a": "90664d",
    "eef2f8": "f1e9df",
}


def color(m):
    text = m.group()[1:]
    n = len(text)
    if n not in (3, 4, 6, 8):
        return m.group()
    rgb = text[:3] if n in (3, 4) else text[:6]
    rgb = "".join(c * 2 for c in rgb) if len(rgb) == 3 else rgb
    alpha = text[3:] if n == 4 else text[6:]
    alpha = "".join(c * 2 for c in alpha) if n == 4 else alpha
    if rgb.lower() in primary:
        return "#" + primary[rgb.lower()] + alpha
    r, g, b = [int(rgb[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if 195 <= h * 360 <= 255 and s > 0.09:
        hue = 24 / 360
        sat = min(0.82, s * 0.82) if l < 0.85 else min(0.75, s * 0.8)
        hue = 27 / 360 if l > 0.87 else hue
        rr = colorsys.hls_to_rgb(hue, l, sat)
        return "#" + "".join(f"{round(c*255):02x}" for c in rr) + alpha
    return m.group()


changed = []
for f in files:
    old = f.read_text(encoding="utf8")
    new = re.sub(r"#[0-9a-fA-F]{3,8}(?![0-9a-fA-F])", color, old)
    if old != new:
        rel = f.relative_to(root)
        dest = backup / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, dest)
        f.write_text(new, encoding="utf8")
        changed.append(str(rel))
p = root / "app/globals.css"
s = p.read_text(encoding="utf8")
s += """
/* Orange preview: cream paper, terracotta accents, restrained geometry. */
:root{--forest:#b94314;--ink:#30251f;--muted:#75695f;--paper:#f8f5ef;--line:#e8dfd4}::selection{background:#f9d4b3;color:#502714}.hero-sheen{background:linear-gradient(115deg,#f5e5d2 0%,#fbf7ef 65%,#f8f5ef 100%)}.surface{border-radius:12px;box-shadow:0 3px 16px #59301a04}.btn{border-radius:8px}.btn-primary{background:#b94314;box-shadow:0 3px 8px #a8471519}.btn-primary:hover{background:#963510}.btn-light{border-color:#e5d6c7;color:#9b3914}.btn-light:hover{background:#fbf0e5}.btn-soft{background:#fcebdd;color:#a53c12}.field{background:#fffcf8;border-color:#e4d8ca;border-radius:8px}.field:focus{border-color:#b94314;box-shadow:0 0 0 3px #b9431414}.field::placeholder{color:#9b8c7e}.btn:focus-visible,a:focus-visible,summary:focus-visible{outline-color:#b94314}.search-panel{box-shadow:0 6px 24px #57341a06}.search-modes a{border-radius:7px}.search-modes a[aria-current=page]{background:#b94314;color:#fff;border-color:#b94314}.stops-table-scroll{border-radius:10px}.stops-table .stop-emphasis{background:#fcf0e3!important}.stops-table .stop-emphasis .stop-station,.stops-table .stop-emphasis .stop-clock{color:#963510}.stop-emphasis .stop-rail-dot{background:#b94314;border-color:#b94314;box-shadow:0 0 0 4px #f5ddc6}.stops-table .stop-station small{background:#f7dfc9;color:#8d421e}.result-card{border-radius:14px}.change-popover{border-radius:12px}@media(max-width:640px){.surface{border-radius:12px}.stops-table .stop-emphasis .stop-station{background:#fcf0e3!important}}
"""
p.write_text(s, encoding="utf8")
(backup / "manifest.json").write_text(
    json.dumps(changed, ensure_ascii=False, indent=2), encoding="utf8"
)
print("Backed up and recolored", len(changed), "files")
