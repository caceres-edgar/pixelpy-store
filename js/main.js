(function () {
  let mode = null;
  async function route() {
    const next = location.hash === "#admin" ? "admin" : "store";
    if (next === mode && next === "store") { window.Store.onHash(); return; }
    mode = next;
    const old = document.getElementById("app");
    const el = document.createElement("div");
    el.id = "app";
    old.replaceWith(el);
    document.getElementById("modal-root").innerHTML = "";
    document.body.classList.remove("noscroll", "admin-mode", "has-cart");
    try {
      if (next === "admin") await window.Admin.mount(el);
      else await window.Store.mount(el);
    } catch (e) {
      el.innerHTML = '<p class="pad muted">No se pudo cargar la tienda. Revisá la conexión e intentá de nuevo.</p>';
      console.error(e);
    }
    window.scrollTo(0, 0);
  }
  addEventListener("hashchange", route);
  route();
})();
