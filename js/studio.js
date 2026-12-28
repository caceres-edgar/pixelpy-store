// PixelPy Studio: página del servicio, cuentas, alta de tiendas y administración de clientes
(function () {
  const { esc, num, icons, modal, confirmDialog, toast, themeBtn, brandColors } = window.UI;
  const T = window.Tenant, DB = window.DB, X = DB.studio, demo = DB.mode === "demo";
  let root, C;
  const STATE = {
    prueba: ["En prueba", "st-confirmado"], prueba_vencida: ["Prueba vencida", "st-cancelado"], al_dia: ["Al día", "st-entregado"],
    atrasada: ["Atrasada", "st-nuevo"], bloqueada: ["Bloqueada", "st-cancelado"], pausada: ["En pausa", "st-cancelado"], cerrada: ["Cerrada", "st-cancelado"]
  };
  const q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
  const money = (n) => `${esc(C.currency || "Gs.")} ${num(n)}`;
  const dmy = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");
  const wa = () => String(C.whatsapp || "").replace(/\D/g, "");
  const waUrl = (t) => `https://wa.me/${wa()}?text=${encodeURIComponent(t)}`;
  const go = (h) => { if (location.hash === "#" + h) dispatchEvent(new HashChangeEvent("hashchange")); location.hash = h; };
  const mark = `<svg viewBox="0 0 11 12" class="px-mark" aria-hidden="true"><path d="M4 0h7v7H7V4H4zM0 4h4v4H0zM4 8h3v4H4zM0 10h2v2H0z"/></svg>`;
  const brand = `<a class="px-brand" href="${esc(T.base)}#">${mark}<span>PixelPy<br>Studio</span></a>`;
  const busy = async (form, fn) => {
    const b = form.querySelector("button:not([type=button])"); b.disabled = true;
    try { return await fn(); } catch (e) { toast(e.message, true); } finally { b.disabled = false; }
  };

  // ---------- PÁGINA DEL SERVICIO ----------
  function landing() {
    const alfa = C.phase === "alfa", days = C.trial_days, two = C.months_initial > 0 && C.price_initial !== C.price_normal;
    root.className = "px";
    root.innerHTML = `
      <section class="px-hero"><header class="px-top wrap">${brand}<nav><a href="#entrar">Entrar</a></nav></header>
        <div class="wrap px-hero-in"><div><h1>Tu tienda online con pedidos por WhatsApp</h1>
          <p>Cargás tus productos desde el celular, compartís tu dirección y cada pedido te llega armado, con el total calculado.</p>
          <div class="row wrap-row"><a class="btn px-main" href="#registro">Crear mi tienda</a><a class="btn px-alt" href="${esc(T.storeUrl({ slug: "pixelpy" }))}">Ver una tienda</a></div>
          <p class="px-fine">${alfa ? "Gratis durante el piloto. " : days ? `${days} días gratis. ` : ""}No pedimos tarjeta.</p></div>
          <div class="px-phone"><img src="img/studio-tienda.jpg" width="390" height="760" alt="PixelPy Store abierta en un celular, con destacados, cupones y productos"></div></div>
        <div class="px-steps" aria-hidden="true"></div></section>
      <section class="wrap px-sec"><h2>De cero a vender en tres pasos</h2><ol class="px-how">
        <li><b>Creá tu cuenta</b><span>Elegís el nombre, la dirección de tu tienda y el WhatsApp que recibe los pedidos.</span></li>
        <li><b>Cargá tus productos</b><span>Uno por uno con sus fotos, o todos juntos desde un archivo de Excel.</span></li>
        <li><b>Compartí tu dirección</b><span>En tu perfil, en tus estados y con un código QR para tus bolsas y tarjetas.</span></li></ol></section>
      <section class="px-panel"><div class="wrap px-two"><div class="px-phone dark"><img src="img/studio-panel.jpg" width="390" height="760" loading="lazy" alt="Panel de la tienda en un celular, con ventas y pedidos por atender"></div>
        <div><h2>Manejás todo desde tu celular</h2><dl>
          <dt>Pedidos</dt><dd>Cada pedido queda guardado con su estado: confirmado, enviado, entregado.</dd>
          <dt>Precios y stock</dt><dd>El stock baja solo con cada venta. Cambiás muchos precios a la vez y podés deshacerlo.</dd>
          <dt>Ofertas y cupones</dt><dd>Descuentos con fecha de fin, códigos promocionales y envío gratis desde el monto que elijas.</dd>
          <dt>Clientes y reportes</dt><dd>Sabés qué se vende más, quién vuelve a comprar y de dónde llega cada pedido.</dd></dl></div></div></section>
      <section class="px-money"><div class="wrap"><h2>El dinero va directo a vos</h2><p>Tus clientes te pagan contra entrega o por transferencia a tu cuenta. La tienda no toca el dinero ni cobra comisión por venta.</p></div></section>
      <section class="wrap px-sec px-price" id="precio"><div><h2>Un solo plan, con todo</h2><p class="muted">Catálogo, panel, cupones, reportes, importación desde Excel y alojamiento.${C.max_products ? ` Hasta ${num(C.max_products)} productos.` : ""}</p></div>
        <div class="px-plan">${alfa ? `<p class="px-amt"><b>Gratis</b> durante el piloto</p>
          <p>Estamos en fase alfa y no cobramos. En la beta: ${two ? `${money(C.price_initial)} por mes los primeros ${C.months_initial} meses y después ` : ""}${money(C.price_normal)} por mes. Te avisamos antes y vos decidís si seguís.</p>` : `<p class="px-amt"><b>${money(two ? C.price_initial : C.price_normal)}</b> por mes</p>
          <p>${two ? `Los primeros ${C.months_initial} meses. Después, ${money(C.price_normal)} por mes.` : "Sin permanencia."}</p>`}<a class="btn px-main" href="#registro">${alfa ? "Sumarme al piloto" : days ? `Probar ${days} días gratis` : "Crear mi tienda"}</a></div></section>
      <section class="wrap px-sec px-faq"><h2>Antes de empezar</h2><div>
        ${[["¿Qué necesito?", "Un correo, el WhatsApp de tu negocio y las fotos y precios de tus productos."],
          ["¿Qué pasa cuando termina la prueba?", alfa ? `La prueba es de ${days} días. Mientras dure el piloto tu tienda sigue funcionando sin costo. Cuando empiece la beta te avisamos, y si no querés seguir, no pagás nada.` : "Si no seguís, tu tienda deja de verse. Tus datos quedan guardados y vuelve igual cuando pagás."],
          ["¿Puedo llevarme mis datos?", "Sí. Exportás productos, pedidos y clientes a Excel cuando quieras."],
          ["¿Puedo usar mi propio dominio?", "Sí, se suma aparte y tiene un costo. Escribinos y lo vemos."]].map(([a, b]) => `<details><summary>${a}${icons.down}</summary><p>${b}</p></details>`).join("")}</div></section>
      <footer class="px-foot"><div class="wrap">${brand}<nav><a href="#registro">Crear mi tienda</a><a href="#entrar">Entrar</a><a href="#condiciones">Condiciones y privacidad</a>${wa() ? `<a href="${esc(waUrl("Hola! Quiero consultar por PixelPy Store."))}" target="_blank" rel="noopener">WhatsApp</a>` : ""}</nav>${themeBtn()}</div>
        ${demo ? `<div class="wrap px-demo"><p>Estás viendo la demo: lo que hagas queda solo en este navegador.</p><div class="row wrap-row"><button class="btn sm" data-demo="panel">Entrar como administrador de Studio</button><button class="btn sm ghost" data-demo="reset">Empezar de nuevo</button></div></div>` : ""}</footer>`;
    qa("[data-demo]").forEach((b) => b.addEventListener("click", async () => {
      if (b.dataset.demo === "reset") { await X.resetDemo(); C = await X.config(); landing(); window.scrollTo(0, 0); return toast("Demo restaurada"); }
      await X.login("studio@ejemplo.com"); go("panel");
    }));
  }

  // ---------- CUENTAS ----------
  function frame(html, wide) {
    root.className = "px px-form";
    root.innerHTML = `<header class="px-top wrap">${brand}<nav id="px-nav"></nav></header><main class="px-box${wide ? " wide" : ""}">${html}</main>`;
  }
  const passInput = (label, auto) => `<label>${label}<input id="u-pass" type="password" autocomplete="${auto}" required ${demo ? "" : 'minlength="8"'}></label>`;
  function register() {
    if (!C.signup_open) return frame(`<h1>Por ahora no abrimos tiendas nuevas</h1><p>${wa() ? `<a href="${esc(waUrl("Hola! Quiero que me avisen cuando abran tiendas nuevas."))}">Escribinos</a> y te avisamos.` : "Volvé a intentar más adelante."}</p>`);
    frame(`<form class="form" id="uf"><h1>Creá tu cuenta</h1><p class="muted">Con ella manejás tu tienda desde cualquier celular o computadora.</p>
      ${demo ? `<p class="note">Demo: no se crea ninguna cuenta real. Escribí un correo y una contraseña cualquiera.</p>` : ""}
      <label>Correo<input id="u-email" type="email" autocomplete="email" required></label>${passInput(demo ? "Contraseña" : "Contraseña (8 letras o números, como mínimo)", "new-password")}
      <label class="check"><input type="checkbox" id="u-ok" required> <span>Acepto las <a href="#condiciones" target="_blank">condiciones y la privacidad</a></span></label>
      <button class="btn block">Crear cuenta</button><p class="center">¿Ya tenés cuenta? <a href="#entrar">Entrar</a></p></form>`);
    q("#uf").addEventListener("submit", (e) => { e.preventDefault(); busy(e.target, async () => {
      const email = q("#u-email").value.trim();
      if ((await X.signUp(email, q("#u-pass").value)) === "ok") return go("crear");
      frame(`<h1>Revisá tu correo</h1><p>Te enviamos un mensaje a <b>${esc(email)}</b>. Tocá el link para confirmar tu cuenta y seguir con tu tienda.</p><p class="muted">Si no lo ves en unos minutos, buscá en correo no deseado.</p><a class="btn ghost" href="#entrar">Ya confirmé, entrar</a>`);
    }); });
  }
  function login(opt) {
    frame(`<form class="form" id="uf"><h1>Entrar</h1>${demo ? `<p class="note">Demo: entrá con el correo que usaste al registrarte y cualquier contraseña. Para la tienda de ejemplo usá <b>studio@ejemplo.com</b>.</p>` : ""}
      <label>Correo<input id="u-email" type="email" autocomplete="username" required value="${demo && opt.next ? "studio@ejemplo.com" : ""}"></label>${passInput("Contraseña", "current-password").replace('minlength="8"', "")}
      <button class="btn block">Entrar</button><button type="button" class="link center" id="u-forgot">Olvidé mi contraseña</button><p class="center">¿Todavía no tenés tienda? <a href="#registro">Crear una</a></p></form>`);
    q("#uf").addEventListener("submit", (e) => { e.preventDefault(); busy(e.target, async () => {
      await X.login(q("#u-email").value.trim(), q("#u-pass").value);
      if (opt.next) { location.hash === opt.next ? dispatchEvent(new HashChangeEvent("hashchange")) : (location.hash = opt.next); return; }
      const u = await X.session(), l = await X.myStores();
      if (u.studio) go("panel"); else if (l.length === 1) location.href = T.adminUrl(l[0].slug); else go(l.length ? "mis-tiendas" : "crear");
    }); });
    q("#u-forgot").addEventListener("click", async () => {
      const email = q("#u-email"); if (!email.reportValidity()) return;
      try { await X.sendReset(email.value.trim()); frame(`<h1>Revisá tu correo</h1><p>Si <b>${esc(email.value.trim())}</b> tiene una cuenta, vas a recibir un link para poner una contraseña nueva.</p>`); } catch (e) { toast(e.message, true); }
    });
  }
  function newPass() {
    frame(`<form class="form" id="uf"><h1>Poné tu contraseña nueva</h1>${passInput("Contraseña (8 letras o números, como mínimo)", "new-password")}<button class="btn block">Guardar y entrar</button></form>`);
    q("#uf").addEventListener("submit", (e) => { e.preventDefault(); busy(e.target, async () => { await X.setPassword(q("#u-pass").value); toast("Contraseña guardada"); go("mis-tiendas"); }); });
  }
  function terms() {
    const row = (k, v) => (v ? `<p><b>${k}:</b> ${esc(v)}</p>` : "");
    frame(`<div class="px-terms"><h1>Condiciones y privacidad</h1>
      ${C.legal_owner ? row("Responsable", C.legal_owner) + row("RUC", C.legal_ruc) + row("Domicilio", C.legal_address) + row("Correo", C.legal_email) : `<p class="note">Faltan los datos del responsable del servicio.</p>`}
      <h2>El servicio</h2><p>PixelPy Studio te da una tienda online con su panel. ${C.phase === "alfa" ? `Está en fase alfa: es un piloto gratuito, con una prueba de ${C.trial_days} días, y puede tener fallas y cambios. Cuando empiece la beta se va a pagar` : `${C.trial_days ? `Los primeros ${C.trial_days} días son gratis. ` : ""}Después se paga`} por mes y por adelantado: ${C.months_initial ? `${money(C.price_initial)} los primeros ${C.months_initial} meses y ` : ""}${money(C.price_normal)} por mes${C.months_initial ? " desde ahí" : ""}. No hay permanencia.</p>
      <h2>Si no pagás</h2><p>${C.phase === "alfa" ? `Durante el piloto no se cobra y tu tienda no se cierra por falta de pago. Cuando empiece la beta vas a tener al menos ${C.notice_days} días para decidir. Desde ahí: al` : "Al"} terminar la prueba sin un pago, tu tienda deja de verse. ${C.lock_days ? `Con ${C.lock_days} días de atraso, el panel queda solo para atender pedidos. ` : ""}${C.close_days ? `Con ${C.close_days} días de atraso, la tienda se cierra. ` : ""}En todos los casos podés entrar y exportar tus datos.</p>
      <h2>Qué es de cada uno</h2><p>Tus productos, fotos, pedidos y clientes son tuyos. El programa es de PixelPy Studio y lo usás mientras dure el servicio.</p>
      <h2>Tu responsabilidad</h2><p>Vos vendés, cobrás, entregás y respondés por tus productos. Tenés que mostrar tus datos reales de titular, cumplir las leyes de comercio y consumo, y tener derecho a usar las fotos que publicás. Podemos pausar una tienda que venda algo ilegal o que engañe.</p>
      <h2>Datos personales</h2><p>Guardamos tu correo y los datos de tu tienda para darte el servicio. Los datos de tus compradores son de tu tienda: los guardamos por encargo tuyo y no los usamos para otra cosa. Se alojan en servicios externos (Supabase para la base de datos y las fotos). Para corregir o borrar tus datos, escribinos.</p></div>`, true);
  }

  // ---------- ALTA DE LA TIENDA ----------
  let W = null;
  const COLORS = ["#312682", "#0F766E", "#B4235A", "#C2410C", "#1D4ED8", "#6D28D9", "#15803D", "#111111"];
  function wizard(user) {
    W = W || { step: 0, touched: false, name: "", slug: "", tagline: "", whatsapp: "", instagram: "", color: COLORS[0], delivery: [{ name: "Delivery", price: 10000 }], retiro: false, pays: ["Contraentrega", "Transferencia"], transfer: "", owner: "", ruc: "", address: "", email: user.email };
    const titles = ["Tu tienda", "Cómo vendés", "Quién vende"];
    const w = W;
    const bodies = [
      () => `<label>Nombre de tu tienda<input id="w-name" required maxlength="60" value="${esc(w.name)}"></label>
        <label>Dirección<input id="w-slug" required minlength="3" maxlength="30" autocapitalize="none" spellcheck="false" value="${esc(w.slug)}"></label><p class="slug-msg" id="w-slug-msg" aria-live="polite"></p>
        <label>Qué vendés<input id="w-tag" maxlength="80" value="${esc(w.tagline)}" placeholder="Ropa y accesorios para niños"></label>
        <label>WhatsApp que recibe los pedidos<input id="w-wa" required inputmode="tel" autocomplete="tel" value="${esc(w.whatsapp)}" placeholder="0981 555 000"></label>
        <label>Instagram (opcional)<input id="w-ig" autocapitalize="none" value="${esc(w.instagram)}" placeholder="@mitienda"></label>
        <fieldset class="px-colors"><legend>Color de tu marca</legend><div class="row wrap-row">${COLORS.map((c) => `<label style="--c:${c}"><input type="radio" name="w-color" value="${c}"${w.color === c ? " checked" : ""}><span class="sr-only">${c}</span></label>`).join("")}<label class="px-other">Otro<input type="color" id="w-other" value="${esc(w.color)}"></label></div></fieldset>`,
      () => `<fieldset><legend>Cómo entregás</legend><label class="check"><input type="checkbox" id="w-del"${w.delivery.length ? " checked" : ""}> Delivery</label>
          <label id="w-cost-l">Costo del delivery (Gs.)<input id="w-cost" type="number" inputmode="numeric" min="0" step="1000" value="${esc((w.delivery[0] || { price: 10000 }).price)}"></label>
          <label class="check"><input type="checkbox" id="w-ret"${w.retiro ? " checked" : ""}> Retiro en persona, sin costo</label></fieldset>
        <fieldset><legend>Cómo cobrás</legend>${["Contraentrega", "Transferencia"].map((p) => `<label class="check"><input type="checkbox" name="w-pay" value="${p}"${w.pays.includes(p) ? " checked" : ""}> ${p}</label>`).join("")}
          <label id="w-tr-l">Datos para transferir<textarea id="w-tr" rows="4" placeholder="Banco, número de cuenta o alias, titular">${esc(w.transfer)}</textarea></label></fieldset>
        <p class="muted small">Después podés sumar más formas de entrega, un mínimo de compra o envío gratis.</p>`,
      () => `<p>Tus clientes ven estos datos al pie de tu tienda, para saber a quién le compran. Podés completarlos después, pero hacen falta para publicar.</p>
        <label>Nombre y apellido, o razón social<input id="w-owner" autocomplete="name" value="${esc(w.owner)}"></label>
        <label>RUC (si tenés)<input id="w-ruc" value="${esc(w.ruc)}"></label>
        <label>Domicilio<input id="w-addr" autocomplete="street-address" value="${esc(w.address)}"></label>
        <label>Correo de contacto<input id="w-email" type="email" value="${esc(w.email)}"></label>`
    ];
    frame(`<form class="form" id="wf"><ol class="px-prog">${titles.map((t, i) => `<li class="${i === w.step ? "now" : i < w.step ? "past" : ""}"${i === w.step ? ' aria-current="step"' : ""}>${t}</li>`).join("")}</ol>
      <h1>${titles[w.step]}</h1>${bodies[w.step]()}
      <div class="row px-next">${w.step ? `<button type="button" class="btn ghost" id="w-back">Atrás</button>` : ""}<button class="btn grow">${w.step === 2 ? "Crear mi tienda" : "Seguir"}</button></div></form>`);
    q("#px-nav").innerHTML = `<a href="#mis-tiendas">Mis tiendas</a>`;
    const on = (s, ev, f) => { const e = q(s); if (e) e.addEventListener(ev, f); };
    const keep = () => {
      const v = (s) => q(s).value.trim();
      if (w.step === 0) { const c = q("[name=w-color]:checked"); Object.assign(w, { name: v("#w-name"), slug: v("#w-slug"), tagline: v("#w-tag"), whatsapp: v("#w-wa"), instagram: v("#w-ig"), color: c ? c.value : q("#w-other").value }); }
      if (w.step === 1) Object.assign(w, { delivery: q("#w-del").checked ? [{ name: "Delivery", price: Math.max(0, Number(v("#w-cost")) || 0) }] : [], retiro: q("#w-ret").checked, pays: qa("[name=w-pay]:checked").map((x) => x.value), transfer: v("#w-tr") });
      if (w.step === 2) Object.assign(w, { owner: v("#w-owner"), ruc: v("#w-ruc"), address: v("#w-addr"), email: v("#w-email") });
    };
    let tm, n = 0;
    const check = async () => {
      const box = q("#w-slug-msg"), slug = q("#w-slug").value, me = ++n;
      if (slug.length < 3) { box.textContent = "Entre 3 y 30 letras, números o guiones."; box.className = "slug-msg"; return; }
      const r = await X.slugStatus(slug).catch(() => ""); if (me !== n || !q("#w-slug-msg")) return;
      box.textContent = r === "libre" ? `Disponible: ${T.pretty(slug)}` : r === "ocupado" ? "Ya la usa otra tienda. Probá con otra." : r === "reservado" ? "Esa dirección no está disponible." : r ? "Entre 3 y 30 letras, números o guiones." : "";
      box.className = "slug-msg " + (r === "libre" ? "ok" : "bad");
    };
    const later = () => { clearTimeout(tm); n++; tm = setTimeout(check, 350); };
    on("#w-name", "input", (e) => { if (!w.touched) { q("#w-slug").value = T.slugify(e.target.value); later(); } });
    on("#w-slug", "input", (e) => { w.touched = !!e.target.value; e.target.value = e.target.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-/, ""); later(); });
    on("#w-other", "input", () => { const c = q("[name=w-color]:checked"); if (c) c.checked = false; });
    if (w.step === 0) check();
    if (w.step === 1) {
      const sync = () => { q("#w-cost-l").hidden = !q("#w-del").checked; const t = q("[name=w-pay][value=Transferencia]").checked; q("#w-tr-l").hidden = !t; };
      q("#wf").addEventListener("change", sync); sync();
    }
    on("#w-back", "click", () => { keep(); w.step--; wizard(user); });
    q("#wf").addEventListener("submit", (e) => { e.preventDefault(); busy(e.target, async () => {
      keep();
      if (w.step === 0) {
        if (w.whatsapp.replace(/\D/g, "").length < 8) throw new Error("Revisá el número de WhatsApp");
        const r = await X.slugStatus(w.slug); if (r !== "libre") { await check(); q("#w-slug").focus(); return; }
      }
      if (w.step === 1 && !w.delivery.length && !w.retiro) throw new Error("Elegí al menos una forma de entrega");
      if (w.step === 1 && !w.pays.length) throw new Error("Elegí al menos una forma de cobro");
      if (w.step < 2) { w.step++; wizard(user); window.scrollTo(0, 0); return; }
      const d = w.whatsapp.replace(/\D/g, ""), ig = w.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "");
      const s = await X.createStore(w.slug, Object.assign(JSON.parse(JSON.stringify(window.TIENDA_BLANK)), brandColors(w.color), {
        name: w.name, tagline: w.tagline, whatsapp: d.startsWith("0") ? "595" + d.slice(1) : d, instagram: ig ? "https://www.instagram.com/" + ig : "",
        delivery: [...w.delivery, ...(w.retiro ? [{ name: "Retiro en persona", price: 0 }] : [])], payments: w.pays, transfer_info: w.pays.includes("Transferencia") ? w.transfer : "",
        legal: { owner: w.owner, ruc: w.ruc, address: w.address, email: w.email, returns: "" } }));
      W = null; location.href = T.adminUrl(s.slug);
    }); });
  }

  // ---------- MIS TIENDAS ----------
  async function mine(user) {
    const list = await X.myStores();
    frame(`<div class="a-head"><h1>Mis tiendas</h1>${list.length < (C.max_stores || 99) || user.studio ? `<a class="btn sm" href="#crear">${icons.plus} Nueva tienda</a>` : ""}</div>
      ${user.studio ? `<a class="btn block" href="#panel">Administrar PixelPy Studio</a>` : ""}
      <div class="more-list">${list.map((s) => `<a href="${esc(T.adminUrl(s.slug))}"><span>${esc(s.name)}<small>${esc(T.pretty(s.slug))}</small></span><i class="st ${s.published || s.state !== "prueba" ? STATE[s.state][1] : ""}">${s.published || s.state !== "prueba" ? STATE[s.state][0] : "Sin publicar"}</i>${icons.right}</a>`).join("") || `<p class="pad muted">Todavía no tenés tiendas.</p>`}</div>`, true);
    q("#px-nav").innerHTML = `<button class="link" id="px-out">Salir</button>`;
    q("#px-out").addEventListener("click", async () => { await X.logout(); W = null; go("entrar"); });
  }

  // ---------- ADMINISTRACIÓN DE STUDIO ----------
  let O, pf = "todas", pq = "", ptab = "tiendas";
  const price = (s) => (s.months_paid < s.months_initial ? s.price_initial : s.price_normal);
  const due = (s) => s.paid_until || s.trial_ends;
  const daysLate = (s) => Math.round((new Date(s.today) - new Date(due(s))) / 864e5);
  const dueText = (s) => { const n = daysLate(s), own = String(s.paid_until || "").startsWith("2099"); return own ? "Sin vencimiento" : !s.paid_until && C.phase === "alfa" ? (n > 0 ? "Prueba cumplida" : `Prueba hasta el ${dmy(s.trial_ends)}`) : n === 0 ? "Vence hoy" : n < 0 ? `Vence en ${-n} ${n === -1 ? "día" : "días"}` : `Venció hace ${n} ${n === 1 ? "día" : "días"}`; };
  const addMonths = (d, k) => { const [y, m, a] = d.split("-").map(Number), last = new Date(y, m - 1 + k + 1, 0).getDate(), x = new Date(y, m - 1 + k, Math.min(a, last)); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  const waClient = (s, t) => { const n = String(s.whatsapp || "").replace(/\D/g, ""); return n ? `https://wa.me/${n}?text=${encodeURIComponent(t)}` : ""; };
  async function panel() {
    O = await X.overview(); C = Object.assign({}, C, O.config.data);
    root.className = "px px-form";
    document.body.classList.add("admin-mode");
    root.innerHTML = `<header class="px-top wrap">${brand}<nav><a href="#mis-tiendas">Mis tiendas</a><button class="link" id="px-out">Salir</button></nav></header><main class="wrap px-admin" id="px-adm"></main>`;
    q("#px-out").addEventListener("click", async () => { await X.logout(); go("entrar"); });
    drawPanel();
  }
  function drawPanel() {
    const L = O.stores, is = (...x) => L.filter((s) => x.includes(s.state));
    const paying = is("al_dia", "atrasada", "bloqueada"), late = is("atrasada", "bloqueada"), income = paying.reduce((a, s) => a + price(s), 0);
    const F = { todas: () => true, prueba: (s) => s.state === "prueba", al_dia: (s) => s.state === "al_dia", atrasadas: (s) => late.includes(s), sin: (s) => ["prueba_vencida", "pausada", "cerrada"].includes(s.state) };
    const list = L.filter((s) => F[pf](s) && (!pq || (s.name + " " + s.slug + " " + s.email).toLowerCase().includes(pq))).sort((a, b) => (late.includes(b) - late.includes(a)) || (due(a) < due(b) ? -1 : 1));
    const u = O.usage, bar = (n, v, max, unit) => `<div class="use"><div class="row"><span class="grow">${n}</span><b>${v} de ${max} ${unit}</b></div><div class="bar"><i style="width:${Math.min(100, (v / max) * 100)}%"></i></div></div>`;
    const mb = (b) => Math.round((Number(b) || 0) / 1048576);
    q("#px-adm").innerHTML = `<div class="pg-head"><h1>PixelPy Studio</h1><div class="seg"><button data-pt="tiendas" class="${ptab === "tiendas" ? "on" : ""}">Tiendas</button><button data-pt="ajustes" class="${ptab === "ajustes" ? "on" : ""}">Ajustes</button></div></div>
      ${!O.config.data.legal_owner ? `<div class="notice"><span>Faltan tus datos de responsable. Se muestran en las condiciones que aceptan los clientes.</span><button class="btn sm" data-pt="ajustes">Completar</button></div>` : ""}
      ${ptab === "ajustes" ? "" : `<div class="kpis4"><div class="kpi2"><span>Ingreso por mes</span><b>${money(income)}</b><small>de ${paying.filter((s) => price(s)).length} tiendas que pagan</small></div><div class="kpi2"><span>En prueba</span><b>${is("prueba").length}</b></div>
        <div class="kpi2"><span>Atrasadas</span><b>${late.length}</b><small>${late.length ? money(late.reduce((a, s) => a + price(s), 0)) + " por cobrar" : ""}</small></div><div class="kpi2"><span>Sin servicio</span><b>${L.filter(F.sin).length}</b><small>prueba vencida, en pausa o cerradas</small></div></div>
      ${u ? `<section class="card2"><div class="card2-h"><h3>Uso del plan gratuito de Supabase</h3></div>${bar("Base de datos", mb(u.db), 500, "MB")}${bar("Fotos", mb(u.photos), 1024, "MB")}<p class="muted small">Cerca del límite, pasá al plan pago. El tráfico se mira en Supabase, en Usage.</p></section>` : ""}
      <div class="tabs-line">${[["todas", "Todas"], ["prueba", "En prueba"], ["al_dia", "Al día"], ["atrasadas", "Atrasadas"], ["sin", "Sin servicio"]].map(([k, n]) => `<button data-pf="${k}" class="${pf === k ? "on" : ""}">${n} <small>${L.filter(F[k]).length}</small></button>`).join("")}</div>
      <div class="card2 flush"><div class="tbl-tools"><div class="search-box sm grow">${icons.search}<input id="pq" type="search" placeholder="Buscar por tienda o correo" value="${esc(pq)}"></div></div>
        <div class="stores">${list.map((s) => `<button data-s="${esc(s.id)}"><span class="grow"><b>${esc(s.name)}</b><small>${esc(s.email || "")}</small></span><span class="s-use">${s.products || 0} ${s.products === 1 ? "producto" : "productos"}<small>${s.orders || 0} ${s.orders === 1 ? "pedido" : "pedidos"}</small></span><span class="s-due">${dueText(s)}<small>${!price(s) ? "Sin costo" : !s.paid_until && C.phase === "alfa" ? "Piloto gratis" : money(price(s)) + " por mes"}</small></span><i class="st ${STATE[s.state][1]}">${STATE[s.state][0]}</i></button>`).join("") || `<p class="muted pad">No hay tiendas con este filtro.</p>`}</div></div>
      ${demo ? `<p class="muted small">Demo: las tiendas de esta lista son de ejemplo, salvo las que crees vos.</p>` : ""}`}`;
    if (ptab === "ajustes") settings();
    qa("[data-pt]").forEach((b) => b.addEventListener("click", () => { ptab = b.dataset.pt; drawPanel(); }));
    qa("[data-pf]").forEach((b) => b.addEventListener("click", () => { pf = b.dataset.pf; drawPanel(); }));
    qa("[data-s]").forEach((b) => b.addEventListener("click", () => openStore(b.dataset.s)));
    const i = q("#pq"); if (i) i.addEventListener("input", () => { pq = i.value.toLowerCase(); const p = i.selectionStart; drawPanel(); const k = q("#pq"); k.focus(); k.setSelectionRange(p, p); });
  }
  async function openStore(id) {
    const s = O.stores.find((x) => x.id === id), pays = await X.payments(id).catch(() => []);
    const base0 = !s.paid_until && s.trial_ends < s.today ? s.today : due(s);
    const owed = (k) => { let t = 0; for (let i = 0; i < k; i++) t += s.months_paid + i < s.months_initial ? s.price_initial : s.price_normal; return t; };
    const remind = waClient(s, `Hola! Te escribo de PixelPy Studio por tu tienda ${s.name}. ${C.phase === "alfa" && !s.paid_until ? "" : s.state === "prueba" ? `Tu prueba termina el ${dmy(s.trial_ends)}. ` : s.state === "al_dia" ? `Tu plan vence el ${dmy(s.paid_until)}. ` : `Tu plan venció el ${dmy(due(s))}. `}${C.phase === "alfa" && !s.paid_until ? "¿Cómo te está yendo con la tienda?" : `El mes es de ${C.currency} ${num(price(s))}.`}`);
    const m = modal(`<div class="drawer"><div class="dr-head"><div class="grow"><h2>${esc(s.name)}</h2><span class="muted small">${esc(T.pretty(s.slug))}</span></div><span class="st ${STATE[s.state][1]}">${STATE[s.state][0]}</span><button class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
      <div class="dr-body"><div class="row wrap-row"><a class="btn ghost sm" href="${esc(s.open ? T.storeUrl(s) : T.previewUrl(s.slug))}">Ver tienda</a><a class="btn ghost sm" href="${esc(T.adminUrl(s.slug))}">Entrar a su panel</a>${remind ? `<a class="btn wa-btn sm" target="_blank" rel="noopener" href="${esc(remind)}">${icons.wa} Avisarle</a>` : ""}</div>
        <div class="kv"><span>Correo</span><b>${esc(s.email || "")}</b><span>Alta</span><b>${dmy(s.created_at)}</b><span>${s.paid_until ? "Pago hasta" : "Prueba hasta"}</span><b>${dmy(due(s))} (${dueText(s).toLowerCase()})</b><span>Publicada</span><b>${s.published ? "Sí" : "No"}</b></div>
        <form class="form" id="pay"><h4>Registrar un pago</h4><div class="two"><label>Meses<input id="py-m" type="number" min="1" max="24" value="1" required></label><label>Monto (${esc(C.currency)})<input id="py-a" type="number" min="0" required></label></div>
          <label>Queda pago hasta<input id="py-u" type="date" required></label><button class="btn">Registrar pago</button></form>
        ${pays.length ? `<h4>Pagos anteriores</h4><table class="tbl2"><tbody>${pays.map((p) => `<tr><td>${dmy(p.created_at)}</td><td>${p.months} ${p.months === 1 ? "mes" : "meses"}, hasta ${dmy(p.until)}</td><td class="r"><b>${money(p.amount)}</b></td></tr>`).join("")}</tbody></table>` : ""}
        <form class="form" id="sd"><h4>Datos y precio</h4>${s.paid_until ? "" : `<label>Prueba gratis hasta<input id="sd-t" type="date" value="${esc(s.trial_ends)}" required></label>`}
          <div class="two"><label>Precio inicial<input id="sd-pi" type="number" min="0" value="${esc(s.price_initial)}"></label><label>Meses a ese precio<input id="sd-mi" type="number" min="0" value="${esc(s.months_initial)}"></label></div>
          <label>Precio normal<input id="sd-pn" type="number" min="0" value="${esc(s.price_normal)}"></label><label>Dominio propio (ya conectado en el hosting)<input id="sd-d" value="${esc(s.domain || "")}" placeholder="sutienda.com.py"></label>
          <label>Nota interna<textarea id="sd-n" rows="2">${esc(s.note || "")}</textarea></label><button class="btn ghost">Guardar</button></form>
        <button class="btn ${s.status === "activa" ? "danger ghost" : ""}" id="s-pause">${s.status === "activa" ? "Pausar esta tienda" : "Reactivar esta tienda"}</button></div></div>`, { side: true });
    const upd = () => { const k = Math.max(1, Number(m.q("#py-m").value) || 1); m.q("#py-a").value = owed(k); m.q("#py-u").value = addMonths(base0, k); };
    m.q("#py-m").addEventListener("input", upd); if (!String(s.paid_until || "").startsWith("2099")) upd();
    const save = async (fn, msg) => { try { const r = await fn(); Object.assign(s, r); toast(msg); m.close(); drawPanel(); } catch (e) { toast(e.message, true); } };
    m.q("#pay").addEventListener("submit", (e) => { e.preventDefault(); e.target.querySelector("button").disabled = true; save(() => X.registerPayment(id, { months: Number(m.q("#py-m").value), amount: Number(m.q("#py-a").value), until: m.q("#py-u").value }), "Pago registrado"); });
    m.q("#sd").addEventListener("submit", (e) => { e.preventDefault(); const p = { price_initial: Number(m.q("#sd-pi").value) || 0, months_initial: Number(m.q("#sd-mi").value) || 0, price_normal: Number(m.q("#sd-pn").value) || 0, domain: m.q("#sd-d").value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""), note: m.q("#sd-n").value }; if (m.q("#sd-t")) p.trial_ends = m.q("#sd-t").value; save(async () => Object.assign(await X.updateStore(id, p), { note: p.note }), "Cambios guardados"); });
    m.q("#s-pause").addEventListener("click", async () => { const off = s.status === "activa"; if (off && !(await confirmDialog(`¿Pausar ${s.name}? Sus clientes no van a poder verla.`, "Pausar"))) return; save(() => X.updateStore(id, { status: off ? "pausada" : "activa" }), off ? "Tienda en pausa" : "Tienda reactivada"); });
  }
  function settings() {
    const d = O.config.data, n = (id, l, k) => `<label>${l}<input id="${id}" type="number" min="0" value="${esc(d[k] ?? 0)}"></label>`, t = (id, l, k, x = "") => `<label>${l}<input id="${id}" value="${esc(d[k] || "")}" ${x}></label>`;
    q("#px-adm").insertAdjacentHTML("beforeend", `<form class="form settings" id="cf">
      <fieldset><legend>Fase del servicio</legend><label>Fase<select id="c-phase"><option value="alfa"${d.phase === "alfa" ? " selected" : ""}>Alfa: piloto gratis, no se cobra</option><option value="beta"${d.phase === "alfa" ? "" : " selected"}>Beta: se cobra al terminar la prueba</option></select></label><p class="muted small">Al pasar a beta, las tiendas con la prueba cumplida tienen ${esc(d.notice_days)} días más antes de ocultarse. Avisales vos: el sistema no les escribe.</p></fieldset>
      <fieldset><legend>Registro</legend><label class="check"><input type="checkbox" id="c-open"${d.signup_open ? " checked" : ""}> Cualquiera puede crear su tienda</label>
        <div class="two">${n("c-trial", "Días de prueba gratis", "trial_days")}${n("c-stores", "Tiendas por cuenta", "max_stores")}</div>${n("c-prod", "Productos por tienda (0 = sin límite)", "max_products")}</fieldset>
      <fieldset><legend>Precio para tiendas nuevas</legend><div class="two">${n("c-pi", "Precio inicial (Gs.)", "price_initial")}${n("c-mi", "Meses a ese precio", "months_initial")}</div>${n("c-pn", "Precio normal (Gs.)", "price_normal")}<p class="muted small">Las tiendas que ya existen conservan su precio. Se cambia en cada una.</p></fieldset>
      <fieldset><legend>Si se atrasan con el pago</legend><div class="two">${n("c-lock", "Días para bloquear cambios (0 = nunca)", "lock_days")}${n("c-close", "Días para cerrar la tienda (0 = nunca)", "close_days")}</div><p class="muted small">Con cambios bloqueados siguen recibiendo y atendiendo pedidos.</p></fieldset>
      <fieldset><legend>Cómo te pagan y te escriben</legend>${t("c-wa", "WhatsApp de PixelPy Studio (con código de país)", "whatsapp", 'inputmode="tel" placeholder="595981555000"')}<label>Datos para transferir (los ven solo los dueños de tiendas)<textarea id="c-bill" rows="4">${esc(O.config.billing || "")}</textarea></label></fieldset>
      <fieldset><legend>Responsable del servicio</legend><div class="two">${t("c-lo", "Nombre o razón social", "legal_owner")}${t("c-lr", "RUC", "legal_ruc")}</div><div class="two">${t("c-la", "Domicilio", "legal_address")}${t("c-le", "Correo", "legal_email", 'type="email"')}</div></fieldset>
      <button class="btn">Guardar ajustes</button></form>`);
    q("#cf").addEventListener("submit", (e) => { e.preventDefault(); busy(e.target, async () => {
      const v = (id) => q(id).value.trim(), k = (id) => Math.max(0, Math.round(Number(v(id)) || 0));
      const data = { phase: q("#c-phase").value, signup_open: q("#c-open").checked, trial_days: k("#c-trial"), max_stores: k("#c-stores"), max_products: k("#c-prod"), price_initial: k("#c-pi"), months_initial: k("#c-mi"), price_normal: k("#c-pn"), lock_days: k("#c-lock"), close_days: k("#c-close"), whatsapp: v("#c-wa").replace(/\D/g, ""), legal_owner: v("#c-lo"), legal_ruc: v("#c-lr"), legal_address: v("#c-la"), legal_email: v("#c-le") };
      await X.saveConfig(data, v("#c-bill")); toast("Ajustes guardados"); await panel();
    }); });
  }

  window.Studio = {
    STATE,
    async mount(el, view, opt = {}) {
      root = el;
      window.UI.applyTheme({});
      C = await X.config();
      const title = { registro: "Creá tu cuenta", entrar: "Entrar", crear: "Creá tu tienda", panel: "Administración", "mis-tiendas": "Mis tiendas", condiciones: "Condiciones" }[view];
      document.title = (title ? title + " · " : "") + "PixelPy Studio";
      if (view === "registro") return register();
      if (view === "condiciones") return terms();
      if (view === "entrar" || view === "admin") return login(opt);
      if (view === "sin-acceso") return frame(`<h1>Esta cuenta no maneja esa tienda</h1><p>Entrá con la cuenta que la creó.</p><div class="row wrap-row"><a class="btn" href="#mis-tiendas">Ver mis tiendas</a><button class="btn ghost" id="px-sw">Usar otra cuenta</button></div>`), q("#px-sw").addEventListener("click", async () => { await X.logout(); go("entrar"); });
      if (["crear", "mis-tiendas", "panel", "clave"].includes(view)) {
        const user = await X.session();
        if (!user) return go("entrar");
        if (view === "clave") return newPass();
        if (view === "crear") return wizard(user);
        if (view === "panel" && user.studio) return panel();
        return mine(user);
      }
      landing();
      if (view === "precio") q("#precio").scrollIntoView();
    }
  };
})();
