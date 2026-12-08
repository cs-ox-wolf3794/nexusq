import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./App.tsx";
import { loadLanguage } from "./lib/i18n";
import { locale } from "./lib/preferences";

// A saved non-English preference loads its dictionary chunk before first paint, so
// the UI never flashes English copy. loadLanguage never rejects.
<<<<<<< HEAD
// Offline shell + content-addressed data cache. Production only: in dev a worker would
// serve stale modules. Registration failure is non-fatal (the app works without it).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {});
  });
}

=======
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143
void loadLanguage(locale()).then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
