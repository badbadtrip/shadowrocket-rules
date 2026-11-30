from pathlib import Path
import json

SOURCE = Path("rules/geosite")
OUTPUT = Path("docs/catalog.json")

catalog = []

for path in sorted(SOURCE.glob("*.list")):
    lines = path.read_text(encoding="utf-8").splitlines()

    count = sum(
        1 for line in lines
        if line.strip() and not line.startswith("#")
    )

    catalog.append({
        "name": path.stem,
        "count": count
    })

if not catalog:
    raise RuntimeError("No categories found")

OUTPUT.parent.mkdir(exist_ok=True)

OUTPUT.write_text(
    json.dumps(catalog, indent=2) + "\n",
    encoding="utf-8"
)

print(f"Catalog generated: {len(catalog)} categories")
