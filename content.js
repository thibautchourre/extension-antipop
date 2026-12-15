(function () {
  "use strict";

  var state = { tabId: null, armedSite: null };
  var sharedTopKey = null;
  var sharedTopReady = false;
  var desiredOn = true;
  var desiredKey = "";
  var toastHost = null;
  var toastTimer = 0;
  var pending = null;
  var lastHref = "";
  var lastAt = 0;

  function hereKey() {
    if (sharedTopReady) return sharedTopKey;
    try {
      return AntipopDomain.siteKey(location.hostname);
    } catch (error) {
      return null;
    }
  }

  function isActive() {
    var key = hereKey();
    return !!(key && state.armedSite && state.armedSite === key);
  }

  function applyAttrs() {
    var root = document.documentElement;
    if (!root) return;
    var hit = root.getAttribute("data-antipop-hit");
    if (hit) {
      root.removeAttribute("data-antipop-hit");
      onBlocked({ href: hit, sameTab: false });
    }
    var on = desiredOn ? "on" : "off";
    if (root.getAttribute("data-antipop") !== on) root.setAttribute("data-antipop", on);
    if (desiredKey) {
      if (root.getAttribute("data-antipop-site") !== desiredKey) {
        root.setAttribute("data-antipop-site", desiredKey);
      }
    } else if (root.hasAttribute("data-antipop-site")) {
      root.removeAttribute("data-antipop-site");
    }
  }

  function publish() {
    desiredOn = isActive();
    desiredKey = hereKey() || "";
    applyAttrs();
  }

  function watchRoot() {
    var root = document.documentElement;
    if (!root) return;
    new MutationObserver(applyAttrs).observe(root, {
      attributes: true,
      attributeFilter: ["data-antipop", "data-antipop-site", "data-antipop-hit"]
    });
  }

  function findLink(event) {
    var path = typeof event.composedPath === "function" ? event.composedPath() : [];
    var index;
    for (index = 0; index < path.length; index += 1) {
      var node = path[index];
      if (!node || node.nodeType !== 1) continue;
      if (node.localName === "a" || node.localName === "area") return node;
    }
    var target = event.target;
    if (target && target.nodeType === 1 && typeof target.closest === "function") {
      return target.closest("a[href], area[href]");
    }
    return null;
  }

  function readHref(el) {
    if (!el || typeof el.getAttribute !== "function") return null;
    var attr = el.getAttribute("href");
    if (attr != null && String(attr).trim()) return String(attr).trim();
    if (typeof el.getAttributeNS === "function") {
      var xlink = el.getAttributeNS("http://www.w3.org/1999/xlink", "href");
      if (xlink != null && String(xlink).trim()) return String(xlink).trim();
    }
    return null;
  }

  function wantsNewTab(event, link) {
    if (event.button === 1 || event.metaKey || event.ctrlKey || event.shiftKey) return true;
    return (link.getAttribute("target") || "").toLowerCase() === "_blank";
  }

  function removeToast() {
    window.clearTimeout(toastTimer);
    if (toastHost) toastHost.remove();
    toastHost = null;
    pending = null;
  }

  function showToast(info) {
    var parsed;
    try {
      parsed = new URL(info.href);
    } catch (error) {
      return;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return;
    if (!document.documentElement) return;

    pending = { href: parsed.href, sameTab: !!info.sameTab };
    if (toastHost && !toastHost.isConnected) toastHost = null;
    if (!toastHost) {
      toastHost = document.createElement("div");
      toastHost.setAttribute("data-antipop-toast", "");
      toastHost.style.cssText = "all:initial;position:fixed;z-index:2147483647;right:16px;bottom:16px;width:min(320px,calc(100vw - 32px));pointer-events:none;";
      var shadow = toastHost.attachShadow({ mode: "open" });
      shadow.innerHTML = [
        "<style>",
        ":host{all:initial}",
        "*{box-sizing:border-box}",
        ".card{pointer-events:auto;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;background:#1c1917;color:#f4f0e8;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:14px;box-shadow:0 16px 40px rgba(0,0,0,.35)}",
        ".top{display:flex;align-items:center;justify-content:space-between;gap:8px}",
        ".mark{margin:0;font-size:11px;letter-spacing:.08em;font-weight:700;color:#ffb07a}",
        ".close{width:28px;height:28px;border:0;border-radius:8px;background:transparent;color:#f4f0e8;font-size:18px;line-height:1;cursor:pointer}",
        ".close:hover{background:rgba(255,255,255,.08)}",
        ".title{margin:8px 0 0;font-size:14px;font-weight:600}",
        ".host{margin:4px 0 0;font-size:13px;line-height:1.35;color:rgba(244,240,232,.82);overflow-wrap:anywhere}",
        ".open{margin-top:12px;width:100%;border:0;border-radius:10px;background:#f4f0e8;color:#1c1917;font:inherit;font-weight:600;padding:8px 12px;cursor:pointer}",
        ".open:hover{background:#e7e2d8}",
        "@media (prefers-reduced-motion:no-preference){.card{animation:antipop-in 160ms ease-out}}",
        "@keyframes antipop-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
        "</style>",
        '<div class="card" role="status">',
        '<div class="top"><p class="mark">ANTIPOP</p><button class="close" type="button" aria-label="Fermer">×</button></div>',
        '<p class="title">Lien externe bloqué</p>',
        '<p class="host"></p>',
        '<button class="open" type="button">Ouvrir quand même</button>',
        "</div>"
      ].join("");
      shadow.querySelector(".close").addEventListener("click", removeToast);
      shadow.querySelector(".open").addEventListener("click", function () {
        var item = pending;
        removeToast();
        if (!item) return;
        try {
          chrome.runtime.sendMessage({ type: "open", href: item.href, sameTab: item.sameTab });
        } catch (error) {}
      });
      toastHost.addEventListener("mouseenter", function () {
        window.clearTimeout(toastTimer);
      });
      toastHost.addEventListener("mouseleave", armTimer);
      document.documentElement.appendChild(toastHost);
    }

    var hostEl = toastHost.shadowRoot.querySelector(".host");
    hostEl.textContent = parsed.hostname;
    hostEl.title = parsed.href.length > 300 ? parsed.href.slice(0, 300) + "…" : parsed.href;
    armTimer();
  }

  function armTimer() {
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(removeToast, 7000);
  }

  function onBlocked(info) {
    var now = Date.now();
    if (info.href === lastHref && now - lastAt < 400) return;
    lastHref = info.href;
    lastAt = now;
    if (window === window.top) showToast(info);
    try {
      chrome.runtime.sendMessage({
        type: "blocked",
        href: info.href,
        sameTab: !!info.sameTab,
        fromTop: window === window.top
      });
    } catch (error) {}
  }

  function onActivate(event) {
    if (!isActive()) return;
    var middle = event.button === 1;
    if (event.type === "click" && event.button !== 0 && !middle) return;
    if ((event.type === "auxclick" || event.type === "mousedown" || event.type === "mouseup") && !middle) return;
    var link = findLink(event);
    if (!link) return;
    var raw = readHref(link);
    if (!raw) return;
    var hit;
    try {
      hit = AntipopDomain.externalToKey(raw, document.baseURI, hereKey());
    } catch (error) {
      return;
    }
    if (!hit) return;
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
    onBlocked({
      href: hit.href,
      sameTab: window === window.top && !wantsNewTab(event, link)
    });
  }

  window.addEventListener("click", onActivate, true);
  window.addEventListener("auxclick", onActivate, true);
  window.addEventListener("mousedown", onActivate, true);
  window.addEventListener("mouseup", onActivate, true);
  window.addEventListener("message", function (event) {
    if (!event.data || event.data.source !== "antipop" || event.data.type !== "blocked") return;
    if (event.source !== window && event.origin !== location.origin) return;
    if (typeof event.data.href !== "string") return;
    onBlocked({ href: event.data.href, sameTab: false });
  });
  window.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && toastHost) removeToast();
  }, true);

  try {
    chrome.runtime.onMessage.addListener(function (msg) {
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "top-key") {
        sharedTopKey = typeof msg.key === "string" ? msg.key : null;
        sharedTopReady = true;
        publish();
        return;
      }
      if (msg.type === "show-toast" && window === window.top && typeof msg.href === "string") {
        showToast({ href: msg.href, sameTab: false });
        return;
      }
      if (msg.type === "toggle-here" && window === window.top) {
        var key = hereKey();
        if (!key) return;
        chrome.runtime.sendMessage({
          type: "set-armed",
          site: state.armedSite === key ? null : key
        });
      }
    });
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area !== "session" || !changes.activeTabs || state.tabId == null) return;
      var map = changes.activeTabs.newValue || {};
      state.armedSite = map[String(state.tabId)] || null;
      publish();
    });
    chrome.runtime.sendMessage({ type: "tab-state" }, function (response) {
      if (chrome.runtime.lastError || !response) return;
      state.tabId = response.tabId;
      state.armedSite = response.armedSite || null;
      publish();
    });
  } catch (error) {
    publish();
  }

  if (window === window.top) {
    sharedTopReady = true;
    try {
      sharedTopKey = AntipopDomain.siteKey(location.hostname);
    } catch (error) {
      sharedTopKey = null;
    }
    publish();
    try {
      chrome.runtime.sendMessage({ type: "register-site", key: sharedTopKey });
    } catch (error) {}
  } else {
    publish();
    var attempts = 0;
    var askTopKey = function () {
      if (sharedTopReady) return;
      try {
        chrome.runtime.sendMessage({ type: "query-site" }, function (response) {
          if (!chrome.runtime.lastError && response && response.ready) {
            sharedTopKey = typeof response.key === "string" ? response.key : null;
            sharedTopReady = true;
            publish();
            return;
          }
          attempts += 1;
          if (attempts < 8) window.setTimeout(askTopKey, 40 * attempts);
        });
      } catch (error) {}
    };
    askTopKey();
  }

  if (document.documentElement) watchRoot();
  else {
    document.addEventListener("DOMContentLoaded", function () {
      publish();
      watchRoot();
    }, { once: true });
  }
})();
