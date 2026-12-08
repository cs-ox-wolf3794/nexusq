import { Component, type ErrorInfo, type ReactNode } from "react";
import { t } from "../lib/i18n";

/** Last-resort boundary around the whole app. Workspace failures are caught lower down
 *  (AnalysisBoundary keeps navigation alive); this one only renders when the shell
 *  itself cannot render, so the user still gets a way back instead of a blank page. */
export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("NexusQ app error", error, info.componentStack);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="app-crash" role="alert">
        <h1>{t("NexusQ could not start")}</h1>
        <p>
          {t(
            "A new version may have been published while this page was open, or the connection failed. Your saved settings, watchlist and links are kept.",
          )}
        </p>
        <button
          type="button"
          className="btn btn-primary btn-md"
          onClick={() => {
            const next = new URL(window.location.href);
            next.searchParams.set("app_refresh", String(Date.now()));
            window.location.replace(next.href);
          }}
        >
          {t("Reload the latest app")}
        </button>
      </main>
    );
  }
}
