#!/usr/bin/env bash
# Crea le versioni leggere delle foto del sito, in img/sizes/<Cartella>/:
#   <nome>-800.webp   800px sul lato lungo  (griglie, card, foto che segue il cursore)
#   <nome>-1600.webp  1600px sul lato lungo (schermi grandi, foto ingrandita)
# WebP qualità 80, senza metadati (le foto sono tutte sRGB, quindi togliere il
# profilo colore non cambia i colori). Le foto più piccole non vengono
# ingrandite. Rifà solo le versioni mancanti o più vecchie della foto
# originale; gli originali restano intatti.
#
# Gira nella GitHub Action prima di generate-galleries.mjs (che scrive i
# percorsi nei JSON delle gallerie); le versioni non stanno nel repository.
# Serve ImageMagick con supporto WebP (magick o convert).
#
# Uso: scripts/make-thumbs.sh                  (tutte le cartelle qui sotto)
#      scripts/make-thumbs.sh img/Action ...   (solo quelle indicate)
# Con ONLY_MISSING=1 crea solo le versioni che mancano, senza guardare le
# date: serve nella GitHub Action, dove il checkout rende "nuovi" tutti gli
# originali e la cache (invalidata a ogni foto cambiata) è già aggiornata.
set -euo pipefail

QUALITY=80
SIZES="800 1600"
OUT_ROOT="img/sizes"
DEFAULT_DIRS=(
  "img/Action" "img/People" "img/Places"
  "img/WRC_Sardegna" "img/Cerro_Abajo_Genova" "img/Running_Motions"
  "img/Trofeo_Villa_d'Este" "img/Morzine" "img/Studio_Photography"
  "img/Ironman_Cervia" "img/Hero_image" "img/About" "img/cards"
)

if command -v magick >/dev/null 2>&1; then
  IM=(magick)
elif command -v convert >/dev/null 2>&1; then
  IM=(convert)
else
  echo "Serve ImageMagick (magick o convert) per creare le versioni WebP" >&2
  exit 1
fi

# Una versione: lato lungo al massimo $size px, mai ingrandita
resize() {
  local src="$1" dst="$2" size="$3"
  "${IM[@]}" "$src" -auto-orient -resize "${size}x${size}>" -strip \
    -quality "$QUALITY" "$dst" 2>/dev/null
  # Controllo che sia davvero un WebP (ImageMagick senza supporto WebP
  # scriverebbe un altro formato con l'estensione .webp)
  if [ "$(head -c 12 "$dst" | tail -c 4)" != "WEBP" ]; then
    echo "ImageMagick non ha scritto un WebP valido: $dst" >&2
    exit 1
  fi
}

if [ "$#" -gt 0 ]; then dirs=("$@"); else dirs=("${DEFAULT_DIRS[@]}"); fi

count=0
for dir in "${dirs[@]}"; do
  [ -d "$dir" ] || continue
  out="$OUT_ROOT/$(basename "$dir")"
  mkdir -p "$out"
  for src in "$dir"/*; do
    [ -f "$src" ] || continue
    name="$(basename "$src")"
    lower="$(printf '%s' "$name" | tr 'A-Z' 'a-z')"
    case "$lower" in
      *.jpg|*.jpeg) ;;
      *) continue ;;
    esac
    stem="${name%.*}"
    for size in $SIZES; do
      dst="$out/$stem-$size.webp"
      if [ ! -f "$dst" ] || { [ "${ONLY_MISSING:-0}" != "1" ] && [ "$src" -nt "$dst" ]; }; then
        resize "$src" "$dst" "$size"
        count=$((count + 1))
      fi
    done
  done
done

echo "Versioni WebP create o aggiornate: $count"
