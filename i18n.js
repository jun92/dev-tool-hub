(function () {
  "use strict";

  const STORAGE_KEY = "snowynight-lang";

  function saveStoredLang(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  // Handle legacy ?lang=en or ?lang=ko query parameters cleanly (never auto-redirect bots without explicit query param)
  try {
    const params = new URLSearchParams(window.location.search);
    const queryLang = (params.get("lang") || "").trim().toLowerCase();
    const docLang = (document.documentElement.lang || "ko").toLowerCase();

    if (queryLang === "en" && docLang.startsWith("ko")) {
      saveStoredLang("en");
      const altEn = document.querySelector('link[rel="alternate"][hreflang="en"]');
      const fileName = window.location.pathname.split("/").pop() || "index.html";
      window.location.replace(altEn && window.location.protocol.startsWith("http")
        ? `en/${fileName}`
        : `en/${fileName}`);
      return;
    }
    if (queryLang === "ko" && docLang.startsWith("en")) {
      saveStoredLang("ko");
      const fileName = window.location.pathname.split("/").pop() || "index.html";
      window.location.replace(`../${fileName}`);
      return;
    }
  } catch {
    // Ignore URL parse errors
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".lang-switcher a[hreflang]").forEach(function (link) {
      link.addEventListener("click", function () {
        const targetLang = link.getAttribute("hreflang");
        if (targetLang === "ko" || targetLang === "en") {
          saveStoredLang(targetLang);
        }
      });
    });
  });
})();
