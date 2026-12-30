import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/bricolage-grotesque";
// Before the app, so that the styles of each part can build on these.
import "./styles/theme/colors.css";
import "./styles/theme/typography.css";
import "./styles/index.css";
import { App } from "./App.tsx";
import { savedTheme, showTheme } from "@/styles/theme/theme.ts";

const root = document.getElementById("root");
if (!root) throw new Error("The page has no #root element");

showTheme(savedTheme());
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
