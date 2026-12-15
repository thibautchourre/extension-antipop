var BADGE_ON = "#c2410c";

function httpUrl(value) {
  try {
    var url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.href;
  } catch (error) {
    return null;
  }
}

var tabSites = {};

function siteStoreKey(tabId) {
  return "site:" + tabId;
}

function rememberSite(tabId, key) {
  tabSites[tabId] = key;
  var stored = {};
  stored[siteStoreKey(tabId)] = key || "";
  return chrome.storage.session.set(stored);
}

function readSite(tabId) {
  if (Object.prototype.hasOwnProperty.call(tabSites, String(tabId)) || Object.prototype.hasOwnProperty.call(tabSites, tabId)) {
    return Promise.resolve({ ready: true, key: tabSites[tabId] });
  }
  var name = siteStoreKey(tabId);
  return chrome.storage.session.get(name).then(function (data) {
    if (!Object.prototype.hasOwnProperty.call(data, name)) return { ready: false };
    return { ready: true, key: data[name] || null };
  });
}

function setBadgeColor(color, tabId) {
  var background = { color: color };
  var text = { color: "#ffffff" };
  if (tabId != null) {
    background.tabId = tabId;
    text.tabId = tabId;
  }
  chrome.action.setBadgeBackgroundColor(background);
  if (!chrome.action.setBadgeTextColor) return;
  try {
    chrome.action.setBadgeTextColor(text);
  } catch (error) {}
}

function clearBadges() {
  chrome.action.setTitle({ title: "AntiPop" });
  chrome.action.setBadgeText({ text: "" });
  chrome.tabs.query({}, function (tabs) {
    tabs.forEach(function (tab) {
      if (tab.id == null) return;
      chrome.action.setBadgeText({ tabId: tab.id, text: "" });
    });
  });
}

function readArmed() {
  return chrome.storage.session.get({ activeTabs: {} }).then(function (data) {
    return data.activeTabs && typeof data.activeTabs === "object" ? data.activeTabs : {};
  });
}

function writeArmed(tabId, site) {
  return readArmed().then(function (map) {
    var next = Object.assign({}, map);
    var id = String(tabId);
    if (site) next[id] = site;
    else delete next[id];
    return chrome.storage.session.set({ activeTabs: next });
  });
}

function bumpBadge(tabId) {
  chrome.action.getBadgeText({ tabId: tabId }, function (current) {
    var count = (parseInt(current, 10) || 0) + 1;
    setBadgeColor(BADGE_ON, tabId);
    chrome.action.setBadgeText({
      tabId: tabId,
      text: count > 99 ? "99+" : String(count)
    });
  });
}

chrome.runtime.onInstalled.addListener(function () {
  chrome.storage.local.remove(["enabled", "allowedSites"]);
  clearBadges();
});
chrome.runtime.onStartup.addListener(clearBadges);

chrome.commands.onCommand.addListener(function (command) {
  if (command !== "toggle-blocking") return;
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    var tab = tabs && tabs[0];
    if (!tab || tab.id == null) return;
    chrome.tabs.sendMessage(tab.id, { type: "toggle-here" }, { frameId: 0 }).catch(function () {});
  });
});

chrome.tabs.onRemoved.addListener(function (tabId) {
  delete tabSites[tabId];
  chrome.storage.session.remove(siteStoreKey(tabId));
  writeArmed(tabId, null);
});

chrome.tabs.onUpdated.addListener(function (tabId, info) {
  if (info.status === "loading") {
    chrome.action.setBadgeText({ tabId: tabId, text: "" });
  }
});

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || typeof msg !== "object" || !sender.tab || sender.tab.id == null) return;

  if (msg.type === "register-site") {
    if (sender.frameId !== 0) return;
    var key = typeof msg.key === "string" ? msg.key : null;
    Promise.resolve(rememberSite(sender.tab.id, key)).then(function () {
      chrome.tabs.sendMessage(sender.tab.id, { type: "top-key", key: key }).catch(function () {});
    }).catch(function () {
      chrome.tabs.sendMessage(sender.tab.id, { type: "top-key", key: key }).catch(function () {});
    });
    return;
  }

  if (msg.type === "query-site") {
    readSite(sender.tab.id).then(sendResponse).catch(function () {
      sendResponse({ ready: false });
    });
    return true;
  }

  if (msg.type === "tab-state") {
    readArmed().then(function (map) {
      sendResponse({
        tabId: sender.tab.id,
        armedSite: map[String(sender.tab.id)] || null
      });
    }).catch(function () {
      sendResponse({ tabId: sender.tab.id, armedSite: null });
    });
    return true;
  }

  if (msg.type === "set-armed") {
    var armedSite = typeof msg.site === "string" && msg.site ? msg.site : null;
    writeArmed(sender.tab.id, armedSite);
    return;
  }

  if (msg.type === "open") {
    var href = httpUrl(msg.href);
    if (!href) return;
    if (msg.sameTab) {
      chrome.tabs.update(sender.tab.id, { url: href }).catch(function () {
        chrome.tabs.create({ url: href, openerTabId: sender.tab.id });
      });
    } else {
      chrome.tabs.create({ url: href, openerTabId: sender.tab.id });
    }
    return;
  }

  if (msg.type === "blocked") {
    var blockedHref = httpUrl(msg.href);
    if (!blockedHref) return;
    bumpBadge(sender.tab.id);
    if (!msg.fromTop) {
      chrome.tabs.sendMessage(sender.tab.id, {
        type: "show-toast",
        href: blockedHref
      }).catch(function () {});
    }
  }
});
