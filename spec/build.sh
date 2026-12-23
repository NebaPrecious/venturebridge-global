#!/usr/bin/env bash
# Rebuilds VentureBridge_Global_Specification_v1.pdf from cover.html and body.html.
# Needs: google-chrome, pdfunite (poppler-utils), and network access for the web fonts.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/../VentureBridge_Global_Specification_v1.pdf"
tmp="$(mktemp -d)"
for part in cover body; do
  google-chrome --headless=new --disable-gpu --no-pdf-header-footer \
    --virtual-time-budget=15000 \
    --print-to-pdf="$tmp/$part.pdf" "file://$here/$part.html" >/dev/null 2>&1
done
pdfunite "$tmp/cover.pdf" "$tmp/body.pdf" "$out"
rm -rf "$tmp"
echo "Wrote $out"
