window.TIENDA_SEED = (() => { const d = new Date(); d.setDate(d.getDate() + 3); const END = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); return {
  settings: {
    name: "PixelPy Store",
    tagline: "Gadgets, accesorios y herramientas",
    about: "Tienda online de gadgets, accesorios y herramientas. Hacé tu pedido y te respondemos por WhatsApp.",
    logo: "img/logo-dark.png",
    logo_light: "img/logo-light.png",
    accent: "#FEED00",
    accent_light: "#312682",
    currency: "Gs.",
    whatsapp: "595986818318",
    instagram: "https://www.instagram.com/pixelpystore",
    facebook: "https://www.facebook.com/pixelpystore",
    tiktok: "https://www.tiktok.com/@pixelpystore",
    address: "",
    schedule: "",
    announcement: "",
    delivery: [
            { name: "Delivery", price: 10000 }
    ],
    payments: ["Contraentrega", "Transferencia"],
    free_shipping_min: 300000,
    min_order: 0,
    transfer_info: "Banco: (ejemplo)\nCuenta: (ejemplo)\nTitular: (ejemplo)\nEnviá el comprobante por WhatsApp."
  },
  categories: [
    { id: "c-gadgets", name: "Gadgets", image: "img/p2.jpg", position: 1, active: true },
    { id: "c-bluetooth", name: "Bluetooth", image: "img/p1.jpg", position: 2, active: true },
    { id: "c-accesorios", name: "Accesorios", image: "img/p8.jpg", position: 3, active: true },
    { id: "c-herramientas", name: "Herramientas", image: "img/p6.jpg", position: 4, active: true },
    { id: "c-otros", name: "Otros", image: "img/p7.jpg", position: 5, active: true }
  ],
  coupons: [
    { id: "cp1", code: "PIXEL10", type: "pct", value: 10, min_total: 150000, max_discount: 30000, starts: "", ends: "", max_uses: 100, per_customer: 1, first_order_only: false, public: true, active: true, uses: 3, category_ids: [], description: "10% OFF en compras desde Gs. 150.000 (tope Gs. 30.000)" },
    { id: "cp2", code: "ENVIOGRATIS", type: "shipping", value: 0, min_total: 100000, max_discount: 0, starts: "", ends: "", max_uses: 0, per_customer: 0, first_order_only: false, public: true, active: true, uses: 5, category_ids: [], description: "Delivery gratis desde Gs. 100.000" },
    { id: "cp3", code: "BIENVENIDO", type: "fixed", value: 15000, min_total: 80000, max_discount: 0, starts: "", ends: "", max_uses: 0, per_customer: 1, first_order_only: true, public: false, active: true, uses: 1, category_ids: [], description: "Gs. 15.000 de descuento en tu primera compra" },
    { id: "cp4", code: "AURIS20", type: "pct", value: 20, min_total: 0, max_discount: 0, starts: "", ends: "", max_uses: 20, per_customer: 1, first_order_only: false, public: false, active: false, uses: 0, category_ids: ["c-bluetooth"], description: "20% en auriculares Bluetooth" }
  ],
  products: [
    { id: "p1", sku: "PX-001", name: "Auricular Inalambrico Ecopower EP H132", price: 148000, sale_price: 115000, featured: true, active: true, stock: 4, position: 1, variant_label: "Color", variants: [{ name: "Negro", stock: 4 }],
      category_ids: ["c-gadgets", "c-bluetooth"], images: ["img/p1.jpg"],
      description: "¡Nuevo Auricular Inalámbrico EP-H132! Perfecto para tu día a día, cómodo y con una calidad que te atrapará.\n\n✅ Sonido estéreo de alta calidad\n✅ Conexión Bluetooth\n✅ Batería de 400mAh\n✅ Alcance de 10-15 metros\n✅ Micrófono integrado" },
    { id: "p2", sku: "PX-002", name: "Cargador Portatil LUO de 10800mAh", price: 110000, sale_price: 99000, featured: true, active: true, stock: null, position: 2,
      category_ids: ["c-gadgets", "c-accesorios"], images: ["img/p2.jpg"], description: "Cargador Portatil LUO de 10800mAh" },
    { id: "p3", sku: "PX-003", name: "Dispensador de Agua Automatico Luo", price: 85000, sale_price: 74000, featured: false, active: true, stock: null, position: 3,
      category_ids: ["c-gadgets", "c-accesorios"], images: ["img/p3.jpg"], description: "Dispensador de Agua Automatico Luo con carga USB Tipo-C" },
    { id: "p4", sku: "PX-004", name: "VENTILADOR PORTATIL", price: 68000, sale_price: 56000, featured: true, active: true, stock: null, position: 4,
      category_ids: ["c-gadgets", "c-accesorios"], images: ["img/p4.jpg"], description: "Ventilador Portatil" },
    { id: "p5", sku: "PX-005", name: "Auricular Inalambrico Ecopower BT 5.3", price: 135000, sale_price: 99000, featured: true, active: true, stock: null, position: 5,
      category_ids: ["c-gadgets", "c-accesorios"], images: ["img/p5.jpg"], description: "Auriculares Bluetooth 5.3 con sonido de Alta Fidelidad. Marca Ecopower, diseños variados." },
    { id: "p6", sku: "PX-006", name: "HIDROLAVADORA MEGASTAR LA002", price: 350000, sale_price: 299000, featured: true, active: true, stock: null, position: 6, sale_ends: END,
      category_ids: ["c-gadgets", "c-herramientas"], images: ["img/p6.jpg"],
      description: "¡Potencia portátil que lo puede todo! Hidrolavadora compacta con batería de 1300mAh, potencia de 150W y presión de 108psi. Caudal máximo de 180L/H y sistema de 12 émbolos individuales.\n\nIncluye: manguera, cargador, dispensador de espuma, 2 boquillas, pistola de alta presión, filtro, conector rápido y batería. Funciona con DC 18.5V y AC 110-220V. ¡Ideal para autos, patios, paredes y más!" },
    { id: "p7", sku: "PX-007", name: "LAMPARA DE ESCRITORIO", price: 110000, sale_price: 85000, featured: false, active: true, stock: null, position: 7,
      category_ids: ["c-otros"], images: ["img/p7.jpg"], description: "Lámpara de escritorio. Diseños varios, consultá el modelo que necesitás." },
    { id: "p8", sku: "PX-008", name: "Set de Adaptadores Universal 5 Piezas", price: 48000, sale_price: 36000, featured: false, active: true, stock: null, position: 8,
      category_ids: ["c-otros"], images: ["img/p8.jpg"], description: "Set de Adaptadores Universal 5 Piezas" }
  ]
}; })();

// Publicaciones de Instagram de ejemplo (SIMULACIÓN para el modo demo)
window.TIENDA_SAMPLE_IG = function () {
  const ago = (h) => new Date(Date.now() - h * 3600000).toISOString();
  return [
    { id: "ig-d1", image: "img/p3.jpg", caption: "Nuevo ingreso: dispensador automático recargable 💧 Consultá por DM", created_at: ago(2), product_id: "draft-1", hidden: false },
    { id: "ig-d2", image: "img/p7.jpg", caption: "Lámpara LED con 3 tonos de luz, ideal para estudiar ✨", created_at: ago(20), product_id: "draft-2", hidden: false },
    { id: "ig-7", image: "img/p5.jpg", images: ["img/p5.jpg", "img/p1.jpg", "img/p2.jpg"], caption: "Armá tu combo para el día a día 🎧🔋 Deslizá para ver más #tecnologia #paraguay", created_at: ago(26), product_id: "p5", hidden: false },
    { id: "ig-1", image: "img/p6.jpg", caption: "Hidrolavadora Megastar en oferta 🔥", created_at: ago(30), product_id: "p6", hidden: false },
    { id: "ig-2", image: "img/p1.jpg", caption: "Auriculares EP H132, sonido y batería para todo el día 🎧", created_at: ago(54), product_id: "p1", hidden: false },
    { id: "ig-3", image: "img/p2.jpg", caption: "Cargador portátil LUO 10.800 mAh 🔋", created_at: ago(80), product_id: "p2", hidden: false },
    { id: "ig-4", image: "img/p5.jpg", caption: "Auriculares BT 5.3 con estuche de carga", created_at: ago(120), product_id: "p5", hidden: false },
    { id: "ig-5", image: "img/p4.jpg", caption: "Ventilador portátil para el calor 🌞", created_at: ago(160), product_id: "p4", hidden: false },
    { id: "ig-6", image: "img/p8.jpg", caption: "Set de adaptadores universales para viajar ✈️", created_at: ago(210), product_id: "p8", hidden: false }
  ];
};
window.TIENDA_SAMPLE_DRAFTS = function () {
  return [
    { id: "draft-1", sku: "", name: "", price: 0, sale_price: null, featured: false, active: false, stock: null, position: 90, ig_draft: true, category_ids: [], images: ["img/p3.jpg"], description: "Nuevo ingreso: dispensador automático recargable 💧 Consultá por DM" },
    { id: "draft-2", sku: "", name: "", price: 0, sale_price: null, featured: false, active: false, stock: null, position: 91, ig_draft: true, category_ids: [], images: ["img/p7.jpg"], description: "Lámpara LED con 3 tonos de luz, ideal para estudiar ✨" }
  ];
};

// Pedidos de ejemplo, solo para el modo demo
window.TIENDA_SAMPLE_ORDERS = function () {
  const ago = (d, h) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, 15, 0, 0); return x.toISOString(); };
  const it = (id, name, price, qty) => ({ id, name, price, qty });
  const mk = (code, d, h, status, name, phone, addr, pay, items) => {
    const sub = items.reduce((a, i) => a + i.price * i.qty, 0);
    return { id: "o-" + code, code, created_at: ago(d, h), status, customer: { name, phone, address: addr, payment: pay, delivery: "Delivery" }, items, subtotal: sub, delivery: 10000, total: sub + 10000, notes: "" };
  };
  return [
    mk("A7K2Q", 0, 10, "nuevo", "María González", "0981 123 456", "Barrio Jara, cerca del colegio", "Transferencia", [it("p1", "Auricular Inalambrico Ecopower EP H132", 115000, 1), it("p2", "Cargador Portatil LUO de 10800mAh", 99000, 1)]),
    mk("B3M8P", 0, 9, "nuevo", "Carlos Benítez", "0972 555 210", "Lambaré, Av. Cacique Lambaré", "Contraentrega", [it("p6", "HIDROLAVADORA MEGASTAR LA002", 299000, 1)]),
    mk("C9T4R", 1, 18, "confirmado", "Lucía Martínez", "0985 777 001", "Fernando de la Mora", "Transferencia", [it("p4", "VENTILADOR PORTATIL", 56000, 2)]),
    mk("D2W6S", 2, 15, "enviado", "Diego Ramírez", "0991 340 112", "San Lorenzo centro", "Contraentrega", [it("p5", "Auricular Inalambrico Ecopower BT 5.3", 99000, 1), it("p8", "Set de Adaptadores Universal 5 Piezas", 36000, 1)]),
    mk("E5H1V", 4, 11, "entregado", "Ana Villalba", "0976 908 455", "Luque, Barrio Itapuamí", "Transferencia", [it("p7", "LAMPARA DE ESCRITORIO", 85000, 1)]),
    mk("F8N3X", 6, 20, "entregado", "Jorge Duarte", "0982 221 334", "Asunción, Villa Morra", "Contraentrega", [it("p1", "Auricular Inalambrico Ecopower EP H132", 115000, 2)]),
    mk("G1L7Z", 9, 13, "cancelado", "Paola Cáceres", "0961 450 980", "Capiatá", "Contraentrega", [it("p3", "Dispensador de Agua Automatico Luo", 74000, 1)]),
    ...more()
  ].map((o) => Object.assign(o, { history: hist(o) }));
  function hist(o) {
    const flow = ["nuevo", "confirmado", "enviado", "entregado"];
    const t = new Date(o.created_at).getTime(), h = 3600000;
    if (o.status === "cancelado") return [{ status: "nuevo", at: o.created_at }, { status: "cancelado", at: new Date(t + 2 * h).toISOString() }];
    return flow.slice(0, flow.indexOf(o.status) + 1).map((s, i) => ({ status: s, at: new Date(t + i * 3 * h).toISOString() }));
  }
  function more() {
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const P = [["p1", "Auricular Inalambrico Ecopower EP H132", 115000], ["p2", "Cargador Portatil LUO de 10800mAh", 99000], ["p3", "Dispensador de Agua Automatico Luo", 74000], ["p4", "VENTILADOR PORTATIL", 56000], ["p5", "Auricular Inalambrico Ecopower BT 5.3", 99000], ["p6", "HIDROLAVADORA MEGASTAR LA002", 299000], ["p7", "LAMPARA DE ESCRITORIO", 85000], ["p8", "Set de Adaptadores Universal 5 Piezas", 36000]];
    const N = [["Rocío Giménez", "0981 402 118"], ["Hugo Ortiz", "0971 233 905"], ["Fernanda López", "0983 610 447"], ["Marcos Insfrán", "0994 118 260"], ["Sofía Acosta", "0975 880 312"], ["Nicolás Riveros", "0982 770 154"], ["Belén Sanabria", "0961 305 776"], ["Gustavo Ayala", "0985 222 690"], ["Liz Fretes", "0973 540 038"], ["Ramón Cabrera", "0991 667 421"], ["Mónica Báez", "0984 019 532"], ["Iván Escobar", "0972 845 117"], ["María González", "0981 123 456"], ["Jorge Duarte", "0982 221 334"], ["Ana Villalba", "0976 908 455"]];
    const A = ["Asunción, Sajonia", "Luque centro", "San Lorenzo, Barrio Reducto", "Fernando de la Mora, Zona Norte", "Lambaré", "Mariano Roque Alonso", "Capiatá ruta 2", "Asunción, Recoleta"];
    const out = [];
    for (let d = 1; d <= 80; d++) {
      const n = r() < 0.35 + (80 - d) / 160 ? (r() < 0.25 ? 2 : 1) : 0;
      for (let k = 0; k < n; k++) {
        const [name, phone] = pick(N);
        const items = [];
        const cnt = r() < 0.3 ? 2 : 1;
        for (let j = 0; j < cnt; j++) { const [id, nm, pr] = pick(P); if (!items.some((x) => x.id === id)) items.push(it(id, nm, pr, r() < 0.15 ? 2 : 1)); }
        const status = d <= 1 ? pick(["confirmado", "confirmado"]) : d <= 3 ? pick(["enviado", "entregado"]) : r() < 0.08 ? "cancelado" : "entregado";
        const code = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(r() * 32)]).join("");
        const o = mk(code, d, 9 + Math.floor(r() * 11), status, name, phone, pick(A), r() < 0.55 ? "Contraentrega" : "Transferencia", items);
        o.source = pick(["instagram", "instagram", "directo", "estado", "qr"]);
        if (r() < 0.35) o.opt_in = true;
        if (o.subtotal >= 150000 && r() < 0.3) { const disc = Math.min(30000, Math.round(o.subtotal * 0.1)); o.coupon = { code: "PIXEL10", label: "10% OFF" }; o.discount = disc; o.total -= disc; }
        out.push(o);
      }
    }
    return out;
  }
};

// Base de una tienda nueva: nada de datos de otra.
window.TIENDA_BLANK = {
  name: "", tagline: "", about: "", logo: "", logo_light: "", accent: "#FEED00", accent_light: "#312682", currency: "Gs.",
  whatsapp: "", instagram: "", facebook: "", tiktok: "", address: "", schedule: "", announcement: "",
  delivery: [], payments: [], free_shipping_min: 0, min_order: 0, transfer_info: "",
  legal: { owner: "", ruc: "", address: "", email: "", returns: "" }
};

// Clientes de ejemplo para el panel de Studio en modo demo
window.STUDIO_SEED = function () {
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const st = (slug, name, x) => Object.assign({ id: "s-" + slug, slug, name, domain: null, published: true, status: "activa", trial_ends: day(-30), paid_until: null, months_paid: 0, price_initial: 70000, months_initial: 3, price_normal: 110000, note: "", created_at: new Date(Date.now() - 45 * 864e5).toISOString(), email: slug + "@ejemplo.com", whatsapp: "595981555000", products: 0, orders: 0, last_order: null, sample: true }, x);
  return {
    config: { signup_open: true, trial_days: 14, price_initial: 70000, months_initial: 3, price_normal: 110000, currency: "Gs.", notice_days: 10, lock_days: 0, close_days: 0, max_stores: 2, max_products: 200, whatsapp: "" },
    billing: "Banco: (ejemplo)\nCuenta: (ejemplo)\nTitular: (ejemplo)",
    user: null, payments: [
      { id: "py1", store_id: "s-dulce-hogar", amount: 210000, months: 3, until: day(12), method: "Transferencia", note: "", created_at: new Date(Date.now() - 78 * 864e5).toISOString() },
      { id: "py2", store_id: "s-moda-lua", amount: 70000, months: 1, until: day(-16), method: "Transferencia", note: "", created_at: new Date(Date.now() - 46 * 864e5).toISOString() }
    ],
    stores: [
      st("pixelpy", "PixelPy Store", { paid_until: "2099-12-31", price_initial: 0, price_normal: 0, note: "Tienda propia", email: "studio@ejemplo.com", sample: false }),
      st("dulce-hogar", "Dulce Hogar", { paid_until: day(12), months_paid: 3, products: 46, orders: 31, last_order: new Date(Date.now() - 864e5).toISOString() }),
      st("moda-lua", "Moda Lua", { paid_until: day(-16), months_paid: 1, products: 88, orders: 12, last_order: new Date(Date.now() - 6 * 864e5).toISOString() }),
      st("vivero-ita", "Vivero Itá", { trial_ends: day(5), products: 9, orders: 2, last_order: new Date(Date.now() - 2 * 864e5).toISOString() }),
      st("tecno-sur", "Tecno Sur", { trial_ends: day(-3), published: false, products: 1 })
    ]
  };
};
