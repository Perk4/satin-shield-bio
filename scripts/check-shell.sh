#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
fail=0
say() { printf '%s\n' "$*"; }
bad() { say "FAIL: $*"; fail=1; }
ok() { say "ok: $*"; }

require() {
  if [[ ! -f "$root/$1" ]]; then
    bad "missing $1"
    return 1
  fi
  ok "has $1"
}

require "styles.css"
require "index.html"
require "about/index.html"
require "disclaimer/index.html"
require "data/site.json"
require "nav.js"
require "home.js"

for banned in "001/index.html" "deals/index.html" "data/episodes.json" "data/deals.json"; do
  if [[ -e "$root/$banned" ]]; then
    bad "Agent A must not own $banned"
  else
    ok "does not own $banned"
  fi
done

# Hold docs name the bans. Scan the shell, not the prohibition text.
exclude_docs=(--glob '!scripts/**' --glob '!.audit/**' --glob '!.git/**' --glob '!README.md' --glob '!PREVIEW.md')

if rg -n -i "${exclude_docs[@]}" 'tag=' "$root"; then
  bad "Associates tag= found"
else
  ok "no tag="
fi

if rg -n -i "${exclude_docs[@]}" 'joylink' "$root"; then
  bad "JoyLink found"
else
  ok "no JoyLink"
fi

if rg -n -i "${exclude_docs[@]}" 'codesinred|codes in red|money money money|search thousands' "$root"; then
  bad "CodesinRed brand or banned copy found"
else
  ok "no CodesinRed brand copy"
fi

python3 - "$root" <<'PY' || fail=1
import json, sys, pathlib, re
root = pathlib.Path(sys.argv[1])
site = json.loads((root / "data/site.json").read_text())
asins = ["B0DNJMDTGV", "B0BRV4CMB9", "B01F2XR2LE"]
featured = site.get("featured")
if not isinstance(featured, list) or len(featured) != 3:
    print("FAIL: featured must be exactly 3 rows")
    sys.exit(1)
for i, row in enumerate(featured):
    asin = row.get("asin")
    href = row.get("href", "")
    if asin != asins[i]:
        print(f"FAIL: featured[{i}] asin {asin} != {asins[i]}")
        sys.exit(1)
    if href != f"https://www.amazon.com/dp/{asin}/":
        print(f"FAIL: featured[{i}] href must be raw https://www.amazon.com/dp/{asin}/")
        sys.exit(1)
    if "tag=" in href.lower() or "joylink" in href.lower():
        print(f"FAIL: featured[{i}] href has banned tracker")
        sys.exit(1)
    if not row.get("title") or not row.get("thumb"):
        print(f"FAIL: featured[{i}] missing title or thumb")
        sys.exit(1)
for key in ("name", "promise", "instagram", "disclosure"):
    if not site.get(key):
        print(f"FAIL: site.json missing {key}")
        sys.exit(1)
if site["disclosure"] != "AD · affiliate":
    print("FAIL: disclosure must be AD · affiliate")
    sys.exit(1)
print("ok: site.json featured ASINs and raw dp links")
PY

pages=(
  "index.html"
  "about/index.html"
  "disclaimer/index.html"
)
for page in "${pages[@]}"; do
  if ! rg -q 'AD · affiliate' "$root/$page"; then
    bad "$page missing on-page AD · affiliate"
  else
    ok "$page has AD · affiliate"
  fi
done

if ! rg -q 'id="featured"' "$root/index.html"; then
  bad "Home missing #featured mount"
else
  ok "Home has #featured"
fi

if ! rg -q 'href="/deals/"' "$root/nav.js"; then
  bad "nav.js missing Daily Deals /deals/ link"
else
  ok "nav.js links /deals/"
fi

for dest in '"/"' '"/about/"' '"/disclaimer/"' '"/deals/"'; do
  if ! rg -q --fixed-strings "href=${dest}" "$root/nav.js"; then
    bad "nav.js missing href=${dest}"
  fi
done

if rg -q 'was|strikethrough|line-through' "$root/styles.css" "$root/index.html"; then
  bad "price theater / strikethrough present"
else
  ok "no strikethrough price theater"
fi

if [[ "$fail" -ne 0 ]]; then
  say "check-shell: FAILED"
  exit 1
fi
say "check-shell: PASSED"
