-- PixelPy Store: base de datos para Supabase
-- Pegá TODO este archivo en Supabase > SQL Editor > New query y tocá "Run".
-- Se puede correr más de una vez sin romper nada.

-- ---------- Administradores ----------
-- Solo los emails de esta tabla pueden usar el panel.
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- ---------- Tablas ----------
create table if not exists public.settings (
  id int primary key default 1,
  data jsonb not null default '{}'::jsonb
);

create table if not exists public.categories (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  image text default '',
  active boolean default true,
  position int default 0,
  created_at timestamptz default now()
);

create table if not exists public.products (
  id text primary key default gen_random_uuid()::text,
  sku text,
  name text not null,
  description text default '',
  price bigint not null default 0,
  sale_price bigint,
  sale_ends text default '',
  category_ids jsonb default '[]'::jsonb,
  images jsonb default '[]'::jsonb,
  variant_label text default '',
  variants jsonb default '[]'::jsonb,
  stock int,
  featured boolean default false,
  active boolean default true,
  position int default 0,
  ig_draft boolean default false,
  created_at timestamptz default now()
);
alter table public.products add column if not exists ig_draft boolean default false;
create unique index if not exists products_sku_key on public.products (upper(sku)) where sku is not null and sku <> '';

create table if not exists public.orders (
  id text primary key default gen_random_uuid()::text,
  code text not null,
  created_at timestamptz default now(),
  status text not null default 'nuevo',
  customer jsonb default '{}'::jsonb,
  items jsonb default '[]'::jsonb,
  subtotal bigint default 0,
  discount bigint default 0,
  coupon jsonb,
  delivery bigint default 0,
  total bigint default 0,
  notes text default '',
  admin_note text default '',
  history jsonb
);
alter table public.orders add column if not exists source text default 'directo';
alter table public.orders add column if not exists opt_in boolean default false;
create index if not exists orders_created_idx on public.orders (created_at desc);

create table if not exists public.coupons (
  id text primary key default gen_random_uuid()::text,
  code text not null unique,
  type text not null default 'pct',
  value bigint default 0,
  max_discount bigint default 0,
  min_total bigint default 0,
  starts text default '',
  ends text default '',
  max_uses int default 0,
  per_customer int default 0,
  first_order_only boolean default false,
  category_ids jsonb default '[]'::jsonb,
  description text default '',
  public boolean default false,
  active boolean default true,
  uses int default 0,
  created_at timestamptz default now()
);

create table if not exists public.history (
  id text primary key default gen_random_uuid()::text,
  created_at timestamptz default now(),
  type text,
  summary text,
  before jsonb default '[]'::jsonb,
  created_ids jsonb default '[]'::jsonb,
  undone boolean default false
);

-- Publicaciones de Instagram (las carga una función de servidor con la API oficial; ver LEEME.md)
create table if not exists public.ig_posts (
  id text primary key,
  image text not null,
  caption text default '',
  permalink text default '',
  created_at timestamptz default now(),
  product_id text,
  hidden boolean default false
);

alter table public.ig_posts add column if not exists images jsonb default '[]'::jsonb;

-- Clientes que aceptaron recibir novedades por WhatsApp
create table if not exists public.contacts (
  id text primary key default gen_random_uuid()::text,
  name text,
  phone text not null,
  phone_key text unique,
  source text default 'directo',
  active boolean default true,
  created_at timestamptz default now()
);

-- ---------- Acceso por la API (Supabase ya no lo da solo a tablas nuevas) ----------
grant usage on schema public to anon, authenticated;
revoke all on public.settings, public.categories, public.products, public.orders, public.coupons, public.history, public.admins, public.ig_posts, public.contacts from anon, authenticated;
grant select on public.settings, public.categories, public.products, public.ig_posts to anon;
grant select, insert, update, delete on public.settings, public.categories, public.products, public.orders, public.coupons, public.history, public.ig_posts, public.contacts to authenticated;
grant select on public.admins to authenticated;

-- ---------- Permisos (RLS) ----------
alter table public.settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.coupons enable row level security;
alter table public.history enable row level security;
alter table public.ig_posts enable row level security;
alter table public.contacts enable row level security;

drop policy if exists "leer ajustes" on public.settings;
create policy "leer ajustes" on public.settings for select using (true);
drop policy if exists "admin ajustes" on public.settings;
create policy "admin ajustes" on public.settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "leer categorias" on public.categories;
create policy "leer categorias" on public.categories for select using (active or public.is_admin());
drop policy if exists "admin categorias" on public.categories;
create policy "admin categorias" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "leer productos" on public.products;
create policy "leer productos" on public.products for select using ((active and not coalesce(ig_draft, false)) or public.is_admin());
drop policy if exists "admin productos" on public.products;
create policy "admin productos" on public.products for all using (public.is_admin()) with check (public.is_admin());

-- Los pedidos de la tienda entran SOLO por la función place_order (abajo), que recalcula
-- precios, cupón y envío en el servidor y descuenta stock. Solo el admin ve y edita pedidos.
drop policy if exists "crear pedido" on public.orders;
drop policy if exists "admin pedidos" on public.orders;
create policy "admin pedidos" on public.orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin cupones" on public.coupons;
create policy "admin cupones" on public.coupons for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin historial" on public.history;
create policy "admin historial" on public.history for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "leer instagram" on public.ig_posts;
create policy "leer instagram" on public.ig_posts for select using (not hidden or public.is_admin());
drop policy if exists "admin instagram" on public.ig_posts;
create policy "admin instagram" on public.ig_posts for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin contactos" on public.contacts;
create policy "admin contactos" on public.contacts for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin ve admins" on public.admins;
create policy "admin ve admins" on public.admins for select using (public.is_admin());

-- ---------- Cupones para la tienda ----------
create or replace function public.find_coupon(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(c) - 'uses' || jsonb_build_object('uses', c.uses)
  from public.coupons c where upper(c.code) = upper(trim(p_code)) limit 1;
$$;

create or replace function public.coupon_usage(p_code text, p_phone text) returns jsonb
language sql stable security definer set search_path = public as $$
  with mine as (
    select * from public.orders o
    where o.status <> 'cancelado'
      and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 6
      and right(regexp_replace(coalesce(o.customer ->> 'phone', ''), '\D', '', 'g'), 9)
        = right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 9)
  )
  select jsonb_build_object(
    'byCustomer', (select count(*) from mine where mine.coupon ->> 'code' = p_code),
    'customerOrders', (select count(*) from mine));
$$;

drop view if exists public.public_coupons;
create view public.public_coupons as
  select id, code, type, value, max_discount, min_total, starts, ends, max_uses, per_customer,
         first_order_only, category_ids, description, public, active, uses
  from public.coupons where public and active;

-- Suma un uso al cupón cuando entra un pedido que lo usa.
create or replace function public.count_coupon_use() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.coupon is not null and new.coupon ->> 'code' is not null then
    update public.coupons set uses = coalesce(uses, 0) + 1 where upper(code) = upper(new.coupon ->> 'code');
  end if;
  return new;
end $$;
drop trigger if exists orders_count_coupon on public.orders;
create trigger orders_count_coupon after insert on public.orders for each row execute function public.count_coupon_use();

revoke all on function public.count_coupon_use() from public, anon, authenticated;
grant execute on function public.find_coupon(text) to anon, authenticated;
-- coupon_usage la usa solo place_order (por dentro); no se expone a la tienda.
revoke all on function public.coupon_usage(text, text) from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant select on public.public_coupons to anon, authenticated;

-- ---------- Fotos ----------
insert into storage.buckets (id, name, public) values ('images', 'images', true)
  on conflict (id) do update set public = true;
drop policy if exists "admin sube fotos" on storage.objects;
create policy "admin sube fotos" on storage.objects for insert to authenticated with check (bucket_id = 'images' and public.is_admin());
drop policy if exists "admin edita fotos" on storage.objects;
create policy "admin edita fotos" on storage.objects for update to authenticated using (bucket_id = 'images' and public.is_admin());
drop policy if exists "admin borra fotos" on storage.objects;
create policy "admin borra fotos" on storage.objects for delete to authenticated using (bucket_id = 'images' and public.is_admin());

-- ---------- Pedidos desde la tienda ----------
-- Recibe {customer, items:[{id, variant, qty}], coupon_code, delivery, notes}.
-- Ignora precios y totales del navegador: los calcula con los datos de la base.
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  st jsonb := coalesce((select data from public.settings where id = 1), '{}'::jsonb);
  today date := (now() at time zone 'America/Asuncion')::date;
  it jsonb; pr public.products%rowtype; c public.coupons%rowtype;
  qty int; vname text; vidx int; vstock int; price bigint;
  items jsonb := '[]'::jsonb; cat_ids jsonb := '[]'::jsonb;
  sub bigint := 0; eligible bigint := 0; disc bigint := 0; deliv_price bigint := 0;
  free_ship boolean := false; coupon_out jsonb := null; label text;
  phone text := regexp_replace(coalesce(p #>> '{customer,phone}', ''), '\D', '', 'g');
  usage jsonb; d jsonb; o public.orders%rowtype;
begin
  if coalesce(trim(p #>> '{customer,name}'), '') = '' or length(phone) < 6 then
    raise exception 'Completá tu nombre y un teléfono válido';
  end if;
  if jsonb_typeof(p -> 'items') <> 'array' or jsonb_array_length(p -> 'items') = 0 or jsonb_array_length(p -> 'items') > 50 then
    raise exception 'El carrito está vacío';
  end if;

  for it in select * from jsonb_array_elements(p -> 'items') loop
    qty := coalesce((it ->> 'qty')::int, 0);
    if qty < 1 or qty > 99 then raise exception 'Cantidad no válida'; end if;
    select * into pr from public.products where id = it ->> 'id' and active for update;
    if not found then raise exception 'Un producto del carrito ya no está disponible'; end if;
    vname := nullif(it ->> 'variant', '');
    vidx := null; vstock := null;
    if vname is null and exists (select 1 from jsonb_array_elements(coalesce(pr.variants, '[]'::jsonb)) v where coalesce(v ->> 'name', '') <> '') then
      raise exception 'Elegí una opción de %', pr.name;
    end if;
    if vname is not null then
      select (t.ord - 1)::int, nullif(t.v ->> 'stock', '')::int into vidx, vstock
        from jsonb_array_elements(coalesce(pr.variants, '[]'::jsonb)) with ordinality as t(v, ord)
        where t.v ->> 'name' = vname limit 1;
      if vidx is null then raise exception '% ya no tiene la opción %', pr.name, vname; end if;
    end if;
    if vstock is not null then
      if vstock < qty then raise exception 'Solo quedan % de % (%)', vstock, pr.name, vname; end if;
      update public.products set variants = jsonb_set(variants, array[vidx::text, 'stock'], to_jsonb(vstock - qty)) where id = pr.id;
    elsif pr.stock is not null then
      if pr.stock < qty then raise exception 'Solo quedan % de %', pr.stock, pr.name; end if;
      update public.products set stock = stock - qty where id = pr.id;
    end if;
    price := case when pr.sale_price is not null and pr.sale_price < pr.price
                   and (coalesce(pr.sale_ends, '') = '' or today <= pr.sale_ends::date)
              then pr.sale_price else pr.price end;
    sub := sub + price * qty;
    items := items || jsonb_build_object('id', pr.id, 'name', pr.name, 'variant', coalesce(vname, ''), 'price', price, 'qty', qty);
    cat_ids := cat_ids || jsonb_build_array(jsonb_build_object('cats', coalesce(pr.category_ids, '[]'::jsonb), 'amount', price * qty));
  end loop;

  if coalesce((st ->> 'min_order')::bigint, 0) > 0 and sub < (st ->> 'min_order')::bigint then
    raise exception 'El pedido mínimo es de Gs. %', st ->> 'min_order';
  end if;

  if coalesce(trim(p ->> 'coupon_code'), '') <> '' then
    select * into c from public.coupons where upper(code) = upper(trim(p ->> 'coupon_code')) for update;
    if not found then raise exception 'Ese código no existe'; end if;
    if not c.active then raise exception 'Este código ya no está activo'; end if;
    if coalesce(c.starts, '') <> '' and today < c.starts::date then raise exception 'Este código todavía no está vigente'; end if;
    if coalesce(c.ends, '') <> '' and today > c.ends::date then raise exception 'Este código venció'; end if;
    if c.max_uses > 0 and c.uses >= c.max_uses then raise exception 'Este código ya alcanzó su límite de usos'; end if;
    if c.min_total > 0 and sub < c.min_total then raise exception 'Válido en compras desde Gs. %', c.min_total; end if;
    usage := public.coupon_usage(c.code, phone);
    if c.first_order_only and (usage ->> 'customerOrders')::int > 0 then raise exception 'Este código es solo para tu primera compra'; end if;
    if c.per_customer > 0 and (usage ->> 'byCustomer')::int >= c.per_customer then raise exception 'Ya usaste este código'; end if;
    if jsonb_array_length(coalesce(c.category_ids, '[]'::jsonb)) > 0 then
      select coalesce(sum((x ->> 'amount')::bigint), 0) into eligible from jsonb_array_elements(cat_ids) x
        where exists (select 1 from jsonb_array_elements_text(x -> 'cats') k where c.category_ids ? k);
      if eligible = 0 then raise exception 'Ningún producto del carrito participa de este código'; end if;
    else eligible := sub; end if;
    if c.type = 'shipping' then free_ship := true; label := 'Envío gratis';
    else
      disc := case when c.type = 'pct' then round(eligible * c.value / 100.0) else least(c.value, eligible) end;
      if c.max_discount > 0 then disc := least(disc, c.max_discount); end if;
      label := case when c.type = 'pct' then c.value || '% OFF' else 'Gs. ' || c.value || ' OFF' end;
    end if;
    coupon_out := jsonb_build_object('code', c.code, 'label', label);
  end if;

  if jsonb_array_length(coalesce(st -> 'payments', '[]'::jsonb)) > 0
     and not (coalesce(st -> 'payments', '[]'::jsonb) ? coalesce(p #>> '{customer,payment}', '')) then
    raise exception 'Elegí una forma de pago válida';
  end if;

  select x into d from jsonb_array_elements(coalesce(st -> 'delivery', '[]'::jsonb)) x where x ->> 'name' = p ->> 'delivery' limit 1;
  if d is null and jsonb_array_length(coalesce(st -> 'delivery', '[]'::jsonb)) > 0 then raise exception 'Elegí una forma de entrega'; end if;
  if coalesce(p ->> 'delivery', '') !~* 'retir|pick ?up' and coalesce(trim(p #>> '{customer,address}'), '') = '' then
    raise exception 'Escribí la dirección de entrega';
  end if;
  deliv_price := coalesce((d ->> 'price')::bigint, 0);
  if free_ship or (coalesce((st ->> 'free_shipping_min')::bigint, 0) > 0 and sub - disc >= (st ->> 'free_shipping_min')::bigint) then deliv_price := 0; end if;

  insert into public.orders (code, status, customer, items, subtotal, discount, coupon, delivery, total, notes, history, source, opt_in)
  values (upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5)), 'nuevo',
          jsonb_build_object('name', left(p #>> '{customer,name}', 120), 'phone', left(p #>> '{customer,phone}', 40),
                             'address', left(coalesce(p #>> '{customer,address}', ''), 300), 'payment', left(coalesce(p #>> '{customer,payment}', ''), 60),
                             'delivery', left(coalesce(p ->> 'delivery', ''), 60)),
          items, sub, disc, coupon_out, deliv_price, sub - disc + deliv_price, left(coalesce(p ->> 'notes', ''), 1000),
          jsonb_build_array(jsonb_build_object('status', 'nuevo', 'at', now())),
          case when p ->> 'source' in ('instagram', 'estado', 'qr', 'whatsapp', 'facebook', 'tiktok') then p ->> 'source' else 'directo' end,
          coalesce((p ->> 'opt_in')::boolean, false))
  returning * into o;
  if o.opt_in then
    insert into public.contacts (name, phone, phone_key, source, active)
    values (o.customer ->> 'name', o.customer ->> 'phone', right(phone, 9), o.source, true)
    on conflict (phone_key) do update set name = excluded.name, active = true;
  end if;
  return to_jsonb(o);
end $$;
revoke all on function public.place_order(jsonb) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;

-- Devuelve el stock si un pedido se cancela (y lo vuelve a descontar si se reactiva).
create or replace function public.restock_on_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
declare it jsonb; sgn int; vidx int; vstock int; pr public.products%rowtype;
begin
  if (old.status = 'cancelado') = (new.status = 'cancelado') then return new; end if;
  sgn := case when new.status = 'cancelado' then 1 else -1 end;
  for it in select * from jsonb_array_elements(coalesce(new.items, '[]'::jsonb)) loop
    select * into pr from public.products where id = it ->> 'id' for update;
    if not found then continue; end if;
    vidx := null; vstock := null;
    if coalesce(it ->> 'variant', '') <> '' then
      select (t.ord - 1)::int, nullif(t.v ->> 'stock', '')::int into vidx, vstock
        from jsonb_array_elements(coalesce(pr.variants, '[]'::jsonb)) with ordinality as t(v, ord)
        where t.v ->> 'name' = it ->> 'variant' limit 1;
    end if;
    if vstock is not null then
      update public.products set variants = jsonb_set(variants, array[vidx::text, 'stock'], to_jsonb(greatest(0, vstock + sgn * (it ->> 'qty')::int))) where id = pr.id;
    elsif pr.stock is not null then
      update public.products set stock = greatest(0, stock + sgn * (it ->> 'qty')::int) where id = pr.id;
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists orders_restock on public.orders;
create trigger orders_restock after update of status on public.orders for each row execute function public.restock_on_cancel();
revoke all on function public.restock_on_cancel() from public, anon, authenticated;

-- El estado "preparando" ya no existe: esos pedidos pasan a "confirmado" (su historial no cambia).
update public.orders set status = 'confirmado' where status = 'preparando';
