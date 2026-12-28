-- Comprueba que una tienda no pueda ver ni tocar nada de otra. SOLO para un Postgres local de prueba:
--   psql -f entorno-local.sql && psql -f ../schema.sql && psql -v ON_ERROR_STOP=1 -f aislamiento.sql
\set ON_ERROR_STOP 1
set client_min_messages = notice;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@test', now()), ('00000000-0000-0000-0000-00000000000b', 'beto@test', now()),
  ('00000000-0000-0000-0000-00000000000c', 'sinconfirmar@test', null), ('00000000-0000-0000-0000-00000000000e', 'edgar@test', now());
insert into public.studio_admins values ('00000000-0000-0000-0000-00000000000e');

create or replace function pg_temp.soy(p text) returns void language plpgsql as $$
begin
  if p = '' then perform set_config('request.jwt.claims', '{}', false); perform set_config('role', 'anon', false);
  else perform set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000' || p)::text, false); perform set_config('role', 'authenticated', false); end if;
end $$;
create or replace function pg_temp.igual(que text, a anyelement, b anyelement) returns void language plpgsql as $$
begin if a is distinct from b then raise exception 'FALLA %: dio % y se esperaba %', que, a, b; end if; raise notice 'bien  %', que; end $$;
create or replace function pg_temp.falla(que text, q text) returns void language plpgsql as $$
declare ok boolean := false; msg text;
begin
  begin execute q; exception when others then ok := true; msg := sqlerrm; end;
  if not ok then raise exception 'FALLA %: se permitió', que; end if; raise notice 'bien  % (%)', que, msg;
end $$;
create or replace function pg_temp.filas(q text) returns int language plpgsql as $$ declare n int; begin execute q; get diagnostics n = row_count; return n; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;
create temp table t (k text primary key, id uuid); grant all on t to anon, authenticated;

-- Alta
select pg_temp.soy('');
select pg_temp.falla('visitante no crea tienda', $q$select public.create_store('{"slug":"xxx","settings":{"name":"X","whatsapp":"595981000000"}}')$q$);
select pg_temp.soy('c');
select pg_temp.falla('sin confirmar el correo no crea tienda', $q$select public.create_store('{"slug":"xxx","settings":{"name":"X","whatsapp":"595981000000"}}')$q$);
select pg_temp.soy('a');
insert into t select 'a', (public.create_store('{"slug":"ana","settings":{"name":"Tienda Ana","whatsapp":"595981000001","transfer_info":"CUENTA ANA","delivery":[{"name":"Delivery","price":10000}],"payments":["Contraentrega"],"legal":{"owner":"Ana","address":"Luque","email":"ana@test"}}}') ->> 'id')::uuid;
select pg_temp.soy('b');
insert into t select 'b', (public.create_store('{"slug":"beto","settings":{"name":"Tienda Beto","whatsapp":"595981000002"}}') ->> 'id')::uuid;
select pg_temp.falla('dirección repetida', $q$select public.create_store('{"slug":"ANA","settings":{"name":"X","whatsapp":"595981000000"}}')$q$);
select pg_temp.falla('dirección reservada', $q$select public.create_store('{"slug":"admin","settings":{"name":"X","whatsapp":"595981000000"}}')$q$);
select public.create_store('{"slug":"beto-2","settings":{"name":"Beto 2","whatsapp":"595981000002"}}') is not null as segunda;
select pg_temp.falla('máximo de tiendas por cuenta', $q$select public.create_store('{"slug":"beto-3","settings":{"name":"X","whatsapp":"595981000000"}}')$q$);

-- Mismos ids, SKU y cupones en tiendas distintas
select pg_temp.soy('a');
insert into public.products (store_id, id, sku, name, price, stock) select id, 'p1', 'SKU1', 'De Ana', 50000, 5 from t where k = 'a';
insert into public.coupons (store_id, id, code, value, public) select id, 'c1', 'PROMO', 10, true from t where k = 'a';
insert into public.categories (store_id, id, name) select id, 'k1', 'Cat Ana' from t where k = 'a';
insert into storage.objects (bucket_id, name) select 'images', id || '/foto.jpg' from t where k = 'a';
select public.publish_store((select id from t where k = 'a'), true) ->> 'open' as ana_abierta;
select pg_temp.soy('b');
insert into public.products (store_id, id, sku, name, price, stock) select id, 'p1', 'SKU1', 'De Beto', 70000, 5 from t where k = 'b';
insert into public.coupons (store_id, id, code, value) select id, 'c1', 'PROMO', 50 from t where k = 'b';

select pg_temp.falla('Beto no publica sin sus datos legales', $q$select public.publish_store((select id from t where k = 'b'), true)$q$);

-- Beto contra los datos de Ana
select pg_temp.igual('Beto solo ve su producto', (select string_agg(name, ',') from public.products), 'De Beto');
select pg_temp.igual('Beto solo ve sus ajustes', (select count(*)::int from public.settings), 2);
select pg_temp.igual('Beto no ve categorías de Ana', (select count(*)::int from public.categories), 0);
select pg_temp.igual('Beto no edita productos de Ana', pg_temp.filas($q$update public.products set price = 1 where store_id = (select id from t where k = 'a')$q$), 0);
select pg_temp.igual('Beto no borra productos de Ana', pg_temp.filas($q$delete from public.products where store_id = (select id from t where k = 'a')$q$), 0);
select pg_temp.falla('Beto no crea productos en la tienda de Ana', $q$insert into public.products (store_id, id, name) select id, 'px', 'Intruso' from t where k = 'a'$q$);
select pg_temp.falla('Beto no pisa un producto de Ana con upsert', $q$insert into public.products (store_id, id, name) select id, 'p1', 'Intruso' from t where k = 'a' on conflict (store_id, id) do update set name = excluded.name$q$);
select pg_temp.falla('Beto no pasa un producto suyo a la tienda de Ana', $q$update public.products set store_id = (select id from t where k = 'a'), id = 'pz' where id = 'p1'$q$);
select pg_temp.falla('Beto no crea pedidos directos en la tienda de Ana', $q$insert into public.orders (store_id, code) select id, 'X' from t where k = 'a'$q$);
select pg_temp.falla('Beto no sube fotos a la carpeta de Ana', $q$insert into storage.objects (bucket_id, name) select 'images', id || '/x.jpg' from t where k = 'a'$q$);
select pg_temp.igual('Beto no ve fotos de Ana', (select count(*)::int from storage.objects), 0);
select pg_temp.igual('Beto no abre el panel de Ana', public.open_store('ana') is null, true);
select pg_temp.falla('Beto no publica ni oculta la tienda de Ana', $q$select public.publish_store((select id from t where k = 'a'), false)$q$);
select pg_temp.falla('Beto no ve los pagos de Ana', $q$select public.store_plan((select id from t where k = 'a'))$q$);
select pg_temp.falla('Beto no entra a Studio', $q$select public.studio_overview()$q$);
select pg_temp.falla('Beto no registra pagos', $q$select public.studio_register_payment((select id from t where k = 'b'), 1, 0, '2099-01-01', '', '')$q$);
select pg_temp.falla('Beto no extiende su prueba', $q$select public.studio_update_store((select id from t where k = 'b'), '{"trial_ends":"2099-01-01"}')$q$);
select pg_temp.falla('Beto no lee la tabla de tiendas', $q$select * from public.stores$q$);
select pg_temp.falla('Beto no se hace miembro', $q$insert into public.store_members (store_id, user_id) select id, '00000000-0000-0000-0000-00000000000b' from t where k = 'a'$q$);
select pg_temp.falla('Beto no se hace administrador', $q$insert into public.studio_admins values ('00000000-0000-0000-0000-00000000000b')$q$);

-- Visitante
select pg_temp.soy('');
select pg_temp.falla('visitante no lee productos', $q$select * from public.products$q$);
select pg_temp.falla('visitante no lee ajustes', $q$select * from public.settings$q$);
select pg_temp.falla('visitante no lee pedidos', $q$select * from public.orders$q$);
select pg_temp.falla('visitante no llama a coupon_usage', $q$select public.coupon_usage((select id from t where k = 'a'), 'PROMO', '0981000000')$q$);
select pg_temp.igual('visitante ve solo la tienda pedida', public.store_front('ana') #>> '{products,0,name}', 'De Ana');
select pg_temp.igual('tienda sin publicar no entrega datos', public.store_front('beto') ? 'settings', false);
select pg_temp.falla('tienda sin publicar no toma pedidos', $q$select public.place_order((select id from t where k = 'b'), '{"customer":{"name":"C","phone":"0981222333","address":"x"},"items":[{"id":"p1","qty":1}]}')$q$);
select pg_temp.igual('cupón de la tienda correcta', (public.find_coupon((select id from t where k = 'a'), 'promo') ->> 'value'), '10');
select pg_temp.igual('cupón de una tienda cerrada no se ve', public.find_coupon((select id from t where k = 'b'), 'promo') is null, true);
select pg_temp.igual('pedido recalculado con precio, cupón y envío de Ana', public.place_order((select id from t where k = 'a'), '{"customer":{"name":"Cliente","phone":"0981222333","address":"Calle 1","payment":"Contraentrega"},"items":[{"id":"p1","qty":2,"price":1}],"coupon_code":"PROMO","delivery":"Delivery","opt_in":true}') ->> 'total', '100000');
select pg_temp.falla('no vende más que el stock', $q$select public.place_order((select id from t where k = 'a'), '{"customer":{"name":"C","phone":"0981222334","address":"x","payment":"Contraentrega"},"items":[{"id":"p1","qty":9}],"delivery":"Delivery"}')$q$);

select pg_temp.soy('b');
select pg_temp.igual('Beto no ve el pedido de Ana', (select count(*)::int from public.orders), 0);
select pg_temp.igual('Beto no ve los contactos de Ana', (select count(*)::int from public.contacts), 0);
select pg_temp.igual('el stock de Beto no cambió', (select stock from public.products where id = 'p1'), 5);
select pg_temp.soy('a');
select pg_temp.igual('el stock de Ana bajó', (select stock from public.products where id = 'p1'), 3);
select pg_temp.igual('el cupón de Ana sumó un uso', (select uses from public.coupons where id = 'c1'), 1);
update public.orders set status = 'cancelado';
select pg_temp.igual('al cancelar vuelve el stock de Ana', (select stock from public.products where id = 'p1'), 5);

-- Estados del plan
select pg_temp.soy('e');
select pg_temp.igual('Studio ve las 3 tiendas', jsonb_array_length(public.studio_overview() -> 'stores'), 3);
select pg_temp.igual('en alfa, la prueba cumplida no cierra', public.studio_update_store((select id from t where k = 'a'), '{"trial_ends":"2020-01-01"}') ->> 'state', 'prueba');
select public.studio_save_config('{"phase":"beta"}', null);
select pg_temp.igual('al pasar a beta tiene 10 días más', (select x ->> 'trial_ends' from jsonb_array_elements(public.studio_overview() -> 'stores') x where x ->> 'slug' = 'ana'), ((public.studio_overview() #>> '{stores,0,today}')::date + 10)::text);
select pg_temp.igual('prueba vencida cierra la tienda', public.studio_update_store((select id from t where k = 'a'), jsonb_build_object('trial_ends', public.studio_overview() #>> '{stores,0,today}')::jsonb || '{"trial_ends":"2020-01-01"}') ->> 'state', 'prueba_vencida');
select pg_temp.soy('a');
select pg_temp.igual('con la prueba vencida no se edita', pg_temp.filas($q$update public.products set price = 1$q$), 0);
select pg_temp.igual('pero sí se ven los datos', (select count(*)::int from public.products), 1);
select pg_temp.soy('');
select pg_temp.igual('y la tienda no se muestra', public.store_front('ana') #>> '{store,open}', 'false');
select pg_temp.soy('e');
select pg_temp.igual('un pago la reactiva', public.studio_register_payment((select id from t where k = 'a'), 1, 70000, current_date + 30, '', '') ->> 'state', 'al_dia');
select pg_temp.igual('atrasada sigue abierta (sin límites configurados)', public.studio_update_store((select id from t where k = 'a'), jsonb_build_object('paid_until', current_date - 200)) ->> 'open', 'true');
select public.studio_save_config('{"lock_days":30,"close_days":60}', null);
select pg_temp.igual('a los 40 días de atraso, bloqueada', public.studio_update_store((select id from t where k = 'a'), jsonb_build_object('paid_until', current_date - 40)) ->> 'state', 'bloqueada');
select pg_temp.soy('a');
select pg_temp.igual('bloqueada: atiende pedidos', pg_temp.filas($q$update public.orders set admin_note = 'x'$q$), 1);
select pg_temp.igual('bloqueada: no edita productos', pg_temp.filas($q$update public.products set price = 1$q$), 0);
select pg_temp.soy('e');
select pg_temp.igual('a los 70 días, cerrada', public.studio_update_store((select id from t where k = 'a'), jsonb_build_object('paid_until', current_date - 70)) ->> 'open', 'false');
select pg_temp.igual('pausa manual', public.studio_update_store((select id from t where k = 'b'), '{"status":"pausada"}') ->> 'state', 'pausada');
reset role;
\echo TODO BIEN
