from pathlib import Path
import sys

SOURCE = Path(sys.argv[1])
OUTPUT = Path("rules")

CATEGORIES = {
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

def resolve(name, stack=(), filters=()):
    if name in stack:
        raise RuntimeError(f"Circular include: {name}")

    rules = set()

    for raw in (SOURCE / name).read_text(encoding="utf-8").splitlines():
        line = raw.split("#", 1)[0].strip()

        if not line:
            continue

        parts = line.split()
        value = parts[0]
        attrs = {p[1:] for p in parts[1:] if p.startswith("@")}

        if value.startswith("include:"):
            nested = value.split(":", 1)[1]
            rules.update(resolve(nested, (*stack, name), (*filters, *attrs)))
            continue

        if any(
            (f[1:] in attrs) if f.startswith("-") else (f not in attrs)
            for f in filters
        ):
            continue

        kind, sep, domain = value.partition(":")

        if not sep:
            kind, domain = "domain", value

        if kind == "regexp":
            print(f"Skipped regex: {domain}")
            continue

        if kind not in TYPES:
            raise ValueError(f"Unsupported rule: {value}")

        rules.add(f"{TYPES[kind]},{domain}")

    return rules

generated = {}

for target, source in CATEGORIES.items():
    rules = sorted(resolve(source))

    if not rules:
        raise RuntimeError(f"Empty ruleset: {target}")

    generated[target] = (
        "# Source: v2fly/domain-list-community\n"
        + "\n".join(rules)
        + "\n"
    )

    print(f"{target}: {len(rules)} rules")

OUTPUT.mkdir(exist_ok=True)

for target, content in generated.items():
    (OUTPUT / f"{target}.list").write_text(content, encoding="utf-8")

