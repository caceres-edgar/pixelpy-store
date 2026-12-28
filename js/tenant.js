// Direcciones: decide si se está viendo Studio o una tienda, y arma los links de cada una.
//  * Con dominio propio (STUDIO_DOMAIN): cada tienda abre en nombre.midominio o en su dominio.
//  * Con STORE_PATHS: midireccion/nombre (Cloudflare Pages).
//  * Sin nada de eso: midireccion/#t-nombre (sirve en cualquier hosting y en la demo).
// El panel y Studio viven siempre en la dirección principal, nunca en la de una tienda.
(function () {
  const cfg = window.TIENDA_CONFIG || {};
  const D = String(cfg.STUDIO_DOMAIN || "").toLowerCase();
  const host = location.hostname.toLowerCase();
  const onStudio = !D || host === D || host === "www." + D || !host.includes(".") || /\.(pages|workers)\.dev$/.test(host);
  const root = location.href.split("#")[0].split("?")[0].replace(/[^/]*$/, "");
  const base = D && !onStudio ? `https://${D}/` : root;

  function parse() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!onStudio) return { ref: host.endsWith("." + D) ? host.slice(0, -D.length - 1) : host, view: h === "admin" ? "admin" : "store", product: h.startsWith("producto-") ? h.slice(9) : "" };
    if (h.startsWith("t-")) {
      const [ref, ...rest] = h.slice(2).split("--"), r = rest.join("--");
      return { ref, view: r === "admin" ? "admin" : "store", product: r.startsWith("p-") ? r.slice(2) : "" };
    }
    const path = cfg.STORE_PATHS ? location.pathname.split("/").pop() : "";
    if (path && path !== "index.html") return { ref: path.toLowerCase(), view: h === "admin" ? "admin" : "store", product: h.startsWith("producto-") ? h.slice(9) : "" };
    return { ref: "", view: h };
  }

  const adminUrl = (slug) => `${base}#t-${slug}--admin`;
  const previewUrl = (slug, p) => `${base}#t-${slug}${p ? "--p-" + p : ""}`;
  function storeUrl(s, { o = "", p = "" } = {}) {
    const q = o ? "?o=" + o : "";
    if (s.domain || D) return `https://${s.domain || s.slug + "." + D}/${q}${p ? "#producto-" + p : ""}`;
    if (cfg.STORE_PATHS) return `${base}${s.slug}${q}${p ? "#producto-" + p : ""}`;
    return `${base}${q}#t-${s.slug}${p ? "--p-" + p : ""}`;
  }
  // Lo que se muestra al elegir la dirección en el registro.
  const pretty = (slug) => storeUrl({ slug }).replace(/^https?:\/\//, "");
  const slugify = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30).replace(/-+$/, "");

  window.Tenant = { parse, base, adminUrl, previewUrl, storeUrl, pretty, slugify };
})();
