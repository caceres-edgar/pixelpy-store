// Reglas de negocio compartidas: precios, ofertas, stock, cupones
(function () {
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const has = (v) => v !== null && v !== undefined && v !== "";
  const saleActive = (p) => !!(p.sale_price && p.sale_price < p.price && (!p.sale_ends || today() <= p.sale_ends));
  const finalPrice = (p) => (saleActive(p) ? p.sale_price : p.price);
  const off = (p) => (saleActive(p) ? Math.round((1 - p.sale_price / p.price) * 100) : 0);
  const variants = (p) => (p.variants || []).filter((v) => v && v.name);
  const stockOf = (p, vname) => {
    const v = vname ? variants(p).find((x) => x.name === vname) : null;
    if (v && has(v.stock)) return Number(v.stock);
    if (variants(p).length && !vname) { const vs = variants(p); if (vs.every((x) => has(x.stock))) return vs.reduce((a, x) => a + Number(x.stock), 0); }
    return has(p.stock) ? Number(p.stock) : Infinity;
  };
  const soldOut = (p, vname) => stockOf(p, vname) <= 0;
  const endsIn = (p) => {
    if (!saleActive(p) || !p.sale_ends) return "";
    const end = new Date(p.sale_ends + "T23:59:59");
    const ms = end - new Date(); if (ms <= 0) return "";
    const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
    return d ? `${d}d ${h}h` : `${h}h ${m}m`;
  };

  // lines: [{p, qty}] ; devuelve {discount, freeShipping, error}
  function evalCoupon(c, lines, subtotal, deliveryPrice, usage) {
    const fmt = (n) => Math.round(n).toLocaleString("es-PY").replace(/,/g, ".");
    if (!c) return { error: "Ese código no existe" };
    if (!c.active) return { error: "Este código ya no está activo" };
    const t = today();
    if (c.starts && t < c.starts) return { error: "Este código todavía no está vigente" };
    if (c.ends && t > c.ends) return { error: "Este código venció" };
    if (c.max_uses && (c.uses || 0) >= c.max_uses) return { error: "Este código ya alcanzó su límite de usos" };
    if (c.min_total && subtotal < c.min_total) return { error: `Válido en compras desde Gs. ${fmt(c.min_total)}` };
    if (usage) {
      if (c.first_order_only && usage.customerOrders > 0) return { error: "Este código es solo para tu primera compra" };
      if (c.per_customer && usage.byCustomer >= c.per_customer) return { error: "Ya usaste este código" };
    }
    const cats = c.category_ids || [];
    const eligible = cats.length ? lines.filter((l) => (l.p.category_ids || []).some((id) => cats.includes(id))).reduce((a, l) => a + finalPrice(l.p) * l.qty, 0) : subtotal;
    if (cats.length && !eligible) return { error: "Ningún producto del carrito participa de este código" };
    if (c.type === "shipping") return { discount: 0, freeShipping: true, label: "Envío gratis" };
    let d = c.type === "pct" ? eligible * c.value / 100 : Math.min(c.value, eligible);
    if (c.max_discount) d = Math.min(d, c.max_discount);
    return { discount: Math.round(d), freeShipping: false, label: c.type === "pct" ? `${c.value}% OFF` : `Gs. ${fmt(c.value)} OFF` };
  }

  // Con delivery la dirección es obligatoria; si el cliente retira, no se pide.
  const needsAddress = (d) => !/retir|pick ?up/i.test((d && d.name) || "");

  window.Shop = { today, has, saleActive, finalPrice, off, variants, stockOf, soldOut, endsIn, evalCoupon, needsAddress };
})();
