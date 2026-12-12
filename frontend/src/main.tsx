import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Archivo with its width axis (62-125%) as well as weight, for the condensed poster type.
import "@fontsource-variable/archivo/wdth.css";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
