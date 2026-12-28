#!/bin/sh
# Arma dist/pixelpy-studio.zip, listo para Cloudflare Pages.
# Uso: ./build.sh URL_SUPABASE CLAVE_PUBLICA [DOMINIO] [URL_FOTOS]
#   ./build.sh "https://xxxx.supabase.co" "CLAVE"                     tiendas en proyecto.pages.dev/nombre
#   ./build.sh "https://xxxx.supabase.co" "CLAVE" "midominio.com.py"  tiendas en nombre.midominio.com.py
set -e
[ -n "$2" ] || { echo 'Faltan datos. Uso: ./build.sh URL_SUPABASE CLAVE_PUBLICA [DOMINIO] [URL_FOTOS]'; exit 1; }
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist/site
cp -r index.html css js img dist/site/
printf 'window.TIENDA_CONFIG = {\n  SUPABASE_URL: "%s",\n  SUPABASE_ANON_KEY: "%s",\n  STUDIO_DOMAIN: "%s",\n  STORE_PATHS: true,\n  PHOTOS_URL: "%s"\n};\n' "$1" "$2" "$3" "$4" > dist/site/js/config.js
printf '/:tienda/ /:tienda 301\n' > dist/site/_redirects
(cd dist/site && zip -qr ../pixelpy-studio.zip .)
echo "Listo: dist/pixelpy-studio.zip"
