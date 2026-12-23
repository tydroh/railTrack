from pathlib import Path
import json,shutil
root=Path(__file__).resolve().parent.parent;b=root/'design-backups/before-integrated-epl2t008-20261111'
for rel in json.loads((b/'manifest.json').read_text(encoding='utf8')):shutil.copy2(b/rel,root/rel)
print('Previous photo/header design restored. Rebuild and restart.')
