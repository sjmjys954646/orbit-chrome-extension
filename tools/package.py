"""Build a Chrome Web Store upload from extension/ only."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json

root = Path(__file__).resolve().parents[1]
extension = root / "extension"
manifest = json.loads((extension / "manifest.json").read_text(encoding="utf-8"))
files = {"manifest.json", manifest["background"]["service_worker"], *manifest["icons"].values()}
files.update({"sync.js", manifest["options_page"], "options.css", "options.js"})
for block in manifest["content_scripts"]:
    files.update(block.get("js", []))
    files.update(block.get("css", []))
output = root / "dist" / f"orbit-chrome-{manifest['version']}.zip"
output.parent.mkdir(exist_ok=True)
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for name in sorted(files):
        archive.write(extension / name, name)
    archive.write(root / "LICENSE", "LICENSE")
print(output)
