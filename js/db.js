// Capa de datos: usa Supabase si está configurado; si no, modo demo con localStorage.
// Trabaja siempre sobre UNA tienda abierta: front(ref) abre la tienda pública y openAdmin(slug) su panel.
(function () {
  const cfg = window.TIENDA_CONFIG || {};
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const orderCode = () => Date.now().toString(36).slice(-5).toUpperCase();
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const bySort = (a, b) => (a.position ?? 0) - (b.position ?? 0);

  function resizeImage(file, max = 900, q = 0.8, png = false) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onerror = rej;
      r.onload = () => {
        const img = new Image();
        img.onerror = rej;
        img.onload = () => {
          const s = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * s);
          c.height = Math.round(img.height * s);
          const x = c.getContext("2d");
          if (!png) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
          x.drawImage(img, 0, 0, c.width, c.height);
          c.toBlob((b) => (b ? res(b) : rej(new Error("no se pudo leer la foto"))), png ? "image/png" : "image/jpeg", q);
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  const blobToDataURL = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });

  const blank = (s) => { const b = clone(window.TIENDA_BLANK); return Object.assign(b, s, { legal: Object.assign(b.legal, (s || {}).legal) }); };
  const localDay = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  // ---------- MODO DEMO ----------
  function LocalDB() {
    const SKEY = "studio_demo_v2";
    let KEY = "", mem = null, sm = null, cur = null;
    const studio = () => {
      if (!sm) { try { sm = JSON.parse(localStorage.getItem(SKEY)); } catch (e) {} }
      return sm || (sm = window.STUDIO_SEED());
    };
    const saveStudio = () => { try { localStorage.setItem(SKEY, JSON.stringify(sm)); } catch (e) { console.warn("No se pudo guardar", e); } };
    // Misma regla que store_state() en schema.sql
    const stateOf = (s) => {
      const c = studio().config, t = localDay(), late = s.paid_until ? Math.round((new Date(t) - new Date(s.paid_until)) / 864e5) : 0;
      if (s.status !== "activa") return s.status;
      if (!s.paid_until) return t <= s.trial_ends || c.phase === "alfa" ? "prueba" : "prueba_vencida";
      if (late <= 0) return "al_dia";
      return c.close_days > 0 && late >= c.close_days ? "cerrada" : c.lock_days > 0 && late >= c.lock_days ? "bloqueada" : "atrasada";
    };
    const view = (s) => { const state = stateOf(s); return Object.assign(clone(s), { state, open: s.published && ["prueba", "al_dia", "atrasada", "bloqueada"].includes(state), today: localDay(), alfa: !s.paid_until && studio().config.phase === "alfa" }); };
    const find = (ref) => studio().stores.find((s) => s.slug === ref || s.domain === ref);
    const byId = (id) => studio().stores.find((s) => s.id === id);
    const mine = (s) => { const u = studio().user; return !!u && (u.studio || u.email === s.email); };
    const use = (s) => { cur = s; mem = null; KEY = s.slug === "pixelpy" ? "tienda_demo_v5" : "tienda_demo_" + s.slug; };
    const canEdit = () => { if (!studio().user.studio && !["prueba", "al_dia", "atrasada"].includes(stateOf(cur))) throw new Error("Tu plan está vencido. Mirá la sección Mi plan"); };
    const load = () => {
      if (mem) return mem;
      try { mem = JSON.parse(localStorage.getItem(KEY)); } catch (e) { mem = null; }
      if (!mem && cur.slug !== "pixelpy") mem = { settings: blank({ name: cur.name, whatsapp: cur.whatsapp }), categories: [], products: [], coupons: [], orders: [], history: [], ig: [], contacts: [] };
      if (!mem) mem = Object.assign(clone(window.TIENDA_SEED), { orders: window.TIENDA_SAMPLE_ORDERS ? window.TIENDA_SAMPLE_ORDERS() : [], history: [] });
      if (!mem.history) mem.history = [];
      if (!mem.coupons) mem.coupons = clone(window.TIENDA_SEED.coupons || []);
      if (!mem.ig) {
        mem.ig = window.TIENDA_SAMPLE_IG ? window.TIENDA_SAMPLE_IG() : [];
        if (window.TIENDA_SAMPLE_DRAFTS) mem.products.push(...window.TIENDA_SAMPLE_DRAFTS());
      }
      if (!mem.contacts) {
        const seen = new Map();
        [...mem.orders].reverse().forEach((o) => { if (!o.opt_in) return; const k = String((o.customer || {}).phone || "").replace(/\D/g, "").slice(-9); if (k && !seen.has(k)) seen.set(k, { id: "ct-" + k, name: o.customer.name, phone: o.customer.phone, source: o.source || "directo", created_at: o.created_at, active: true }); });
        mem.contacts = [...seen.values()].reverse();
      }
      return mem;
    };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { console.warn("No se pudo guardar", e); } };
    const upsert = (list, row) => {
      if (!row.id) row.id = uid();
      const i = list.findIndex((x) => x.id === row.id);
      if (i >= 0) list[i] = Object.assign({}, list[i], row); else list.push(row);
      save();
      return clone(row);
    };
    return {
      mode: "demo",
      studio: {
        async config() { return clone(studio().config); },
        async session() { return clone(studio().user); },
        async signUp(email) { studio().user = { email: email.toLowerCase(), studio: false }; saveStudio(); return "ok"; },
        async login(email) { studio().user = { email: email.toLowerCase(), studio: email.toLowerCase() === "studio@ejemplo.com" }; saveStudio(); },
        async logout() { studio().user = null; saveStudio(); },
        async sendReset() { throw new Error("En la demo no se envían correos: entrá con cualquier contraseña"); },
        async setPassword() {},
        async myStores() { const u = studio().user; return u ? studio().stores.filter((s) => s.email === u.email).map(view) : []; },
        async slugStatus(slug) { return !/^[a-z0-9]([a-z0-9-]{1,28})[a-z0-9]$/.test(slug) || slug.includes("--") ? "invalido" : ["www", "admin", "studio", "panel", "demo"].includes(slug) ? "reservado" : find(slug) ? "ocupado" : "libre"; },
        async createStore(slug, settings) {
          const d = studio(), c = d.config;
          if ((await this.slugStatus(slug)) !== "libre") throw new Error("Esa dirección ya está en uso");
          const s = { id: "s-" + slug, slug, name: settings.name, domain: null, published: false, status: "activa", trial_ends: localDay(c.trial_days), paid_until: null, months_paid: 0, price_initial: c.price_initial, months_initial: c.months_initial, price_normal: c.price_normal, note: "", created_at: new Date().toISOString(), email: d.user.email, whatsapp: settings.whatsapp };
          d.stores.unshift(s); saveStudio();
          use(s); load().settings = blank(settings); save();
          return view(s);
        },
        async publish(id, on) {
          const s = byId(id); use(s); const l = load().settings.legal || {};
          if (on && !load().products.some((p) => p.active !== false && !p.ig_draft)) throw new Error("Cargá al menos un producto antes de publicar");
          if (on && !(l.owner && l.address && l.email)) throw new Error("Completá titular, domicilio y correo en Ajustes antes de publicar");
          s.published = on; saveStudio(); return view(s);
        },
        async plan(id) { return { store: view(byId(id)), billing: studio().billing, payments: clone(studio().payments.filter((p) => p.store_id === id)) }; },
        async overview() {
          const count = (s) => { if (s.sample) return {}; try { const m = JSON.parse(localStorage.getItem(s.slug === "pixelpy" ? "tienda_demo_v5" : "tienda_demo_" + s.slug)); return m ? { products: m.products.length, orders: m.orders.length, last_order: m.orders.length ? m.orders[0].created_at : null } : { products: s.slug === "pixelpy" ? 8 : 0, orders: 0 }; } catch (e) { return {}; } };
          return { config: { data: clone(studio().config), billing: studio().billing }, usage: null, stores: studio().stores.map((s) => Object.assign(view(s), count(s))) };
        },
        async saveConfig(data, billing) {
          const c = studio().config;
          if (c.phase === "alfa" && data.phase === "beta") studio().stores.forEach((s) => { const d = localDay(c.notice_days); if (!s.paid_until && s.trial_ends < d) s.trial_ends = d; });
          Object.assign(c, data); if (billing !== null) studio().billing = billing; saveStudio(); },
        async updateStore(id, patch) { const s = byId(id); Object.assign(s, patch); if (patch.paid_until === "") s.paid_until = null; if (patch.domain === "") s.domain = null; saveStudio(); return view(s); },
        async registerPayment(id, p) { const s = byId(id); studio().payments.unshift({ id: uid(), store_id: id, amount: p.amount, months: p.months, until: p.until, method: p.method || "Transferencia", note: p.note || "", created_at: new Date().toISOString() }); s.paid_until = p.until; s.months_paid += p.months; saveStudio(); return view(s); },
        async payments(id) { return clone(studio().payments.filter((p) => p.store_id === id)); },
        async resetDemo() { try { Object.keys(localStorage).filter((k) => /^(studio_demo_|tienda_demo_)/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch (e) {} sm = null; mem = null; }
      },
      async front(ref) {
        const s = find(ref); if (!s) return null;
        const v = view(s);
        if (!v.open && !mine(s)) return { store: { slug: s.slug, name: s.name, open: false } };
        use(s); const d = load();
        return clone({ store: Object.assign(v, { preview: !v.open }), settings: blank(d.settings), categories: [...d.categories].sort(bySort), products: d.products.filter((p) => p.active !== false && !p.ig_draft).sort(bySort),
          coupons: d.coupons.filter((c) => c.public && c.active), ig: [...d.ig].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)) });
      },
      async openAdmin(slug) { const s = find(slug); if (!s || !mine(s)) return null; use(s); return view(s); },
      async getSettings() { return blank(clone(load().settings)); },
      async saveSettings(s) { canEdit(); load().settings = clone(s); save(); cur.name = s.name; saveStudio(); },
      async listCategories() { return clone(load().categories).sort(bySort); },
      async saveCategory(c) { canEdit(); return upsert(load().categories, clone(c)); },
      async deleteCategory(id) {
        const d = load();
        d.categories = d.categories.filter((c) => c.id !== id);
        d.products.forEach((p) => (p.category_ids = (p.category_ids || []).filter((x) => x !== id)));
        save();
      },
      async listProducts() { return clone(load().products).sort(bySort); },
      async saveProduct(p) { canEdit(); return upsert(load().products, clone(p)); },
      async deleteProduct(id) { canEdit(); const d = load(); d.products = d.products.filter((p) => p.id !== id); save(); },
      async uploadImage(file, logo) { return blobToDataURL(await resizeImage(file, logo ? 400 : 700, 0.75, logo)); },
      async createOrder(o) {
        const row = Object.assign({ id: uid(), code: orderCode(), status: "nuevo", created_at: new Date().toISOString() }, o);
        load().orders.unshift(row);
        if (row.coupon) { const c = load().coupons.find((x) => x.code === row.coupon.code); if (c) c.uses = (c.uses || 0) + 1; }
        if (row.opt_in) {
          const k = String((row.customer || {}).phone || "").replace(/\D/g, "").slice(-9);
          const ex = load().contacts.find((c) => String(c.phone).replace(/\D/g, "").slice(-9) === k);
          if (ex) Object.assign(ex, { name: row.customer.name, active: true });
          else load().contacts.unshift({ id: uid(), name: row.customer.name, phone: row.customer.phone, source: row.source || "directo", created_at: row.created_at, active: true });
        }
        (row.items || []).forEach((i) => {
          const p = load().products.find((x) => x.id === i.id); if (!p) return;
          const v = i.variant && (p.variants || []).find((x) => x.name === i.variant);
          if (v && v.stock !== null && v.stock !== undefined && v.stock !== "") v.stock = Math.max(0, Number(v.stock) - i.qty);
          else if (p.stock !== null && p.stock !== undefined && p.stock !== "") p.stock = Math.max(0, Number(p.stock) - i.qty);
        });
        save();
        return clone(row);
      },
      async listOrders() { return clone(load().orders); },
      async updateOrder(id, patch) { const o = load().orders.find((x) => x.id === id); Object.assign(o, patch); save(); },
      async deleteOrder(id) { const d = load(); d.orders = d.orders.filter((o) => o.id !== id); save(); },
      async saveProducts(list) { canEdit(); const d = load(); return list.map((p) => upsert(d.products, clone(p))); },
      async listHistory() { return clone(load().history); },
      async listIgPosts() { return clone(load().ig).sort((a, b) => (a.created_at < b.created_at ? 1 : -1)); },
      async updateIgPost(id, patch) { const p = load().ig.find((x) => x.id === id); Object.assign(p, patch); save(); return clone(p); },
      async simulateIgPost() {
        const d = load(), n = d.ig.length + 1, pool = ["img/p1.jpg", "img/p2.jpg", "img/p4.jpg", "img/p5.jpg", "img/p8.jpg"], im = pool[n % pool.length];
        const prod = { id: uid(), sku: "", name: "", price: 0, sale_price: null, featured: false, active: false, stock: null, position: 100 + n, ig_draft: true, category_ids: [], images: [im], description: "Publicación de prueba #" + n + " (simulada)" };
        d.products.push(prod);
        d.ig.unshift({ id: uid(), image: im, caption: prod.description, created_at: new Date().toISOString(), product_id: prod.id, hidden: false });
        save();
      },
      async listContacts() { return clone(load().contacts); },
      async updateContact(id, patch) { const c = load().contacts.find((x) => x.id === id); Object.assign(c, patch); save(); },
      async listCoupons() { return clone(load().coupons); },
      async saveCoupon(c) { canEdit(); return upsert(load().coupons, clone(c)); },
      async deleteCoupon(id) { const d = load(); d.coupons = d.coupons.filter((c) => c.id !== id); save(); },
      async findCoupon(code) { const c = load().coupons.find((x) => x.code.toUpperCase() === String(code).trim().toUpperCase()); return c ? clone(c) : null; },
      async couponUsage(code, phone) {
        const digits = String(phone || "").replace(/\D/g, "").slice(-9);
        const mine = load().orders.filter((o) => o.status !== "cancelado" && String((o.customer || {}).phone || "").replace(/\D/g, "").slice(-9) === digits);
        return { byCustomer: mine.filter((o) => o.coupon && o.coupon.code === code).length, customerOrders: mine.length };
      },
      async addHistory(h) { const row = Object.assign({ id: uid(), created_at: new Date().toISOString(), undone: false }, clone(h)); load().history.unshift(row); save(); return row; },
      async updateHistory(id, patch) { const h = load().history.find((x) => x.id === id); Object.assign(h, patch); save(); },
      async resetDemo() { try { localStorage.removeItem(KEY); } catch (e) {} mem = null; }
    };
  }

  // ---------- SUPABASE ----------
  function SupaDB() {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    let sid = "";
    const nice = (m) => /row-level security/i.test(m) ? "No se pudo guardar: tu plan está vencido o no tenés permiso. Mirá la sección Mi plan"
      : /failed to fetch|networkerror|load failed/i.test(m) ? "Sin conexión. Probá de nuevo" : m;
    const ok = ({ data, error }) => { if (error) throw new Error(nice(error.message)); return data; };
    const rpc = async (fn, args) => ok(await sb.rpc(fn, args));
    const T = (t) => { const q = sb.from(t); return { get: (c = "*") => q.select(c).eq("store_id", sid), put: (r) => q.upsert({ ...r, store_id: sid }), add: (r) => q.insert({ ...r, store_id: sid }), set: (p) => q.update(p).eq("store_id", sid), del: () => q.delete().eq("store_id", sid) }; };
    // Edita una fila y avisa si la base no lo permitió (plan vencido): RLS no da error, solo no cambia nada.
    const must = (rows) => { if (!rows || !rows.length) throw new Error(nice("row-level security")); return rows[0]; };
    const authErr = (e) => { const m = e.message || ""; return new Error(/already registered|already been registered/i.test(m) ? "Ese correo ya tiene cuenta. Entrá con tu contraseña" : /password should be/i.test(m) ? "La contraseña es muy corta o muy simple" : /rate limit|security purposes/i.test(m) ? "Se enviaron muchos correos. Esperá unos minutos y probá de nuevo" : /not confirmed/i.test(m) ? "Todavía no confirmaste tu correo. Buscá el mensaje que te enviamos" : /invalid login/i.test(m) ? "Correo o contraseña incorrectos" : /signups not allowed|signup is disabled/i.test(m) ? "Por ahora no estamos abriendo cuentas nuevas" : nice(m)); };
    // Guarda solo los campos que cambiaron respecto de lo último leído, para no pisar el stock que descuentan los pedidos.
    const snap = new Map();
    const remember = (rows) => { (Array.isArray(rows) ? rows : [rows]).forEach((r) => r && r.id && snap.set(r.id, JSON.stringify(r))); return rows; };
    const saveOne = async (p) => {
      const before = p.id && snap.get(p.id);
      if (!before) { if (!p.id) p.id = uid(); return remember(ok(await T("products").put(p).select().single())); }
      const old = JSON.parse(before), patch = {};
      Object.keys(p).forEach((k) => { if (k !== "id" && k !== "created_at" && k !== "store_id" && JSON.stringify(p[k]) !== JSON.stringify(old[k])) patch[k] = p[k]; });
      if (!Object.keys(patch).length) return old;
      const upd = ok(await T("products").set(patch).eq("id", p.id).select().maybeSingle());
      return remember(upd || ok(await T("products").put(p).select().single()));
    };
    return {
      mode: "supabase",
      studio: {
        config: () => rpc("studio_public"),
        async session() {
          const { data } = await sb.auth.getSession(); if (!data.session) return null;
          const a = await rpc("my_account");
          return { email: data.session.user.email, studio: a.studio, stores: a.stores };
        },
        // Devuelve "ok" si ya quedó adentro o "correo" si falta confirmar.
        async signUp(email, password) {
          const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: window.Tenant.base + "?v=crear" } });
          if (error) throw authErr(error);
          if (data.user && data.user.identities && !data.user.identities.length) throw new Error("Ese correo ya tiene cuenta. Entrá con tu contraseña");
          return data.session ? "ok" : "correo";
        },
        async login(email, password) { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw authErr(error); },
        async logout() { await sb.auth.signOut(); },
        async sendReset(email) { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.Tenant.base + "?v=clave" }); if (error) throw authErr(error); },
        async setPassword(password) { const { error } = await sb.auth.updateUser({ password }); if (error) throw authErr(error); },
        async myStores() { return (await rpc("my_account")).stores; },
        slugStatus: (slug) => rpc("slug_status", { p_slug: slug }),
        createStore: (slug, settings) => rpc("create_store", { p: { slug, settings } }),
        publish: (id, on) => rpc("publish_store", { p_store: id, p_on: on }),
        plan: (id) => rpc("store_plan", { p_store: id }),
        overview: () => rpc("studio_overview"),
        saveConfig: (data, billing) => rpc("studio_save_config", { p_data: data, p_billing: billing }),
        updateStore: (id, patch) => rpc("studio_update_store", { p_store: id, p: patch }),
        registerPayment: (id, p) => rpc("studio_register_payment", { p_store: id, p_months: p.months, p_amount: p.amount, p_until: p.until, p_method: p.method || "", p_note: p.note || "" }),
        payments: (id) => rpc("studio_payments", { p_store: id })
      },
      async front(ref) {
        const f = await rpc("store_front", { p_ref: ref });
        if (f && f.settings) { sid = f.store.id; f.settings = blank(f.settings); snap.clear(); }
        return f;
      },
      async openAdmin(slug) { const s = await rpc("open_store", { p_slug: slug }); if (s) { sid = s.id; snap.clear(); } return s; },
      async getSettings() { const r = ok(await T("settings").get("data").maybeSingle()); return blank(r ? r.data : {}); },
      async saveSettings(s) { must(ok(await T("settings").set({ data: s }).select("store_id"))); },
      async listCategories() { return ok(await T("categories").get().order("position")); },
      async saveCategory(c) { if (!c.id) c.id = uid(); return ok(await T("categories").put(c).select().single()); },
      async deleteCategory(id) { must(ok(await T("categories").del().eq("id", id).select("id"))); },
      async listProducts() { return remember(ok(await T("products").get().order("position").order("created_at"))); },
      async saveProduct(p) { return saveOne(p); },
      async deleteProduct(id) { must(ok(await T("products").del().eq("id", id).select("id"))); },
      async uploadImage(file, logo) {
        const blob = await resizeImage(file, logo ? 500 : 1000, 0.8, logo), ext = logo ? "png" : "jpg";
        const path = `${sid}/${uid()}.${ext}`, type = logo ? "image/png" : "image/jpeg";
        // Con PHOTOS_URL las fotos van a Cloudflare R2 (ver cloudflare/fotos.js); sin eso, a Supabase.
        if (cfg.PHOTOS_URL) {
          const { data } = await sb.auth.getSession(), url = cfg.PHOTOS_URL.replace(/\/$/, "") + "/" + path;
          const r = await fetch(url, { method: "PUT", headers: { "content-type": type, authorization: "Bearer " + ((data.session || {}).access_token || "") }, body: blob });
          if (!r.ok) throw new Error(nice(r.status === 403 ? "row-level security" : await r.text()));
          return url;
        }
        ok(await sb.storage.from("images").upload(path, blob, { contentType: type, cacheControl: "31536000" }));
        return sb.storage.from("images").getPublicUrl(path).data.publicUrl;
      },
      async createOrder(o) {
        return rpc("place_order", { p_store: sid, p: { customer: o.customer, items: o.items.map((i) => ({ id: i.id, variant: i.variant || "", qty: i.qty })), coupon_code: o.coupon ? o.coupon.code : "", delivery: o.customer.delivery || "", notes: o.notes || "", opt_in: !!o.opt_in, source: o.source || "directo" } });
      },
      async listIgPosts() { return ok(await T("ig_posts").get().order("created_at", { ascending: false }).limit(100)); },
      async updateIgPost(id, patch) { return must(ok(await T("ig_posts").set(patch).eq("id", id).select())); },
      async simulateIgPost() { throw new Error("Solo en la demo"); },
      async listContacts() { return ok(await T("contacts").get().order("created_at", { ascending: false }).limit(1000)); },
      async updateContact(id, patch) { must(ok(await T("contacts").set(patch).eq("id", id).select("id"))); },
      async listOrders() {
        const all = [];
        for (let from = 0; from < 20000; from += 1000) {
          const page = ok(await T("orders").get().order("created_at", { ascending: false }).range(from, from + 999));
          all.push(...page);
          if (page.length < 1000) break;
        }
        return all;
      },
      async updateOrder(id, patch) { must(ok(await T("orders").set(patch).eq("id", id).select("id"))); },
      async deleteOrder(id) { must(ok(await T("orders").del().eq("id", id).select("id"))); },
      async saveProducts(list) { const out = []; for (const p of list) out.push(await saveOne(p)); return out; },
      async listCoupons() { return ok(await T("coupons").get().order("code")); },
      async saveCoupon(c) { if (!c.id) c.id = uid(); return ok(await T("coupons").put(c).select().single()); },
      async deleteCoupon(id) { must(ok(await T("coupons").del().eq("id", id).select("id"))); },
      async findCoupon(code) { return rpc("find_coupon", { p_store: sid, p_code: String(code).trim() }); },
      async couponUsage() { return null; },
      async listHistory() { return ok(await T("history").get().order("created_at", { ascending: false }).limit(100)); },
      async addHistory(h) { return ok(await T("history").add(h).select().single()); },
      async updateHistory(id, patch) { must(ok(await T("history").set(patch).eq("id", id).select("id"))); }
    };
  }

  window.DB = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase ? SupaDB() : LocalDB();
})();
