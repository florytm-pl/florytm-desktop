#!/usr/bin/env bash
# Сборка установщика Florytm для Windows (на Linux): программа + иконка + NSIS + latest.yml для автообновления.
set -euo pipefail
cd "$(dirname "$0")"
VER=$(node -p "require('./package.json').version")
rm -rf dist
mkdir -p build
[ -f build/icon.png ] || curl -sfL https://app.florytm.pl/icon-512.png -o build/icon.png
npx electron-builder --win dir --x64 -c.win.signAndEditExecutable=false --publish never
[ -f build/icon.ico ] || npx png-to-ico build/icon.png > build/icon.ico
npx resedit --in dist/win-unpacked/Florytm.exe --out dist/win-unpacked/Florytm.exe \
  --icon 1,build/icon.ico --product-name "Florytm" --file-description "Florytm — учёт цветочного магазина" \
  --company-name "Florytm" --product-version "$VER.0" --file-version "$VER.0" \
  --original-filename Florytm.exe --internal-name Florytm --lang 1049
makensis -V2 -DVERSION="$VER" -DVERNUM="$VER.0" installer.nsi
EXE="Florytm-Setup.exe"
SHA=$(openssl dgst -sha512 -binary "dist/$EXE" | base64 -w0)
SIZE=$(stat -c %s "dist/$EXE")
cat > dist/latest.yml <<EOF
version: $VER
files:
  - url: $EXE
    sha512: $SHA
    size: $SIZE
path: $EXE
sha512: $SHA
releaseDate: '$(date -u +%Y-%m-%dT%H:%M:%S.000Z)'
EOF
echo "Готово: dist/$EXE и dist/latest.yml"
