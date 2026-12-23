// Utilidades de interfaz compartidas
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Math.round(Number(n) || 0).toLocaleString("es-PY").replace(/,/g, ".");
  const safeUrl = (u) => { const s = String(u || ""); return /^(https?:|data:image\/|blob:|img\/)/i.test(s) ? s : ""; };

  const I = (p) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const icons = {
    search: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    cart: I('<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h9.7a1 1 0 0 0 1-.8L21 7H6"/>'),
    plus: I('<path d="M12 5v14M5 12h14"/>'),
    minus: I('<path d="M5 12h14"/>'),
    x: I('<path d="M18 6 6 18M6 6l12 12"/>'),
    info: I('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    left: I('<path d="m15 18-6-6 6-6"/>'),
    right: I('<path d="m9 18 6-6-6-6"/>'),
    trash: I('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
    edit: I('<path d="M4 20h4L19 9l-4-4L4 16v4Z"/>'),
    up: I('<path d="m18 15-6-6-6 6"/>'),
    down: I('<path d="m6 9 6 6 6-6"/>'),
    tag: I('<path d="M3 12V3h9l9 9-9 9-9-9Z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    copy: I('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
    grid: I('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'),
    wa: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
    ig: I('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>'),
    fb: I('<path d="M15 3h-3a4 4 0 0 0-4 4v3H5v4h3v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h3Z"/>'),
    tt: I('<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3a5 5 0 0 0 5 5"/>')
  };

  function modal(html, { wide = false, side = false, onClose } = {}) {
    const root = document.getElementById("modal-root");
    const el = document.createElement("div");
    el.className = "overlay" + (side ? " side" : "");
    el.innerHTML = `<div class="dialog${wide ? " wide" : ""}" role="dialog" aria-modal="true">${html}</div>`;
    const close = () => { el.remove(); document.removeEventListener("keydown", onKey); if (!root.children.length) document.body.classList.remove("noscroll"); onClose && onClose(); };
    const onKey = (e) => { if (e.key === "Escape" && root.lastElementChild === el) close(); };
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-close]")) close(); });
    document.addEventListener("keydown", onKey);
    root.appendChild(el);
    document.body.classList.add("noscroll");
    const f = el.querySelector("[autofocus]"); if (f) f.focus();
    return { el, close, q: (s) => el.querySelector(s), qa: (s) => [...el.querySelectorAll(s)] };
  }

  function confirmDialog(text, okLabel = "Eliminar") {
    return new Promise((res) => {
      let done = false;
      const m = modal(`<div class="pad"><p class="confirm-text">${esc(text)}</p><div class="row end"><button class="btn ghost" data-close>Cancelar</button><button class="btn danger" id="cf-ok">${esc(okLabel)}</button></div></div>`, { onClose: () => !done && res(false) });
      m.q("#cf-ok").addEventListener("click", () => { done = true; m.close(); res(true); });
    });
  }

  let tt;
  function toast(msg, err) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.className = "show" + (err ? " err" : "");
    clearTimeout(tt);
    tt = setTimeout(() => (t.className = ""), 2600);
  }

  const L = (d, a) => `<svg class="lic" viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path stroke="currentColor" stroke-width="2" d="${d}"/><path class="lic-a" d="${a}"/></svg>`;
  icons.pxStore = L("M4 8h16v13H4zM8 8V3h8v5", "M10 12.5h4v4h-4z");
  icons.pxShop = L("M4.5 3h15L22 9H2zM4 9v12h16V9", "M10 15h4v5h-4z");
  icons.pxChat = L("M3 4h18v13H10l-5 4v-4H3z", "M6.5 9.2h2.6v2.6h-2.6zM10.7 9.2h2.6v2.6h-2.6zM14.9 9.2h2.6v2.6h-2.6z");
  icons.pxPanel = L("M3 3v18h18M8 17.5V13M13 17.5V9M18 17.5V9", "M16.3 4h3.4v3.4h-3.4z");
  icons.pxCoupon = L("M2 5h20v5h-2v4h2v5H2v-5h2v-4H2zM9 15.5l6-7", "M7.5 8h3v3h-3zM13.5 13h3v3h-3z");
  icons.pxPay = L("M2 5h20v14H2zM2 10h20", "M15.5 13h3.5v3h-3.5z");
  icons.pxDelivery = L("M8 17h8.5M14 17V5H2v12h2M14 9h4l4 4v4h-2", "M3.8 15.5h4v4h-4zM16.2 15.5h4v4h-4z");
  icons.tag = icons.pxCoupon;
  icons.sun = I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');
  icons.moon = I('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>');
  icons.share = I('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>');

  // Tema: blanco (claro) o negro (oscuro). Se recuerda en el navegador; si no hay elección, sigue al sistema.
  let themeS = null;
  const getTheme = () => { try { const t = localStorage.getItem("tienda_theme"); if (t === "light" || t === "dark") return t; } catch (e) {} return matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; };
  function applyTheme(S) {
    if (S) themeS = S;
    const t = getTheme(), s = themeS || {};
    document.documentElement.dataset.theme = t;
    document.documentElement.style.setProperty("--accent", t === "light" ? s.accent_light || "#312682" : s.accent || "#FEED00");
    document.querySelectorAll("[data-theme-btn]").forEach((b) => { b.innerHTML = t === "light" ? icons.moon : icons.sun; b.setAttribute("aria-label", t === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"); });
  }
  function toggleTheme() { try { localStorage.setItem("tienda_theme", getTheme() === "light" ? "dark" : "light"); } catch (e) {} applyTheme(); }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-theme-btn]")) toggleTheme(); });
  const themeBtn = (cls = "icon-btn") => `<button class="${cls} theme-btn" data-theme-btn type="button" aria-label="Cambiar tema">${getTheme() === "light" ? icons.moon : icons.sun}</button>`;
  const logoImgs = (S, cls) => {
    const d = safeUrl(S.logo), l = safeUrl(S.logo_light);
    if (d && l && d !== l) return `<img class="${cls} only-dark" src="${esc(d)}" alt="${esc(S.name)}"><img class="${cls} only-light" src="${esc(l)}" alt="${esc(S.name)}">`;
    return d || l ? `<img class="${cls}" src="${esc(d || l)}" alt="${esc(S.name)}">` : "";
  };
  applyTheme();

  window.UI = { esc, num, safeUrl, icons, modal, confirmDialog, toast, applyTheme, toggleTheme, themeBtn, logoImgs };
})();
