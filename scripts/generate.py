from pathlib import Path
from functools import lru_cache
import sys

SOURCE = Path(sys.argv[1])
OUTPUT = Path("rules")
GEOSITE = OUTPUT / "geosite"

ALIASES = {
    "OpenAI": "openai",
    "Anthropic": "anthropic",
    "Gemini": "google-deepmind",
    "Spotify": "spotify",
    "AI-All": "category-ai-!cn",
}

TYPES = {
    "domain": "DOMAIN-SUFFIX",
    "full": "DOMAIN",
    "keyword": "DOMAIN-KEYWORD",
}

RAW_URL = (
    "https://raw.githubusercontent.com/"
    "badbadtrip/shadowrocket-rules/main"
)

skipped_regex = set()


@lru_cache(maxsize=None)
def resolve(name, stack=(), filters=()):
    if name in stack:
        raise RuntimeError(f"Circular include: {name}")

    rules = set()

    for raw in (SOURCE / name).read_text(
        encoding="utf-8"
    ).splitlines():

        line = raw.split("#", 1)[0].strip()

        if not line:
            continue

        parts = line.split()
        value = parts[0]

        attrs = {
            p[1:] for p in parts[1:]
            if p.startswith("@")
        }

        if value.startswith("include:"):
            nested = value.split(":", 1)[1]

            rules.update(
                resolve(
                    nested,
                    (*stack, name),
                    (*filters, *sorted(attrs)),
                )
            )
            continue

        if any(
            (f[1:] in attrs)
            if f.startswith("-")
            else (f not in attrs)
            for f in filters
        ):
            continue

        kind, sep, domain = value.partition(":")

        if not sep:
            kind, domain = "domain", value

        if kind == "regexp":
            skipped_regex.add((name, domain))
            continue

        if kind not in TYPES:
            raise ValueError(f"Unsupported rule: {value}")

        rules.add(f"{TYPES[kind]},{domain}")

    return frozenset(rules)


def render(source, rules):
    return (
        "# Source: v2fly/domain-list-community\n"
        f"# Category: {source}\n"
        f"# Rules: {len(rules)}\n"
        + "\n".join(sorted(rules))
        + "\n"
    )


if not SOURCE.is_dir():
    raise RuntimeError(f"Source not found: {SOURCE}")

categories = sorted(
    p.name for p in SOURCE.iterdir()
    if p.is_file() and not p.name.startswith(".")
)

if not categories:
    raise RuntimeError("No upstream categories found")

generated = {}
catalog = []
empty = []

for name in categories:
    rules = resolve(name)

    if not rules:
        empty.append(name)
        continue

    path = GEOSITE / f"{name}.list"
    generated[path] = render(name, rules)
    catalog.append((name, len(rules)))

aliases = []

for target, source in ALIASES.items():
    rules = resolve(source)

    if not rules:
        raise RuntimeError(f"Empty alias: {target}")

    path = OUTPUT / f"{target}.list"
    generated[path] = render(source, rules)
    aliases.append((target, source, len(rules)))

OUTPUT.mkdir(exist_ok=True)
GEOSITE.mkdir(exist_ok=True)

for path, content in generated.items():
    path.write_text(content, encoding="utf-8")

for path in GEOSITE.glob("*.list"):
    if path not in generated:
        path.unlink()

readme = [
    "# Shadowrocket Rules",
    "",
    "Automatically generated from "
    "[v2fly/domain-list-community]"
    "(https://github.com/v2fly/domain-list-community).",
    "",
    "Updated every 6 hours via GitHub Actions.",
    "",
    "## Statistics",
    "",
    f"- Generated categories: {len(catalog)}",
    f"- Compatibility aliases: {len(aliases)}",
    f"- Empty categories skipped: {len(empty)}",
    f"- Unsupported regex rules skipped: {len(skipped_regex)}",
    "",
    "## Quick subscriptions",
    "",
    "| Name | Source | Rules | Subscription |",
    "| --- | --- | ---: | --- |",
]

for target, source, count in aliases:
    url = f"{RAW_URL}/rules/{target}.list"
    readme.append(
        f"| {target} | {source} | {count} | [Raw]({url}) |"
    )

readme.extend([
    "",
    "## Shadowrocket usage",
    "",
    "```ini",
    "[Rule]",
    f"RULE-SET,{RAW_URL}/rules/OpenAI.list,PROXY",
    f"RULE-SET,{RAW_URL}/rules/geosite/google.list,PROXY",
    "FINAL,DIRECT",
    "```",
    "",
    "## All GeoSite categories",
    "",
    "| Category | Rules | Subscription |",
    "| --- | ---: | --- |",
])

for name, count in catalog:
    url = f"{RAW_URL}/rules/geosite/{name}.list"
    readme.append(f"| {name} | {count} | [Raw]({url}) |")

readme.extend([
    "",
    "## Conversion limitations",
    "",
    "- domain -> DOMAIN-SUFFIX",
    "- full -> DOMAIN",
    "- keyword -> DOMAIN-KEYWORD",
    "- regexp rules are skipped",
    "- Empty categories are not published",
    "",
])

Path("README.md").write_text(
    "\n".join(readme),
    encoding="utf-8",
)

print(f"Generated categories: {len(catalog)}")
print(f"Compatibility aliases: {len(aliases)}")
print(f"Empty categories skipped: {len(empty)}")
print(f"Regex rules skipped: {len(skipped_regex)}")
print(f"Total files generated: {len(generated)}")
