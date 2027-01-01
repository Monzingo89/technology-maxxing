import { Capacitor } from "@capacitor/core";
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./web-brand.css";
import { initializeWebTheme } from "./WebThemeToggle";

if (!Capacitor.isNativePlatform()) {
  initializeWebTheme();
  const updateWebPalette = () => {
    const path = window.location.pathname.replace(/\/+$/, "");
    const view = window.location.hash.slice(1).split("?")[0];
    const exclude =
      /^\/(?:privacy-policy|terms-of-service|support|tech-tok-app)(?:\/|$)/.test(
        path,
      ) || /^(?:privacy|terms|support)$/.test(view);
    document.documentElement.toggleAttribute("data-vcv-web", !exclude);
  };
  updateWebPalette();
  window.addEventListener("hashchange", updateWebPalette);
}
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <main className="crash">
        <h1>Let’s get you back to the library.</h1>
        <p>Something interrupted this page. Reload to continue learning.</p>
        <button onClick={() => location.reload()}>Reload</button>
        <a href="./library.html">Open the Knowledge Library</a>
      </main>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
