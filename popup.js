(function () {
  "use strict";

  var hostEl = document.getElementById("host");
  var statusEl = document.getElementById("status");
  var detailEl = document.getElementById("detail");
  var toggle = document.getElementById("toggle");
  var shortcutEl = document.getElementById("shortcut");
  var pageKey = null;
  var pageTabId = null;

  function formatShortcut(shortcut) {
    if (!shortcut) return "";
    var mac = /Mac|iPhone|iPad/.test(navigator.platform);
    if (!mac) return shortcut;
    return shortcut
      .replace(/MacCtrl/g, "⌃")
      .replace(/Ctrl/g, "⌃")
      .replace(/Alt/g, "⌥")
      .replace(/Shift/g, "⇧")
      .replace(/Command/g, "⌘")
      .replace(/\+/g, "");
  }

  function readArmed() {
    return chrome.storage.session.get({ activeTabs: {} }).then(function (data) {
      return data.activeTabs && typeof data.activeTabs === "object" ? data.activeTabs : {};
    });
  }

  function render(armed) {
    var activeHere = !!(pageKey && pageTabId != null && armed[String(pageTabId)] === pageKey);
    toggle.disabled = !pageKey;
    toggle.setAttribute("aria-checked", activeHere ? "true" : "false");
    statusEl.textContent = activeHere ? "Actif sur cet onglet" : "Inactif";
    if (!pageKey) {
      detailEl.textContent = "Cette page ne peut pas être filtrée.";
    } else if (activeHere) {
      detailEl.textContent = "Seulement cet onglet, pour ce site. Les sous-domaines restent ouverts.";
    } else {
      detailEl.textContent = "Les autres onglets ne sont pas concernés.";
    }
  }

  function refresh() {
    readArmed().then(render).catch(function () {
      detailEl.textContent = "Réglage indisponible.";
    });
  }

  chrome.tabs.query({ active: true, currentWindow: true }).then(function (tabs) {
    var tab = tabs && tabs[0];
    var url = null;
    pageTabId = tab && tab.id != null ? tab.id : null;
    try {
      url = tab && tab.url ? new URL(tab.url) : null;
    } catch (error) {
      url = null;
    }
    if (url && (url.protocol === "http:" || url.protocol === "https:")) {
      pageKey = AntipopDomain.siteKey(url.hostname);
      hostEl.textContent = pageKey || url.hostname;
    } else {
      pageKey = null;
      hostEl.textContent = "Cette page n’est pas filtrée.";
    }
    refresh();
  }).catch(function () {
    hostEl.textContent = "Cette page n’est pas filtrée.";
    refresh();
  });

  chrome.commands.getAll().then(function (commands) {
    var command = (commands || []).find(function (item) {
      return item.name === "toggle-blocking";
    });
    var label = formatShortcut(command && command.shortcut);
    if (!label) return;
    shortcutEl.hidden = false;
    shortcutEl.textContent = "Raccourci " + label;
  }).catch(function () {});

  toggle.addEventListener("click", function () {
    if (!pageKey || pageTabId == null) return;
    var turningOn = toggle.getAttribute("aria-checked") !== "true";
    readArmed().then(function (armed) {
      var next = Object.assign({}, armed);
      var id = String(pageTabId);
      if (turningOn) next[id] = pageKey;
      else delete next[id];
      return chrome.storage.session.set({ activeTabs: next });
    });
  });

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === "session" && changes.activeTabs) refresh();
  });
})();
