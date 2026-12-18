"""Gera o ZIP portátil após npm run build. Requer apenas Python 3."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

root = Path(__file__).resolve().parent.parent
files = {
    'Modem-Studio.html': 'dist-offline/index.html',
    'Licencas/Three.txt': 'node_modules/three/LICENSE',
    'Licencas/Lucide.txt': 'node_modules/lucide/LICENSE',
    'Licencas/Inter.txt': 'node_modules/@fontsource-variable/inter/LICENSE',
}
archive = root / 'docs/Modem-Studio.zip'
with ZipFile(archive, 'w') as bundle:
    for name, source in files.items():
        bundle.writestr(ZipInfo(name), (root / source).read_bytes(), compress_type=ZIP_DEFLATED)
with ZipFile(archive) as bundle:
    assert bundle.testzip() is None
    assert bundle.read('Modem-Studio.html') == (root / files['Modem-Studio.html']).read_bytes()
