from pathlib import Path
from datetime import datetime, timezone
import subprocess
import json
import sys

source = Path(sys.argv[1])

commit = subprocess.check_output(
    ["git", "-C", str(source), "rev-parse", "HEAD"],
    text=True,
).strip()

metadata = {
    "updated_at": datetime.now(timezone.utc).isoformat(),
    "upstream": "v2fly/domain-list-community",
    "upstream_commit": commit,
    "categories": len(list(Path("rules/geosite").glob("*.list"))),
    "sync_interval_hours": 6,
}

Path("docs/metadata.json").write_text(
    json.dumps(metadata, indent=2) + "\n",
    encoding="utf-8",
)

print("Metadata generated successfully")
