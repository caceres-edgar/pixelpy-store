-- PixelPy Studio: base de datos compartida por todas las tiendas (Supabase)
-- Pegá TODO este archivo en Supabase > SQL Editor > New query y tocá "Run".
-- Se puede correr más de una vez sin perder datos.
--
-- Cómo se separan los datos: cada fila lleva store_id (la tienda a la que pertenece).
--  * Los visitantes no leen ninguna tabla: la tienda pública sale de store_front(), que entrega UNA tienda.
--  * Cada usuario solo ve y edita las filas de las tiendas de las que es miembro.
--  * Los pedidos entran solo por place_order(), que recalcula todo en el servidor.

do $$ begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'products')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'products' and column_name = 'store_id') then
    raise exception 'Este proyecto tiene la versión anterior, de una sola tienda. Usá un proyecto de Supabase nuevo.';
  end if;
end $$;

-- ---------- Studio: configuración, tiendas, miembros y pagos ----------
create table if not exists public.studio_config (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,     -- lo que puede ver cualquiera: precios, prueba, contacto
  billing text not null default ''              -- datos para pagar: solo los ven los dueños de tiendas
);
insert into public.studio_config (id, data) values (1, '{
  "phase": "alfa", "signup_open": true, "trial_days": 30, "price_initial": 40000, "months_initial": 3, "price_normal": 110000, "currency": "Gs.",
  "notice_days": 10, "lock_days": 0, "close_days": 0, "max_stores": 2, "max_products": 200, "whatsapp": ""
}'::jsonb) on conflict (id) do nothing;

create table if not exists public.studio_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{1,28})[a-z0-9]$' and slug !~ '--'),
  domain text unique,
  name text not null check (length(name) between 1 and 80),
  published boolean not null default false,
  status text not null default 'activa' check (status in ('activa', 'pausada', 'cerrada')),
  trial_ends date not null,
  paid_until date,
  months_paid int not null default 0,
  price_initial bigint not null default 0,
  months_initial int not null default 0,
  price_normal bigint not null default 0,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.store_members (
  store_id uuid not null references public.stores (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner',
  primary key (store_id, user_id)
);
create index if not exists store_members_user_idx on public.store_members (user_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  amount bigint not null check (amount >= 0),
  months int not null check (months between 1 and 24),
  until date not null,
  method text not null default 'Transferencia',
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists payments_store_idx on public.payments (store_id, created_at desc);

-- ---------- Datos de cada tienda ----------
create table if not exists public.settings (
  store_id uuid primary key references public.stores (id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) < 60000)
);

create table if not exists public.categories (
  store_id uuid not null references public.stores (id) on delete cascade,
  id text not null default gen_random_uuid()::text,
  name text not null,
  image text default '',
  active boolean default true,
  position int default 0,
  created_at timestamptz default now(),
  primary key (store_id, id)
);

create table if not exists public.products (
  store_id uuid not null references public.stores (id) on delete cascade,
  id text not null default gen_random_uuid()::text,
  sku text,
  name text not null,
  description text default '' check (length(description) < 8000),
  price bigint not null default 0,
  sale_price bigint,
  sale_ends text default '',
  category_ids jsonb default '[]'::jsonb,
  images jsonb default '[]'::jsonb check (octet_length(images::text) < 8000),
  variant_label text default '',
  variants jsonb default '[]'::jsonb check (octet_length(variants::text) < 20000),
  stock int,
  featured boolean default false,
  active boolean default true,
  position int default 0,
  ig_draft boolean default false,
  created_at timestamptz default now(),
  primary key (store_id, id)
);
create unique index if not exists products_sku_key on public.products (store_id, upper(sku)) where sku is not null and sku <> '';

create table if not exists public.orders (
  store_id uuid not null references public.stores (id) on delete cascade,
  id text not null default gen_random_uuid()::text,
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
  history jsonb,
  source text default 'directo',
  opt_in boolean default false,
  primary key (store_id, id)
);
create index if not exists orders_created_idx on public.orders (store_id, created_at desc);

create table if not exists public.coupons (
  store_id uuid not null references public.stores (id) on delete cascade,
  id text not null default gen_random_uuid()::text,
  code text not null,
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
  created_at timestamptz default now(),
  primary key (store_id, id),
  unique (store_id, code)
);

create table if not exists public.history (
  store_id uuid not null references public.stores (id) on delete cascade,
  id text not null default gen_random_uuid()::text,
  created_at timestamptz default now(),
  type text,
  summary text,
  before jsonb default '[]'::jsonb,
  created_ids jsonb default '[]'::jsonb,
  undone boolean default false,
  primary key (store_id, id)
);

-- Publicaciones de Instagram: la tabla está lista; falta la función que las trae (ver LEEME.md).
create table if not exists public.ig_posts (
  store_id uuid not null references public.stores (id) on delete cascade,
  id text not null,
  image text not null,
  images jsonb default '[]'::jsonb,
  caption text default '',
  permalink text default '',
  created_at timestamptz default now(),
  product_id text,
  hidden boolean default false,
  primary key (store_id, id)
);

create table if not exists public.contacts (
  store_id uuid not null references public.stores (id) on delete cascade,
  id text not null default gen_random_uuid()::text,
  name text,
  phone text not null,
  phone_key text,
  source text default 'directo',
  active boolean default true,
  created_at timestamptz default now(),
  primary key (store_id, id),
  unique (store_id, phone_key)
);

-- ---------- Quién es quién ----------
create or replace function public.py_today() returns date language sql stable as $$
  select (now() at time zone 'America/Asuncion')::date;
$$;

create or replace function public.is_studio_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.studio_admins a where a.user_id = auth.uid());
$$;

create or replace function public.is_member(p_store uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_studio_admin() or exists (select 1 from public.store_members m where m.store_id = p_store and m.user_id = auth.uid());
$$;

-- En fase alfa no se cobra: la prueba cumplida no cierra la tienda.
-- prueba | prueba_vencida | al_dia | atrasada | bloqueada (panel solo para pedidos) | cerrada | pausada
create or replace function public.store_state(s public.stores) returns text
language sql stable security definer set search_path = public as $$
  select case
    when s.status <> 'activa' then s.status
    when s.paid_until is null then case when public.py_today() <= s.trial_ends or c.data ->> 'phase' = 'alfa' then 'prueba' else 'prueba_vencida' end
    when public.py_today() <= s.paid_until then 'al_dia'
    when coalesce((c.data ->> 'close_days')::int, 0) > 0 and public.py_today() - s.paid_until >= (c.data ->> 'close_days')::int then 'cerrada'
    when coalesce((c.data ->> 'lock_days')::int, 0) > 0 and public.py_today() - s.paid_until >= (c.data ->> 'lock_days')::int then 'bloqueada'
    else 'atrasada' end
  from public.studio_config c where c.id = 1;
$$;

create or replace function public.store_is_open(p_store uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.stores s where s.id = p_store and s.published and public.store_state(s) in ('prueba', 'al_dia', 'atrasada', 'bloqueada'));
$$;

-- Tiendas que el usuario puede ver, puede atender (pedidos) y puede editar.
create or replace function public.my_store_ids(p_need text default 'ver') returns setof uuid
language sql stable security definer set search_path = public as $$
  select s.id from public.stores s where public.is_studio_admin()
  union
  select s.id from public.stores s join public.store_members m on m.store_id = s.id
  where m.user_id = auth.uid() and case p_need
    when 'ver' then true
    when 'atender' then public.store_state(s) in ('prueba', 'al_dia', 'atrasada', 'bloqueada')
    else public.store_state(s) in ('prueba', 'al_dia', 'atrasada') end;
$$;

-- ---------- Permisos ----------
grant usage on schema public to anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array['studio_config', 'studio_admins', 'stores', 'store_members', 'payments',
                           'settings', 'categories', 'products', 'orders', 'coupons', 'history', 'ig_posts', 'contacts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  -- Las tablas de Studio no se abren a nadie: se usan solo por las funciones de abajo.
  foreach t in array array['settings', 'categories', 'products', 'orders', 'coupons', 'history', 'ig_posts', 'contacts'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "ver" on public.%I', t);
    execute format('drop policy if exists "crear" on public.%I', t);
    execute format('drop policy if exists "editar" on public.%I', t);
    execute format('drop policy if exists "borrar" on public.%I', t);
    execute format('create policy "ver" on public.%I for select to authenticated using (store_id in (select public.my_store_ids(''ver'')))', t);
    execute format('create policy "crear" on public.%1$I for insert to authenticated with check (store_id in (select public.my_store_ids(%2$L)))', t, case when t in ('orders', 'contacts') then 'atender' else 'editar' end);
    execute format('create policy "editar" on public.%1$I for update to authenticated using (store_id in (select public.my_store_ids(%2$L))) with check (store_id in (select public.my_store_ids(%2$L)))', t, case when t in ('orders', 'contacts') then 'atender' else 'editar' end);
    execute format('create policy "borrar" on public.%1$I for delete to authenticated using (store_id in (select public.my_store_ids(%2$L)))', t, case when t in ('orders', 'contacts') then 'atender' else 'editar' end);
  end loop;
end $$;

-- ---------- Fotos: carpeta por tienda, solo JPG de hasta 1 MB ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('images', 'images', true, 1048576, array['image/jpeg', 'image/png'])
  on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "sube fotos" on storage.objects;
create policy "sube fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] in (select x::text from public.my_store_ids('editar') x));
drop policy if exists "ve fotos" on storage.objects;
create policy "ve fotos" on storage.objects for select to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] in (select x::text from public.my_store_ids('ver') x));
drop policy if exists "borra fotos" on storage.objects;
create policy "borra fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] in (select x::text from public.my_store_ids('editar') x));

-- ---------- Tienda pública ----------
-- Entrega una sola tienda, buscada por su nombre corto o su dominio. Si no está abierta, solo sus miembros la ven (vista previa).
create or replace function public.store_front(p_ref text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.stores%rowtype; is_open boolean;
begin
  select * into s from public.stores where slug = lower(p_ref) or domain = lower(p_ref) limit 1;
  if not found then return null; end if;
  is_open := public.store_is_open(s.id);
  if not is_open and not public.is_member(s.id) then
    return jsonb_build_object('store', jsonb_build_object('slug', s.slug, 'name', s.name, 'open', false));
  end if;
  return jsonb_build_object(
    'store', jsonb_build_object('id', s.id, 'slug', s.slug, 'name', s.name, 'open', is_open, 'preview', not is_open),
    'settings', coalesce((select data from public.settings where store_id = s.id), '{}'::jsonb),
    'categories', coalesce((select jsonb_agg(to_jsonb(c) - 'store_id' - 'created_at' order by c.position) from public.categories c where c.store_id = s.id and c.active), '[]'::jsonb),
    'products', coalesce((select jsonb_agg(to_jsonb(p) - 'store_id' - 'created_at' order by p.position, p.created_at) from public.products p where p.store_id = s.id and p.active and not coalesce(p.ig_draft, false)), '[]'::jsonb),
    'coupons', coalesce((select jsonb_agg(to_jsonb(c) - 'store_id' - 'created_at' order by c.code) from public.coupons c where c.store_id = s.id and c.public and c.active), '[]'::jsonb),
    'ig', coalesce((select jsonb_agg(to_jsonb(g) - 'store_id' order by g.created_at desc) from (select * from public.ig_posts where store_id = s.id and not hidden order by created_at desc limit 30) g), '[]'::jsonb));
end $$;

create or replace function public.find_coupon(p_store uuid, p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(c) - 'store_id' - 'created_at' from public.coupons c
  where c.store_id = p_store and upper(c.code) = upper(trim(p_code)) and (public.store_is_open(p_store) or public.is_member(p_store)) limit 1;
$$;

create or replace function public.coupon_usage(p_store uuid, p_code text, p_phone text) returns jsonb
language sql stable security definer set search_path = public as $$
  with mine as (
    select * from public.orders o
    where o.store_id = p_store and o.status <> 'cancelado'
      and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 6
      and right(regexp_replace(coalesce(o.customer ->> 'phone', ''), '\D', '', 'g'), 9)
        = right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 9)
  )
  select jsonb_build_object(
    'byCustomer', (select count(*) from mine where mine.coupon ->> 'code' = p_code),
    'customerOrders', (select count(*) from mine));
$$;

create or replace function public.count_coupon_use() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.coupon is not null and new.coupon ->> 'code' is not null then
    update public.coupons set uses = coalesce(uses, 0) + 1 where store_id = new.store_id and upper(code) = upper(new.coupon ->> 'code');
  end if;
  return new;
end $$;
drop trigger if exists orders_count_coupon on public.orders;
create trigger orders_count_coupon after insert on public.orders for each row execute function public.count_coupon_use();

-- Recibe {customer, items:[{id, variant, qty}], coupon_code, delivery, notes, opt_in, source}.
-- Ignora precios y totales del navegador: los calcula con los datos de la base.
create or replace function public.place_order(p_store uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  st jsonb := coalesce((select data from public.settings where store_id = p_store), '{}'::jsonb);
  cur text := coalesce(nullif(st ->> 'currency', ''), 'Gs.');
  today date := (now() at time zone 'America/Asuncion')::date;
  it jsonb; pr public.products%rowtype; c public.coupons%rowtype;
  qty int; vname text; vidx int; vstock int; price bigint;
  items jsonb := '[]'::jsonb; cat_ids jsonb := '[]'::jsonb;
  sub bigint := 0; eligible bigint := 0; disc bigint := 0; deliv_price bigint := 0;
  free_ship boolean := false; coupon_out jsonb := null; label text;
  phone text := regexp_replace(coalesce(p #>> '{customer,phone}', ''), '\D', '', 'g');
  usage jsonb; d jsonb; o public.orders%rowtype;
begin
  if not (public.store_is_open(p_store) or public.is_member(p_store)) then raise exception 'La tienda no está recibiendo pedidos en este momento'; end if;
  if coalesce(trim(p #>> '{customer,name}'), '') = '' or length(phone) < 6 then
    raise exception 'Completá tu nombre y un teléfono válido';
  end if;
  if (select count(*) from public.orders ant where ant.store_id = p_store and ant.created_at > now() - interval '10 minutes'
        and right(regexp_replace(coalesce(ant.customer ->> 'phone', ''), '\D', '', 'g'), 9) = right(phone, 9)) >= 5 then
    raise exception 'Ya enviaste varios pedidos. Esperá unos minutos o escribinos por WhatsApp';
  end if;
  if jsonb_typeof(p -> 'items') <> 'array' or jsonb_array_length(p -> 'items') = 0 or jsonb_array_length(p -> 'items') > 50 then
    raise exception 'El carrito está vacío';
  end if;

  for it in select * from jsonb_array_elements(p -> 'items') loop
    qty := coalesce((it ->> 'qty')::int, 0);
    if qty < 1 or qty > 99 then raise exception 'Cantidad no válida'; end if;
    select * into pr from public.products where store_id = p_store and id = it ->> 'id' and active and not coalesce(ig_draft, false) for update;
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
      update public.products set variants = jsonb_set(variants, array[vidx::text, 'stock'], to_jsonb(vstock - qty)) where store_id = p_store and id = pr.id;
    elsif pr.stock is not null then
      if pr.stock < qty then raise exception 'Solo quedan % de %', pr.stock, pr.name; end if;
      update public.products set stock = stock - qty where store_id = p_store and id = pr.id;
    end if;
    price := case when pr.sale_price is not null and pr.sale_price < pr.price
                   and (coalesce(pr.sale_ends, '') = '' or today <= pr.sale_ends::date)
              then pr.sale_price else pr.price end;
    sub := sub + price * qty;
    items := items || jsonb_build_object('id', pr.id, 'name', pr.name, 'variant', coalesce(vname, ''), 'price', price, 'qty', qty);
    cat_ids := cat_ids || jsonb_build_array(jsonb_build_object('cats', coalesce(pr.category_ids, '[]'::jsonb), 'amount', price * qty));
  end loop;

  if coalesce((st ->> 'min_order')::bigint, 0) > 0 and sub < (st ->> 'min_order')::bigint then
    raise exception 'El pedido mínimo es de % %', cur, st ->> 'min_order';
  end if;

  if coalesce(trim(p ->> 'coupon_code'), '') <> '' then
    select * into c from public.coupons where store_id = p_store and upper(code) = upper(trim(p ->> 'coupon_code')) for update;
    if not found then raise exception 'Ese código no existe'; end if;
    if not c.active then raise exception 'Este código ya no está activo'; end if;
    if coalesce(c.starts, '') <> '' and today < c.starts::date then raise exception 'Este código todavía no está vigente'; end if;
    if coalesce(c.ends, '') <> '' and today > c.ends::date then raise exception 'Este código venció'; end if;
    if c.max_uses > 0 and c.uses >= c.max_uses then raise exception 'Este código ya alcanzó su límite de usos'; end if;
    if c.min_total > 0 and sub < c.min_total then raise exception 'Válido en compras desde % %', cur, c.min_total; end if;
    usage := public.coupon_usage(p_store, c.code, phone);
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
      label := case when c.type = 'pct' then c.value || '% OFF' else cur || ' ' || c.value || ' OFF' end;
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

  insert into public.orders (store_id, code, status, customer, items, subtotal, discount, coupon, delivery, total, notes, history, source, opt_in)
  values (p_store, upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5)), 'nuevo',
          jsonb_build_object('name', left(p #>> '{customer,name}', 120), 'phone', left(p #>> '{customer,phone}', 40),
                             'address', left(coalesce(p #>> '{customer,address}', ''), 300), 'payment', left(coalesce(p #>> '{customer,payment}', ''), 60),
                             'delivery', left(coalesce(p ->> 'delivery', ''), 60)),
          items, sub, disc, coupon_out, deliv_price, sub - disc + deliv_price, left(coalesce(p ->> 'notes', ''), 1000),
          jsonb_build_array(jsonb_build_object('status', 'nuevo', 'at', now())),
          case when p ->> 'source' in ('instagram', 'estado', 'qr', 'whatsapp', 'facebook', 'tiktok') then p ->> 'source' else 'directo' end,
          coalesce((p ->> 'opt_in')::boolean, false))
  returning * into o;
  if o.opt_in then
    insert into public.contacts (store_id, name, phone, phone_key, source, active)
    values (p_store, o.customer ->> 'name', o.customer ->> 'phone', right(phone, 9), o.source, true)
    on conflict (store_id, phone_key) do update set name = excluded.name, active = true;
  end if;
  return to_jsonb(o) - 'admin_note';
end $$;

-- Devuelve el stock si un pedido se cancela (y lo vuelve a descontar si se reactiva).
create or replace function public.restock_on_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
declare it jsonb; sgn int; vidx int; vstock int; pr public.products%rowtype;
begin
  if (old.status = 'cancelado') = (new.status = 'cancelado') then return new; end if;
  sgn := case when new.status = 'cancelado' then 1 else -1 end;
  for it in select * from jsonb_array_elements(coalesce(new.items, '[]'::jsonb)) loop
    select * into pr from public.products where store_id = new.store_id and id = it ->> 'id' for update;
    if not found then continue; end if;
    vidx := null; vstock := null;
    if coalesce(it ->> 'variant', '') <> '' then
      select (t.ord - 1)::int, nullif(t.v ->> 'stock', '')::int into vidx, vstock
        from jsonb_array_elements(coalesce(pr.variants, '[]'::jsonb)) with ordinality as t(v, ord)
        where t.v ->> 'name' = it ->> 'variant' limit 1;
    end if;
    if vstock is not null then
      update public.products set variants = jsonb_set(variants, array[vidx::text, 'stock'], to_jsonb(greatest(0, vstock + sgn * (it ->> 'qty')::int))) where store_id = new.store_id and id = pr.id;
    elsif pr.stock is not null then
      update public.products set stock = greatest(0, stock + sgn * (it ->> 'qty')::int) where store_id = new.store_id and id = pr.id;
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists orders_restock on public.orders;
create trigger orders_restock after update of status on public.orders for each row execute function public.restock_on_cancel();

-- El nombre de la tienda se cambia en Ajustes; acá queda la copia que usa Studio.
create or replace function public.sync_store_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(new.data ->> 'name'), '') <> '' then
    update public.stores set name = left(trim(new.data ->> 'name'), 80) where id = new.store_id;
  end if;
  return new;
end $$;
drop trigger if exists settings_name on public.settings;
create trigger settings_name after insert or update on public.settings for each row execute function public.sync_store_name();

create or replace function public.limit_products() returns trigger
language plpgsql security definer set search_path = public as $$
declare mx int := coalesce((select (data ->> 'max_products')::int from public.studio_config where id = 1), 0);
begin
  if mx > 0 and not exists (select 1 from public.products where store_id = new.store_id and id = new.id)
     and (select count(*) from public.products where store_id = new.store_id) >= mx then
    raise exception 'Tu tienda llegó al máximo de % productos. Escribinos para ampliarlo', mx;
  end if;
  return new;
end $$;
drop trigger if exists products_limit on public.products;
create trigger products_limit before insert on public.products for each row execute function public.limit_products();

-- ---------- Registro y alta de tiendas ----------
create or replace function public.slug_status(p_slug text) returns text
language sql stable security definer set search_path = public as $$
  select case
    when lower(p_slug) !~ '^[a-z0-9]([a-z0-9-]{1,28})[a-z0-9]$' or p_slug ~ '--' then 'invalido'
    when lower(p_slug) in ('www', 'admin', 'api', 'app', 'studio', 'store', 'tienda', 'tiendas', 'panel', 'mail', 'correo', 'smtp', 'ftp', 'blog', 'ayuda', 'soporte', 'registro', 'entrar', 'login', 'cdn', 'static', 'img', 'test', 'demo', 'pago', 'pagos', 'pixelpystudio', 'pixelpystore')
      then 'reservado'
    when exists (select 1 from public.stores where slug = lower(p_slug)) then 'ocupado'
    else 'libre' end;
$$;

create or replace function public.store_json(s public.stores) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', s.id, 'slug', s.slug, 'domain', s.domain, 'name', s.name, 'published', s.published, 'status', s.status,
    'state', public.store_state(s), 'open', public.store_is_open(s.id), 'trial_ends', s.trial_ends, 'paid_until', s.paid_until, 'months_paid', s.months_paid,
    'price_initial', s.price_initial, 'months_initial', s.months_initial, 'price_normal', s.price_normal, 'created_at', s.created_at, 'today', public.py_today(),
    'alfa', s.paid_until is null and (select data ->> 'phase' = 'alfa' from public.studio_config where id = 1));
$$;

-- p: {slug, settings:{...}}
create or replace function public.create_store(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cfg jsonb := (select data from public.studio_config where id = 1); s public.stores%rowtype; st text; nm text := trim(coalesce(p #>> '{settings,name}', ''));
begin
  if auth.uid() is null then raise exception 'Entrá a tu cuenta para crear una tienda'; end if;
  if not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then raise exception 'Primero confirmá tu correo'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if not public.is_studio_admin() then
    if not coalesce((cfg ->> 'signup_open')::boolean, true) then raise exception 'Por ahora no estamos abriendo tiendas nuevas'; end if;
    if (select count(*) from public.store_members where user_id = auth.uid()) >= coalesce((cfg ->> 'max_stores')::int, 2) then raise exception 'Llegaste al máximo de tiendas por cuenta. Escribinos para sumar otra'; end if;
  end if;
  if nm = '' then raise exception 'Poné el nombre de tu tienda'; end if;
  if length(regexp_replace(coalesce(p #>> '{settings,whatsapp}', ''), '\D', '', 'g')) < 8 then raise exception 'Poné el WhatsApp que recibe los pedidos'; end if;
  st := public.slug_status(p ->> 'slug');
  if st <> 'libre' then raise exception '%', case st when 'ocupado' then 'Esa dirección ya está en uso' when 'reservado' then 'Esa dirección no está disponible' else 'La dirección lleva entre 3 y 30 letras, números o guiones' end; end if;
  insert into public.stores (slug, name, trial_ends, price_initial, months_initial, price_normal)
    values (lower(p ->> 'slug'), left(nm, 80), public.py_today() + coalesce((cfg ->> 'trial_days')::int, 30),
            coalesce((cfg ->> 'price_initial')::bigint, 0), coalesce((cfg ->> 'months_initial')::int, 0), coalesce((cfg ->> 'price_normal')::bigint, 0))
    returning * into s;
  insert into public.store_members (store_id, user_id) values (s.id, auth.uid());
  insert into public.settings (store_id, data) values (s.id, p -> 'settings');
  return public.store_json(s);
end $$;

create or replace function public.my_account() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('studio', public.is_studio_admin(),
    'stores', coalesce((select jsonb_agg(public.store_json(s) order by s.created_at) from public.stores s join public.store_members m on m.store_id = s.id where m.user_id = auth.uid()), '[]'::jsonb));
$$;

create or replace function public.open_store(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select public.store_json(s) from public.stores s where s.slug = lower(p_slug) and public.is_member(s.id);
$$;

create or replace function public.publish_store(p_store uuid, p_on boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.stores%rowtype; d jsonb;
begin
  if p_store not in (select public.my_store_ids('editar')) then raise exception 'No podés cambiar esta tienda'; end if;
  if p_on then
    select data into d from public.settings where store_id = p_store;
    if not exists (select 1 from public.products where store_id = p_store and active and not coalesce(ig_draft, false)) then raise exception 'Cargá al menos un producto antes de publicar'; end if;
    if coalesce(trim(d #>> '{legal,owner}'), '') = '' or coalesce(trim(d #>> '{legal,address}'), '') = '' or coalesce(trim(d #>> '{legal,email}'), '') = '' then
      raise exception 'Completá titular, domicilio y correo en Ajustes antes de publicar';
    end if;
  end if;
  update public.stores set published = p_on where id = p_store returning * into s;
  return public.store_json(s);
end $$;

-- Lo que ve el dueño sobre su plan.
create or replace function public.store_plan(p_store uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_member(p_store) then raise exception 'No podés ver esta tienda'; end if;
  return (select jsonb_build_object('store', public.store_json(s), 'billing', (select billing from public.studio_config where id = 1),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'amount', x.amount, 'months', x.months, 'until', x.until, 'method', x.method, 'created_at', x.created_at) order by x.created_at desc) from public.payments x where x.store_id = s.id), '[]'::jsonb))
    from public.stores s where s.id = p_store);
end $$;

-- ---------- Panel de Studio (solo administradores de Studio) ----------
create or replace function public.studio_public() returns jsonb
language sql stable security definer set search_path = public as $$ select data from public.studio_config where id = 1; $$;

create or replace function public.studio_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_studio_admin() then raise exception 'Solo para administradores de Studio'; end if;
  return jsonb_build_object(
    'config', (select jsonb_build_object('data', data, 'billing', billing) from public.studio_config where id = 1),
    'usage', jsonb_build_object('db', pg_database_size(current_database()),
      'photos', coalesce((select sum((o.metadata ->> 'size')::bigint) from storage.objects o where o.bucket_id = 'images'), 0)),
    'stores', coalesce((select jsonb_agg(public.store_json(s) || jsonb_build_object('note', s.note,
        'email', (select string_agg(u.email, ', ') from public.store_members m join auth.users u on u.id = m.user_id where m.store_id = s.id),
        'whatsapp', (select data ->> 'whatsapp' from public.settings where store_id = s.id),
        'products', (select count(*) from public.products where store_id = s.id),
        'orders', (select count(*) from public.orders where store_id = s.id),
        'last_order', (select max(created_at) from public.orders where store_id = s.id)) order by s.created_at desc) from public.stores s), '[]'::jsonb));
end $$;

create or replace function public.studio_save_config(p_data jsonb, p_billing text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_studio_admin() then raise exception 'Solo para administradores de Studio'; end if;
  -- Al pasar de alfa a beta, las pruebas cumplidas tienen unos días más antes de cerrar la tienda.
  if p_data ->> 'phase' = 'beta' then
    update public.stores s set trial_ends = public.py_today() + coalesce((c.data ->> 'notice_days')::int, 10)
      from public.studio_config c
      where c.id = 1 and c.data ->> 'phase' = 'alfa' and s.paid_until is null and s.trial_ends < public.py_today() + coalesce((c.data ->> 'notice_days')::int, 10);
  end if;
  update public.studio_config set data = data || p_data, billing = coalesce(p_billing, billing) where id = 1;
end $$;

-- p: status, note, trial_ends, paid_until, domain, price_initial, months_initial, price_normal (solo cambia lo que venga)
create or replace function public.studio_update_store(p_store uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.stores%rowtype;
begin
  if not public.is_studio_admin() then raise exception 'Solo para administradores de Studio'; end if;
  update public.stores set
    status = coalesce(p ->> 'status', status),
    note = coalesce(p ->> 'note', note),
    trial_ends = coalesce((p ->> 'trial_ends')::date, trial_ends),
    paid_until = case when p ? 'paid_until' then nullif(p ->> 'paid_until', '')::date else paid_until end,
    domain = case when p ? 'domain' then nullif(lower(trim(p ->> 'domain')), '') else domain end,
    price_initial = coalesce((p ->> 'price_initial')::bigint, price_initial),
    months_initial = coalesce((p ->> 'months_initial')::int, months_initial),
    price_normal = coalesce((p ->> 'price_normal')::bigint, price_normal)
  where id = p_store returning * into s;
  return public.store_json(s);
end $$;

create or replace function public.studio_register_payment(p_store uuid, p_months int, p_amount bigint, p_until date, p_method text, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.stores%rowtype;
begin
  if not public.is_studio_admin() then raise exception 'Solo para administradores de Studio'; end if;
  insert into public.payments (store_id, amount, months, until, method, note) values (p_store, p_amount, p_months, p_until, coalesce(nullif(p_method, ''), 'Transferencia'), coalesce(p_note, ''));
  update public.stores set paid_until = p_until, months_paid = months_paid + p_months where id = p_store returning * into s;
  return public.store_json(s);
end $$;

create or replace function public.studio_payments(p_store uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_studio_admin() then raise exception 'Solo para administradores de Studio'; end if;
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from public.payments x where x.store_id = p_store), '[]'::jsonb);
end $$;

-- ---------- Qué función puede llamar cada quien ----------
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname as n from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('py_today', 'is_studio_admin', 'is_member', 'store_state', 'store_is_open', 'my_store_ids', 'store_front', 'find_coupon', 'coupon_usage',
      'count_coupon_use', 'place_order', 'restock_on_cancel', 'sync_store_name', 'limit_products', 'slug_status', 'store_json', 'create_store', 'my_account',
      'open_store', 'publish_store', 'store_plan', 'studio_public', 'studio_overview', 'studio_save_config', 'studio_update_store', 'studio_register_payment', 'studio_payments') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.n in ('store_front', 'find_coupon', 'place_order', 'slug_status', 'studio_public') then
      execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.n in ('my_store_ids', 'create_store', 'my_account', 'open_store', 'publish_store', 'store_plan',
                  'studio_overview', 'studio_save_config', 'studio_update_store', 'studio_register_payment', 'studio_payments') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
