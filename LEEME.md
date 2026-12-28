# Cómo poner en línea PixelPy Studio

Un solo sitio y una sola base sirven a todas las tiendas. Cada fila de la base lleva la tienda a la que pertenece, y la base impide que una lea o cambie lo de otra.

## 1. Supabase
1. Creá un proyecto **nuevo** en https://supabase.com (plan gratuito). No sirve uno que ya tenga la versión de una sola tienda.
2. **SQL Editor > New query**: pegá todo `supabase/schema.sql` y tocá **Run**.
3. **Authentication > Users > Add user**: creá tu usuario, con el correo confirmado.
4. En `supabase/tienda-pixelpy.sql` cambiá `TU_CORREO` (dos veces) por ese correo, pegalo en una consulta nueva y **Run**. Te hace administrador de Studio y carga PixelPy Store como primera tienda, en `/pixelpy`.
5. **Authentication > URL Configuration**: en *Site URL* poné la dirección del sitio (paso 2) y en *Redirect URLs* la misma con `/**` al final.
6. En **Project Settings > API Keys** copiá la **Project URL** y la clave pública (*anon* o *publishable*). Nunca uses la clave secreta en el sitio.

### Correos de confirmación
El correo que trae Supabase solo llega a miembros de tu equipo y manda 2 por hora: no sirve para clientes. Hay dos caminos:
- **Con dominio propio (recomendado):** creá una cuenta en un servicio de correo como Resend, verificá el dominio y cargá sus datos en **Authentication > SMTP Settings**. Dejá activada la confirmación de correo.
- **Sin dominio, para arrancar:** desactivá *Confirm email* en **Authentication > Sign In / Providers > Email**. Las cuentas entran al instante, pero cualquiera puede registrarse con un correo ajeno y nadie puede recuperar su contraseña por correo: la cambiás vos desde Supabase.

## 2. Cloudflare Pages
```sh
./build.sh "https://xxxx.supabase.co" "CLAVE_PUBLICA"
```
1. **Workers & Pages > Create > Pages > Drag and drop**: subí `dist/pixelpy-studio.zip` con el nombre del proyecto, por ejemplo `pixelpystudio`.
2. Cada tienda abre en `pixelpystudio.pages.dev/nombre`. Los paneles y Studio están en la dirección principal.

GitHub Pages sirve para la demo, no para la versión real: no responde en `/nombre`.

### Con dominio propio
`./build.sh URL CLAVE "midominio.com.py"` hace que cada tienda abra en `nombre.midominio.com.py`. Pages no acepta un comodín `*.midominio`, así que hay que servir el sitio con un Worker y una ruta `*.midominio.com.py/*`. Este paso no está probado todavía. Además de verse mejor, separa cada tienda de los paneles, que quedan en el dominio principal.

## 3. Primer ingreso
Entrá con tu usuario y abrí **Administrar PixelPy Studio > Ajustes**: la fase, tus datos de responsable, tu WhatsApp, los datos para que te paguen, los días de prueba y los precios. Revisá también el texto de `#condiciones`.

## Pagos y estados
Los pagos se registran a mano desde la ficha de cada tienda. El estado sale solo de las fechas:

| Estado | La tienda se ve | El dueño edita |
| --- | --- | --- |
| En prueba, al día, atrasada | Sí | Sí |
| Bloqueada (si configurás los días) | Sí | Solo pedidos y contactos |
| Prueba vencida, en pausa, cerrada | No | No, pero ve y exporta sus datos |

Por defecto un atraso no bloquea ni cierra nada.

**Fase alfa** (valor inicial): piloto gratis con 30 días de prueba. Una prueba cumplida no oculta la tienda. **Fase beta**: Gs. 40.000 por mes los primeros 3 meses y después Gs. 110.000. Se cambia en Ajustes; al pasar a beta, las tiendas con la prueba cumplida reciben 10 días más. El sistema no les avisa solo.

## Mientras uses planes gratuitos
- Supabase **pausa** el proyecto tras una semana sin uso.
- El plan gratuito **no hace copias de seguridad**. Hacé una por semana, con la cadena de conexión de **Connect** en Supabase:
  ```sh
  pg_dump "postgresql://..." --schema=public --no-owner -Fc -f respaldo-$(date +%F).dump
  ```
  Guardala fuera de este repositorio: tiene datos de clientes.
- Límites: 500 MB de base y 1 GB de fotos. Studio muestra cuánto usás.
- Pasá al plan pago cuando entre el primer cliente que pague.

## Fotos en Cloudflare R2 (opcional)
Por defecto las fotos van a Supabase. Para usar R2: creá un bucket, un Worker con `cloudflare/fotos.js`, vinculá el bucket como `FOTOS` y agregá las variables `SUPABASE_URL` y `SUPABASE_ANON_KEY`. Después pasá la dirección del Worker como cuarto dato de `build.sh`. Las fotos ya subidas a Supabase siguen funcionando. El contador de fotos de Studio solo mira Supabase.

## Todavía no incluido
- Carga automática desde Instagram: la tabla está lista, falta la conexión con Meta y su revisión. El panel oculta la sección mientras no haya publicaciones.
- Vista previa con foto al compartir un producto por WhatsApp.
- Cobro automático con tarjeta.

## Probar la base en tu computadora
Con un Postgres local vacío, desde `supabase/pruebas/`:
```sh
psql -f entorno-local.sql && psql -f ../schema.sql && psql -f aislamiento.sql
```
Termina con `TODO BIEN`.
