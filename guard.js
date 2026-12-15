(function () {
  "use strict";

  var token = Symbol.for("antipop-guard");
  if (window[token]) return;
  try {
    Object.defineProperty(window, token, { value: true, configurable: false });
  } catch (error) {}

  var nativeOpen = window.open.bind(window);
  var lastHref = "";
  var lastPing = 0;

  function siteKeyFromPage() {
    var root = document.documentElement;
    if (!root || root.getAttribute("data-antipop") !== "on") return null;
    var marked = root && root.getAttribute("data-antipop-site");
    if (marked && /^[a-z0-9.\-\[\]]+$/.test(marked)) return marked;
    return AntipopDomain.siteKey(location.hostname) || "";
  }

  function hookedOpen(url, target, features) {
    try {
      var key = siteKeyFromPage();
      if (key == null) return nativeOpen(url, target, features);
      var raw = url instanceof URL ? url.href : url == null ? "" : String(url);
      if (!raw) return nativeOpen(url, target, features);
      var hit = AntipopDomain.externalToKey(raw, document.baseURI || location.href, key);
      if (!hit) return nativeOpen(url, target, features);
      var now = Date.now();
      if (hit.href !== lastHref || now - lastPing > 400) {
        lastHref = hit.href;
        lastPing = now;
        var root = document.documentElement;
        if (root) root.setAttribute("data-antipop-hit", hit.href);
        window.postMessage({ source: "antipop", type: "blocked", href: hit.href }, "*");
      }
      return null;
    } catch (error) {
      return nativeOpen(url, target, features);
    }
  }

  try {
    Object.defineProperty(window, "open", {
      configurable: false,
      enumerable: true,
      writable: false,
      value: hookedOpen
    });
  } catch (error) {
    try {
      window.open = hookedOpen;
    } catch (assignError) {}
  }
})();
