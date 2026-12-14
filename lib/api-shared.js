const crypto = require("node:crypto");

function json(res, status, data) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

function method(req, res, allowed) {
  res.setHeader("Allow", allowed.join(", "));
  if (!allowed.includes(req.method)) {
    json(res, 405, { error: "Method not allowed." });
    return false;
  }
  return true;
}

function admin(req, res) {
  const expected = process.env.ADMIN_API_KEY || "";
  const provided = req.headers["x-admin-key"] || "";
  const a = Buffer.from(String(expected));
  const b = Buffer.from(String(provided));
  const valid = a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!valid) json(res, 401, { error: "Admin access required." });
  return valid;
}

async function db(path, options = {}) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const error = new Error("Backend is not configured yet.");
    error.status = 503;
    throw error;
  }
  const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const body = await response.text();
  if (!response.ok) {
    const error = new Error("Database request failed.");
    error.status = 502;
    throw error;
  }
  return body ? JSON.parse(body) : null;
}

function error(res, err) {
  const status = err.status || 500;
  json(res, status, { error: status === 503 ? err.message : "Request could not be completed." });
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

module.exports = { json, method, admin, db, error, clean };
