/* Synchronous pre-paint theme resolver (default Obsidian Studio Dark; CSP script-src 'self' safe) */
(function () {
  try {
    var saved = localStorage.getItem("kk-theme-v3");
    var theme = saved === "light" || saved === "dark" ? saved : "dark";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();
