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

  const L = (o) => `<svg class="lic" viewBox="-2 -2 52 52" width="20" height="20" fill="none" aria-hidden="true"><g transform="translate(3.5 3.5)">${(o.s || []).map((d) => `<path class="lic-s" d="${d}"/>`).join("")}${(o.ss || []).map((d) => `<path class="lic-ss" d="${d}"/>`).join("")}</g>${o.l.map((x) => `<path stroke="currentColor" stroke-width="${Array.isArray(x) ? x[1] : 2}" d="${Array.isArray(x) ? x[0] : x}"/>`).join("")}${(o.a || []).map((d) => `<path class="lic-a" d="${d}"/>`).join("")}</svg>`;
  icons.pxStore = L({ s: ["M9 16H39L42 43H6Z"], ss: ["M16 16V13a8 8 0 0 1 16 0V16"], l: ["M9 16H39L42 43H6Z", "M16 16V13a8 8 0 0 1 16 0V16"], a: ["M15 25H33a9 9 0 0 1-18 0Z"] });
  icons.pxChat = L({ s: ["M10 6H38a6 6 0 0 1 6 6V28a6 6 0 0 1-6 6H22L11 43V34H10a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6Z"], l: ["M10 6H38a6 6 0 0 1 6 6V28a6 6 0 0 1-6 6H22L11 43V34H10a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6Z", ["M13 16H35", 2.6], ["M13 24.5H25", 2.6]] });
  icons.pxPanel = L({ s: ["M5 27h9.5v16h-9.5z", "M19.25 17h9.5v26h-9.5z"], l: ["M5 27h9.5v16h-9.5z", "M19.25 17h9.5v26h-9.5z"], a: ["M33.5 5h9.5v38h-9.5z"] });
  icons.pxCoupon = L({ s: ["M4 10H44V19a5 5 0 0 0 0 10V38H4V29a5 5 0 0 0 0-10Z"], l: ["M4 10H44V19a5 5 0 0 0 0 10V38H4V29a5 5 0 0 0 0-10Z", ["M31 16L17 32", 2.6]], a: ["M13.8 18.5a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0z", "M27.8 29.5a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0z"] });
  icons.pxPay = L({ s: ["M7 9h34a4 4 0 0 1 4 4v22a4 4 0 0 1 -4 4h-34a4 4 0 0 1 -4 -4v-22a4 4 0 0 1 4 -4z"], l: ["M7 9h34a4 4 0 0 1 4 4v22a4 4 0 0 1 -4 4h-34a4 4 0 0 1 -4 -4v-22a4 4 0 0 1 4 -4z", ["M10 31H18", 2.6]], a: ["M3 16h42v6.5h-42z"] });
  icons.pxDelivery = L({ s: ["M4 10h21a2 2 0 0 1 2 2v20a2 2 0 0 1 -2 2h-21a2 2 0 0 1 -2 -2v-20a2 2 0 0 1 2 -2z", "M30 17H38L46 26V34H30Z"], l: ["M4 10h21a2 2 0 0 1 2 2v20a2 2 0 0 1 -2 2h-21a2 2 0 0 1 -2 -2v-20a2 2 0 0 1 2 -2z", "M30 17H38L46 26V34H30Z"], a: ["M8 37a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z", "M32 37a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z"] });
  icons.tag = icons.pxCoupon;
  icons.sun = I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');
  icons.moon = I('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>');
  icons.share = I('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>');

  // Tema: blanco (claro) o negro (oscuro). Se recuerda en el navegador; si no hay elección, sigue al sistema.
  let themeS = null;
  const getTheme = () => { try { const t = localStorage.getItem("tienda_theme"); if (t === "light" || t === "dark") return t; } catch (e) {} return matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; };
  // Color de texto que se lee sobre un fondo (contraste WCAG).
  const lum = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return 0; const c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const inkOn = (h) => (lum(h) > 0.32 ? "#111111" : "#ffffff");
  const mix = (h, to, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, "0")).join("");
  // De un solo color elegido salen el del modo claro y el del modo oscuro, legibles sobre su fondo.
  function brandColors(hex) {
    let l = hex, d = hex;
    for (let i = 0; i < 12 && lum(l) > 0.4; i++) l = mix(l, 0, 0.12);
    for (let i = 0; i < 12 && lum(d) < 0.3; i++) d = mix(d, 255, 0.15);
    return { accent_light: l, accent: d };
  }
  function applyTheme(S) {
    if (S) themeS = S;
    const t = getTheme(), s = themeS || {}, st = document.documentElement.style;
    const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v : d);
    const light = hex(s.accent_light, "#312682"), dark = hex(s.accent, "#FEED00"), acc = t === "light" ? light : dark;
    document.documentElement.dataset.theme = t;
    st.setProperty("--accent", acc); st.setProperty("--on-accent", inkOn(acc));
    st.setProperty("--brand", light); st.setProperty("--on-brand", inkOn(light));
    st.setProperty("--hl", dark); st.setProperty("--on-hl", inkOn(dark));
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

  window.UI = { brandColors, inkOn, esc, num, safeUrl, icons, modal, confirmDialog, toast, applyTheme, toggleTheme, themeBtn, logoImgs };
})();
