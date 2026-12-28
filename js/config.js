// Configuración de PixelPy Studio.
// Con SUPABASE_URL y SUPABASE_ANON_KEY vacíos funciona en MODO DEMO (todo queda en este navegador).
// Para usarlo de verdad, build.sh escribe estos valores (ver LEEME.md).
window.TIENDA_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  // Dominio propio, sin https:// (ej.: "midominio.com.py"). Cada tienda abre en nombre.midominio.com.py
  STUDIO_DOMAIN: "",
  // true si el hosting responde index.html en cualquier dirección (Cloudflare Pages): las tiendas abren en direccion/nombre
  STORE_PATHS: false,
  // Vacío: las fotos van a Supabase. Con la dirección del Worker de cloudflare/fotos.js, van a Cloudflare R2.
  PHOTOS_URL: ""
};
