-- PixelPy Store como primera tienda de Studio (8 productos, 5 categorías, ajustes).
-- Antes: corré schema.sql y creá tu usuario en Authentication > Users.
-- Cambiá TU_CORREO, las dos veces que aparece abajo, por el correo de ese usuario. Se corre UNA vez.

insert into public.studio_admins (user_id) select id from auth.users where email = 'TU_CORREO' on conflict do nothing;
insert into public.stores (slug, name, published, trial_ends, paid_until, note)
  values ('pixelpy', 'PixelPy Store', true, current_date, '2099-12-31', 'Tienda propia') on conflict (slug) do nothing;
insert into public.store_members (store_id, user_id)
  select s.id, u.id from public.stores s, auth.users u where s.slug = 'pixelpy' and u.email = 'TU_CORREO' on conflict do nothing;

do $$ begin
  if not exists (select 1 from public.studio_admins) then raise exception 'No encontré ese correo en Authentication > Users. Revisá TU_CORREO'; end if;
end $$;

insert into public.settings (store_id, data) values ((select id from public.stores where slug = 'pixelpy'), '{"name": "PixelPy Store", "tagline": "Gadgets, accesorios y herramientas", "about": "Tienda online de gadgets, accesorios y herramientas. Hacé tu pedido y te respondemos por WhatsApp.", "logo": "img/logo-dark.png", "accent": "#FEED00", "currency": "Gs.", "whatsapp": "595986818318", "instagram": "https://www.instagram.com/pixelpystore", "facebook": "https://www.facebook.com/pixelpystore", "tiktok": "https://www.tiktok.com/@pixelpystore", "address": "", "schedule": "", "announcement": "", "delivery": [{"name": "Delivery", "price": 10000}], "payments": ["Contraentrega", "Transferencia"], "free_shipping_min": 0, "min_order": 0, "transfer_info": "", "logo_light": "img/logo-light.png", "accent_light": "#312682"}'::jsonb)
  on conflict (store_id) do nothing;

insert into public.categories (store_id, id, name, image, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'c-gadgets', 'Gadgets', 'img/p2.jpg', true, 1) on conflict (store_id, id) do nothing;
insert into public.categories (store_id, id, name, image, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'c-bluetooth', 'Bluetooth', 'img/p1.jpg', true, 2) on conflict (store_id, id) do nothing;
insert into public.categories (store_id, id, name, image, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'c-accesorios', 'Accesorios', 'img/p8.jpg', true, 3) on conflict (store_id, id) do nothing;
insert into public.categories (store_id, id, name, image, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'c-herramientas', 'Herramientas', 'img/p6.jpg', true, 4) on conflict (store_id, id) do nothing;
insert into public.categories (store_id, id, name, image, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'c-otros', 'Otros', 'img/p7.jpg', true, 5) on conflict (store_id, id) do nothing;

insert into public.products (store_id, id, sku, name, description, price, sale_price, sale_ends, category_ids, images, variant_label, variants, stock, featured, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'p1', 'PX-001', 'Auricular Inalambrico Ecopower EP H132', '¡Nuevo Auricular Inalámbrico EP-H132! Perfecto para tu día a día, cómodo y con una calidad que te atrapará.

✅ Sonido estéreo de alta calidad
✅ Conexión Bluetooth
✅ Batería de 400mAh
✅ Alcance de 10-15 metros
✅ Micrófono integrado', 148000, 115000, '', '["c-gadgets","c-bluetooth"]'::jsonb, '["img/p1.jpg"]'::jsonb, 'Color', '[{"name":"Negro","stock":4}]'::jsonb, 4, true, true, 1) on conflict (store_id, id) do nothing;
insert into public.products (store_id, id, sku, name, description, price, sale_price, sale_ends, category_ids, images, variant_label, variants, stock, featured, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'p2', 'PX-002', 'Cargador Portatil LUO de 10800mAh', 'Cargador Portatil LUO de 10800mAh', 110000, 99000, '', '["c-gadgets","c-accesorios"]'::jsonb, '["img/p2.jpg"]'::jsonb, '', '[]'::jsonb, null, true, true, 2) on conflict (store_id, id) do nothing;
insert into public.products (store_id, id, sku, name, description, price, sale_price, sale_ends, category_ids, images, variant_label, variants, stock, featured, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'p3', 'PX-003', 'Dispensador de Agua Automatico Luo', 'Dispensador de Agua Automatico Luo con carga USB Tipo-C', 85000, 74000, '', '["c-gadgets","c-accesorios"]'::jsonb, '["img/p3.jpg"]'::jsonb, '', '[]'::jsonb, null, false, true, 3) on conflict (store_id, id) do nothing;
insert into public.products (store_id, id, sku, name, description, price, sale_price, sale_ends, category_ids, images, variant_label, variants, stock, featured, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'p4', 'PX-004', 'VENTILADOR PORTATIL', 'Ventilador Portatil', 68000, 56000, '', '["c-gadgets","c-accesorios"]'::jsonb, '["img/p4.jpg"]'::jsonb, '', '[]'::jsonb, null, true, true, 4) on conflict (store_id, id) do nothing;
insert into public.products (store_id, id, sku, name, description, price, sale_price, sale_ends, category_ids, images, variant_label, variants, stock, featured, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'p5', 'PX-005', 'Auricular Inalambrico Ecopower BT 5.3', 'Auriculares Bluetooth 5.3 con sonido de Alta Fidelidad. Marca Ecopower, diseños variados.', 135000, 99000, '', '["c-gadgets","c-accesorios"]'::jsonb, '["img/p5.jpg"]'::jsonb, '', '[]'::jsonb, null, true, true, 5) on conflict (store_id, id) do nothing;
insert into public.products (store_id, id, sku, name, description, price, sale_price, sale_ends, category_ids, images, variant_label, variants, stock, featured, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'p6', 'PX-006', 'HIDROLAVADORA MEGASTAR LA002', '¡Potencia portátil que lo puede todo! Hidrolavadora compacta con batería de 1300mAh, potencia de 150W y presión de 108psi. Caudal máximo de 180L/H y sistema de 12 émbolos individuales.

Incluye: manguera, cargador, dispensador de espuma, 2 boquillas, pistola de alta presión, filtro, conector rápido y batería. Funciona con DC 18.5V y AC 110-220V. ¡Ideal para autos, patios, paredes y más!', 350000, 299000, '', '["c-gadgets","c-herramientas"]'::jsonb, '["img/p6.jpg"]'::jsonb, '', '[]'::jsonb, null, true, true, 6) on conflict (store_id, id) do nothing;
insert into public.products (store_id, id, sku, name, description, price, sale_price, sale_ends, category_ids, images, variant_label, variants, stock, featured, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'p7', 'PX-007', 'LAMPARA DE ESCRITORIO', 'Lámpara de escritorio. Diseños varios, consultá el modelo que necesitás.', 110000, 85000, '', '["c-otros"]'::jsonb, '["img/p7.jpg"]'::jsonb, '', '[]'::jsonb, null, false, true, 7) on conflict (store_id, id) do nothing;
insert into public.products (store_id, id, sku, name, description, price, sale_price, sale_ends, category_ids, images, variant_label, variants, stock, featured, active, position) values ((select id from public.stores where slug = 'pixelpy'), 'p8', 'PX-008', 'Set de Adaptadores Universal 5 Piezas', 'Set de Adaptadores Universal 5 Piezas', 48000, 36000, '', '["c-otros"]'::jsonb, '["img/p8.jpg"]'::jsonb, '', '[]'::jsonb, null, false, true, 8) on conflict (store_id, id) do nothing;
