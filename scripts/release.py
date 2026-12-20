"""Build an uploadable, executable CloudShell ZIP from the tested bundles."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from io import BytesIO
import json, subprocess, sys

root = Path(__file__).resolve().parents[1]
out = root / '.artifacts' / 'raahat-cloudshell.zip'
dist = root / 'dist'
backend = root / '.artifacts/function/index.js'
html = (dist / 'index.html').read_text(encoding='utf-8')
if '<meta name="raahat-api" content=""' not in html:
    sys.exit('Missing runtime API field. Rebuild the site.')
for asset in ['mark.svg', 'tour.mp4', 'tour.jpg', 'tour.vtt', 'THIRD_PARTY.txt']:
    if not (dist / asset).is_file():
        sys.exit('Missing ' + asset)
code = BytesIO()
with ZipFile(code, 'w', ZIP_DEFLATED) as fn:
    fn.write(backend, 'index.js')
with ZipFile(out, 'w', ZIP_DEFLATED) as bundle:
    bundle.write(root / 'scripts/deploy.py', '__main__.py')
    bundle.write(root / 'scripts/hosting.json', 'hosting.json')
    bundle.write(root / 'template.yaml', 'template.yaml')
    bundle.writestr('function.zip', code.getvalue())
    for file in sorted(dist.rglob('*')):
        if file.is_file():
            if file.suffix.lower() not in {'.html','.js','.css','.svg','.txt','.woff2','.mp4','.jpg','.vtt'}:
                sys.exit(f'Unexpected web asset {file.name}')
            bundle.write(file, 'web/' + file.relative_to(dist).as_posix())
print(out, out.stat().st_size, 'bytes', flush=True)
subprocess.run([sys.executable, str(out), '--check'], check=True)
