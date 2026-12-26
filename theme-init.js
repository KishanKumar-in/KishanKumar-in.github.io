/* Synchronous pre-paint theme resolver (CSP script-src 'self' compliant, zero inline script) */
(function () {
  try {
    var saved = localStorage.getItem("kk-theme");
    var theme = saved === "dark" || saved === "light" ? saved : "light";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "light");
  }
})();
