# AntiPop

Chromium extension (Chrome, Brave, Edge, and others) that blocks links leaving the site, only on the tab where you turn it on.

It is a good fit for streaming sites: most of their ads open another domain, as a popup or a new tab. AntiPop stops those without touching the rest of the browser. Off by default. Closing the tab or the browser turns it off.

## Install

1. Open `chrome://extensions`, `brave://extensions`, or `edge://extensions`.
2. Turn on Developer mode.
3. Click **Load unpacked** and select this folder.

Requires Chrome 111 or newer.

## Use

1. Open the site you want to filter.
2. Click the AntiPop icon and switch it on, or press **Alt+Shift+L**.
3. The filter applies to that tab only, and only while you stay on the same site.

Change the shortcut at `chrome://extensions/shortcuts` (or the Brave / Edge equivalent).

A blocked link increments a badge on the icon and shows a short toast with **Open anyway**. Escape dismisses the toast. The badge resets on each page load.

Browser pages (`chrome://`, `brave://`, `edge://`) and local files cannot be filtered.

## What is blocked

A “site” is the registrable domain (Public Suffix List). `docs.example.com` and `www.example.com` are the same site. A link to `other-site.com` is blocked.

While AntiPop is on for the tab, it blocks:

- clicks, middle-clicks, Ctrl/Cmd/Shift+clicks, and `target="_blank"` links to another site;
- `window.open` calls to another site.

Same-site links, anchors, `mailto:`, and anything that is not `http` or `https` are left alone. Video ads played inside the page are not affected — only navigations and popups that leave the site.

## License

Extension code: [MIT](LICENSE).

Public suffix data in `psl-data.js` and `main-world.js` comes from the [Public Suffix List](https://publicsuffix.org/) and stays under the [Mozilla Public License 2.0](https://mozilla.org/MPL/2.0/).
