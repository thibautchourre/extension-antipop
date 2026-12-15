var AntipopDomain = (function () {
  function canonicalHost(input) {
    if (input == null) return null;
    var raw = String(input).trim().toLowerCase().replace(/\.$/, "");
    if (!raw || raw.charAt(0) === "." || raw.indexOf("..") !== -1) return null;
    if (/[\s/?#@\\]/.test(raw)) return null;
    if (raw.indexOf(":") !== -1 && raw.charAt(0) !== "[") raw = "[" + raw + "]";
    try {
      var hostname = new URL("http://" + raw).hostname;
      if (!hostname || hostname.charAt(0) === ".") return null;
      return hostname;
    } catch (error) {
      return null;
    }
  }

  function isIpv4(host) {
    return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
  }

  function isIpv6(host) {
    return host.indexOf(":") !== -1;
  }

  function publicSuffixLabels(parts) {
    antipopLoadSets();
    var count = parts.length;
    var normalLen = 1;
    var exceptionLen = 0;
    var len;
    var slice;

    for (len = count; len >= 2; len--) {
      slice = parts.slice(count - len).join(".");
      if (ANTIPOP_EXC.has(slice)) {
        exceptionLen = len;
        break;
      }
    }

    for (len = count; len >= 2; len--) {
      slice = parts.slice(count - len).join(".");
      if (ANTIPOP_EXACT.has(slice)) {
        if (len > normalLen) normalLen = len;
        break;
      }
    }

    for (len = count - 1; len >= 1; len--) {
      slice = parts.slice(count - len).join(".");
      if (ANTIPOP_WILD.has(slice)) {
        if (len + 1 > normalLen) normalLen = len + 1;
        break;
      }
    }

    if (exceptionLen) return exceptionLen - 1;
    return normalLen;
  }

  function registrableFromHost(host) {
    if (isIpv4(host) || isIpv6(host)) return host;
    var parts = host.split(".");
    if (!parts.length || parts.some(function (part) { return !part; })) return null;
    var suffixLabels = publicSuffixLabels(parts);
    var regLen = suffixLabels + 1;
    if (parts.length < regLen) return null;
    return parts.slice(parts.length - regLen).join(".");
  }

  function registrableDomain(hostname) {
    var host = canonicalHost(hostname);
    if (!host) return null;
    return registrableFromHost(host);
  }

  function siteKey(hostname) {
    var host = canonicalHost(hostname);
    if (!host) return null;
    return registrableFromHost(host) || host;
  }

  function externalToKey(rawHref, baseHref, hereKey) {
    var url;
    try {
      url = new URL(rawHref, baseHref);
    } catch (error) {
      return null;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    var there = siteKey(url.hostname);
    if (!there) return null;
    if (hereKey && hereKey === there) return null;
    return { href: url.href, host: url.hostname };
  }

  function externalDestination(rawHref, baseHref, pageHostname) {
    return externalToKey(rawHref, baseHref, siteKey(pageHostname));
  }

  return {
    canonicalHost: canonicalHost,
    registrableDomain: registrableDomain,
    siteKey: siteKey,
    externalToKey: externalToKey,
    externalDestination: externalDestination
  };
})();
