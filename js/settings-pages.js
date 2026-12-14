(function () {
  const byId = (id) => document.getElementById(id);

  const personalForm = byId("personal-info-form");
  if (personalForm) {
    const fields = Array.from(personalForm.querySelectorAll("input"));
    const edit = byId("edit-personal");
    const save = byId("save-personal");
    const status = byId("personal-status");
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem("jk-personal-info") || "{}");
    } catch (_) {
      saved = {};
    }
    fields.forEach((field) => {
      if (typeof saved[field.name] === "string") field.value = saved[field.name];
    });
    edit.addEventListener("click", () => {
      fields.forEach((field) => { field.disabled = false; });
      save.disabled = false;
      edit.disabled = true;
      fields[0].focus();
      status.textContent = window.JK.t("editDetailsNotice");
    });
    personalForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const details = {};
      fields.forEach((field) => { details[field.name] = field.value.trim(); });
      localStorage.setItem("jk-personal-info", JSON.stringify(details));
      fields.forEach((field) => { field.disabled = true; });
      save.disabled = true;
      edit.disabled = false;
      status.textContent = window.JK.t("localSaveNotice");
    });
  }

  const languageForm = byId("language-form");
  if (languageForm) {
    const options = Array.from(languageForm.querySelectorAll("[data-language-option]"));
    const currentLanguage = window.JK ? window.JK.lang() : "en";
    const selected = ["en", "gu", "hi"].includes(currentLanguage) ? currentLanguage : "en";
    const setSelected = (value) => {
      options.forEach((option) => {
        const input = option.querySelector("input");
        input.checked = input.value === value;
        option.classList.toggle("selected", input.checked);
      });
    };
    setSelected(selected);
    options.forEach((option) => {
      option.addEventListener("change", () => setSelected(option.querySelector("input").value));
    });
    languageForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const choice = languageForm.querySelector('input[name="language"]:checked');
      if (!choice) return;
      if (window.JK) window.JK.setLang(choice.value);
      setSelected(choice.value);
      const status = byId("language-status");
      status.textContent = window.JK ? window.JK.t("languageSaved") : "Language preference saved.";
      status.classList.add("show");
    });
  }

  const notificationList = byId("notification-list");
  if (notificationList) {
    const readKey = "jk-notifications-read";
    let readIds = [];
    try {
      readIds = JSON.parse(localStorage.getItem(readKey) || "[]");
    } catch (_) {
      readIds = [];
    }
    const cards = Array.from(notificationList.querySelectorAll("[data-notification]"));
    const applyReadState = (card, isRead) => {
      card.dataset.read = String(isRead);
      card.classList.toggle("is-unread", !isRead);
      card.setAttribute("aria-label", card.querySelector("h3").textContent + ", " + window.JK.t(isRead ? "readState" : "unreadState"));
    };
    const markAll = byId("mark-all-read");
    const status = byId("notification-status");
    const renderReadState = () => {
      const rendered = Array.from(notificationList.querySelectorAll("[data-notification]"));
      rendered.forEach((card) => applyReadState(card, readIds.includes(card.dataset.notification)));
      markAll.disabled = !rendered.length || rendered.every((card) => card.dataset.read === "true");
    };
    markAll.addEventListener("click", () => {
      readIds = Array.from(notificationList.querySelectorAll("[data-notification]"), (card) => card.dataset.notification);
      localStorage.setItem(readKey, JSON.stringify(readIds));
      renderReadState();
      status.textContent = window.JK.t("readPreviewNotice");
      status.classList.add("show");
    });
    fetch("/api/notifications")
      .then((response) => { if (!response.ok) throw new Error("Could not load notifications"); return response.json(); })
      .then(({ notifications }) => {
        notificationList.replaceChildren();
        if (!notifications?.length) {
          const empty = document.createElement("p");
          empty.className = "fine-print";
          empty.textContent = "There are no updates right now.";
          notificationList.append(empty);
        }
        (notifications || []).forEach((item) => {
          const card = document.createElement("article");
          card.className = "notification-card is-unread";
          card.dataset.notification = item.id;
          card.dataset.read = "false";
          const mark = document.createElement("span"); mark.className = "notification-mark"; mark.setAttribute("aria-hidden", "true");
          const icon = document.createElement("span"); icon.className = "notification-icon"; icon.setAttribute("aria-hidden", "true"); icon.textContent = "✉";
          const copy = document.createElement("div"); copy.className = "notification-copy";
          const meta = document.createElement("div"); meta.className = "notification-meta";
          const kind = document.createElement("span"); kind.className = "notification-kind"; kind.textContent = "Update from Shree Jageshwar";
          const time = document.createElement("time");
          const date = new Date(item.created_at);
          time.dateTime = date.toISOString(); time.textContent = date.toLocaleDateString();
          const title = document.createElement("h3"); title.textContent = item.title;
          const body = document.createElement("p"); body.textContent = item.body;
          meta.append(kind, time); copy.append(meta, title, body); card.append(mark, icon, copy); notificationList.append(card);
        });
        renderReadState();
      })
      .catch(() => {
        notificationList.replaceChildren();
        const error = document.createElement("p"); error.className = "fine-print"; error.textContent = "Updates are temporarily unavailable. Please call or WhatsApp +91 96241 71496.";
        notificationList.append(error);
      });
  }
})();
