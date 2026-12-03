(() => {
  "use strict";
  const DB_NAME = "kerno-workspaces";
  const PREF_KEY = "kerno-aero-virtual-lab";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const DEVICE_TYPES = ["modern", "crt", "tv", "tablet", "phone", "projector"];
  const DEVICES = {
    modern: ["Monitor modern", "16:9"], crt: ["Monitor tabung / CRT", "4:3"],
    tv: ["Televisi", "16:9"], tablet: ["Tablet", "4:3"],
    phone: ["Handphone", "9:19"], projector: ["Proyektor", "16:9"]
  };
  const DEFAULTS = { aero: true, aeroLevel: "soft", device: "modern", deviceScale: 100, linuxProfile: "x86_64", linuxConfigText: "" };
  let prefs = { ...DEFAULTS }, dbPromise = null, saveTimer = null, diagnosticRun = 0;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("IndexedDB tidak tersedia."));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("projects")) db.createObjectStore("projects", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
      };
      req.onsuccess = () => { req.result.onversionchange = () => req.result.close(); resolve(req.result); };
      req.onerror = () => reject(req.error || new Error("Penyimpanan Kerno tidak dapat dibuka."));
    });
    return dbPromise;
  }

  async function loadPrefs() {
    try {
      const db = await openDb();
      const record = await new Promise((resolve, reject) => {
        const tx = db.transaction("meta", "readonly"), req = tx.objectStore("meta").get(PREF_KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (record && record.value) prefs = { ...DEFAULTS, ...record.value };
    } catch (error) { console.warn("[Kerno] Visual preferences:", error); }
    applyPrefs();
  }

  function savePrefs() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const db = await openDb();
        await new Promise((resolve, reject) => {
          const tx = db.transaction("meta", "readwrite");
          tx.objectStore("meta").put({ key: PREF_KEY, value: prefs });
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error || new Error("Penyimpanan dibatalkan."));
        });
      } catch (error) { console.warn("[Kerno] Visual preferences not saved:", error); }
    }, 180);
  }

  function themeNow() {
    return document.body.classList.contains("monochrome-theme") ? "mono" :
      document.body.classList.contains("light-theme") ? "light" : "dark";
  }

  function chooseTheme(theme) {
    if (!["dark", "light", "mono"].includes(theme)) return;
    const cycle = $("#themeToggleApp") || $("#themeToggleWelcome");
    if (!cycle) return;
    let guard = 0;
    while (themeNow() !== theme && guard++ < 3) cycle.click();
    syncThemeButtons();
  }

  function syncThemeButtons() {
    const theme = themeNow();
    $$("[data-kerno-theme]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kernoTheme === theme)));
  }

  function applyPrefs() {
    document.body.classList.toggle("kerno-aero-enabled", Boolean(prefs.aero));
    document.body.dataset.kernoAeroLevel = prefs.aeroLevel === "glass" ? "glass" : "soft";
    syncThemeButtons();
    syncAeroButton();
    applyDevice();
  }

  function syncAeroButton() {
    const b = $("[data-kerno-aero-toggle]");
    if (!b) return;
    b.textContent = prefs.aero ? "Aero aktif" : "Aero nonaktif";
    b.setAttribute("aria-pressed", String(Boolean(prefs.aero)));
  }

  function injectFeatureCards() {
    const actions = $(".welcome-actions");
    if (!actions || $("#kernoFeatureStrip")) return;
    const section = document.createElement("section");
    section.id = "kernoFeatureStrip";
    section.className = "kerno-feature-strip";
    section.setAttribute("aria-label", "Kerno Virtual Labs");
    section.innerHTML =
      '<button class="kerno-feature-card" type="button" data-kerno-open="diagnostics"><span class="kerno-feature-icon">⌁</span><strong>Tes diagnostik</strong><p>Periksa browser, Local Service, perangkat host, toolchain, dan QEMU.</p><span>Jalankan pemeriksaan →</span></button>' +
      '<button class="kerno-feature-card" type="button" data-kerno-open="devices"><span class="kerno-feature-icon">▣</span><strong>Virtual display lab</strong><p>Preview monitor CRT, televisi, monitor modern, tablet, dan handphone.</p><span>Lihat profil layar →</span></button>' +
      '<button class="kerno-feature-card" type="button" data-kerno-open="architecture"><span class="kerno-feature-icon">⌬</span><strong>Kesiapan arsitektur</strong><p>Bedakan target dengan jalur build native dan target scaffold.</p><span>Tinjau target →</span></button>' +
      '<button class="kerno-feature-card" type="button" data-kerno-open="linux"><span class="kerno-feature-icon">🐧</span><strong>Linux kernel prep</strong><p>Kelola seed .config, pemeriksaan dasar, dan starter Kbuild.</p><span>Buka Linux lab →</span></button>';
    actions.insertAdjacentElement("afterend", section);
  }

  function injectDock() {
    if ($("#kernoAeroDock")) return;
    const dock = document.createElement("div");
    dock.id = "kernoAeroDock";
    dock.className = "kerno-aero-dock";
    dock.innerHTML =
      '<div class="kerno-aero-panel" id="kernoAeroPanel" hidden>' +
        '<div class="kerno-dock-heading"><strong>KERNO QUICK PANEL</strong><small>VISUAL / LABS</small></div>' +
        '<span class="kerno-dock-label">Tema seluruh website</span>' +
        '<div class="kerno-theme-options" role="group" aria-label="Pilih tema website">' +
          '<button type="button" data-kerno-theme="dark" aria-pressed="false">Gelap</button>' +
          '<button type="button" data-kerno-theme="light" aria-pressed="false">Terang</button>' +
          '<button type="button" data-kerno-theme="mono" aria-pressed="false">B/W</button>' +
        '</div>' +
        '<span class="kerno-dock-label">Efek antarmuka</span>' +
        '<button class="kerno-dock-action" type="button" data-kerno-aero-toggle aria-pressed="true">Aero aktif</button>' +
        '<button class="kerno-dock-action" type="button" data-kerno-open="diagnostics">Tes diagnostik & kesiapan host</button>' +
        '<button class="kerno-dock-action" type="button" data-kerno-open="devices">Virtual display lab</button>' +
        '<button class="kerno-dock-action" type="button" data-kerno-open="linux">Linux kernel preparation</button>' +
      '</div>' +
      '<button class="kerno-aero-trigger" id="kernoAeroTrigger" type="button" aria-expanded="false" aria-controls="kernoAeroPanel"><span class="kerno-dock-glyph">✧</span><span>Quick panel</span></button>';
    document.body.append(dock);
  }

  function injectDeviceControls() {
    const viewport = $("#machineViewport");
    if (!viewport || $("#kernoDeviceToolbar")) return;
    const bar = document.createElement("div");
    bar.id = "kernoDeviceToolbar";
    bar.className = "kerno-device-toolbar";
    bar.innerHTML =
      '<div class="kerno-device-toolbar-label"><strong>PROFIL BINGKAI VIRTUAL</strong><small id="kernoDeviceSelectionNote">Monitor modern · 16:9</small></div>' +
      '<div class="kerno-device-choices" role="group" aria-label="Pilih bentuk perangkat virtual">' +
        '<button type="button" data-kerno-device="modern" aria-pressed="true">Monitor</button>' +
        '<button type="button" data-kerno-device="crt" aria-pressed="false">CRT</button>' +
        '<button type="button" data-kerno-device="tv" aria-pressed="false">TV</button>' +
        '<button type="button" data-kerno-device="tablet" aria-pressed="false">Tablet</button>' +
        '<button type="button" data-kerno-device="phone" aria-pressed="false">HP</button>' +
        '<button type="button" data-kerno-device="projector" aria-pressed="false">Proyektor</button>' +
      '</div>' +
      '<label class="kerno-device-size">Skala <input id="kernoDeviceScale" type="range" min="70" max="110" step="5" value="100"><output id="kernoDeviceScaleValue">100%</output></label>' +
      '<button class="kerno-device-fullscreen" type="button" data-kerno-device-fullscreen aria-label="Layar penuh" title="Layar penuh">⛶</button>';
    viewport.insertAdjacentElement("beforebegin", bar);
    const note = document.createElement("small");
    note.className = "kerno-device-note";
    note.textContent = "Bingkai dan skala viewport saja; resolusi guest QEMU tidak berubah. Resolusi aktual mengikuti konfigurasi display di guest dan QEMU.";
    bar.insertAdjacentElement("afterend", note);
  }

  function injectTools() {
    if ($("#kernoToolsOverlay")) return;
    const overlay = document.createElement("div");
    overlay.id = "kernoToolsOverlay";
    overlay.className = "kerno-tools-overlay hidden";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML =
      '<section class="kerno-tool-dialog" role="dialog" aria-modal="true" aria-labelledby="kernoToolsTitle">' +
        '<header class="kerno-tool-header"><div class="kerno-tool-title"><small>KERNO / ENGINEERING LABS</small><strong id="kernoToolsTitle">Virtual labs & diagnostics</strong></div><button type="button" class="kerno-tool-close" data-kerno-close aria-label="Tutup panel">×</button></header>' +
        '<nav class="kerno-tool-tabs" role="tablist" aria-label="Kerno tools">' +
          '<button type="button" role="tab" data-kerno-tab="diagnostics" aria-selected="true">Diagnostik</button>' +
          '<button type="button" role="tab" data-kerno-tab="devices" aria-selected="false">Virtual display</button>' +
          '<button type="button" role="tab" data-kerno-tab="architecture" aria-selected="false">Arsitektur</button>' +
          '<button type="button" role="tab" data-kerno-tab="linux" aria-selected="false">Linux kernel</button>' +
        '</nav>' +
        '<div class="kerno-tool-content">' +
          '<section class="kerno-tool-pane" data-kerno-pane="diagnostics">' +
            '<h3>Diagnostik sistem dan toolchain</h3><p>Pemeriksaan browser berjalan langsung. Hardware host, executable native, dan QEMU diperiksa melalui Kerno Local Service yang aktif dan sudah dipasangkan.</p>' +
            '<div class="kerno-tool-actions"><button class="primary-button" type="button" data-kerno-run-diagnostics>Jalankan tes diagnostik</button><span class="kerno-tool-subtle" id="kernoDiagnosticTimestamp">Belum ada pemeriksaan.</span></div>' +
            '<div id="kernoDiagnosticSummary" class="kerno-tool-note">Jalankan tes untuk memeriksa kapabilitas browser dan layanan lokal.</div><div id="kernoDiagnosticResults" class="kerno-diagnostic-grid" aria-live="polite"></div>' +
          '</section>' +
          '<section class="kerno-tool-pane hidden" data-kerno-pane="devices">' +
            '<h3>Virtual display profiles</h3><p>Pilih profil yang dipakai oleh preview ini dan bingkai viewport tab Machine. Preview hanya memperlihatkan frame; output guest nyata tetap berasal dari QEMU.</p>' +
            '<div class="kerno-tool-actions kerno-device-choices" role="group" aria-label="Pilih profil preview">' +
              '<button type="button" data-kerno-device="modern" aria-pressed="true">Monitor modern</button><button type="button" data-kerno-device="crt" aria-pressed="false">Monitor CRT</button><button type="button" data-kerno-device="tv" aria-pressed="false">Televisi</button><button type="button" data-kerno-device="tablet" aria-pressed="false">Tablet</button><button type="button" data-kerno-device="phone" aria-pressed="false">Handphone</button><button type="button" data-kerno-device="projector" aria-pressed="false">Proyektor</button>' +
            '</div>' +
            '<div class="kerno-device-preview-wrap"><div class="kerno-device-preview kerno-device-preview-modern" id="kernoDevicePreview"><div class="kerno-device-preview-screen"><div class="kerno-preview-top"><strong>KERNO / VIRTUAL DISPLAY</strong><span id="kernoPreviewRatio">16:9</span></div><div class="kerno-preview-code" aria-hidden="true"><i></i><i></i><i></i></div><div class="kerno-preview-status" id="kernoPreviewDeviceName">Monitor modern · Preview frame</div></div></div></div>' +
            '<div class="kerno-tool-note">Bentuk layar tidak memaksa resolusi guest menjadi resolusi ponsel atau tablet. Untuk menguji resolusi berbeda, atur mode display di dalam guest atau parameter QEMU yang sesuai.</div>' +
          '</section>' +
          '<section class="kerno-tool-pane hidden" data-kerno-pane="architecture">' +
            '<h3>Kesiapan target arsitektur</h3><p>Scaffold berarti struktur awal dapat dibuat dan diedit, bukan berarti target sudah dapat menghasilkan ISO bootable lewat pipeline native Kerno.</p>' +
            '<div class="kerno-architecture-grid">' +
              '<article class="kerno-architecture-card native"><strong>x86_64</strong><span>Jalur native tersedia</span><p>BIOS + GRUB + Multiboot2. Memerlukan NASM, cross GCC/G++, linker, grub-mkrescue, xorriso, dan QEMU.</p></article>' +
              '<article class="kerno-architecture-card scaffold"><strong>i686</strong><span>Scaffold saja</span><p>Konfigurasi awal tersedia; build dan validasi boot native belum dinyatakan siap.</p></article>' +
              '<article class="kerno-architecture-card scaffold"><strong>AArch64</strong><span>Scaffold saja</span><p>Masih memerlukan entry point, firmware, linker layout, toolchain, dan uji boot khusus.</p></article>' +
              '<article class="kerno-architecture-card scaffold"><strong>RISC-V</strong><span>Scaffold saja</span><p>Masih memerlukan boot flow, platform QEMU, cross-compiler, serta validasi firmware dan ELF.</p></article>' +
            '</div><div class="kerno-tool-note" id="kernoActiveTargetNote">Target aktif akan ditampilkan ketika workspace terbuka.</div>' +
          '</section>' +
          '<section class="kerno-tool-pane hidden" data-kerno-pane="linux">' +
            '<h3>Linux kernel preparation</h3><p>Alat ini menyiapkan seed konfigurasi, pemeriksaan statis .config, dan starter external module berbasis Kbuild. Kerno belum menjalankan build kernel Linux penuh melalui Local Service.</p>' +
            '<div class="kerno-linux-checklist">' +
              '<div class="kerno-linux-check ready"><i></i><div><strong>Editor seed .config</strong><small>Buat, impor, sunting, dan ekspor file konfigurasi.</small></div></div>' +
              '<div class="kerno-linux-check ready"><i></i><div><strong>Static config sanity</strong><small>Periksa duplikasi, format dasar, dan opsi arsitektur umum.</small></div></div>' +
              '<div class="kerno-linux-check ready"><i></i><div><strong>External module starter</strong><small>Ekspor source C, Kbuild, Makefile, dan petunjuk build.</small></div></div>' +
              '<div class="kerno-linux-check"><i></i><div><strong>Native Linux build integration</strong><small>Belum terhubung ke pipeline Local Service Kerno.</small></div></div>' +
              '<div class="kerno-linux-check"><i></i><div><strong>Kconfig / olddefconfig</strong><small>Validasi resmi perlu dijalankan pada source tree kernel target.</small></div></div>' +
              '<div class="kerno-linux-check"><i></i><div><strong>Boot & kernel log workflow</strong><small>Integrasi QEMU Linux dan analisis log masih roadmap.</small></div></div>' +
            '</div>' +
            '<div class="kerno-linux-toolbar"><label class="kerno-tool-subtle" for="kernoLinuxProfile">Profil seed</label><select id="kernoLinuxProfile"><option value="x86_64">x86_64 · QEMU PC</option><option value="arm64">ARM64 · QEMU virt</option><option value="riscv">RISC-V 64 · QEMU virt</option></select><button class="tool-button" type="button" data-kerno-import-config>Impor .config</button><button class="tool-button" type="button" data-kerno-config-download>Unduh .config</button><input id="kernoLinuxConfigFile" type="file" accept=".config,text/plain" hidden></div>' +
            '<textarea id="kernoLinuxConfig" class="kerno-config-editor" spellcheck="false" aria-label="Linux kernel configuration seed"></textarea>' +
            '<div class="kerno-tool-actions"><button class="primary-button" type="button" data-kerno-config-validate>Periksa konfigurasi</button><button class="tool-button" type="button" data-kerno-module-download="source">Unduh module C</button><button class="tool-button" type="button" data-kerno-module-download="makefile">Unduh Makefile</button><button class="tool-button" type="button" data-kerno-module-download="kbuild">Unduh Kbuild</button><button class="tool-button" type="button" data-kerno-module-download="readme">Unduh petunjuk</button></div>' +
            '<div id="kernoLinuxConfigResults" class="kerno-config-results" aria-live="polite"></div>' +
            '<div class="kerno-tool-note">Seed ini bukan konfigurasi lengkap atau hasil resmi Kconfig. Mulai dari defconfig arsitektur pada source tree Linux target, lalu jalankan <code>make ARCH=... olddefconfig</code>. Uji modul hanya pada VM pengembangan yang dapat dipulihkan.</div>' +
          '</section>' +
        '</div>' +
      '</section>';
    document.body.append(overlay);
  }

  function openTools(tab = "diagnostics") {
    const overlay = $("#kernoToolsOverlay");
    if (!overlay) return;
    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("kerno-tools-open");
    selectTab(tab);
    $("[data-kerno-close]", overlay)?.focus();
  }
  function closeTools() {
    const overlay = $("#kernoToolsOverlay");
    if (!overlay) return;
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("kerno-tools-open");
  }
  function selectTab(tab) {
    const overlay = $("#kernoToolsOverlay");
    if (!overlay) return;
    $$("[data-kerno-tab]", overlay).forEach(b => b.setAttribute("aria-selected", String(b.dataset.kernoTab === tab)));
    $$("[data-kerno-pane]", overlay).forEach(p => p.classList.toggle("hidden", p.dataset.kernoPane !== tab));
    const names = { diagnostics: "Virtual labs & diagnostics", devices: "Virtual display lab", architecture: "Architecture readiness", linux: "Linux kernel preparation" };
    $("#kernoToolsTitle", overlay).textContent = names[tab] || names.diagnostics;
    if (tab === "architecture") refreshArchitecture();
    if (tab === "linux") prepareLinux();
  }

  function applyDevice() {
    const kind = DEVICE_TYPES.includes(prefs.device) ? prefs.device : "modern";
    const viewport = $("#machineViewport");
    if (viewport) {
      viewport.classList.remove("kerno-device-frame", ...DEVICE_TYPES.map(x => "kerno-device-" + x));
      viewport.classList.add("kerno-device-frame", "kerno-device-" + kind);
      viewport.style.setProperty("--kerno-device-scale", String(Number(prefs.deviceScale || 100) / 100));
    }
    $$("[data-kerno-device]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kernoDevice === kind)));
    const note = $("#kernoDeviceSelectionNote");
    if (note) note.textContent = DEVICES[kind][0] + " · " + DEVICES[kind][1];
    const scale = $("#kernoDeviceScale"), output = $("#kernoDeviceScaleValue");
    if (scale) scale.value = String(prefs.deviceScale || 100);
    if (output) output.textContent = String(prefs.deviceScale || 100) + "%";
    const preview = $("#kernoDevicePreview");
    if (preview) preview.className = "kerno-device-preview kerno-device-preview-" + kind;
    if ($("#kernoPreviewRatio")) $("#kernoPreviewRatio").textContent = DEVICES[kind][1];
    if ($("#kernoPreviewDeviceName")) $("#kernoPreviewDeviceName").textContent = DEVICES[kind][0] + " · Preview frame";
  }
  function setDevice(kind) {
    if (!DEVICE_TYPES.includes(kind)) return;
    prefs.device = kind;
    applyDevice();
    savePrefs();
  }

  function resultRow(container, label, status, detail) {
    if (!container) return;
    const row = document.createElement("div"), copy = document.createElement("div");
    const title = document.createElement("strong"), description = document.createElement("small"), badge = document.createElement("span");
    row.className = "kerno-result-row";
    copy.className = "kerno-result-copy";
    title.textContent = label;
    description.textContent = detail || "";
    badge.className = "kerno-result-state " + (status || "info");
    badge.textContent = ({ ok: "OK", warn: "PERLU CEK", fail: "GAGAL", info: "INFO" })[status] || "INFO";
    copy.append(title, description); row.append(copy, badge); container.append(row);
  }

  function currentTarget() {
    const app = $("#appScreen");
    if (!app || app.classList.contains("hidden")) return "";
    const target = $("#buildTarget");
    if (target && target.textContent.trim()) return target.textContent.trim().toLowerCase();
    const chip = $("#activeTargetChip");
    return chip && chip.textContent.trim() ? chip.textContent.split(/[·|]/)[0].trim().toLowerCase() : "";
  }
  function refreshArchitecture() {
    const note = $("#kernoActiveTargetNote");
    if (!note) return;
    const target = currentTarget();
    note.textContent = target
      ? "Target proyek aktif: " + target + ". Jalur native Kerno yang tersedia saat ini hanya x86_64 + BIOS + GRUB + Multiboot2."
      : "Belum ada proyek yang terbuka. Cakupan native Kerno saat ini adalah x86_64 + BIOS + GRUB + Multiboot2.";
  }

  async function readCoreSettings() {
    try {
      const db = await openDb();
      const record = await new Promise((resolve, reject) => {
        const tx = db.transaction("meta", "readonly"), req = tx.objectStore("meta").get("settings");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      return record && record.value && typeof record.value === "object" ? record.value : {};
    } catch (_) {
      try {
        const fallback = JSON.parse(localStorage.getItem("kerno-settings") || "{}");
        return fallback && typeof fallback === "object" ? fallback : {};
      } catch (__) {
        return {};
      }
    }
  }

  async function runDiagnostics() {
    const run = ++diagnosticRun, button = $("[data-kerno-run-diagnostics]"), output = $("#kernoDiagnosticResults");
    if (!output) return;
    if (button) { button.disabled = true; button.textContent = "Sedang memeriksa…"; }
    output.replaceChildren();
    const checks = [
      ["IndexedDB", Boolean(window.indexedDB), "Penyimpanan workspace browser."],
      ["WebSocket", typeof window.WebSocket === "function", "Transport stream untuk tampilan QEMU."],
      ["WebAssembly", typeof window.WebAssembly !== "undefined", "Runtime WebAssembly browser."],
      ["Web Worker", typeof window.Worker === "function", "Dukungan worker browser."],
      ["Fullscreen API", Boolean(document.documentElement.requestFullscreen), "Layar penuh untuk viewport mesin."],
      ["WebGL2", (() => { try { return Boolean(document.createElement("canvas").getContext("webgl2")); } catch (_) { return false; } })(), "Kapabilitas grafis; bukan syarat build kernel."]
    ];
    let browserReady = 0;
    checks.forEach(([name, ok, detail]) => {
      if (ok) browserReady++;
      resultRow(output, name, ok ? "ok" : "warn", ok ? detail : detail + " Tidak tersedia pada browser/perangkat ini.");
    });
    const summary = $("#kernoDiagnosticSummary");
    if (summary) summary.textContent = "Memeriksa Kerno Local Service dan konfigurasi host…";
    let connected = false;
    const service = window.KernoLocalService;
    if (!service || typeof service.health !== "function" || typeof service.configure !== "function") {
      resultRow(output, "Kerno Local Service", "warn", "API Local Service tidak ditemukan di halaman ini.");
    } else {
      try {
        const coreSettings = await readCoreSettings();
        service.configure(coreSettings.localServiceUrl || service.defaultUrl || "http://127.0.0.1:8765", coreSettings.localServiceToken || "");
        const health = await service.health();
        if (run !== diagnosticRun) return;
        connected = Boolean(health && health.service === "kerno-local-agent");
        if (!connected) throw new Error("Respons Local Service tidak memiliki identitas layanan Kerno yang diharapkan.");
        resultRow(output, "Kerno Local Service", "ok",
          "Terhubung · API " + String(health.apiVersion || "tidak dilaporkan") + " · " + String(health.platform || "host terdeteksi"));
        try {
          const host = await service.hostDiagnostics(coreSettings);
          if (run !== diagnosticRun) return;
          const mem = host.memory || {};
          resultRow(output, "Host / CPU", "ok", [host.system || host.platform || "OS tidak dilaporkan", host.machine || "CPU tidak dilaporkan", (host.logicalCpus || "—") + " logical CPU"].join(" · "));
          resultRow(output, "RAM host", mem.totalMiB == null ? "warn" : "ok",
            mem.totalMiB == null ? "Informasi RAM tidak dilaporkan." : Math.round(mem.totalMiB).toLocaleString("id-ID") + " MiB total · " + Math.round(mem.availableMiB || 0).toLocaleString("id-ID") + " MiB tersedia.");
          const tools = host.toolchain || {}, needed = ["assembler", "crossCompiler", "cCompiler", "linker", "isoBuilder", "xorriso", "objcopy", "readelf", "qemu"];
          const found = needed.filter(k => tools[k] && tools[k].available).length;
          needed.forEach(k => {
            const t = tools[k] || {};
            resultRow(output, "Tool · " + k, t.available ? "ok" : "warn",
              t.available ? String(t.path || t.command || "Terdeteksi") : "Belum ditemukan di PATH · " + String(t.command || k));
          });
          resultRow(output, "Native toolchain", found === needed.length ? "ok" : "warn", found + " dari " + needed.length + " executable utama terdeteksi.");
        } catch (error) { resultRow(output, "Host diagnostics", "warn", error.message || "Pemeriksaan host gagal."); }
        try {
          const emulator = await service.emulatorStatus();
          if (run !== diagnosticRun) return;
          const running = emulator && (emulator.status === "running" || emulator.running === true);
          resultRow(output, "QEMU process", running ? "ok" : "info", running ? "Sesi emulator aktif." : "Belum ada QEMU aktif. Jalankan dari tab Machine setelah proyek dan service siap.");
        } catch (error) { resultRow(output, "QEMU status", "warn", error.message || "Status emulator tidak tersedia."); }
      } catch (error) {
        if (run !== diagnosticRun) return;
        const message = error && error.message ? error.message : "Koneksi gagal.";
        const pairing = /pairing token is missing|token/i.test(message);
        resultRow(output, "Kerno Local Service", "warn", pairing ? "Belum dipasangkan. Isi pairing token dari terminal Local Service pada Pengaturan → Lanjutan." : message);
        resultRow(output, "Host diagnostics", "info", "Tidak dijalankan karena service belum terhubung.");
        resultRow(output, "Toolchain & QEMU", "info", "Hasil tersedia setelah Local Service dipasangkan dan aktif.");
      }
    }
    if (run !== diagnosticRun) return;
    const target = currentTarget();
    resultRow(output, "Target build Kerno", target === "x86_64" ? "ok" : "warn",
      target === "x86_64" ? "x86_64 memiliki jalur native BIOS + GRUB + Multiboot2." :
        "Target " + (target || "belum ada proyek aktif") + ". Jalur native yang tervalidasi saat ini hanya x86_64 + BIOS + GRUB + Multiboot2.");
    if (summary) summary.textContent = browserReady + "/" + checks.length + " pemeriksaan browser siap · " + (connected ? "Local Service terhubung." : "Local Service belum terhubung.");
    const time = $("#kernoDiagnosticTimestamp");
    if (time) time.textContent = "Pemeriksaan: " + new Date().toLocaleString("id-ID");
    if (button) { button.disabled = false; button.textContent = "Jalankan ulang tes"; }
  }

  const PROFILE_CONFIG = {
    x86_64: [
      "# Kerno Linux config seed — x86_64 / QEMU PC",
      "# Seed parsial, bukan hasil lengkap Kconfig.",
      "CONFIG_64BIT=y","CONFIG_X86=y","CONFIG_X86_64=y","CONFIG_SMP=y","CONFIG_MMU=y",
      "CONFIG_MODULES=y","CONFIG_MODULE_UNLOAD=y","CONFIG_BINFMT_ELF=y","CONFIG_BLK_DEV_INITRD=y",
      "CONFIG_DEVTMPFS=y","CONFIG_DEVTMPFS_MOUNT=y","CONFIG_TTY=y","CONFIG_PRINTK=y",
      "CONFIG_SERIAL_8250=y","CONFIG_SERIAL_8250_CONSOLE=y","CONFIG_PROC_FS=y","CONFIG_SYSFS=y",
      "CONFIG_TMPFS=y","CONFIG_EXT4_FS=y","CONFIG_VIRTIO=y","CONFIG_VIRTIO_PCI=y",
      "CONFIG_VIRTIO_BLK=y","CONFIG_DEBUG_KERNEL=y","CONFIG_KALLSYMS=y","CONFIG_FRAME_POINTER=y",""
    ].join("\n"),
    arm64: [
      "# Kerno Linux config seed — ARM64 / QEMU virt",
      "# Seed parsial, bukan hasil lengkap Kconfig.",
      "CONFIG_64BIT=y","CONFIG_ARM64=y","CONFIG_SMP=y","CONFIG_MMU=y","CONFIG_MODULES=y",
      "CONFIG_MODULE_UNLOAD=y","CONFIG_BINFMT_ELF=y","CONFIG_BLK_DEV_INITRD=y","CONFIG_DEVTMPFS=y",
      "CONFIG_DEVTMPFS_MOUNT=y","CONFIG_TTY=y","CONFIG_PRINTK=y","CONFIG_SERIAL_AMBA_PL011=y",
      "CONFIG_SERIAL_AMBA_PL011_CONSOLE=y","CONFIG_PROC_FS=y","CONFIG_SYSFS=y","CONFIG_TMPFS=y",
      "CONFIG_EXT4_FS=y","CONFIG_VIRTIO=y","CONFIG_VIRTIO_MMIO=y","CONFIG_VIRTIO_BLK=y",
      "CONFIG_DEBUG_KERNEL=y","CONFIG_KALLSYMS=y","CONFIG_FRAME_POINTER=y",""
    ].join("\n"),
    riscv: [
      "# Kerno Linux config seed — RISC-V 64 / QEMU virt",
      "# Seed parsial, bukan hasil lengkap Kconfig.",
      "CONFIG_64BIT=y","CONFIG_RISCV=y","CONFIG_SMP=y","CONFIG_MMU=y","CONFIG_MODULES=y",
      "CONFIG_MODULE_UNLOAD=y","CONFIG_BINFMT_ELF=y","CONFIG_BLK_DEV_INITRD=y","CONFIG_DEVTMPFS=y",
      "CONFIG_DEVTMPFS_MOUNT=y","CONFIG_TTY=y","CONFIG_PRINTK=y","CONFIG_SERIAL_8250=y",
      "CONFIG_SERIAL_8250_CONSOLE=y","CONFIG_PROC_FS=y","CONFIG_SYSFS=y","CONFIG_TMPFS=y",
      "CONFIG_EXT4_FS=y","CONFIG_VIRTIO=y","CONFIG_VIRTIO_MMIO=y","CONFIG_VIRTIO_BLK=y",
      "CONFIG_DEBUG_KERNEL=y","CONFIG_KALLSYMS=y","CONFIG_FRAME_POINTER=y",""
    ].join("\n")
  };

  function prepareLinux() {
    const select = $("#kernoLinuxProfile"), editor = $("#kernoLinuxConfig");
    if (!select || !editor) return;
    select.value = PROFILE_CONFIG[prefs.linuxProfile] ? prefs.linuxProfile : "x86_64";
    if (!editor.value) editor.value = prefs.linuxConfigText || PROFILE_CONFIG[select.value];
    validateLinux(false);
  }

  function setLinuxProfile(name) {
    const profile = PROFILE_CONFIG[name] ? name : "x86_64";
    prefs.linuxProfile = profile;
    const editor = $("#kernoLinuxConfig");
    if (editor) { editor.value = PROFILE_CONFIG[profile]; prefs.linuxConfigText = editor.value; }
    savePrefs();
    validateLinux(false);
  }

  function parseConfig(text) {
    const values = Object.create(null), duplicate = [], malformed = [];
    String(text || "").split(/\r?\n/).forEach((line, index) => {
      const value = line.trim();
      if (!value || value.startsWith("#")) {
        const disabled = value.match(/^#\s*(CONFIG_[A-Z0-9_]+)\s+is not set$/);
        if (disabled) {
          if (Object.prototype.hasOwnProperty.call(values, disabled[1])) duplicate.push(disabled[1]);
          values[disabled[1]] = "n";
        }
        return;
      }
      const match = value.match(/^(CONFIG_[A-Z0-9_]+)=(.*)$/);
      if (!match) { malformed.push(index + 1); return; }
      if (Object.prototype.hasOwnProperty.call(values, match[1])) duplicate.push(match[1]);
      values[match[1]] = match[2];
    });
    return { values, duplicate: [...new Set(duplicate)], malformed };
  }

  function validateLinux(render = true) {
    const editor = $("#kernoLinuxConfig"), output = $("#kernoLinuxConfigResults");
    if (!editor) return;
    const parsed = parseConfig(editor.value), values = parsed.values, errors = [], warnings = [];
    const profile = ($("#kernoLinuxProfile") && $("#kernoLinuxProfile").value) || prefs.linuxProfile;
    const expected = ({ x86_64: "CONFIG_X86_64", arm64: "CONFIG_ARM64", riscv: "CONFIG_RISCV" })[profile] || "CONFIG_X86_64";
    const arch = ["CONFIG_X86_64","CONFIG_ARM64","CONFIG_RISCV"].filter(k => values[k] === "y");
    if (parsed.malformed.length) errors.push("Baris tidak dikenali: " + parsed.malformed.join(", ") + ".");
    if (parsed.duplicate.length) warnings.push("Opsi berulang: " + parsed.duplicate.join(", ") + ".");
    if (arch.length > 1) errors.push("Lebih dari satu arsitektur 64-bit aktif: " + arch.join(", ") + ".");
    if (values[expected] !== "y") warnings.push("Profil " + profile + " dipilih, tetapi " + expected + " belum bernilai y.");
    ["CONFIG_64BIT","CONFIG_MMU","CONFIG_PRINTK"].forEach(k => { if (values[k] !== "y") warnings.push(k + " belum diaktifkan atau tidak dicantumkan."); });
    if (values.CONFIG_BLK_DEV_INITRD !== "y") warnings.push("CONFIG_BLK_DEV_INITRD belum aktif; dukungan initramfs belum tampak.");
    if (values.CONFIG_MODULES !== "y") warnings.push("CONFIG_MODULES belum aktif; external module tidak akan tersedia.");
    if (!parsed.malformed.length && !errors.length && !warnings.length) warnings.push("Format dasar konsisten. Tetap jalankan Kconfig pada source tree kernel target.");
    if (render && output) {
      output.replaceChildren();
      resultRow(output, "Baris konfigurasi", parsed.malformed.length ? "fail" : "ok", parsed.malformed.length ? parsed.malformed.length + " baris tidak dikenali." : Object.keys(values).length + " opsi dikenali.");
      resultRow(output, "Arsitektur", arch.length > 1 ? "fail" : values[expected] === "y" ? "ok" : "warn", "Profil " + profile + " · " + (arch.join(", ") || "simbol belum ada"));
      if (parsed.duplicate.length) resultRow(output, "Opsi duplikat", "warn", parsed.duplicate.join(", "));
      errors.forEach(x => resultRow(output, "Kesalahan", "fail", x));
      warnings.forEach(x => resultRow(output, "Catatan", "warn", x));
    }
    return { valid: errors.length === 0, errors, warnings, optionCount: Object.keys(values).length };
  }

  function downloadText(filename, content) {
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = filename; anchor.hidden = true;
    document.body.append(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  const MODULE_FILES = {
    source: ["kerno_hello.c", [
      "#include <linux/init.h>","#include <linux/kernel.h>","#include <linux/module.h>","",
      "static int __init kerno_hello_init(void)","{","    pr_info(\"kerno_hello: module loaded\\n\");","    return 0;","}","",
      "static void __exit kerno_hello_exit(void)","{","    pr_info(\"kerno_hello: module unloaded\\n\");","}","",
      "module_init(kerno_hello_init);","module_exit(kerno_hello_exit);","","MODULE_LICENSE(\"GPL\");",
      "MODULE_AUTHOR(\"Kerno learning workspace\");","MODULE_DESCRIPTION(\"A minimal Linux kernel module starter\");",""
    ].join("\n")],
    makefile: ["Makefile", [
      "KDIR ?= /lib/modules/$(shell uname -r)/build","PWD  := $(shell pwd)","",
      ".PHONY: all clean","all:","\t$(MAKE) -C $(KDIR) M=$(PWD) modules","",
      "clean:","\t$(MAKE) -C $(KDIR) M=$(PWD) clean",""
    ].join("\n")],
    kbuild: ["Kbuild", "obj-m += kerno_hello.o\n"],
    readme: ["README-kerno-linux-module.txt", [
      "Kerno Linux external module starter","====================================","",
      "Files: kerno_hello.c, Kbuild, Makefile.",
      "Requirements: disposable Linux development VM, matching kernel headers/build tree, make and a compatible C toolchain.",
      "Build: make","Clean: make clean","",
      "Start from the target kernel source tree defconfig, then run make ARCH=x86_64 olddefconfig.",
      "Select the matching ARCH and defconfig for ARM64 or RISC-V.",
      "The exported .config is a partial seed, not a complete Kconfig result.",
      "Do not test experimental modules on a machine with important data; use a recoverable VM snapshot.",
      "Kerno native Build & Boot does not yet compile full Linux kernel trees or external modules.",""
    ].join("\n")]
  };

  function notify(title, message) {
    const region = $("#toastRegion");
    if (!region) { console.info("[Kerno]", title, message || ""); return; }
    const toast = document.createElement("div"), mark = document.createElement("span"), copy = document.createElement("span"), heading = document.createElement("strong"), close = document.createElement("button");
    toast.className = "toast"; mark.className = "toast-mark"; mark.textContent = "K";
    copy.className = "toast-copy"; heading.textContent = title; copy.append(heading);
    if (message) { const small = document.createElement("small"); small.textContent = message; copy.append(small); }
    close.className = "toast-dismiss"; close.type = "button"; close.textContent = "×"; close.setAttribute("aria-label", "Tutup notifikasi");
    close.addEventListener("click", () => toast.remove());
    toast.append(mark, copy, close); region.append(toast); setTimeout(() => toast.remove(), 5200);
  }

  function handleClick(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "kernoAeroTrigger") {
      const panel = $("#kernoAeroPanel"), open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!open)); if (panel) panel.hidden = open; return;
    }
    if (button.hasAttribute("data-kerno-theme")) { chooseTheme(button.dataset.kernoTheme); return; }
    if (button.hasAttribute("data-kerno-aero-toggle")) {
      prefs.aero = !prefs.aero; applyPrefs(); savePrefs();
      notify("Aero " + (prefs.aero ? "diaktifkan" : "dinonaktifkan"), "Efek visual diterapkan pada seluruh workspace Kerno."); return;
    }
    if (button.hasAttribute("data-kerno-open")) {
      openTools(button.dataset.kernoOpen);
      if ($("#kernoAeroPanel")) $("#kernoAeroPanel").hidden = true;
      $("#kernoAeroTrigger")?.setAttribute("aria-expanded", "false"); return;
    }
    if (button.hasAttribute("data-kerno-close")) { closeTools(); return; }
    if (button.hasAttribute("data-kerno-tab")) { selectTab(button.dataset.kernoTab); return; }
    if (button.hasAttribute("data-kerno-device")) { setDevice(button.dataset.kernoDevice); return; }
    if (button.hasAttribute("data-kerno-device-fullscreen")) {
      const viewport = $("#machineViewport");
      if (!viewport) return;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => notify("Fullscreen gagal", "Browser menolak permintaan."));
      else if (viewport.requestFullscreen) viewport.requestFullscreen().catch(() => notify("Fullscreen tidak tersedia", "Browser menolak permintaan layar penuh."));
      else notify("Fullscreen tidak didukung", "Gunakan browser yang mendukung Fullscreen API.");
      return;
    }
    if (button.hasAttribute("data-kerno-run-diagnostics")) { runDiagnostics(); return; }
    if (button.hasAttribute("data-kerno-import-config")) { $("#kernoLinuxConfigFile")?.click(); return; }
    if (button.hasAttribute("data-kerno-config-download")) {
      downloadText(".config", $("#kernoLinuxConfig")?.value || PROFILE_CONFIG.x86_64); return;
    }
    if (button.hasAttribute("data-kerno-config-validate")) {
      validateLinux(true); notify("Pemeriksaan konfigurasi selesai", "Ini pemeriksaan statis, bukan pengganti Kconfig."); return;
    }
    if (button.hasAttribute("data-kerno-module-download")) {
      const file = MODULE_FILES[button.dataset.kernoModuleDownload];
      if (file) downloadText(file[0], file[1]); return;
    }
  }

  function handleChange(event) {
    const target = event.target;
    if (target.id === "kernoLinuxProfile") { setLinuxProfile(target.value); return; }
    if (target.id === "kernoLinuxConfigFile") {
      const file = target.files && target.files[0]; target.value = "";
      if (file) file.text().then(content => {
        const editor = $("#kernoLinuxConfig"); if (!editor) return;
        editor.value = content; prefs.linuxConfigText = content; savePrefs(); validateLinux(true);
      }).catch(error => resultRow($("#kernoLinuxConfigResults"), "Impor .config", "fail", error.message || "File tidak dapat dibaca."));
      return;
    }
    if (target.id === "kernoDeviceScale") {
      prefs.deviceScale = Math.max(70, Math.min(110, Number(target.value) || 100)); applyDevice(); savePrefs();
    }
  }

  function handleInput(event) {
    const target = event.target;
    if (target.id === "kernoLinuxConfig") { prefs.linuxConfigText = target.value; savePrefs(); }
    if (target.id === "kernoDeviceScale") {
      prefs.deviceScale = Math.max(70, Math.min(110, Number(target.value) || 100)); applyDevice(); savePrefs();
    }
  }

  function initialize() {
    injectFeatureCards();
    injectDeviceControls();
    injectDock();
    injectTools();
    applyDevice();
    document.addEventListener("click", handleClick);
    document.addEventListener("change", handleChange);
    document.addEventListener("input", handleInput);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeTools();
        if ($("#kernoAeroPanel")) $("#kernoAeroPanel").hidden = true;
        $("#kernoAeroTrigger")?.setAttribute("aria-expanded", "false");
      }
    });
    $("#kernoToolsOverlay")?.addEventListener("click", event => {
      if (event.target.id === "kernoToolsOverlay") closeTools();
    });
    new MutationObserver(syncThemeButtons).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    loadPrefs();
    window.KernoVirtualLab = Object.freeze({ open: openTools, runDiagnostics, setDevice, setTheme: chooseTheme, validateLinuxConfig: validateLinux });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();