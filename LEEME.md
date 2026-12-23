# PixelPy Store: cómo ponerla en línea

La tienda es un sitio estático (HTML/JS) que guarda todo en Supabase y se publica en Cloudflare Pages.
Sin claves en `js/config.js` funciona en modo demo (datos solo en el navegador).

## 1. Supabase (base de datos, fotos y login del panel)
1. Creá una cuenta y un proyecto en https://supabase.com (plan gratuito). Guardá la contraseña de la base que te pide.
2. En el proyecto: **SQL Editor > New query**, pegá todo `supabase/schema.sql` y tocá **Run**.
3. Nueva query: pegá `supabase/datos-iniciales.sql` y **Run** (carga tus 8 productos, 5 categorías y ajustes). Solo una vez.
4. **Authentication > Users > Add user > Create new user**: tu email y una contraseña, marcando que quede confirmado.
5. Nueva query, con tu email: `insert into public.admins (email) values ('tu@email.com');` y **Run**. Solo los emails de esa tabla entran al panel.
6. **Authentication**, en la configuración de registro: desactivá que se registren usuarios nuevos.
7. **Project Settings > API** (o "API Keys"): copiá la **Project URL** y la clave pública **anon** ("publishable"). Nunca uses la clave `service_role` / secreta en el sitio.

## 2. Configurar
Poné esos dos valores en `js/config.js`:
```js
window.TIENDA_CONFIG = { SUPABASE_URL: "https://xxxx.supabase.co", SUPABASE_ANON_KEY: "..." };
```

## 3. Cloudflare Pages
1. Cloudflare: **Workers & Pages > Create application > Get started > Drag and drop your files**.
2. Nombre del proyecto (por ejemplo `pixelpystore`) y arrastrá el ZIP o la carpeta del sitio (index.html, css, js, img).
3. **Deploy site**. Queda en `https://<nombre>.pages.dev`. El panel está en `https://<nombre>.pages.dev/#admin`.
4. Para subir cambios: abrí el proyecto > **Create a new deployment** y arrastrá de nuevo.

Límites del arrastre según Cloudflare: 1.000 archivos y 25 MiB por archivo.

## Seguridad
- Los pedidos entran solo por la función `place_order`: el servidor recalcula precios, ofertas, cupón y envío (ignora lo que mande el navegador) y descuenta stock. Si un pedido se cancela, el stock vuelve.
- Solo los admins ven pedidos, clientes, cupones e historial.
- Si ya corriste una versión anterior de `schema.sql`, corré la nueva igual: se puede repetir sin perder datos.
- Los productos y categorías ocultos no se ven desde la tienda.
- Las fotos que subís desde el panel van al bucket público `images` de Supabase.
