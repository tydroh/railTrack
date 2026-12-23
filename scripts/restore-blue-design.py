from pathlib import Path
import json,shutil
root=Path(__file__).resolve().parent.parent
backup=root/'design-backups'/'blue-before-orange-20261110'
files=json.loads((backup/'manifest.json').read_text(encoding='utf8'))
for rel in files:shutil.copy2(backup/rel,root/rel)
print('Previous blue design restored. Rebuild and restart the app.')
