import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./index.css"; // sesuaikan: index.css atau App.css, mana pun yang berisi @import "tailwindcss"
import { logSystemError } from "./lib/logger";

window.addEventListener("error", (event) => {
  void logSystemError("window.error", event.error ?? event.message);
});
window.addEventListener("unhandledrejection", (event) => {
  void logSystemError("unhandledrejection", event.reason);
});

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);