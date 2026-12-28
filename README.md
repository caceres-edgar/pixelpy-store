# PixelPy Studio

Servicio para que cualquier comercio cree su propia tienda online, con pedidos por WhatsApp y panel de administración. La tienda es el producto **PixelPy Store**.

- **Demo:** sin claves en `js/config.js` todo funciona en modo demo y los datos quedan en el navegador. Al pie de la portada hay un botón para entrar como administrador de Studio.
- **Versión real:** Supabase (cuentas, base de datos y fotos) y Cloudflare Pages, siguiendo [LEEME.md](LEEME.md).

| Archivo | Qué hace |
| --- | --- |
| `js/studio.js` | Portada, registro, alta de tiendas y administración de clientes |
| `js/store.js` | Tienda pública |
| `js/admin.js`, `js/bulk.js` | Panel de cada tienda, Excel y precios en masa |
| `js/db.js` | Datos: Supabase o modo demo |
| `js/tenant.js` | Direcciones de cada tienda |
| `supabase/schema.sql` | Base de datos compartida y permisos |
| `supabase/pruebas/` | Prueba de que una tienda no accede a otra |
| `cloudflare/fotos.js` | Opcional: fotos en Cloudflare R2 |
