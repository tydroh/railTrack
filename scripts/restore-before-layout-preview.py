from pathlib import Path
import json,shutil
root=Path(__file__).resolve().parent.parent;b=root/'design-backups/before-layout-preview-20261110'
for rel in json.loads((b/'manifest.json').read_text(encoding='utf8')):shutil.copy2(b/rel,root/rel)
print('Layout preview reverted. Rebuild and restart.')
