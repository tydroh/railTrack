from pathlib import Path
import shutil,json
root=Path(__file__).resolve().parent.parent;b=root/'design-backups/before-photo-hero-20261110'
for rel in json.loads((b/'manifest.json').read_text(encoding='utf8')):shutil.copy2(b/rel,root/rel)
print('Previous homepage restored. Rebuild and restart.')
