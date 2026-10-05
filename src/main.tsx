import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Bootstrap user prefs (theme + discreet) before render
try {
  const raw = localStorage.getItem("fb_prefs");
  const prefs = raw ? JSON.parse(raw) : {};
  if (prefs.theme === "light") document.documentElement.classList.add("light");
  if (prefs.discreetMode) document.documentElement.classList.add("discreet");
} catch {}

createRoot(document.getElementById("root")!).render(<App />);
