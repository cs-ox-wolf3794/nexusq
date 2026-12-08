import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./theme.css";
import "./workspace.css";
import "./research-system.css";
import "./nexsum.css";
import './preferences.css';
import App from "./App.tsx";
import { loadLanguage } from "./lib/i18n";
import { locale } from "./lib/preferences";

// A saved non-English preference loads its dictionary chunk before first paint, so
// the UI never flashes English copy. loadLanguage never rejects.
void loadLanguage(locale()).then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
