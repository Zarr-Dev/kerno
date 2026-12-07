import "./style.css";

const status = document.querySelector("#runtime-status");

try {
  const { isTauri } = await import("@tauri-apps/api/core");
  status.textContent = isTauri() ? "TAURI RUNTIME · CONNECTED" : "BROWSER PREVIEW · NO NATIVE BRIDGE";
} catch {
  status.textContent = "BROWSER PREVIEW · NO NATIVE BRIDGE";
}
