from pathlib import Path
import json

root = Path("docs/icons")
output = Path("docs/icons.json")

icons = {}

for folder, kind in [
    (root, "mono"),
    (root / "mono", "mono"),
    (root / "color", "color"),
]:
    for file in sorted(folder.glob("*.svg")):
        icons[file.stem.lower()] = {
            "path": file.relative_to("docs").as_posix(),
            "type": kind,
        }

output.write_text(
    json.dumps(icons, indent=2, sort_keys=True) + "\n",
    encoding="utf-8",
)

print(f"Unique icons: {len(icons)}")
