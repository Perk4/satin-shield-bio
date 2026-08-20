#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
out="${1:-$root/.audit/snaps}"
port="${PORT:-8765}"
mkdir -p "$out"

chrome="$(command -v google-chrome-stable || command -v google-chrome || command -v chromium)"

python3 -m http.server "$port" --directory "$root" --bind 127.0.0.1 >/tmp/satin-shell-http.log 2>&1 &
pid=$!
cleanup() { kill "$pid" 2>/dev/null || true; }
trap cleanup EXIT
sleep 0.3

shot() {
  local name="$1" path="$2"
  "$chrome" --headless=new --disable-gpu --hide-scrollbars --no-sandbox \
    --window-size=390,1200 \
    --screenshot="$out/$name.png" \
    "http://127.0.0.1:$port$path" >/tmp/satin-shell-chrome.log 2>&1
  printf '%s %s\n' "$name" "$out/$name.png"
}

shot home /
shot about /about/
shot disclaimer /disclaimer/
