import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { THEME, TonConnectUIProvider } from "@tonconnect/ui-react";

import App from "@/App";
import Toast from "@/components/Toast/index.tsx";

// Демо-диагностика: ошибки боевой сборки уходят на демо-сервер (в dev не включается)
if (import.meta.env.PROD) {
  const report = (kind: string, msg: string) => {
    try { navigator.sendBeacon("/__log", JSON.stringify({ kind, msg: String(msg).slice(0, 400), ua: navigator.userAgent.slice(0, 120) })); } catch { /* ignore */ }
  };
  window.addEventListener("error", (e) => report("error", e.message));
  window.addEventListener("unhandledrejection", (e) => report("rejection", (e.reason && e.reason.message) || String(e.reason)));
}

// Кэш картинок подарков на устройстве (public/sw.js)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

const rootElement = document.getElementById("root");

createRoot(rootElement!).render(
  <StrictMode>
    <TonConnectUIProvider
      manifestUrl={`${window.location.origin}/tonconnect-manifest.json`}
      uiPreferences={{
        theme: THEME.DARK,
      }}
    >
      <BrowserRouter>
        <App />
        <Toast />
      </BrowserRouter>
    </TonConnectUIProvider>
  </StrictMode>
);