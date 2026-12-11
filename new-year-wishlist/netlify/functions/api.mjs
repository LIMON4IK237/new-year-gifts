import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

export const config = { path: "/api/*" };

const store = () => getStore({ name: "wishlist", consistency: "strong" });
const hash = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString("hex");
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function load(st) {
  let s = await st.get("state", { type: "json" });
  if (!s) {
    const salt = crypto.randomBytes(16).toString("hex");
    s = { title: "Мои новогодние желания 🎄", salt, pass: hash("admin123", salt), gifts: [] };
    await st.setJSON("state", s);
  }
  return s;
}
const pub = (s) => ({ title: s.title, gifts: s.gifts });
const isAdmin = (s, req) => {
  const p = req.headers.get("x-admin-password") || "";
  const a = Buffer.from(hash(p, s.salt)), b = Buffer.from(s.pass);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const clean = (v, n) => String(v ?? "").trim().slice(0, n);
const cleanUrl = (v) => {
  const u = clean(v, 500);
  if (!u) return "";
  try { const x = new URL(u); return ["http:", "https:"].includes(x.protocol) ? x.href : ""; } catch { return ""; }
};

export default async (req) => {
 try {
  const st = store();
  const s = await load(st);
  const path = new URL(req.url).pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
  const m = req.method;
  let body = {};
  if (m !== "GET" && m !== "DELETE") { try { body = await req.json(); } catch {} }
  const save = () => st.setJSON("state", s);

  if (m === "GET" && path[0] === "state") return json(pub(s));

  if (m === "POST" && path[0] === "toggle") {
    const g = s.gifts.find((x) => x.id === body.id);
    if (!g) return json({ error: "not found" }, 404);
    g.taken = !g.taken;
    await save();
    return json(pub(s));
  }

  if (m === "POST" && path[0] === "login") {
    const p = String(body.password ?? "");
    const x = Buffer.from(hash(p, s.salt)), y = Buffer.from(s.pass);
    return x.length === y.length && crypto.timingSafeEqual(x, y) ? json({ ok: true }) : json({ error: "bad password" }, 401);
  }

  if (!isAdmin(s, req)) return json({ error: "unauthorized" }, 401);

  if (m === "POST" && path[0] === "gifts") {
    const name = clean(body.name, 120);
    if (!name) return json({ error: "name required" }, 400);
    s.gifts.push({ id: crypto.randomUUID(), name, desc: clean(body.desc, 500), url: cleanUrl(body.url), taken: false });
    await save();
    return json(pub(s));
  }
  if (m === "PUT" && path[0] === "gifts" && path[1]) {
    const g = s.gifts.find((x) => x.id === path[1]);
    if (!g) return json({ error: "not found" }, 404);
    if (body.name !== undefined) g.name = clean(body.name, 120) || g.name;
    if (body.desc !== undefined) g.desc = clean(body.desc, 500);
    if (body.url !== undefined) g.url = cleanUrl(body.url);
    if (body.taken !== undefined) g.taken = !!body.taken;
    await save();
    return json(pub(s));
  }
  if (m === "DELETE" && path[0] === "gifts" && path[1]) {
    s.gifts = s.gifts.filter((x) => x.id !== path[1]);
    await save();
    return json(pub(s));
  }
  if (m === "POST" && path[0] === "settings") {
    if (body.title !== undefined) s.title = clean(body.title, 100) || s.title;
    if (body.newPassword) {
      const np = String(body.newPassword);
      if (np.length < 4) return json({ error: "password too short" }, 400);
      s.salt = crypto.randomBytes(16).toString("hex");
      s.pass = hash(np, s.salt);
    }
    await save();
    return json(pub(s));
  }
  return json({ error: "not found" }, 404);
 } catch (e) {
  return json({ error: "server: " + (e && e.message ? e.message : String(e)) }, 500);
 }
};
