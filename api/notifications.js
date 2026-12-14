const { json, method, admin, db, error, clean } = require("../lib/api-shared");

module.exports = async function handler(req, res) {
  if (!method(req, res, ["GET", "POST", "PATCH", "DELETE"])) return;
  try {
    if (req.method === "GET") {
      const isAdmin = Boolean(process.env.ADMIN_API_KEY && req.headers["x-admin-key"] === process.env.ADMIN_API_KEY);
      if (isAdmin) {
        const rows = await db("site_notifications?select=id,title,body,published,created_at&order=created_at.desc&limit=200");
        return json(res, 200, { notifications: rows || [] });
      }
      const rows = await db("site_notifications?select=id,title,body,created_at&published=eq.true&order=created_at.desc&limit=50");
      return json(res, 200, { notifications: rows || [] });
    }
    if (!admin(req, res)) return;
    if (req.method === "POST") {
      const title = clean(req.body?.title, 160);
      const body = clean(req.body?.body, 2000);
      if (title.length < 2 || body.length < 2) return json(res, 400, { error: "Add a title and message." });
      const rows = await db("site_notifications", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify([{ title, body, published: req.body?.published !== false }])
      });
      return json(res, 201, { ok: true, notification: rows?.[0] });
    }
    const id = clean(req.body?.id || req.query?.id, 60);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json(res, 400, { error: "Invalid notification." });
    if (req.method === "DELETE") {
      await db(`site_notifications?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
      return json(res, 200, { ok: true });
    }
    if (typeof req.body?.published !== "boolean") return json(res, 400, { error: "Invalid notification update." });
    await db(`site_notifications?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ published: req.body.published })
    });
    return json(res, 200, { ok: true });
  } catch (err) { error(res, err); }
};
