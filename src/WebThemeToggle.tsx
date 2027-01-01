import { Capacitor } from "@capacitor/core";
import { useEffect, useState } from "react";

type WebTheme = "light" | "dark";
const STORAGE_KEY = "vcv-color-theme";
function savedTheme(): WebTheme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch { return null; }
}
const systemTheme = (): WebTheme =>
  typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
function applyTheme(theme: WebTheme) {
  const root = document.documentElement;
  root.setAttribute("data-tech-web", "");
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === "dark" ? "#202125" : "#ffffff";
}
export function initializeWebTheme() {
  if (!Capacitor.isNativePlatform()) applyTheme(savedTheme() ?? systemTheme());
}
export default function WebThemeToggle() {
  const [theme, setTheme] = useState<WebTheme>(() => savedTheme() ?? systemTheme());
  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    applyTheme(theme);
    const media = matchMedia("(prefers-color-scheme: dark)");
    const changed = () => { if (!savedTheme()) setTheme(systemTheme()); };
    media.addEventListener?.("change", changed);
    return () => media.removeEventListener?.("change", changed);
  }, [theme]);
  if (Capacitor.isNativePlatform()) return null;
  return (
    <button type="button" className="tech-theme-toggle"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={theme === "dark"}
      onClick={() => {
        const next = theme === "dark" ? "light" : "dark";
        try { localStorage.setItem(STORAGE_KEY, next); } catch {}
        setTheme(next);
      }}>
      <span aria-hidden="true" className="tech-theme-icon">{theme === "dark" ? "☼" : "◐"}</span>
      <span className="tech-theme-label">{theme === "dark" ? "Light" : "Dark"}</span>
    </button>
  );
}
