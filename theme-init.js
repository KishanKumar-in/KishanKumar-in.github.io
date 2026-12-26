/* Synchronous pre-paint soft light palette resolver (NO dark themes; CSP script-src 'self' safe) */
(function () {
  var ALLOWED = { pearl: 1, sage: 1, sky: 1, blush: 1 };
  try {
    var saved = localStorage.getItem("kk-palette-v4");
    var palette = saved && ALLOWED[saved] ? saved : "pearl";
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.setAttribute("data-palette", palette);
    try { localStorage.removeItem("kk-theme-v3"); } catch (e2) { /* ignore */ }
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.setAttribute("data-palette", "pearl");
  }
})();
