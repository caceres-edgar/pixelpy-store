// Decide qué se muestra: Studio (página, registro, tus tiendas, administración), una tienda o su panel.
(function () {
  const T = window.Tenant;
  let last = "", turn = 0;
  const screen = () => {
    const el = document.createElement("div");
    el.id = "app";
    document.getElementById("app").replaceWith(el);
    document.getElementById("modal-root").innerHTML = "";
    document.body.className = "";
    return el;
  };
  async function route() {
    const r = T.parse();
    // Dentro de la misma tienda, un link de producto solo lo abre.
    const key = r.ref ? r.ref + "|" + r.view : "studio|" + r.view;
    if (key === last && r.view === "store") { if (r.product) window.Store.openProduct(r.product); return; }
    if (r.ref && r.view === "admin" && T.adminUrl(r.ref) !== location.href.split("?")[0].split("#")[0] + location.hash) { location.replace(T.adminUrl(r.ref)); return; }
    last = key;
    const me = ++turn, el = screen();
    el.innerHTML = '<p class="loading pad">Cargando…</p>';
    try {
      if (!r.ref) await window.Studio.mount(el, r.view);
      else if (r.view === "admin") {
        const user = await window.DB.studio.session();
        const store = user && (await window.DB.openAdmin(r.ref));
        if (me !== turn) return;
        if (!user) await window.Studio.mount(el, "entrar", { next: location.hash });
        else if (!store) await window.Studio.mount(el, "sin-acceso", { ref: r.ref });
        else await window.Admin.mount(el, store);
      } else await window.Store.mount(el, r.ref, r.product);
    } catch (e) {
      console.error(e);
      if (me === turn) el.innerHTML = '<div class="closed"><h1>No se pudo cargar</h1><p>Revisá tu conexión y probá de nuevo.</p><button class="btn" onclick="location.reload()">Reintentar</button></div>';
    }
    if (me === turn) window.scrollTo(0, 0);
  }
  // Vuelta desde un correo (confirmar cuenta o cambiar contraseña): Supabase deja la sesión en la dirección.
  async function start() {
    const v = new URLSearchParams(location.search).get("v"), h = location.hash;
    if (/^#(access_token|error)/.test(h) || v === "crear" || v === "clave") {
      const bad = /error/.test(h.slice(0, 7)), to = v === "clave" || /type=recovery/.test(h) ? "clave" : "crear";
      const user = bad ? null : await window.DB.studio.session().catch(() => null);
      history.replaceState(null, "", T.base + "#" + (user ? to : "entrar"));
      if (!user) window.UI.toast(bad ? "Ese link ya venció. Pedí uno nuevo" : "Entrá con tu correo y contraseña", bad);
    }
    addEventListener("hashchange", route);
    route();
  }
  start();
})();
