const { json, method, admin, db, error, clean } = require("../lib/api-shared");

module.exports = async function handler(req, res) {
  if (!method(req, res, ["GET", "POST", "PATCH"])) return;
  try {
    if (req.method === "POST") {
      const name = clean(req.body?.name, 100);
      const phone = clean(req.body?.phone, 30);
      const email = clean(req.body?.email, 254);
      const subject = clean(req.body?.subject, 160);
      const message = clean(req.body?.message, 4000);
      if (req.body?.website) return json(res, 200, { ok: true });
      if (name.length < 2 || !/^\+?[\d\s().-]{7,20}$/.test(phone) || subject.length < 2 || message.length < 5) {
        return json(res, 400, { error: "Please check the form fields and try again." });
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 400, { error: "Please enter a valid email address." });
      const inserted = await db("contact_messages", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify([{ name, phone, email: email || null, subject, message, status: "new" }])
      });
      return json(res, 201, { ok: true, id: inserted?.[0]?.id });
    }
    if (!admin(req, res)) return;
    if (req.method === "GET") {
      const rows = await db("contact_messages?select=id,name,phone,email,subject,message,status,created_at&order=created_at.desc&limit=200");
      return json(res, 200, { messages: rows || [] });
    }
    const id = clean(req.body?.id, 60);
    const status = clean(req.body?.status, 20);
    if (!/^[0-9a-f-]{36}$/i.test(id) || !["new", "read", "handled"].includes(status)) {
      return json(res, 400, { error: "Invalid message update." });
    }
    await db(`contact_messages?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status })
    });
    return json(res, 200, { ok: true });
  } catch (err) { error(res, err); }
};
