#!/usr/bin/env bash
# A probe's silhouette for Planetarium's Optics tray, from a public-domain photo (stimming-1pa2).
# Usage: tools/probesil.sh <id> <source image> [fuzz %] [dilate px]
# Writes planetarium/icons/probes/<id>.webp: white on transparent, 96 x 96.
# Transparent sources use their alpha; others lose the background by a flood from the four corners.
set -euo pipefail
id=$1 src=$2 fuzz=${3:-12} grow=${4:-1}
out="$(dirname "$0")/../planetarium/icons/probes/$id.webp"
mkdir -p "$(dirname "$out")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
magick "$src[0]" -resize 600x600 "$tmp/a.png"
if [ "$(magick "$tmp/a.png" -alpha on -channel A -separate -format '%[fx:minima<0.5]' info:)" = "1" ]; then
  magick "$tmp/a.png" -alpha extract -threshold 20% "$tmp/m.png"
else
  w=$(magick "$tmp/a.png" -format '%[fx:w-1]' info:) h=$(magick "$tmp/a.png" -format '%[fx:h-1]' info:)
  magick "$tmp/a.png" -alpha set -fuzz "$fuzz%" -fill none \
    -draw "color 0,0 floodfill" -draw "color $w,0 floodfill" -draw "color 0,$h floodfill" -draw "color $w,$h floodfill" \
    -alpha extract -threshold 50% "$tmp/m.png"
fi
# Fill pinholes, drop specks, then thicken thin booms so they survive at tray size.
# Keep the largest shapes only, so diagram labels and leader lines drop out.
keep=${KEEP:-0}
if [ "$keep" -gt 0 ]; then
  magick "$tmp/m.png" -morphology Close Disk:3 -define connected-components:keep-top=$((keep + 1)) -define connected-components:mean-color=true -connected-components 8 -threshold 50% "$tmp/m.png"
fi
magick "$tmp/m.png" -morphology Close Disk:2 -morphology Open Disk:1 -morphology Dilate "Disk:$grow" -trim +repage \
  -resize 84x84 -background black -gravity center -extent 96x96 "$tmp/k.png"
magick -size 96x96 xc:white "$tmp/k.png" -alpha off -compose CopyOpacity -composite -define webp:lossless=true "$out"
echo "$out $(wc -c < "$out" | tr -d ' ') B"
