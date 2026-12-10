(function (global) {
  "use strict";

  const STORAGE_KEY = "structhub-lang";
  const SUPPORTED_LANGS = ["ko", "en"];

  let currentLang = "ko";
  let pageTranslations = { ko: {}, en: {} };
  let onChangeCallbacks = [];

  function normalizeLang(value) {
    if (!value || typeof value !== "string") return null;
    const lower = value.trim().toLowerCase();
    if (lower.startsWith("ko")) return "ko";
    if (lower.startsWith("en")) return "en";
    return null;
  }

  function getQueryLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      return normalizeLang(params.get("lang"));
    } catch {
      return null;
    }
  }

  function getStoredLang() {
    try {
      return normalizeLang(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  }

  function saveStoredLang(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors (e.g., private browsing or restricted contexts)
    }
  }

  function getBrowserLang() {
    try {
      const langs = navigator.languages && navigator.languages.length
        ? navigator.languages
        : [navigator.language || navigator.userLanguage || "ko"];
      for (const l of langs) {
        const normalized = normalizeLang(l);
        if (normalized) return normalized;
      }
    } catch {
      // Ignore
    }
    return "en";
  }

  function detectInitialLang() {
    return getQueryLang() || getStoredLang() || getBrowserLang() || "ko";
  }

  function formatTemplate(str, params) {
    if (!params) return str;
    return String(str).replace(/\{(\w+)\}/g, (_, key) =>
      Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : `{${key}}`
    );
  }

  function t(key, params) {
    const dict = pageTranslations[currentLang] || {};
    const fallbackDict = pageTranslations.ko || {};
    const raw = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : (Object.prototype.hasOwnProperty.call(fallbackDict, key) ? fallbackDict[key] : key);
    return formatTemplate(raw, params);
  }

  function syncInternalLinks() {
    const links = document.querySelectorAll("a[href]");
    links.forEach((link) => {
      const rawHref = link.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("javascript:") ||
        /^https?:\/\//i.test(rawHref)
      ) {
        return;
      }
      const [pathAndQuery, hash] = rawHref.split("#");
      const [pathname, query] = pathAndQuery.split("?");
      if (!pathname.endsWith(".html")) return;

      const params = new URLSearchParams(query || "");
      params.set("lang", currentLang);
      const nextHref = `${pathname}?${params.toString()}${hash ? "#" + hash : ""}`;
      link.setAttribute("href", nextHref);
    });
  }

  function updateUrlParam(lang) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", lang);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // Ignore on restricted schemes
    }
  }

  function updateSwitcherButtons() {
    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      const btnLang = btn.getAttribute("data-lang-btn");
      const isActive = btnLang === currentLang;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function applyDomTranslations() {
    document.documentElement.lang = currentLang;

    const titleText = t("meta.title");
    if (titleText && titleText !== "meta.title") {
      document.title = titleText;
    }

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      const descText = t("meta.description");
      if (descText && descText !== "meta.description") {
        descMeta.setAttribute("content", descText);
      }
    }

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key));
    });

    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      if (key) el.setAttribute("title", t(key));
    });

    document.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria-label");
      if (key) el.setAttribute("aria-label", t(key));
    });

    updateSwitcherButtons();
    syncInternalLinks();
  }

  function setLang(lang, options) {
    const normalized = normalizeLang(lang);
    if (!normalized || !SUPPORTED_LANGS.includes(normalized)) return;

    const opts = options || {};
    currentLang = normalized;
    saveStoredLang(currentLang);
    if (opts.updateUrl !== false) {
      updateUrlParam(currentLang);
    }

    applyDomTranslations();
    onChangeCallbacks.forEach((cb) => {
      try {
        cb(currentLang);
      } catch (err) {
        console.error(err);
      }
    });
  }

  function bindSwitcherButtons() {
    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-lang-btn");
        if (lang && lang !== currentLang) {
          setLang(lang);
        }
      });
    });
  }

  function init(config) {
    const cfg = config || {};
    pageTranslations = cfg.translations || { ko: {}, en: {} };
    onChangeCallbacks = cfg.onChange ? [cfg.onChange] : [];

    currentLang = detectInitialLang();
    saveStoredLang(currentLang);
    bindSwitcherButtons();
    applyDomTranslations();
    onChangeCallbacks.forEach((cb) => {
      try {
        cb(currentLang);
      } catch (err) {
        console.error(err);
      }
    });
  }

  global.SiteI18n = {
    init,
    t,
    setLang,
    getLang: function () {
      return currentLang;
    },
    syncInternalLinks
  };
})(window);
