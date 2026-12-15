import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import { applyInitialTheme } from "./lib/ui";
import App from "./App";
import { portal } from "./lib/portal";
import "./theme.css";
import "./styles.css";
import "./auth.css";
import "./revamp.css";
import "./dash.css";
import { initBackdrop } from "./lib/backdrop";

applyInitialTheme();
initBackdrop();
document.title = `${portal.name} · ZeeCare`;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
