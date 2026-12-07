import { isTauri } from "@tauri-apps/api/core";
import "./style.css";

const status = document.querySelector("#runtime-status");
status.textContent = isTauri()
  ? "TAURI RUNTIME · CONNECTED"
  : "BROWSER PREVIEW · NO NATIVE BRIDGE";
