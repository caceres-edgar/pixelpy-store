#!/bin/sh
# Uso: ./build.sh "https://xxxx.supabase.co" "ANON_KEY"  → crea dist/pixelpy-store.zip listo para Cloudflare
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist/site
cp -r index.html css js img dist/site/
printf 'window.TIENDA_CONFIG = {\n  SUPABASE_URL: "%s",\n  SUPABASE_ANON_KEY: "%s"\n};\n' "$1" "$2" > dist/site/js/config.js
(cd dist/site && zip -qr ../pixelpy-store.zip .)
echo "Listo: dist/pixelpy-store.zip"
