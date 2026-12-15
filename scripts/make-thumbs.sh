#!/usr/bin/env bash
# Crea le miniature delle foto delle gallerie indicate, in img/thumbs/<Cartella>/,
# per la foto che segue il cursore in "Some shots" e nel menu: 600px sul lato
# lungo, senza metadati, qualità 78. Rifà solo quelle mancanti o più vecchie
# della foto originale. La copertina dei progetti non serve e viene saltata.
#
# Usa ImageMagick se c'è (GitHub Action), altrimenti sips (Mac).
# Uso: scripts/make-thumbs.sh img/Action img/People img/Places
set -euo pipefail

SIZE=600
QUALITY=78

resize() {
  local src="$1" dst="$2"
  if command -v magick >/dev/null 2>&1; then
    magick "$src" -auto-orient -resize "${SIZE}x${SIZE}>" -strip -quality "$QUALITY" "$dst"
  elif command -v convert >/dev/null 2>&1; then
    convert "$src" -auto-orient -resize "${SIZE}x${SIZE}>" -strip -quality "$QUALITY" "$dst"
  elif command -v sips >/dev/null 2>&1; then
    sips -Z "$SIZE" -s format jpeg -s formatOptions "$QUALITY" "$src" --out "$dst" >/dev/null 2>&1
  else
    echo "Serve ImageMagick o sips per creare le miniature" >&2
    exit 1
  fi
}

count=0
for dir in "$@"; do
  out="img/thumbs/$(basename "$dir")"
  mkdir -p "$out"
  for src in "$dir"/*; do
    [ -f "$src" ] || continue
    name="$(basename "$src")"
    lower="$(printf '%s' "$name" | tr 'A-Z' 'a-z')"
    case "$lower" in
      copertina.*) continue ;;
      *.jpg|*.jpeg) ;;
      *) continue ;;
    esac
    dst="$out/$name"
    if [ ! -f "$dst" ] || [ "$src" -nt "$dst" ]; then
      resize "$src" "$dst"
      count=$((count + 1))
    fi
  done
done

echo "Miniature create o aggiornate: $count"
