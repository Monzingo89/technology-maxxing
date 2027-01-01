(() => {
  if (window.Capacitor?.isNativePlatform?.()) return;
  const key = "vcv-color-theme";
  const media = window.matchMedia?.("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  root.setAttribute("data-tech-web", "");
  function saved() { try { const t = localStorage.getItem(key); return t === "dark" || t === "light" ? t : null; } catch { return null; } }
  let theme = saved() ?? (media?.matches ? "dark" : "light");
  function apply(next) {
    theme = next;
    root.dataset.theme = next;
    root.style.colorScheme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === "dark" ? "#202125" : "#ffffff";
    document.querySelectorAll(".tech-theme-toggle").forEach(button => {
      button.setAttribute("aria-pressed", String(next === "dark"));
      button.setAttribute("aria-label", next === "dark" ? "Switch to light mode" : "Switch to dark mode");
      button.querySelector(".tech-theme-label").textContent = next === "dark" ? "Light" : "Dark";
      button.querySelector(".tech-theme-icon").textContent = next === "dark" ? "☼" : "◐";
    });
  }
  apply(theme);
  document.addEventListener("DOMContentLoaded", () => {
    apply(theme);
    document.querySelectorAll(".tech-theme-toggle").forEach(button => button.addEventListener("click", () => {
      apply(theme === "dark" ? "light" : "dark");
      try { localStorage.setItem(key, theme); } catch {}
    }));
  });
  media?.addEventListener?.("change", () => { if (!saved()) apply(media.matches ? "dark" : "light"); });
})();
