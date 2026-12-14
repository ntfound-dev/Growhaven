#!/usr/bin/env python3
"""Check curated Gno API docs against source declarations (not deployed ABI)."""
import argparse
import io
import json
from pathlib import Path
import re
import subprocess
import tarfile
import tempfile
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[3]
API = Path("docs/technical/gno/api")
GUIDES = Path("docs/technical/gno/guides")
SCANNER = ROOT / "tools/script/contracts/api-reference.go"
# Reviewed source reference floor; new exports also require documentation.
MINIMUM = 580
INDEX = re.compile(r"^- \[[^\]]+\]\(([^)]+\.md)\) — (\d+) (?:selected )?exports?\b(.*)$", re.M)
SECTION = re.compile(r"^## ([A-Z][A-Za-z0-9_]*)\s*$\n\s*```go\s*\nfunc ([A-Z][A-Za-z0-9_]*[^\n]*)\n```[ \t]*\n(.*?)(?=^## |\Z)", re.M | re.S)
SOURCE_LINK = re.compile(r"\]\(([^)\s]+\.gno)\)")
LINK = re.compile(r"!?\[[^\]\n]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
FIELDS = ("Access", "Parameters and requirements", "Result and state effects", "Failure and integration notes")
FULL_GROUPS = {
    "contracts/gno/world/productive-nft.gno",
    "contracts/gno/modules/onboarding/cosmetics.gno",
    "contracts/gno/grow/token.gno",
}

def run(*args, **kw):
    return subprocess.run(args, cwd=ROOT, check=True, **kw)

def inventory(root):
    data = run("go", "run", str(SCANNER), "source-json", str(root),
               stdout=subprocess.PIPE, text=True).stdout
    return json.loads(data)

def tokens(signature):
    # Ignore formatting, not identifier/type boundaries or punctuation.
    return re.findall(r"\w+|[^\w\s]", signature)

def relative(root, page, target):
    path = (page.parent / unquote(target)).resolve()
    return path.relative_to(root.resolve()).as_posix()

def pages(root):
    index = (root / API / "README.md").read_text()
    listed = {}
    errors = []
    for filename, count, suffix in INDEX.findall(index):
        if filename in listed:
            errors.append(f"duplicate index entry: {filename}")
        listed[filename] = (int(count), "complete source module" in suffix)
    actual = {p.name for p in (root / API).glob("*.md") if p.name != "README.md"}
    if set(listed) != actual:
        errors.append(f"API index mismatch: missing={sorted(actual-set(listed))}; extra={sorted(set(listed)-actual)}")
    result = {}
    full = set(FULL_GROUPS)
    for filename in sorted(actual):
        path = root / API / filename
        body = path.read_text()
        match = SOURCE_LINK.search(body)
        if not match:
            errors.append(f"{filename}: missing source link")
            continue
        try:
            source = relative(root, path, match[1])
        except ValueError:
            errors.append(f"{filename}: source outside checkout")
            continue
        sections = SECTION.findall(body)
        expected, complete = listed.get(filename, (-1, False))
        if len(sections) != expected:
            errors.append(f"{filename}: index count {expected}, found {len(sections)}")
        if complete:
            full.add(source)
        for name, signature, details in sections:
            if not signature.startswith(name + "("):
                errors.append(f"{filename}: heading/signature mismatch: {name}")
            key = (source, name)
            if key in result:
                errors.append(f"{filename}: duplicate API reference: {key}")
            result[key] = (signature, path.relative_to(root).as_posix())
            for field in FIELDS:
                if not re.search(r"^\*\*" + re.escape(field) + r":\*\*\s+\S", details, re.M):
                    errors.append(f"{filename}:{name}: missing {field}")
    total = re.search(r"Total: (\d+) source exports\.", index)
    if not total or int(total[1]) != len(result):
        errors.append(f"API total does not match {len(result)} unique source/function references")
    return result, full, errors

def anchors(path):
    found = set()
    counts = {}
    fenced = False
    for line in path.read_text().splitlines():
        if line.lstrip().startswith(("```", "~~~")):
            fenced = not fenced
            continue
        if fenced:
            continue
        heading = re.match(r"^#{1,6}\s+(.+?)\s*#*\s*$", line)
        if heading:
            slug = re.sub(r"[^\w\- ]", "", heading[1].lower()).replace(" ", "-")
            n = counts.get(slug, 0)
            counts[slug] = n + 1
            found.add(slug if n == 0 else f"{slug}-{n}")
    return found

def check_links(root):
    selected = list((root / API).glob("*.md")) + list((root / GUIDES).glob("*.md"))
    selected += [root / "docs/technical/gno/README.md", root / "docs/technical/gno/integration.md"]
    errors, count, cache = [], 0, {}
    for page in selected:
        body = re.sub(r"(?ms)^(```|~~~).*?^\1[^\n]*$", "", page.read_text())
        for target in LINK.findall(body):
            u = urlsplit(target)
            if u.scheme or u.netloc:
                continue
            count += 1
            destination = (page.parent / unquote(u.path)).resolve() if u.path else page.resolve()
            if not destination.is_relative_to(root.resolve()) or not destination.exists():
                errors.append(f"{page.relative_to(root)}: broken link {target}")
                continue
            if u.fragment and destination.suffix == ".md":
                # GitHub source line links are outside this Markdown-anchor check.
                if destination not in cache:
                    cache[destination] = anchors(destination)
                if unquote(u.fragment) not in cache[destination]:
                    errors.append(f"{page.relative_to(root)}: missing anchor {target}")
    return count, errors

def validate(root, source, require_complete=True):
    documented, full, errors = pages(root)
    all_keys = {(f, n) for f, functions in source.items() for n in functions}
    for (f, n), (signature, page) in documented.items():
        actual = source.get(f, {}).get(n)
        if actual is None:
            errors.append(f"{page}: no source export {f}:{n}")
        elif tokens(actual) != tokens(signature):
            errors.append(f"{page}: signature drift for {f}:{n}; source={actual}")
    missing = all_keys - set(documented)
    if require_complete and missing:
        errors.append(f"full source coverage required: {len(missing)} uncovered exports")
    for f, n in sorted(missing):
        if f in full:
            errors.append(f"complete-module reference missing {f}:{n}")
    if len(documented) < MINIMUM:
        errors.append(f"documented exports below reviewed floor {MINIMUM}")
    links, link_errors = check_links(root)
    errors.extend(link_errors)
    return documented, missing, links, errors

def baseline(ref):
    # Use an exact Git snapshot, never a network query or historical runtime test.
    with tempfile.TemporaryDirectory(prefix="growhaven-docs-") as tmp:
        target = Path(tmp)
        archive = run("git", "archive", ref, "contracts/gno", str(API),
                      stdout=subprocess.PIPE).stdout
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            tar.extractall(target, filter="data")
        source = inventory(target)
        documented, _, errors = pages(target)
        if errors:
            raise ValueError("baseline document index invalid: " + "; ".join(errors))
        keys = {(f, n) for f, functions in source.items() for n in functions}
        return keys, set(documented)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--base", help="Existing Git commit for coverage regression checks")
    p.add_argument("--report", type=Path, help="Write machine-readable coverage report")
    args = p.parse_args()
    source = inventory(ROOT)
    documented, missing, links, errors = validate(ROOT, source)
    if args.base:
        old_keys, old_docs = baseline(args.base)
        current_keys = {(f, n) for f, functions in source.items() for n in functions}
        for f, n in sorted(missing - old_keys):
            errors.append(f"new export missing documentation: {f}:{n}")
        for f, n in sorted((old_docs & current_keys) - set(documented)):
            errors.append(f"coverage regression: {f}:{n}")
        # Same-signature semantic changes cannot be proven by an AST check.
        changed = run("git", "diff", "--name-only", args.base, "HEAD", "--",
                      "contracts/gno", str(API), stdout=subprocess.PIPE, text=True).stdout.splitlines()
        changed = set(changed)
        for f in sorted(changed & set(source)):
            related = {page for (path, _), (_, page) in documented.items() if path == f}
            if related and not related & changed:
                errors.append(f"source changed without related API review: {f}")
    report = {
        "source_exports": sum(map(len, source.values())),
        "documented_exports": len(documented),
        "uncovered_exports": [f"{f}:{n}" for f, n in sorted(missing)],
        "checked_links": links,
        "errors": errors,
    }
    if args.report:
        args.report.write_text(json.dumps(report, indent=2) + "\n")
    print(f"Source exports: {report['source_exports']}; documented: {len(documented)}; "
          f"uncovered: {len(missing)}; local links: {links}")
    for f, n in sorted(missing):
        print(f"UNCOVERED {f}:{n}")
    for error in errors:
        print(f"ERROR {error}")
    return 1 if errors else 0

if __name__ == "__main__":
    raise SystemExit(main())
