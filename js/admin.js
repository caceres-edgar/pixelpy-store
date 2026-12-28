// Panel de administración
(function () {
  const UI = window.UI;
  const { esc, num, safeUrl, icons, modal, confirmDialog, toast } = UI;
  const DB = window.DB;
  let root, shop, S, cats = [], prods = [], orders = [], coupons = [], drafts = [], igPosts = [], contacts = [];
  const Shop = window.Shop;
  let tab = "resumen";
  const selected = new Set();
  const st8 = { period: 30, oq: "", ost: "todos", odate: "all", opage: 1, pq: "", pcat: "", pstate: "all", psort: "pos", ppage: 1, iq: "", ist: "all", rperiod: 30, rview: "dia" };
  const PAGE = 15;

  const STATUSES = [
    ["nuevo", "Nuevo"], ["confirmado", "Confirmado"],
    ["enviado", "Enviado"], ["entregado", "Entregado"], ["cancelado", "Cancelado"]
  ];
  const stLabel = (s) => (STATUSES.find((x) => x[0] === s) || [s, s])[1];
  const money = (n) => `${esc(S.currency || "Gs.")} ${num(n)}`;
  const thumb = (u, alt = "") => (safeUrl(u) ? `<img class="th" src="${esc(safeUrl(u))}" alt="${esc(alt)}">` : `<div class="th noimg">${esc(alt.slice(0, 1) || "?")}</div>`);
  const fmtDate = (d) => { const x = new Date(d); return isNaN(x) ? "" : x.toLocaleString("es-PY", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
  const run = async (fn, okMsg) => { try { const r = await fn(); if (okMsg) toast(okMsg); return r; } catch (e) { toast(e.message || "Error", true); throw e; } };
  const I = (p) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const NI = {
    resumen: icons.pxPanel.replace('width="20" height="20"', 'width="18" height="18"'),
    pedidos: icons.pxChat.replace('width="20" height="20"', 'width="18" height="18"'),
    clientes: I('<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 9M22 21a7 7 0 0 0-4-6.3"/>'),
    productos: I('<path d="m21 8-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8"/>'),
    inventario: I('<path d="M3 3h18v4H3zM5 7v14h14V7M10 11h4"/>'),
    categorias: icons.grid.replace('width="20" height="20"', 'width="18" height="18"'),
    cupones: icons.tag.replace('width="20" height="20"', 'width="18" height="18"'),
    plan: icons.pxPay.replace('width="20" height="20"', 'width="18" height="18"'),
    reportes: I('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'),
    ajustes: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    store: icons.pxStore.replace('width="20" height="20"', 'width="18" height="18"'),
    contactos: I('<path d="M4 4h16v16H4z"/><circle cx="12" cy="10" r="3"/><path d="M7 18a5 5 0 0 1 10 0"/>'),
    instagram: icons.ig.replace('width="20" height="20"', 'width="18" height="18"'),
    out: I('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
    menu: I('<path d="M3 6h18M3 12h18M3 18h18"/>'),
    hist: I('<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>'),
    tools: I('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
    dl: I('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
    ul: I('<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>')
  };
  const day = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const daysAgo = (n) => { const x = day(new Date()); x.setDate(x.getDate() - n); return x; };
  const valid = (l) => l.filter((o) => o.status !== "cancelado");
  const inRange = (o, from, to) => { const t = new Date(o.created_at); return t >= from && (!to || t < to); };
  const sumT = (l) => l.reduce((a, o) => a + (Number(o.total) || 0), 0);
  const custKey = (c) => String((c && c.phone) || "").replace(/\D/g, "").slice(-9) || (c && c.name) || "";
  const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : a ? 100 : 0);
  const delta = (a, b) => { if (!b) return `<span class="delta">sin datos previos</span>`; const d = pct(a, b); return `<span class="delta ${d > 0 ? "up" : d < 0 ? "down" : ""}">${d > 0 ? "▲" : d < 0 ? "▼" : "•"} ${Math.abs(d)}%</span>`; };
  const pager = (total, page, key) => {
    const pages = Math.max(1, Math.ceil(total / PAGE));
    if (pages === 1) return `<div class="pager"><span class="muted small">${total} resultado${total === 1 ? "" : "s"}</span></div>`;
    return `<div class="pager"><span class="muted small">${(page - 1) * PAGE + 1}–${Math.min(total, page * PAGE)} de ${total}</span><div class="row"><button class="btn ghost sm" data-pg="${key}" data-to="${page - 1}"${page <= 1 ? " disabled" : ""}>${icons.left}</button><span class="small">Página ${page} de ${pages}</span><button class="btn ghost sm" data-pg="${key}" data-to="${page + 1}"${page >= pages ? " disabled" : ""}>${icons.right}</button></div></div>`;
  };
  const bindPager = (main) => main.querySelectorAll("[data-pg]").forEach((b) => b.addEventListener("click", () => { st8[b.dataset.pg] = Number(b.dataset.to); draw(); }));
  const lowStock = () => prods.filter((p) => p.active !== false && Shop.stockOf(p) <= 5).sort((a, b) => Shop.stockOf(a) - Shop.stockOf(b));

  // ---------- SHELL ----------
  const NAV = [["resumen", "Inicio"], ["pedidos", "Pedidos"], ["productos", "Productos"], ["clientes", "Clientes"], ["cupones", "Cupones"], ["instagram", "Instagram"], ["reportes", "Reportes"], ["plan", "Mi plan"], ["ajustes", "Ajustes"]];
  // Instagram se muestra solo si hay publicaciones: la conexión con Meta todavía no está disponible.
  const nav = () => NAV.filter(([id]) => id !== "instagram" || igPosts.length || drafts.length);
  const MAIN_TABS = ["resumen", "pedidos", "productos"];
  // Vistas que viven dentro de otra sección
  const PARENT = { inventario: "productos", categorias: "productos", contactos: "clientes" };
  const sectionOf = (t) => PARENT[t] || t;
  const VIEWS = {
    productos: [["productos", "Productos"], ["inventario", "Stock"], ["categorias", "Categorías"]],
    clientes: [["clientes", "Todos"], ["contactos", "Aceptan novedades"]]
  };
  const viewTabs = () => `<div class="seg views">${VIEWS[sectionOf(tab)].map(([id, n]) => `<button data-view-tab="${id}" class="${tab === id ? "on" : ""}">${n}</button>`).join("")}</div>`;
  const badge = (id) => {
    const nNew = orders.filter((o) => o.status === "nuevo").length, nLow = lowStock().length;
    if (id === "pedidos" && nNew) return `<i class="nbadge">${nNew}</i>`;
    if (id === "productos" && nLow) return `<i class="nbadge warn" title="Productos con stock bajo">${nLow}</i>`;
    if (id === "instagram" && drafts.length) return `<i class="nbadge">${drafts.length}</i>`;
    return "";
  };
  const demoData = () => (DB.mode === "demo" && shop.slug === "pixelpy" ? " Datos de ejemplo." : "");
  const shopUrl = () => (shop.open ? window.Tenant.storeUrl(shop) : window.Tenant.previewUrl(shop.slug));
  const salir = async () => { await DB.studio.logout(); location.href = window.Tenant.base + "#entrar"; };
  async function mountPanel() {
    root.innerHTML = `<div class="adm">
      <aside class="side-nav" id="sn">
        <div class="sn-brand">${safeUrl(S.logo) ? `<img src="${esc(safeUrl(S.logo))}" alt="">` : ""}<div><b class="a-brand${safeUrl(S.logo) ? " sr-only" : ""}">${esc(S.name)}</b><small>Panel de administración</small></div></div>
        <nav id="sn-nav"></nav>
        <div class="sn-foot">${DB.mode === "demo" ? `<span class="pill-demo">Modo demo</span>` : ""}
          <a class="sn-link" href="${esc(shopUrl())}">${NI.store}<span>Ver tienda</span></a><a class="sn-link" href="${esc(window.Tenant.base)}#mis-tiendas">${icons.grid.replace('width="20" height="20"', 'width="18" height="18"')}<span>Mis tiendas</span></a><button class="sn-link" id="logout">${NI.out}<span>Salir</span></button></div>
      </aside>
      <div class="adm-body">
        <header class="topbar"><h1 id="tb-title"></h1>
          <div class="gsearch"><span>${icons.search}</span><input id="gs" type="search" placeholder="Buscar pedidos, productos, clientes…  ( / )" autocomplete="off"><div class="gs-res" id="gs-res" hidden></div></div>
          ${UI.themeBtn()}
          <button class="btn sm" id="tb-new">${icons.plus}<span class="hide-m">Nuevo producto</span></button></header>
        <div id="a-notice"></div>
        <main class="adm-main" id="a-main"><p class="muted">Cargando…</p></main>
      </div>
      <nav class="tabbar" id="tabbar" aria-label="Secciones"></nav></div>`;
    root.querySelector("#logout").addEventListener("click", salir);
    ["#sn-nav", "#tabbar"].forEach((x) => root.querySelector(x).addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) go(b.dataset.tab); }));
    root.querySelector("#a-main").addEventListener("click", (e) => { const b = e.target.closest("[data-view-tab]"); if (b) go(b.dataset.viewTab); });
    root.querySelector("#tb-new").addEventListener("click", () => editProduct(null));
    globalSearch();
    await reload();
    draw();
  }
  function go(t) { tab = t; draw(); root.querySelector(".adm-main").scrollTop = 0; window.scrollTo(0, 0); }
  async function reload() {
    let all;
    [S, cats, all, orders, coupons, igPosts, contacts] = await Promise.all([DB.getSettings(), DB.listCategories(), DB.listProducts(), DB.listOrders(), DB.listCoupons(), DB.listIgPosts().catch(() => []), DB.listContacts().catch(() => [])]);
    // Pedidos viejos en "preparando" (estado que ya no existe) se muestran como confirmados.
    orders.forEach((o) => { if (o.status === "preparando") o.status = "confirmado"; });
    drafts = all.filter((p) => p.ig_draft); prods = all.filter((p) => !p.ig_draft);
  }
  function draw() {
    const sec = sectionOf(tab);
    root.querySelector("#sn-nav").innerHTML = nav().map(([id, n]) => `<button class="sn-link${sec === id ? " on" : ""}" data-tab="${id}">${NI[id]}<span>${n}</span>${badge(id)}</button>`).join("");
    const inMore = !MAIN_TABS.includes(sec);
    root.querySelector("#tabbar").innerHTML = NAV.filter(([id]) => MAIN_TABS.includes(id)).map(([id, n]) => `<button data-tab="${id}" class="${sec === id ? "on" : ""}">${NI[id]}<span>${n}</span>${badge(id)}</button>`).join("") +
      `<button data-tab="mas" class="${inMore ? "on" : ""}">${NI.menu}<span>Más</span>${badge("instagram")}</button>`;
    root.querySelector("#tb-title").textContent = sec === "mas" ? "Más" : NAV.find((x) => x[0] === sec)[1];
    const main = root.querySelector("#a-main");
    drawNotice();
    ({ mas: drawMore, contactos: drawContacts, instagram: drawInstagram, resumen: drawSummary, pedidos: drawOrders, productos: drawProducts, inventario: drawInventory, categorias: drawCategories, cupones: drawCoupons, clientes: drawCustomers, reportes: drawReports, plan: drawPlan, ajustes: drawSettings })[tab](main);
  }

  // Aviso del plan arriba del panel, solo cuando hay algo que hacer.
  const dmyL = (d) => (d ? d.split("-").reverse().join("/") : "");
  const daysTo = (d) => Math.round((new Date(d) - new Date(shop.today)) / 864e5);
  function drawNotice() {
    const t = { prueba: !shop.alfa && daysTo(shop.trial_ends) <= 5 ? `Tu prueba termina el ${dmyL(shop.trial_ends)}.` : "",
      prueba_vencida: `Tu prueba terminó el ${dmyL(shop.trial_ends)}. Tu tienda no se ve y no podés hacer cambios, pero tus datos siguen guardados.`,
      atrasada: `Tu pago venció el ${dmyL(shop.paid_until)}. Tu tienda sigue funcionando.`,
      bloqueada: `Tu pago venció el ${dmyL(shop.paid_until)}. Podés atender pedidos, pero no cambiar productos ni ajustes.`,
      cerrada: "Tu tienda está cerrada. Tus datos siguen guardados.", pausada: "Tu tienda está en pausa. Escribinos para reactivarla." }[shop.state] || "";
    root.querySelector("#a-notice").innerHTML = t && tab !== "plan" ? `<div class="notice"><span>${esc(t)}</span><button class="btn sm" id="nt-plan">Ver mi plan</button></div>` : "";
    const b = root.querySelector("#nt-plan"); if (b) b.addEventListener("click", () => go("plan"));
  }

  // Primeros pasos: se muestra en Inicio hasta que la tienda se publica.
  function firstSteps(box) {
    if (shop.published) { box.innerHTML = ""; return; }
    const l = S.legal || {}, live = prods.some((p) => p.active !== false);
    const steps = [
      [live, "Cargá tu primer producto", "Con foto, nombre y precio. Si tenés muchos, importalos desde Excel.", live ? "Agregar otro" : "Agregar producto", () => editProduct(null)],
      [!!(l.owner && l.address && l.email), "Completá los datos del titular", "Nombre, domicilio y correo. Tus clientes los ven al pie de la tienda.", "Completar", () => { go("ajustes"); const f = root.querySelector("#f-legal"); f.scrollIntoView(); f.querySelector("input").focus({ preventScroll: true }); }],
      [!!(S.payments || []).length && !!(S.delivery || []).length, "Definí cómo entregás y cobrás", "Formas de entrega con su costo y formas de pago.", "Revisar", () => go("ajustes")],
      [!!(S.logo || S.logo_light), "Subí tu logo", "Es opcional: sin logo se muestra el nombre.", "Subir", () => go("ajustes")]
    ];
    const ready = steps[0][0] && steps[1][0];
    box.innerHTML = `<section class="card2 steps"><div class="card2-h"><h3>Prepará tu tienda para publicarla</h3><a class="link" href="${esc(window.Tenant.previewUrl(shop.slug))}">Ver cómo queda</a></div>
      ${steps.map(([ok, n, d, b], i) => `<div class="step${ok ? " ok" : ""}"><i aria-hidden="true">${ok ? "✓" : ""}</i><div class="grow"><b>${n}</b><small class="muted">${d}</small></div><button class="btn ghost sm" data-step="${i}">${b}</button></div>`).join("")}
      <button class="btn block" id="st-pub"${ready ? "" : " disabled"}>Publicar mi tienda</button>${ready ? "" : `<p class="muted small">Para publicar hacen falta un producto y los datos del titular.</p>`}</section>`;
    box.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => steps[Number(b.dataset.step)][4]()));
    box.querySelector("#st-pub").addEventListener("click", async () => {
      shop = await run(() => DB.studio.publish(shop.id, true));
      await mountPanel(); published();
    });
  }
  function published() {
    const u = window.Tenant.storeUrl(shop);
    const m = modal(`<div class="pad info"><h2>Tu tienda ya está publicada</h2><p>Compartí esta dirección con tus clientes:</p><p class="pub-url"><b>${esc(u.replace(/^https?:\/\//, ""))}</b></p>
      <div class="row wrap-row"><button class="btn" id="pb-copy">Copiar dirección</button><a class="btn ghost" href="${esc(u)}">Abrir mi tienda</a></div><p class="muted small">En Ajustes tenés el código QR y un link para cada red.</p></div>`);
    m.q("#pb-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(u); toast("Dirección copiada"); } catch (e) { toast(u); } });
  }

  // ---------- MI PLAN ----------
  const planPrice = (s) => (s.months_paid < s.months_initial ? s.price_initial : s.price_normal);
  async function drawPlan(main) {
    main.innerHTML = `<p class="muted">Cargando…</p>`;
    const [p, cfg] = await run(() => Promise.all([DB.studio.plan(shop.id), DB.studio.config()]));
    if (tab !== "plan") return;
    shop = p.store;
    const [label, cls] = window.Studio.STATE[shop.state], wa = String(cfg.whatsapp || "").replace(/\D/g, "");
    const left = Math.max(0, shop.months_initial - shop.months_paid);
    main.innerHTML = `<div class="pg-head"><div><h2>Mi plan</h2><p class="muted">PixelPy Store para ${esc(shop.name)}</p></div></div>
      <section class="card2 plan"><div class="card2-h"><h3>${shop.paid_until ? `Pago al día hasta el ${dmyL(shop.paid_until)}` : shop.alfa && daysTo(shop.trial_ends) < 0 ? "Piloto gratis" : `Prueba gratis hasta el ${dmyL(shop.trial_ends)}`}</h3><span class="st ${cls}">${label}</span></div>
        <p><b class="big">${shop.alfa ? "Gratis" : `${esc(cfg.currency)} ${num(planPrice(shop))}`}</b> ${shop.alfa ? "durante el piloto" : "por mes"}</p>
        <p class="muted">${shop.alfa ? `Estamos en fase alfa y no se cobra. En la beta: ${left && shop.price_initial !== shop.price_normal ? `${esc(cfg.currency)} ${num(shop.price_initial)} por mes los primeros ${left} meses y después ` : ""}${esc(cfg.currency)} ${num(shop.price_normal)} por mes. Te avisamos antes.` : left && shop.price_initial !== shop.price_normal ? `Precio de ${left === 1 ? "tu próximo mes" : `tus próximos ${left} meses`}. Después, ${esc(cfg.currency)} ${num(shop.price_normal)} por mes.` : "Sin comisión por venta."}</p></section>${shop.alfa ? "" : `
      <section class="card2"><div class="card2-h"><h3>Cómo pagar</h3></div>${p.billing ? `<p class="desc full">${esc(p.billing)}</p>` : `<p class="muted">Escribinos y te pasamos los datos para transferir.</p>`}
        ${wa ? `<a class="btn wa-btn" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(`Hola! Les paso el comprobante de mi tienda ${shop.name} (${shop.slug}).`)}">${icons.wa} Enviar comprobante</a>` : ""}</section>`}
      ${shop.alfa ? "" : `<section class="card2"><div class="card2-h"><h3>Pagos registrados</h3></div>${p.payments.length ? `<table class="tbl2"><tbody>${p.payments.map((x) => `<tr><td>${fmtDate(x.created_at)}<small>${esc(x.method)}</small></td><td>${x.months} ${x.months === 1 ? "mes" : "meses"}<small>hasta ${dmyL(x.until)}</small></td><td class="r"><b>${esc(cfg.currency)} ${num(x.amount)}</b></td></tr>`).join("")}</tbody></table>` : `<p class="muted">Todavía no hay pagos.</p>`}</section>`}`;
  }

  // Menú "Más" del celular
  function drawMore(main) {
    main.innerHTML = `<div class="more-list">${nav().filter(([id]) => !MAIN_TABS.includes(id)).map(([id, n]) => `<button data-go-tab="${id}">${NI[id]}<span>${n}</span>${badge(id)}${icons.right}</button>`).join("")}
      <a href="${esc(shopUrl())}">${NI.store}<span>Ver tienda</span>${icons.right}</a><a href="${esc(window.Tenant.base)}#mis-tiendas">${icons.grid}<span>Mis tiendas</span>${icons.right}</a><button id="more-out">${NI.out}<span>Salir</span></button></div>${DB.mode === "demo" ? `<p class="muted small">Modo demo: los cambios se guardan solo en este navegador.</p>` : ""}`;
    main.querySelectorAll("[data-go-tab]").forEach((b) => b.addEventListener("click", () => go(b.dataset.goTab)));
    main.querySelector("#more-out").addEventListener("click", salir);
  }

  // Excel, precios en masa e historial, juntos para no ocupar la pantalla
  function openTools() {
    const ctx = bulkCtx();
    const items = [
      [NI.ul, "Importar desde Excel", "Crear o actualizar productos, precios y stock", () => window.Bulk.openImport(ctx)],
      [icons.tag, "Precios y ofertas en masa", selected.size ? `Para los ${selected.size} productos seleccionados` : "Subir, bajar o poner ofertas a varios a la vez", () => window.Bulk.openBulk(ctx)],
      [NI.hist, "Historial", "Ver los cambios y deshacerlos", () => window.Bulk.openHistory(ctx)],
      [NI.dl, "Exportar catálogo a Excel", "Todos los productos", () => window.Bulk.exportCatalog(ctx)],
      [NI.dl, "Exportar stock a Excel", "Stock por producto y variante", exportStock]
    ];
    const m = modal(`<div class="pad"><div class="a-head"><h2>Herramientas</h2><button class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
      <div class="more-list">${items.map(([ic, n, d], i) => `<button data-tool="${i}">${ic}<span>${n}<small>${d}</small></span>${icons.right}</button>`).join("")}</div></div>`);
    m.qa("[data-tool]").forEach((b) => b.addEventListener("click", () => { m.close(); items[Number(b.dataset.tool)][3](); }));
  }

  function globalSearch() {
    const inp = root.querySelector("#gs"), box = root.querySelector("#gs-res");
    document.addEventListener("keydown", (e) => { if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && root.isConnected) { e.preventDefault(); inp.focus(); } });
    const render = () => {
      const q = inp.value.trim().toLowerCase();
      if (q.length < 2) { box.hidden = true; return; }
      const P = prods.filter((p) => (p.name + " " + (p.sku || "")).toLowerCase().includes(q)).slice(0, 5);
      const O = orders.filter((o) => (o.code + " " + ((o.customer || {}).name || "") + " " + ((o.customer || {}).phone || "")).toLowerCase().includes(q)).slice(0, 5);
      box.innerHTML = (P.length ? `<span class="gs-h">Productos</span>${P.map((p) => `<button data-gp="${esc(p.id)}">${thumb(p.images && p.images[0], p.name)}<span>${esc(p.name)}<small>${esc(p.sku || "")} · ${money(Shop.finalPrice(p))}</small></span></button>`).join("")}` : "") +
        (O.length ? `<span class="gs-h">Pedidos</span>${O.map((o) => `<button data-go="${esc(o.id)}"><span class="o-code">#${esc(o.code)}</span><span>${esc((o.customer || {}).name || "")}<small>${fmtDate(o.created_at)} · ${money(o.total)} · ${stLabel(o.status)}</small></span></button>`).join("")}` : "") ||
        `<p class="muted small pad-s">Sin resultados para "${esc(q)}"</p>`;
      box.hidden = false;
    };
    inp.addEventListener("input", render);
    inp.addEventListener("focus", render);
    inp.addEventListener("keydown", (e) => { if (e.key === "Escape") { inp.value = ""; box.hidden = true; inp.blur(); } });
    document.addEventListener("click", (e) => { if (!e.target.closest(".gsearch")) box.hidden = true; });
    box.addEventListener("click", (e) => {
      const p = e.target.closest("[data-gp]"), o = e.target.closest("[data-go]");
      if (p) editProduct(p.dataset.gp);
      if (o) openOrder(o.dataset.go);
      if (p || o) { box.hidden = true; inp.value = ""; }
    });
  }

  // ---------- RESUMEN ----------
  function drawSummary(main) {
    const P = st8.period, from = daysAgo(P - 1), pfrom = daysAgo(2 * P - 1);
    const cur = valid(orders.filter((o) => inRange(o, from))), prev = valid(orders.filter((o) => inRange(o, pfrom, from)));
    const firstBy = new Map();
    [...orders].sort((a, b) => (a.created_at < b.created_at ? -1 : 1)).forEach((o) => { const k = custKey(o.customer); if (k && !firstBy.has(k)) firstBy.set(k, new Date(o.created_at)); });
    const newC = (f, t) => [...firstBy.values()].filter((d) => d >= f && (!t || d < t)).length;
    const avg = (l) => (l.length ? sumT(l) / l.length : 0);
    const days = Array.from({ length: P }, (_, i) => { const d = daysAgo(P - 1 - i); const n = new Date(d); n.setDate(n.getDate() + 1); const l = cur.filter((o) => inRange(o, d, n)); return { d, total: sumT(l), n: l.length }; });
    const maxD = Math.max(1, ...days.map((x) => x.total));
    const top = {};
    cur.forEach((o) => (o.items || []).forEach((i) => { const t = top[i.name] || (top[i.name] = { q: 0, t: 0, id: i.id }); t.q += i.qty; t.t += i.qty * i.price; }));
    const topList = Object.entries(top).sort((a, b) => b[1].t - a[1].t).slice(0, 5);
    const nNew = orders.filter((o) => o.status === "nuevo").length;
    const toShip = orders.filter((o) => o.status === "confirmado").length;
    const low = lowStock();
    const t = Shop.today(), soon = new Date(); soon.setDate(soon.getDate() + 3);
    const soonS = soon.toISOString().slice(0, 10);
    const cpSoon = coupons.filter((c) => c.active && c.ends && c.ends >= t && c.ends <= soonS);
    const byStatus = STATUSES.map(([s, n]) => [s, n, orders.filter((o) => inRange(o, from) && o.status === s).length]).filter((x) => x[2]);
    const totSt = byStatus.reduce((a, x) => a + x[2], 0) || 1;
    const fmtD = (d) => d.toLocaleDateString("es-PY", { day: "2-digit", month: "2-digit" });
    main.innerHTML = `<div id="first-steps"></div>
      <div class="pg-head"><div><h2>Hola 👋</h2><p class="muted">Así va tu tienda en los últimos ${P} días.${demoData()}</p></div>
        <div class="seg" id="per">${[7, 30, 90].map((d) => `<button data-per="${d}" class="${P === d ? "on" : ""}">${d} días</button>`).join("")}</div></div>
      <div class="kpis4">
        <div class="kpi2"><span>Ventas</span><b>${money(sumT(cur))}</b>${delta(sumT(cur), sumT(prev))}<small>vs. ${P} días anteriores</small></div>
        <div class="kpi2"><span>Pedidos</span><b>${cur.length}</b>${delta(cur.length, prev.length)}<small>sin contar cancelados</small></div>
        <div class="kpi2"><span>Ticket promedio</span><b>${money(avg(cur))}</b>${delta(avg(cur), avg(prev))}<small>por pedido</small></div>
        <div class="kpi2"><span>Clientes nuevos</span><b>${newC(from)}</b>${delta(newC(from), newC(pfrom, from))}<small>primera compra</small></div>
      </div>
      <div class="todo">
        <button class="todo-i${nNew ? " hot" : ""}" data-goto="pedidos" data-st="nuevo"><b>${nNew}</b><span>pedidos nuevos sin confirmar</span></button>
        <button class="todo-i" data-goto="pedidos" data-st="confirmado"><b>${toShip}</b><span>pedidos confirmados por enviar</span></button>
        <button class="todo-i${low.length ? " warn" : ""}" data-goto="inventario"><b>${low.length}</b><span>productos con stock bajo o agotado</span></button>
        <button class="todo-i" data-goto="cupones"><b>${cpSoon.length}</b><span>cupones que vencen en 3 días</span></button>
      </div>
      <div class="grid2">
        <section class="card2 span2"><div class="card2-h"><h3>Ventas por día</h3><span class="muted small">Máximo ${money(maxD)}</span></div>
          <div class="chart${P > 30 ? " dense" : ""}">${days.map((x) => `<div class="col" title="${fmtD(x.d)}: ${money(x.total)} · ${x.n} pedidos"><i style="height:${Math.max(x.total ? 3 : 0, (x.total / maxD) * 100)}%"></i></div>`).join("")}</div>
          <div class="chart-x"><span>${fmtD(days[0].d)}</span><span>${fmtD(days[Math.floor(P / 2)].d)}</span><span>Hoy</span></div></section>
        <section class="card2"><div class="card2-h"><h3>Últimos pedidos</h3><button class="link" data-goto="pedidos">Ver todos</button></div>
          <table class="tbl2"><tbody>${orders.slice(0, 6).map((o) => `<tr data-order="${esc(o.id)}" class="click"><td><b>#${esc(o.code)}</b><small>${esc((o.customer || {}).name || "")}</small></td><td class="r">${money(o.total)}<small>${fmtDate(o.created_at)}</small></td><td class="r"><span class="st st-${esc(o.status)}">${stLabel(o.status)}</span></td></tr>`).join("") || `<tr><td class="muted">Sin pedidos.</td></tr>`}</tbody></table></section>
        <section class="card2"><div class="card2-h"><h3>Productos más vendidos</h3><button class="link" data-goto="reportes">Reportes</button></div>
          ${topList.length ? `<div class="tops">${topList.map(([n, v], i) => { const p = prods.find((x) => x.id === v.id); return `<div class="top-i"><span class="rank">${i + 1}</span>${thumb(p && p.images && p.images[0], n)}<div class="grow"><b>${esc(n)}</b><small class="muted">${v.q} unidades</small></div><b>${money(v.t)}</b></div>`; }).join("")}</div>` : `<p class="muted">Sin ventas en el período.</p>`}</section>
        <section class="card2"><div class="card2-h"><h3>Pedidos por estado</h3></div>
          <div class="stbar">${byStatus.map(([s, , c]) => `<i class="bg-${s}" style="width:${(c / totSt) * 100}%"></i>`).join("")}</div>
          <div class="legend">${byStatus.map(([s, n, c]) => `<span><i class="bg-${s}"></i>${n} <b>${c}</b></span>`).join("") || `<span class="muted">Sin pedidos.</span>`}</div></section>
        <section class="card2"><div class="card2-h"><h3>Stock bajo</h3><button class="link" data-goto="inventario">Ver stock</button></div>
          ${low.length ? `<div class="tops">${low.slice(0, 5).map((p) => `<div class="top-i">${thumb(p.images && p.images[0], p.name)}<div class="grow"><b>${esc(p.name)}</b><small class="muted">${esc(p.sku || "")}</small></div><span class="st ${Shop.stockOf(p) <= 0 ? "st-cancelado" : "st-nuevo"}">${Shop.stockOf(p) <= 0 ? "Agotado" : "Quedan " + Shop.stockOf(p)}</span></div>`).join("")}</div>` : `<p class="muted">Todo con stock suficiente.</p>`}</section>
      </div>`;
    firstSteps(main.querySelector("#first-steps"));
    main.querySelectorAll("[data-per]").forEach((b) => b.addEventListener("click", () => { st8.period = Number(b.dataset.per); draw(); }));
    main.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => { if (b.dataset.st) { st8.ost = b.dataset.st; st8.opage = 1; } go(b.dataset.goto); }));
    main.querySelectorAll("[data-order]").forEach((r) => r.addEventListener("click", () => openOrder(r.dataset.order)));
  }

  // ---------- PEDIDOS ----------
  function filteredOrders() {
    const q = st8.oq.toLowerCase();
    const from = st8.odate === "today" ? daysAgo(0) : st8.odate === "7" ? daysAgo(6) : st8.odate === "30" ? daysAgo(29) : null;
    return orders.filter((o) => (st8.ost === "todos" || o.status === st8.ost) && (!from || inRange(o, from)) &&
      (!q || (o.code + " " + ((o.customer || {}).name || "") + " " + ((o.customer || {}).phone || "")).toLowerCase().includes(q)));
  }
  function drawOrders(main) {
    const list = filteredOrders();
    const pages = Math.max(1, Math.ceil(list.length / PAGE)); if (st8.opage > pages) st8.opage = pages;
    const rows = list.slice((st8.opage - 1) * PAGE, st8.opage * PAGE);
    const units = (o) => (o.items || []).reduce((a, i) => a + i.qty, 0);
    main.innerHTML = `
      <div class="pg-head"><div><h2>Pedidos</h2><p class="muted">${orders.length} en total${demoData() && " · pedidos de ejemplo"}</p></div>
        <div class="row"><button class="btn ghost sm" id="o-exp">${NI.dl} Exportar</button><button class="btn ghost sm" id="o-refresh">Actualizar</button></div></div>
      <div class="tabs-line">${[["todos", "Todos"], ...STATUSES].map(([id, n]) => `<button class="${st8.ost === id ? "on" : ""}" data-of="${id}">${n} <small>${id === "todos" ? orders.length : orders.filter((o) => o.status === id).length}</small></button>`).join("")}</div>
      <div class="card2 flush">
        <div class="tbl-tools"><div class="search-box sm grow">${icons.search}<input id="o-q" type="search" placeholder="Buscar por código, cliente o teléfono" value="${esc(st8.oq)}"></div>
          <select id="o-date"><option value="all">Todas las fechas</option><option value="today"${st8.odate === "today" ? " selected" : ""}>Hoy</option><option value="7"${st8.odate === "7" ? " selected" : ""}>Últimos 7 días</option><option value="30"${st8.odate === "30" ? " selected" : ""}>Últimos 30 días</option></select></div>
        <div class="scroll"><table class="tbl2 big cards c-ped"><thead><tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Productos</th><th>Pago</th><th class="r">Total</th><th>Estado</th></tr></thead><tbody>
        ${rows.map((o) => `<tr class="click" data-order="${esc(o.id)}"><td><b>#${esc(o.code)}</b></td><td>${fmtDate(o.created_at)}</td><td>${esc((o.customer || {}).name || "")}<small>${esc((o.customer || {}).phone || "")}</small></td><td>${units(o)} ${units(o) === 1 ? "producto" : "productos"}${o.coupon ? `<small>Cupón ${esc(o.coupon.code)}</small>` : ""}</td><td>${esc((o.customer || {}).payment || "—")}</td><td class="r"><b>${money(o.total)}</b></td>
          <td><select class="st-sel st-${esc(o.status)}" data-ost="${esc(o.id)}" aria-label="Estado">${STATUSES.map(([v, n]) => `<option value="${v}"${o.status === v ? " selected" : ""}>${n}</option>`).join("")}</select></td></tr>`).join("") || `<tr><td colspan="7" class="muted empty">No hay pedidos con estos filtros.</td></tr>`}
        </tbody></table></div>
        ${pager(list.length, st8.opage, "opage")}</div>`;
    main.querySelector("#o-refresh").addEventListener("click", async () => { await run(reload); draw(); });
    main.querySelector("#o-exp").addEventListener("click", () => window.Bulk.exportRows(list.map((o) => ({ Pedido: o.code, Fecha: fmtDate(o.created_at), Estado: stLabel(o.status), Cliente: (o.customer || {}).name || "", Teléfono: (o.customer || {}).phone || "", Dirección: (o.customer || {}).address || "", Pago: (o.customer || {}).payment || "", Productos: (o.items || []).map((i) => `${i.qty} x ${i.name}${i.variant ? " (" + i.variant + ")" : ""}`).join("; "), Subtotal: o.subtotal, Descuento: o.discount || 0, Cupón: o.coupon ? o.coupon.code : "", Envío: o.delivery, Total: o.total })), "pedidos.xlsx"));
    main.querySelectorAll("[data-of]").forEach((b) => b.addEventListener("click", () => { st8.ost = b.dataset.of; st8.opage = 1; draw(); }));
    main.querySelector("#o-date").addEventListener("change", (e) => { st8.odate = e.target.value; st8.opage = 1; draw(); });
    main.querySelector("#o-q").addEventListener("input", (e) => { st8.oq = e.target.value; st8.opage = 1; const pos = e.target.selectionStart; draw(); const i = main.querySelector("#o-q"); i.focus(); i.setSelectionRange(pos, pos); });
    main.querySelectorAll("[data-order]").forEach((r) => r.addEventListener("click", (e) => { if (!e.target.closest("select")) openOrder(r.dataset.order); }));
    main.querySelectorAll("[data-ost]").forEach((s) => s.addEventListener("change", async () => { const o = orders.find((x) => x.id === s.dataset.ost); await setStatus(o, s.value); draw(); }));
    bindPager(main);
  }
  async function setStatus(o, status, extra = {}) {
    if (o.status === status && !Object.keys(extra).length) return;
    const history = [...(o.history || [{ status: o.status, at: o.created_at }])];
    if (o.status !== status) history.push({ status, at: new Date().toISOString() });
    const patch = { status, history, ...extra };
    await run(() => DB.updateOrder(o.id, patch), o.status !== status ? `Pedido #${o.code}: ${stLabel(status)}` : "Pedido actualizado");
    Object.assign(o, patch);
  }
  const waMsg = (o) => {
    const n = ((o.customer || {}).name || "").split(" ")[0];
    return ({
      nuevo: `Hola ${n}! Recibimos tu pedido #${o.code} en ${S.name}. En breve te confirmamos.`,
      confirmado: `Hola ${n}! Tu pedido #${o.code} está confirmado. Total: ${S.currency} ${num(o.total)}.${(o.customer || {}).payment === "Transferencia" && S.transfer_info ? "\n\nDatos para transferir:\n" + S.transfer_info : ""}`,
      enviado: `Hola ${n}! Tu pedido #${o.code} ya salió y va en camino.`,
      entregado: `Hola ${n}! Gracias por tu compra en ${S.name}. Cualquier consulta, escribinos.`,
      cancelado: `Hola ${n}, te escribimos de ${S.name} por tu pedido #${o.code}.`
    })[o.status] || "";
  };
  function openOrder(id) {
    const o = orders.find((x) => x.id === id);
    if (!o) return;
    const c = o.customer || {};
    const flow = ["nuevo", "confirmado", "enviado", "entregado"];
    const hist = o.history || [{ status: o.status, at: o.created_at }];
    const when = (s) => { const h = [...hist].reverse().find((x) => x.status === s); return h ? fmtDate(h.at) : ""; };
    const idx = flow.indexOf(o.status);
    const prevOrders = orders.filter((x) => x.id !== o.id && custKey(x.customer) === custKey(c));
    const m = modal(`<div class="drawer">
      <div class="dr-head"><div><h2>Pedido #${esc(o.code)}</h2><span class="muted small">${fmtDate(o.created_at)}</span></div><span class="st st-${esc(o.status)}">${stLabel(o.status)}</span><button class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
      <div class="dr-body">
        ${o.status === "cancelado" ? `<p class="note bad-note">Pedido cancelado ${when("cancelado")}</p>` : `<ol class="otl">${flow.map((s, i) => `<li class="${i < idx ? "done" : i === idx ? "now" : ""}"><i></i><b>${stLabel(s)}</b><small>${when(s)}</small></li>`).join("")}</ol>`}
        <div class="row wrap-row">${o.status !== "cancelado" && idx < flow.length - 1 ? `<button class="btn" id="o-next">Marcar como ${stLabel(flow[idx + 1]).toLowerCase()}</button>` : ""}
          <select id="o-st" aria-label="Cambiar estado">${STATUSES.map(([v, n]) => `<option value="${v}"${o.status === v ? " selected" : ""}>${n}</option>`).join("")}</select></div>
        <h4>Productos</h4>
        <table class="tbl2"><tbody>
          ${(o.items || []).map((i) => { const p = prods.find((x) => x.id === i.id); return `<tr><td><div class="row">${thumb(p && p.images && p.images[0], i.name)}<span>${esc(i.name)}${i.variant ? `<small>${esc(i.variant)}</small>` : ""}<small>${i.qty} × ${money(i.price)}</small></span></div></td><td class="r">${money(i.price * i.qty)}</td></tr>`; }).join("")}
          <tr><td>Subtotal</td><td class="r">${money(o.subtotal)}</td></tr>
          ${o.coupon ? `<tr><td>Cupón ${esc(o.coupon.code)}</td><td class="r">${o.discount ? "− " + money(o.discount) : esc(o.coupon.label || "")}</td></tr>` : ""}
          <tr><td>Entrega (${esc(c.delivery || "")})</td><td class="r">${money(o.delivery)}</td></tr>
          <tr class="tot"><td>Total</td><td class="r">${money(o.total)}</td></tr></tbody></table>
        <h4>Cliente</h4>
        <div class="kv"><span>Nombre</span><b>${esc(c.name)}</b><span>Teléfono</span><b>${esc(c.phone)}</b>
          <span>Dirección</span><b>${esc(c.address || "—")}</b><span>Pago</span><b>${esc(c.payment || "—")}</b>
          ${o.notes ? `<span>Notas</span><b>${esc(o.notes)}</b>` : ""}<span>Historial</span><b>${prevOrders.length ? prevOrders.length + " pedidos anteriores" : "Primera compra"}</b><span>Origen</span><b>${esc(srcLabel(o.source))}</b><span>Novedades</span><b>${o.opt_in ? "Acepta recibir novedades" : "No"}</b></div>
        <h4>Mensaje por WhatsApp</h4>
        <textarea id="o-wa" rows="3">${esc(waMsg(o))}</textarea>
        ${waPhone(c.phone) ? `<a class="btn wa-btn" id="o-wa-go" target="_blank" rel="noopener" href="#">${icons.wa} Enviar al cliente</a>` : ""}
        <h4>Nota interna</h4>
        <textarea id="o-note" rows="2" placeholder="Solo la ve el equipo">${esc(o.admin_note || "")}</textarea>
      </div>
      <div class="dr-foot"><button class="btn danger ghost" id="o-del">Eliminar</button><span class="grow"></span><button class="btn ghost" data-close>Cerrar</button><button class="btn" id="o-save">Guardar</button></div></div>`, { side: true, wide: true });
    const wa = m.q("#o-wa-go");
    if (wa) wa.addEventListener("click", () => { wa.href = `https://wa.me/${waPhone(c.phone)}?text=${encodeURIComponent(m.q("#o-wa").value)}`; });
    const reopen = () => { m.close(); draw(); openOrder(o.id); };
    const nx = m.q("#o-next");
    if (nx) nx.addEventListener("click", async () => { await setStatus(o, flow[idx + 1], { admin_note: m.q("#o-note").value }); reopen(); });
    m.q("#o-st").addEventListener("change", async (e) => { await setStatus(o, e.target.value, { admin_note: m.q("#o-note").value }); reopen(); });
    m.q("#o-save").addEventListener("click", async () => { await setStatus(o, o.status, { admin_note: m.q("#o-note").value }); m.close(); draw(); });
    m.q("#o-del").addEventListener("click", async () => {
      if (!(await confirmDialog(`¿Eliminar el pedido #${o.code}? No se puede deshacer.${o.status !== "cancelado" ? " Eliminar no devuelve el stock: si querés recuperarlo, primero cancelá el pedido." : ""}`))) return;
      await run(() => DB.deleteOrder(o.id), "Pedido eliminado");
      orders = orders.filter((x) => x.id !== o.id); m.close(); draw();
    });
  }

  // ---------- PRODUCTOS ----------
  function filteredProducts() {
    const q = st8.pq.toLowerCase();
    const f = {
      all: () => true, visible: (p) => p.active !== false, hidden: (p) => p.active === false, sale: (p) => Shop.saleActive(p),
      featured: (p) => p.featured, low: (p) => { const s = Shop.stockOf(p); return s > 0 && s <= 5; }, out: (p) => Shop.stockOf(p) <= 0, nocat: (p) => !(p.category_ids || []).length
    }[st8.pstate];
    const list = prods.filter((p) => f(p) && (!st8.pcat || (p.category_ids || []).includes(st8.pcat)) && (!q || (p.name + " " + (p.sku || "")).toLowerCase().includes(q)));
    const sorts = { pos: (a, b) => (a.position || 0) - (b.position || 0), name: (a, b) => a.name.localeCompare(b.name), pasc: (a, b) => Shop.finalPrice(a) - Shop.finalPrice(b), pdesc: (a, b) => Shop.finalPrice(b) - Shop.finalPrice(a), stock: (a, b) => Shop.stockOf(a) - Shop.stockOf(b) };
    return list.sort(sorts[st8.psort]);
  }
  const stockCell = (p) => { const s = Shop.stockOf(p); return s === Infinity ? `<span class="muted">Sin límite</span>` : s <= 0 ? `<span class="st st-cancelado">Agotado</span>` : s <= 5 ? `<span class="st st-nuevo">${s}</span>` : `${s}`; };
  function drawProducts(main) {
    const list = filteredProducts();
    const pages = Math.max(1, Math.ceil(list.length / PAGE)); if (st8.ppage > pages) st8.ppage = pages;
    const rows = list.slice((st8.ppage - 1) * PAGE, st8.ppage * PAGE);
    const n = selected.size;
    const catName = (p) => (p.category_ids || []).map((id) => (cats.find((c) => c.id === id) || {}).name).filter(Boolean).map(esc).join(", ") || `<span class="muted">Sin categoría</span>`;
    const SF = [["all", "Todos"], ["visible", "Visibles"], ["hidden", "Ocultos"], ["sale", "En oferta"], ["featured", "Destacados"], ["low", "Stock bajo"], ["out", "Agotados"], ["nocat", "Sin categoría"]];
    main.innerHTML = `
      <div class="pg-head"><div><h2>Productos</h2><p class="muted">${prods.length} productos · ${prods.filter((p) => p.active !== false).length} visibles</p></div>
        <div class="row wrap-row"><button class="btn ghost sm" id="p-tools">${NI.tools} Herramientas</button><button class="btn sm" id="p-new">${icons.plus} Nuevo</button></div></div>
      ${viewTabs()}
      <div class="tabs-line">${SF.map(([id, l]) => `<button class="${st8.pstate === id ? "on" : ""}" data-pf="${id}">${l}</button>`).join("")}</div>
      <div class="card2 flush">
        <div class="tbl-tools"><div class="search-box sm grow">${icons.search}<input id="p-q" type="search" placeholder="Buscar por nombre o SKU" value="${esc(st8.pq)}"></div>
          <select id="p-cat"><option value="">Todas las categorías</option>${cats.map((c) => `<option value="${esc(c.id)}"${st8.pcat === c.id ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
          <select id="p-sort"><option value="pos">Orden de la tienda</option><option value="name"${st8.psort === "name" ? " selected" : ""}>Nombre A-Z</option><option value="pasc"${st8.psort === "pasc" ? " selected" : ""}>Precio menor a mayor</option><option value="pdesc"${st8.psort === "pdesc" ? " selected" : ""}>Precio mayor a menor</option><option value="stock"${st8.psort === "stock" ? " selected" : ""}>Menos stock primero</option></select></div>
        ${n ? `<div class="selbar"><b>${n} seleccionado${n > 1 ? "s" : ""}</b><button class="btn ghost sm" data-ba="show">Mostrar</button><button class="btn ghost sm" data-ba="hide">Ocultar</button><button class="btn ghost sm" data-ba="feat">Destacar</button><button class="btn ghost sm" data-ba="cat">Asignar categoría</button><button class="btn ghost sm" data-ba="price">Precios</button><button class="btn danger ghost sm" data-ba="del">Eliminar</button><button class="link" data-ba="clear">Quitar selección</button></div>` : ""}
        <div class="scroll"><table class="tbl2 big cards c-prod"><thead><tr><th class="w-cb"><input type="checkbox" id="p-all" aria-label="Seleccionar todos"${list.length && list.every((p) => selected.has(p.id)) ? " checked" : ""}></th><th>Producto</th><th>Categoría</th><th class="r">Precio</th><th>Stock</th><th>Visible</th><th class="r">Acciones</th></tr></thead><tbody>
        ${rows.map((p) => `<tr class="${p.active === false ? "off" : ""}">
          <td class="w-cb"><input type="checkbox" data-sel="${esc(p.id)}" aria-label="Seleccionar ${esc(p.name)}"${selected.has(p.id) ? " checked" : ""}></td>
          <td><div class="row click" data-edit="${esc(p.id)}">${thumb(p.images && p.images[0], p.name)}<span><b>${esc(p.name)}</b><small>${esc(p.sku || "Sin SKU")}${p.featured ? ` · <span class="tag-s">Destacado</span>` : ""}${Shop.variants(p).length ? " · " + Shop.variants(p).length + " variantes" : ""}</small></span></div></td>
          <td>${catName(p)}</td>
          <td class="r">${Shop.saleActive(p) ? `<s class="muted small">${money(p.price)}</s><br><b class="sale-t">${money(Shop.finalPrice(p))}</b>${p.sale_ends ? `<small>hasta ${esc(p.sale_ends.split("-").reverse().join("/"))}</small>` : ""}` : `<b>${money(p.price)}</b>`}</td>
          <td>${stockCell(p)}</td>
          <td><label class="switch" title="Visible en la tienda"><input type="checkbox" data-toggle="${esc(p.id)}"${p.active !== false ? " checked" : ""}><i></i></label></td>
          <td class="r nowrap"><button class="icon-btn" data-edit="${esc(p.id)}" aria-label="Editar" title="Editar">${icons.edit}</button><button class="icon-btn" data-dup="${esc(p.id)}" aria-label="Duplicar" title="Duplicar">${icons.copy}</button><button class="icon-btn" data-del="${esc(p.id)}" aria-label="Eliminar" title="Eliminar">${icons.trash}</button></td></tr>`).join("") || `<tr><td colspan="7" class="muted empty">No se encontraron productos.</td></tr>`}
        </tbody></table></div>
        ${pager(list.length, st8.ppage, "ppage")}</div>`;
    main.querySelector("#p-new").addEventListener("click", () => editProduct(null));
    const ctx = bulkCtx();
    main.querySelector("#p-tools").addEventListener("click", openTools);
    main.querySelectorAll("[data-pf]").forEach((b) => b.addEventListener("click", () => { st8.pstate = b.dataset.pf; st8.ppage = 1; draw(); }));
    main.querySelector("#p-cat").addEventListener("change", (e) => { st8.pcat = e.target.value; st8.ppage = 1; draw(); });
    main.querySelector("#p-sort").addEventListener("change", (e) => { st8.psort = e.target.value; draw(); });
    main.querySelector("#p-all").addEventListener("change", (e) => { list.forEach((p) => (e.target.checked ? selected.add(p.id) : selected.delete(p.id))); draw(); });
    main.querySelectorAll("[data-sel]").forEach((c) => c.addEventListener("change", () => { c.checked ? selected.add(c.dataset.sel) : selected.delete(c.dataset.sel); draw(); }));
    main.querySelector("#p-q").addEventListener("input", (e) => { st8.pq = e.target.value; st8.ppage = 1; const pos = e.target.selectionStart; draw(); const i = main.querySelector("#p-q"); i.focus(); i.setSelectionRange(pos, pos); });
    main.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => editProduct(b.dataset.edit)));
    main.querySelectorAll("[data-dup]").forEach((b) => b.addEventListener("click", () => editProduct(b.dataset.dup, true)));
    main.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
      const p = prods.find((x) => x.id === b.dataset.del);
      if (!(await confirmDialog(`¿Eliminar "${p.name}"? Podés deshacerlo desde el historial.`))) return;
      await run(async () => { await DB.addHistory({ type: "delete", summary: `Eliminado: ${p.name}`, before: [p], created_ids: [] }); await DB.deleteProduct(p.id); }, "Producto eliminado");
      selected.delete(p.id); prods = prods.filter((x) => x.id !== p.id); draw();
    }));
    main.querySelectorAll("[data-toggle]").forEach((c) => c.addEventListener("change", async () => {
      const p = prods.find((x) => x.id === c.dataset.toggle);
      const saved = await run(() => DB.saveProduct({ ...p, active: c.checked }), c.checked ? "Producto visible" : "Producto oculto");
      Object.assign(p, saved); draw();
    }));
    main.querySelectorAll("[data-ba]").forEach((b) => b.addEventListener("click", () => bulkAction(b.dataset.ba, ctx)));
    bindPager(main);
  }
  const bulkCtx = () => ({ S, cats, prods, selected, done: async () => { await reload(); draw(); } });

  async function bulkAction(a, ctx) {
    const sel = prods.filter((p) => selected.has(p.id));
    if (a === "clear") { selected.clear(); return draw(); }
    if (a === "price") return window.Bulk.openBulk(ctx);
    const apply = async (list, summary, msg) => {
      await run(async () => { await DB.addHistory({ type: "bulk", summary, before: sel, created_ids: [] }); await DB.saveProducts(list); }, msg);
      await reload(); draw();
    };
    if (a === "show" || a === "hide") return apply(sel.map((p) => ({ ...p, active: a === "show" })), `${a === "show" ? "Mostrar" : "Ocultar"} ${sel.length} productos`, a === "show" ? "Productos visibles" : "Productos ocultos");
    if (a === "feat") return apply(sel.map((p) => ({ ...p, featured: true })), `Destacar ${sel.length} productos`, "Productos destacados");
    if (a === "del") {
      if (!(await confirmDialog(`¿Eliminar ${sel.length} productos? Podés deshacerlo desde el historial.`))) return;
      await run(async () => { await DB.addHistory({ type: "delete", summary: `Eliminados ${sel.length} productos`, before: sel, created_ids: [] }); for (const p of sel) await DB.deleteProduct(p.id); }, "Productos eliminados");
      selected.clear(); await reload(); return draw();
    }
    if (a === "cat") {
      const m = modal(`<div class="pad form"><div class="a-head"><h2>Asignar categoría</h2><button class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
        <label>Categoría<select id="bc-cat">${cats.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select></label>
        <label>Acción<select id="bc-mode"><option value="add">Agregar a esta categoría</option><option value="remove">Quitar de esta categoría</option><option value="only">Dejar solo en esta categoría</option></select></label>
        <div class="row end"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="bc-ok">Aplicar a ${sel.length}</button></div></div>`);
      m.q("#bc-ok").addEventListener("click", async () => {
        const cid = m.q("#bc-cat").value, mode = m.q("#bc-mode").value, cn = (cats.find((c) => c.id === cid) || {}).name;
        const list = sel.map((p) => { const ids = new Set(p.category_ids || []); if (mode === "add") ids.add(cid); if (mode === "remove") ids.delete(cid); return { ...p, category_ids: mode === "only" ? [cid] : [...ids] }; });
        m.close(); await apply(list, `Categoría ${cn}: ${sel.length} productos`, "Categorías actualizadas");
      });
    }
  }

  function imagesEditor(m, images, logo) {
    const box = m.q("#imgs");
    const drawImgs = () => {
      box.innerHTML = images.map((u, i) => `<div class="im">${thumb(u)}${i === 0 ? `<span class="main-tag">Principal</span>` : `<button type="button" class="mini" data-first="${i}" title="Hacer principal">${icons.up}</button>`}<button type="button" class="mini rm" data-rmimg="${i}" title="Quitar">${icons.x}</button></div>`).join("") +
        `<label class="im add-img">${icons.plus}<span>Subir</span><input type="file" accept="image/*" multiple id="img-file" hidden></label>`;
      box.querySelector("#img-file").addEventListener("change", async (e) => {
        const files = [...e.target.files];
        for (const f of files) {
          box.classList.add("busy");
          try { images.push(await DB.uploadImage(f, logo)); } catch (er) { toast("No se pudo subir la imagen: " + er.message, true); }
          box.classList.remove("busy");
        }
        drawImgs();
      });
    };
    box.addEventListener("click", (e) => {
      const r = e.target.closest("[data-rmimg]"); if (r) { images.splice(Number(r.dataset.rmimg), 1); drawImgs(); }
      const f = e.target.closest("[data-first]"); if (f) { const [x] = images.splice(Number(f.dataset.first), 1); images.unshift(x); drawImgs(); }
    });
    drawImgs();
    return drawImgs;
  }

  function editProduct(id, dup) {
    const nextPos = prods.reduce((a, x) => Math.max(a, x.position || 0), 0) + 1;
    let p = id ? JSON.parse(JSON.stringify(prods.find((x) => x.id === id))) : { name: "", description: "", price: "", sale_price: "", category_ids: [], images: [], featured: false, active: true, stock: null, variants: [], variant_label: "", position: nextPos };
    if (dup) { delete p.id; p.name = p.name + " (copia)"; p.sku = ""; p.position = nextPos; }
    const images = [...(p.images || [])];
    let vars = JSON.parse(JSON.stringify(p.variants || []));
    const hint = [p.sale_price ? "Oferta " + S.currency + " " + num(p.sale_price) : "", Shop.has(p.stock) ? "Stock " + p.stock : "", vars.length ? vars.length + (vars.length === 1 ? " variante" : " variantes") : "", p.featured ? "Destacado" : "", p.active === false ? "Oculto" : ""].filter(Boolean).join(" · ") || "Descripción, oferta, stock, variantes…";
    const m = modal(`<form class="pad form" id="pf">
      <div class="a-head"><h2>${dup ? "Duplicar producto" : id ? "Editar producto" : "Nuevo producto"}</h2><button type="button" class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
      <fieldset><legend>Fotos</legend><div class="imgs" id="imgs"></div></fieldset>
      <label>Nombre<input id="pf-name" required value="${esc(p.name)}"></label>
      <label>Precio (${esc(S.currency)})<input id="pf-price" type="number" inputmode="numeric" min="0" step="1" required value="${esc(p.price)}"></label>
      <fieldset><legend>Categoría</legend><div class="checks" id="pf-cats">${cats.map((c) => `<label class="check"><input type="checkbox" value="${esc(c.id)}"${(p.category_ids || []).includes(c.id) ? " checked" : ""}> ${esc(c.name)}</label>`).join("") || `<span class="muted">Primero creá categorías.</span>`}</div></fieldset>
      <details class="more-opts" id="pf-more"><summary><span>Más opciones<small>${esc(hint)}</small></span>${icons.down}</summary><div class="form">
        <label>Descripción<textarea id="pf-desc" rows="5">${esc(p.description || "")}</textarea></label>
        <div class="two"><label>Precio de oferta<input id="pf-sale" type="number" inputmode="numeric" min="0" step="1" value="${esc(p.sale_price || "")}"></label>
        <label>La oferta termina el (muestra cuenta regresiva)<input id="pf-ends" type="date" value="${esc(p.sale_ends || "")}"></label></div>
        <label>Stock (vacío = sin límite)<input id="pf-stock" type="number" inputmode="numeric" min="0" step="1" value="${p.stock === null || p.stock === undefined ? "" : esc(p.stock)}"></label>
        <fieldset><legend>Variantes</legend>
          <p class="muted small">Por ejemplo Color: Negro, Blanco. Cada variante puede tener su propio stock.</p>
          <label>Nombre de la opción<input id="pf-vlabel" value="${esc(p.variant_label || "")}" placeholder="Color, Modelo, Talle…"></label>
          <div id="pf-vars"></div><button type="button" class="btn ghost sm" id="pf-vadd">${icons.plus} Agregar variante</button>
        </fieldset>
        <div class="two"><label>Código (SKU)<input id="pf-sku" value="${esc(p.sku || "")}" placeholder="Opcional"></label>
        <label>Orden en la tienda<input id="pf-pos" type="number" step="1" value="${esc(p.position || 0)}"></label></div>
        <label>Foto desde un link<div class="row"><input id="pf-url" placeholder="https://…" class="grow"><button type="button" class="btn ghost sm" id="pf-addurl">Agregar</button></div></label>
        <div class="checks"><label class="check"><input type="checkbox" id="pf-feat"${p.featured ? " checked" : ""}> Destacado</label>
        <label class="check"><input type="checkbox" id="pf-act"${p.active !== false ? " checked" : ""}> Visible en la tienda</label></div>
      </div></details>
      <div class="row end"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn" id="pf-save">Guardar</button></div>
    </form>`, { wide: true, side: true });
    const more = m.q("#pf-more");
    more.addEventListener("invalid", () => { more.open = true; }, true);
    const refreshImgs = imagesEditor(m, images);
    const drawVars = () => { m.q("#pf-vars").innerHTML = vars.map((v, i) => `<div class="row dl-row"><input class="grow" data-vn="${i}" value="${esc(v.name)}" placeholder="Negro"><input data-vs="${i}" type="number" min="0" value="${v.stock === null || v.stock === undefined ? "" : esc(v.stock)}" placeholder="Stock" class="w-num"><button type="button" class="icon-btn" data-vrm="${i}" aria-label="Quitar">${icons.trash}</button></div>`).join(""); };
    drawVars();
    m.q("#pf-vars").addEventListener("input", (e) => { const t = e.target; if (t.dataset.vn) vars[t.dataset.vn].name = t.value; if (t.dataset.vs) vars[t.dataset.vs].stock = t.value === "" ? null : Number(t.value); });
    m.q("#pf-vars").addEventListener("click", (e) => { const b = e.target.closest("[data-vrm]"); if (b) { vars.splice(Number(b.dataset.vrm), 1); drawVars(); } });
    m.q("#pf-vadd").addEventListener("click", () => { vars.push({ name: "", stock: null }); drawVars(); });
    m.q("#pf-addurl").addEventListener("click", () => { const u = m.q("#pf-url").value.trim(); if (!/^https?:\/\//i.test(u)) return toast("Pegá un link que empiece con https://", true); images.push(u); m.q("#pf-url").value = ""; refreshImgs(); });
    m.q("#pf").addEventListener("submit", async (e) => {
      e.preventDefault();
      const price = Number(m.q("#pf-price").value) || 0;
      const sale = Number(m.q("#pf-sale").value) || null;
      if (sale && sale >= price) { more.open = true; return toast("El precio de oferta debe ser menor al precio normal", true); }
      const st = m.q("#pf-stock").value;
      const sku = m.q("#pf-sku").value.trim().toUpperCase();
      if (sku && prods.some((x) => x.id !== p.id && String(x.sku || "").toUpperCase() === sku)) { more.open = true; return toast("Ya existe otro producto con ese SKU", true); }
      const vv = vars.filter((v) => v.name.trim()).map((v) => ({ name: v.name.trim(), stock: v.stock }));
      const row = { ...p, sku, name: m.q("#pf-name").value.trim(), description: m.q("#pf-desc").value, price, sale_price: sale, sale_ends: sale ? m.q("#pf-ends").value || "" : "",
        images: [...images], category_ids: m.qa("#pf-cats input[value]").filter((c) => c.checked).map((c) => c.value),
        variant_label: vv.length ? m.q("#pf-vlabel").value.trim() || "Opción" : "", variants: vv,
        stock: st === "" ? null : Number(st), position: Number(m.q("#pf-pos").value) || 0, featured: m.q("#pf-feat").checked, active: m.q("#pf-act").checked };
      m.q("#pf-save").disabled = true;
      try { const saved = await run(() => DB.saveProduct(row), "Producto guardado"); const i = prods.findIndex((x) => x.id === saved.id); if (i >= 0) prods[i] = saved; else prods.push(saved); prods.sort((a, b) => (a.position || 0) - (b.position || 0)); m.close(); draw(); }
      catch (er) { m.q("#pf-save").disabled = false; }
    });
  }

  // ---------- INVENTARIO ----------
  const hasLimit = (r) => r.stock !== null && r.stock !== undefined && r.stock !== "";
  const stockRows = () => prods.flatMap((p) => { const vs = Shop.variants(p); return vs.length ? vs.map((v) => ({ p, vi: p.variants.indexOf(v), name: v.name, stock: v.stock })) : [{ p, vi: -1, name: "", stock: p.stock }]; });
  const exportStock = () => window.Bulk.exportRows(stockRows().map((r) => ({ SKU: r.p.sku || "", Producto: r.p.name, Variante: r.name, Stock: hasLimit(r) ? Number(r.stock) : "sin límite", Precio: Shop.finalPrice(r.p) })), "inventario.xlsx");
  function drawInventory(main) {
    const rowsAll = stockRows(), lim = hasLimit;
    const q = st8.iq.toLowerCase();
    const list = rowsAll.filter((r) => (!q || (r.p.name + " " + (r.p.sku || "") + " " + r.name).toLowerCase().includes(q)) &&
      ({ all: true, low: lim(r) && r.stock > 0 && r.stock <= 5, out: lim(r) && r.stock <= 0, unl: !lim(r) })[st8.ist]);
    const units = rowsAll.filter(lim).reduce((a, r) => a + Number(r.stock), 0);
    const value = rowsAll.filter(lim).reduce((a, r) => a + Number(r.stock) * Shop.finalPrice(r.p), 0);
    main.innerHTML = `
      <div class="pg-head"><div><h2>Productos</h2><p class="muted">Cambiá el stock acá mismo. Vacío = sin límite.${units ? ` En stock: ${num(units)} unidades por ${money(value)}.` : ""}</p></div>
        <button class="btn ghost sm" id="p-tools">${NI.tools} Herramientas</button></div>
      ${viewTabs()}
      <div class="tabs-line">${[["all", "Todo"], ["low", "Stock bajo"], ["out", "Agotados"], ["unl", "Sin límite"]].map(([id, l]) => `<button class="${st8.ist === id ? "on" : ""}" data-if="${id}">${l}</button>`).join("")}</div>
      <div class="card2 flush">
        <div class="tbl-tools"><div class="search-box sm grow">${icons.search}<input id="i-q" type="search" placeholder="Buscar producto, SKU o variante" value="${esc(st8.iq)}"></div></div>
        <div class="scroll"><table class="tbl2 big inv cards c-inv"><thead><tr><th>Producto</th><th>Variante</th><th>SKU</th><th class="r">Precio</th><th>Estado</th><th>Stock</th></tr></thead><tbody>
        ${list.map((r) => `<tr><td><div class="row">${thumb(r.p.images && r.p.images[0], r.p.name)}<span><b>${esc(r.p.name)}</b>${r.name ? `<small class="only-card">${esc(r.name)}</small>` : ""}</span></div></td><td>${esc(r.name || "—")}</td><td>${esc(r.p.sku || "")}</td><td class="r">${money(Shop.finalPrice(r.p))}</td>
          <td>${!lim(r) ? `<span class="muted">Sin límite</span>` : r.stock <= 0 ? `<span class="st st-cancelado">Agotado</span>` : r.stock <= 5 ? `<span class="st st-nuevo">Bajo</span>` : `<span class="st st-entregado">OK</span>`}</td>
          <td><div class="qty-ed"><button class="icon-btn" data-inc="-1" data-k="${esc(r.p.id)}|${r.vi}" aria-label="Restar">${icons.minus}</button><input type="number" min="0" step="1" data-stk="${esc(r.p.id)}|${r.vi}" value="${lim(r) ? esc(r.stock) : ""}" placeholder="∞" aria-label="Stock"><button class="icon-btn" data-inc="1" data-k="${esc(r.p.id)}|${r.vi}" aria-label="Sumar">${icons.plus}</button></div></td></tr>`).join("") || `<tr><td colspan="6" class="muted empty">Nada para mostrar.</td></tr>`}
        </tbody></table></div>${pager(list.length, 1, "none").replace(/<div class="row">[\s\S]*<\/div><\/div>$/, "</div>")}</div>`;
    const save = async (key, val) => {
      const [pid, vi] = key.split("|"); const p = prods.find((x) => x.id === pid); const i = Number(vi);
      const row = JSON.parse(JSON.stringify(p));
      if (i >= 0) row.variants[i].stock = val; else row.stock = val;
      const saved = await run(() => DB.saveProduct(row), "Stock actualizado");
      Object.assign(p, saved); draw();
    };
    main.querySelectorAll("[data-stk]").forEach((inp) => inp.addEventListener("change", () => save(inp.dataset.stk, inp.value === "" ? null : Math.max(0, Math.round(Number(inp.value)) || 0))));
    main.querySelectorAll("[data-inc]").forEach((b) => b.addEventListener("click", () => { const inp = main.querySelector(`[data-stk="${b.dataset.k}"]`); const v = Math.max(0, (Number(inp.value) || 0) + Number(b.dataset.inc)); save(b.dataset.k, v); }));
    main.querySelectorAll("[data-if]").forEach((b) => b.addEventListener("click", () => { st8.ist = b.dataset.if; draw(); }));
    main.querySelector("#i-q").addEventListener("input", (e) => { st8.iq = e.target.value; const pos = e.target.selectionStart; draw(); const i = main.querySelector("#i-q"); i.focus(); i.setSelectionRange(pos, pos); });
    main.querySelector("#p-tools").addEventListener("click", openTools);
  }

  // ---------- REPORTES ----------
  function drawReports(main) {
    const P = st8.rperiod;
    const list = valid(orders.filter((o) => !P || inRange(o, daysAgo(P - 1))));
    const groups = {
      dia: { t: "Por día", key: (o) => [new Date(o.created_at).toISOString().slice(0, 10)] },
      producto: { t: "Por producto", items: true },
      categoria: { t: "Por categoría", items: true, cat: true },
      pago: { t: "Por forma de pago", key: (o) => [(o.customer || {}).payment || "—"] },
      cupon: { t: "Por cupón", key: (o) => [o.coupon ? o.coupon.code : "Sin cupón"] },
      origen: { t: "Por origen", key: (o) => [srcLabel(o.source)] },
      cliente: { t: "Por cliente", key: (o) => [((o.customer || {}).name || "—") + " · " + ((o.customer || {}).phone || "")] }
    };
    const g = groups[st8.rview];
    const agg = new Map();
    const add = (k, orders_, units, total, disc) => { const r = agg.get(k) || { k, o: new Set(), u: 0, t: 0, d: 0 }; r.o.add(orders_); r.u += units; r.t += total; r.d += disc; agg.set(k, r); };
    list.forEach((o) => {
      if (g.items) (o.items || []).forEach((i) => {
        if (g.cat) { const p = prods.find((x) => x.id === i.id); const ids = (p && p.category_ids && p.category_ids.length) ? p.category_ids : [null]; ids.forEach((id) => add(id ? (cats.find((c) => c.id === id) || {}).name || "—" : "Sin categoría", o.id, i.qty, i.qty * i.price, 0)); }
        else add(i.name, o.id, i.qty, i.qty * i.price, 0);
      });
      else g.key(o).forEach((k) => add(k, o.id, (o.items || []).reduce((a, i) => a + i.qty, 0), Number(o.total) || 0, Number(o.discount) || 0));
    });
    let rows = [...agg.values()];
    rows.sort(st8.rview === "dia" ? (a, b) => (a.k < b.k ? 1 : -1) : (a, b) => b.t - a.t);
    const maxT = Math.max(1, ...rows.map((r) => r.t));
    const total = sumT(list);
    const kLabel = (k) => (st8.rview === "dia" ? k.split("-").reverse().join("/") : k);
    const col1 = { origen: "Origen", dia: "Fecha", producto: "Producto", categoria: "Categoría", pago: "Forma de pago", cupon: "Cupón", cliente: "Cliente" }[st8.rview];
    main.innerHTML = `
      <div class="pg-head"><div><h2>Reportes</h2><p class="muted">Sin pedidos cancelados.${demoData()}</p></div>
        <div class="row"><div class="seg">${[[7, "7 días"], [30, "30 días"], [90, "90 días"], [0, "Todo"]].map(([d, l]) => `<button data-rp="${d}" class="${P === d ? "on" : ""}">${l}</button>`).join("")}</div><button class="btn ghost sm" id="r-exp">${NI.dl} Exportar</button></div></div>
      <div class="kpis4">
        <div class="kpi2"><span>Ventas</span><b>${money(total)}</b></div>
        <div class="kpi2"><span>Pedidos</span><b>${list.length}</b></div>
        <div class="kpi2"><span>Unidades vendidas</span><b>${list.reduce((a, o) => a + (o.items || []).reduce((x, i) => x + i.qty, 0), 0)}</b></div>
        <div class="kpi2"><span>Contactos nuevos</span><b>${contacts.filter((c) => !P || new Date(c.created_at) >= daysAgo(P - 1)).length}</b><small>aceptaron novedades</small></div>
      </div>
      <div class="tabs-line">${Object.entries(groups).map(([id, x]) => `<button class="${st8.rview === id ? "on" : ""}" data-rv="${id}">${x.t}</button>`).join("")}</div>
      <div class="card2 flush"><div class="scroll"><table class="tbl2 big cards c-rep"><thead><tr><th>${col1}</th><th class="r">Pedidos</th><th class="r">Unidades</th><th class="r">${g.items ? "Vendido" : "Total"}</th><th class="w-bar">Participación</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td><b>${esc(kLabel(r.k))}</b></td><td class="r" data-u="${r.o.size === 1 ? "pedido" : "pedidos"}">${r.o.size}</td><td class="r" data-u="${r.u === 1 ? "unidad" : "unidades"}">${r.u}</td><td class="r"><b>${money(r.t)}</b>${r.d ? `<small>desc. ${money(r.d)}</small>` : ""}</td><td class="w-bar"><div class="bar"><i style="width:${(r.t / maxT) * 100}%"></i></div></td></tr>`).join("") || `<tr><td colspan="5" class="muted empty">Sin ventas en el período.</td></tr>`}
      </tbody></table></div></div>
      ${g.items ? `<p class="muted small">"Vendido" es la suma de productos sin envío ni descuentos.${st8.rview === "categoria" ? " Un producto en dos categorías suma en ambas." : ""}</p>` : ""}`;
    main.querySelectorAll("[data-rp]").forEach((b) => b.addEventListener("click", () => { st8.rperiod = Number(b.dataset.rp); draw(); }));
    main.querySelectorAll("[data-rv]").forEach((b) => b.addEventListener("click", () => { st8.rview = b.dataset.rv; draw(); }));
    main.querySelector("#r-exp").addEventListener("click", () => window.Bulk.exportRows(rows.map((r) => ({ [col1]: kLabel(r.k), Pedidos: r.o.size, Unidades: r.u, [g.items ? "Vendido" : "Total"]: r.t, ...(g.items ? {} : { Descuentos: r.d }) })), `reporte-${st8.rview}.xlsx`));
  }

  // ---------- INSTAGRAM ----------
  function drawInstagram(main) {
    const demo = DB.mode === "demo";
    const post = (pid) => igPosts.find((x) => x.product_id === pid);
    main.innerHTML = `
      <div class="pg-head"><div><h2>Nuevos de Instagram</h2><p class="muted">Cada publicación nueva llega como borrador oculto con su foto y texto. Ponele nombre y precio y tocá Publicar.</p></div>
        ${demo ? `<button class="btn ghost sm" id="ig-sim">${icons.plus} Simular publicación nueva</button>` : ""}</div>
      ${demo ? `<p class="note">Simulación: en esta demo las publicaciones son de ejemplo. En la tienda real llegan solas desde tu cuenta de Instagram (cuenta profesional conectada con la API oficial de Meta).</p>` : ""}
      <h3 class="sub-h">Borradores (${drafts.length})</h3>
      ${drafts.length ? `<div class="ig-drafts">${drafts.map((p) => `<div class="card2 igd" data-d="${esc(p.id)}">
        ${thumb(p.images && p.images[0], "IG")}
        <div class="igd-f"><p class="muted small">${esc(p.description || "")}</p>
          <div class="two"><label>Nombre<input data-dn value="${esc(p.name || "")}" placeholder="Nombre del producto"></label><label>Precio (${esc(S.currency)})<input data-dp type="number" min="1" step="1" value="${p.price || ""}"></label></div>
          <label>Categoría<select data-dc><option value="">Sin categoría</option>${cats.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select></label>
          <div class="row wrap-row"><button class="btn sm" data-pub>Publicar</button><button class="btn ghost sm" data-edit-d>Editar completo</button><button class="btn danger ghost sm" data-discard>Descartar</button></div></div></div>`).join("")}</div>` : `<p class="muted">No hay borradores nuevos.</p>`}
      <h3 class="sub-h">Publicaciones en "Lo último en Instagram"</h3>
      <div class="ig-adm">${igPosts.map((x) => { const pr = prods.find((p) => p.id === x.product_id); return `<div class="ig-a${x.hidden ? " off" : ""}">${thumb(x.image, "IG")}<div class="grow"><small>${fmtDate(x.created_at)}</small><b>${esc(pr ? pr.name : drafts.some((d) => d.id === x.product_id) ? "Borrador" : "Sin producto")}</b></div><label class="switch" title="Mostrar en la tienda"><input type="checkbox" data-igh="${esc(x.id)}"${x.hidden ? "" : " checked"}><i></i></label></div>`; }).join("") || `<p class="muted">Todavía no hay publicaciones.</p>`}</div>`;
    const sim = main.querySelector("#ig-sim");
    if (sim) sim.addEventListener("click", async () => { await run(() => DB.simulateIgPost(), "Llegó una publicación nueva (simulada)"); await reload(); draw(); });
    main.querySelectorAll("[data-d]").forEach((card) => {
      const p = drafts.find((x) => x.id === card.dataset.d);
      card.querySelector("[data-pub]").addEventListener("click", async () => {
        const name = card.querySelector("[data-dn]").value.trim(), price = Number(card.querySelector("[data-dp]").value) || 0, cat = card.querySelector("[data-dc]").value;
        if (!name || price <= 0) return toast("Poné nombre y precio para publicar", true);
        await run(() => DB.saveProduct({ ...p, name, price, category_ids: cat ? [cat] : [], active: true, ig_draft: false, position: prods.reduce((a, x) => Math.max(a, x.position || 0), 0) + 1 }), "Producto publicado");
        await reload(); draw();
      });
      card.querySelector("[data-edit-d]").addEventListener("click", () => { prods.push(p); drafts = drafts.filter((d) => d.id !== p.id); p.ig_draft = false; editProduct(p.id); });
      card.querySelector("[data-discard]").addEventListener("click", async () => {
        if (!(await confirmDialog("¿Descartar este borrador? La publicación no se vuelve a importar.", "Descartar"))) return;
        const ip = post(p.id);
        await run(async () => { await DB.deleteProduct(p.id); if (ip) await DB.updateIgPost(ip.id, { product_id: null }); }, "Borrador descartado");
        await reload(); draw();
      });
    });
    main.querySelectorAll("[data-igh]").forEach((c) => c.addEventListener("change", async () => { await run(() => DB.updateIgPost(c.dataset.igh, { hidden: !c.checked }), c.checked ? "Se muestra en la tienda" : "Oculta de la tienda"); await reload(); draw(); }));
  }

  // ---------- CONTACTOS ----------
  let ctQuery = "";
  function drawContacts(main) {
    const q = ctQuery.toLowerCase();
    const list = contacts.filter((c) => !q || (c.name + " " + c.phone).toLowerCase().includes(q));
    const act = contacts.filter((c) => c.active !== false).length;
    main.innerHTML = `
      <div class="pg-head"><div><h2>Clientes</h2><p class="muted">Clientes que marcaron "Quiero recibir novedades" al comprar. ${act} activos.</p></div>
        <button class="btn ghost sm" id="ct-exp">${NI.dl} Exportar Excel</button></div>
      ${viewTabs()}
      <p class="muted small">La tienda no manda mensajes masivos: les escribís vos desde tu WhatsApp. Si alguien pide no recibir más, dalo de baja.</p>
      <div class="card2 flush">
        <div class="tbl-tools"><div class="search-box sm grow">${icons.search}<input id="ct-q" type="search" placeholder="Buscar por nombre o teléfono" value="${esc(ctQuery)}"></div></div>
        <div class="scroll"><table class="tbl2 big cards c-con"><thead><tr><th>Nombre</th><th>Teléfono</th><th>Desde</th><th>Origen</th><th>Estado</th><th class="r">Acciones</th></tr></thead><tbody>
        ${list.map((c) => `<tr class="${c.active === false ? "off" : ""}"><td><b>${esc(c.name)}</b></td><td>${esc(c.phone)}</td><td>${fmtDate(c.created_at)}</td><td>${esc(srcLabel(c.source))}</td><td>${c.active === false ? `<span class="st st-cancelado">De baja</span>` : `<span class="st st-entregado">Activo</span>`}</td>
          <td class="r nowrap">${c.active !== false && waPhone(c.phone) ? `<a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/${esc(waPhone(c.phone))}">${icons.wa}</a> ` : ""}<button class="btn ghost sm" data-ct="${esc(c.id)}">${c.active === false ? "Reactivar" : "Dar de baja"}</button></td></tr>`).join("") || `<tr><td colspan="6" class="muted empty">Todavía no hay contactos.</td></tr>`}
        </tbody></table></div>${pager(list.length, 1, "none").replace(/<div class="row">[\s\S]*<\/div><\/div>$/, "</div>")}</div>`;
    main.querySelector("#ct-q").addEventListener("input", (e) => { ctQuery = e.target.value; const pos = e.target.selectionStart; draw(); const i = main.querySelector("#ct-q"); i.focus(); i.setSelectionRange(pos, pos); });
    main.querySelector("#ct-exp").addEventListener("click", () => window.Bulk.exportRows(contacts.filter((c) => c.active !== false).map((c) => ({ Nombre: c.name, Teléfono: c.phone, Desde: fmtDate(c.created_at), Origen: srcLabel(c.source) })), "contactos.xlsx"));
    main.querySelectorAll("[data-ct]").forEach((b) => b.addEventListener("click", async () => { const c = contacts.find((x) => x.id === b.dataset.ct); await run(() => DB.updateContact(c.id, { active: c.active === false }), c.active === false ? "Contacto reactivado" : "Contacto dado de baja"); c.active = c.active === false; draw(); }));
  }
  const SRC = { instagram: "Instagram", estado: "Estado de WhatsApp", qr: "Código QR", whatsapp: "WhatsApp", facebook: "Facebook", tiktok: "TikTok", directo: "Directo" };
  const srcLabel = (s) => SRC[s || "directo"] || s;

  // ---------- COMPARTIR / QR ----------
  function shareBox(box) {
    const link = (o) => window.Tenant.storeUrl(shop, { o });
    const links = [["qr", "Código QR (para imprimir)"], ["instagram", "Bio de Instagram"], ["estado", "Estados de WhatsApp"]];
    let qr = null;
    try { qr = window.qrcode(0, "M"); qr.addData(link("qr")); qr.make(); } catch (e) { qr = null; }
    box.innerHTML = `<div class="share-grid"><div class="qr-box">${qr ? qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }) : `<p class="muted">No se pudo generar el QR.</p>`}
        <div class="row"><button type="button" class="btn ghost sm" id="qr-png">PNG</button><button type="button" class="btn ghost sm" id="qr-svg">SVG</button></div></div>
      <div class="grow">${links.map(([k, l]) => `<label>${l}<div class="row"><input readonly value="${esc(link(k))}" class="grow"><button type="button" class="btn ghost sm" data-copy="${esc(link(k))}">Copiar</button></div></label>`).join("")}
        <p class="muted small">Cada link marca de dónde viene el pedido. Lo ves en Reportes, en "Por origen".</p></div></div>`;
    box.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast("Link copiado"); } catch (e) { toast(b.dataset.copy); } }));
    const dl = (href, name) => { const a = document.createElement("a"); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
    if (!qr) return;
    box.querySelector("#qr-svg").addEventListener("click", () => dl(URL.createObjectURL(new Blob([qr.createSvgTag({ cellSize: 10, margin: 4 })], { type: "image/svg+xml" })), "qr-tienda.svg"));
    box.querySelector("#qr-png").addEventListener("click", () => {
      const n = qr.getModuleCount(), cell = 20, m = 4, c = document.createElement("canvas"); c.width = c.height = (n + m * 2) * cell;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#000";
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect((k + m) * cell, (r + m) * cell, cell, cell);
      c.toBlob((b) => dl(URL.createObjectURL(b), "qr-tienda.png"));
    });
  }

  // ---------- CATEGORÍAS ----------
  function drawCategories(main) {
    main.innerHTML = `
      <div class="pg-head"><h2>Productos</h2><button class="btn sm" id="c-new">${icons.plus} Nueva categoría</button></div>
      ${viewTabs()}
      <p class="muted small">"Todos" y "Promociones" (productos con precio de oferta) se muestran automáticamente.</p>
      <div class="plist">${cats.map((c, i) => `<div class="prow${c.active === false ? " off" : ""}">
        ${thumb(c.image, c.name)}<div class="grow"><b>${esc(c.name)}</b><small class="muted">${prods.filter((p) => (p.category_ids || []).includes(c.id)).length} productos</small></div>
        <button class="icon-btn" data-mv="${i}" data-dir="-1" aria-label="Subir"${i === 0 ? " disabled" : ""}>${icons.up}</button>
        <button class="icon-btn" data-mv="${i}" data-dir="1" aria-label="Bajar"${i === cats.length - 1 ? " disabled" : ""}>${icons.down}</button>
        <button class="icon-btn" data-edit="${esc(c.id)}" aria-label="Editar">${icons.edit}</button>
        <button class="icon-btn" data-del="${esc(c.id)}" aria-label="Eliminar">${icons.trash}</button></div>`).join("") || `<p class="muted">No hay categorías.</p>`}</div>`;
    main.querySelector("#c-new").addEventListener("click", () => editCategory(null));
    main.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => editCategory(b.dataset.edit)));
    main.querySelectorAll("[data-mv]").forEach((b) => b.addEventListener("click", async () => {
      const i = Number(b.dataset.mv), j = i + Number(b.dataset.dir);
      [cats[i], cats[j]] = [cats[j], cats[i]];
      cats.forEach((c, k) => (c.position = k + 1));
      await run(() => Promise.all([DB.saveCategory(cats[i]), DB.saveCategory(cats[j])]));
      draw();
    }));
    main.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
      const c = cats.find((x) => x.id === b.dataset.del);
      if (!(await confirmDialog(`¿Eliminar la categoría "${c.name}"? Los productos no se borran.`))) return;
      await run(async () => {
        await DB.deleteCategory(c.id);
        if (DB.mode !== "demo") for (const p of prods.filter((p) => (p.category_ids || []).includes(c.id))) await DB.saveProduct({ ...p, category_ids: p.category_ids.filter((x) => x !== c.id) });
      }, "Categoría eliminada");
      await reload(); draw();
    }));
  }

  function editCategory(id) {
    const c = id ? { ...cats.find((x) => x.id === id) } : { name: "", image: "", active: true, position: cats.length + 1 };
    const images = c.image ? [c.image] : [];
    const m = modal(`<form class="pad form" id="cf">
      <div class="a-head"><h2>${id ? "Editar categoría" : "Nueva categoría"}</h2><button type="button" class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
      <label>Nombre<input id="cf-name" required value="${esc(c.name)}"></label>
      <fieldset><legend>Imagen (opcional)</legend><div class="imgs" id="imgs"></div></fieldset>
      <label class="check"><input type="checkbox" id="cf-act"${c.active !== false ? " checked" : ""}> Visible en la tienda</label>
      <div class="row end"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn">Guardar</button></div></form>`);
    imagesEditor(m, images);
    m.q("#cf").addEventListener("submit", async (e) => {
      e.preventDefault();
      const row = { ...c, name: m.q("#cf-name").value.trim(), image: images[0] || "", active: m.q("#cf-act").checked };
      const saved = await run(() => DB.saveCategory(row), "Categoría guardada");
      const i = cats.findIndex((x) => x.id === saved.id); if (i >= 0) cats[i] = saved; else cats.push(saved);
      m.close(); draw();
    });
  }

  // ---------- CUPONES ----------
  const cpType = (c) => (c.type === "pct" ? `${c.value}% OFF` : c.type === "fixed" ? `${money(c.value)} OFF` : "Envío gratis");
  const dmy = (d) => (d ? d.split("-").reverse().join("/") : "");
  function drawCoupons(main) {
    const t = Shop.today();
    const state = (c) => !c.active ? ["Pausado", "st-cancelado"] : c.ends && t > c.ends ? ["Vencido", "st-cancelado"] : c.starts && t < c.starts ? ["Programado", "st-confirmado"] : c.max_uses && (c.uses || 0) >= c.max_uses ? ["Agotado", "st-cancelado"] : ["Activo", "st-entregado"];
    main.innerHTML = `
      <div class="a-head"><h2>Códigos promocionales</h2><button class="btn" id="c-new">${icons.plus} Nuevo cupón</button></div>
      <p class="muted small">Los clientes ingresan el código en el carrito. Los marcados como "visibles" aparecen en la tienda para tocar y usar.${demoData() && " Cupones de ejemplo."}</p>
      <div class="olist">${coupons.map((c) => { const [lbl, cls] = state(c); return `<div class="crow">
        <div class="cp-tag">${esc(c.code)}</div>
        <div class="grow"><b>${cpType(c)}</b> <span class="muted">${esc(c.description || "")}</span>
          <small class="muted">${[c.min_total ? "Mínimo " + money(c.min_total) : "", c.max_discount && c.type === "pct" ? "Tope " + money(c.max_discount) : "", c.first_order_only ? "Solo primera compra" : "", c.per_customer ? c.per_customer + " uso por cliente" : "", (c.category_ids || []).length ? "Solo " + c.category_ids.map((id) => (cats.find((x) => x.id === id) || {}).name).filter(Boolean).map(esc).join(", ") : "", c.ends ? "Hasta " + dmy(c.ends) : "", c.public ? "Visible en la tienda" : "Oculto"].filter(Boolean).join(" · ")}</small></div>
        <div class="pr"><b>${c.uses || 0}${c.max_uses ? " / " + c.max_uses : ""}</b><small class="muted">usos</small></div>
        <span class="st ${cls}">${lbl}</span>
        <label class="switch" title="Activo"><input type="checkbox" data-ctog="${esc(c.id)}"${c.active ? " checked" : ""}><i></i></label>
        <button class="icon-btn" data-cedit="${esc(c.id)}" aria-label="Editar">${icons.edit}</button>
        <button class="icon-btn" data-cdel="${esc(c.id)}" aria-label="Eliminar">${icons.trash}</button></div>`; }).join("") || `<p class="muted">Todavía no hay cupones.</p>`}</div>`;
    main.querySelector("#c-new").addEventListener("click", () => editCoupon(null));
    main.querySelectorAll("[data-cedit]").forEach((b) => b.addEventListener("click", () => editCoupon(b.dataset.cedit)));
    main.querySelectorAll("[data-ctog]").forEach((c) => c.addEventListener("change", async () => {
      const cp = coupons.find((x) => x.id === c.dataset.ctog);
      Object.assign(cp, await run(() => DB.saveCoupon({ ...cp, active: c.checked }), c.checked ? "Cupón activado" : "Cupón pausado")); draw();
    }));
    main.querySelectorAll("[data-cdel]").forEach((b) => b.addEventListener("click", async () => {
      const cp = coupons.find((x) => x.id === b.dataset.cdel);
      if (!(await confirmDialog(`¿Eliminar el cupón ${cp.code}?`))) return;
      await run(() => DB.deleteCoupon(cp.id), "Cupón eliminado"); coupons = coupons.filter((x) => x.id !== cp.id); draw();
    }));
  }

  function editCoupon(id) {
    const c = id ? { ...coupons.find((x) => x.id === id) } : { code: "", type: "pct", value: 10, min_total: 0, max_discount: 0, starts: "", ends: "", max_uses: 0, per_customer: 1, first_order_only: false, public: true, active: true, uses: 0, category_ids: [], description: "" };
    const m = modal(`<form class="pad form" id="cf">
      <div class="a-head"><h2>${id ? "Editar cupón" : "Nuevo cupón"}</h2><button type="button" class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
      <div class="two"><label>Código<div class="row"><input id="cp-code" required value="${esc(c.code)}" placeholder="VERANO15" style="text-transform:uppercase" class="grow"><button type="button" class="btn ghost sm" id="cp-gen">Generar</button></div></label>
      <label>Tipo<select id="cp-type"><option value="pct"${c.type === "pct" ? " selected" : ""}>Porcentaje (%)</option><option value="fixed"${c.type === "fixed" ? " selected" : ""}>Monto fijo (Gs.)</option><option value="shipping"${c.type === "shipping" ? " selected" : ""}>Envío gratis</option></select></label></div>
      <div class="two" id="cp-vals"><label id="cp-val-l">Valor<input id="cp-val" type="number" min="0" step="1" value="${esc(c.value)}"></label>
      <label id="cp-max-l">Tope de descuento (Gs., 0 = sin tope)<input id="cp-max" type="number" min="0" step="1000" value="${esc(c.max_discount || 0)}"></label></div>
      <label>Texto que ve el cliente<input id="cp-desc" value="${esc(c.description || "")}" placeholder="15% OFF en toda la tienda"></label>
      <fieldset><legend>Condiciones</legend>
        <div class="two"><label>Compra mínima (Gs.)<input id="cp-min" type="number" min="0" step="1000" value="${esc(c.min_total || 0)}"></label>
        <label>Usos totales (0 = ilimitado)<input id="cp-uses" type="number" min="0" step="1" value="${esc(c.max_uses || 0)}"></label></div>
        <div class="two"><label>Desde (opcional)<input id="cp-from" type="date" value="${esc(c.starts || "")}"></label><label>Hasta (opcional)<input id="cp-to" type="date" value="${esc(c.ends || "")}"></label></div>
        <label>Usos por cliente (por teléfono, 0 = sin límite)<input id="cp-per" type="number" min="0" step="1" value="${esc(c.per_customer || 0)}"></label>
        <span class="lbl">Solo para estas categorías (ninguna = toda la tienda)</span>
        <div class="checks" id="cp-cats">${cats.map((x) => `<label class="check"><input type="checkbox" value="${esc(x.id)}"${(c.category_ids || []).includes(x.id) ? " checked" : ""}> ${esc(x.name)}</label>`).join("")}</div>
        <div class="checks"><label class="check"><input type="checkbox" id="cp-first"${c.first_order_only ? " checked" : ""}> Solo primera compra</label>
        <label class="check"><input type="checkbox" id="cp-pub"${c.public ? " checked" : ""}> Mostrar en la tienda</label>
        <label class="check"><input type="checkbox" id="cp-act"${c.active ? " checked" : ""}> Activo</label></div>
      </fieldset>
      <div class="row end"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn">Guardar</button></div></form>`, { wide: true });
    const sync = () => { const t = m.q("#cp-type").value; m.q("#cp-vals").style.display = t === "shipping" ? "none" : ""; m.q("#cp-max-l").style.display = t === "pct" ? "" : "none"; m.q("#cp-val-l").firstChild.textContent = t === "pct" ? "Porcentaje (%)" : "Monto (Gs.)"; };
    m.q("#cp-type").addEventListener("change", sync); sync();
    m.q("#cp-gen").addEventListener("click", () => { const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; m.q("#cp-code").value = Array.from({ length: 6 }, () => a[Math.floor(Math.random() * a.length)]).join(""); });
    m.q("#cf").addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = m.q("#cp-code").value.trim().toUpperCase().replace(/\s+/g, "");
      if (coupons.some((x) => x.id !== c.id && x.code === code)) return toast("Ya existe un cupón con ese código", true);
      const type = m.q("#cp-type").value, value = Number(m.q("#cp-val").value) || 0;
      if (type === "pct" && (value <= 0 || value > 100)) return toast("El porcentaje debe estar entre 1 y 100", true);
      if (type === "fixed" && value <= 0) return toast("Ingresá el monto del descuento", true);
      const from = m.q("#cp-from").value, to = m.q("#cp-to").value;
      if (from && to && to < from) return toast("La fecha de fin es anterior al inicio", true);
      const row = { ...c, code, type, value: type === "shipping" ? 0 : value, max_discount: type === "pct" ? Number(m.q("#cp-max").value) || 0 : 0,
        description: m.q("#cp-desc").value.trim() || (type === "pct" ? `${value}% OFF` : type === "fixed" ? `${S.currency} ${num(value)} OFF` : "Envío gratis"),
        min_total: Number(m.q("#cp-min").value) || 0, max_uses: Number(m.q("#cp-uses").value) || 0, starts: from, ends: to, per_customer: Number(m.q("#cp-per").value) || 0,
        category_ids: m.qa("#cp-cats input").filter((x) => x.checked).map((x) => x.value), first_order_only: m.q("#cp-first").checked, public: m.q("#cp-pub").checked, active: m.q("#cp-act").checked };
      const saved = await run(() => DB.saveCoupon(row), "Cupón guardado");
      const i = coupons.findIndex((x) => x.id === saved.id); if (i >= 0) coupons[i] = saved; else coupons.push(saved);
      m.close(); draw();
    });
  }

  // ---------- CLIENTES ----------
  let custQuery = "";
  function drawCustomers(main) {
    const map = new Map();
    orders.forEach((o) => {
      const c = o.customer || {}; const key = String(c.phone || "").replace(/\D/g, "").slice(-9) || c.name;
      if (!key) return;
      const r = map.get(key) || { name: c.name, phone: c.phone, address: c.address, orders: 0, total: 0, last: o.created_at, first: o.created_at };
      if (o.status !== "cancelado") { r.orders++; r.total += Number(o.total) || 0; }
      if (o.created_at > r.last) { r.last = o.created_at; r.name = c.name; r.address = c.address || r.address; }
      if (o.created_at < r.first) r.first = o.created_at;
      map.set(key, r);
    });
    const q = custQuery.toLowerCase();
    const list = [...map.values()].filter((r) => !q || (r.name + " " + r.phone).toLowerCase().includes(q)).sort((a, b) => b.total - a.total);
    main.innerHTML = `
      <div class="a-head"><h2>Clientes <small class="muted">${map.size}</small></h2><button class="btn ghost sm" id="cu-exp">Exportar Excel</button></div>
      ${viewTabs()}
      <p class="muted small">Se arma solo con los pedidos: cada teléfono es un cliente. Ordenados por lo que compraron.</p>
      <div class="card2 flush"><div class="tbl-tools"><div class="search-box sm grow">${icons.search}<input id="cu-q" type="search" placeholder="Buscar por nombre o teléfono" value="${esc(custQuery)}"></div></div>
      <div class="scroll"><table class="tbl2 big cards c-cli"><thead><tr><th>Cliente</th><th>Teléfono</th><th>Pedidos</th><th>Total comprado</th><th>Último pedido</th><th></th></tr></thead><tbody>
      ${list.map((r) => `<tr><td><b>${esc(r.name)}</b>${r.address ? `<small>${esc(r.address)}</small>` : ""}</td><td>${esc(r.phone)}</td><td data-u="${r.orders === 1 ? "pedido" : "pedidos"}">${r.orders}</td><td>${money(r.total)}</td><td>${fmtDate(r.last)}</td><td>${String(r.phone || "").replace(/\D/g, "") ? `<a class="btn wa-btn sm" target="_blank" rel="noopener" href="https://wa.me/${esc(waPhone(r.phone))}">${icons.wa}</a>` : ""}</td></tr>`).join("") || `<tr><td colspan="6" class="muted">Sin clientes todavía.</td></tr>`}
      </tbody></table></div></div>`;
    main.querySelector("#cu-q").addEventListener("input", (e) => { custQuery = e.target.value; const pos = e.target.selectionStart; drawCustomers(main); const i = main.querySelector("#cu-q"); i.focus(); i.setSelectionRange(pos, pos); });
    main.querySelector("#cu-exp").addEventListener("click", () => window.Bulk.exportRows(list.map((r) => ({ Cliente: r.name, Teléfono: r.phone, Dirección: r.address || "", Pedidos: r.orders, "Total comprado": r.total, "Primer pedido": fmtDate(r.first), "Último pedido": fmtDate(r.last) })), "clientes.xlsx"));
  }
  const waPhone = (p) => { const d = String(p || "").replace(/\D/g, ""); return d.startsWith("0") ? "595" + d.slice(1) : d; };

  // ---------- AJUSTES ----------
  function drawSettings(main) {
    const s = S;
    const lg = s.legal || {}, logo = s.logo_light && s.logo_light !== s.logo ? [s.logo_light] : s.logo ? [s.logo] : [], logo0 = logo[0];
    main.innerHTML = `<form class="form settings" id="sf">
      <div class="a-head"><h2>Ajustes de la tienda</h2><button class="btn">Guardar cambios</button></div>
      <fieldset><legend>Identidad</legend>
        <label>Nombre de la tienda<input id="s-name" required value="${esc(s.name)}"></label>
        <label>Frase corta<input id="s-tag" value="${esc(s.tagline || "")}"></label>
        <label>Sobre la tienda<textarea id="s-about" rows="3">${esc(s.about || "")}</textarea></label>
        <div class="two"><div><span class="lbl">Logo</span><div class="imgs" id="imgs"></div></div>
        <div class="two"><label>Color modo oscuro<input id="s-accent" type="color" value="${esc(s.accent || "#FEED00")}"></label><label>Color modo claro<input id="s-accent-l" type="color" value="${esc(s.accent_light || "#312682")}"></label></div></div>
        <label>Aviso arriba de la tienda (opcional)<input id="s-ann" value="${esc(s.announcement || "")}" placeholder="Ej.: Envíos gratis este fin de semana"></label>
      </fieldset>
      <fieldset><legend>Compartí tu tienda</legend><div id="share-box"></div></fieldset>
      <fieldset><legend>Contacto</legend>
        <label>WhatsApp que recibe los pedidos (con código de país, sin +)<input id="s-wa" required inputmode="tel" value="${esc(s.whatsapp || "")}" placeholder="595981123456"></label>
        <div class="two"><label>Dirección<input id="s-addr" value="${esc(s.address || "")}"></label><label>Horario<input id="s-sch" value="${esc(s.schedule || "")}"></label></div>
        <div class="two"><label>Instagram (link)<input id="s-ig" value="${esc(s.instagram || "")}"></label><label>Facebook (link)<input id="s-fb" value="${esc(s.facebook || "")}"></label></div>
        <label>TikTok (link)<input id="s-tt" value="${esc(s.tiktok || "")}"></label>
      </fieldset>
      <fieldset id="f-legal"><legend>Titular de la tienda</legend>
        <p class="muted small">Se muestra al pie de tu tienda. La ley de comercio electrónico pide que tus clientes sepan a quién le compran.</p>
        <div class="two"><label>Nombre o razón social<input id="s-l-owner" value="${esc(lg.owner || "")}"></label><label>RUC (si tenés)<input id="s-l-ruc" value="${esc(lg.ruc || "")}"></label></div>
        <div class="two"><label>Domicilio<input id="s-l-addr" value="${esc(lg.address || "")}"></label><label>Correo<input id="s-l-email" type="email" value="${esc(lg.email || "")}"></label></div>
        <label>Cambios, devoluciones y garantía<textarea id="s-l-ret" rows="3" placeholder="Contá cómo hacés los cambios, en cuántos días y qué garantía das">${esc(lg.returns || "")}</textarea></label>
      </fieldset>
      <fieldset><legend>Venta</legend>
        <label>Moneda<input id="s-cur" value="${esc(s.currency || "Gs.")}"></label>
        <span class="lbl">Formas de entrega</span><div id="dl"></div><button type="button" class="btn ghost sm" id="dl-add">${icons.plus} Agregar forma de entrega</button>
        <label>Formas de pago (una por línea)<textarea id="s-pay" rows="3">${esc((s.payments || []).join("\n"))}</textarea></label>
        <label>Datos para transferencia (se muestran al elegir Transferencia)<textarea id="s-tr" rows="4">${esc(s.transfer_info || "")}</textarea></label>
        <div class="two"><label>Envío gratis desde (${esc(s.currency || "Gs.")}, 0 = no)<input id="s-free" type="number" min="0" step="1000" value="${esc(s.free_shipping_min || 0)}"></label>
        <label>Pedido mínimo (${esc(s.currency || "Gs.")}, 0 = sin mínimo)<input id="s-min" type="number" min="0" step="1000" value="${esc(s.min_order || 0)}"></label></div>
      </fieldset>
      ${shop.published ? `<fieldset><legend>Publicación</legend><p class="muted small">Si la ocultás, tus clientes no la ven hasta que la publiques de nuevo.</p><button type="button" class="btn danger ghost sm" id="s-hide">Ocultar mi tienda</button></fieldset>` : ""}
      ${DB.mode === "demo" ? `<fieldset><legend>Modo demo</legend><p class="muted small">Estás en modo demo: todo se guarda en este navegador. </p><button type="button" class="btn danger ghost sm" id="s-reset">Restaurar datos de ejemplo</button></fieldset>` : ""}
      <div class="row end"><button class="btn">Guardar cambios</button></div>
    </form>`;
    const m = { q: (x) => main.querySelector(x), qa: (x) => [...main.querySelectorAll(x)] };
    imagesEditor(m, logo, true);
    shareBox(m.q("#share-box"));
    let deliv = JSON.parse(JSON.stringify(s.delivery || []));
    const drawDl = () => {
      m.q("#dl").innerHTML = deliv.map((d, i) => `<div class="row dl-row"><input class="grow" data-dn="${i}" value="${esc(d.name)}" placeholder="Nombre"><input data-dp="${i}" type="number" min="0" value="${esc(d.price || 0)}" placeholder="Costo" class="w-num"><button type="button" class="icon-btn" data-drm="${i}" aria-label="Quitar">${icons.trash}</button></div>`).join("");
    };
    drawDl();
    m.q("#dl").addEventListener("input", (e) => { const t = e.target; if (t.dataset.dn) deliv[t.dataset.dn].name = t.value; if (t.dataset.dp) deliv[t.dataset.dp].price = Number(t.value) || 0; });
    m.q("#dl").addEventListener("click", (e) => { const b = e.target.closest("[data-drm]"); if (b) { deliv.splice(Number(b.dataset.drm), 1); drawDl(); } });
    m.q("#dl-add").addEventListener("click", () => { deliv.push({ name: "", price: 0 }); drawDl(); });
    const hd = m.q("#s-hide");
    if (hd) hd.addEventListener("click", async () => { if (!(await confirmDialog("¿Ocultar tu tienda? Tus clientes no van a poder verla ni comprar.", "Ocultar"))) return; shop = await run(() => DB.studio.publish(shop.id, false), "Tienda oculta"); await mountPanel(); go("resumen"); });
    const rs = m.q("#s-reset");
    if (rs) rs.addEventListener("click", async () => { if (await confirmDialog("¿Borrar todos los cambios de la demo y volver a los datos de ejemplo?", "Restaurar")) { await DB.resetDemo(); await reload(); draw(); toast("Datos restaurados"); } });
    m.q("#sf").addEventListener("submit", async (e) => {
      e.preventDefault();
      const ns = { ...S, name: m.q("#s-name").value.trim(), tagline: m.q("#s-tag").value.trim(), about: m.q("#s-about").value.trim(), ...(logo[0] === logo0 ? {} : { logo: logo[0] || "", logo_light: "" }),
        legal: { owner: m.q("#s-l-owner").value.trim(), ruc: m.q("#s-l-ruc").value.trim(), address: m.q("#s-l-addr").value.trim(), email: m.q("#s-l-email").value.trim(), returns: m.q("#s-l-ret").value.trim() },
        accent: m.q("#s-accent").value, accent_light: m.q("#s-accent-l").value, announcement: m.q("#s-ann").value.trim(),
        whatsapp: m.q("#s-wa").value.replace(/\D/g, ""), address: m.q("#s-addr").value.trim(), schedule: m.q("#s-sch").value.trim(),
        instagram: m.q("#s-ig").value.trim(), facebook: m.q("#s-fb").value.trim(), tiktok: m.q("#s-tt").value.trim(),
        currency: m.q("#s-cur").value.trim() || "Gs.", delivery: deliv.filter((d) => d.name.trim()),
        payments: m.q("#s-pay").value.split("\n").map((x) => x.trim()).filter(Boolean),
        transfer_info: m.q("#s-tr").value.trim(), free_shipping_min: Number(m.q("#s-free").value) || 0, min_order: Number(m.q("#s-min").value) || 0 };
      await run(() => DB.saveSettings(ns), "Ajustes guardados");
      S = ns; UI.applyTheme(S);
      root.querySelector(".a-brand").textContent = S.name;
    });
  }

  window.Admin = {
    async mount(el, store) {
      root = el;
      root.className = "admin-root";
      document.body.classList.add("admin-mode");
      shop = store; tab = "resumen"; selected.clear(); ctQuery = ""; custQuery = "";
      Object.assign(st8, { oq: "", ost: "todos", odate: "all", opage: 1, pq: "", pcat: "", pstate: "all", ppage: 1, iq: "", ist: "all" });
      S = await DB.getSettings();
      document.title = (S.name || "Tienda") + " · Panel";
      UI.applyTheme(S);
      await mountPanel();
    }
  };
})();
