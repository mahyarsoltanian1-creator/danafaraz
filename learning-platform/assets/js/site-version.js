/* DanaFaraz site version — keep the current release number here only. */
(() => {
  "use strict";

  const VERSION = "0.3.2";
  const versionLabel = `نسخه ${VERSION}`;

  document.documentElement.dataset.siteVersion = VERSION;

  const topbar = document.querySelector(".topbar");
  if (topbar && !topbar.querySelector(".df-version-top")) {
    const topBadge = document.createElement("span");
    topBadge.className = "df-version-top";
    topBadge.textContent = `v${VERSION}`;
    topBadge.setAttribute("aria-label", versionLabel);
    topBadge.title = versionLabel;
    topbar.appendChild(topBadge);
  }

  const footer = document.querySelector("footer");
  if (footer && !footer.querySelector(".df-version-bottom")) {
    const footerBadge = document.createElement("span");
    footerBadge.className = "df-version-bottom";
    footerBadge.textContent = `${versionLabel} · دانا فراز`;
    footer.appendChild(footerBadge);
  }

  let versionMeta = document.querySelector('meta[name="application-version"]');
  if (!versionMeta) {
    versionMeta = document.createElement("meta");
    versionMeta.name = "application-version";
    document.head.appendChild(versionMeta);
  }
  versionMeta.content = VERSION;
})();

[executed on device: ms (9749a580-70e6-4e32-a6f5-3c5f5eb1a288)]