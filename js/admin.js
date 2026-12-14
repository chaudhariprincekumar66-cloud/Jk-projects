(function () {
  const keyName = "jk-business-admin-key";
  const loginPanel = document.getElementById("admin-login-panel");
  const workspace = document.getElementById("admin-workspace");
  const loginForm = document.getElementById("admin-login-form");
  const loginStatus = document.getElementById("admin-login-status");
  const status = document.getElementById("admin-status");
  const messagesBox = document.getElementById("admin-messages");
  const notificationsBox = document.getElementById("admin-notifications");
  let key = sessionStorage.getItem(keyName) || "";
  const text = (tag, value, className) => {
    const node = document.createElement(tag);
    node.textContent = value || "";
    if (className) node.className = className;
    return node;
  };
  const request = async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: { "Content-Type": "application/json", "X-Admin-Key": key, ...(options.headers || {}) }
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Request failed.");
    return result;
  };
  const empty = (box, message) => box.replaceChildren(text("p", message, "admin-empty"));
  const loadMessages = async () => {
    messagesBox.replaceChildren(text("p", "Loading messages…", "admin-empty"));
    const { messages } = await request("/api/messages");
    messagesBox.replaceChildren();
    if (!messages.length) return empty(messagesBox, "No messages have arrived yet.");
    messages.forEach((message) => {
      const card = document.createElement("article"); card.className = "admin-record";
      const head = document.createElement("div"); head.className = "admin-card-head";
      head.append(text("h3", message.subject), text("time", new Date(message.created_at).toLocaleString()));
      card.append(head, text("p", `${message.name} · ${message.phone}${message.email ? ` · ${message.email}` : ""}`, "fine-print"), text("p", message.message));
      const actions = document.createElement("div"); actions.className = "admin-card-actions";
      const call = document.createElement("a"); call.href = `tel:${message.phone.replace(/[^+\d]/g, "")}`; call.textContent = "Call sender";
      let waPhone = message.phone.replace(/\D/g, "");
      if (waPhone.length === 10) waPhone = "91" + waPhone;
      const whatsapp = document.createElement("a"); whatsapp.href = `https://wa.me/${waPhone}?text=${encodeURIComponent("Hello " + message.name + ", we received your message to Shree Jageshwar.")}`; whatsapp.target = "_blank"; whatsapp.rel = "noopener"; whatsapp.textContent = "Reply on WhatsApp";
      const owner = document.createElement("a"); owner.href = "https://wa.me/919624171496"; owner.target = "_blank"; owner.rel = "noopener"; owner.textContent = "Business WhatsApp";
      const select = document.createElement("select"); select.setAttribute("aria-label", "Message handling status");
      [["new", "New"], ["read", "Read"], ["handled", "Handled"]].forEach(([value, label]) => { const option = document.createElement("option"); option.value = value; option.textContent = label; select.append(option); });
      select.value = message.status;
      select.addEventListener("change", async () => { try { await request("/api/messages", { method: "PATCH", body: JSON.stringify({ id: message.id, status: select.value }) }); } catch (err) { status.textContent = err.message; } });
      actions.append(call, whatsapp, owner, select); card.append(actions); messagesBox.append(card);
    });
  };
  const loadNotifications = async () => {
    notificationsBox.replaceChildren(text("p", "Loading updates…", "admin-empty"));
    const { notifications } = await request("/api/notifications");
    notificationsBox.replaceChildren();
    if (!notifications.length) return empty(notificationsBox, "No updates have been posted.");
    notifications.forEach((item) => {
      const card = document.createElement("article"); card.className = "admin-record";
      const head = document.createElement("div"); head.className = "admin-card-head";
      head.append(text("h3", item.title), text("time", new Date(item.created_at).toLocaleString()));
      card.append(head, text("p", item.body), text("p", item.published ? "Published on the website" : "Draft", "fine-print"));
      const actions = document.createElement("div"); actions.className = "admin-card-actions";
      const toggle = document.createElement("button"); toggle.type = "button"; toggle.className = "text-button"; toggle.textContent = item.published ? "Unpublish" : "Publish";
      toggle.addEventListener("click", async () => { try { await request("/api/notifications", { method: "PATCH", body: JSON.stringify({ id: item.id, published: !item.published }) }); await loadNotifications(); } catch (err) { status.textContent = err.message; } });
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "text-button"; remove.textContent = "Delete";
      remove.addEventListener("click", async () => { try { await request(`/api/notifications?id=${encodeURIComponent(item.id)}`, { method: "DELETE" }); await loadNotifications(); } catch (err) { status.textContent = err.message; } });
      actions.append(toggle, remove); card.append(actions); notificationsBox.append(card);
    });
  };
  const openWorkspace = async () => {
    loginPanel.hidden = true; workspace.hidden = false;
    try { await Promise.all([loadMessages(), loadNotifications()]); status.textContent = "Inbox ready. For business calls or WhatsApp, use +91 96241 71496."; }
    catch (err) { status.textContent = err.message; if (/access|required|admin/i.test(err.message)) lock(); }
  };
  function lock() { key = ""; sessionStorage.removeItem(keyName); workspace.hidden = true; loginPanel.hidden = false; }
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault(); key = document.getElementById("admin-key").value;
    sessionStorage.setItem(keyName, key); loginStatus.textContent = "Checking access…";
    try { await request("/api/messages"); loginStatus.textContent = ""; await openWorkspace(); }
    catch (err) { sessionStorage.removeItem(keyName); key = ""; loginStatus.textContent = err.message; }
  });
  document.getElementById("admin-logout").addEventListener("click", lock);
  document.querySelector('[data-refresh="messages"]').addEventListener("click", () => loadMessages().catch((err) => { status.textContent = err.message; }));
  document.querySelector('[data-refresh="notifications"]').addEventListener("click", () => loadNotifications().catch((err) => { status.textContent = err.message; }));
  document.getElementById("notification-form").addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form).entries());
    values.published = form.elements.published.checked;
    try { await request("/api/notifications", { method: "POST", body: JSON.stringify(values) }); form.reset(); form.elements.published.checked = true; await loadNotifications(); status.textContent = "Update saved."; }
    catch (err) { status.textContent = err.message; }
  });
  if (key) openWorkspace();
})();
