// Capa de datos: usa Supabase si está configurado; si no, modo demo con localStorage.
(function () {
  const cfg = window.TIENDA_CONFIG || {};
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const orderCode = () => Date.now().toString(36).slice(-5).toUpperCase();
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const bySort = (a, b) => (a.position ?? 0) - (b.position ?? 0);

  function resizeImage(file, max = 900, q = 0.8) {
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
          x.fillStyle = "#fff";
          x.fillRect(0, 0, c.width, c.height);
          x.drawImage(img, 0, 0, c.width, c.height);
          c.toBlob((b) => res(b), "image/jpeg", q);
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  const blobToDataURL = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });

  // ---------- MODO DEMO ----------
  function LocalDB() {
    const KEY = "tienda_demo_v4";
    let mem = null;
    const load = () => {
      if (mem) return mem;
      try { mem = JSON.parse(localStorage.getItem(KEY)); } catch (e) { mem = null; }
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
      async getSettings() { return clone(load().settings); },
      async saveSettings(s) { load().settings = clone(s); save(); },
      async listCategories() { return clone(load().categories).sort(bySort); },
      async saveCategory(c) { return upsert(load().categories, clone(c)); },
      async deleteCategory(id) {
        const d = load();
        d.categories = d.categories.filter((c) => c.id !== id);
        d.products.forEach((p) => (p.category_ids = (p.category_ids || []).filter((x) => x !== id)));
        save();
      },
      async listProducts() { return clone(load().products).sort(bySort); },
      async saveProduct(p) { return upsert(load().products, clone(p)); },
      async deleteProduct(id) { const d = load(); d.products = d.products.filter((p) => p.id !== id); save(); },
      async uploadImage(file) { return blobToDataURL(await resizeImage(file, 700, 0.75)); },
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
      async saveProducts(list) { const d = load(); return list.map((p) => upsert(d.products, clone(p))); },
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
      async saveCoupon(c) { return upsert(load().coupons, clone(c)); },
      async deleteCoupon(id) { const d = load(); d.coupons = d.coupons.filter((c) => c.id !== id); save(); },
      async findCoupon(code) { const c = load().coupons.find((x) => x.code.toUpperCase() === String(code).trim().toUpperCase()); return c ? clone(c) : null; },
      async publicCoupons() { return clone(load().coupons.filter((c) => c.public && c.active)); },
      async couponUsage(code, phone) {
        const digits = String(phone || "").replace(/\D/g, "").slice(-9);
        const mine = load().orders.filter((o) => o.status !== "cancelado" && String((o.customer || {}).phone || "").replace(/\D/g, "").slice(-9) === digits);
        return { byCustomer: mine.filter((o) => o.coupon && o.coupon.code === code).length, customerOrders: mine.length };
      },
      async addHistory(h) { const row = Object.assign({ id: uid(), created_at: new Date().toISOString(), undone: false }, clone(h)); load().history.unshift(row); save(); return row; },
      async updateHistory(id, patch) { const h = load().history.find((x) => x.id === id); Object.assign(h, patch); save(); },
      async session() { try { return sessionStorage.getItem("tienda_demo_admin") ? { email: "demo" } : null; } catch (e) { return mem && mem._s ? { email: "demo" } : null; } },
      async login(email, pass) {
        if (pass !== "admin123") throw new Error("Contraseña incorrecta. En modo demo la contraseña es admin123");
        try { sessionStorage.setItem("tienda_demo_admin", "1"); } catch (e) { load()._s = 1; }
      },
      async logout() { try { sessionStorage.removeItem("tienda_demo_admin"); } catch (e) { load()._s = 0; } },
      async resetDemo() { try { localStorage.removeItem(KEY); } catch (e) {} mem = null; }
    };
  }

  // ---------- SUPABASE ----------
  function SupaDB() {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
    const S = window.TIENDA_SEED.settings;
    // Guarda solo los campos que cambiaron respecto de lo último leído, para no pisar el stock que descuentan los pedidos.
    const snap = new Map();
    const remember = (rows) => { (Array.isArray(rows) ? rows : [rows]).forEach((r) => r && r.id && snap.set(r.id, JSON.stringify(r))); return rows; };
    const saveOne = async (p) => {
      const before = p.id && snap.get(p.id);
      if (!before) { if (!p.id) p.id = uid(); return remember(ok(await sb.from("products").upsert(p).select().single())); }
      const old = JSON.parse(before), patch = {};
      Object.keys(p).forEach((k) => { if (k !== "id" && k !== "created_at" && JSON.stringify(p[k]) !== JSON.stringify(old[k])) patch[k] = p[k]; });
      if (!Object.keys(patch).length) return old;
      const upd = ok(await sb.from("products").update(patch).eq("id", p.id).select().maybeSingle());
      return remember(upd || ok(await sb.from("products").upsert(p).select().single()));
    };
    return {
      mode: "supabase",
      async getSettings() {
        const r = ok(await sb.from("settings").select("data").eq("id", 1).maybeSingle());
        return Object.assign(clone(S), r ? r.data : {});
      },
      async saveSettings(s) { ok(await sb.from("settings").upsert({ id: 1, data: s })); },
      async listCategories() { return ok(await sb.from("categories").select("*").order("position")); },
      async saveCategory(c) { if (!c.id) c.id = uid(); return ok(await sb.from("categories").upsert(c).select().single()); },
      async deleteCategory(id) { ok(await sb.from("categories").delete().eq("id", id)); },
      async listProducts() { return remember(ok(await sb.from("products").select("*").order("position").order("created_at"))); },
      async saveProduct(p) { return saveOne(p); },
      async deleteProduct(id) { ok(await sb.from("products").delete().eq("id", id)); },
      async uploadImage(file) {
        const blob = await resizeImage(file, 1200, 0.82);
        const path = new Date().getFullYear() + "/" + uid() + ".jpg";
        ok(await sb.storage.from("images").upload(path, blob, { contentType: "image/jpeg" }));
        return sb.storage.from("images").getPublicUrl(path).data.publicUrl;
      },
      async createOrder(o) {
        return ok(await sb.rpc("place_order", { p: { customer: o.customer, items: o.items.map((i) => ({ id: i.id, variant: i.variant || "", qty: i.qty })), coupon_code: o.coupon ? o.coupon.code : "", delivery: o.customer.delivery || "", notes: o.notes || "", opt_in: !!o.opt_in, source: o.source || "directo" } }));
      },
      async listIgPosts() { return ok(await sb.from("ig_posts").select("*").order("created_at", { ascending: false }).limit(100)); },
      async updateIgPost(id, patch) { return ok(await sb.from("ig_posts").update(patch).eq("id", id).select().single()); },
      async simulateIgPost() { throw new Error("En la tienda real las publicaciones llegan solas desde Instagram"); },
      async listContacts() { return ok(await sb.from("contacts").select("*").order("created_at", { ascending: false }).limit(5000)); },
      async updateContact(id, patch) { ok(await sb.from("contacts").update(patch).eq("id", id)); },
      async listOrders() {
        const all = [];
        for (let from = 0; from < 20000; from += 1000) {
          const page = ok(await sb.from("orders").select("*").order("created_at", { ascending: false }).range(from, from + 999));
          all.push(...page);
          if (page.length < 1000) break;
        }
        return all;
      },
      async updateOrder(id, patch) { ok(await sb.from("orders").update(patch).eq("id", id)); },
      async deleteOrder(id) { ok(await sb.from("orders").delete().eq("id", id)); },
      async saveProducts(list) { const out = []; for (const p of list) out.push(await saveOne(p)); return out; },
      async listCoupons() { return ok(await sb.from("coupons").select("*").order("code")); },
      async saveCoupon(c) { if (!c.id) c.id = uid(); return ok(await sb.from("coupons").upsert(c).select().single()); },
      async deleteCoupon(id) { ok(await sb.from("coupons").delete().eq("id", id)); },
      async findCoupon(code) { return ok(await sb.rpc("find_coupon", { p_code: String(code).trim().toUpperCase() })); },
      async publicCoupons() { return ok(await sb.from("public_coupons").select("*")); },
      async couponUsage() { return null; },
      async listHistory() { return ok(await sb.from("history").select("*").order("created_at", { ascending: false }).limit(100)); },
      async addHistory(h) { return ok(await sb.from("history").insert(h).select().single()); },
      async updateHistory(id, patch) { ok(await sb.from("history").update(patch).eq("id", id)); },
      async session() { const { data } = await sb.auth.getSession(); return data.session ? data.session.user : null; },
      async login(email, pass) { const { error } = await sb.auth.signInWithPassword({ email, password: pass }); if (error) throw new Error("Email o contraseña incorrectos"); },
      async logout() { await sb.auth.signOut(); }
    };
  }

  window.DB = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase ? SupaDB() : LocalDB();
})();
