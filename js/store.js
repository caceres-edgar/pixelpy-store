// Tienda pública
(function () {
  const { esc, num, safeUrl, icons, modal, toast } = window.UI;
  const { finalPrice, off, variants, stockOf, soldOut, endsIn, evalCoupon, needsAddress } = window.Shop;
  let S, cats, prods, pubCoupons = [], igPosts = [], root, shop = {};
  let view = "all", query = "";
  let cart = [], coupon = null;
  const K = (n) => `tienda_${n}:${shop.slug}`; // carrito, vistos y datos, separados por tienda
  const read = (n, d) => { try { return JSON.parse(localStorage.getItem(K(n))) || d; } catch (e) { return d; } };
  const write = (n, v) => { try { localStorage.setItem(K(n), JSON.stringify(v)); } catch (e) {} };
  const saveCart = () => { write("cart", cart); write("coupon", coupon); updateCartBadge(); };

  const money = (n) => `${esc(S.currency || "Gs.")} ${num(n)}`;
  const img = (src, alt = "", cls = "") => {
    const u = safeUrl(src);
    return u ? `<img class="${cls}" src="${esc(u)}" alt="${esc(alt)}" loading="lazy">` : `<div class="${cls} noimg">${esc((alt || "?").slice(0, 1))}</div>`;
  };
  const byId = (id) => prods.find((p) => p.id === id);
  const visible = () => prods.filter((p) => p.active !== false);
  const inCat = (cid) => visible().filter((p) => (p.category_ids || []).includes(cid));
  const waNum = () => String(S.whatsapp || "").replace(/\D/g, "");
  const linkTo = (p) => (shop.open ? window.Tenant.storeUrl(shop, { p }) : window.Tenant.previewUrl(shop.slug, p));
  const SOURCES = ["instagram", "estado", "qr", "whatsapp", "facebook", "tiktok"];
  const source = () => { try { return sessionStorage.getItem(K("src")) || "directo"; } catch (e) { return "directo"; } };

  function card(p) {
    const o = off(p), e = endsIn(p);
    return `<article class="card" data-open="${esc(p.id)}" tabindex="0" aria-label="${esc(p.name)}">
      <div class="card-img">${img(p.images && p.images[0], p.name)}
        ${o ? `<span class="badge">${o}% OFF</span>` : ""}${e ? `<span class="badge timer">Termina en ${esc(e)}</span>` : ""}
        ${soldOut(p) ? `<span class="badge out">Agotado</span>` : `<button class="add" data-add="${esc(p.id)}" aria-label="Agregar ${esc(p.name)}">${icons.plus}</button>`}
      </div>
      <h3>${esc(p.name)}</h3>
      <div class="prices">${o ? `<s>${money(p.price)}</s>` : ""}<b>${money(finalPrice(p))}</b></div>
    </article>`;
  }

  function rowCard(p) {
    const o = off(p);
    return `<article class="rcard" data-open="${esc(p.id)}" tabindex="0">
      <div class="rimg">${img(p.images && p.images[0], p.name)}${o ? `<span class="badge">${o}% OFF</span>` : ""}</div>
      <div class="rbody"><h3>${esc(p.name)}</h3><p class="desc">${esc(p.description || "")}</p>
        <div class="rfoot"><div class="prices">${o ? `<s>${money(p.price)}</s>` : ""}<b>${money(finalPrice(p))}</b></div>
        ${soldOut(p) ? `<span class="pill out">Agotado</span>` : `<button class="btn sm" data-add="${esc(p.id)}">Agregar</button>`}</div>
      </div></article>`;
  }

  function chips() {
    const list = [{ id: "all", name: "Todos" }];
    if (visible().some(off)) list.push({ id: "promo", name: "Promociones", icon: icons.tag });
    cats.filter((c) => c.active !== false && inCat(c.id).length).forEach((c) => list.push(c));
    return list.map((c) => `<button class="chip${view === c.id ? " on" : ""}" data-view="${esc(c.id)}">${c.icon || (c.image ? img(c.image, "", "chip-img") : "")}<span>${esc(c.name)}</span></button>`).join("");
  }

  function couponStrip() {
    if (!pubCoupons.length) return "";
    return `<div class="cstrip">${pubCoupons.map((c) => `<button class="cpn" data-cpn="${esc(c.code)}"><span class="cpn-code">${esc(c.code)}</span><span class="cpn-d">${esc(c.description || "")}</span><b>Usar</b></button>`).join("")}</div>`;
  }

  function body() {
    if (view === "promo") {
      const list = visible().filter(off);
      return `<section class="sec"><h2>Promociones</h2><div class="grid">${list.map(card).join("")}</div></section>`;
    }
    if (view !== "all") {
      const c = cats.find((x) => x.id === view);
      const list = inCat(view);
      return `<section class="sec"><h2>${esc(c ? c.name : "")}</h2>${list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<p class="muted">No hay productos en esta categoría.</p>`}</section>`;
    }
    const feat = visible().filter((p) => p.featured);
    let h = `<p class="how">Agregá productos, completá tus datos y enviá tu pedido por <b>WhatsApp</b>.</p>`;
    if (feat.length) { const seen = storySeen(); h += `<section class="sec stories" aria-label="Destacados"><h2 class="sr-only">Destacados</h2><div class="st-row">${feat.map((p, k) => `<button class="st-b${seen.includes(p.id) ? " seen" : ""}" data-story="${k}" aria-label="Ver destacado: ${esc(p.name)}"><span class="st-ring">${img(p.images && p.images[0], p.name)}</span>${off(p) ? `<i class="st-off">-${off(p)}%</i>` : ""}<span class="st-name">${esc(p.name.split(/\s+/).slice(0, 2).join(" "))}</span></button>`).join("")}</div></section>`; }
    h += couponStrip();
    const list = visible();
    if (list.length) h += `<section class="sec"><h2>Productos</h2><div class="rows">${list.map(rowCard).join("")}</div></section>`;
    else h += `<p class="muted pad">Todavía no hay productos.</p>`;
    const igAll = igPosts.filter((x) => !x.hidden);
    const ig = igAll.slice(0, igAll.length >= 3 ? Math.min(9, igAll.length - (igAll.length % 3)) : igAll.length);
    if (ig.length) h += `<section class="sec igp"><div class="igp-head">${igAvatar("igp-av")}<div class="igp-meta"><div class="igp-row"><b>${esc(igHandle())}</b>${safeUrl(S.instagram) ? `<a class="btn sm" href="${esc(S.instagram)}" target="_blank" rel="noopener">Seguir</a>` : ""}</div>
        <p class="small"><b>${igAll.length}</b> publicaciones</p><p class="small muted">${esc(S.tagline || "Lo último en Instagram")}</p></div></div>
      ${window.DB.mode === "demo" ? `<p class="muted small sim-note">Simulación: en la tienda real estas publicaciones llegan solas desde tu Instagram.</p>` : ""}
      <div class="ig-grid">${ig.map((x) => { const p = x.product_id && byId(x.product_id); const live = p && p.active !== false; const n = igImages(x).length; return `<button class="ig-item" data-ig="${esc(x.id)}" aria-label="${esc(live ? p.name : (x.caption || "Publicación").slice(0, 60))}">${img(igImages(x)[0], x.caption || "")}${n > 1 ? `<span class="ig-multi" aria-hidden="true">${IGI.multi}</span>` : ""}<span class="ig-hover">${live ? `<b>${esc(p.name)}</b><span>${money(finalPrice(p))}</span>` : `<span>Ver publicación</span>`}</span></button>`; }).join("")}</div></section>`;
    return h;
  }

  function socials() {
    const s = [];
    if (waNum()) s.push(`<a href="https://wa.me/${esc(waNum())}?text=${encodeURIComponent("Hola! Estoy viendo la tienda online de " + S.name + " y tengo una consulta.")}" target="_blank" rel="noopener" aria-label="WhatsApp">${icons.wa}</a>`);
    if (safeUrl(S.instagram)) s.push(`<a href="${esc(S.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${icons.ig}</a>`);
    if (safeUrl(S.facebook)) s.push(`<a href="${esc(S.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${icons.fb}</a>`);
    if (safeUrl(S.tiktok)) s.push(`<a href="${esc(S.tiktok)}" target="_blank" rel="noopener" aria-label="TikTok">${icons.tt}</a>`);
    return s.join("");
  }

  function render() {
    document.title = S.name || "Tienda";
    window.UI.applyTheme(S);
    const ann = S.announcement || (S.free_shipping_min ? `Envío gratis en compras desde ${S.currency} ${num(S.free_shipping_min)}` : "");
    root.innerHTML = `
      ${shop.preview ? `<div class="preview-bar"><span>Vista previa: tu tienda todavía no es pública.</span><a href="${esc(window.Tenant.adminUrl(shop.slug))}">Volver al panel</a></div>` : ""}
      ${ann ? `<div class="announce">${esc(ann)}</div>` : ""}
      <header class="top wrap">
        <div class="brand">${window.UI.logoImgs(S, "logo")}<div class="brand-row"><h1${safeUrl(S.logo) || safeUrl(S.logo_light) ? ' class="sr-only"' : ""}>${esc(S.name)}</h1><button class="icon-btn plain" id="info-btn" aria-label="Información de la tienda">${icons.info}</button></div></div>
        <div class="top-actions">
          ${window.UI.themeBtn("btn outline")}
          <button class="btn outline" id="search-btn">${icons.search}<span>Buscar</span></button>
          <button class="btn outline" id="cart-btn">${icons.cart}<span>Carrito</span><i id="cart-count"></i></button>
        </div>
      </header>
      <nav class="chips-bar"><div class="wrap chips" id="chips">${chips()}</div></nav>
      <main class="wrap" id="store-body">${body()}</main>
      <footer class="foot"><div class="wrap foot-in">${window.UI.logoImgs(S, "foot-logo")}<div><b>${esc(S.name)}</b>${S.address ? `<div class="muted small">${esc(S.address)}</div>` : ""}${S.schedule ? `<div class="muted small">${esc(S.schedule)}</div>` : ""}</div><div class="soc">${socials()}</div></div>
        <div class="wrap foot-legal"><button class="link" id="legal-btn">Datos de la tienda, cambios y privacidad</button><a class="link" href="${esc(window.Tenant.base)}">Hecha con PixelPy Store, de PixelPy Studio</a></div></footer>
      <button class="cart-bar" id="cart-bar" hidden></button>
      ${window.DB.mode === "demo" && shop.open ? `<a class="admin-fab" href="${esc(window.Tenant.adminUrl(shop.slug))}">Panel de esta tienda (demo)</a>` : ""}`;
    updateCartBadge();
  }

  function rerenderBody() {
    root.querySelector("#chips").innerHTML = chips();
    root.querySelector("#store-body").innerHTML = body();
    window.scrollTo({ top: 0 });
  }

  function updateCartBadge() {
    const n = cart.reduce((a, i) => a + i.qty, 0);
    const el = document.getElementById("cart-count");
    if (el) { el.textContent = n || ""; el.style.display = n ? "" : "none"; }
    const bar = document.getElementById("cart-bar");
    if (!bar) return;
    const lines = cartLines(), units = lines.reduce((a, l) => a + l.qty, 0);
    bar.hidden = !units;
    document.body.classList.toggle("has-cart", units > 0);
    if (units) bar.innerHTML = `${icons.cart}<span>${units} ${units === 1 ? "producto" : "productos"} · <b>${money(lines.reduce((a, l) => a + finalPrice(l.p) * l.qty, 0))}</b></span><strong>Ver carrito</strong>`;
  }

  function addToCart(id, qty = 1, variant = "") {
    const p = byId(id);
    if (!p) return;
    if (variants(p).length && !variant) return openProduct(id);
    if (soldOut(p, variant)) return toast("Sin stock", true);
    const max = stockOf(p, variant);
    const it = cart.find((i) => i.id === id && (i.variant || "") === variant);
    if (it) it.qty = Math.min(max, it.qty + qty); else cart.push({ id, variant, qty: Math.min(max, qty) });
    saveCart();
    toast("Agregado al carrito");
  }

  function openProduct(id) {
    const p = byId(id);
    if (!p) return;
    const imgs = (p.images || []).filter(safeUrl);
    const o = off(p), e = endsIn(p), vs = variants(p);
    let qty = 1, variant = vs.length === 1 && !soldOut(p, vs[0].name) ? vs[0].name : "";
    const similar = visible().filter((x) => x.id !== p.id && (x.category_ids || []).some((c) => (p.category_ids || []).includes(c))).slice(0, 4);
    const link = linkTo(p.id);
    const ask = `https://wa.me/${waNum()}?text=${encodeURIComponent(`Hola! Quiero consultar por: ${p.name} (${S.currency} ${num(finalPrice(p))})\n${link}`)}`;
    const m = modal(`
      <button class="icon-btn close" data-close aria-label="Cerrar">${icons.x}</button>
      <div class="pd">
        <div class="pd-gal">${imgs.length ? `<div class="gal" id="gal">${imgs.map((u) => `<div class="gal-item">${img(u, p.name)}</div>`).join("")}</div>${imgs.length > 1 ? `<div class="dots">${imgs.map((_, i) => `<button data-dot="${i}" aria-label="Imagen ${i + 1}"></button>`).join("")}</div>` : ""}` : img("", p.name, "gal-empty")}</div>
        <div class="pd-info">
          ${o ? `<span class="badge static">${o}% OFF</span>` : ""}${e ? ` <span class="badge static timer">La oferta termina en ${esc(e)}</span>` : ""}
          <h2>${esc(p.name)}</h2>
          <div class="prices big">${o ? `<s>${money(p.price)}</s>` : ""}<b>${money(finalPrice(p))}</b></div>
          ${vs.length ? `<div class="vblock"><span class="lbl">${esc(p.variant_label || "Opción")}</span><div class="vopts">${vs.map((v) => `<button class="vopt${variant === v.name ? " on" : ""}" data-v="${esc(v.name)}"${soldOut(p, v.name) ? " disabled" : ""}>${esc(v.name)}</button>`).join("")}</div></div>` : ""}
          <p id="stock-msg"></p>
          <p class="desc full">${esc(p.description || "")}</p>
          ${soldOut(p) ? `<p class="pill out">Agotado</p>` : `<div class="row"><div class="qty"><button id="qminus" aria-label="Menos">${icons.minus}</button><span id="qv">1</span><button id="qplus" aria-label="Más">${icons.plus}</button></div><button class="btn grow" id="pd-add">Agregar al carrito</button></div>`}
          <div class="row wrap-row pd-links">${waNum() ? `<a class="btn ghost sm" href="${esc(ask)}" target="_blank" rel="noopener">${icons.wa} Preguntar por WhatsApp</a>` : ""}<button class="btn ghost sm" id="pd-share">Copiar link</button><button class="btn ghost sm" id="pd-story">${icons.share} Compartir en mi estado</button></div>
          ${(S.delivery || []).length ? `<p class="muted small">Entrega: ${(S.delivery || []).map((d) => esc(d.name) + (d.price ? " " + money(d.price) : " gratis")).join(" · ")}${S.free_shipping_min ? ` · Gratis desde ${money(S.free_shipping_min)}` : ""}</p>` : ""}
        </div>
      </div>
      ${similar.length ? `<div class="pad sim"><h3>Productos similares</h3><div class="grid">${similar.map(card).join("")}</div></div>` : ""}`, { wide: true });
    const qv = m.q("#qv");
    const upd = () => {
      m.qa(".vopt").forEach((b) => b.classList.toggle("on", b.dataset.v === variant));
      const st = stockOf(p, variant || undefined);
      m.q("#stock-msg").innerHTML = st !== Infinity && st > 0 && st <= 5 ? `<span class="pill low">Solo quedan ${st} unidades</span>` : "";
      if (qv) { qty = Math.min(qty, Math.max(1, st)); qv.textContent = qty; }
    };
    m.qa(".vopt").forEach((b) => b.addEventListener("click", () => { variant = b.dataset.v; upd(); }));
    if (qv) {
      m.q("#qminus").addEventListener("click", () => { qty = Math.max(1, qty - 1); qv.textContent = qty; });
      m.q("#qplus").addEventListener("click", () => { qty = Math.min(stockOf(p, variant || undefined), qty + 1); qv.textContent = qty; });
      m.q("#pd-add").addEventListener("click", () => {
        if (vs.length && !variant) return toast(`Elegí ${String(p.variant_label || "una opción").toLowerCase()}`, true);
        addToCart(p.id, qty, variant); m.close();
      });
    }
    let storyFile = null;
    storyImage(p, link).then((f) => (storyFile = f)).catch(() => {});
    m.q("#pd-story").addEventListener("click", async () => {
      if (!storyFile) return toast("Preparando la imagen, probá de nuevo en un segundo");
      try { await navigator.clipboard.writeText(link); } catch (er) {}
      if (navigator.canShare && navigator.canShare({ files: [storyFile] })) {
        try { await navigator.share({ files: [storyFile], text: `${p.name} ${link}` }); return; } catch (er) { if (er && er.name === "AbortError") return; }
      }
      const a = document.createElement("a"); a.href = URL.createObjectURL(storyFile); a.download = storyFile.name; document.body.appendChild(a); a.click(); a.remove();
      toast("Imagen descargada y link copiado. Subila a tu estado de WhatsApp.");
    });
    m.q("#pd-share").addEventListener("click", async () => { try { await navigator.clipboard.writeText(link); toast("Link copiado"); } catch (er) { toast(link); } });
    m.qa("[data-dot]").forEach((b) => b.addEventListener("click", () => { const g = m.q("#gal"); g.scrollTo({ left: g.clientWidth * Number(b.dataset.dot), behavior: "smooth" }); }));
    m.el.addEventListener("click", (ev) => {
      const a = ev.target.closest(".sim [data-add]");
      if (a) { ev.stopPropagation(); addToCart(a.dataset.add); return; }
      const o2 = ev.target.closest(".sim [data-open]");
      if (o2) { m.close(); openProduct(o2.dataset.open); }
    });
    upd();
  }

  // Imagen vertical (1080x1920) para el estado de WhatsApp: foto, nombre, precio y dirección de la tienda.
  // ---------- Destacados estilo historias ----------
  const storySeen = () => read("story_seen", []);
  function openStories(start) {
    const list = visible().filter((p) => p.featured);
    if (!list.length) return;
    const DUR = 5000;
    let i = start, t0 = 0, acc = 0, paused = false, raf = 0, holdT = 0, held = false;
    const m = modal(`<div class="stv" id="stv"></div>`, { onClose: () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); const sn = storySeen(); root.querySelectorAll("[data-story]").forEach((b) => b.classList.toggle("seen", sn.includes(list[Number(b.dataset.story)] && list[Number(b.dataset.story)].id))); } });
    m.el.classList.add("st-overlay");
    const mark = (id) => { const l = storySeen(); if (!l.includes(id)) { l.push(id); write("story_seen", l); } };
    const render = () => {
      const p = list[i], o = off(p), out = soldOut(p), simple = !(p.variants || []).length;
      mark(p.id);
      m.q("#stv").innerHTML = `
        <div class="stv-bars">${list.map((_, k) => `<span><i style="width:${k < i ? 100 : 0}%"${k === i ? ' id="stv-cur"' : ""}></i></span>`).join("")}</div>
        <div class="stv-head">${igAvatar("igv-av")}<b>${esc(S.name)}</b><span class="stv-sub">Destacado</span><button class="stv-x" data-close aria-label="Cerrar">${icons.x}</button></div>
        <div class="stv-media" style="--bgimg:url('${esc(safeUrl(p.images && p.images[0]) ? new URL(safeUrl(p.images[0]), location.href).href.replace(/['()\\]/g, (c) => "%" + c.charCodeAt(0).toString(16)) : "")}')">${img(p.images && p.images[0], p.name)}</div>
        <button class="stv-tap l" data-st="-1" aria-label="Anterior"></button><button class="stv-tap r" data-st="1" aria-label="Siguiente"></button>
        <div class="stv-info">${o ? `<span class="stv-off">${o}% OFF</span>` : ""}<h3>${esc(p.name)}</h3>
          <p class="stv-price">${o ? `<s>${money(p.price)}</s> ` : ""}<b>${money(finalPrice(p))}</b></p>
          <div class="stv-acts">${out ? `<span class="pill out">Agotado</span>` : simple ? `<button class="btn" id="stv-add">${icons.cart} Agregar</button>` : ""}<button class="btn ${out || simple ? "ghost" : ""}" id="stv-open">Ver producto</button></div></div>`;
      t0 = performance.now(); acc = 0;
    };
    const go = (d) => { const n = i + d; if (n < 0) { t0 = performance.now(); acc = 0; return; } if (n >= list.length) { m.close(); return; } i = n; render(); };
    const tick = (now) => {
      if (!document.body.contains(m.el)) return;
      if (!paused) { const pr = Math.min(1, (acc + now - t0) / DUR); const c = m.q("#stv-cur"); if (c) c.style.width = pr * 100 + "%"; if (pr >= 1) go(1); }
      raf = requestAnimationFrame(tick);
    };
    const pause = () => { if (!paused) { acc += performance.now() - t0; paused = true; } };
    const resume = () => { if (paused) { t0 = performance.now(); paused = false; } };
    const vis = () => (document.hidden ? pause() : resume());
    document.addEventListener("visibilitychange", vis);
    m.el.addEventListener("pointerdown", (e) => { if (!e.target.closest(".stv-tap,.stv-media")) return; held = false; holdT = setTimeout(() => { held = true; pause(); }, 250); });
    m.el.addEventListener("pointerup", () => { clearTimeout(holdT); if (held) resume(); });
    m.el.addEventListener("click", (e) => {
      const tp = e.target.closest("[data-st]"); if (tp) { if (held) { held = false; return; } go(Number(tp.dataset.st)); return; }
      if (e.target.closest("#stv-add")) { addToCart(list[i].id); return; }
      if (e.target.closest("#stv-open")) { const id = list[i].id; m.close(); openProduct(id); }
    });
    const onKey = (e) => { if (!document.body.contains(m.el)) { document.removeEventListener("keydown", onKey); return; } if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); if (e.key === " ") { e.preventDefault(); paused ? resume() : pause(); } };
    document.addEventListener("keydown", onKey);
    let sx = null, sy = null;
    m.el.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    m.el.addEventListener("touchend", (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if (dy > 90 && Math.abs(dy) > Math.abs(dx)) m.close(); else if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { held = true; go(dx < 0 ? 1 : -1); setTimeout(() => (held = false), 0); } }, { passive: true });
    render(); raf = requestAnimationFrame(tick);
  }

  // ---------- Publicaciones estilo Instagram ----------
  const IGS = (p) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IGI = {
    heart: IGS('<path d="M12 20.5s-8-4.7-8-10.7A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 8 2.5c0 6-8 10.7-8 10.7Z"/>'),
    chat: IGS('<path d="M20.5 12a8.5 8.5 0 1 1-3.3-6.7A8.4 8.4 0 0 1 20.5 12Zm0 0V21l-3.6-2.3"/>'),
    send: IGS('<path d="M21 3 10 14M21 3l-7 18-4-7-7-4 18-7Z"/>'),
    save: IGS('<path d="M6 3h12v18l-6-4.5L6 21Z"/>'),
    multi: '<svg viewBox="0 0 24 24" width="20" height="20" fill="#fff" aria-hidden="true"><path d="M8 3h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-1V8a3 3 0 0 0-3-3H6a2 2 0 0 1 2-2Z"/><rect x="3" y="7" width="13" height="14" rx="2"/></svg>'
  };
  const waLink = (t) => `https://wa.me/${waNum()}?text=${encodeURIComponent(t)}`;
  const igImages = (x) => { const l = (Array.isArray(x.images) ? x.images : []).filter(safeUrl); return l.length ? l : [x.image]; };
  const igHandle = () => { const m = String(S.instagram || "").match(/instagram\.com\/([A-Za-z0-9._]+)/); return m ? m[1] : (S.name || "tienda").toLowerCase().replace(/[^a-z0-9._]/g, ""); };
  const igAvatar = (cls) => `<span class="${cls}">${safeUrl(S.logo) ? `<img src="${esc(safeUrl(S.logo))}" alt="">` : esc((S.name || "?").slice(0, 1))}</span>`;
  const igAgo = (d) => { const m = Math.max(1, Math.round((Date.now() - new Date(d)) / 60000)); if (m < 60) return `hace ${m} min`; const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`; const dd = Math.round(h / 24); return dd < 7 ? `hace ${dd} ${dd === 1 ? "día" : "días"}` : new Date(d).toLocaleDateString("es-PY", { day: "numeric", month: "long" }); };
  const igLiked = () => read("ig_likes", []);
  const igCaption = (t) => esc(t).replace(/(^|\s)([#@][\wáéíóúñ.]+)/gi, '$1<span class="ig-tag">$2</span>');

  function openIgPost(id) {
    const list = igPosts.filter((x) => !x.hidden);
    let i = Math.max(0, list.findIndex((x) => x.id === id)), slide = 0;
    const m = modal(`<div class="igv" id="igv"></div>`, { wide: true });
    m.el.classList.add("ig-overlay");
    const render = () => {
      const x = list[i], p = x.product_id && byId(x.product_id), live = p && p.active !== false, imgs = igImages(x), liked = igLiked().includes(x.id);
      slide = Math.min(slide, imgs.length - 1);
      m.q("#igv").innerHTML = `
        <div class="igv-media" id="igv-media">
          <div class="igv-track" style="transform:translateX(${-slide * 100}%)">${imgs.map((u) => `<div class="igv-slide">${img(u, x.caption || "")}</div>`).join("")}</div>
          ${imgs.length > 1 ? `${slide > 0 ? `<button class="igv-sl l" data-sl="-1" aria-label="Foto anterior">${icons.left}</button>` : ""}${slide < imgs.length - 1 ? `<button class="igv-sl r" data-sl="1" aria-label="Foto siguiente">${icons.right}</button>` : ""}<div class="igv-dots">${imgs.map((_, k) => `<i${k === slide ? ' class="on"' : ""}></i>`).join("")}</div>` : ""}
        </div>
        <div class="igv-side">
          <div class="igv-head">${igAvatar("igv-av")}<b>${esc(igHandle())}</b>${safeUrl(S.instagram) ? `<a class="igv-follow" href="${esc(S.instagram)}" target="_blank" rel="noopener">Seguir</a>` : ""}<button class="icon-btn plain igv-x" data-close aria-label="Cerrar">${icons.x}</button></div>
          <div class="igv-body"><p class="igv-cap"><b>${esc(igHandle())}</b> ${igCaption(x.caption || "")}</p><p class="igv-time">${igAgo(x.created_at)}</p>
            ${window.DB.mode === "demo" ? `<p class="muted small">Publicación simulada.</p>` : ""}</div>
          <div class="igv-acts"><button class="igv-a${liked ? " on" : ""}" id="igv-like" aria-label="Me gusta" aria-pressed="${liked}">${IGI.heart}</button>
            <a class="igv-a" href="${esc(waLink(`Hola! Vi esta publicación: ${(x.caption || "").slice(0, 80)}`))}" target="_blank" rel="noopener" aria-label="Consultar por WhatsApp">${IGI.chat}</a>
            <button class="igv-a" id="igv-share" aria-label="Compartir">${IGI.send}</button>
            ${safeUrl(x.permalink) ? `<a class="igv-a end" href="${esc(x.permalink)}" target="_blank" rel="noopener" aria-label="Ver en Instagram">${icons.ig}</a>` : ""}</div>
          ${live ? `<div class="igv-prod">${img((p.images || [])[0], p.name, "igv-pth")}<div><b>${esc(p.name)}</b><span>${money(finalPrice(p))}</span></div><button class="btn sm" id="igv-buy">Ver producto</button></div>` : `<div class="igv-prod none"><span class="muted small">Pronto en la tienda. Consultá por WhatsApp.</span></div>`}
        </div>
        ${i > 0 ? `<button class="igv-nav l" data-nav="-1" aria-label="Publicación anterior">${icons.left}</button>` : ""}
        ${i < list.length - 1 ? `<button class="igv-nav r" data-nav="1" aria-label="Publicación siguiente">${icons.right}</button>` : ""}`;
    };
    const go = (d) => { const n = i + d; if (n < 0 || n >= list.length) return; i = n; slide = 0; render(); };
    const sl = (d) => { const n = slide + d; if (n < 0 || n >= igImages(list[i]).length) return; slide = n; render(); };
    m.el.addEventListener("click", async (e) => {
      const nv = e.target.closest("[data-nav]"); if (nv) { go(Number(nv.dataset.nav)); return; }
      const s2 = e.target.closest("[data-sl]"); if (s2) { sl(Number(s2.dataset.sl)); return; }
      if (e.target.closest("#igv-like")) { const x = list[i], l = igLiked(), k = l.indexOf(x.id); k < 0 ? l.push(x.id) : l.splice(k, 1); write("ig_likes", l); render(); return; }
      if (e.target.closest("#igv-buy")) { const x = list[i]; m.close(); openProduct(x.product_id); return; }
      if (e.target.closest("#igv-share")) {
        const x = list[i], link = linkTo(x.product_id && byId(x.product_id) ? x.product_id : "");
        if (navigator.share) { try { await navigator.share({ text: (x.caption || "").slice(0, 120), url: link }); return; } catch (er) { if (er && er.name === "AbortError") return; } }
        try { await navigator.clipboard.writeText(link); toast("Link copiado"); } catch (er) { toast("No se pudo copiar el link", true); }
      }
    });
    m.el.addEventListener("dblclick", (e) => { if (e.target.closest("#igv-media") && !igLiked().includes(list[i].id)) m.q("#igv-like").click(); });
    const onKey = (e) => { if (!document.body.contains(m.el)) { document.removeEventListener("keydown", onKey); return; } if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    document.addEventListener("keydown", onKey);
    let sx = null, sy = null;
    m.el.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    m.el.addEventListener("touchend", (e) => {
      if (sx === null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; const onMedia = e.target.closest("#igv-media"); sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { if (onMedia && igImages(list[i]).length > 1) { const before = slide; sl(dx < 0 ? 1 : -1); if (before !== slide) return; } go(dx < 0 ? 1 : -1); }
    }, { passive: true });
    render();
  }

  async function storyImage(p, link) {
    const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const dark = document.documentElement.dataset.theme !== "light";
    x.fillStyle = dark ? "#000" : "#fff"; x.fillRect(0, 0, W, H);
    const load = (src) => new Promise((res, rej) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = rej; im.src = src; });
    const ph = (p.images || []).find(safeUrl);
    if (ph) {
      const im = await load(ph); const box = 920, sc = Math.min(box / im.width, box / im.height);
      x.fillStyle = "#fff"; x.beginPath(); x.roundRect(80, 260, box, box, 48); x.fill();
      x.save(); x.beginPath(); x.roundRect(80, 260, box, box, 48); x.clip();
      x.drawImage(im, 80 + (box - im.width * sc) / 2, 260 + (box - im.height * sc) / 2, im.width * sc, im.height * sc); x.restore();
    }
    const lg = dark ? S.logo : S.logo_light || S.logo;
    if (safeUrl(lg)) { try { const im = await load(lg); const w = 320, h = w * im.height / im.width; x.drawImage(im, (W - w) / 2, 60, w, h); } catch (e) {} }
    const ink = dark ? "#fff" : "#15131f", acc = (dark ? S.accent : S.accent_light) || ink;
    x.textAlign = "center"; x.fillStyle = ink; x.font = "700 64px Poppins, sans-serif";
    const words = String(p.name).split(" "); let line = "", y = 1300;
    for (const w of words) { const t = line ? line + " " + w : w; if (x.measureText(t).width > 920 && line) { x.fillText(line, W / 2, y); y += 78; line = w; } else line = t; if (y > 1460) break; }
    if (line && y <= 1460) x.fillText(line, W / 2, y);
    y += 120;
    if (off(p)) { x.fillStyle = dark ? "#a1a1aa" : "#5f5f6e"; x.font = "500 48px Poppins, sans-serif"; x.fillText(`${S.currency} ${num(p.price)}`, W / 2, y); const tw = x.measureText(`${S.currency} ${num(p.price)}`).width; x.fillRect(W / 2 - tw / 2, y - 16, tw, 4); y += 100; }
    x.fillStyle = acc; x.font = "800 96px Poppins, sans-serif"; x.fillText(`${S.currency} ${num(finalPrice(p))}`, W / 2, y);
    x.fillStyle = ink; x.font = "500 40px Poppins, sans-serif"; x.fillText("Pedilo en " + linkTo("").replace(/^https?:\/\//, ""), W / 2, 1820);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    return new File([blob], (p.sku || "producto") + "-estado.png", { type: "image/png" });
  }

  function openSearch() {
    const m = modal(`<div class="pad"><div class="search-box">${icons.search}<input id="sq" type="search" placeholder="Buscar productos" autofocus value="${esc(query)}"></div><div id="sr" class="sr"></div></div>`);
    const draw = () => {
      query = m.q("#sq").value.trim().toLowerCase();
      const list = query ? visible().filter((p) => (p.name + " " + (p.description || "")).toLowerCase().includes(query)) : [];
      m.q("#sr").innerHTML = query ? (list.length ? list.map((p) => `<button class="sr-item" data-sr="${esc(p.id)}">${img(p.images && p.images[0], p.name)}<span>${esc(p.name)}</span><b>${money(finalPrice(p))}</b></button>`).join("") : `<p class="muted">Sin resultados.</p>`) : "";
    };
    m.q("#sq").addEventListener("input", draw);
    m.q("#sr").addEventListener("click", (e) => { const b = e.target.closest("[data-sr]"); if (b) { m.close(); openProduct(b.dataset.sr); } });
    draw();
  }

  function cartLines() {
    cart = cart.filter((i) => byId(i.id) && byId(i.id).active !== false);
    return cart.map((i) => ({ ...i, p: byId(i.id) }));
  }

  async function totals(lines, deliv, usage) {
    const sub = lines.reduce((a, l) => a + finalPrice(l.p) * l.qty, 0);
    let res = null;
    if (coupon) { const c = await window.DB.findCoupon(coupon.code); res = evalCoupon(c, lines, sub, deliv ? Number(deliv.price) || 0 : 0, usage); }
    const disc = res && !res.error ? res.discount : 0;
    const freeByMin = !!(S.free_shipping_min && sub - disc >= S.free_shipping_min);
    const free = freeByMin || !!(res && !res.error && res.freeShipping);
    const delivery = deliv ? (free ? 0 : Number(deliv.price) || 0) : 0;
    return { sub, disc, res, free, delivery, total: sub - disc + delivery };
  }

  function openCart() {
    const m = modal(`<div class="drawer"><div class="drawer-head"><h2>Tu carrito</h2><button class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div><div id="cart-body" class="drawer-body"></div></div>`, { side: true });
    const draw = async () => {
      const lines = cartLines();
      if (!lines.length) { m.q("#cart-body").innerHTML = `<div class="empty">${icons.cart}<p>Tu carrito está vacío.</p><button class="btn" data-close>Ver productos</button></div>`; return; }
      const t = await totals(lines, null, null);
      const left = S.free_shipping_min ? S.free_shipping_min - (t.sub - t.disc) : 0;
      const minLeft = S.min_order ? S.min_order - t.sub : 0;
      m.q("#cart-body").innerHTML = `
        <div class="lines">${lines.map((l, i) => `<div class="line">${img(l.p.images && l.p.images[0], l.p.name)}<div class="grow"><b class="ln">${esc(l.p.name)}</b>${l.variant ? `<span class="muted small">${esc(l.p.variant_label || "Opción")}: ${esc(l.variant)}</span><br>` : ""}<span class="muted">${money(finalPrice(l.p))}</span>
          <div class="qty sm"><button data-dec="${i}" aria-label="Menos">${icons.minus}</button><span>${l.qty}</span><button data-inc="${i}" aria-label="Más">${icons.plus}</button></div></div>
          <button class="icon-btn plain" data-rm="${i}" aria-label="Quitar">${icons.trash}</button></div>`).join("")}</div>
        ${S.free_shipping_min ? `<div class="ship">${left > 0 ? `Te faltan <b>${money(left)}</b> para envío gratis` : `<b>¡Tenés envío gratis!</b>`}<div class="bar"><i style="width:${Math.min(100, ((t.sub - t.disc) / S.free_shipping_min) * 100)}%"></i></div></div>` : ""}
        <div class="cpbox">${coupon ? `<div class="cp-applied${t.res && t.res.error ? " bad" : ""}"><span><b>${esc(coupon.code)}</b> ${t.res && t.res.error ? esc(t.res.error) : esc(t.res ? t.res.label : "")}</span><button class="link" id="cp-rm">Quitar</button></div>` : `<form id="cp-form" class="row"><input id="cp-in" placeholder="¿Tenés un cupón?" autocomplete="off" class="grow"><button class="btn ghost sm">Aplicar</button></form>`}</div>
        <div class="sum sm"><span>Subtotal</span><span>${money(t.sub)}</span></div>
        ${t.disc ? `<div class="sum sm ok"><span>Descuento</span><span>− ${money(t.disc)}</span></div>` : ""}
        <div class="sum"><span>Total</span><b>${money(t.sub - t.disc)}</b></div>
        <p class="muted small">El costo de entrega se calcula en el siguiente paso.</p>
        ${minLeft > 0 ? `<p class="pill low">El pedido mínimo es ${money(S.min_order)}</p>` : ""}
        <button class="btn block" id="go-checkout"${minLeft > 0 ? " disabled" : ""}>Continuar</button>`;
      const go = m.q("#go-checkout"); if (go) go.addEventListener("click", () => checkout(m));
      const f = m.q("#cp-form");
      if (f) f.addEventListener("submit", async (e) => { e.preventDefault(); const code = m.q("#cp-in").value.trim().toUpperCase(); if (!code) return; const c = await window.DB.findCoupon(code); const r = evalCoupon(c, lines, t.sub, 0, null); if (r.error) return toast(r.error, true); coupon = { code: c.code }; saveCart(); toast("Cupón aplicado: " + r.label); draw(); });
      const rm = m.q("#cp-rm"); if (rm) rm.addEventListener("click", () => { coupon = null; saveCart(); draw(); });
    };
    m.q("#cart-body").addEventListener("click", (e) => {
      const t = e.target.closest("button"); if (!t) return;
      const idx = t.dataset.inc ?? t.dataset.dec ?? t.dataset.rm; if (idx === undefined) return;
      const it = cart[Number(idx)]; if (!it) return;
      const p = byId(it.id);
      if (t.dataset.inc !== undefined) it.qty = Math.min(stockOf(p, it.variant || undefined), it.qty + 1);
      if (t.dataset.dec !== undefined) it.qty--;
      if (t.dataset.rm !== undefined || it.qty <= 0) cart.splice(Number(idx), 1);
      saveCart(); draw();
    });
    draw();
  }

  function checkout(m) {
    const lines = cartLines();
    const deliv = S.delivery && S.delivery.length ? S.delivery : [{ name: "Retiro", price: 0 }];
    const pays = S.payments && S.payments.length ? S.payments : ["Efectivo"];
    const saved = read("customer", {});
    const body = m.q("#cart-body");
    body.innerHTML = `<form id="co" class="form">
      <button type="button" class="link" id="back">${icons.left} Volver al carrito</button>
      <h3>Tus datos</h3>
      <label>Nombre y apellido<input id="co-name" required value="${esc(saved.name || "")}" autocomplete="name"></label>
      <label>Teléfono / WhatsApp<input id="co-phone" required inputmode="tel" value="${esc(saved.phone || "")}" autocomplete="tel" placeholder="0981 123 456"></label>
      <label><span class="lbl-i">${icons.pxDelivery}Entrega</span><select id="co-del">${deliv.map((d, i) => `<option value="${i}">${esc(d.name)}${d.price ? " (+" + money(d.price) + ")" : ""}</option>`).join("")}</select></label>
      <label id="co-addr-l">Dirección / referencia<textarea id="co-addr" rows="2" maxlength="300" placeholder="Barrio, calle, referencia o link de Google Maps">${esc(saved.address || "")}</textarea></label>
      <label><span class="lbl-i">${icons.pxPay}Forma de pago</span><select id="co-pay">${pays.map((p) => `<option>${esc(p)}</option>`).join("")}</select></label>
      <div id="co-transfer"></div>
      <label>Notas (opcional)<textarea id="co-notes" rows="2"></textarea></label>
      <label class="check"><input type="checkbox" id="co-optin"> Quiero recibir novedades y ofertas por WhatsApp</label>
      <div id="co-sum"></div>
      <p class="muted small">Verificá bien el pedido y la forma de pago antes de enviarlo.</p>
      <button class="btn block wa-btn" id="co-send">${icons.wa} Enviar pedido por WhatsApp</button>
    </form>`;
    let T;
    const addr = m.q("#co-addr");
    addr.addEventListener("input", () => addr.setCustomValidity(""));
    const upd = async () => {
      const d = deliv[m.q("#co-del").value];
      m.q("#co-addr-l").hidden = !needsAddress(d); addr.required = needsAddress(d);
      T = await totals(lines, d, null);
      m.q("#co-sum").innerHTML = `<div class="sum sm"><span>Subtotal</span><span>${money(T.sub)}</span></div>
        ${T.disc ? `<div class="sum sm ok"><span>Cupón ${esc(coupon.code)}</span><span>− ${money(T.disc)}</span></div>` : ""}
        <div class="sum sm"><span>Entrega</span><span>${T.free && Number(d.price) ? `<s class="muted">${money(d.price)}</s> Gratis` : money(T.delivery)}</span></div>
        <div class="sum"><span>Total</span><b>${money(T.total)}</b></div>`;
      const isT = /transfer/i.test(m.q("#co-pay").value) && S.transfer_info;
      m.q("#co-transfer").innerHTML = isT ? `<div class="note"><b>Datos para transferir</b><br>${esc(S.transfer_info).replace(/\n/g, "<br>")}</div>` : "";
    };
    m.q("#co-del").addEventListener("change", upd); m.q("#co-pay").addEventListener("change", upd); upd();
    m.q("#back").addEventListener("click", () => { m.close(); openCart(); });
    m.q("#co").addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = deliv[m.q("#co-del").value];
      if (needsAddress(d) && !addr.value.trim()) { addr.setCustomValidity("Escribí la dirección de entrega"); addr.reportValidity(); return; }
      const btn = m.q("#co-send"); btn.disabled = true;
      const customer = { name: m.q("#co-name").value.trim(), phone: m.q("#co-phone").value.trim(), address: needsAddress(d) ? addr.value.trim() : "", payment: m.q("#co-pay").value, delivery: d.name };
      write("customer", { name: customer.name, phone: customer.phone, address: customer.address || saved.address || "" });
      if (coupon) {
        const usage = await window.DB.couponUsage(coupon.code, customer.phone);
        T = await totals(lines, d, usage);
        if (T.res && T.res.error) { btn.disabled = false; toast(T.res.error, true); coupon = null; saveCart(); upd(); return; }
      } else T = await totals(lines, d, null);
      const items = lines.map((l) => ({ id: l.id, name: l.p.name, variant: l.variant || "", price: finalPrice(l.p), qty: l.qty }));
      const order = { customer, items, subtotal: T.sub, discount: T.disc, coupon: coupon && T.res && !T.res.error ? { code: coupon.code, label: T.res.label } : null, delivery: T.delivery, total: T.total, notes: m.q("#co-notes").value.trim(), opt_in: m.q("#co-optin").checked, source: source() };
      let res;
      try { res = await window.DB.createOrder(order); }
      catch (er) { btn.disabled = false; toast("No se pudo registrar el pedido: " + er.message, true); return; }
      const cur = S.currency;
      const sItems = res.items || items;
      T = { ...T, sub: res.subtotal ?? T.sub, disc: res.discount ?? T.disc, delivery: res.delivery ?? T.delivery, total: res.total ?? T.total };
      if (order.coupon && !res.coupon && window.DB.mode !== "demo") order.coupon = null;
      const msg = [
        `Hola! Quiero hacer este pedido (#${res.code}):`, "",
        ...sItems.map((i) => `• ${i.qty} x ${i.name}${i.variant ? " (" + i.variant + ")" : ""} — ${cur} ${num(i.price * i.qty)}`), "",
        `Subtotal: ${cur} ${num(T.sub)}`,
        order.coupon ? `Cupón ${order.coupon.code}: ${T.disc ? "−" + cur + " " + num(T.disc) : order.coupon.label}` : "",
        `Entrega: ${d.name} ${T.delivery ? cur + " " + num(T.delivery) : "(gratis)"}`,
        `*Total: ${cur} ${num(T.total)}*`, "",
        `Nombre: ${customer.name}`, `Teléfono: ${customer.phone}`,
        customer.address ? `Dirección: ${customer.address}` : "", `Pago: ${customer.payment}`,
        order.notes ? `Notas: ${order.notes}` : ""
      ].filter((x, i, a) => x !== "" || a[i - 1] !== "").join("\n");
      const url = `https://wa.me/${waNum()}?text=${encodeURIComponent(msg)}`;
      cart = []; coupon = null; saveCart();
      body.innerHTML = `<div class="done"><div class="done-ic">${icons.wa}</div><h3>¡Pedido #${esc(res.code)} registrado!</h3><p>Tocá el botón para enviarlo por WhatsApp y te confirmamos enseguida.</p><a class="btn block wa-btn" href="${esc(url)}" target="_blank" rel="noopener">${icons.wa} Abrir WhatsApp</a>
        <div class="after-order">${safeUrl(S.instagram) ? `<a class="btn ghost" href="${esc(S.instagram)}" target="_blank" rel="noopener">${icons.ig} Seguinos en Instagram</a>` : ""}${waNum() ? `<button class="btn ghost" id="save-vcf">${icons.wa} Guardar nuestro WhatsApp</button>` : ""}</div>
        <button class="btn ghost block" data-close>Seguir comprando</button></div>`;
      const vb = body.querySelector("#save-vcf");
      if (vb) vb.addEventListener("click", () => {
        const vcf = ["BEGIN:VCARD", "VERSION:3.0", "FN:" + S.name, "ORG:" + S.name, "TEL;TYPE=CELL:+" + waNum(), safeUrl(S.instagram) ? "URL:" + S.instagram : "", "END:VCARD"].filter(Boolean).join("\r\n");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([vcf], { type: "text/vcard" })); a.download = (S.name || "tienda").replace(/[^\w]+/g, "-") + ".vcf"; document.body.appendChild(a); a.click(); a.remove();
      });
      try { window.open(url, "_blank", "noopener"); } catch (er) {}
    });
  }

  function openInfo() {
    modal(`<button class="icon-btn close" data-close aria-label="Cerrar">${icons.x}</button><div class="pad info">
      ${window.UI.logoImgs(S, "info-logo")}<h2>${esc(S.name)}</h2>${S.tagline ? `<p class="muted">${esc(S.tagline)}</p>` : ""}
      ${S.about ? `<p class="desc full">${esc(S.about)}</p>` : ""}
      ${S.address ? `<p><b>Dirección:</b> ${esc(S.address)}</p>` : ""}
      ${S.schedule ? `<p><b>Horario:</b> ${esc(S.schedule)}</p>` : ""}
      ${waNum() ? `<p><b>WhatsApp:</b> +${esc(waNum())}</p>` : ""}
      <div class="soc big">${socials()}</div></div>`);
  }

  function openLegal() {
    const l = S.legal || {}, row = (k, v) => (v ? `<p><b>${k}:</b> ${esc(v)}</p>` : "");
    modal(`<button class="icon-btn close" data-close aria-label="Cerrar">${icons.x}</button><div class="pad info legal"><h2>Datos de la tienda</h2>
      ${row("Titular", l.owner)}${row("RUC", l.ruc)}${row("Domicilio", l.address)}${row("Correo", l.email)}${waNum() ? row("WhatsApp", "+" + waNum()) : ""}
      <h3>Cambios, devoluciones y garantía</h3><p class="desc full">${esc(l.returns || "Consultá por WhatsApp antes de comprar.")}</p>
      <h3>Tus datos</h3><p class="desc full">Tu nombre, teléfono y dirección se usan para preparar y entregar tu pedido, y los guarda ${esc(l.owner || S.name)}. Solo te escriben con novedades si marcás esa casilla, y podés pedir la baja cuando quieras. Esta página recuerda tu carrito y tus datos de envío en este dispositivo.</p></div>`);
  }

  function bind() {
    root.addEventListener("click", async (e) => {
      const add = e.target.closest("[data-add]");
      if (add) { e.stopPropagation(); addToCart(add.dataset.add); return; }
      const cp = e.target.closest("[data-cpn]");
      if (cp) { coupon = { code: cp.dataset.cpn }; saveCart(); try { await navigator.clipboard.writeText(cp.dataset.cpn); } catch (er) {} toast(`Cupón ${cp.dataset.cpn} listo: se aplica en el carrito`); return; }
      const v = e.target.closest("[data-view]");
      if (v) { view = v.dataset.view; rerenderBody(); return; }
      const sc = e.target.closest("[data-scroll]");
      if (sc) { const c = root.querySelector("#carousel"); c.scrollBy({ left: Number(sc.dataset.scroll) * c.clientWidth * 0.8, behavior: "smooth" }); return; }
      const o = e.target.closest("[data-open]");
      if (o) { openProduct(o.dataset.open); return; }
      const st = e.target.closest("[data-story]");
      if (st) { openStories(Number(st.dataset.story)); return; }
      const ig = e.target.closest("[data-ig]");
      if (ig) {
        openIgPost(ig.dataset.ig);
        return;
      }
      if (e.target.closest("#cart-btn, #cart-bar")) openCart();
      if (e.target.closest("#search-btn")) openSearch();
      if (e.target.closest("#info-btn")) openInfo();
      if (e.target.closest("#legal-btn")) openLegal();
    });
    root.addEventListener("keydown", (e) => { const o = e.target.closest("[data-open]"); if (o && e.key === "Enter" && e.target === o) openProduct(o.dataset.open); });
  }

  window.Store = {
    async mount(el, ref, product) {
      root = el;
      root.className = "store";
      const f = await window.DB.front(ref);
      shop = f ? f.store : {};
      if (!f || !f.settings) {
        document.title = f ? f.store.name : "Tienda no encontrada";
        window.UI.applyTheme({});
        root.innerHTML = `<div class="closed"><h1>${f ? esc(f.store.name) : "No encontramos esa tienda"}</h1><p>${f ? "Esta tienda no está disponible en este momento." : "Revisá la dirección. Puede que haya cambiado."}</p>
          <div class="row wrap-row">${f ? `<a class="btn ghost" href="${esc(window.Tenant.adminUrl(ref))}">Es mi tienda</a>` : ""}<a class="btn" href="${esc(window.Tenant.base)}">Ir a PixelPy Studio</a></div></div>`;
        return;
      }
      ({ settings: S, categories: cats, products: prods, coupons: pubCoupons, ig: igPosts } = f);
      view = "all"; query = "";
      cart = read("cart", []); coupon = read("coupon", null);
      const o = (new URLSearchParams(location.search).get("o") || "").toLowerCase();
      if (SOURCES.includes(o)) try { sessionStorage.setItem(K("src"), o); } catch (e) {}
      render();
      bind();
      if (product) openProduct(product);
    },
    openProduct
  };
})();
