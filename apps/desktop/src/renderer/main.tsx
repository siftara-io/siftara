import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/bricolage-grotesque";
import { App } from "./App.tsx";
import "./theme/colors.css";
import "./index.css";
import { savedTheme, showTheme } from "@/theme/theme.ts";

const root = document.getElementById("root");
if (!root) throw new Error("The page has no #root element");

showTheme(savedTheme());
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
