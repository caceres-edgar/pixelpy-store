// Importar/exportar Excel, precios en masa e historial con deshacer
(function () {
  const { esc, num, icons, modal, confirmDialog, toast } = window.UI;
  const DB = window.DB;
  const XLSX_URL = "js/vendor/xlsx.full.min.js";
  const COLS = ["sku", "nombre", "descripcion", "precio", "precio_oferta", "categorias", "stock", "destacado", "visible", "fotos"];
  const HEAD = { sku: "SKU", nombre: "Nombre", descripcion: "Descripción", precio: "Precio", precio_oferta: "Precio oferta", categorias: "Categorías", stock: "Stock", destacado: "Destacado", visible: "Visible", fotos: "Fotos" };

  let xlsxP;
  const loadXLSX = () => xlsxP || (xlsxP = new Promise((res, rej) => {
    if (window.XLSX) return res(window.XLSX);
    const s = document.createElement("script");
    s.src = XLSX_URL; s.onload = () => res(window.XLSX); s.onerror = () => { xlsxP = null; rej(new Error("No se pudo cargar el lector de Excel")); };
    document.head.appendChild(s);
  }));

  const norm = (h) => String(h || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const toNum = (v) => { if (v === "" || v === null || v === undefined) return null; if (typeof v === "number") return Math.round(v); const d = String(v).replace(/[^\d]/g, ""); return d ? Number(d) : NaN; };
  const yes = (v) => /^(si|sí|s|1|true|x|yes)$/i.test(String(v).trim());
  const priceOf = (p) => window.Shop.finalPrice(p);
  const snapshot = (p) => JSON.parse(JSON.stringify(p));

  function rowsFromCatalog(ctx) {
    return ctx.prods.map((p) => ({
      [HEAD.sku]: p.sku || "", [HEAD.nombre]: p.name, [HEAD.descripcion]: p.description || "", [HEAD.precio]: p.price, [HEAD.precio_oferta]: p.sale_price || "",
      [HEAD.categorias]: (p.category_ids || []).map((id) => (ctx.cats.find((c) => c.id === id) || {}).name).filter(Boolean).join(", "),
      [HEAD.stock]: p.stock === null || p.stock === undefined ? "" : p.stock, [HEAD.destacado]: p.featured ? "si" : "no", [HEAD.visible]: p.active !== false ? "si" : "no",
      [HEAD.fotos]: (p.images || []).filter((u) => /^https?:/i.test(u)).join(" ")
    }));
  }

  async function writeBook(rows, name, header) {
    try {
      const X = await loadXLSX();
      const ws = X.utils.json_to_sheet(rows, header === false ? {} : { header: COLS.map((c) => HEAD[c]) });
      if (header !== false) ws["!cols"] = [{ wch: 10 }, { wch: 40 }, { wch: 50 }, { wch: 12 }, { wch: 12 }, { wch: 24 }, { wch: 8 }, { wch: 10 }, { wch: 8 }, { wch: 40 }];
      const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, "Productos");
      X.writeFile(wb, name);
      toast("Archivo descargado");
    } catch (e) { toast("No se pudo descargar: " + e.message, true); }
  }

  async function exportCatalog(ctx) { await writeBook(rowsFromCatalog(ctx), "catalogo-" + new Date().toLocaleDateString("es-PY").replace(/\//g, "-") + ".xlsx"); }
  async function downloadTemplate(ctx) {
    const ex = rowsFromCatalog({ ...ctx, prods: ctx.prods.slice(0, 2) });
    await writeBook(ex.length ? ex : [{ [HEAD.sku]: "PX-100", [HEAD.nombre]: "Producto de ejemplo", [HEAD.precio]: 100000, [HEAD.visible]: "si" }], "plantilla-productos.xlsx");
  }

  // ---------- IMPORTAR ----------
  const FIELDS = [["sku", "SKU / código"], ["nombre", "Nombre"], ["descripcion", "Descripción"], ["precio", "Precio"], ["precio_oferta", "Precio de oferta"], ["categorias", "Categorías"], ["stock", "Stock"], ["destacado", "Destacado (si/no)"], ["visible", "Visible (si/no)"], ["fotos", "Fotos (links)"]];
  const SYN = {
    sku: ["sku", "codigo", "cod", "code", "codigo_producto", "id_producto", "referencia", "ref"],
    nombre: ["nombre", "producto", "name", "titulo", "articulo", "nombre_producto"],
    descripcion: ["descripcion", "description", "detalle", "detalles"],
    precio: ["precio", "price", "precio_venta", "pvp", "precio_normal", "precio_lista"],
    precio_oferta: ["precio_oferta", "oferta", "precio_promo", "promo", "precio_con_descuento", "sale_price"],
    categorias: ["categorias", "categoria", "category", "categories", "rubro", "linea"],
    stock: ["stock", "cantidad", "existencia", "inventario", "qty", "unidades"],
    destacado: ["destacado", "featured", "destacar"],
    visible: ["visible", "activo", "active", "publicado", "estado"],
    fotos: ["fotos", "foto", "imagen", "imagenes", "image", "images", "url_imagen"]
  };
  const guess = (h) => { const n = norm(h); return (Object.entries(SYN).find(([, l]) => l.includes(n)) || [""])[0]; };

  function analyze(ctx, rows, opts) {
    const bySku = new Map(ctx.prods.filter((p) => p.sku).map((p) => [String(p.sku).trim().toUpperCase(), p]));
    const catByName = new Map(ctx.cats.map((c) => [norm(c.name), c]));
    const seen = new Set(); const newCats = new Map();
    const out = rows.map((o, i) => {
      const sku = String(o.sku ?? "").trim().toUpperCase();
      const errs = [];
      if (!sku) errs.push("Falta el SKU");
      if (sku && seen.has(sku)) errs.push("SKU repetido en el archivo");
      seen.add(sku);
      const ex = bySku.get(sku);
      const price = toNum(o.precio), sale = toNum(o.precio_oferta), stock = toNum(o.stock);
      if (!ex && !String(o.nombre || "").trim()) errs.push("Falta el nombre");
      if (!ex && price === null && !opts.onlyUpdate) errs.push("Falta el precio");
      if (Number.isNaN(price)) errs.push("Precio no válido");
      if (Number.isNaN(sale)) errs.push("Precio de oferta no válido");
      if (Number.isNaN(stock)) errs.push("Stock no válido");
      const finalPrice = price ?? (ex && ex.price);
      if (sale && finalPrice && sale >= finalPrice) errs.push("La oferta debe ser menor al precio");
      if (!ex && opts.onlyUpdate && sku) errs.push("SKU no encontrado (solo actualizar)");
      let catIds;
      if (String(o.categorias || "").trim()) {
        catIds = [];
        String(o.categorias).split(/[,;|]/).map((x) => x.trim()).filter(Boolean).forEach((n) => {
          const c = catByName.get(norm(n));
          if (c) catIds.push(c.id);
          else if (opts.createCats) { newCats.set(norm(n), n); catIds.push("new:" + norm(n)); }
          else errs.push(`No existe la categoría "${n}"`);
        });
      }
      const patch = {};
      if (String(o.nombre || "").trim()) patch.name = String(o.nombre).trim();
      if (String(o.descripcion || "").trim()) patch.description = String(o.descripcion);
      if (price !== null && !Number.isNaN(price)) patch.price = price;
      if (o.precio_oferta !== undefined && String(o.precio_oferta).trim() !== "" && !Number.isNaN(sale)) patch.sale_price = sale || null;
      if (catIds) patch.category_ids = catIds;
      if (stock !== null && !Number.isNaN(stock)) patch.stock = stock;
      if (String(o.destacado ?? "").trim()) patch.featured = yes(o.destacado);
      if (String(o.visible ?? "").trim()) patch.active = yes(o.visible);
      if (String(o.fotos || "").trim()) patch.images = String(o.fotos).split(/[\s,]+/).filter((u) => /^https?:\/\//i.test(u));
      const changes = ex ? Object.keys(patch).filter((k) => JSON.stringify(patch[k]) !== JSON.stringify(ex[k])) : [];
      return { line: i + 2, sku, ex, patch, errs, changes, action: errs.length ? "error" : ex ? (changes.length ? "update" : "same") : "create" };
    });
    return { rows: out, newCats };
  }

  function openImport(ctx) {
    const m = modal(`<div class="pad">
      <div class="a-head"><h2>Importar productos desde Excel</h2><button class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
      <div class="wizard" id="wz"><span class="on">1. Archivo</span><span>2. Columnas</span><span>3. Revisión</span></div>
      <div id="imp-body">
        <label class="drop">${icons.plus}<br><b>Elegí tu archivo .xlsx, .xls o .csv</b><br><span class="small">o arrastralo acá</span><input type="file" id="imp-file" accept=".xlsx,.xls,.csv" hidden></label>
        <div class="imp-help">
          <div><b>¿Cómo funciona?</b><p class="muted small">El SKU identifica cada producto: si ya existe se actualiza, si es nuevo se crea. Las celdas vacías no borran datos. Podés usar tu propio Excel: en el paso 2 elegís qué columna es cada dato.</p></div>
          <div><b>¿No tenés un archivo?</b><p class="muted small">Bajá la plantilla con tus productos actuales y editala.</p><button class="btn ghost sm" id="imp-tpl">Descargar plantilla</button></div>
        </div>
      </div></div>`, { wide: true });
    const step = (n) => m.qa("#wz span").forEach((s, i) => s.classList.toggle("on", i <= n - 1));
    m.q("#imp-tpl").addEventListener("click", () => downloadTemplate(ctx));
    const handle = async (file) => {
      if (!file) return;
      try {
        const X = await loadXLSX();
        const wb = X.read(await file.arrayBuffer(), { type: "array" });
        const sheetName = wb.SheetNames[0];
        const raw = X.utils.sheet_to_json(wb.Sheets[sheetName], { defval: "" });
        if (!raw.length) return toast("El archivo no tiene filas", true);
        step(2); mapping(ctx, m, raw, file.name, wb.SheetNames.length > 1 ? sheetName : "", step);
      } catch (e) { toast("No se pudo leer el archivo: " + e.message, true); }
    };
    m.q("#imp-file").addEventListener("change", (e) => handle(e.target.files[0]));
    const drop = m.q(".drop");
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); handle(e.dataTransfer.files[0]); });
  }

  function mapping(ctx, m, raw, fname, sheet, step) {
    const heads = Object.keys(raw[0]);
    const map = {}; const used = new Set();
    heads.forEach((h) => { const g = guess(h); if (g && !used.has(g)) { map[h] = g; used.add(g); } else map[h] = ""; });
    m.q("#imp-body").innerHTML = `<p class="muted small">${esc(fname)}${sheet ? " · hoja " + esc(sheet) : ""} · ${raw.length} filas. Revisá qué dato tiene cada columna.</p>
      <div class="scroll"><table class="tbl map"><thead><tr><th>Columna del archivo</th><th>Ejemplo</th><th>Corresponde a</th></tr></thead><tbody>
      ${heads.map((h, i) => `<tr><td><b>${esc(h)}</b></td><td class="muted">${esc(String(raw[0][h]).slice(0, 40))}</td><td><select data-map="${i}"><option value="">No importar</option>${FIELDS.map(([k, l]) => `<option value="${k}"${map[h] === k ? " selected" : ""}>${l}</option>`).join("")}</select></td></tr>`).join("")}
      </tbody></table></div>
      <div class="checks" style="margin:14px 0"><label class="check"><input type="checkbox" id="imp-cc" checked> Crear las categorías que no existan</label><label class="check"><input type="checkbox" id="imp-ou"> Solo actualizar productos existentes (no crear nuevos)</label></div>
      <div class="row end"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="imp-next">Revisar importación</button></div>`;
    m.q("#imp-next").addEventListener("click", () => {
      const sel = m.qa("[data-map]").map((s) => s.value);
      if (!sel.includes("sku")) return toast("Elegí qué columna es el SKU / código", true);
      const dup = sel.filter(Boolean).find((v, i, a) => a.indexOf(v) !== i);
      if (dup) return toast("Dos columnas apuntan al mismo dato: " + FIELDS.find((f) => f[0] === dup)[1], true);
      const rows = raw.map((r) => { const o = {}; heads.forEach((h, i) => { if (sel[i]) o[sel[i]] = r[h]; }); return o; });
      const opts = { createCats: m.q("#imp-cc").checked, onlyUpdate: m.q("#imp-ou").checked };
      step(3); preview(ctx, m, analyze(ctx, rows, opts), fname, () => { step(2); mapping(ctx, m, raw, fname, sheet, step); });
    });
  }

  function preview(ctx, m, res, fname, back) {
    const { rows, newCats } = res;
    const cnt = (a) => rows.filter((r) => r.action === a).length;
    const c = { create: cnt("create"), update: cnt("update"), same: cnt("same"), error: cnt("error") };
    const label = { create: "Nuevo", update: "Actualiza", same: "Sin cambios", error: "Error" };
    const FN = { name: "nombre", description: "descripción", price: "precio", sale_price: "oferta", category_ids: "categorías", stock: "stock", featured: "destacado", active: "visible", images: "fotos" };
    let filter = c.error ? "error" : "all";
    const drawRows = () => {
      const list = rows.filter((r) => filter === "all" || r.action === filter);
      m.q("#imp-rows").innerHTML = list.map((r) => `<tr class="${r.action === "error" ? "err" : ""}"><td>${r.line}</td><td>${esc(r.sku)}</td><td>${esc(r.patch.name || (r.ex && r.ex.name) || "")}${r.errs.length ? `<br><small>${r.errs.map(esc).join(" · ")}</small>` : r.changes.length ? `<br><small class="muted">Cambia: ${r.changes.map((k) => FN[k] || k).join(", ")}</small>` : ""}</td><td>${r.patch.price !== undefined ? (r.ex && r.ex.price !== r.patch.price ? `<s class="muted">${num(r.ex.price)}</s> ` : "") + num(r.patch.price) : r.ex ? num(r.ex.price) : ""}</td><td><span class="st st-${r.action}">${label[r.action]}</span></td></tr>`).join("") || `<tr><td colspan="5" class="muted">Nada para mostrar.</td></tr>`;
      m.qa("[data-if]").forEach((b) => b.classList.toggle("on", b.dataset.if === filter));
    };
    m.q("#imp-body").innerHTML = `
      <div class="summary four"><div><b>${c.create}</b>nuevos</div><div><b>${c.update}</b>se actualizan</div><div><b>${c.same}</b>sin cambios</div><div class="${c.error ? "bad" : ""}"><b>${c.error}</b>con errores</div></div>
      ${newCats.size ? `<p class="note small">Se van a crear ${newCats.size} categorías nuevas: ${[...newCats.values()].map(esc).join(", ")}</p>` : ""}
      <div class="filters"><button class="chip sm" data-if="all">Todas ${rows.length}</button><button class="chip sm" data-if="create">Nuevos ${c.create}</button><button class="chip sm" data-if="update">Actualizan ${c.update}</button><button class="chip sm" data-if="error">Errores ${c.error}</button></div>
      <div class="scroll imp-scroll"><table class="tbl"><thead><tr><th>Fila</th><th>SKU</th><th>Producto</th><th>Precio</th><th>Resultado</th></tr></thead><tbody id="imp-rows"></tbody></table></div>
      ${c.error ? `<p class="muted small">Las filas con error no se importan. Corregilas en el Excel y volvé a subirlo, o importá solo las válidas.</p>` : ""}
      <div class="row end"><button class="btn ghost" id="imp-back">Volver</button><button class="btn" id="imp-ok"${c.create + c.update ? "" : " disabled"}>Importar ${c.create + c.update} productos</button></div>`;
    m.qa("[data-if]").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.if; drawRows(); }));
    m.q("#imp-back").addEventListener("click", back);
    drawRows();
    m.q("#imp-ok").addEventListener("click", async () => {
      m.q("#imp-ok").disabled = true;
      try {
        const catMap = {};
        let cpos = ctx.cats.length;
        for (const [k, name] of newCats) { const saved = await DB.saveCategory({ name, image: "", active: true, position: ++cpos }); catMap["new:" + k] = saved.id; }
        const ok = rows.filter((r) => r.action === "create" || r.action === "update");
        ok.forEach((r) => { if (r.patch.category_ids) r.patch.category_ids = r.patch.category_ids.map((id) => catMap[id] || id); });
        let pos = ctx.prods.reduce((a, p) => Math.max(a, p.position || 0), 0);
        const before = ok.filter((r) => r.ex).map((r) => snapshot(r.ex));
        const list = ok.map((r) => r.ex ? { ...r.ex, ...r.patch } : { sku: r.sku, description: "", category_ids: [], images: [], featured: false, active: true, stock: null, sale_price: null, variants: [], position: ++pos, ...r.patch });
        const saved = await DB.saveProducts(list);
        const created = saved.filter((p) => !before.some((b) => b.id === p.id)).map((p) => p.id);
        await DB.addHistory({ type: "import", summary: `Importación de ${fname}: ${c.create} nuevos, ${c.update} actualizados${newCats.size ? ", " + newCats.size + " categorías nuevas" : ""}`, before, created_ids: created });
        toast("Importación lista"); m.close(); ctx.done();
      } catch (e) { m.q("#imp-ok").disabled = false; toast(e.message, true); }
    });
  }

  // ---------- PRECIOS EN MASA ----------
  function openBulk(ctx) {
    const sel = ctx.selected.size;
    const st = { target: sel ? "sel" : "all", cat: ctx.cats[0] ? ctx.cats[0].id : "", action: "adjust", dir: "up", kind: "pct", value: 10, round: 1000, field: "both" };
    const m = modal(`<div class="pad form">
      <div class="a-head"><h2>Cambiar precios en masa</h2><button class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
      <div><span class="lbl">Aplicar a</span><div class="seg" id="b-target"><button data-v="all">Todo el catálogo</button><button data-v="cat">Una categoría</button><button data-v="sel"${sel ? "" : " disabled"}>Seleccionados (${sel})</button></div></div>
      <label id="b-cat-l">Categoría<select id="b-cat">${ctx.cats.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select></label>
      <label>Qué hacer<select id="b-action"><option value="adjust">Subir o bajar el precio</option><option value="offer">Poner oferta (% de descuento)</option><option value="nooffer">Quitar ofertas</option></select></label>
      <div class="two" id="b-adj">
        <label>Dirección<select id="b-dir"><option value="up">Subir</option><option value="down">Bajar</option></select></label>
        <label>Tipo<select id="b-kind"><option value="pct">Porcentaje (%)</option><option value="fix">Monto fijo (Gs.)</option></select></label>
        <label>Valor<input id="b-val" type="number" min="0" step="1" value="10"></label>
        <label>Aplicar sobre<select id="b-field"><option value="both">Precio normal y oferta</option><option value="price">Solo precio normal</option><option value="sale">Solo precio de oferta</option></select></label>
      </div>
      <div class="two" id="b-pct-l"><label>Descuento (%)<input id="b-pct" type="number" min="1" max="90" step="1" value="15"></label><label>Hasta (opcional, con cuenta regresiva)<input id="b-ends" type="date"></label></div>
      <label>Redondeo<select id="b-round"><option value="1000">A miles (Gs. 1.000)</option><option value="500">A Gs. 500</option><option value="1">Sin redondeo</option></select></label>
      <h3>Vista previa</h3><div id="b-prev" class="scroll"></div>
      <div class="row end"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="b-ok">Aplicar cambios</button></div></div>`, { wide: true });
    const rnd = (v) => Math.max(0, Math.round(v / st.round) * st.round);
    const targets = () => ctx.prods.filter((p) => st.target === "all" || (st.target === "cat" && (p.category_ids || []).includes(st.cat)) || (st.target === "sel" && ctx.selected.has(p.id)));
    const calc = (p) => {
      const n = { ...p };
      if (st.action === "nooffer") { n.sale_price = null; n.sale_ends = ""; }
      else if (st.action === "offer") { n.sale_price = rnd(p.price * (1 - st.pct / 100)); n.sale_ends = st.ends || ""; }
      else {
        const f = (v) => { if (!v) return v; const d = st.kind === "pct" ? v * st.value / 100 : st.value; return rnd(st.dir === "up" ? v + d : v - d); };
        if (st.field !== "sale") n.price = f(p.price);
        if (st.field !== "price") n.sale_price = f(p.sale_price) || null;
      }
      if (n.sale_price && n.sale_price >= n.price) n.sale_price = null;
      return n;
    };
    const draw = () => {
      m.qa("#b-target button").forEach((b) => b.classList.toggle("on", b.dataset.v === st.target));
      m.q("#b-cat-l").style.display = st.target === "cat" ? "" : "none";
      m.q("#b-adj").style.display = st.action === "adjust" ? "" : "none";
      m.q("#b-pct-l").style.display = st.action === "offer" ? "" : "none";
      const list = targets();
      m.q("#b-prev").innerHTML = list.length ? `<table class="tbl"><thead><tr><th>Producto</th><th>Precio actual</th><th>Precio nuevo</th></tr></thead><tbody>${list.map((p) => { const n = calc(p); const a = priceOf(p), b = priceOf(n); return `<tr><td>${esc(p.name)}</td><td>${num(a)}${p.sale_price ? ` <small class="muted">(${num(p.price)})</small>` : ""}</td><td class="${b > a ? "up" : b < a ? "downc" : ""}">${num(b)}${n.sale_price ? ` <small class="muted">(${num(n.price)})</small>` : ""}</td></tr>`; }).join("")}</tbody></table><p class="muted small">${list.length} productos. Entre paréntesis, el precio normal cuando hay oferta.</p>` : `<p class="muted">No hay productos para esta selección.</p>`;
      m.q("#b-ok").disabled = !list.length;
    };
    m.q("#b-target").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.disabled) { st.target = b.dataset.v; draw(); } });
    const bindIn = (id, key, f = (v) => v) => m.q(id).addEventListener("input", (e) => { st[key] = f(e.target.value); draw(); });
    bindIn("#b-cat", "cat"); bindIn("#b-action", "action"); bindIn("#b-dir", "dir"); bindIn("#b-kind", "kind"); bindIn("#b-field", "field");
    bindIn("#b-val", "value", Number); bindIn("#b-pct", "pct", Number); bindIn("#b-round", "round", Number); bindIn("#b-ends", "ends");
    st.pct = 15;
    m.q("#b-ok").addEventListener("click", async () => {
      const list = targets();
      const desc = st.action === "nooffer" ? "Quitar ofertas" : st.action === "offer" ? `Oferta de ${st.pct}%${st.ends ? " hasta " + st.ends.split("-").reverse().join("/") : ""}` : `${st.dir === "up" ? "Subir" : "Bajar"} ${st.kind === "pct" ? st.value + "%" : "Gs. " + num(st.value)}`;
      const scope = st.target === "all" ? "todo el catálogo" : st.target === "cat" ? "categoría " + ((ctx.cats.find((c) => c.id === st.cat) || {}).name || "") : list.length + " seleccionados";
      if (!(await confirmDialog(`${desc} en ${scope} (${list.length} productos)?`, "Aplicar"))) return;
      try {
        await DB.saveProducts(list.map(calc));
        await DB.addHistory({ type: "bulk", summary: `${desc} · ${scope} · ${list.length} productos`, before: list.map(snapshot), created_ids: [] });
        toast("Precios actualizados"); m.close(); ctx.selected.clear(); ctx.done();
      } catch (e) { toast(e.message, true); }
    });
    draw();
  }

  // ---------- HISTORIAL ----------
  async function openHistory(ctx) {
    const list = await DB.listHistory();
    const fmt = (d) => new Date(d).toLocaleString("es-PY", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const m = modal(`<div class="pad">
      <div class="a-head"><h2>Historial de cambios</h2><button class="icon-btn" data-close aria-label="Cerrar">${icons.x}</button></div>
      <p class="muted small">Cada importación y cambio de precios en masa queda guardado. Deshacer vuelve los productos a como estaban antes.</p>
      <div class="olist">${list.length ? list.map((h) => `<div class="hrow${h.undone ? " undone" : ""}"><div><b>${esc(h.summary)}</b><small>${fmt(h.created_at)}${h.undone ? " · deshecho" : ""}</small></div>${h.undone ? "" : `<button class="btn ghost sm" data-undo="${esc(h.id)}">Deshacer</button>`}</div>`).join("") : `<p class="muted">Todavía no hay cambios en masa.</p>`}</div></div>`, { wide: true });
    m.qa("[data-undo]").forEach((b) => b.addEventListener("click", async () => {
      const h = list.find((x) => x.id === b.dataset.undo);
      if (!(await confirmDialog(`¿Deshacer "${h.summary}"?`, "Deshacer"))) return;
      try {
        if (h.before && h.before.length) await DB.saveProducts(h.before);
        for (const id of h.created_ids || []) await DB.deleteProduct(id);
        await DB.updateHistory(h.id, { undone: true });
        toast("Cambio deshecho"); m.close(); ctx.done();
      } catch (e) { toast(e.message, true); }
    }));
  }

  window.Bulk = { openImport, exportCatalog, openBulk, openHistory, exportRows: (rows, name) => writeBook(rows, name, false) };
})();
