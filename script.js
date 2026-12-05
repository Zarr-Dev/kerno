(() => {
"use strict";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const DB_NAME = "kerno-workspaces";
const DB_VERSION = 1;
const FILE_LIMIT = 2 * 1024 * 1024;
const PROJECT_LIMIT = 20 * 1024 * 1024;
let database = null;
let monacoLoad = null;
let jszipLoad = null;
let monacoAssistRegistered = false;
let activeToolCategory = "all";
let activeToolSearch = "";
let activeToolDetailId = "";
let activeToolPage = 1;
const TOOLS_PAGE_SIZE = 30;
let pendingIsoFile = null;
const externalScriptLoads = new Map();
const quickCheckTimers = new WeakMap();

const DEFAULTS = {
  locale:"id", theme:"dark", accent:"sage", density:"balanced",
  autosave:true, confirmDestructive:true, startScreen:"welcome",
  editorFontSize:14, editorFontFamily:"DM Mono", tabSize:4, wordWrap:"off", lineNumbers:true, minimap:false,
  cursorStyle:"line", smoothScrolling:true, bracketPairColorization:true, renderWhitespace:"selection",
  autoSaveDelayMs:800, defaultTemplate:"kernel-text", uiScale:100, reduceMotion:false, motionLevel:"standard", quickDiagnostics:true, codeAssist:true, highContrastFocus:false,
  debugSymbols:true, warningsAsErrors:false, kernelLogLevel:"info", retainBuildLogs:true,
  grubTimeout:3, grubDefault:0, kernelCommandLine:"", qemuCpuModel:"max", qemuNetwork:"none", serialBackend:"file",
  cCompiler:"x86_64-elf-gcc", objcopy:"x86_64-elf-objcopy", readelf:"x86_64-elf-readelf",
  projectArchitecture:"x86_64", projectFirmware:"bios", projectBootloader:"grub",
  projectKernelLanguage:"cpp", projectOptimization:"debug",
  projectGuestMemoryMiB:512, projectHeapReserveMiB:16, projectStackReserveKiB:512,
  projectPageSize:"4KiB", projectKernelBase:"0x00100000",
  projectQemuBinary:"qemu-system-x86_64", projectQemuMachine:"q35", projectQemuDisplay:"std",
  projectQemuVcpus:2, projectQemuVncPort:5901, projectQemuAcceleration:"auto",
  projectQemuCpuModel:"max", projectQemuNetwork:"none",
  projectGrubTimeout:3, projectGrubDefault:0, projectKernelCommandLine:"",
  defaultArchitecture:"x86_64", defaultFirmware:"bios", defaultBootloader:"grub",
  defaultKernelLanguage:"cpp", optimization:"debug",
  guestMemoryMiB:512, heapReserveMiB:16, stackReserveKiB:512, pageSize:"4KiB", kernelBase:"0x00100000",
  qemuBinary:"qemu-system-x86_64", qemuMachine:"q35", qemuDisplay:"std", qemuVcpus:2, qemuCpuModel:"max", qemuNetwork:"none",
  qemuVncPort:5901, qemuAcceleration:"auto",
  localServiceUrl:"http://127.0.0.1:8765", localServiceToken:"",
  assembler:"nasm", crossCompiler:"x86_64-elf-g++", cCompiler:"x86_64-elf-gcc", linker:"x86_64-elf-ld", isoBuilder:"grub-mkrescue", objcopy:"x86_64-elf-objcopy", readelf:"x86_64-elf-readelf"
};

const LANGUAGES = {
  en:{"tools.eyebrow":"DEVELOPMENT LIBRARY","tools.title":"Tools & Resource Library","tools.description":"Search OS templates, Assembly notes, CPU and hardware references, and learning material.","tools.indexed":"indexed assets","tools.searchPlaceholder":"Search templates, instructions, CPU, hardware or topics…","tools.offlineNote":"Local templates work offline · External documentation opens at its source","tools.sourceNote":"Curated learning references. Processor and firmware details should be checked against official specifications.","isoImport.kicker":"ISO INSPECTION & IMPORT","isoImport.title":"Inspect an existing OS ISO","isoImport.description":"Identify the ISO9660 volume, El Torito catalog, BIOS bootability, file inventory and checksum. A recognized image can be attached to this project and tested in QEMU.","isoImport.noFile":"No ISO selected","isoImport.fileHint":"Choose a local .iso file. It stays on this computer until imported.","isoImport.choose":"Choose ISO","isoImport.import":"Recognize & import ISO","isoImport.launch":"Open Machine & boot ISO","isoImport.waitingTitle":"Waiting for an ISO image","isoImport.waitingBody":"Recognition runs in Kerno Local Service. A valid ISO9660 data image is not necessarily BIOS-bootable.",startArrow:"Start a project →",openWorkspace:"Open workspace →",openSettings:"Open settings →",workspaceHistory:"WORKSPACE HISTORY",clearHistory:"Clear history",noAccount:"No account required · Project data stays in this browser until exported",newOsWorkspace:"New operating system workspace",newOsLead:"Choose the machine target and kernel foundation. Kerno creates the initial source tree and project configuration.",scaffoldNote:"These are editable source files. A verified boot image still requires a matching native toolchain and boot protocol.",machineDesc:"Live guest output is streamed from the connected local QEMU service.",buildConfiguration:"Build configuration",buildConfigurationDesc:"Review the target before invoking the connected native build service.",settings:"Settings",back:"Back",welcomeTitle:"Build an OS from the first instruction.",welcomeSubtitle:"Kerno is a focused IDE for writing C, C++, Assembly and Python, shaping a kernel project, validating a native build, and testing a bootable image in QEMU.",newProject:"New project",newProjectDesc:"Create a structured OS workspace from a kernel template.",loadProject:"Load project",loadProjectDesc:"Open a Kerno archive, project manifest or source directory.",configureIDE:"Configure IDE",configureDesc:"Set language, appearance, editor behavior and local tools.",recentProjects:"Recent projects",noRecent:"No recent projects",noRecentDesc:"Create or load an OS project to begin.",createWorkspace:"Create workspace",projectName:"Project name",starterTemplate:"Starter template",architecture:"Architecture",firmware:"Firmware",kernelLanguage:"Kernel language",bootloader:"Bootloader",guestMemory:"Guest RAM (MiB)",virtualCpus:"Virtual CPUs",applySettings:"Apply settings",general:"General",appearance:"Appearance",language:"Language",editor:"Editor",osArchitecture:"OS & Architecture",memory:"Memory",emulator:"QEMU & Emulator",toolchain:"Toolchain",storage:"Storage & Data",advanced:"Advanced",bootSettings:"Boot & Firmware",diagnostics:"Diagnostics",accessibility:"Accessibility",shortcuts:"Keyboard & Shortcuts",source:"Source",machine:"Machine",tools:"Tools",build:"Build",importFiles:"Import files",exportProject:"Export project",buildBoot:"Build & Boot",projectFiles:"Project files",cancel:"Cancel",machineDisplay:"Machine display",noMachineSession:"No machine session",connectQemuPrompt:"Connect Kerno Local Service to launch and display a QEMU guest."},
  id:{"tools.eyebrow":"PUSTAKA PENGEMBANGAN","tools.title":"Tools & Pustaka Referensi","tools.description":"Cari template OS, referensi Assembly, CPU dan hardware, serta materi belajar.","tools.indexed":"aset terindeks","tools.searchPlaceholder":"Cari template, instruksi, CPU, hardware, atau topik…","tools.offlineNote":"Template lokal dapat digunakan offline · Dokumentasi eksternal dibuka dari sumbernya","tools.sourceNote":"Referensi belajar dikurasi. Detail prosesor dan firmware tetap perlu dicocokkan dengan spesifikasi resmi.","isoImport.kicker":"PEMERIKSAAN & IMPOR ISO","isoImport.title":"Periksa ISO sistem operasi yang sudah ada","isoImport.description":"Kenali volume ISO9660, katalog boot El Torito, kemampuan boot BIOS, daftar file, dan checksum. ISO yang dikenali dapat ditautkan ke proyek ini untuk diuji di QEMU.","isoImport.noFile":"Belum ada ISO dipilih","isoImport.fileHint":"Pilih file .iso dari komputer. File tetap berada di komputer sampai diimpor.","isoImport.choose":"Pilih ISO","isoImport.import":"Kenali & impor ISO","isoImport.launch":"Buka Mesin & boot ISO","isoImport.waitingTitle":"Menunggu citra ISO","isoImport.waitingBody":"Pengenalan dilakukan oleh Kerno Local Service. ISO9660 yang valid belum tentu dapat boot melalui BIOS.",settings:"Pengaturan",back:"Kembali",welcomeTitle:"Bangun OS dari instruksi pertamanya.",welcomeSubtitle:"Kerno adalah IDE terfokus untuk menulis C, C++, Assembly, dan Python, menyusun proyek kernel, memvalidasi build native, serta menguji ISO bootable melalui QEMU.",newProject:"Proyek baru",newProjectDesc:"Buat workspace OS terstruktur dari template kernel.",loadProject:"Muat proyek",loadProjectDesc:"Buka arsip Kerno atau direktori source.",configureIDE:"Konfigurasi IDE",configureDesc:"Atur bahasa, tampilan, editor, dan tool lokal.",recentProjects:"Proyek terbaru",noRecent:"Belum ada proyek",noRecentDesc:"Buat atau muat proyek OS untuk memulai.",createWorkspace:"Buat workspace",projectName:"Nama proyek",starterTemplate:"Template awal",architecture:"Arsitektur",firmware:"Firmware",kernelLanguage:"Bahasa kernel",bootloader:"Bootloader",guestMemory:"RAM guest (MiB)",virtualCpus:"CPU virtual",applySettings:"Terapkan pengaturan",general:"Umum",appearance:"Tampilan",language:"Bahasa",editor:"Editor",osArchitecture:"OS & Arsitektur",memory:"Memori",emulator:"QEMU & Emulator",toolchain:"Toolchain",storage:"Penyimpanan & Data",advanced:"Lanjutan",bootSettings:"Boot & Firmware",diagnostics:"Diagnostik",accessibility:"Aksesibilitas",shortcuts:"Keyboard & Pintasan",source:"Source",machine:"Mesin",tools:"Tools",build:"Build",importFiles:"Impor file",exportProject:"Ekspor proyek",buildBoot:"Build & Boot",projectFiles:"File proyek",cancel:"Batal",machineDisplay:"Tampilan mesin",noMachineSession:"Belum ada sesi mesin",connectQemuPrompt:"Hubungkan Kerno Local Service untuk menjalankan guest QEMU."},
  ms:{settings:"Tetapan",back:"Kembali",welcomeTitle:"Bina sistem operasi anda.",welcomeSubtitle:"Persekitaran khusus untuk source kernel, konfigurasi mesin, memori dan emulator.",newProject:"Projek baharu",newProjectDesc:"Cipta workspace OS daripada templat kernel.",loadProject:"Muat projek",loadProjectDesc:"Buka arkib Kerno atau direktori source.",configureIDE:"Konfigurasi IDE",configureDesc:"Tetapkan bahasa, penampilan dan alat setempat.",recentProjects:"Projek terkini",noRecent:"Tiada projek terkini",noRecentDesc:"Cipta atau muat projek OS untuk bermula.",createWorkspace:"Cipta workspace",projectName:"Nama projek",starterTemplate:"Templat permulaan",architecture:"Seni bina",firmware:"Firmware",kernelLanguage:"Bahasa kernel",bootloader:"Bootloader",guestMemory:"RAM guest (MiB)",virtualCpus:"CPU maya",applySettings:"Gunakan tetapan",general:"Umum",appearance:"Penampilan",language:"Bahasa",editor:"Editor",osArchitecture:"OS & Seni bina",memory:"Memori",emulator:"QEMU & Emulator",toolchain:"Toolchain",storage:"Storan & Data",advanced:"Lanjutan",source:"Source",machine:"Mesin",tools:"Tools",build:"Build",importFiles:"Import fail",exportProject:"Eksport projek",buildBoot:"Build & Boot",projectFiles:"Fail projek",cancel:"Batal",machineDisplay:"Paparan mesin",noMachineSession:"Tiada sesi mesin",connectQemuPrompt:"Sambungkan Kerno Local Service untuk menjalankan QEMU."},
  zh:{settings:"设置",back:"返回",welcomeTitle:"构建你自己的操作系统。",welcomeSubtitle:"专注于内核源代码、机器配置、内存规划和模拟器工作流。",newProject:"新建项目",newProjectDesc:"从内核模板创建操作系统工作区。",loadProject:"加载项目",loadProjectDesc:"打开 Kerno 压缩包或源代码目录。",configureIDE:"配置 IDE",configureDesc:"设置语言、外观、编辑器和本地工具。",recentProjects:"最近项目",noRecent:"没有最近项目",noRecentDesc:"创建或加载操作系统项目以开始。",createWorkspace:"创建工作区",projectName:"项目名称",starterTemplate:"起始模板",architecture:"架构",firmware:"固件",kernelLanguage:"内核语言",bootloader:"引导程序",guestMemory:"客户机内存 (MiB)",virtualCpus:"虚拟 CPU",applySettings:"应用设置",general:"常规",appearance:"外观",language:"语言",editor:"编辑器",osArchitecture:"操作系统与架构",memory:"内存",emulator:"QEMU 与模拟器",toolchain:"工具链",storage:"存储与数据",advanced:"高级",source:"源代码",machine:"机器",build:"构建",importFiles:"导入文件",exportProject:"导出项目",buildBoot:"构建并启动",projectFiles:"项目文件",cancel:"取消",machineDisplay:"机器显示",noMachineSession:"没有机器会话",connectQemuPrompt:"连接 Kerno Local Service 以启动 QEMU 客户机。"},
  ja:{settings:"設定",back:"戻る",welcomeTitle:"自分のオペレーティングシステムを構築。",welcomeSubtitle:"カーネルソース、マシン構成、メモリ計画、エミュレーターに集中できる環境。",newProject:"新規プロジェクト",newProjectDesc:"カーネルテンプレートから OS ワークスペースを作成。",loadProject:"プロジェクトを読み込む",loadProjectDesc:"Kerno アーカイブまたはソースディレクトリを開く。",configureIDE:"IDE を設定",configureDesc:"言語、外観、エディター、ローカルツールを設定。",recentProjects:"最近のプロジェクト",noRecent:"最近のプロジェクトはありません",noRecentDesc:"OS プロジェクトを作成または読み込んで開始。",createWorkspace:"ワークスペースを作成",projectName:"プロジェクト名",starterTemplate:"開始テンプレート",architecture:"アーキテクチャ",firmware:"ファームウェア",kernelLanguage:"カーネル言語",bootloader:"ブートローダー",guestMemory:"ゲスト RAM (MiB)",virtualCpus:"仮想 CPU",applySettings:"設定を適用",general:"一般",appearance:"外観",language:"言語",editor:"エディター",osArchitecture:"OS とアーキテクチャ",memory:"メモリ",emulator:"QEMU とエミュレーター",toolchain:"ツールチェーン",storage:"ストレージとデータ",advanced:"詳細設定",source:"ソース",machine:"マシン",build:"ビルド",importFiles:"ファイルをインポート",exportProject:"プロジェクトをエクスポート",buildBoot:"ビルドして起動",projectFiles:"プロジェクトファイル",cancel:"キャンセル",machineDisplay:"マシン画面",noMachineSession:"マシンセッションなし",connectQemuPrompt:"Kerno Local Service に接続して QEMU を起動。"},
  ko:{settings:"설정",back:"뒤로",welcomeTitle:"나만의 운영체제를 만드세요.",welcomeSubtitle:"커널 소스, 머신 구성, 메모리 계획 및 에뮬레이터 환경입니다.",newProject:"새 프로젝트",newProjectDesc:"커널 템플릿으로 OS 작업 공간을 만듭니다.",loadProject:"프로젝트 불러오기",loadProjectDesc:"Kerno 아카이브 또는 소스 디렉터리를 엽니다.",configureIDE:"IDE 구성",configureDesc:"언어, 모양, 편집기 및 로컬 도구 설정.",recentProjects:"최근 프로젝트",noRecent:"최근 프로젝트가 없습니다",noRecentDesc:"OS 프로젝트를 만들거나 불러오세요.",createWorkspace:"작업 공간 만들기",projectName:"프로젝트 이름",starterTemplate:"시작 템플릿",architecture:"아키텍처",firmware:"펌웨어",kernelLanguage:"커널 언어",bootloader:"부트로더",guestMemory:"게스트 RAM (MiB)",virtualCpus:"가상 CPU",applySettings:"설정 적용",general:"일반",appearance:"모양",language:"언어",editor:"편집기",osArchitecture:"OS 및 아키텍처",memory:"메모리",emulator:"QEMU 및 에뮬레이터",toolchain:"도구체인",storage:"저장소 및 데이터",advanced:"고급",source:"소스",machine:"머신",build:"빌드",importFiles:"파일 가져오기",exportProject:"프로젝트 내보내기",buildBoot:"빌드 및 부팅",projectFiles:"프로젝트 파일",cancel:"취소",machineDisplay:"머신 디스플레이",noMachineSession:"머신 세션 없음",connectQemuPrompt:"Kerno Local Service에 연결하여 QEMU 실행."},
  de:{settings:"Einstellungen",back:"Zurück",welcomeTitle:"Baue dein eigenes Betriebssystem.",welcomeSubtitle:"Umgebung für Kernel-Quellcode, Maschinenkonfiguration, Speicher und Emulator.",newProject:"Neues Projekt",newProjectDesc:"OS-Arbeitsbereich aus Kernel-Vorlage erstellen.",loadProject:"Projekt laden",loadProjectDesc:"Kerno-Archiv oder Quellverzeichnis öffnen.",configureIDE:"IDE konfigurieren",configureDesc:"Sprache, Darstellung, Editor und lokale Tools einstellen.",recentProjects:"Zuletzt verwendete Projekte",noRecent:"Keine aktuellen Projekte",noRecentDesc:"Erstelle oder lade ein OS-Projekt.",createWorkspace:"Arbeitsbereich erstellen",projectName:"Projektname",starterTemplate:"Startvorlage",architecture:"Architektur",firmware:"Firmware",kernelLanguage:"Kernel-Sprache",bootloader:"Bootloader",guestMemory:"Gast-RAM (MiB)",virtualCpus:"Virtuelle CPUs",applySettings:"Einstellungen übernehmen",general:"Allgemein",appearance:"Darstellung",language:"Sprache",editor:"Editor",osArchitecture:"OS & Architektur",memory:"Speicher",emulator:"QEMU & Emulator",toolchain:"Toolchain",storage:"Speicher & Daten",advanced:"Erweitert",source:"Quellcode",machine:"Maschine",build:"Build",importFiles:"Dateien importieren",exportProject:"Projekt exportieren",buildBoot:"Build & Boot",projectFiles:"Projektdateien",cancel:"Abbrechen",machineDisplay:"Maschinenanzeige",noMachineSession:"Keine Maschinensitzung",connectQemuPrompt:"Verbinde Kerno Local Service, um QEMU zu starten."},
  fr:{settings:"Paramètres",back:"Retour",welcomeTitle:"Construisez votre système d’exploitation.",welcomeSubtitle:"Environnement dédié au noyau, à la configuration machine, à la mémoire et à l’émulation.",newProject:"Nouveau projet",newProjectDesc:"Créer un espace OS depuis un modèle de noyau.",loadProject:"Charger un projet",loadProjectDesc:"Ouvrir une archive Kerno ou un dossier source.",configureIDE:"Configurer l’IDE",configureDesc:"Régler la langue, l’apparence et les outils locaux.",recentProjects:"Projets récents",noRecent:"Aucun projet récent",noRecentDesc:"Créez ou chargez un projet OS.",createWorkspace:"Créer l’espace",projectName:"Nom du projet",starterTemplate:"Modèle de départ",architecture:"Architecture",firmware:"Firmware",kernelLanguage:"Langage du noyau",bootloader:"Chargeur d’amorçage",guestMemory:"RAM invitée (MiB)",virtualCpus:"CPU virtuels",applySettings:"Appliquer les paramètres",general:"Général",appearance:"Apparence",language:"Langue",editor:"Éditeur",osArchitecture:"OS & Architecture",memory:"Mémoire",emulator:"QEMU & Émulateur",toolchain:"Toolchain",storage:"Stockage & Données",advanced:"Avancé",source:"Sources",machine:"Machine",tools:"Tools",build:"Build",importFiles:"Importer fichiers",exportProject:"Exporter projet",buildBoot:"Build & Boot",projectFiles:"Fichiers du projet",cancel:"Annuler",machineDisplay:"Affichage machine",noMachineSession:"Aucune session machine",connectQemuPrompt:"Connectez Kerno Local Service pour lancer QEMU."},
  es:{settings:"Ajustes",back:"Volver",welcomeTitle:"Construye tu propio sistema operativo.",welcomeSubtitle:"Entorno centrado en código kernel, configuración de máquina, memoria y emulación.",newProject:"Nuevo proyecto",newProjectDesc:"Crea un espacio OS desde una plantilla kernel.",loadProject:"Cargar proyecto",loadProjectDesc:"Abre un archivo Kerno o directorio fuente.",configureIDE:"Configurar IDE",configureDesc:"Configura idioma, apariencia y herramientas locales.",recentProjects:"Proyectos recientes",noRecent:"No hay proyectos recientes",noRecentDesc:"Crea o carga un proyecto OS.",createWorkspace:"Crear espacio",projectName:"Nombre del proyecto",starterTemplate:"Plantilla inicial",architecture:"Arquitectura",firmware:"Firmware",kernelLanguage:"Lenguaje del kernel",bootloader:"Cargador de arranque",guestMemory:"RAM invitada (MiB)",virtualCpus:"CPU virtuales",applySettings:"Aplicar ajustes",general:"General",appearance:"Apariencia",language:"Idioma",editor:"Editor",osArchitecture:"SO y arquitectura",memory:"Memoria",emulator:"QEMU y emulador",toolchain:"Toolchain",storage:"Almacenamiento y datos",advanced:"Avanzado",source:"Código",machine:"Máquina",build:"Compilar",importFiles:"Importar archivos",exportProject:"Exportar proyecto",buildBoot:"Compilar y arrancar",projectFiles:"Archivos del proyecto",cancel:"Cancelar",machineDisplay:"Pantalla de máquina",noMachineSession:"Sin sesión de máquina",connectQemuPrompt:"Conecta Kerno Local Service para iniciar QEMU."},
  pt:{settings:"Configurações",back:"Voltar",welcomeTitle:"Construa seu próprio sistema operacional.",welcomeSubtitle:"Ambiente focado em kernel, máquina, memória e emulação.",newProject:"Novo projeto",newProjectDesc:"Crie um workspace OS a partir de um modelo kernel.",loadProject:"Carregar projeto",loadProjectDesc:"Abra um arquivo Kerno ou diretório de fontes.",configureIDE:"Configurar IDE",configureDesc:"Defina idioma, aparência e ferramentas locais.",recentProjects:"Projetos recentes",noRecent:"Nenhum projeto recente",noRecentDesc:"Crie ou carregue um projeto de SO.",createWorkspace:"Criar workspace",projectName:"Nome do projeto",starterTemplate:"Modelo inicial",architecture:"Arquitetura",firmware:"Firmware",kernelLanguage:"Linguagem do kernel",bootloader:"Bootloader",guestMemory:"RAM convidada (MiB)",virtualCpus:"CPUs virtuais",applySettings:"Aplicar configurações",general:"Geral",appearance:"Aparência",language:"Idioma",editor:"Editor",osArchitecture:"SO e arquitetura",memory:"Memória",emulator:"QEMU e emulador",toolchain:"Toolchain",storage:"Armazenamento e dados",advanced:"Avançado",source:"Código-fonte",machine:"Máquina",build:"Build",importFiles:"Importar arquivos",exportProject:"Exportar projeto",buildBoot:"Build & Boot",projectFiles:"Arquivos do projeto",cancel:"Cancelar",machineDisplay:"Tela da máquina",noMachineSession:"Nenhuma sessão",connectQemuPrompt:"Conecte Kerno Local Service para iniciar o QEMU."},
  ru:{settings:"Настройки",back:"Назад",welcomeTitle:"Создайте собственную операционную систему.",welcomeSubtitle:"Среда для ядра, конфигурации машины, памяти и эмулятора.",newProject:"Новый проект",newProjectDesc:"Создайте рабочую область ОС из шаблона ядра.",loadProject:"Загрузить проект",loadProjectDesc:"Откройте архив Kerno или каталог исходников.",configureIDE:"Настроить IDE",configureDesc:"Настройте язык, оформление и локальные инструменты.",recentProjects:"Недавние проекты",noRecent:"Нет недавних проектов",noRecentDesc:"Создайте или загрузите проект ОС.",createWorkspace:"Создать рабочую область",projectName:"Имя проекта",starterTemplate:"Шаблон",architecture:"Архитектура",firmware:"Прошивка",kernelLanguage:"Язык ядра",bootloader:"Загрузчик",guestMemory:"Память гостя (MiB)",virtualCpus:"Виртуальные CPU",applySettings:"Применить настройки",general:"Общие",appearance:"Оформление",language:"Язык",editor:"Редактор",osArchitecture:"ОС и архитектура",memory:"Память",emulator:"QEMU и эмулятор",toolchain:"Инструменты",storage:"Хранилище и данные",advanced:"Дополнительно",source:"Исходники",machine:"Машина",build:"Сборка",importFiles:"Импорт файлов",exportProject:"Экспорт проекта",buildBoot:"Сборка и запуск",projectFiles:"Файлы проекта",cancel:"Отмена",machineDisplay:"Экран машины",noMachineSession:"Нет сеанса машины",connectQemuPrompt:"Подключите Kerno Local Service для запуска QEMU."},
  tr:{settings:"Ayarlar",back:"Geri",welcomeTitle:"Kendi işletim sisteminizi oluşturun.",welcomeSubtitle:"Kernel kodu, makine, bellek ve emülasyon ortamı.",newProject:"Yeni proje",newProjectDesc:"Kernel şablonundan OS çalışma alanı oluşturun.",loadProject:"Projeyi yükle",loadProjectDesc:"Kerno arşivi veya kaynak klasörü açın.",configureIDE:"IDE'yi yapılandır",configureDesc:"Dil, görünüm ve yerel araçları ayarlayın.",recentProjects:"Son projeler",noRecent:"Yakın zamanda proje yok",noRecentDesc:"Bir OS projesi oluşturun veya yükleyin.",createWorkspace:"Çalışma alanı oluştur",projectName:"Proje adı",starterTemplate:"Başlangıç şablonu",architecture:"Mimari",firmware:"Firmware",kernelLanguage:"Kernel dili",bootloader:"Önyükleyici",guestMemory:"Konuk RAM (MiB)",virtualCpus:"Sanal CPU",applySettings:"Ayarları uygula",general:"Genel",appearance:"Görünüm",language:"Dil",editor:"Editör",osArchitecture:"OS ve Mimari",memory:"Bellek",emulator:"QEMU ve Emülatör",toolchain:"Araç zinciri",storage:"Depolama ve Veri",advanced:"Gelişmiş",source:"Kaynak",machine:"Makine",build:"Derleme",importFiles:"Dosyaları içe aktar",exportProject:"Projeyi dışa aktar",buildBoot:"Derle ve başlat",projectFiles:"Proje dosyaları",cancel:"İptal",machineDisplay:"Makine ekranı",noMachineSession:"Makine oturumu yok",connectQemuPrompt:"QEMU için Kerno Local Service'e bağlanın."},
  ar:{settings:"الإعدادات",back:"رجوع",welcomeTitle:"أنشئ نظام التشغيل الخاص بك.",welcomeSubtitle:"بيئة متخصصة للنواة وإعداد الجهاز والذاكرة والمحاكي.",newProject:"مشروع جديد",newProjectDesc:"إنشاء مساحة عمل من قالب نواة.",loadProject:"تحميل مشروع",loadProjectDesc:"افتح أرشيف Kerno أو مجلد المصدر.",configureIDE:"تكوين IDE",configureDesc:"اضبط اللغة والمظهر والأدوات المحلية.",recentProjects:"المشاريع الأخيرة",noRecent:"لا توجد مشاريع حديثة",noRecentDesc:"أنشئ مشروع نظام تشغيل أو حمّله.",createWorkspace:"إنشاء مساحة عمل",projectName:"اسم المشروع",starterTemplate:"القالب الأساسي",architecture:"المعمارية",firmware:"البرنامج الثابت",kernelLanguage:"لغة النواة",bootloader:"محمل الإقلاع",guestMemory:"ذاكرة الضيف (MiB)",virtualCpus:"وحدات CPU افتراضية",applySettings:"تطبيق الإعدادات",general:"عام",appearance:"المظهر",language:"اللغة",editor:"المحرر",osArchitecture:"النظام والمعمارية",memory:"الذاكرة",emulator:"QEMU والمحاكي",toolchain:"سلسلة الأدوات",storage:"التخزين والبيانات",advanced:"متقدم",source:"المصدر",machine:"الجهاز",build:"البناء",importFiles:"استيراد الملفات",exportProject:"تصدير المشروع",buildBoot:"بناء وتشغيل",projectFiles:"ملفات المشروع",cancel:"إلغاء",machineDisplay:"عرض الجهاز",noMachineSession:"لا توجد جلسة جهاز",connectQemuPrompt:"اتصل بخدمة Kerno المحلية لتشغيل QEMU."},
  hi:{settings:"सेटिंग्स",back:"वापस",welcomeTitle:"अपना ऑपरेटिंग सिस्टम बनाएं।",welcomeSubtitle:"कर्नेल स्रोत, मशीन कॉन्फ़िगरेशन, मेमोरी और एमुलेटर के लिए वातावरण।",newProject:"नया प्रोजेक्ट",newProjectDesc:"कर्नेल टेम्पलेट से OS वर्कस्पेस बनाएं।",loadProject:"प्रोजेक्ट लोड करें",loadProjectDesc:"Kerno आर्काइव या स्रोत फ़ोल्डर खोलें।",configureIDE:"IDE कॉन्फ़िगर करें",configureDesc:"भाषा, रूप और स्थानीय टूल सेट करें।",recentProjects:"हाल के प्रोजेक्ट",noRecent:"कोई हाल का प्रोजेक्ट नहीं",noRecentDesc:"OS प्रोजेक्ट बनाएं या लोड करें।",createWorkspace:"वर्कस्पेस बनाएं",projectName:"प्रोजेक्ट का नाम",starterTemplate:"स्टार्टर टेम्पलेट",architecture:"आर्किटेक्चर",firmware:"फर्मवेयर",kernelLanguage:"कर्नेल भाषा",bootloader:"बूटलोडर",guestMemory:"गेस्ट RAM (MiB)",virtualCpus:"वर्चुअल CPU",applySettings:"सेटिंग्स लागू करें",general:"सामान्य",appearance:"दिखावट",language:"भाषा",editor:"एडिटर",osArchitecture:"OS और आर्किटेक्चर",memory:"मेमोरी",emulator:"QEMU और एमुलेटर",toolchain:"टूलचेन",storage:"स्टोरेज और डेटा",advanced:"उन्नत",source:"स्रोत",machine:"मशीन",build:"बिल्ड",importFiles:"फ़ाइलें आयात करें",exportProject:"प्रोजेक्ट निर्यात करें",buildBoot:"बिल्ड और बूट",projectFiles:"प्रोजेक्ट फ़ाइलें",cancel:"रद्द करें",machineDisplay:"मशीन डिस्प्ले",noMachineSession:"कोई मशीन सत्र नहीं",connectQemuPrompt:"QEMU चलाने के लिए Kerno Local Service से कनेक्ट करें।"},
  it:{settings:"Impostazioni",back:"Indietro",welcomeTitle:"Costruisci il tuo sistema operativo.",welcomeSubtitle:"Ambiente dedicato a kernel, macchina, memoria ed emulazione.",newProject:"Nuovo progetto",newProjectDesc:"Crea un workspace OS da un modello kernel.",loadProject:"Carica progetto",loadProjectDesc:"Apri un archivio Kerno o una cartella sorgente.",configureIDE:"Configura IDE",configureDesc:"Imposta lingua, aspetto e strumenti locali.",recentProjects:"Progetti recenti",noRecent:"Nessun progetto recente",noRecentDesc:"Crea o carica un progetto OS.",createWorkspace:"Crea workspace",projectName:"Nome progetto",starterTemplate:"Modello iniziale",architecture:"Architettura",firmware:"Firmware",kernelLanguage:"Linguaggio kernel",bootloader:"Bootloader",guestMemory:"RAM guest (MiB)",virtualCpus:"CPU virtuali",applySettings:"Applica impostazioni",general:"Generale",appearance:"Aspetto",language:"Lingua",editor:"Editor",osArchitecture:"OS e Architettura",memory:"Memoria",emulator:"QEMU ed emulatore",toolchain:"Toolchain",storage:"Archiviazione e dati",advanced:"Avanzate",source:"Sorgente",machine:"Macchina",build:"Build",importFiles:"Importa file",exportProject:"Esporta progetto",buildBoot:"Build & Boot",projectFiles:"File progetto",cancel:"Annulla",machineDisplay:"Display macchina",noMachineSession:"Nessuna sessione",connectQemuPrompt:"Connetti Kerno Local Service per avviare QEMU."}
};

const UI_COPY = {
  "en": {
    "meta.title": "Kerno — Operating System Builder",
    "meta.description": "Kerno is an operating-system development environment for kernel projects, native builds and QEMU testing.",
    "landing.brand.aria": "Kerno — Operating System Development Environment",
    "landing.brand.tagline": "OS DEVELOPMENT ENVIRONMENT",
    "landing.nav.aria": "Explore Kerno",
    "landing.nav.platform": "Platform",
    "landing.nav.workflow": "Workflow",
    "landing.nav.academy": "Academy",
    "landing.nav.openFolder": "Open folder",
    "landing.nav.theme": "Theme",
    "landing.nav.themeTitle": "Change color theme",
    "landing.hero.kicker": "KERNEL ENGINEERING · BROWSER IDE",
    "landing.hero.title": "Build an operating system, starting with the kernel.",
    "landing.hero.subtitle": "Kerno brings together source editing, project structure, machine configuration and QEMU testing. The current native kernel target uses C/C++ and Assembly; Python is available for scripts and tooling.",
    "landing.hero.proof.kernel": "C/C++ kernel source",
    "landing.hero.proof.boot": "Assembly boot code",
    "landing.hero.proof.iso": "ISO validation + QEMU",
    "landing.hero.cta.primary": "Create an OS project",
    "landing.hero.cta.secondary": "Explore the workflow",
    "landing.hero.preview.label": "Example · kernel.cpp",
    "landing.hero.preview.target": "x86_64 · C++",
    "landing.hero.preview.caption": "Example source preview",
    "landing.hero.preview.pipeline": "BUILD → ISO → QEMU",
    "landing.hero.role.web": "Browser IDE for editing and project setup",
    "landing.hero.role.local": "Kerno Local Service for native tools and QEMU",
    "landing.hero.target": "Currently supported native target: x86_64 · BIOS · GRUB · Multiboot2",
    "landing.action.new.title": "New project",
    "landing.action.new.body": "Create a structured OS workspace from a kernel template.",
    "landing.action.new.link": "Start a project →",
    "landing.action.load.title": "Load project",
    "landing.action.load.body": "Open a Kerno archive, project manifest or source directory.",
    "landing.action.load.link": "Open a workspace →",
    "landing.action.settings.title": "Configure Kerno",
    "landing.action.settings.body": "Adjust the interface, editor, project defaults and local tools.",
    "landing.action.settings.link": "Open settings →",
    "landing.platform.kicker": "A COMPLETE KERNEL WORKSPACE",
    "landing.platform.title": "The tools around your kernel,",
    "landing.platform.title.accent": "in one workspace.",
    "landing.platform.body": "Move from source code to a validated boot image with a workflow built for low-level development.",
    "landing.platform.source.index": "01 / SOURCE",
    "landing.platform.source.title": "Kernel source studio",
    "landing.platform.source.body": "Edit C, C++, Assembly, linker scripts and GRUB configuration in a multi-file workspace.",
    "landing.platform.source.tag.editor": "Monaco Editor",
    "landing.platform.source.tag.tree": "Project explorer",
    "landing.platform.source.tag.split": "Split editor",
    "landing.platform.machine.index": "02 / MACHINE",
    "landing.platform.machine.title": "Machine configuration",
    "landing.platform.machine.body": "Review guest memory, virtual CPUs, machine type and display before starting QEMU.",
    "landing.platform.machine.tag.memory": "Guest memory",
    "landing.platform.build.index": "03 / BUILD",
    "landing.platform.build.title": "Native build pipeline",
    "landing.platform.build.body": "Assemble, compile and link locally, then validate ELF64, Multiboot2, ISO9660 and El Torito before accepting an ISO.",
    "landing.platform.build.tag.health": "Build checks",
    "landing.workflow.kicker": "FROM FIRST FILE TO FIRST BOOT",
    "landing.workflow.title": "A clear path through kernel engineering.",
    "landing.workflow.body": "Prepare the host, create the kernel project, validate the boot image, then inspect its execution in QEMU.",
    "landing.workflow.cta": "Open the step-by-step guide",
    "landing.workflow.step1.title": "Prepare",
    "landing.workflow.step1.body": "Connect the local service and check the native toolchain.",
    "landing.workflow.step2.title": "Create",
    "landing.workflow.step2.body": "Set up the boot entry, kernel modules and linker layout.",
    "landing.workflow.step3.title": "Build and verify",
    "landing.workflow.step3.body": "Check the ELF, Multiboot2 header and ISO boot structure.",
    "landing.workflow.step4.title": "Boot and inspect",
    "landing.workflow.step4.body": "Run the image in QEMU and review the serial output.",
    "landing.iso.kicker": "UNDERSTAND THE BOOT IMAGE",
    "landing.iso.title": "Make your first boot a result you can explain.",
    "landing.iso.body": "Follow the boot chain, review each validation result and understand what your kernel has—and has not—implemented.",
    "landing.iso.cta": "Learn the ISO workflow",
    "landing.recent.kicker": "WORKSPACE HISTORY",
    "landing.recent.title": "Recent projects",
    "landing.recent.clear": "Clear history",
    "landing.recent.empty.title": "No recent projects",
    "landing.recent.empty.body": "Create or load an OS project to get started.",
    "landing.footer.brand": "OS DEVELOPMENT ENVIRONMENT",
    "landing.footer.note": "No account required · Project data stays in this browser until exported",
    "landing.footer.academy": "Academy",
    "landing.footer.repo": "GitHub",
    "landing.footer.docs": "Local Service guide",
    "wizard.project": "Project",
    "wizard.target": "Target",
    "wizard.machine": "Machine",
    "wizard.review": "Review",
    "wizard.panel.project": "STEP 01 · PROJECT IDENTITY",
    "wizard.panel.target": "STEP 02 · BOOT TARGET",
    "wizard.panel.machine": "STEP 03 · VIRTUAL HARDWARE",
    "wizard.panel.review": "STEP 04 · FINAL CHECK",
    "wizard.projectHeading": "Name your operating system",
    "wizard.projectCopy": "Choose a workspace name and the starting kernel foundation.",
    "wizard.templateNote": "Templates generate editable starter files and documentation. They do not replace a native toolchain.",
    "wizard.targetHeading": "Choose the platform",
    "wizard.targetCopy": "Set the CPU architecture, firmware handoff, kernel language and boot loader.",
    "wizard.machineHeading": "Set up your first machine",
    "wizard.machineCopy": "These settings create the first saved QEMU profile. You can add more machine profiles inside the project.",
    "wizard.machineNote": "QEMU runs on your own computer through Kerno Local Service. The web page does not run virtual machines by itself.",
    "wizard.reviewHeading": "Review your OS workspace",
    "wizard.reviewCopy": "Check the project, target and first machine profile before creating the files.",
    "wizard.previous": "Previous",
    "wizard.next": "Continue",
    "wizard.previewCaption": "FILES THAT WILL BE CREATED",
    "wizard.nativeGate": "NATIVE BUILD TARGET",
    "wizard.nativeTargetNote": "Validated native ISO pipeline",
    "machine.profiles": "SAVED MACHINE PROFILES",
    "machine.chooseProfile": "Choose a virtual machine",
    "machine.newProfile": "+ New profile",
    "machine.profileSummary": "Profiles are saved with this OS project.",
    "machine.duplicate": "Duplicate",
    "machine.delete": "Delete",
    "machine.profileName": "Profile name",
    "machine.singleRuntime": "One QEMU guest runs at a time. Stop the current guest before changing profiles",
    "academy.header.back": "← Project Hub",
    "academy.header.label": "LEARNING PATH",
    "academy.header.level": "BEGINNER → BUILDER",
    "academy.header.reset": "Reset progress",
    "academy.hero.kicker": "KERNO ACADEMY / OS ENGINEERING",
    "academy.hero.title": "From the basics to",
    "academy.hero.title.accent": "your first kernel boot.",
    "academy.hero.body": "A guided course from learning the workspace to building and inspecting an x86_64 bootable ISO. Move through each stage at your own pace.",
    "academy.progress.title": "Your learning progress",
    "academy.progress.count": "0 of 9 stages completed",
    "academy.progress.start": "START HERE",
    "academy.progress.next": "Next: Understand Kerno",
    "academy.contents": "COURSE CONTENTS",
    "academy.stage0.nav": "00 · Understand Kerno",
    "academy.stage1.nav": "01 · Prepare your PC",
    "academy.stage2.nav": "02 · Create a kernel project",
    "academy.stage3.nav": "03 · Follow the boot chain",
    "academy.stage4.nav": "04 · Read the kernel layout",
    "academy.stage5.nav": "05 · Explore core subsystems",
    "academy.stage6.nav": "06 · Check the toolchain",
    "academy.stage7.nav": "07 · Build and validate an ISO",
    "academy.stage8.nav": "08 · Boot in QEMU",
    "academy.side.note.title": "Keep the checks separate",
    "academy.side.note.body": "A successful compiler exit is not enough. Kerno also checks the kernel format, boot header, ISO structure and emulator launch.",
    "academy.stage0.category": "FOUNDATION",
    "academy.stage0.title": "Understand what Kerno does",
    "academy.stage0.body": "Kerno has two parts. The website is the browser IDE for editing and project setup. Kerno Local Service is a separate program on your computer that runs the native compiler, GRUB tools and QEMU.",
    "academy.stage0.diagram.web": "Kerno Browser IDE",
    "academy.stage0.diagram.web.detail": "Editor · project · settings",
    "academy.stage0.diagram.local": "Kerno Local Service",
    "academy.stage0.diagram.local.detail": "Compiler · ISO · emulator",
    "academy.stage0.diagram.output": "Your OS image",
    "academy.stage0.diagram.output.detail": "Kernel ELF · bootable ISO",
    "academy.stage0.tip.title": "Key concept",
    "academy.stage0.tip.body": "The browser does not compile a kernel on its own. It sends a structured project manifest to the paired Local Service, which runs native tools on your computer.",
    "academy.complete": "Mark stage complete",
    "academy.stage1.category": "HOST SETUP",
    "academy.stage1.title": "Prepare your PC and connect the tools",
    "academy.stage1.body": "The first supported native target is x86_64 + BIOS + GRUB + Multiboot2. You need Python 3.10+, NASM, x86_64 C/C++ cross-compilers, an ELF linker, GRUB ISO tooling, xorriso and QEMU.",
    "academy.stage1.tip.title": "On Windows",
    "academy.stage1.tip.body": "Run local-agent/start-local-agent.bat. Copy the pairing token printed in the terminal into Settings → Advanced. Keep the service running while you build or test.",
    "academy.stage1.action": "Open toolchain settings ↗",
    "academy.stage1.docs": "Read the Local Service setup guide",
    "academy.stage2.category": "PROJECT SETUP",
    "academy.stage2.title": "Create your first kernel project",
    "academy.stage2.body": "Choose New Project and select x86_64, BIOS, GRUB, and C or C++. The generated scaffold includes the Multiboot2 entry, linker script, kernel source, serial console, memory helpers and starter IDT/PMM modules.",
    "academy.stage2.tip.title": "Why the target matters",
    "academy.stage2.tip.body": "Changing architecture metadata does not convert the boot assembly, ABI or linker layout. Only the x86_64 BIOS + GRUB + Multiboot2 path is currently enabled for native ISO builds.",
    "academy.stage2.action": "Create a new project ↗",
    "academy.stage3.category": "BOOT ARCHITECTURE",
    "academy.stage3.title": "Follow the boot chain",
    "academy.stage3.body": "On the current BIOS target, firmware loads GRUB. GRUB recognises the Multiboot2 header and transfers control to the kernel entry point. The x86_64 entry stub starts in 32-bit protected mode, checks CPU capabilities, creates an identity map for the first 1 GiB, enables PAE and long mode, then calls kernel_main.",
    "academy.stage3.tip.title": "What GRUB passes to the kernel",
    "academy.stage3.tip.body": "Multiboot2 provides a boot magic value and a pointer to boot information. Kerno's entry stub forwards these values so the kernel can inspect the memory map and other boot tags.",
    "academy.stage4.category": "KERNEL SOURCE",
    "academy.stage4.title": "Read the source files and linker layout",
    "academy.stage4.body": "The Assembly entry exports _start. The linker script places the Multiboot2 header near the beginning of the ELF image, then arranges text, read-only data, writable data and BSS at the configured kernel base. The kernel is freestanding: it cannot rely on a hosted operating-system runtime or standard startup code.",
    "academy.stage4.tip.title": "Freestanding compilation",
    "academy.stage4.tip.body": "The initial pipeline disables hosted assumptions such as built-in memory routines, stack protector, PIE and C++ exceptions/RTTI. New modules must still provide any runtime primitives they need.",
    "academy.stage5.category": "LOW-LEVEL SUBSYSTEMS",
    "academy.stage5.title": "Explore memory, console and interrupts",
    "academy.stage5.body": "The starter PMM uses the Multiboot2 memory map to manage 4 KiB physical frames within the first 1 GiB identity-mapped region. Serial output uses COM1 for diagnostics; the text console uses legacy VGA text memory. The IDT installs a fail-stop default handler.",
    "academy.stage5.tip.title": "Current limitations",
    "academy.stage5.tip.body": "This is a learning kernel foundation, not a complete OS. It does not yet include a general heap, complete virtual memory manager, interrupt controller/PIC/APIC, scheduler, drivers, filesystem or SMP. External interrupts remain disabled.",
    "academy.stage6.category": "PRE-BUILD CHECK",
    "academy.stage6.title": "Run the toolchain health check",
    "academy.stage6.body": "Open Settings → Toolchain and run the local scan. Confirm that NASM, both cross-compilers, the linker, GRUB and xorriso are available. QEMU is required for the final stage. Both compiler targets should report an x86_64 triple.",
    "academy.stage6.tip.title": "Do not skip this check",
    "academy.stage6.tip.body": "A compiler found on PATH is not necessarily configured for the right target. Kerno checks compiler target triples before compiling.",
    "academy.stage6.action": "Run the toolchain health check ↗",
    "academy.stage7.category": "BOOTABLE IMAGE",
    "academy.stage7.title": "Build and validate the ISO",
    "academy.stage7.body": "The native pipeline runs in stages. Kerno accepts an ISO only after the kernel and boot image pass the required independent checks.",
    "academy.stage7.step1.title": "Assemble",
    "academy.stage7.step1.body": "NASM → ELF64 objects",
    "academy.stage7.step2.title": "Compile",
    "academy.stage7.step2.body": "C/C++ → freestanding objects",
    "academy.stage7.step3.title": "Link",
    "academy.stage7.step3.body": "ELF64 x86_64 kernel",
    "academy.stage7.step4.title": "Verify kernel",
    "academy.stage7.step4.body": "Entry point + Multiboot2",
    "academy.stage7.step5.title": "Stage ISO files",
    "academy.stage7.step5.body": "/boot/kernel.elf + grub.cfg",
    "academy.stage7.step6.title": "Package",
    "academy.stage7.step6.body": "grub-mkrescue + xorriso",
    "academy.stage7.step7.title": "Inspect ISO",
    "academy.stage7.step7.body": "ISO9660 + El Torito + file paths",
    "academy.stage7.step8.title": "Register artifact",
    "academy.stage7.step8.body": "Only after every required check passes",
    "academy.stage7.tip.title": "What the ISO contains",
    "academy.stage7.tip.body": "The staging directory places the kernel at /boot/kernel.elf and the GRUB menu at /boot/grub/grub.cfg. The image must contain a valid ISO9660 volume descriptor and an El Torito boot catalog for legacy BIOS boot.",
    "academy.stage7.action": "Open the Build workspace ↗",
    "academy.stage8.category": "FIRST BOOT",
    "academy.stage8.title": "Boot the ISO in QEMU and inspect the output",
    "academy.stage8.body": "After verification, start the QEMU guest with the matching x86_64 BIOS profile. Inspect the VGA display and COM1 serial output. A QEMU process that remains open does not by itself prove that the kernel executed successfully.",
    "academy.stage8.tip.title": "When something fails",
    "academy.stage8.tip.body": "Start with the build health report, then inspect QEMU process logs and serial output. A valid ISO can still contain a kernel with a runtime fault, so image validation and successful guest execution are separate checks.",
    "academy.stage8.finish.title": "Your first kernel boot milestone",
    "academy.stage8.finish.body": "Save the project, export a source archive and keep the verified ISO together with its build logs.",
    "academy.stage8.action": "Start a kernel project",
    "academy.stage8.repo": "Explore the source repository",
    "academy.footer": "KERNO ACADEMY · LEARN BY BUILDING",
    "academy.footer.top": "Back to top ↑",
    "wizard.kicker": "PROJECT SCAFFOLDING",
    "wizard.step": "NEW WORKSPACE / 01",
    "wizard.aside": "PROJECT STRUCTURE",
    "settings.kicker": "ENVIRONMENT CONTROL",
    "settings.eyebrow": "ENVIRONMENT",
    "settings.description": "Control how Kerno behaves across projects.",
    "workspace.save": "Save",
    "workspace.newFile": "New file",
    "workspace.importFolder": "Import folder",
    "workspace.selectFile": "Select a source file",
    "workspace.split": "Split editor",
    "workspace.saveFile": "Save file",
    "workspace.exportFile": "Export file",
    "workspace.empty.title": "No source file selected",
    "workspace.empty.body": "Choose a file from the project tree or create a new source module.",
    "workspace.empty.action": "Create source file",
    "workspace.secondSource": "SECOND SOURCE",
    "workspace.ready": "Workspace ready",
    "workspace.quickCheck": "Quick check ready",
    "machine.kicker": "VIRTUAL MACHINE OUTPUT",
    "machine.notConnected": "QEMU not connected",
    "machine.serial": "SERIAL / COM1",
    "machine.clear": "Clear",
    "machine.profile": "MACHINE PROFILE",
    "machine.hardware": "Virtual hardware",
    "machine.architecture": "Architecture",
    "machine.type": "Machine type",
    "machine.memory": "Guest memory",
    "machine.cpus": "vCPU cores",
    "machine.display": "Display",
    "machine.cpu": "CPU model",
    "machine.acceleration": "Acceleration",
    "machine.network": "Network",
    "machine.backend": "Serial backend",
    "machine.connect": "Connect local service",
    "machine.start": "Start QEMU",
    "machine.stop": "Stop machine",
    "machine.note": "QEMU is managed by Kerno Local Service. The browser does not execute native emulator processes.",
    "build.kicker": "NATIVE TOOLCHAIN",
    "build.target": "Target",
    "build.bootloader": "Bootloader",
    "build.language": "Kernel language",
    "build.output": "Output format",
    "build.run": "Run native build",
    "build.configure": "Configure toolchain",
    "build.disclaimer": "A build is only reported as successful after the local service returns a verified artifact and a successful process status.",
    "build.events": "BUILD EVENTS",
    "build.none": "NO BUILD RUN",
    "build.empty": "No build has been requested.",
    "newOsWorkspace": "New operating system workspace",
    "newOsLead": "Choose the machine target and kernel foundation. Kerno creates the initial source tree and project configuration.",
    "scaffoldNote": "These are editable source files. A verified boot image still requires a matching native toolchain and boot protocol.",
    "machineDesc": "Live guest output is streamed from the connected local QEMU service.",
    "buildConfiguration": "Build configuration",
    "buildConfigurationDesc": "Review the target before invoking the connected native build service."
  },
  "id": {
    "meta.title": "Kerno — Lingkungan Pengembangan Sistem Operasi",
    "meta.description": "Kerno adalah lingkungan pengembangan sistem operasi untuk proyek kernel, build native, dan pengujian melalui QEMU.",
    "landing.brand.aria": "Kerno — Lingkungan Pengembangan Sistem Operasi",
    "landing.brand.tagline": "LINGKUNGAN PENGEMBANGAN OS",
    "landing.nav.aria": "Jelajahi Kerno",
    "landing.nav.platform": "Fitur",
    "landing.nav.workflow": "Alur kerja",
    "landing.nav.academy": "Akademi",
    "landing.nav.openFolder": "Buka folder",
    "landing.nav.theme": "Tema",
    "landing.nav.themeTitle": "Ganti tema warna",
    "landing.hero.kicker": "REKAYASA KERNEL · IDE BERBASIS BROWSER",
    "landing.hero.title": "Bangun sistem operasi, mulai dari kernel.",
    "landing.hero.subtitle": "Kerno menyatukan penyuntingan source, struktur proyek, konfigurasi mesin, dan pengujian melalui QEMU. Target kernel native saat ini menggunakan C/C++ dan Assembly; Python tersedia untuk skrip dan tooling.",
    "landing.hero.proof.kernel": "Source kernel C/C++",
    "landing.hero.proof.boot": "Kode boot Assembly",
    "landing.hero.proof.iso": "Verifikasi ISO + QEMU",
    "landing.hero.cta.primary": "Buat proyek OS",
    "landing.hero.cta.secondary": "Pelajari alur kerja",
    "landing.hero.preview.label": "Contoh · kernel.cpp",
    "landing.hero.preview.target": "x86_64 · C++",
    "landing.hero.preview.caption": "Cuplikan source contoh",
    "landing.hero.preview.pipeline": "BUILD → ISO → QEMU",
    "landing.hero.role.web": "IDE browser untuk penyuntingan dan pengaturan proyek",
    "landing.hero.role.local": "Kerno Local Service untuk tool native dan QEMU",
    "landing.hero.target": "Target build native yang saat ini didukung: x86_64 · BIOS · GRUB · Multiboot2",
    "landing.action.new.title": "Proyek baru",
    "landing.action.new.body": "Buat workspace OS terstruktur dari template kernel.",
    "landing.action.new.link": "Mulai proyek →",
    "landing.action.load.title": "Muat proyek",
    "landing.action.load.body": "Buka arsip Kerno, manifest proyek, atau direktori source.",
    "landing.action.load.link": "Buka workspace →",
    "landing.action.settings.title": "Atur Kerno",
    "landing.action.settings.body": "Sesuaikan antarmuka, editor, default proyek, dan tool lokal.",
    "landing.action.settings.link": "Buka pengaturan →",
    "landing.platform.kicker": "SATU WORKSPACE UNTUK PENGEMBANGAN KERNEL",
    "landing.platform.title": "Perangkat kerja untuk kernel,",
    "landing.platform.title.accent": "dalam satu workspace.",
    "landing.platform.body": "Mulai dari source code hingga citra boot yang tervalidasi melalui alur kerja khusus pengembangan tingkat rendah.",
    "landing.platform.source.index": "01 / SOURCE",
    "landing.platform.source.title": "Studio source kernel",
    "landing.platform.source.body": "Sunting C, C++, Assembly, linker script, dan konfigurasi GRUB dalam workspace multi-berkas.",
    "landing.platform.source.tag.editor": "Monaco Editor",
    "landing.platform.source.tag.tree": "Penjelajah proyek",
    "landing.platform.source.tag.split": "Editor terpisah",
    "landing.platform.machine.index": "02 / MESIN",
    "landing.platform.machine.title": "Konfigurasi mesin",
    "landing.platform.machine.body": "Tinjau memori guest, jumlah vCPU, jenis mesin, dan tampilan sebelum menjalankan QEMU.",
    "landing.platform.machine.tag.memory": "Memori guest",
    "landing.platform.build.index": "03 / BUILD",
    "landing.platform.build.title": "Pipeline build native",
    "landing.platform.build.body": "Jalankan assembler, compiler, dan linker secara lokal; lalu verifikasi ELF64, Multiboot2, ISO9660, dan El Torito sebelum menerima ISO.",
    "landing.platform.build.tag.health": "Pemeriksaan build",
    "landing.workflow.kicker": "DARI BERKAS PERTAMA HINGGA BOOT PERTAMA",
    "landing.workflow.title": "Alur yang jelas untuk rekayasa kernel.",
    "landing.workflow.body": "Siapkan komputer host, buat proyek kernel, validasi citra boot, lalu periksa proses eksekusinya di QEMU.",
    "landing.workflow.cta": "Buka panduan langkah demi langkah",
    "landing.workflow.step1.title": "Persiapkan",
    "landing.workflow.step1.body": "Hubungkan layanan lokal dan periksa toolchain native.",
    "landing.workflow.step2.title": "Buat proyek",
    "landing.workflow.step2.body": "Siapkan boot entry, modul kernel, dan tata letak linker.",
    "landing.workflow.step3.title": "Build dan verifikasi",
    "landing.workflow.step3.body": "Periksa ELF, header Multiboot2, dan struktur boot ISO.",
    "landing.workflow.step4.title": "Boot dan amati",
    "landing.workflow.step4.body": "Jalankan citra di QEMU dan periksa keluaran serial.",
    "landing.iso.kicker": "PAHAMI CITRA BOOT",
    "landing.iso.title": "Jadikan boot pertama sebagai hasil yang dapat dijelaskan.",
    "landing.iso.body": "Ikuti rantai boot, tinjau setiap hasil validasi, dan pahami bagian kernel yang sudah maupun belum diimplementasikan.",
    "landing.iso.cta": "Pelajari alur ISO",
    "landing.recent.kicker": "RIWAYAT WORKSPACE",
    "landing.recent.title": "Proyek terbaru",
    "landing.recent.clear": "Hapus riwayat",
    "landing.recent.empty.title": "Belum ada proyek",
    "landing.recent.empty.body": "Buat atau muat proyek OS untuk memulai.",
    "landing.footer.brand": "LINGKUNGAN PENGEMBANGAN SISTEM OPERASI",
    "landing.footer.note": "Tanpa akun · Data proyek tersimpan di browser ini sampai diekspor",
    "landing.footer.academy": "Akademi",
    "landing.footer.repo": "GitHub",
    "landing.footer.docs": "Panduan Local Service",
    "wizard.project": "Proyek",
    "wizard.target": "Target",
    "wizard.machine": "Mesin",
    "wizard.review": "Tinjau",
    "wizard.panel.project": "LANGKAH 01 · IDENTITAS PROYEK",
    "wizard.panel.target": "LANGKAH 02 · TARGET BOOT",
    "wizard.panel.machine": "LANGKAH 03 · PERANGKAT KERAS VIRTUAL",
    "wizard.panel.review": "LANGKAH 04 · PEMERIKSAAN AKHIR",
    "wizard.projectHeading": "Beri nama sistem operasi",
    "wizard.projectCopy": "Tentukan nama workspace dan fondasi awal kernel.",
    "wizard.templateNote": "Template menghasilkan source awal dan dokumentasi yang dapat diedit. Toolchain native tetap diperlukan.",
    "wizard.targetHeading": "Pilih platform",
    "wizard.targetCopy": "Atur arsitektur CPU, firmware, bahasa kernel, dan bootloader.",
    "wizard.machineHeading": "Siapkan mesin pertama",
    "wizard.machineCopy": "Pengaturan ini membuat profil QEMU pertama. Profil mesin lain dapat ditambahkan setelah proyek dibuat.",
    "wizard.machineNote": "QEMU berjalan di komputer kamu melalui Kerno Local Service. Situs web tidak menjalankan mesin virtual sendirian.",
    "wizard.reviewHeading": "Periksa workspace OS",
    "wizard.reviewCopy": "Periksa proyek, target, dan profil mesin pertama sebelum membuat berkas.",
    "wizard.previous": "Sebelumnya",
    "wizard.next": "Lanjutkan",
    "wizard.previewCaption": "BERKAS YANG AKAN DIBUAT",
    "wizard.nativeGate": "TARGET BUILD NATIVE",
    "wizard.nativeTargetNote": "Pipeline ISO native tervalidasi",
    "machine.profiles": "PROFIL MESIN TERSIMPAN",
    "machine.chooseProfile": "Pilih mesin virtual",
    "machine.newProfile": "+ Profil baru",
    "machine.profileSummary": "Profil disimpan bersama proyek OS ini.",
    "machine.duplicate": "Duplikasi",
    "machine.delete": "Hapus",
    "machine.profileName": "Nama profil",
    "machine.singleRuntime": "QEMU hanya menjalankan satu guest pada satu waktu. Hentikan guest sebelum mengganti profil",
    "academy.header.back": "← Beranda proyek",
    "academy.header.label": "JALUR PEMBELAJARAN",
    "academy.header.level": "PEMULA → PEMBANGUN",
    "academy.header.reset": "Atur ulang progres",
    "academy.hero.kicker": "KERNO ACADEMY / REKAYASA SISTEM OPERASI",
    "academy.hero.title": "Dari dasar hingga",
    "academy.hero.title.accent": "kernel pertama berhasil boot.",
    "academy.hero.body": "Kursus bertahap mulai dari memahami workspace hingga membangun dan memeriksa ISO bootable x86_64. Pelajari setiap tahap sesuai ritmemu.",
    "academy.progress.title": "Progres belajar",
    "academy.progress.count": "0 dari 9 tahap selesai",
    "academy.progress.start": "MULAI DI SINI",
    "academy.progress.next": "Berikutnya: Mengenal Kerno",
    "academy.contents": "MATERI PEMBELAJARAN",
    "academy.stage0.nav": "00 · Mengenal Kerno",
    "academy.stage1.nav": "01 · Menyiapkan komputer",
    "academy.stage2.nav": "02 · Membuat proyek kernel",
    "academy.stage3.nav": "03 · Memahami rantai boot",
    "academy.stage4.nav": "04 · Membaca tata letak kernel",
    "academy.stage5.nav": "05 · Mengenal subsistem inti",
    "academy.stage6.nav": "06 · Memeriksa toolchain",
    "academy.stage7.nav": "07 · Build dan validasi ISO",
    "academy.stage8.nav": "08 · Boot melalui QEMU",
    "academy.side.note.title": "Pisahkan setiap pemeriksaan",
    "academy.side.note.body": "Proses compiler yang berhasil belum cukup. Kerno juga memeriksa format kernel, header boot, struktur ISO, dan peluncuran emulator.",
    "academy.stage0.category": "DASAR",
    "academy.stage0.title": "Memahami fungsi Kerno",
    "academy.stage0.body": "Kerno terdiri dari dua bagian. Situs ini adalah IDE berbasis browser untuk menyunting source dan mengatur proyek. Kerno Local Service adalah program terpisah di komputer yang menjalankan compiler native, tool GRUB, dan QEMU.",
    "academy.stage0.diagram.web": "Kerno Browser IDE",
    "academy.stage0.diagram.web.detail": "Editor · proyek · pengaturan",
    "academy.stage0.diagram.local": "Kerno Local Service",
    "academy.stage0.diagram.local.detail": "Compiler · ISO · emulator",
    "academy.stage0.diagram.output": "Citra sistem operasi",
    "academy.stage0.diagram.output.detail": "Kernel ELF · ISO bootable",
    "academy.stage0.tip.title": "Konsep utama",
    "academy.stage0.tip.body": "Browser tidak mengompilasi kernel dengan sendirinya. Browser mengirim manifest proyek terstruktur ke Local Service yang telah dipasangkan, lalu layanan itu menjalankan tool native di komputer.",
    "academy.complete": "Tandai tahap selesai",
    "academy.stage1.category": "PERSIAPAN KOMPUTER",
    "academy.stage1.title": "Siapkan komputer dan hubungkan tool",
    "academy.stage1.body": "Target native pertama yang didukung adalah x86_64 + BIOS + GRUB + Multiboot2. Siapkan Python 3.10+, NASM, cross-compiler C/C++ x86_64, linker ELF, tool ISO GRUB, xorriso, dan QEMU.",
    "academy.stage1.tip.title": "Pada Windows",
    "academy.stage1.tip.body": "Jalankan local-agent/start-local-agent.bat. Salin pairing token yang muncul di terminal ke Pengaturan → Lanjutan. Biarkan layanan tetap berjalan selama proses build atau pengujian.",
    "academy.stage1.action": "Buka pengaturan toolchain ↗",
    "academy.stage1.docs": "Baca panduan Kerno Local Service",
    "academy.stage2.category": "PENYIAPAN PROYEK",
    "academy.stage2.title": "Buat proyek kernel pertamamu",
    "academy.stage2.body": "Pilih Proyek Baru, lalu tentukan x86_64, BIOS, GRUB, dan C atau C++. Template awal mencakup entry Multiboot2, linker script, source kernel, konsol serial, helper memori, serta modul awal IDT/PMM.",
    "academy.stage2.tip.title": "Mengapa target ini penting",
    "academy.stage2.tip.body": "Mengubah metadata arsitektur tidak otomatis mengubah boot assembly, ABI, atau tata letak linker. Jalur native ISO yang saat ini aktif hanya x86_64 + BIOS + GRUB + Multiboot2.",
    "academy.stage2.action": "Buat proyek baru ↗",
    "academy.stage3.category": "ARSITEKTUR BOOT",
    "academy.stage3.title": "Pahami rantai boot",
    "academy.stage3.body": "Pada target BIOS saat ini, firmware memuat GRUB. GRUB mengenali header Multiboot2 lalu memindahkan kontrol ke entry point kernel. Entry stub x86_64 dimulai dalam protected mode 32-bit, memeriksa kemampuan CPU, membuat identity map untuk 1 GiB pertama, mengaktifkan PAE dan long mode, lalu memanggil kernel_main.",
    "academy.stage3.tip.title": "Informasi yang diberikan GRUB",
    "academy.stage3.tip.body": "Multiboot2 menyediakan nilai boot magic dan pointer ke informasi boot. Entry stub Kerno meneruskan nilai tersebut agar kernel dapat membaca memory map dan tag boot lainnya.",
    "academy.stage4.category": "SOURCE KERNEL",
    "academy.stage4.title": "Baca berkas source dan tata letak linker",
    "academy.stage4.body": "Entry Assembly mengekspor simbol _start. Linker script menempatkan header Multiboot2 di bagian awal citra ELF, lalu mengatur bagian text, data read-only, data writable, dan BSS pada alamat dasar kernel. Kernel bersifat freestanding: kernel tidak dapat mengandalkan runtime sistem operasi atau kode startup standar.",
    "academy.stage4.tip.title": "Kompilasi freestanding",
    "academy.stage4.tip.body": "Pipeline awal menonaktifkan asumsi lingkungan hosted seperti fungsi memori bawaan, stack protector, PIE, serta exception/RTTI C++. Modul baru tetap harus menyediakan primitive runtime yang dibutuhkannya.",
    "academy.stage5.category": "SUBSISTEM LOW-LEVEL",
    "academy.stage5.title": "Kenali memori, konsol, dan interrupt",
    "academy.stage5.body": "PMM awal menggunakan memory map Multiboot2 untuk mengelola frame fisik 4 KiB di dalam wilayah identity map 1 GiB pertama. Keluaran serial memakai COM1 untuk diagnostik; konsol teks memakai memori teks VGA lama. IDT memasang handler default fail-stop.",
    "academy.stage5.tip.title": "Batas implementasi saat ini",
    "academy.stage5.tip.body": "Ini adalah fondasi kernel untuk pembelajaran, bukan OS lengkap. Implementasi saat ini belum mencakup heap umum, virtual memory manager lengkap, interrupt controller/PIC/APIC, scheduler, driver, filesystem, atau SMP. Interrupt eksternal masih dinonaktifkan.",
    "academy.stage6.category": "PEMERIKSAAN SEBELUM BUILD",
    "academy.stage6.title": "Jalankan pemeriksaan kesehatan toolchain",
    "academy.stage6.body": "Buka Pengaturan → Toolchain, lalu jalankan pemindaian lokal. Pastikan NASM, kedua cross-compiler, linker, GRUB, dan xorriso tersedia. QEMU dibutuhkan pada tahap akhir. Target kedua compiler harus menunjukkan triple x86_64.",
    "academy.stage6.tip.title": "Jangan lewatkan pemeriksaan ini",
    "academy.stage6.tip.body": "Compiler yang ditemukan melalui PATH belum tentu dikonfigurasi untuk target yang benar. Kerno memeriksa target triple compiler sebelum proses kompilasi.",
    "academy.stage6.action": "Jalankan pemeriksaan toolchain ↗",
    "academy.stage7.category": "CITRA BOOTABLE",
    "academy.stage7.title": "Build dan validasi ISO",
    "academy.stage7.body": "Pipeline native berjalan melalui beberapa tahap. Kerno hanya menerima ISO setelah kernel dan citra boot melewati seluruh pemeriksaan yang diwajibkan.",
    "academy.stage7.step1.title": "Assemble",
    "academy.stage7.step1.body": "NASM → objek ELF64",
    "academy.stage7.step2.title": "Compile",
    "academy.stage7.step2.body": "C/C++ → objek freestanding",
    "academy.stage7.step3.title": "Link",
    "academy.stage7.step3.body": "Kernel ELF64 x86_64",
    "academy.stage7.step4.title": "Verifikasi kernel",
    "academy.stage7.step4.body": "Entry point + Multiboot2",
    "academy.stage7.step5.title": "Siapkan isi ISO",
    "academy.stage7.step5.body": "/boot/kernel.elf + grub.cfg",
    "academy.stage7.step6.title": "Paketkan ISO",
    "academy.stage7.step6.body": "grub-mkrescue + xorriso",
    "academy.stage7.step7.title": "Periksa ISO",
    "academy.stage7.step7.body": "ISO9660 + El Torito + path berkas",
    "academy.stage7.step8.title": "Daftarkan artefak",
    "academy.stage7.step8.body": "Hanya jika semua pemeriksaan wajib lolos",
    "academy.stage7.tip.title": "Isi di dalam ISO",
    "academy.stage7.tip.body": "Direktori staging menempatkan kernel di /boot/kernel.elf dan menu GRUB di /boot/grub/grub.cfg. Citra harus memiliki volume descriptor ISO9660 yang valid serta katalog boot El Torito untuk BIOS legacy.",
    "academy.stage7.action": "Buka workspace Build ↗",
    "academy.stage8.category": "BOOT PERTAMA",
    "academy.stage8.title": "Jalankan ISO di QEMU dan periksa keluarannya",
    "academy.stage8.body": "Setelah verifikasi, jalankan guest QEMU dengan profil BIOS x86_64 yang sesuai. Periksa tampilan VGA dan keluaran serial COM1. Proses QEMU yang tetap terbuka tidak otomatis membuktikan bahwa kernel berhasil dieksekusi.",
    "academy.stage8.tip.title": "Saat terjadi kegagalan",
    "academy.stage8.tip.body": "Mulai dari laporan kesehatan build, kemudian periksa log proses QEMU dan keluaran serial. ISO yang valid masih dapat berisi kernel dengan kesalahan runtime; validasi citra dan keberhasilan eksekusi guest adalah dua pemeriksaan berbeda.",
    "academy.stage8.finish.title": "Tonggak boot kernel pertamamu",
    "academy.stage8.finish.body": "Simpan proyek, ekspor arsip source, dan simpan ISO yang telah diverifikasi bersama log build.",
    "academy.stage8.action": "Mulai proyek kernel",
    "academy.stage8.repo": "Lihat repositori source",
    "academy.footer": "KERNO ACADEMY · BELAJAR DENGAN MEMBANGUN",
    "academy.footer.top": "Kembali ke atas ↑",
    "wizard.kicker": "PENYUSUNAN PROYEK",
    "wizard.step": "WORKSPACE BARU / 01",
    "wizard.aside": "STRUKTUR PROYEK",
    "settings.kicker": "KONTROL LINGKUNGAN",
    "settings.eyebrow": "LINGKUNGAN",
    "settings.description": "Atur perilaku Kerno untuk seluruh proyek.",
    "workspace.save": "Simpan",
    "workspace.newFile": "Berkas baru",
    "workspace.importFolder": "Impor folder",
    "workspace.selectFile": "Pilih berkas source",
    "workspace.split": "Editor terpisah",
    "workspace.saveFile": "Simpan berkas",
    "workspace.exportFile": "Ekspor berkas",
    "workspace.empty.title": "Belum ada berkas source dipilih",
    "workspace.empty.body": "Pilih berkas dari penjelajah proyek atau buat modul source baru.",
    "workspace.empty.action": "Buat berkas source",
    "workspace.secondSource": "SOURCE KEDUA",
    "workspace.ready": "Workspace siap",
    "workspace.quickCheck": "Pemeriksaan cepat siap",
    "machine.kicker": "KELUARAN MESIN VIRTUAL",
    "machine.notConnected": "QEMU belum terhubung",
    "machine.serial": "SERIAL / COM1",
    "machine.clear": "Bersihkan",
    "machine.profile": "PROFIL MESIN",
    "machine.hardware": "Perangkat keras virtual",
    "machine.architecture": "Arsitektur",
    "machine.type": "Jenis mesin",
    "machine.memory": "Memori guest",
    "machine.cpus": "Inti vCPU",
    "machine.display": "Tampilan",
    "machine.cpu": "Model CPU",
    "machine.acceleration": "Akselerasi",
    "machine.network": "Jaringan",
    "machine.backend": "Backend serial",
    "machine.connect": "Hubungkan layanan lokal",
    "machine.start": "Jalankan QEMU",
    "machine.stop": "Hentikan mesin",
    "machine.note": "QEMU dikelola oleh Kerno Local Service. Browser tidak menjalankan proses emulator native.",
    "build.kicker": "TOOLCHAIN NATIVE",
    "build.target": "Target",
    "build.bootloader": "Bootloader",
    "build.language": "Bahasa kernel",
    "build.output": "Format keluaran",
    "build.run": "Jalankan build native",
    "build.configure": "Konfigurasi toolchain",
    "build.disclaimer": "Build hanya dinyatakan berhasil setelah layanan lokal mengembalikan artefak yang telah diverifikasi dan status proses yang sukses.",
    "build.events": "AKTIVITAS BUILD",
    "build.none": "BELUM ADA BUILD",
    "build.empty": "Belum ada build yang dijalankan.",
    "newOsWorkspace": "Workspace sistem operasi baru",
    "newOsLead": "Pilih target mesin dan fondasi kernel. Kerno akan membuat struktur kode sumber awal beserta konfigurasi proyek.",
    "scaffoldNote": "Berkas kode sumber ini dapat disunting. Citra boot yang tervalidasi tetap memerlukan toolchain native dan protokol boot yang sesuai.",
    "machineDesc": "Keluaran guest secara langsung dialirkan dari layanan QEMU lokal yang terhubung.",
    "buildConfiguration": "Konfigurasi build",
    "buildConfigurationDesc": "Periksa target proyek sebelum menjalankan layanan build native yang terhubung."
  }
};

const state={settings:Object.assign({},DEFAULTS),project:null,recent:[],screen:"welcome",settingsReturn:"welcome",newProjectReturn:"welcome",wizardStep:0,qemuRunning:false,runningMachineProfileId:null,category:"general",models:{},editor:null,splitEditor:null,activeFile:null,tabs:[],splitFile:null,localConnected:false,qemuPollTimer:null,currentDisplayUrl:"",lastSerialOutput:"",kernelEntryConfirmed:false,qemuStartedAt:0,qemuBootTimeoutShown:false,tutorialCompleted:[],tutorialObserver:null,landingRevealObserver:null,isoArtifact:null,isoReport:null};
function activeLocale(){
  const requested=state.settings.locale||"id";
  if(requested==="id"||requested==="en")return requested;
  if(requested!=="auto"){state.settings.locale="en";return "en";}
  const detected=String(navigator.language||"id").split("-")[0].toLowerCase();
  return detected==="id"?"id":"en";
}
function tr(k){const locale=activeLocale();return (LANGUAGES[locale]&&LANGUAGES[locale][k])||LANGUAGES.en[k]||k;}
const EDITOR_MESSAGES = {
  en:{loadingTitle:"Loading Monaco Editor",loadingDetail:"Preparing syntax highlighting, completions and diagnostics…",fallbackTitle:"Advanced editor unavailable",fallbackBody:"Basic text editing is active. Syntax highlighting and live diagnostics are unavailable until Monaco loads. Check your connection, then retry.",retry:"Retry editor",loadingStatus:"Loading editor engine…",ready:"Monaco Editor ready",basicReady:"Basic text editor active",modified:"Modified · autosave scheduled",saved:"Workspace saved in this browser",clean:"No structural issues detected",count:"{errors} error(s) · {warnings} warning(s)",paused:"Live checks paused for this large file",stringLine:"String literal is not closed on this line.",stringOpen:"String literal is not closed.",commentOpen:"Block comment is not closed.",unexpectedClose:"Unexpected closing {token}.",unexpectedExpected:"Unexpected {token}; expected {expected}.",openingMissing:"Opening {token} has no matching {expected}.",jsonError:"Invalid JSON syntax: {message}"},
  id:{loadingTitle:"Memuat Monaco Editor",loadingDetail:"Menyiapkan pewarnaan sintaks, pelengkapan otomatis, dan diagnostik…",fallbackTitle:"Editor lanjutan tidak tersedia",fallbackBody:"Mode teks dasar tetap dapat digunakan. Pewarnaan sintaks dan diagnostik langsung belum tersedia sampai Monaco berhasil dimuat. Periksa koneksi internet, lalu coba lagi.",retry:"Coba muat ulang editor",loadingStatus:"Memuat mesin editor…",ready:"Monaco Editor siap",basicReady:"Editor teks dasar aktif",modified:"Diubah · penyimpanan otomatis dijadwalkan",saved:"Workspace tersimpan di browser ini",clean:"Tidak ditemukan masalah struktur",count:"{errors} error · {warnings} peringatan",paused:"Pemeriksaan langsung dijeda untuk file berukuran besar",stringLine:"Literal string belum ditutup pada baris ini.",stringOpen:"Literal string belum ditutup.",commentOpen:"Komentar blok belum ditutup.",unexpectedClose:"Kurung penutup {token} tidak memiliki pasangan.",unexpectedExpected:"Token {token} tidak sesuai; seharusnya {expected}.",openingMissing:"Kurung pembuka {token} belum memiliki pasangan {expected}.",jsonError:"Sintaks JSON tidak valid: {message}"}
};
function editorText(key, values={}){const locale=activeLocale(),dict=EDITOR_MESSAGES[locale]||EDITOR_MESSAGES.en,template=dict[key]||EDITOR_MESSAGES.en[key]||key;return String(template).replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??""));}
function refreshEditorLabels(){const labels={editorLoadingTitle:"loadingTitle",editorLoadingDetail:"loadingDetail",editorFallbackTitle:"fallbackTitle",editorFallbackMessage:"fallbackBody"};for(const [id,key] of Object.entries(labels)){const node=$("#"+id);if(node)node.textContent=editorText(key);}const retry=$("#retryEditorButton");if(retry)retry.textContent=editorText("retry");}
function loadExternalScript(src,key,ready){
  if(ready())return Promise.resolve();
  if(externalScriptLoads.has(key))return externalScriptLoads.get(key);
  const task=new Promise((resolve,reject)=>{
    const script=document.createElement("script");let settled=false;
    let timer;
    const finish=error=>{if(settled)return;settled=true;window.clearTimeout(timer);if(error)reject(error);else resolve();};
    timer=window.setTimeout(()=>finish(new Error("Timed out while loading "+key+".")),25000);
    script.src=src;script.async=true;script.dataset.kernoLoader=key;
    script.onload=()=>ready()?finish():finish(new Error(key+" loaded without exposing the expected API."));
    script.onerror=()=>finish(new Error("Could not load "+key+" from the CDN."));
    document.head.append(script);
  }).catch(error=>{const script=document.querySelector('script[data-kerno-loader="'+key+'"]');if(script)script.remove();externalScriptLoads.delete(key);throw error;});
  externalScriptLoads.set(key,task);return task;
}
function loadJSZip(){
  if(typeof window.JSZip==="function")return Promise.resolve(window.JSZip);
  if(!jszipLoad)jszipLoad=loadExternalScript("https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js","jszip",()=>typeof window.JSZip==="function").then(()=>window.JSZip).catch(error=>{jszipLoad=null;throw error;});
  return jszipLoad;
}
const INDONESIAN_NOTIFICATIONS={"Theme changed":"Tema berhasil diubah","Settings could not be saved":"Pengaturan tidak dapat disimpan","Browser storage is unavailable.":"Penyimpanan browser tidak tersedia.","Tutorial progress could not be saved":"Progres tutorial tidak dapat disimpan","Learning path completed":"Jalur pembelajaran selesai","You have checked off every Kerno tutorial stage.":"Semua tahap tutorial Kerno telah ditandai selesai.","Create a project first":"Buat proyek terlebih dahulu","The Build workspace needs a kernel project.":"Workspace Build memerlukan proyek kernel.","Invalid project name":"Nama proyek tidak valid","Use letters, numbers, spaces, dots, dashes or underscores.":"Gunakan huruf, angka, spasi, titik, tanda hubung, atau garis bawah.","Invalid resources":"Konfigurasi sumber daya tidak valid","RAM must be 64–32768 MiB; vCPU must be 1–32.":"RAM harus 64–32768 MiB; vCPU harus 1–32.","OS workspace created":"Workspace OS berhasil dibuat","Workspace exceeds browser project limit":"Ukuran workspace melebihi batas browser","Export files in smaller groups or remove large text artifacts.":"Ekspor file dalam kelompok lebih kecil atau hapus artefak teks berukuran besar.","Workspace saved":"Workspace tersimpan","Project files are stored locally in IndexedDB.":"File proyek disimpan secara lokal di IndexedDB.","Save failed":"Penyimpanan gagal","File tab closed":"Tab file ditutup","Could not load project":"Proyek tidak dapat dimuat","Invalid source path":"Path source tidak valid","Use a new relative path such as src/interrupts.cpp.":"Gunakan path relatif baru, misalnya src/interrupts.cpp.","Source file created":"File source berhasil dibuat","Source file exported":"File source berhasil diekspor","Project archive exported":"Arsip proyek berhasil diekspor","Settings need attention":"Pengaturan memerlukan perhatian","Settings applied":"Pengaturan diterapkan","No projects to export":"Tidak ada proyek untuk diekspor","ZIP library unavailable":"Library ZIP tidak tersedia","Local project storage cleared":"Penyimpanan proyek lokal telah dibersihkan","Local service connected":"Layanan lokal terhubung","Local service unavailable":"Layanan lokal tidak tersedia","Kernel entry not confirmed":"Entri kernel belum terkonfirmasi","QEMU session started":"Sesi QEMU dimulai","QEMU could not start":"QEMU tidak dapat dijalankan","Local service is not connected":"Layanan lokal belum terhubung","Could not stop QEMU":"QEMU tidak dapat dihentikan","No tutorial progress to reset":"Tidak ada progres tutorial untuk direset","Could not read emulator status":"Status emulator tidak dapat dibaca","Invalid emulator display URL":"URL tampilan emulator tidak valid","Display URL rejected":"URL tampilan ditolak","The QEMU display must use a loopback address.":"Tampilan QEMU harus menggunakan alamat loopback.","Process confirmed. Kerno will verify kernel entry using the serial marker.":"Proses terkonfirmasi. Kerno akan memverifikasi entri kernel melalui penanda serial.","Process confirmed. Kernel entry will be verified from serial output.":"Proses terkonfirmasi. Entri kernel akan diverifikasi melalui keluaran serial.","QEMU stopped":"QEMU dihentikan","Kernel entry confirmed":"Entri kernel terkonfirmasi","ISO artifact downloaded":"Artefak ISO berhasil diunduh","ISO download failed":"Pengunduhan ISO gagal","Native build completed":"Build native selesai","Build / Boot operation failed":"Operasi Build / Boot gagal","PC diagnostics completed":"Diagnostik PC selesai","PC diagnostics unavailable":"Diagnostik PC tidak tersedia","CMD diagnostics copied":"Diagnostik CMD disalin","Could not copy CMD checks":"Pemeriksaan CMD tidak dapat disalin","File not found":"File tidak ditemukan","No matching source file":"Tidak ditemukan file source yang cocok","Project loaded":"Proyek berhasil dimuat","Tutorial progress reset":"Progres tutorial berhasil direset","Project load failed":"Pemuatan proyek gagal","No supported source files found":"Tidak ditemukan file source yang didukung","No open file":"Tidak ada file terbuka","IndexedDB unavailable":"IndexedDB tidak tersedia"};
function notificationText(value){const text=String(value??"");if(activeLocale()!=="id")return text;return INDONESIAN_NOTIFICATIONS[text]||(text.startsWith("Native build ")?"Build native "+text.slice("Native build ".length):text);}
function translate(){
  const locale=activeLocale(),copy=UI_COPY[locale]||UI_COPY.en;
  $$("[data-i18n]").forEach(node=>{const key=node.dataset.i18n,value=copy[key]??tr(key);if(value!==undefined&&value!==key)node.textContent=value;});
  $$("[data-i18n-aria]").forEach(node=>{const key=node.dataset.i18nAria,value=copy[key]??tr(key);if(value!==key)node.setAttribute("aria-label",value);});
  $$("[data-i18n-title]").forEach(node=>{const key=node.dataset.i18nTitle,value=copy[key]??tr(key);if(value!==key)node.setAttribute("title",value);});
  $$("[data-i18n-placeholder]").forEach(node=>{const key=node.dataset.i18nPlaceholder,value=copy[key]??tr(key);if(value!==key)node.setAttribute("placeholder",value);});
  document.documentElement.lang=locale;
  document.documentElement.dir="ltr";
  document.title=copy["meta.title"]||"Kerno — Operating System Builder";
  const description=$('meta[name="description"]');if(description)description.content=copy["meta.description"]||"Kerno is an operating-system development environment.";
  refreshEditorLabels();
}
function notify(title,detail,type){
  const region=$("#toastRegion");
  if(!region){console[type==="error"?"error":"log"]("[Kerno]",title,detail||"");return;}
  while(region.children.length>=4)region.firstElementChild.remove();
  const kind=type||(/fail|error|unavailable|could not|invalid/i.test(String(title))?"error":"success");
  const node=document.createElement("div");
  node.className="toast toast-"+kind;
  node.setAttribute("role",kind==="error"?"alert":"status");
  const mark=document.createElement("span");mark.className="toast-mark";mark.textContent=kind==="error"?"!":"✓";
  const copy=document.createElement("div");copy.className="toast-copy";
  const heading=document.createElement("strong");heading.textContent=notificationText(title||"Kerno");
  copy.append(heading);
  if(detail){const small=document.createElement("small");small.textContent=notificationText(detail);copy.append(small);}
  const dismiss=document.createElement("button");dismiss.className="toast-dismiss";dismiss.type="button";dismiss.textContent="×";dismiss.setAttribute("aria-label","Dismiss notification");
  dismiss.onclick=()=>node.remove();
  node.append(mark,copy,dismiss);region.append(node);
  window.setTimeout(()=>{if(node.isConnected)node.remove();},kind==="error"?6000:4200);
}
let modalResolver=null;
let modalEscapeHandler=null;
function showInAppDialog(options){
  const opts=Object.assign({title:"Kerno",message:"",confirmLabel:"Continue",cancelLabel:"Cancel",input:false,initialValue:"",placeholder:"",danger:false,eyebrow:"KERNO WORKSPACE"},options||{});
  const modal=$("#kernoModal"),input=$("#modalInput"),confirmButton=$("#modalConfirmButton");
  if(modalResolver){modalResolver(null);modalResolver=null;}
  $("#modalEyebrow").textContent=opts.eyebrow;
  $("#modalTitle").textContent=opts.title;
  $("#modalMessage").textContent=opts.message;
  $("#modalError").textContent="";
  $("#modalError").classList.add("hidden");
  confirmButton.textContent=opts.confirmLabel;
  confirmButton.classList.toggle("danger-button",!!opts.danger);
  $("#modalCancelButton").textContent=opts.cancelLabel;
  input.classList.toggle("hidden",!opts.input);
  input.value=opts.initialValue||"";
  input.placeholder=opts.placeholder||"";
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden","false");
  return new Promise(resolve=>{
    let finished=false;
    const finish=value=>{
      if(finished)return;
      finished=true;
      modal.classList.add("hidden");
      modal.setAttribute("aria-hidden","true");
      confirmButton.onclick=null;$("#modalCancelButton").onclick=null;$("#modalDismissButton").onclick=null;
      modal.onclick=null;
      if(modalEscapeHandler){document.removeEventListener("keydown",modalEscapeHandler);modalEscapeHandler=null;}
      modalResolver=null;
      resolve(value);
    };
    modalResolver=finish;
    confirmButton.onclick=()=>finish(opts.input?input.value.trim():true);
    $("#modalCancelButton").onclick=()=>finish(null);
    $("#modalDismissButton").onclick=()=>finish(null);
    modal.onclick=e=>{if(e.target===modal)finish(null);};
    modalEscapeHandler=e=>{if(e.key==="Escape"){e.preventDefault();finish(null);}else if(e.key==="Enter"&&opts.input&&document.activeElement===input){e.preventDefault();finish(input.value.trim());}};
    document.addEventListener("keydown",modalEscapeHandler);
    window.requestAnimationFrame(()=>opts.input?input.focus():confirmButton.focus());
  });
}
async function confirmInApp(message,title="Confirm action"){
  return (await showInAppDialog({title,message,confirmLabel:"Confirm",danger:true}))===true;
}
async function promptInApp(message,initialValue="",title="Enter a value"){
  return await showInAppDialog({title,message,input:true,initialValue,placeholder:"Type here",confirmLabel:"Create"});
}
function cycleTheme(){
  const order=["dark","light","mono"];
  const current=order.indexOf(state.settings.theme);
  state.settings.theme=order[(current+1)%order.length];
  applyTheme();
  const select=$('[data-setting="theme"]');
  if(select)select.value=state.settings.theme;
  saveSettings();
  const label=state.settings.theme==="mono"?"Black & white":state.settings.theme==="light"?"Light":"Dark";
  notify("Theme changed",label+" appearance applied across Kerno.");
}
function makeId(){return crypto&&crypto.randomUUID?crypto.randomUUID():"kerno-"+Date.now()+"-"+Math.random().toString(36).slice(2);}
function dbOpen(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,DB_VERSION);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains("projects"))d.createObjectStore("projects",{keyPath:"id"});if(!d.objectStoreNames.contains("meta"))d.createObjectStore("meta",{keyPath:"key"});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function dbReq(store,mode,fn){return new Promise((resolve,reject)=>{const tx=database.transaction(store,mode),r=fn(tx.objectStore(store));r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error||Error("Storage transaction aborted"));});}
const get=(s,k)=>dbReq(s,"readonly",o=>o.get(k)), put=(s,v)=>dbReq(s,"readwrite",o=>o.put(v)), all=s=>dbReq(s,"readonly",o=>o.getAll()), clear=s=>dbReq(s,"readwrite",o=>o.clear());
async function loadSettings(){try{const x=await get("meta","settings");if(x&&x.value)state.settings=Object.assign({},DEFAULTS,x.value);}catch(_){try{state.settings=Object.assign({},DEFAULTS,JSON.parse(localStorage.getItem("kerno-settings")||"{}"));}catch(__){}}}
async function saveSettings(){try{await put("meta",{key:"settings",value:state.settings});}catch(_){try{localStorage.setItem("kerno-settings",JSON.stringify(state.settings));}catch(__){notify("Settings could not be saved","Browser storage is unavailable.");}}}
function normalizePath(p){const raw=String(p||"").split(String.fromCharCode(92)).join("/").replace(/^\/+/,"");const parts=[];for(const x of raw.split("/")){if(!x||x===".")continue;if(x===".."||/[\x00-\x1f]/.test(x))return "";parts.push(x);}return parts.join("/");}

function ensureProjectFileOrder(project){
  if(!project||!project.files)return [];
  const existing=Array.isArray(project.fileOrder)?project.fileOrder:[];
  const available=new Set(Object.keys(project.files));
  const seen=new Set(),ordered=[];
  existing.forEach(path=>{if(available.has(path)&&!seen.has(path)){seen.add(path);ordered.push(path);}});
  Object.keys(project.files).sort((a,b)=>a.localeCompare(b)).forEach(path=>{if(!seen.has(path)){seen.add(path);ordered.push(path);}});
  project.fileOrder=ordered;
  return ordered;
}
function uniqueProjectFilePath(rawPath){
  const path=normalizePath(rawPath);
  if(!path||path.endsWith("/")||! /^[A-Za-z0-9_. \/-]+$/.test(path))return "";
  const used=new Set(Object.keys(state.project&&state.project.files||{}).map(item=>item.toLowerCase()));
  if(!used.has(path.toLowerCase()))return path;
  const slash=path.lastIndexOf("/"),directory=slash>=0?path.slice(0,slash+1):"",base=slash>=0?path.slice(slash+1):path;
  const dot=base.lastIndexOf("."),hasExtension=dot>0,stem=hasExtension?base.slice(0,dot):base,extension=hasExtension?base.slice(dot):"";
  for(let suffix=2;suffix<10000;suffix++){
    const candidate=directory+stem+"-"+suffix+extension;
    if(!used.has(candidate.toLowerCase()))return candidate;
  }
  return "";
}
function resolveSourcePath(input,basePath=state.activeFile){
  let path=normalizePath(input||"untitled");
  if(!path)path="untitled";
  if(!path.includes("/")&&basePath&&basePath.includes("/"))path=basePath.slice(0,basePath.lastIndexOf("/")+1)+path;
  return uniqueProjectFilePath(path);
}
async function createProjectFile(rawPath,content){
  if(!state.project)return null;
  const path=uniqueProjectFilePath(rawPath);
  if(!path){notify("Nama berkas tidak valid","Gunakan nama relatif tanpa segmen '..' atau karakter kontrol.","error");return null;}
  const order=ensureProjectFileOrder(state.project);
  const anchor=state.activeFile,position=order.indexOf(anchor);
  state.project.files[path]=String(content??"");
  if(position>=0)order.splice(position+1,0,path);else order.push(path);
  if(!state.tabs.includes(path))state.tabs.push(path);
  openFile(path);
  const previousActive=anchor;
  const saved=await saveProject(true);
  if(!saved){
    delete state.project.files[path];
    state.project.fileOrder=order.filter(item=>item!==path);
    state.tabs=state.tabs.filter(item=>item!==path);
    state.activeFile=previousActive&&state.project.files[previousActive]!==undefined?previousActive:null;
    renderTree();renderTabs();renderEditor();
    return null;
  }
  return path;
}
function starterSourceContent(path){
  const originalExtension=path.split(".").pop(),extension=originalExtension.toLowerCase();
  if(extension==="asm")return "; New NASM source\nBITS 64\nSECTION .text\n";
  if(originalExtension==="S"||originalExtension==="s")return "/* New GNU Assembly source */\n.section .text\n";
  if(["c","h","cpp","hpp","cc","cxx"].includes(extension))return "#include <stdint.h>\n\n";
  return "";
}
function safeName(n){return String(n||"kerno-project").trim().replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"")||"kerno-project";}
function fileSize(p){return Object.values(p.files||{}).reduce((n,x)=>n+new Blob([x]).size,0);}
function formatBytes(n){return n<1024?n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(2)+" MB";}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.style.display="none";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1400);}
function langOf(path){
  const leaf=path.split("/").pop();
  const ext=leaf.split(".").pop().toLowerCase();
  if(["asm","inc"].includes(ext))return "kerno-asm";
  if(ext==="s")return "kerno-gas";
  if(["c","h"].includes(ext))return "c";
  if(["cpp","cc","cxx","hpp","hh","hxx"].includes(ext))return "cpp";
  if(ext==="ld")return "kerno-linker";
  if(["py","pyi","pyw"].includes(ext))return "python";
  if(ext==="json")return "json";
  if(ext==="md")return "markdown";
  if(["cfg","ini"].includes(ext))return "ini";
  return "plaintext";
}
function langLabel(p){return ({"kerno-asm":"Assembly / NASM","kerno-gas":"Assembly / GNU AS",cpp:"C++",c:"C",python:"Python","kerno-linker":"Linker Script",json:"JSON",markdown:"Markdown",ini:"GRUB Config",plaintext:"Text"})[langOf(p)]||"Text";}
function fileBadge(p){const x=langOf(p);return x==="kerno-asm"?["A","mark-asm"]:x==="kerno-gas"?["ASM","mark-asm"]:x==="python"?["Py","mark-python"]:x==="cpp"||x==="c"?["C","mark-cpp"]:x==="json"?["{}","mark-json"]:x==="ini"?["≡","mark-config"]:x==="kerno-linker"?["L","mark-linker"]:["·","mark-doc"];}
function show(name){state.screen=name;["welcome","newProject","settings","app","tutorial"].forEach(x=>{const screen=$("#"+x+"Screen");if(screen)screen.classList.toggle("hidden",x!==name);});const active=$("#"+name+"Screen");if(active){active.scrollTop=0;active.classList.remove("screen-enter");requestAnimationFrame(()=>active.classList.add("screen-enter"));}if(name==="welcome"){refreshRecent();setupLandingReveal();}if(name==="tutorial"){renderTutorialProgress();setupTutorialObserver();}}

const TUTORIAL_STAGES=[
  "Understand Kerno","Prepare your PC","Create a kernel project","Understand the boot chain",
  "Read the kernel structure","Memory and core modules","Toolchain health","Build and validate ISO","Boot in QEMU"
];
async function loadTutorialProgress(){
  try{
    const saved=await get("meta","tutorialCompleted");
    state.tutorialCompleted=Array.isArray(saved&&saved.value)?saved.value.filter(n=>Number.isInteger(n)&&n>=0&&n<TUTORIAL_STAGES.length):[];
  }catch(_){state.tutorialCompleted=[];}
  renderTutorialProgress();
}
async function saveTutorialProgress(){
  state.tutorialCompleted=[...new Set(state.tutorialCompleted)].sort((a,b)=>a-b);
  try{await put("meta",{key:"tutorialCompleted",value:state.tutorialCompleted});}
  catch(error){notify("Tutorial progress could not be saved",error.message,"error");}
  renderTutorialProgress();
}
function renderTutorialProgress(){
  const completed=new Set(state.tutorialCompleted||[]);
  const total=TUTORIAL_STAGES.length,done=completed.size,percent=Math.round(done/total*100);
  const fill=$("#tutorialProgressFill"),text=$("#tutorialProgressText"),pct=$("#tutorialProgressPercent"),next=$("#tutorialProgressNext");
  if(fill)fill.style.width=percent+"%";
  if(text)text.textContent=done+" of "+total+" stages completed";
  if(pct)pct.textContent=percent+"%";
  const nextIndex=TUTORIAL_STAGES.findIndex((_,index)=>!completed.has(index));
  if(next)next.textContent=nextIndex<0?"All stages completed":("Next: "+TUTORIAL_STAGES[nextIndex]);
  $$("[data-tutorial-step]").forEach(card=>{
    const index=Number(card.dataset.tutorialStep),isDone=completed.has(index);
    card.classList.toggle("completed",isDone);
    const button=$('[data-complete-step="'+index+'"]',card);
    if(button){button.textContent=isDone?"Completed ✓ · Undo":"Mark stage complete";button.setAttribute("aria-pressed",String(isDone));}
  });
  $$("#tutorialContents a").forEach((link,index)=>link.classList.toggle("completed",completed.has(index)));
}
async function toggleTutorialStep(index){
  if(!Number.isInteger(index)||index<0||index>=TUTORIAL_STAGES.length)return;
  const completed=new Set(state.tutorialCompleted);
  if(completed.has(index))completed.delete(index);else completed.add(index);
  state.tutorialCompleted=[...completed];
  await saveTutorialProgress();
  const isDone=completed.has(index);
  notify(isDone?"Stage completed":"Stage reopened",TUTORIAL_STAGES[index]);
  if(completed.size===TUTORIAL_STAGES.length)notify("Learning path completed","You have checked off every Kerno tutorial stage.");
}
function openTutorial(){
  show("tutorial");
  const screen=$("#tutorialScreen");if(screen)screen.scrollTop=0;
}
function setupTutorialObserver(){
  if(state.tutorialObserver){state.tutorialObserver.disconnect();state.tutorialObserver=null;}
  if(!("IntersectionObserver" in window))return;
  const screen=$("#tutorialScreen");
  const links=$("#tutorialContents a");
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        const index=Number(entry.target.dataset.tutorialStep);
        links.forEach((link,i)=>link.classList.toggle("active",i===index));
      }
    });
  },{root:screen,rootMargin:"-15% 0px -70% 0px",threshold:0});
  $$("[data-tutorial-step]").forEach(card=>observer.observe(card));
  state.tutorialObserver=observer;
}
function setupLandingReveal(){
  if(state.landingRevealObserver){state.landingRevealObserver.disconnect();state.landingRevealObserver=null;}
  const targets=$$(".landing-section,.recent-section",$("#welcomeScreen"));
  document.body.classList.remove("reveal-ready");
  // Product content remains visible regardless of observer support or scroll-root behavior.
  targets.forEach(el=>el.classList.add("is-visible"));
}
function scrollLandingTo(id){
  const target=$("#"+id);
  if(target)target.scrollIntoView({behavior:state.settings.reduceMotion?"auto":"smooth",block:"start"});
}
async function handleTutorialAction(action){
  if(action==="settings-toolchain"){
    state.category="toolchain";openSettings("tutorial");return;
  }
  if(action==="new-project"){
    state.newProjectReturn="tutorial";syncWizardDefaults();show("newProject");return;
  }
  if(action==="build"){
    if(!state.project){notify("Create a project first","The Build workspace needs a kernel project.");state.newProjectReturn="tutorial";syncWizardDefaults();show("newProject");return;}
    show("app");switchWorkspace("build");return;
  }
}

function emptyRecent(){const d=document.createElement("div");d.className="recent-empty";d.innerHTML="<span>⌁</span><div><strong></strong><p></p></div>";$("strong",d).textContent=tr("noRecent");$("p",d).textContent=tr("noRecentDesc");return d;}
async function refreshRecent(){try{const hidden=await get("meta","hiddenRecent");const hiddenIds=new Set(hidden&&hidden.value||[]);state.recent=(await all("projects")).filter(p=>!hiddenIds.has(p.id)).sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,12);}catch(_){state.recent=[];}const host=$("#recentProjects");host.innerHTML="";if(!state.recent.length){host.append(emptyRecent());return;}state.recent.forEach(p=>{const b=document.createElement("button");b.className="recent-item";b.innerHTML='<span class="recent-icon">K</span><span class="recent-copy"><strong></strong><small></small></span><span class="recent-open">OPEN →</span>';$("strong",b).textContent=p.name;$("small",b).textContent=(p.config.architecture||"unknown")+" · "+Object.keys(p.files).length+" files · "+new Date(p.updatedAt).toLocaleDateString();b.onclick=()=>loadProject(p.id);host.append(b);});}
function configFor(name){const s=state.settings;return {
  name:name,architecture:s.defaultArchitecture,firmware:s.defaultFirmware,bootloader:s.defaultBootloader,
  kernelLanguage:s.defaultKernelLanguage,optimization:s.optimization,
  memory:{guestMiB:s.guestMemoryMiB,heapReserveMiB:s.heapReserveMiB,stackReserveKiB:s.stackReserveKiB,pageSize:s.pageSize,kernelBase:s.kernelBase},
  qemu:{binary:s.qemuBinary,machine:s.qemuMachine,display:s.qemuDisplay,vcpus:s.qemuVcpus,vncPort:s.qemuVncPort,acceleration:s.qemuAcceleration,cpuModel:s.qemuCpuModel,network:s.qemuNetwork},
  boot:{grubTimeout:s.grubTimeout,grubDefault:s.grubDefault,kernelCommandLine:s.kernelCommandLine},
  diagnostics:{debugSymbols:s.debugSymbols,warningsAsErrors:s.warningsAsErrors,logLevel:s.kernelLogLevel,serialBackend:s.serialBackend,retainBuildLogs:s.retainBuildLogs}
};}
function scaffold(c,template){
const ext=c.kernelLanguage==="c"?"c":"cpp";
const f={};
const x86=c.architecture==="x86_64"||c.architecture==="i686";
let entry="";
if(c.architecture==="x86_64"){
entry=[
"; Kerno x86_64 Multiboot2 entry. GRUB enters in 32-bit protected mode.",
"; This stub checks long-mode support, builds a 1 GiB identity map, then enters long mode.",
"BITS 32",
"SECTION .multiboot",
"ALIGN 8",
"mb2_header_start:",
"    dd 0xE85250D6",
"    dd 0",
"    dd mb2_header_end - mb2_header_start",
"    dd -(0xE85250D6 + (mb2_header_end - mb2_header_start))",
"    dw 0",
"    dw 0",
"    dd 8",
"mb2_header_end:",
"",
"SECTION .bss",
"ALIGN 4096",
"pml4: RESQ 512",
"pdpt: RESQ 512",
"pd:   RESQ 512",
"ALIGN 16",
"kernel_stack_bottom: RESB 16384",
"kernel_stack_top:",
"boot_magic: RESD 1",
"boot_info:  RESD 1",
"",
"SECTION .rodata",
"ALIGN 8",
"gdt64:",
"    dq 0x0000000000000000",
"    dq 0x00AF9A000000FFFF",
"    dq 0x00CF92000000FFFF",
"gdt64_pointer:",
"    dw gdt64_pointer - gdt64 - 1",
"    dd gdt64",
"",
"SECTION .text",
"GLOBAL _start",
"EXTERN kernel_main",
"_start:",
"    cli",
"    mov [boot_magic], eax",
"    mov [boot_info], ebx",
"    mov esp, kernel_stack_top",
"",
"    ; Confirm CPUID and extended long-mode support.",
"    pushfd",
"    pop eax",
"    mov ecx, eax",
"    xor eax, 1 << 21",
"    push eax",
"    popfd",
"    pushfd",
"    pop eax",
"    push ecx",
"    popfd",
"    cmp eax, ecx",
"    je .halt32",
"    mov eax, 0x80000000",
"    cpuid",
"    cmp eax, 0x80000001",
"    jb .halt32",
"    mov eax, 0x80000001",
"    cpuid",
"    bt edx, 29",
"    jnc .halt32",
"    bt edx, 6",
"    jnc .halt32",
"",
"    ; Map the first 1 GiB with 2 MiB identity pages.",
"    mov edi, pd",
"    mov ecx, 512",
"    mov ebx, 0x00000083",
".map_page:",
"    mov [edi], ebx",
"    mov dword [edi + 4], 0",
"    add ebx, 0x00200000",
"    add edi, 8",
"    loop .map_page",
"    mov dword [pml4], pdpt + 3",
"    mov dword [pml4 + 4], 0",
"    mov dword [pdpt], pd + 3",
"    mov dword [pdpt + 4], 0",
"",
"    mov eax, cr4",
"    or eax, 1 << 5",
"    mov cr4, eax",
"    mov eax, pml4",
"    mov cr3, eax",
"    mov ecx, 0xC0000080",
"    rdmsr",
"    or eax, 1 << 8",
"    wrmsr",
"    lgdt [gdt64_pointer]",
"    mov eax, cr0",
"    or eax, 0x80000001",
"    mov cr0, eax",
"    jmp 0x08:long_mode_start",
"",
".halt32:",
"    cli",
".halt32_loop:",
"    hlt",
"    jmp .halt32_loop",
"",
"BITS 64",
"long_mode_start:",
"    mov ax, 0x10",
"    mov ds, ax",
"    mov es, ax",
"    mov ss, ax",
"    xor eax, eax",
"    mov fs, ax",
"    mov gs, ax",
"    mov edi, [rel boot_magic]",
"    mov esi, [rel boot_info]",
"    lea rsp, [rel kernel_stack_top]",
"    and rsp, -16",
"    call kernel_main",
".halt64:",
"    cli",
"    hlt",
"    jmp .halt64",
""
].join("\n");
}else if(c.architecture==="i686"){
entry=[
"; Kerno i686 Multiboot2 32-bit entry scaffold.",
"BITS 32","SECTION .multiboot","ALIGN 8","mb2_header_start:",
"    dd 0xE85250D6","    dd 0","    dd mb2_header_end - mb2_header_start",
"    dd -(0xE85250D6 + (mb2_header_end - mb2_header_start))",
"    dw 0","    dw 0","    dd 8","mb2_header_end:",
"SECTION .bss","ALIGN 16","kernel_stack: RESB 16384","kernel_stack_top:",
"SECTION .text","GLOBAL _start","EXTERN kernel_main","_start:",
"    cli","    mov esp, kernel_stack_top","    push ebx","    push eax","    call kernel_main",
".halt: hlt","    jmp .halt",""
].join("\n");
}else{
entry=c.architecture==="aarch64"?[
"// AArch64 EL1 entry template. Platform/firmware handoff must be validated.",
".section .text.boot"," .align 4",".global _start","_start:",
"    msr daifset, #0xf","    adrp x0, kernel_stack_top","    add x0, x0, :lo12:kernel_stack_top",
"    mov sp, x0","    bl kernel_main","1:  wfe","    b 1b",
".section .bss"," .align 12","kernel_stack: .skip 16384","kernel_stack_top:",""
].join("\n"):[
"# RISC-V 64 entry template. Privilege level and platform ABI must be validated.",
".section .text.init"," .align 12",".globl _start","_start:",
"    la sp, kernel_stack_top","    call kernel_main","1:  wfi","    j 1b",
".section .bss"," .align 12","kernel_stack: .space 16384","kernel_stack_top:",""
].join("\n");
}
if(x86)f["boot/entry.asm"]=entry;
else f["boot/entry.S"]=entry;
f["boot/interrupts.asm"]=[
"; Default x86_64 interrupt fallback. Interrupts remain disabled until an",
"; architecture-specific controller and handlers have been configured.",
"BITS 64","SECTION .text","GLOBAL kerno_default_interrupt_stub",
"kerno_default_interrupt_stub:","    cli",".halt_interrupt:","    hlt","    jmp .halt_interrupt",""
].join("\n");
if(c.bootloader==="grub"){
f["boot/grub.cfg"]=x86?[
"set timeout="+Number((c.boot||{}).grubTimeout??3),"set default="+Number((c.boot||{}).grubDefault??0),"","menuentry '"+c.name+"' {",
"    multiboot2 /boot/kernel.elf"+(((c.boot||{}).kernelCommandLine||"").trim()?" "+String(c.boot.kernelCommandLine).trim():""),"    boot","}",""
].join("\n"):[
"# Kerno scaffold only: this target does not yet have a validated GRUB handoff.",
"# Do not treat this template as a bootable image."
].join("\n");
}
f["include/kernel/types.h"]=[
"#pragma once","#include <stdint.h>","#include <stddef.h>",
"typedef uintptr_t kerno_addr_t;","typedef uint64_t kerno_size_t;",""
].join("\n");
f["include/kernel/boot.h"]=[
"#pragma once","#include <stdint.h>",
"#define KERNO_MULTIBOOT2_BOOT_MAGIC 0x36D76289u",
"typedef struct __attribute__((packed)) { uint32_t total_size; uint32_t reserved; } kerno_mb2_info_t;",
"typedef struct __attribute__((packed)) { uint32_t type; uint32_t size; } kerno_mb2_tag_t;",
"typedef struct __attribute__((packed)) { uint32_t type; uint32_t size; uint32_t entry_size; uint32_t entry_version; } kerno_mb2_mmap_tag_t;",
"typedef struct __attribute__((packed)) { uint64_t address; uint64_t length; uint32_t type; uint32_t reserved; } kerno_mb2_mmap_entry_t;",
""
].join("\n");
f["include/kernel/serial.h"]=[
"#pragma once","void kerno_serial_initialize(void);","void kerno_serial_write(const char* text);",""
].join("\n");
f["include/kernel/console.h"]=[
"#pragma once","void kerno_console_initialize(void);","void kerno_console_write(const char* text);",""
].join("\n");
f["include/kernel/memory.h"]=[
"#pragma once","#include <stddef.h>",
"void* kerno_memset(void* destination, int value, size_t size);",
"void* kerno_memcpy(void* destination, const void* source, size_t size);",""
].join("\n");
f["include/kernel/pmm.h"]=[
"#pragma once","#include <stdint.h>",
"int kerno_pmm_initialize(uint32_t boot_magic, uintptr_t boot_info);",
"uintptr_t kerno_pmm_allocate_frame(void);",
"int kerno_pmm_release_frame(uintptr_t physical_address);",
"uint32_t kerno_pmm_free_frames(void);",""
].join("\n");
f["include/kernel/interrupts.h"]=[
"#pragma once","void kerno_interrupts_initialize(void);",""
].join("\n");
f["src/kernel."+ext]=[
"#include <stdint.h>","#include \"kernel/boot.h\"","#include \"kernel/serial.h\"",
"#include \"kernel/console.h\"","#include \"kernel/pmm.h\"","#include \"kernel/interrupts.h\"",
"#ifdef __cplusplus","extern \"C\"","#endif",
"void kernel_main(uint32_t boot_magic, uintptr_t boot_info) {",
"    kerno_serial_initialize();",
"    kerno_console_initialize();",
"#if KERNO_KERNEL_LOG_LEVEL >= 3",
"    kerno_console_write(\"KERNO kernel entry reached.\\n\");",
"    kerno_serial_write(\"KERNO: kernel entry reached.\\r\\n\");",
"#endif",
"    if (boot_magic != KERNO_MULTIBOOT2_BOOT_MAGIC) {",
"#if KERNO_KERNEL_LOG_LEVEL >= 1",
"        kerno_serial_write(\"KERNO: invalid Multiboot2 boot magic.\\r\\n\");",
"#endif",
"        for (;;) { __asm__ volatile (\"hlt\"); }",
"    }",
"    if (kerno_pmm_initialize(boot_magic, boot_info)) {",
"#if KERNO_KERNEL_LOG_LEVEL >= 3",
"        kerno_serial_write(\"KERNO: physical memory map initialized.\\r\\n\");",
"        kerno_console_write(\"Physical memory map initialized.\\n\");",
"#endif",
"    } else {",
"#if KERNO_KERNEL_LOG_LEVEL >= 2",
"        kerno_serial_write(\"KERNO: memory map unavailable; PMM is offline.\\r\\n\");",
"        kerno_console_write(\"Memory map unavailable; PMM offline.\\n\");",
"#endif",
"    }",
"    kerno_interrupts_initialize();",
"#if KERNO_KERNEL_LOG_LEVEL >= 3",
"    kerno_serial_write(\"KERNO: IDT installed; external interrupts remain disabled.\\r\\n\");",
"#endif",
"    for (;;) { __asm__ volatile (\"hlt\"); }",
"}",""
].join("\n");
f["src/console."+ext]=[
"#include <stdint.h>","#include \"kernel/console.h\"",
"#if defined(__x86_64__) || defined(__i386__)",
"static volatile uint16_t* const vga=(volatile uint16_t*)0xB8000;",
"void kerno_console_initialize(void){ for(uint32_t i=0;i<80u*25u;++i)vga[i]=(uint16_t)(' '|0x0700); }",
"void kerno_console_write(const char* text){ static uint32_t cursor=0; if(!text)return; while(*text&&cursor<80u*25u){ if(*text=='\\n'){cursor=((cursor/80u)+1u)*80u;}else{vga[cursor++]=(uint16_t)(uint8_t)*text|0x0700;} ++text; } }",
"#else",
"void kerno_console_initialize(void){}",
"void kerno_console_write(const char* text){(void)text;}",
"#endif",""
].join("\n");
f["src/memory."+ext]=[
"#include <stddef.h>","#include <stdint.h>",
"void* kerno_memset(void* destination,int value,size_t size){uint8_t* out=(uint8_t*)destination;for(size_t i=0;i<size;++i)out[i]=(uint8_t)value;return destination;}",
"void* kerno_memcpy(void* destination,const void* source,size_t size){uint8_t* out=(uint8_t*)destination;const uint8_t* in=(const uint8_t*)source;for(size_t i=0;i<size;++i)out[i]=in[i];return destination;}",
""
].join("\n");
f["src/serial."+ext]=[
"#include <stdint.h>","#include \"kernel/serial.h\"",
"#if defined(__x86_64__) || defined(__i386__)",
"static inline void outb(uint16_t port,uint8_t value){__asm__ volatile(\"outb %0,%1\"::\"a\"(value),\"Nd\"(port));}",
"static inline uint8_t inb(uint16_t port){uint8_t value;__asm__ volatile(\"inb %1,%0\":\"=a\"(value):\"Nd\"(port));return value;}",
"void kerno_serial_initialize(void){outb(0x3F9,0x00);outb(0x3FB,0x80);outb(0x3F8,0x03);outb(0x3F9,0x00);outb(0x3FB,0x03);outb(0x3FA,0xC7);outb(0x3FC,0x0B);}",
"void kerno_serial_write(const char* text){if(!text)return;while(*text){uint32_t timeout=1000000;while(!(inb(0x3FD)&0x20)&&--timeout){}if(!timeout)return;outb(0x3F8,(uint8_t)*text++);}}",
"#else",
"void kerno_serial_initialize(void){}",
"void kerno_serial_write(const char* text){(void)text;}",
"#endif",""
].join("\n");
f["src/pmm."+ext]=[
"#include <stdint.h>","#include \"kernel/boot.h\"","#include \"kernel/pmm.h\"","#include \"kernel/memory.h\"",
"#define KERNO_FRAME_SIZE 4096ULL",
"#define KERNO_PMM_LIMIT (1ULL<<30)",
"#define KERNO_FRAME_COUNT (KERNO_PMM_LIMIT/KERNO_FRAME_SIZE)",
"#define KERNO_BITMAP_BYTES (KERNO_FRAME_COUNT/8ULL)",
"extern uint8_t __kernel_start;","extern uint8_t __kernel_end;",
"static uint8_t frame_bitmap[KERNO_BITMAP_BYTES];",
"static uint8_t allocation_bitmap[KERNO_BITMAP_BYTES];",
"static uint32_t free_frame_count=0;",
"static int pmm_ready=0;",
"static void frame_mark(uint64_t frame,int used){uint8_t mask=(uint8_t)(1u<<(frame&7u));uint8_t* cell=&frame_bitmap[frame>>3u];if(used){if(!(*cell&mask)){*cell|=mask;if(free_frame_count) --free_frame_count;}}else{if(*cell&mask){*cell&=(uint8_t)~mask;++free_frame_count;}}}",
"static void reserve_range(uint64_t start,uint64_t end){if(end>KERNO_PMM_LIMIT)end=KERNO_PMM_LIMIT;if(start>=end)return;uint64_t first=start/KERNO_FRAME_SIZE;uint64_t last=(end+KERNO_FRAME_SIZE-1u)/KERNO_FRAME_SIZE;for(uint64_t frame=first;frame<last&&frame<KERNO_FRAME_COUNT;++frame)frame_mark(frame,1);}",
"int kerno_pmm_initialize(uint32_t boot_magic,uintptr_t boot_info){",
"    if(boot_magic!=KERNO_MULTIBOOT2_BOOT_MAGIC||!boot_info)return 0;",
"    pmm_ready=0;kerno_memset(frame_bitmap,0xFF,(size_t)KERNO_BITMAP_BYTES);kerno_memset(allocation_bitmap,0,(size_t)KERNO_BITMAP_BYTES);free_frame_count=0;",
"    const kerno_mb2_info_t* info=(const kerno_mb2_info_t*)boot_info;",
"    if(info->total_size<16u||info->total_size>1024u*1024u)return 0;",
"    const uint8_t* cursor=(const uint8_t*)boot_info+8u;const uint8_t* limit=(const uint8_t*)boot_info+info->total_size;int found=0;",
"    while(cursor+8u<=limit){const kerno_mb2_tag_t* tag=(const kerno_mb2_tag_t*)cursor;if(tag->size<8u||cursor+tag->size>limit)break;if(tag->type==0u)break;",
"      if(tag->type==6u&&tag->size>=16u){const kerno_mb2_mmap_tag_t* map=(const kerno_mb2_mmap_tag_t*)tag;if(map->entry_size<sizeof(kerno_mb2_mmap_entry_t))return 0;const uint8_t* item=cursor+16u;const uint8_t* end=cursor+tag->size;while(item+map->entry_size<=end){const kerno_mb2_mmap_entry_t* entry=(const kerno_mb2_mmap_entry_t*)item;if(entry->type==1u&&entry->length&&entry->address<KERNO_PMM_LIMIT&&entry->address+entry->length>entry->address){uint64_t start=(entry->address+KERNO_FRAME_SIZE-1u)&~(KERNO_FRAME_SIZE-1u);uint64_t finish=entry->address+entry->length;if(finish>KERNO_PMM_LIMIT)finish=KERNO_PMM_LIMIT;uint64_t last=finish/KERNO_FRAME_SIZE;for(uint64_t frame=start/KERNO_FRAME_SIZE;frame<last&&frame<KERNO_FRAME_COUNT;++frame)frame_mark(frame,0);found=1;}item+=map->entry_size;}}",
"      uint64_t next=((uint64_t)(uintptr_t)cursor+tag->size+7u)&~7ULL;if(next<=(uint64_t)(uintptr_t)cursor)break;cursor=(const uint8_t*)(uintptr_t)next;",
"    }",
"    if(!found)return 0;reserve_range(0,0x100000ULL);reserve_range((uintptr_t)&__kernel_start,(uintptr_t)&__kernel_end);pmm_ready=1;return 1;",
"}",
"uintptr_t kerno_pmm_allocate_frame(void){if(!pmm_ready)return 0;for(uint64_t frame=256u;frame<KERNO_FRAME_COUNT;++frame){uint8_t mask=(uint8_t)(1u<<(frame&7u));if(!(frame_bitmap[frame>>3u]&mask)){frame_mark(frame,1);allocation_bitmap[frame>>3u]|=mask;return (uintptr_t)(frame*KERNO_FRAME_SIZE);}}return 0;}",
"int kerno_pmm_release_frame(uintptr_t address){if(!pmm_ready||address<0x100000u||(address&(KERNO_FRAME_SIZE-1u))||address>=KERNO_PMM_LIMIT)return 0;uint64_t frame=(uint64_t)address/KERNO_FRAME_SIZE;uint8_t mask=(uint8_t)(1u<<(frame&7u));uint8_t* allocated=&allocation_bitmap[frame>>3u];if(!(*allocated&mask))return 0;*allocated&=(uint8_t)~mask;frame_mark(frame,0);return 1;}",
"uint32_t kerno_pmm_free_frames(void){return free_frame_count;}",
""
].join("\n");
if(c.architecture==="x86_64")f["boot/interrupts.asm"]=[
"; Default exception/interrupt fallback for the x86_64 IDT.",
"BITS 64","SECTION .text","GLOBAL kerno_default_interrupt_stub",
"kerno_default_interrupt_stub:","    cli",".halt_forever:","    hlt","    jmp .halt_forever",""
].join("\n");
f["src/interrupts."+ext]=[
"#include <stdint.h>","#include \"kernel/interrupts.h\"",
"#if defined(__x86_64__)",
"typedef struct __attribute__((packed)){uint16_t low;uint16_t selector;uint8_t ist;uint8_t flags;uint16_t middle;uint32_t high;uint32_t reserved;} kerno_idt_entry_t;",
"typedef struct __attribute__((packed)){uint16_t limit;uint64_t base;} kerno_idtr_t;",
"static kerno_idt_entry_t idt[256];",
"#ifdef __cplusplus","extern \"C\" {","#endif","void kerno_default_interrupt_stub(void);","#ifdef __cplusplus","}","#endif",
"void kerno_interrupts_initialize(void){uintptr_t handler=(uintptr_t)&kerno_default_interrupt_stub;for(uint32_t i=0;i<256u;++i){idt[i].low=(uint16_t)(handler&0xFFFFu);idt[i].selector=0x08;idt[i].ist=0;idt[i].flags=0x8E;idt[i].middle=(uint16_t)((handler>>16)&0xFFFFu);idt[i].high=(uint32_t)(handler>>32);idt[i].reserved=0;}kerno_idtr_t descriptor={(uint16_t)(sizeof(idt)-1u),(uint64_t)(uintptr_t)idt};__asm__ volatile(\"lidt %0\"::\"m\"(descriptor));}",
"#else",
"void kerno_interrupts_initialize(void){}",
"#endif",""
].join("\n");
const outputFormat=c.architecture==="i686"?"elf32-i386":c.architecture==="aarch64"?"elf64-littleaarch64":c.architecture==="riscv64"?"elf64-littleriscv":"elf64-x86-64";
f["linker.ld"]=[
"OUTPUT_FORMAT("+outputFormat+")","ENTRY(_start)","SECTIONS","{",
"    . = "+c.memory.kernelBase+";",
"    __kernel_start = .;",
"    .multiboot ALIGN(8) : { KEEP(*(.multiboot)) }",
"    .text ALIGN(4K) : { *(.text .text.*) }",
"    .rodata ALIGN(4K) : { *(.rodata .rodata.*) }",
"    .data ALIGN(4K) : { *(.data .data.*) }",
"    .bss ALIGN(4K) : { *(COMMON) *(.bss .bss.*) }",
"    __kernel_end = .;",
"}",""
].join("\n");
f["kerno.project.json"]=JSON.stringify({format:"kerno-project",version:2,name:c.name,config:c,buildSupport:c.architecture==="x86_64"&&c.firmware==="bios"&&c.bootloader==="grub"?"x86_64-bios-grub-multiboot2":"scaffold-only"},null,2)+"\n";
f["docs/architecture.md"]=[
"# "+c.name,"","## Machine target","- Architecture: "+c.architecture,
"- Firmware: "+c.firmware,"- Bootloader: "+c.bootloader,"- Kernel language: "+c.kernelLanguage,
"","## Low-level modules","- boot/entry: CPU entry and boot handoff.",
"- src/pmm: 4 KiB physical-frame bitmap manager for the first 1 GiB identity-mapped region.",
"- src/serial: COM1 serial output for QEMU diagnostics on x86.",
"- src/interrupts: IDT installation with a fail-stop default handler.",
"- src/memory: freestanding memory primitives.",
"","## Important boundaries","- The first native build service target is x86_64 + BIOS + GRUB + Multiboot2.",
"- Other architecture selections create learning scaffolds only and are not claimed to boot.",
"- The memory manager consumes the Multiboot2 memory map and is limited to the first 1 GiB identity map in this starter.",
"- Interrupts are not enabled; APIC/PIC initialization and proper per-vector handlers are future work.",
""
].join("\n");
f["README.md"]="# "+c.name+"\n\nKerno kernel workspace. Review docs/architecture.md and validate the selected boot protocol before using native builds.\n";
const templateGuide={
 "kernel-text":"Text-kernel starter. Uses the current VGA text console and COM1 serial output as the first observable kernel interfaces.",
 "kernel-framebuffer":"Framebuffer learning scaffold. The project keeps its validated text-console boot path; a working framebuffer driver and framebuffer handoff are not included yet.",
 "kernel-minimal":"Minimal learning foundation. The starter keeps the small support modules required by the current native build pipeline, while leaving higher-level OS subsystems to the developer."
};
f["docs/starter-template.md"]="# Starter template: "+(template||"kernel-text")+"\n\n"+(templateGuide[template]||templateGuide["kernel-text"])+"\n\nThe native ISO build is currently validated only for x86_64 + BIOS + GRUB + Multiboot2.\n";
return f;
}
function validName(x){return /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,47}$/.test(x);}
async function createProject(){
  state.isoArtifact=null;state.isoReport=null;
  for(let step=0;step<3;step++)if(!validateWizardStep(step)){setWizardStep(step,false);return;}
  const c=wizardConfig(),name=c.name,template=$("#templateSelect").value;if(!validName(name)){setWizardStep(0,false);return;}
  state.settings.defaultArchitecture=c.architecture;state.settings.defaultFirmware=c.firmware;state.settings.defaultBootloader=c.bootloader;
  state.settings.defaultKernelLanguage=c.kernelLanguage;state.settings.guestMemoryMiB=c.memory.guestMiB;state.settings.qemuVcpus=c.qemu.vcpus;
  state.settings.qemuMachine=c.qemu.machine;state.settings.qemuCpuModel=c.qemu.cpuModel;state.settings.qemuDisplay=c.qemu.display;
  state.settings.qemuAcceleration=c.qemu.acceleration;state.settings.qemuNetwork=c.qemu.network;state.settings.defaultTemplate=template;await saveSettings();
  const starterFiles=scaffold(c,template);state.project={id:makeId(),name,config:c,files:starterFiles,fileOrder:Object.keys(starterFiles),template,machines:createDefaultMachineProfiles(c),activeMachineId:null,createdAt:Date.now(),updatedAt:Date.now()};
  state.project.activeMachineId=state.project.machines[0].id;syncMachineProfileToConfig(state.project);
  await saveProject(true);await openProject();notify(wizardText("Workspace OS berhasil dibuat","OS workspace created"),Object.keys(state.project.files).length+" "+wizardText("berkas awal berhasil dibuat","editable starter files generated")+".");
}
function renderTree(){
  const host=$("#sourceTree");if(!host||!state.project)return;
  host.innerHTML="";
  const root={dirs:{},files:[]};
  ensureProjectFileOrder(state.project).forEach(path=>{
    let node=root;const parts=path.split("/");
    parts.slice(0,-1).forEach(dir=>{
      if(!node.dirs[dir])node.dirs[dir]={dirs:{},files:[]};
      node=node.dirs[dir];
    });
    node.files.push({path,name:parts[parts.length-1]});
  });
  function draw(parent,node){
    Object.keys(node.dirs).forEach(name=>{
      const wrap=document.createElement("div");wrap.className="tree-folder";
      const head=document.createElement("button");head.className="tree-folder-head";
      head.innerHTML='<span class="folder-arrow">⌄</span><span class="folder-icon">▰</span><span></span>';
      $("span:last-child",head).textContent=name;
      const content=document.createElement("div");content.className="folder-contents";
      head.onclick=()=>{content.classList.toggle("hidden");$(".folder-arrow",head).textContent=content.classList.contains("hidden")?"›":"⌄";};
      wrap.append(head,content);draw(content,node.dirs[name]);parent.append(wrap);
    });
    node.files.forEach(file=>{
      const button=document.createElement("button");button.className="tree-file"+(file.path===state.activeFile?" active":"");
      const icon=fileBadge(file.path);
      button.innerHTML='<span class="file-type-mark"></span><span class="tree-file-name"></span>';
      $("span:first-child",button).classList.add(icon[1]);$("span:first-child",button).textContent=icon[0];
      $(".tree-file-name",button).textContent=file.name;button.onclick=()=>openFile(file.path);parent.append(button);
    });
  }
  draw(host,root);
  $("#sourceCount").textContent=Object.keys(state.project.files).length+" files";
  $("#projectStorageSize").textContent=formatBytes(fileSize(state.project));
}
function renderTabs(){const host=$("#sourceTabs");host.innerHTML="";state.tabs.forEach(path=>{if(!(path in state.project.files))return;const b=document.createElement("button");b.className="source-tab"+(path===state.activeFile?" active":"");const ic=fileBadge(path);b.innerHTML='<span class="file-type-mark"></span><span></span><span class="tab-close">×</span>';$("span:first-child",b).classList.add(ic[1]);$("span:first-child",b).textContent=ic[0];$("span:nth-child(2)",b).textContent=path.split("/").pop();b.onclick=e=>{if(e.target.classList.contains("tab-close"))closeTab(path);else openFile(path);};host.append(b);});}
function ensureModel(path){
  if(!window.monaco||!state.project||!(path in state.project.files))return null;
  if(state.models[path])return state.models[path];
  const uri=window.monaco.Uri.parse("file:///kerno/"+path.split("/").map(encodeURIComponent).join("/"));
  const m=window.monaco.editor.getModel(uri)||window.monaco.editor.createModel(state.project.files[path],langOf(path),uri);
  m.onDidChangeContent(()=>{
    state.project.files[path]=m.getValue();
    $("#editorStatus").textContent=editorText("modified");
    scheduleQuickDiagnostics(m);
    if(state.settings.autosave){clearTimeout(state.saveTimer);state.saveTimer=setTimeout(()=>saveProject(true),Math.max(250,Math.min(5000,Number(state.settings.autoSaveDelayMs)||800)));}
  });
  state.models[path]=m;scheduleQuickDiagnostics(m);return m;
}
function saveProject(silent){
  if(!state.project) return Promise.resolve(false);
  syncEditor();
  const size=fileSize(state.project);
  if(size>PROJECT_LIMIT){
    if(!silent) notify("Workspace exceeds browser project limit","Export files in smaller groups or remove large text artifacts.");
    return Promise.resolve(false);
  }
  state.project.updatedAt=Date.now();
  return put("projects",state.project).then(()=>{
    if($("#editorStatus")) $("#editorStatus").textContent=editorText("saved");
    if($("#editorStatus")) $("#editorStatus").style.color="";
    if($("#sourceTree")) renderTree();
    if(!silent) notify("Workspace saved","Project files are stored locally in IndexedDB.");
    return true;
  }).catch(error=>{
    if(!silent) notify("Save failed",error.message||"Export the project to keep a backup.");
    return false;
  });
}
function wizardText(id,en){return activeLocale()==="id"?id:en;}
function wizardConfig(){
  const name=$("#projectNameInput").value.trim()||"New OS",c=configFor(name);
  c.architecture=$("#architectureSelect").value;c.firmware=$("#firmwareSelect").value;c.kernelLanguage=$("#kernelLanguageSelect").value;c.bootloader=$("#bootloaderSelect").value;
  const memoryValue=$("#guestMemoryInput").value.trim(),cpuValue=$("#cpuCountInput").value.trim();c.memory.guestMiB=memoryValue===""?NaN:Number(memoryValue);c.qemu.vcpus=cpuValue===""?NaN:Number(cpuValue);
  c.qemu.machine=$("#wizardMachineType").value||"q35";c.qemu.cpuModel=$("#wizardCpuModel").value||"max";c.qemu.display=$("#wizardDisplay").value||"std";
  c.qemu.acceleration=$("#wizardAcceleration").value||"auto";c.qemu.network=$("#wizardNetwork").value||"none";return c;
}
function wizardNativeSupport(c){return c.architecture==="x86_64"&&c.firmware==="bios"&&c.bootloader==="grub";}
function renderWizardTarget(){
  const c=wizardConfig(),supported=wizardNativeSupport(c),notice=$("#wizardTargetNotice");
  if(notice){notice.classList.toggle("supported",supported);notice.classList.toggle("scaffold-only",!supported);
    notice.textContent=supported?wizardText("Target ini siap untuk pipeline build native yang tervalidasi.","This target is ready for the validated native build pipeline."):
      wizardText("Pilihan ini membuat scaffold pembelajaran. Build ISO native saat ini hanya mendukung x86_64 + BIOS + GRUB + Multiboot2.","This selection creates a learning scaffold. Native ISO builds currently support x86_64 + BIOS + GRUB + Multiboot2 only.");}
  const isX86=["x86_64","i686"].includes(c.architecture),select=$("#wizardMachineType");
  if(select){Array.from(select.options).forEach(option=>option.disabled=isX86?option.value==="virt":option.value!=="virt");if(isX86&&select.value==="virt")select.value="q35";if(!isX86)select.value="virt";}
  const gate=$("#wizardNativeTarget");if(gate)gate.textContent=wizardNativeSupport(c)?"x86_64 · BIOS · GRUB · Multiboot2":c.architecture+" · "+c.firmware.toUpperCase()+" · "+c.bootloader.toUpperCase()+" · scaffold only";
}
function renderWizardPreview(){
  const preview=$("#scaffoldPreview");if(!preview)return;const c=wizardConfig(),files=Object.keys(scaffold(c,$("#templateSelect").value)).sort();
  preview.textContent=[c.name+"/",...files.map((path,index)=>(index===files.length-1?"└── ":"├── ")+path)].join("\n");
  const count=$("#wizardPreviewCount");if(count)count.textContent=files.length+" "+wizardText("berkas awal","starter files");
}
function renderWizardReview(){
  const c=wizardConfig(),host=$("#wizardReview"),support=$("#wizardReviewSupport");if(!host)return;host.innerHTML="";
  const rows=[
    [wizardText("Nama proyek","Project"),c.name],[wizardText("Template","Template"),$("#templateSelect").selectedOptions[0]?.textContent||$("#templateSelect").value],
    [wizardText("Arsitektur","Architecture"),c.architecture],[wizardText("Firmware / Bootloader","Firmware / Bootloader"),c.firmware.toUpperCase()+" · "+c.bootloader.toUpperCase()],
    [wizardText("Bahasa kernel","Kernel language"),c.kernelLanguage.toUpperCase()],[wizardText("Memori guest","Guest memory"),c.memory.guestMiB+" MiB"],
    [wizardText("CPU virtual","Virtual CPUs"),c.qemu.vcpus+" vCPU"],[wizardText("Profil mesin pertama","Initial machine"),c.qemu.machine+" · "+c.qemu.cpuModel+" · "+c.qemu.display]
  ];
  rows.forEach(([label,value])=>{const card=document.createElement("div");card.className="wizard-review-card";const small=document.createElement("span");small.textContent=label;const strong=document.createElement("strong");strong.textContent=value;card.append(small,strong);host.append(card);});
  if(support){const native=wizardNativeSupport(c);support.classList.toggle("supported",native);support.classList.toggle("scaffold-only",!native);
    support.textContent=native?wizardText("Build native tersedia setelah Local Service dan toolchain siap.","Native build is available after the Local Service and toolchain are ready."):
      wizardText("Proyek akan dibuat sebagai scaffold. Pipeline ISO native belum mendukung kombinasi target ini.","The project will be created as a scaffold. The native ISO pipeline does not support this target combination yet.");}
}
function refreshWizard(){renderWizardTarget();renderWizardPreview();renderWizardReview();}
function wizardError(step,message){
  const ids=["wizardStepError","wizardTargetError","wizardMachineError","wizardReviewError"];ids.forEach(id=>{const node=$("#"+id);if(node)node.textContent="";});
  const node=$("#"+ids[step]);if(node)node.textContent=message;
}
function validateWizardStep(step){
  const c=wizardConfig();
  if(step===0&&!validName($("#projectNameInput").value.trim())){wizardError(step,wizardText("Nama proyek wajib diisi: 1–48 karakter, gunakan huruf, angka, spasi, titik, tanda hubung, atau garis bawah.","Enter a project name (1–48 characters using letters, numbers, spaces, dots, dashes or underscores)."));return false;}
  if(step===1&&(!["x86_64","i686","aarch64","riscv64"].includes(c.architecture)||!["bios","uefi"].includes(c.firmware)||!["grub","uefi-app","custom"].includes(c.bootloader))){wizardError(step,wizardText("Periksa kembali pilihan target.","Check the target selections."));return false;}
  if(step===2){
    if(!Number.isInteger(c.memory.guestMiB)||c.memory.guestMiB<64||c.memory.guestMiB>32768){wizardError(step,wizardText("RAM guest harus antara 64–32768 MiB.","Guest RAM must be between 64 and 32768 MiB."));return false;}
    if(!Number.isInteger(c.qemu.vcpus)||c.qemu.vcpus<1||c.qemu.vcpus>32){wizardError(step,wizardText("CPU virtual harus antara 1–32.","Virtual CPUs must be between 1 and 32."));return false;}
    if(["x86_64","i686"].includes(c.architecture)&&!["q35","pc"].includes(c.qemu.machine)){wizardError(step,wizardText("Arsitektur x86 harus menggunakan Q35 atau PC / i440FX.","x86 targets must use Q35 or PC / i440FX."));return false;}
  }
  wizardError(step,"");return true;
}
function setWizardStep(step,validate=true){
  const next=Math.max(0,Math.min(3,Number(step)||0));if(validate&&next>state.wizardStep&&!validateWizardStep(state.wizardStep))return;state.wizardStep=next;
  $$(".wizard-panel").forEach(panel=>panel.classList.toggle("hidden",Number(panel.dataset.wizardPanel)!==next));
  $$(".wizard-step").forEach(button=>{const index=Number(button.dataset.wizardJump);button.classList.toggle("active",index===next);button.classList.toggle("completed",index<next);button.setAttribute("aria-current",index===next?"step":"false");});
  $("#wizardPrevButton").disabled=next===0;$("#wizardPrevButton").classList.toggle("hidden",next===0);$("#wizardNextButton").classList.toggle("hidden",next===3);$("#createProjectButton").classList.toggle("hidden",next!==3);
  if(next===3)renderWizardReview();refreshWizard();
}
function syncWizardDefaults(){
  const s=state.settings;$("#projectNameInput").value="My First OS";$("#templateSelect").value=s.defaultTemplate||"kernel-text";$("#architectureSelect").value=s.defaultArchitecture;
  $("#firmwareSelect").value=s.defaultFirmware;$("#bootloaderSelect").value=s.defaultBootloader;$("#kernelLanguageSelect").value=s.defaultKernelLanguage;
  $("#guestMemoryInput").value=s.guestMemoryMiB;$("#cpuCountInput").value=s.qemuVcpus;
  $("#wizardMachineType").value=["aarch64","riscv64"].includes(s.defaultArchitecture)?"virt":(s.qemuMachine==="pc"?"pc":"q35");
  $("#wizardCpuModel").value=s.qemuCpuModel;$("#wizardDisplay").value=s.qemuDisplay;$("#wizardAcceleration").value=s.qemuAcceleration;$("#wizardNetwork").value=s.qemuNetwork;
  state.wizardStep=0;wizardError(0,"");setWizardStep(0,false);refreshWizard();
}
function syncEditor(){if(!state.project||!state.activeFile)return;if(state.models[state.activeFile])state.project.files[state.activeFile]=state.models[state.activeFile].getValue();else if($("#plainEditor").style.display==="block")state.project.files[state.activeFile]=$("#plainEditor").value;}
function renderEditor(){if(!state.project)return;const empty=!state.activeFile||!(state.activeFile in state.project.files);$("#editorEmpty").classList.toggle("hidden",!empty);if(empty){$("#editorBreadcrumb").textContent=activeLocale()==="id"?"Pilih file source":"No source file selected";$("#plainEditor").style.display="none";$("#editorLoading").classList.add("hidden");$("#editorEngineFallback").classList.add("hidden");return;}$("#editorBreadcrumb").textContent=state.activeFile;$("#languageMode").textContent=langLabel(state.activeFile);const model=state.editor&&window.monaco?ensureModel(state.activeFile):null;if(state.editor&&model){if(state.editor.getModel()!==model)state.editor.setModel(model);$("#plainEditor").style.display="none";}else{$("#plainEditor").value=state.project.files[state.activeFile];$("#plainEditor").style.display="block";}}
function openFile(path){if(!state.project||!(path in state.project.files))return;syncEditor();state.activeFile=path;if(!state.tabs.includes(path))state.tabs.push(path);renderTree();renderTabs();renderEditor();if(state.editor){const model=ensureModel(path);if(model&&state.editor.getModel()!==model)state.editor.setModel(model);}}
function closeTab(path){
  if(!state.project||!path)return;
  syncEditor();
  const wasActive=state.activeFile===path;
  state.tabs=state.tabs.filter(x=>x!==path);
  if(wasActive)state.activeFile=state.tabs[state.tabs.length-1]||null;
  renderTabs();renderTree();renderEditor();
  if(state.editor)state.editor.setModel(state.activeFile?ensureModel(state.activeFile):null);
  if(state.splitEditor&&state.splitFile===path){
    state.splitFile=Object.keys(state.project.files).find(x=>x!==state.activeFile)||state.activeFile;
    if(state.splitFile)state.splitEditor.setModel(ensureModel(state.splitFile));
  }
  saveProject(true);
  if(wasActive)notify("File tab closed",path);
}
function disposeEditors(){Object.values(state.models).forEach(m=>{const timer=quickCheckTimers.get(m);if(timer)clearTimeout(timer);try{m.dispose();}catch(_){}});state.models={};if(state.editor){state.editor.dispose();state.editor=null;}if(state.splitEditor){state.splitEditor.dispose();state.splitEditor=null;}}
function defineLanguages(m){
m.languages.register({id:"kerno-gas",extensions:[".s",".S"],aliases:["GNU Assembler","GAS"]});
m.languages.setMonarchTokensProvider("kerno-gas",{tokenizer:{root:[
[/#.*$/,"comment"],
[/\.section|\.global|\.globl|\.align|\.type|\.size|\.word|\.quad|\.zero|\.space|\.text|\.data|\.bss/,"keyword"],
[/\b(mov|add|sub|mul|div|cmp|jmp|call|ret|push|pop|wfi|wfe|mrs|msr|ldr|str|la|li|csrw|csrr)\b/i,"keyword"],
[/\b(x[0-9]+|a[0-7]|s[0-9]+|t[0-6]|sp|ra|gp|tp|eax|rax|rsp|rbp)\b/i,"variable"],
[/0x[0-9a-f]+|\b[0-9]+\b/i,"number"],
[/[a-zA-Z_][\w]*:/,"type"],
[/".*?"/,"string"]
]}});
m.languages.register({id:"kerno-asm",extensions:[".asm",".inc"],aliases:["NASM","Assembly"]});
m.languages.setMonarchTokensProvider("kerno-asm",{tokenizer:{root:[
[/;.*$/,"comment"],
[/\b(section|global|extern|align|times|bits|default|db|dw|dd|dq|resb|resw|resd|equ)\b/i,"keyword"],
[/\b(mov|add|sub|mul|div|cmp|jmp|je|jne|call|ret|push|pop|cli|sti|hlt|xor|lea|int|and|or|in|out|test|shl|shr)\b/i,"keyword"],
[/\b(rax|rbx|rcx|rdx|rsi|rdi|rsp|rbp|eax|ebx|ecx|edx|ax|bx|cx|dx|al|ah)\b/i,"variable"],
[/0x[0-9a-f]+|\b\d+\b/i,"number"],
[/\.[\w.]+/,"type"],
[/\b[\w]+:/,"type"]
]}});
m.languages.register({id:"kerno-linker",extensions:[".ld"],aliases:["Linker Script"]});
m.languages.setMonarchTokensProvider("kerno-linker",{tokenizer:{root:[
[/\/\*.*?\*\//,"comment"],
[/\/\/.*$/,"comment"],
[/\b(ENTRY|SECTIONS|KEEP|ALIGN|PROVIDE|ASSERT|ORIGIN|LENGTH)\b/,"keyword"],
[/\.[\w.]+/,"type"],
[/0x[0-9a-f]+|\b\d+[kKmM]?\b/i,"number"]
]}});
}
function registerEditorEnhancements(m){
  if(monacoAssistRegistered)return;
  const snippets={
    c:[["kernel_main","Kernel entry","void kernel_main(void) {\n    $0\n}"],["stdint","Fixed-width integers","#include <stdint.h>\n$0"],["for","C loop","for (size_t i = 0; i < $1; ++i) {\n    $0\n}"]],
    cpp:[["kernel_main","C-linkage kernel entry","extern \"C\" void kernel_main(uint32_t magic, uint32_t mbi_addr) {\n    $0\n}"],["namespace","Namespace","namespace $1 {\n    $0\n}"],["class","C++ class","class $1 {\npublic:\n    $1() = default;\nprivate:\n    $0\n};"]],
    python:[["main","Python main function","def main():\n    $0\n\nif __name__ == \"__main__\":\n    main()"],["try","Try / except","try:\n    $1\nexcept Exception as error:\n    print(error)\n    $0"],["class","Python class","class $1:\n    def __init__(self):\n        $0"]],
    "kerno-asm":[["boot entry","NASM entry","bits 32\nsection .text\nglobal _start\n_start:\n    cli\n    $0\n    hlt"],["halt loop","Halt loop",".halt:\n    hlt\n    jmp .halt"]],
    "kerno-gas":[["global entry","GNU Assembly entry",".section .text\n.global _start\n_start:\n    cli\n    $0\n    hlt"],["label","Assembly label","$1:\n    $0"]]
  };
  Object.entries(snippets).forEach(([language,items])=>{
    m.languages.registerCompletionItemProvider(language,{
      triggerCharacters:["."],
      provideCompletionItems(model,position){
        if(!state.settings.codeAssist)return {suggestions:[]};
        const word=model.getWordUntilPosition(position);
        const range={startLineNumber:position.lineNumber,startColumn:word.startColumn,endLineNumber:position.lineNumber,endColumn:word.endColumn};
        return {suggestions:items.map((item,index)=>({label:item[0],kind:m.languages.CompletionItemKind.Snippet,detail:"Kerno · "+item[1],insertText:item[2],insertTextRules:m.languages.CompletionItemInsertTextRule.InsertAsSnippet,range,sortText:"0"+index}))};
      }
    });
  });
  monacoAssistRegistered=true;
}
function scheduleQuickDiagnostics(model){
  if(!window.monaco||!model)return;
  const previous=quickCheckTimers.get(model);if(previous)clearTimeout(previous);
  if(!state.settings.quickDiagnostics){
    window.monaco.editor.setModelMarkers(model,"kerno-quick-check",[]);
    updateQuickDiagnosticSummary(model,[]);return;
  }
  quickCheckTimers.set(model,setTimeout(()=>runQuickDiagnostics(model),280));
}
function updateQuickDiagnosticSummary(model,markers){
  const summary=$("#diagnosticSummary");
  if(!summary||!state.project||state.models[state.activeFile]!==model)return;
  const errors=markers.filter(item=>item.severity===window.monaco.MarkerSeverity.Error).length,warnings=markers.length-errors;
  summary.textContent=markers.length?editorText("count",{errors,warnings}):editorText("clean");
  summary.classList.toggle("has-issues",warnings>0);summary.classList.toggle("has-errors",errors>0);
}
function runQuickDiagnostics(model){
  if(!window.monaco||!model)return;
  if(!state.settings.quickDiagnostics){window.monaco.editor.setModelMarkers(model,"kerno-quick-check",[]);updateQuickDiagnosticSummary(model,[]);return;}
  const language=model.getLanguageId();
  const source=model.getValue();
  if(source.length>600000){window.monaco.editor.setModelMarkers(model,"kerno-quick-check",[]);const status=$("#diagnosticSummary");if(status&&state.models[state.activeFile]===model)status.textContent=editorText("paused");return;}
  if(language==="json"){
    const jsonMarkers=[];
    try{JSON.parse(source);}catch(error){
      const match=String(error&&error.message||"").match(/position\s+(\d+)/i);
      const offset=match?Math.max(0,Math.min(source.length,Number(match[1]))):0;
      let line=1,column=1;for(let i=0;i<offset;i++){if(source[i]==="\n"){line++;column=1;}else column++;}
      jsonMarkers.push({severity:window.monaco.MarkerSeverity.Error,message:editorText("jsonError",{message:String(error&&error.message||"Invalid JSON")}),source:"Kerno Diagnostics",startLineNumber:line,startColumn:column,endLineNumber:line,endColumn:column+1});
    }
    window.monaco.editor.setModelMarkers(model,"kerno-quick-check",jsonMarkers);updateQuickDiagnosticSummary(model,jsonMarkers);return;
  }
  if(!["c","cpp","python","kerno-asm","kerno-gas","kerno-linker"].includes(language)){window.monaco.editor.setModelMarkers(model,"kerno-quick-check",[]);updateQuickDiagnosticSummary(model,[]);return;}
  const markers=[],stack=[],pairs={"(":")","[":"]","{":"}"},reverse={")":"(","]":"[","}":"{"};
  const blockComments=["c","cpp","kerno-linker"].includes(language),slashComments=["c","cpp","kerno-linker","kerno-gas"].includes(language);
  const hashComments=["python","kerno-gas"].includes(language),semicolonComments=language==="kerno-asm";
  let index=0,line=1,column=1,blockComment=false,lineComment=false,quote=null,triple=false,escaped=false,quoteStart=null;
  const advance=()=>{if(source[index]==="\n"){index++;line++;column=1;}else{index++;column++;}};
  const add=(severity,message,startLine,startColumn)=>markers.push({severity,message,source:"Kerno Diagnostics",startLineNumber:startLine,startColumn:startColumn,endLineNumber:startLine,endColumn:startColumn+1});
  while(index<source.length&&markers.length<24){
    const ch=source[index],next=source[index+1];
    if(blockComment){if(ch==="*"&&next==="/"){advance();advance();blockComment=false;continue;}advance();continue;}
    if(lineComment){if(ch==="\n")lineComment=false;else{advance();continue;}}
    if(quote){
      if(escaped){escaped=false;advance();continue;}
      if(ch==="\\"){escaped=true;advance();continue;}
      if(triple&&source.startsWith(quote.repeat(3),index)){advance();advance();advance();quote=null;triple=false;quoteStart=null;continue;}
      if(!triple&&ch===quote){advance();quote=null;quoteStart=null;continue;}
      if(ch==="\n"&&!triple){add(window.monaco.MarkerSeverity.Warning,editorText("stringLine"),quoteStart.line,quoteStart.column);quote=null;quoteStart=null;escaped=false;advance();continue;}
      advance();continue;
    }
    if(ch==="\n"){advance();continue;}
    if(blockComments&&ch==="/"&&next==="*"){blockComment=true;advance();advance();continue;}
    if(slashComments&&ch==="/"&&next==="/"){lineComment=true;advance();advance();continue;}
    if(hashComments&&ch==="#"){lineComment=true;advance();continue;}
    if(semicolonComments&&ch===";"){lineComment=true;advance();continue;}
    if(ch==="\""||ch==="'"){quote=ch;quoteStart={line,column};if(language==="python"&&source.startsWith(ch.repeat(3),index)){triple=true;advance();advance();advance();}else advance();continue;}
    if(pairs[ch]){stack.push({token:ch,line,column});advance();continue;}
    if(reverse[ch]){
      const top=stack[stack.length-1];
      if(!top||top.token!==reverse[ch])add(window.monaco.MarkerSeverity.Error,top?editorText("unexpectedExpected",{token:ch,expected:pairs[top.token]}):editorText("unexpectedClose",{token:ch}),line,column);
      else stack.pop();
      advance();continue;
    }
    advance();
  }
  if(quote&&quoteStart)add(window.monaco.MarkerSeverity.Warning,editorText("stringOpen"),quoteStart.line,quoteStart.column);
  if(blockComment)add(window.monaco.MarkerSeverity.Warning,editorText("commentOpen"),line,column);
  stack.slice(-8).reverse().forEach(item=>markers.push({severity:window.monaco.MarkerSeverity.Warning,message:editorText("openingMissing",{token:item.token,expected:pairs[item.token]}),source:"Kerno Diagnostics",startLineNumber:item.line,startColumn:item.column,endLineNumber:item.line,endColumn:item.column+1}));
  const limited=markers.slice(0,24);window.monaco.editor.setModelMarkers(model,"kerno-quick-check",limited);updateQuickDiagnosticSummary(model,limited);
}
function defineThemes(m){m.editor.defineTheme("kerno-dark",{base:"vs-dark",inherit:true,rules:[{token:"comment",foreground:"778B9B",fontStyle:"italic"},{token:"keyword",foreground:"C5A4DF"},{token:"string",foreground:"A8D3B3"},{token:"number",foreground:"DDB77B"},{token:"type",foreground:"8CB9ED"},{token:"variable",foreground:"8DC8B2"}],colors:{"editor.background":"#0E141B","editor.foreground":"#E1E9F0","editorLineNumber.foreground":"#526476","editorLineNumber.activeForeground":"#C7D2DC","editor.lineHighlightBackground":"#17212A","editor.selectionBackground":"#3A586F88","editorCursor.foreground":"#A4D4BE","editorIndentGuide.background1":"#263440","editorIndentGuide.activeBackground1":"#557C6B","editorWidget.background":"#1C2833"}});m.editor.defineTheme("kerno-light",{base:"vs",inherit:true,rules:[{token:"comment",foreground:"788A96",fontStyle:"italic"},{token:"keyword",foreground:"8C50A8"},{token:"string",foreground:"357A51"},{token:"number",foreground:"9B641B"},{token:"type",foreground:"2767A5"}],colors:{"editor.background":"#FFFFFF","editor.foreground":"#263540","editorLineNumber.foreground":"#9BA8B2","editorLineNumber.activeForeground":"#526372","editor.lineHighlightBackground":"#F1F6F5","editorCursor.foreground":"#26795E"}});m.editor.defineTheme("kerno-mono",{base:"vs-dark",inherit:true,rules:[{token:"comment",foreground:"A0A0A0",fontStyle:"italic"},{token:"keyword",foreground:"FFFFFF",fontStyle:"bold"},{token:"string",foreground:"D8D8D8"},{token:"number",foreground:"BDBDBD"},{token:"type",foreground:"F0F0F0"},{token:"variable",foreground:"E0E0E0"}],colors:{"editor.background":"#050505","editor.foreground":"#F5F5F5","editorLineNumber.foreground":"#777777","editorLineNumber.activeForeground":"#FFFFFF","editor.lineHighlightBackground":"#171717","editor.selectionBackground":"#55555588","editorCursor.foreground":"#FFFFFF","editorIndentGuide.background1":"#333333","editorIndentGuide.activeBackground1":"#AAAAAA","editorWidget.background":"#111111"}});}
function monacoOptions(model){return {
  model,theme:state.settings.theme==="light"?"kerno-light":state.settings.theme==="mono"?"kerno-mono":"kerno-dark",automaticLayout:true,
  quickSuggestions:state.settings.codeAssist?{other:true,comments:false,strings:false}:false,
  suggestOnTriggerCharacters:!!state.settings.codeAssist,acceptSuggestionOnEnter:"on",snippetSuggestions:"inline",
  parameterHints:{enabled:!!state.settings.codeAssist},hover:{enabled:true},matchBrackets:"always",autoIndent:"full",formatOnPaste:true,formatOnType:true,autoClosingBrackets:"always",autoClosingQuotes:"always",autoSurround:"languageDefined",wordBasedSuggestions:"currentDocument",suggestSelection:"first",tabCompletion:"on",stickyScroll:{enabled:true},unicodeHighlight:{invisibleCharacters:true,ambiguousCharacters:false},
  fontFamily:(state.settings.editorFontFamily||"DM Mono")+", Consolas, monospace",
  fontSize:Number(state.settings.editorFontSize),lineHeight:Math.max(20,Math.round(Number(state.settings.editorFontSize)*1.65)),
  minimap:{enabled:!!state.settings.minimap},padding:{top:17,bottom:20},scrollBeyondLastLine:false,
  renderLineHighlight:"line",renderWhitespace:state.settings.renderWhitespace||"selection",
  cursorBlinking:"smooth",cursorStyle:state.settings.cursorStyle||"line",
  smoothScrolling:!!state.settings.smoothScrolling,tabSize:Number(state.settings.tabSize),
  wordWrap:state.settings.wordWrap,lineNumbers:state.settings.lineNumbers?"on":"off",
  glyphMargin:false,folding:true,bracketPairColorization:{enabled:!!state.settings.bracketPairColorization},
  guides:{indentation:true}
};}
async function loadMonacoEngine(){
  const cdn="https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/";
  await loadExternalScript(cdn+"vs/loader.js","monaco-loader",()=>typeof window.require==="function");
  window.MonacoEnvironment={getWorkerUrl:()=> "data:text/javascript;charset=utf-8,"+encodeURIComponent("self.MonacoEnvironment={baseUrl:'"+cdn+"'};importScripts('"+cdn+"vs/base/worker/workerMain.js');")};
  window.require.config({paths:{vs:cdn+"vs"}});
  return new Promise((resolve,reject)=>{
    const timer=window.setTimeout(()=>reject(new Error("Monaco editor modules timed out.")),30000);
    try{window.require(["vs/editor/editor.main"],()=>{window.clearTimeout(timer);if(window.monaco&&window.monaco.editor)resolve(window.monaco);else reject(new Error("Monaco editor API was not initialized."));},error=>{window.clearTimeout(timer);reject(error||new Error("Monaco editor modules could not be loaded."));});}
    catch(error){window.clearTimeout(timer);reject(error);}
  });
}
async function initMonaco(){
  if(!state.project||!state.activeFile)return;
  $("#editorLoading").classList.remove("hidden");$("#editorEngineFallback").classList.add("hidden");$("#editorStatus").textContent=editorText("loadingStatus");
  try{
    if(!monacoLoad)monacoLoad=loadMonacoEngine().catch(error=>{monacoLoad=null;throw error;});
    const m=await monacoLoad;
    if(!state.project||!state.activeFile)return;
    defineLanguages(m);defineThemes(m);registerEditorEnhancements(m);
    if(m.languages.json&&m.languages.json.jsonDefaults)m.languages.json.jsonDefaults.setDiagnosticsOptions({validate:true,allowComments:false,enableSchemaRequest:false,schemas:[]});
    const activeModel=ensureModel(state.activeFile);
    if(!state.editor){
      state.editor=m.editor.create($("#monacoPane"),monacoOptions(activeModel));
      state.editor.onDidChangeCursorPosition(e=>$("#cursorPosition").textContent="Ln "+e.position.lineNumber+", Col "+e.position.column);
      state.editor.onDidChangeModel(()=>{const model=state.editor&&state.editor.getModel();if(model)scheduleQuickDiagnostics(model);});
    }else if(activeModel&&state.editor.getModel()!==activeModel)state.editor.setModel(activeModel);
    $("#plainEditor").style.display="none";$("#editorEngineFallback").classList.add("hidden");
    if(!$("#splitPane").classList.contains("hidden"))openSplit();
    applyEditorSettings();$("#editorStatus").textContent=editorText("ready");
  }catch(error){
    $("#plainEditor").style.display=state.activeFile?"block":"none";
    if(state.activeFile)$("#plainEditor").value=state.project.files[state.activeFile];
    $("#editorEngineFallback").classList.toggle("hidden",!state.activeFile);$("#editorFallbackMessage").textContent=editorText("fallbackBody");
    $("#editorStatus").textContent=editorText("basicReady");
  }finally{$("#editorLoading").classList.add("hidden");}
}
function applyEditorSettings(){
  const options={
    fontFamily:(state.settings.editorFontFamily||"DM Mono")+", Consolas, monospace",
    fontSize:Number(state.settings.editorFontSize),
    lineHeight:Math.max(20,Math.round(Number(state.settings.editorFontSize)*1.65)),
    tabSize:Number(state.settings.tabSize),wordWrap:state.settings.wordWrap,
    lineNumbers:state.settings.lineNumbers?"on":"off",
    minimap:{enabled:!!state.settings.minimap},
    cursorStyle:state.settings.cursorStyle||"line",
    smoothScrolling:!!state.settings.smoothScrolling,
    renderWhitespace:state.settings.renderWhitespace||"selection",
    bracketPairColorization:{enabled:!!state.settings.bracketPairColorization},
    quickSuggestions:state.settings.codeAssist?{other:true,comments:false,strings:false}:false,
    suggestOnTriggerCharacters:!!state.settings.codeAssist,acceptSuggestionOnEnter:"on",snippetSuggestions:"inline",
    parameterHints:{enabled:!!state.settings.codeAssist},hover:{enabled:true},matchBrackets:"always",autoIndent:"full",formatOnPaste:true,formatOnType:true,autoClosingBrackets:"always",autoClosingQuotes:"always",autoSurround:"languageDefined",wordBasedSuggestions:"currentDocument",suggestSelection:"first",tabCompletion:"on",stickyScroll:{enabled:true},unicodeHighlight:{invisibleCharacters:true,ambiguousCharacters:false}
  };
  [state.editor,state.splitEditor].forEach(e=>{if(e)e.updateOptions(options);});
  if(window.monaco)window.monaco.editor.setTheme(state.settings.theme==="light"?"kerno-light":state.settings.theme==="mono"?"kerno-mono":"kerno-dark");
}
function openSplit(){if(!window.monaco||!state.editor)return;$("#splitPane").classList.remove("hidden");const paths=Object.keys(state.project.files);state.splitFile=state.splitFile&&state.project.files[state.splitFile]!==undefined?state.splitFile:(paths.find(x=>x!==state.activeFile)||state.activeFile);const sel=$("#splitFileSelect");sel.innerHTML="";paths.forEach(path=>{const o=document.createElement("option");o.value=path;o.textContent=path;o.selected=path===state.splitFile;sel.append(o);});if(!state.splitEditor)state.splitEditor=window.monaco.editor.create($("#splitMonacoPane"),monacoOptions(ensureModel(state.splitFile)));else state.splitEditor.setModel(ensureModel(state.splitFile));}
function toggleSplit(){if($("#splitPane").classList.contains("hidden"))openSplit();else $("#splitPane").classList.add("hidden");}
async function openProject(){state.isoArtifact=null;state.isoReport=null;ensureProjectFileOrder(state.project);show("app");$("#activeProjectName").textContent=state.project.name;$("#activeTargetChip").textContent=state.project.config.architecture+" · "+state.project.config.bootloader.toUpperCase();$("#plainEditor").style.display="none";state.activeFile=null;disposeEditors();state.tabs=[];state.activeFile=Object.keys(state.project.files).find(x=>/kernel\.(c|cpp)$/.test(x))||Object.keys(state.project.files)[0]||null;state.tabs=state.activeFile?[state.activeFile]:[];state.splitFile=Object.keys(state.project.files).find(x=>x!==state.activeFile)||state.activeFile;renderTree();renderTabs();renderEditor();renderMachine();renderBuild();renderMemory();initMonaco();await saveProject(true);}
async function loadProject(id){try{state.project=await get("projects",id);if(!state.project)throw Error("Project not found in browser storage.");const hidden=await get("meta","hiddenRecent");const ids=(hidden&&hidden.value||[]).filter(x=>x!==id);await put("meta",{key:"hiddenRecent",value:ids});await openProject();}catch(e){notify("Could not load project",e.message);}}
async function createSourceFile(){
  if(!state.project)return;
  const entered=await promptInApp("Masukkan nama berkas. Kosongkan untuk membuat berkas bernama untitled.","","Buat berkas baru");
  if(entered===null)return;
  const requested=String(entered).trim()||"untitled";
  const path=resolveSourcePath(requested);
  if(!path){notify("Nama berkas tidak valid","Gunakan nama relatif seperti kernel.cpp atau include/idt.h.","error");return;}
  const created=await createProjectFile(path,starterSourceContent(path));
  if(created)notify("Berkas berhasil dibuat",created+(created!==normalizePath(requested)?" · nama disesuaikan agar tidak duplikat":""));
}
function binaryPath(p){return /\.(iso|elf|bin|o|a|so|dll|exe|png|jpe?g|gif|webp|ico|pdf|mp3|mp4|woff2?|ttf)$/i.test(p);}
async function importZip(file){
  const Zip=await loadJSZip(),zip=await Zip.loadAsync(file);
  let n=0,skip=0,total=fileSize(state.project);
  const originalOrder=ensureProjectFileOrder(state.project).slice(),newPaths=[];
  const entries=[];zip.forEach((path,entry)=>{if(!entry.dir)entries.push([path,entry]);});
  for(const [raw,entry] of entries){
    const path=normalizePath(raw);
    if(!path||binaryPath(path)||path==="KernoProject.json"){skip++;continue;}
    const content=await entry.async("string"),size=new Blob([content]).size;
    if(size>FILE_LIMIT||total+size>PROJECT_LIMIT){skip++;continue;}
    if(state.project.files[path]===undefined)newPaths.push(path);
    total+=size;state.project.files[path]=content;n++;
  }
  let archiveOrder=[];
  const manifestFile=zip.file("KernoProject.json");
  if(manifestFile){
    try{
      const data=JSON.parse(await manifestFile.async("string"));
      if(data.config)state.project.config=Object.assign(state.project.config,data.config);
      if(Array.isArray(data.machines))state.project.machines=data.machines;
      if(data.activeMachineId)state.project.activeMachineId=data.activeMachineId;
      if(data.name)state.project.name=data.name;
      if(Array.isArray(data.fileOrder))archiveOrder=data.fileOrder.filter(path=>typeof path==="string");
    }catch(_){}
  }
  const newSet=new Set(newPaths),orderedAdditions=[];
  archiveOrder.forEach(path=>{if(newSet.has(path)&&!orderedAdditions.includes(path))orderedAdditions.push(path);});
  newPaths.forEach(path=>{if(!orderedAdditions.includes(path))orderedAdditions.push(path);});
  state.project.fileOrder=[...originalOrder.filter(path=>state.project.files[path]!==undefined),...orderedAdditions];
  ensureProjectFileOrder(state.project);
  return {n,skip};
}
async function importMany(list,strip){
  const files=Array.from(list||[]);let n=0,skip=0,total=fileSize(state.project);
  const root=files.length&&files.every(file=>file.webkitRelativePath)&&files.map(file=>file.webkitRelativePath.split("/")[0]).every(name=>name===files[0].webkitRelativePath.split("/")[0])?files[0].webkitRelativePath.split("/")[0]:"";
  const added=[];
  for(const file of files){
    try{
      if(/\.(zip|kerno)$/i.test(file.name)){
        const result=await importZip(file);n+=result.n;skip+=result.skip;continue;
      }
      let path=file.webkitRelativePath||file.name;
      if(strip&&root)path=path.split("/").slice(1).join("/");
      path=normalizePath(path);
      if(!path||binaryPath(path)||file.size>FILE_LIMIT||total+file.size>PROJECT_LIMIT){skip++;continue;}
      const existed=state.project.files[path]!==undefined;
      state.project.files[path]=await file.text();total+=file.size;n++;
      if(!existed)added.push(path);
    }catch(_){skip++;}
  }
  const order=ensureProjectFileOrder(state.project);
  added.forEach(path=>{if(!order.includes(path))order.push(path);});
  if(n){
    const next=Object.keys(state.project.files).find(path=>!state.tabs.includes(path));
    if(next)openFile(next);
    renderTree();renderTabs();await saveProject(true);
  }
  notify(n+" file(s) imported",skip?skip+" item(s) skipped due to type/path/size limits.":"Project updated.");
}
function exportFile(){if(!state.project||!state.activeFile)return;syncEditor();download(new Blob([state.project.files[state.activeFile]],{type:"text/plain;charset=utf-8"}),state.activeFile.split("/").pop());notify("Source file exported",state.activeFile);}
async function exportProject(){if(!state.project)return;syncEditor();const manifest={format:"kerno-project",version:2,id:state.project.id,name:state.project.name,config:state.project.config,machines:state.project.machines||[],activeMachineId:state.project.activeMachineId||null,fileOrder:ensureProjectFileOrder(state.project),files:state.project.files,createdAt:state.project.createdAt,exportedAt:new Date().toISOString()};let Zip;try{Zip=await loadJSZip();}catch(_){download(new Blob([JSON.stringify(manifest,null,2)],{type:"application/json"}),safeName(state.project.name)+".kerno-project.json");notify("ZIP library unavailable","A JSON project manifest was exported instead.");return;}const z=new Zip();Object.entries(state.project.files).forEach(([p,v])=>z.file(p,v));z.file("KernoProject.json",JSON.stringify(manifest,null,2));download(await z.generateAsync({type:"blob",compression:"DEFLATE"}),safeName(state.project.name)+".kerno.zip");notify("Project archive exported",Object.keys(state.project.files).length+" files included.");}
function cleanProjectFiles(files){const out={};let size=0;Object.entries(files).forEach(([raw,text])=>{const p=normalizePath(raw);if(!p||binaryPath(p)||typeof text!=="string")return;const n=new Blob([text]).size;if(n>FILE_LIMIT||size+n>PROJECT_LIMIT)return;size+=n;out[p]=text;});return out;}
async function renderSettings(category){
  state.category=category;
  $$(".settings-nav-item").forEach(button=>button.classList.toggle("active",button.dataset.category===category));
  const titleKeys={architecture:"osArchitecture",boot:"bootSettings",diagnostics:"diagnostics",accessibility:"accessibility",shortcuts:"shortcuts"};
  $("#settingsTitle").textContent=tr(titleKeys[category]||category);
  $("#settingsEyebrow").textContent=(category==="osArchitecture"?(activeLocale()==="id"?"OS & ARSITEKTUR":"OS & ARCHITECTURE"):category).replace(/-/g," ").toUpperCase();
  const descriptions={
    general:"Workspace lifecycle, project defaults and save behavior.",
    appearance:"Typography, theme, accent, density and interface scaling.",
    language:"Choose the language used by Kerno's interface.",
    editor:"Monaco behavior, code presentation and editing ergonomics.",
    architecture:"Set the default target for new OS projects and the active workspace target.",
    memory:"Plan guest RAM, kernel reservations, page granularity and linker placement.",
    emulator:"Configure QEMU machine, display, processor, network and runtime behavior.",
    toolchain:"Select native compiler, assembler, linker and image packaging executables.",
    storage:"Inspect browser-local storage and manage project backups.",
    advanced:"Pair the local execution service and review its security boundary.",
    boot:"Configure firmware, GRUB menu behavior and kernel command-line defaults.",
    diagnostics:"Control compiler diagnostics, kernel logging and serial output.",
    accessibility:"Make the interface more readable and reduce visual motion.",
    shortcuts:"Keyboard commands available throughout Kernel Studio."
  };
  const descriptionsId={general:"Atur siklus workspace, default proyek, dan perilaku penyimpanan.",appearance:"Atur tipografi, tema, warna aksen, kepadatan, dan skala antarmuka.",language:"Pilih bahasa yang digunakan pada antarmuka Kerno.",editor:"Atur perilaku Monaco, tampilan kode, dan kenyamanan penyuntingan.",architecture:"Tentukan target default proyek OS baru dan target workspace aktif.",memory:"Rencanakan RAM guest, reservasi kernel, ukuran halaman, dan penempatan linker.",emulator:"Atur mesin QEMU, tampilan, prosesor, jaringan, dan perilaku runtime.",toolchain:"Pilih compiler, assembler, linker, dan executable pengemasan image native.",storage:"Periksa penyimpanan lokal browser dan kelola cadangan proyek.",advanced:"Pasangkan layanan eksekusi lokal dan tinjau batas keamanannya.",boot:"Atur firmware, perilaku menu GRUB, dan argumen command-line kernel.",diagnostics:"Atur diagnostik compiler, log kernel, dan keluaran serial.",accessibility:"Tingkatkan keterbacaan antarmuka dan kurangi gerakan visual.",shortcuts:"Pintasan keyboard yang tersedia di Kernel Studio."};
  $("#settingsDescription").textContent=activeLocale()==="id"?(descriptionsId[category]||"Konfigurasikan lingkungan pengembangan Kerno."):descriptions[category]||"Configure the Kerno development environment.";
  const host=$("#settingsFields");
  const s=state.settings;
  const esc=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const option=(key,value,label)=>'<option value="'+esc(value)+'" '+(String(s[key])===String(value)?"selected":"")+'>'+esc(label)+'</option>';
  const select=(key,items)=>'<select data-setting="'+key+'">'+items.map(item=>option(key,item[0],item[1])).join("")+'</select>';
  const input=(key,type,min,max,step,placeholder)=>'<input data-setting="'+key+'" type="'+type+'" value="'+esc(s[key])+'" '+(min!==undefined?'min="'+min+'"':"")+' '+(max!==undefined?'max="'+max+'"':"")+' '+(step!==undefined?'step="'+step+'"':"")+' '+(placeholder?'placeholder="'+esc(placeholder)+'"':"")+'/>';
  const check=key=>'<input data-setting="'+key+'" type="checkbox" '+(s[key]?"checked":"")+'/>';
  const row=(label,description,control)=>'<div class="setting-row"><div class="setting-copy"><strong>'+label+'</strong><small>'+description+'</small></div><div class="setting-control">'+control+'</div></div>';
  const group=(title,content,subtitle="")=>'<section class="settings-group"><div class="settings-group-heading"><h3>'+title+'</h3>'+(subtitle?'<p>'+subtitle+'</p>':"")+'</div>'+content+'</section>';
  const note=(text)=>'<p class="setting-note">'+text+'</p>';
  const action=(id,label)=>'<button class="tool-button" id="'+id+'">'+label+'</button>';
  const activeOrDefault=(active,defaultKey)=>state.project?active:defaultKey;
  const archItems=[["x86_64","x86_64 · 64-bit PC"],["i686","i686 · 32-bit x86"],["aarch64","AArch64 · ARM 64-bit"],["riscv64","RISC-V 64-bit"]];
  const firmwareItems=[["bios","BIOS / legacy"],["uefi","UEFI"]];
  const bootItems=[["grub","GRUB / Multiboot2"],["uefi-app","UEFI application"],["custom","Custom boot stage"]];
  const selectedArchitecture=state.project?(state.settings.projectArchitecture||state.project.config.architecture):state.settings.defaultArchitecture;
  const qemuMachines=["aarch64","riscv64"].includes(selectedArchitecture)
    ?[["virt","virt · generic ARM/RISC-V"]]
    :[["q35","q35 · modern PC"],["pc","pc · legacy PC"]];
  const displayItems=[["std","Standard VGA"],["virtio","Virtio GPU"],["none","Headless / serial only"]];
  const accelerationItems=[["auto","Automatic"],["kvm","KVM · Linux"],["whpx","WHPX · Windows"],["tcg","TCG · software"]];
  const languageItems=[["auto",activeLocale()==="id"?"Deteksi otomatis":"Detect automatically"],["id","Bahasa Indonesia"],["en","English"]];
  let html="";

  if(category==="general"){
    html=group("Workspace behavior",
      row("Automatic save","Save source changes after the selected idle delay.",check("autosave"))+
      row("Save delay","Debounce interval before writing changes to IndexedDB.",input("autoSaveDelayMs","number",250,5000,50))+
      row("Confirm destructive actions","Ask before deleting projects or clearing local data.",check("confirmDestructive"))+
      row("Startup screen","Choose what opens after Kerno starts.",select("startScreen",[["welcome","Project Hub"],["lastProject","Resume most recent project"]]))+
      row("Default project template","Used when opening the New Project wizard.",select("defaultTemplate",[["kernel-text","Bare-metal text kernel"],["kernel-framebuffer","Framebuffer kernel"],["kernel-minimal","Minimal kernel foundation"]]))
    ,"These defaults apply to new workspaces. Existing project files are never silently replaced.");
    html+=group("Project limits",
      row("Maximum source size","The local execution bridge accepts up to 20 MiB of text source per project.",'<strong class="setting-value">20 MiB</strong>')+
      row("Per-file limit","Large binary artifacts are kept out of the source editor.",'<strong class="setting-value">2 MiB</strong>')+
      row("Storage engine","Projects and settings remain in this browser profile.",'<strong class="setting-value">IndexedDB</strong>')
    );
  }

  if(category==="appearance"){
    html=group("Interface appearance",
      row("Color theme","Applied across the Project Hub, settings, workspace and source editor.",select("theme",[["dark","Dark"],["light","Light"],["mono","Black & white · monochrome"]]))+
      row("Accent color","Used for selection, focus and active controls.",select("accent",[["sage","Sage green"],["cyan","Cyan"],["blue","Blue"],["amber","Amber"]]))+
      row("Interface density","Controls vertical spacing in panels and settings.",select("density",[["compact","Compact"],["balanced","Balanced"],["comfortable","Comfortable"]]))+
      row("Interface scale","Increase text and controls together.",select("uiScale",[["90","90%"],["100","100%"],["110","110%"],["120","120%"]]))+
      row("Animation profile","Choose how much visual motion Kerno uses.",select("motionLevel",[["enhanced","Enhanced · polished visuals"],["standard","Standard · balanced"],["minimal","Minimal · subtle only"],["off","Off · no animation"]]))+
      row("Force reduced motion","Accessibility override for motion-sensitive users.",check("reduceMotion"))
    );
  }

  if(category==="language"){
    html=group("Global language",
      row("Interface language","Pilih Bahasa Indonesia atau English untuk antarmuka Project Hub dan Kerno Academy.",select("locale",languageItems))+
      row("Source languages","Syntax highlighting and editor support.",'<strong class="setting-value">C · C++ · Assembly · Python</strong>')+
      row("Native kernel build","Python is editor-supported for scripts and tools, but is not compiled into the current freestanding kernel target.",'<strong class="setting-value">C / C++ / Assembly</strong>')
    , "Project Hub dan Kerno Academy tersedia dalam Bahasa Indonesia dan English. Source code, identifier teknis, serta keluaran compiler dipertahankan dalam bahasa aslinya.");
  }

  if(category==="editor"){
    html=group("Typography and layout",
      row("Editor font family","Choose an installed monospaced font.",select("editorFontFamily",[["DM Mono","DM Mono"],["Cascadia Code","Cascadia Code"],["Consolas","Consolas"],["Courier New","Courier New"]]))+
      row("Editor font size","Changes the source editor and split editor.",input("editorFontSize","number",10,24,1))+
      row("Tab width","Spaces inserted by the Tab key.",select("tabSize",[[2,"2 spaces"],[4,"4 spaces"],[8,"8 spaces"]]))+
      row("Word wrap","Wrap long source lines without changing file content.",select("wordWrap",[["off","Off"],["on","On"]]))+
      row("Line numbers","Show line numbers in the source editor.",check("lineNumbers"))+
      row("Minimap","Show a compact overview of the open source file.",check("minimap"))
    );
    html+=group("Editing behavior",
      row("Cursor style","Choose the insertion cursor shape.",select("cursorStyle",[["line","Line"],["block","Block"],["underline","Underline"]]))+
      row("Smooth scrolling","Interpolate scrolling in the source editor.",check("smoothScrolling"))+
      row("Bracket pair colors","Colorize matching bracket pairs.",check("bracketPairColorization"))+
      row("Whitespace marks","Control when spaces and tabs are visible.",select("renderWhitespace",[["none","Hidden"],["selection","On selection"],["boundary","At boundaries"],["all","Always"]]))
    );
    html+=group("Code intelligence and feedback",
      row("Live structural diagnostics","Highlight unmatched brackets and unfinished strings while typing.",check("quickDiagnostics"))+
      row("Language snippets and completion","Contextual suggestions for C, C++, Python and Assembly.",check("codeAssist")),
      "Lightweight editor assistance is local. Native compiler diagnostics remain the source of truth for build errors."
    );
  }

  if(category==="architecture"){
    html=group(state.project?"Current project target":"Default OS target",
      row("CPU architecture","Architecture selected for this project.",select(activeOrDefault("projectArchitecture","defaultArchitecture"),archItems))+
      row("Firmware","Boot firmware for the target machine.",select(activeOrDefault("projectFirmware","defaultFirmware"),firmwareItems))+
      row("Bootloader","Boot protocol and handoff layer.",select(activeOrDefault("projectBootloader","defaultBootloader"),bootItems))+
      row("Kernel language","Primary freestanding kernel implementation language.",select(activeOrDefault("projectKernelLanguage","defaultKernelLanguage"),[["cpp","C++"],["c","C"]]))+
      row("Optimization profile","Native compiler optimization level.",select(activeOrDefault("projectOptimization","optimization"),[["debug","Debug · -O0"],["size","Size · -Os"],["speed","Speed · -O2"]]))
    , state.project?"Applies only to the open project. New-project defaults remain unchanged.":"Used as the initial target when creating a new workspace.");
    if(state.project){
      html+=group("New project defaults",
        row("Default architecture","Used the next time you create a project.",select("defaultArchitecture",archItems))+
        row("Default firmware","Initial firmware selection for new projects.",select("defaultFirmware",firmwareItems))+
        row("Default bootloader","Initial bootloader selection for new projects.",select("defaultBootloader",bootItems))
      );
    }
    html+=note("Changing a project's architecture, firmware or bootloader updates target metadata. The boot entry, compiler ABI and linker layout must also match; Kerno does not silently rewrite custom kernel code. Native ISO generation is currently gated to x86_64 + BIOS + GRUB / Multiboot2. Other architecture choices remain editable scaffolds.");
  }

  if(category==="memory"){
    const ramKey=activeOrDefault("projectGuestMemoryMiB","guestMemoryMiB");
    const heapKey=activeOrDefault("projectHeapReserveMiB","heapReserveMiB");
    const stackKey=activeOrDefault("projectStackReserveKiB","stackReserveKiB");
    const pageKey=activeOrDefault("projectPageSize","pageSize");
    const baseKey=activeOrDefault("projectKernelBase","kernelBase");
    html=group(state.project?"Current project memory plan":"Default memory plan",
      row("Guest RAM (MiB)","Memory assigned to the QEMU guest, not physical host memory.",input(ramKey,"number",64,32768,64))+
      row("Kernel heap budget (MiB)","Planning budget for future dynamic allocation.",input(heapKey,"number",1,8192,1))+
      row("Initial stack budget (KiB)","Budget for early boot stacks.",input(stackKey,"number",64,1048576,64))+
      row("Page size target","Target granularity for paging configuration.",select(pageKey,[["4KiB","4 KiB"],["2MiB","2 MiB"],["1GiB","1 GiB"]]))+
      row("Kernel link base","Hexadecimal physical/virtual link base.",input(baseKey,"text",undefined,undefined,undefined,"0x00100000"))
    );
    html+=group("Reservation estimate",
      '<div class="memory-meter"><span id="memoryMeterFill"></span></div><div class="memory-readout"><span id="memoryReservedLabel"></span><span id="memoryAvailableLabel"></span></div>'+
      note("This is a configuration estimate only. It does not allocate host RAM. The generated physical-frame allocator currently manages a capped identity-mapped region; it is separate from the guest RAM slider.")+
      '<div class="inline-actions">'+action("estimateHostMemoryButton","Estimate host capacity")+'<span class="setting-note" id="hostMemoryEstimate">Not checked</span></div>'
    );
  }

  if(category==="emulator"){
    const key=(active,def)=>state.project?active:def;
    html=group(state.project?"Current project QEMU profile":"Default QEMU profile",
      row("QEMU executable","Native QEMU binary resolved by the local service.",input(key("projectQemuBinary","qemuBinary"),"text"))+
      row("Machine model","Virtual motherboard or platform.",select(key("projectQemuMachine","qemuMachine"),qemuMachines))+
      row("CPU model","Virtual CPU feature model.",select(key("projectQemuCpuModel","qemuCpuModel"),[["max","max · expose supported features"],["qemu64","qemu64 · compatibility"],["Nehalem","Nehalem · legacy x86-64"]]))+
      row("Display adapter","Guest display device.",select(key("projectQemuDisplay","qemuDisplay"),displayItems))+
      row("Virtual CPUs","Number of guest processor cores.",input(key("projectQemuVcpus","qemuVcpus"),"number",1,32,1))+
      row("VNC port","Loopback VNC display port.",input(key("projectQemuVncPort","qemuVncPort"),"number",5900,5999,1))+
      row("Acceleration","Host acceleration backend.",select(key("projectQemuAcceleration","qemuAcceleration"),accelerationItems))+
      row("Network adapter","Network exposure for the guest.",select(key("projectQemuNetwork","qemuNetwork"),[["none","Disabled"],["user","User-mode NAT"]]))
    , "QEMU starts only from the local Kerno service. The browser does not execute emulator binaries.");
    if(state.project)html+=note("Default QEMU preferences for future projects remain in the OS & Architecture and project defaults settings.");
  }

  if(category==="toolchain"){
    html=group("Native toolchain executables",
      row("NASM assembler","Assembler used for x86 assembly entry files.",input("assembler","text"))+
      row("C++ cross compiler","Compiler target must report x86_64-elf.",input("crossCompiler","text"))+
      row("C cross compiler","Separate C compiler for .c translation units.",input("cCompiler","text"))+
      row("Linker","Target ELF linker.",input("linker","text"))+
      row("GRUB ISO builder","Usually grub-mkrescue.",input("isoBuilder","text"))+
      row("objcopy","Optional ELF conversion and inspection tool.",input("objcopy","text"))+
      row("readelf","ELF metadata inspection utility.",input("readelf","text"))
    );
    html+=group("Tool availability",'<div class="inline-actions">'+action("checkToolchainButton","Scan local toolchain")+'<span class="setting-note" id="toolchainResult">Not checked</span></div>');
    html+=group("Host PC & Command Prompt",
      '<div class="inline-actions">'+action("scanHostPcButton","Scan this PC")+
      action("copyCmdChecksButton","Copy CMD checks")+
      '<span class="setting-note" id="hostDiagnosticsStatus">Not scanned</span></div>'+
      '<div id="hostDiagnosticsResult" class="host-diagnostics-panel"><p>Connect Kerno Local Service to inspect this computer safely.</p></div>'+
      '<pre class="host-command-preview">where python\npython --version\nwhere nasm\nnasm --version\nwhere x86_64-elf-gcc\nwhere x86_64-elf-g++\nwhere x86_64-elf-ld\nwhere grub-mkrescue\nwhere xorriso\nwhere qemu-system-x86_64</pre>'
    ,"Read-only diagnostics. Kerno checks system metadata and PATH-resolved tools; it does not run arbitrary Command Prompt commands or install software.");
    html+=note("The local service resolves executable names through PATH. Arbitrary shell command strings are not accepted.");
  }

  if(category==="boot"){
    const timeoutKey=state.project?"projectGrubTimeout":"grubTimeout";
    const defaultKey=state.project?"projectGrubDefault":"grubDefault";
    const cmdKey=state.project?"projectKernelCommandLine":"kernelCommandLine";
    html=group(state.project?"Current project boot profile":"Default boot profile",
      row("GRUB menu timeout","Seconds before the default menu entry starts.",input(timeoutKey,"number",0,30,1))+
      row("Default GRUB entry","Zero-based menu entry index.",input(defaultKey,"number",0,20,1))+
      row("Kernel command line","Plain arguments appended to the Multiboot2 kernel entry.",input(cmdKey,"text",undefined,undefined,undefined,"loglevel=info"))
    );
    html+=group("Firmware and boot support",
      row("Firmware default","New projects use this firmware selection.",select("defaultFirmware",firmwareItems))+
      row("Bootloader default","New projects use this bootloader selection.",select("defaultBootloader",bootItems))
    );
    html+=note("Boot settings update the generated GRUB menu when the current project uses GRUB. Custom boot stages and UEFI application handoff need their own boot configuration.");
  }

  if(category==="diagnostics"){
    html=group("Kernel diagnostics",
      row("Kernel log level","Default verbosity for the generated kernel configuration.",select("kernelLogLevel",[["quiet","Quiet"],["error","Error"],["warn","Warning"],["info","Information"],["debug","Debug"]]))+
      row("Serial backend","Configure whether the QEMU serial output is captured.",select("serialBackend",[["file","Capture to serial.log"],["null","Disable serial capture"]]))+
      row("Retain build logs","Keep build and emulator logs in the local service data folder.",check("retainBuildLogs"))
    );
    html+=group("Compiler diagnostics",
      row("Debug symbols","Include debug information in native object files.",check("debugSymbols"))+
      row("Warnings as errors","Treat compiler warnings as build errors.",check("warningsAsErrors"))
    );
    html+=note("Compiler diagnostics are applied by the local native builder. Kernel runtime log verbosity is a project configuration value; it does not automatically implement a full logging subsystem.");
  }

  if(category==="storage"){
    html=group("Browser-local storage",
      '<div class="setting-row"><div class="setting-copy"><strong>Storage engine</strong><small>Project source is stored in this browser profile.</small></div><div class="setting-control"><strong class="setting-value">IndexedDB</strong></div></div>'+
      '<div class="setting-row"><div class="setting-copy"><strong>Saved projects</strong><small>Local Kerno workspace count.</small></div><div class="setting-control"><strong class="setting-value" id="storedProjectCount">—</strong></div></div>'+
      '<div class="setting-row"><div class="setting-copy"><strong>Storage estimate</strong><small>Browser-provided quota and usage.</small></div><div class="setting-control"><strong class="setting-value" id="browserStorageEstimate">Checking…</strong></div></div>'
    );
    html+=group("Backup and maintenance",
      '<div class="inline-actions">'+action("exportAllProjectsButton","Export all projects")+'<button class="tool-button danger-button" id="clearProjectsButton">Delete all local projects</button></div>'+
      note("Export a backup before deleting browser-local project data. This action does not delete files exported to your computer.")
    );
  }

  if(category==="advanced"){
    html=group("Local execution bridge",
      row("Service endpoint","Loopback URL for Kerno Local Service API.",input("localServiceUrl","url"))+
      row("Pairing token","Token printed when the local service starts. Stored in this browser's settings.",input("localServiceToken","password"))
    );
    html+=group("Connection status",
      '<div class="inline-actions">'+action("testLocalServiceButton","Test local service")+'<span class="setting-note" id="localServiceResult">Not connected</span></div>'
    );
    html+=group("Execution and security boundary",
      note("Kerno sends a structured project manifest to a loopback-only service. The service validates relative paths, applies per-file and project limits, avoids shell execution, serializes builds with a build lock, and controls QEMU process lifetime.")+
      note("The pairing token is a local capability credential. Do not paste it into source files, commit it to Git, or share it in screenshots.")
    );
  }

  if(category==="accessibility"){
    html=group("Readable interface",
      row("Interface scale","Use a larger global scale for labels, navigation and controls.",select("uiScale",[["90","90%"],["100","100%"],["110","110%"],["120","120%"]]))+
      row("Force reduced motion","Override the selected animation profile for accessibility.",check("reduceMotion"))+
      row("High contrast focus","Increase the visibility of keyboard focus indicators.",check("highContrastFocus"))
    );
    html+=note("Use the browser zoom alongside these controls when a larger viewport scale is needed.");
  }

  if(category==="shortcuts"){
    const shortcuts=[
      ["Save project","Ctrl / Cmd + S"],["Close active editor file","Ctrl / Cmd + W"],
      ["Create source file","Ctrl / Cmd + N"],["Quick open source file","Ctrl / Cmd + P"],
      ["Next / previous editor tab","Ctrl / Cmd + Tab / Shift + Tab"],
      ["Open project or import files","Ctrl / Cmd + O"],
      ["Export current source","Ctrl / Cmd + Shift + E"],["Export project archive","Ctrl / Cmd + Shift + S"],
      ["Build project","Ctrl / Cmd + B"],["Open Settings","Ctrl / Cmd + ,"],
      ["Switch source / machine / build","Ctrl / Cmd + 1 / 2 / 3"]
    ];
    html=group("Keyboard shortcuts",shortcuts.map(item=>'<div class="shortcut-row"><span>'+item[0]+'</span><kbd>'+item[1]+'</kbd></div>').join(""));
    html+=note("Shortcut actions are handled by the Kerno workspace while the browser page is focused.");
  }

  if(activeLocale()==="id"){
    const dictionary={
      "Workspace behavior":"Perilaku workspace","Automatic save":"Simpan otomatis","Save delay":"Jeda penyimpanan",
      "Confirm destructive actions":"Konfirmasi tindakan destruktif","Startup screen":"Tampilan awal",
      "Default project template":"Template proyek default","Project limits":"Batas proyek",
      "Maximum source size":"Ukuran maksimum source","Per-file limit":"Batas per file",
      "Storage engine":"Mesin penyimpanan","Interface appearance":"Tampilan antarmuka",
      "Color theme":"Tema warna","Accent color":"Warna aksen","Interface density":"Kepadatan antarmuka",
      "Interface scale":"Skala antarmuka","Reduce motion":"Kurangi animasi","Animation profile":"Profil animasi","Choose how much visual motion Kerno uses.":"Pilih intensitas gerakan visual Kerno.","Force reduced motion":"Paksa minim gerakan","Accessibility override for motion-sensitive users.":"Pengaturan aksesibilitas untuk mengurangi gerakan.","Enhanced · polished visuals":"Ditingkatkan · visual halus","Standard · balanced":"Standar · seimbang","Minimal · subtle only":"Minimal · sangat ringan","Off · no animation":"Mati · tanpa animasi",
      "Global language":"Bahasa global","Editor preferences":"Preferensi editor",
      "Typography and layout":"Tipografi dan tata letak","Editing behavior":"Perilaku penyuntingan",
      "Editor font family":"Keluarga font editor","Editor font size":"Ukuran font editor",
      "Tab width":"Lebar tab","Word wrap":"Pembungkusan baris","Line numbers":"Nomor baris",
      "Minimap":"Minimap","Cursor style":"Gaya kursor","Smooth scrolling":"Pengguliran halus",
      "Bracket pair colors":"Warna pasangan kurung","Whitespace marks":"Penanda whitespace","Code intelligence and feedback":"Bantuan kode dan umpan balik","Live structural diagnostics":"Diagnostik struktur langsung","Highlight unmatched brackets and unfinished strings while typing.":"Tandai kurung yang tidak cocok dan string yang belum selesai saat mengetik.","Language snippets and completion":"Snippet dan pelengkapan kode","Contextual suggestions for C, C++, Python and Assembly.":"Saran kontekstual untuk C, C++, Python, dan Assembly.","Lightweight editor assistance is local. Native compiler diagnostics remain the source of truth for build errors.":"Bantuan editor berjalan lokal. Diagnostik compiler native tetap menjadi acuan untuk kesalahan build.","Source languages":"Bahasa source","Syntax highlighting and editor support.":"Dukungan editor dan pewarnaan sintaks.","Native kernel build":"Build kernel native","Python is editor-supported for scripts and tools, but is not compiled into the current freestanding kernel target.":"Python didukung editor untuk skrip dan tool, tetapi tidak dikompilasi menjadi kernel freestanding pada target saat ini.",
      "Current project target":"Target proyek aktif","Default OS target":"Target OS default",
      "CPU architecture":"Arsitektur CPU","Architecture selected for this project.":"Arsitektur CPU proyek ini.",
      "Firmware":"Firmware","Bootloader":"Bootloader","Kernel language":"Bahasa kernel",
      "Optimization profile":"Profil optimisasi","New project defaults":"Default proyek baru",
      "Default architecture":"Arsitektur default","Default firmware":"Firmware default",
      "Default bootloader":"Bootloader default","Guest RAM (MiB)":"RAM guest (MiB)",
      "Kernel heap budget (MiB)":"Anggaran heap kernel (MiB)",
      "Initial stack budget (KiB)":"Anggaran stack awal (KiB)",
      "Page size target":"Target ukuran halaman","Kernel link base":"Alamat dasar linker kernel",
      "Reservation estimate":"Estimasi reservasi","QEMU profile":"Profil QEMU",
      "Machine model":"Model mesin","CPU model":"Model CPU","Display adapter":"Adaptor tampilan",
      "Virtual CPUs":"CPU virtual","VNC port":"Port VNC","Acceleration":"Akselerasi",
      "Network adapter":"Adaptor jaringan","Native toolchain executables":"Executable toolchain native",
      "NASM assembler":"Assembler NASM","C++ cross compiler":"Cross compiler C++",
      "C cross compiler":"Cross compiler C","Linker":"Linker","GRUB ISO builder":"Pembuat ISO GRUB",
      "Tool availability":"Ketersediaan tool","Scan local toolchain":"Pindai toolchain lokal",
      "Boot profile":"Profil boot","GRUB menu timeout":"Waktu tunggu menu GRUB",
      "Default GRUB entry":"Entri GRUB default","Kernel command line":"Baris perintah kernel",
      "Kernel diagnostics":"Diagnostik kernel","Compiler diagnostics":"Diagnostik compiler",
      "Kernel log level":"Level log kernel","Serial backend":"Backend serial",
      "Retain build logs":"Simpan log build","Debug symbols":"Simbol debug",
      "Warnings as errors":"Peringatan sebagai error","Browser-local storage":"Penyimpanan lokal browser",
      "Backup and maintenance":"Cadangan dan pemeliharaan","Export all projects":"Ekspor semua proyek",
      "Delete all local projects":"Hapus semua proyek lokal","Local execution bridge":"Jembatan eksekusi lokal",
      "Service endpoint":"Endpoint layanan","Pairing token":"Token pairing",
      "Test local service":"Uji layanan lokal","Readable interface":"Antarmuka yang mudah dibaca",
      "High contrast focus":"Fokus kontras tinggi","Keyboard shortcuts":"Pintasan keyboard","Force reduced motion":"Paksa minim gerakan","Override the selected animation profile for accessibility.":"Abaikan profil animasi terpilih untuk aksesibilitas.",
      "Keyboard Shortcuts":"Pintasan Keyboard","Open source project or import files":"Buka proyek atau impor file",
      "Apply settings":"Terapkan pengaturan","Dark":"Gelap","Light":"Terang",
      "Automatic":"Otomatis","Disabled":"Dinonaktifkan","Headless / serial only":"Headless / serial saja",
      "Check host capacity":"Periksa kapasitas host","Estimate host capacity":"Estimasi kapasitas host",
      "Source code and compiler output are not translated.":"Kode sumber dan output compiler tidak diterjemahkan."
    };
    Object.assign(dictionary,{
      "The local execution bridge accepts up to 20 MiB of text source per project.":"Jembatan eksekusi lokal menerima source teks hingga 20 MiB per proyek.",
      "Large binary artifacts are kept out of the source editor.":"Artefak biner berukuran besar tidak dimasukkan ke editor source.",
      "Projects and settings remain in this browser profile.":"Proyek dan pengaturan disimpan di profil browser ini.",
      "Applied across the Project Hub, settings, workspace and source editor.":"Diterapkan pada Project Hub, pengaturan, workspace, dan editor source.",
      "Used for selection, focus and active controls.":"Digunakan untuk seleksi, fokus, dan kontrol aktif.",
      "Controls vertical spacing in panels and settings.":"Mengatur jarak vertikal pada panel dan pengaturan.",
      "Increase text and controls together.":"Perbesar teks dan kontrol secara bersamaan.",
      "Pilih Bahasa Indonesia atau English untuk antarmuka Project Hub dan Kerno Academy.":"Pilih Bahasa Indonesia atau English untuk antarmuka Project Hub dan Kerno Academy.",
      "Syntax highlighting and editor support.":"Pewarnaan sintaks dan dukungan editor.",
      "Python is editor-supported for scripts and tools, but is not compiled into the current freestanding kernel target.":"Python didukung editor untuk skrip dan tool, tetapi tidak dikompilasi ke target kernel freestanding saat ini.",
      "Project Hub dan Kerno Academy tersedia dalam Bahasa Indonesia dan English. Source code, identifier teknis, serta keluaran compiler dipertahankan dalam bahasa aslinya.":"Project Hub dan Kerno Academy tersedia dalam Bahasa Indonesia dan English. Source code, identifier teknis, dan keluaran compiler tetap menggunakan bahasa aslinya.",
      "Choose an installed monospaced font.":"Pilih font monospace yang terpasang.",
      "Changes the source editor and split editor.":"Mengubah tampilan editor source dan editor terpisah.",
      "Spaces inserted by the Tab key.":"Jumlah spasi yang dimasukkan oleh tombol Tab.",
      "Wrap long source lines without changing file content.":"Bungkus baris source yang panjang tanpa mengubah isi file.",
      "Show line numbers in the source editor.":"Tampilkan nomor baris pada editor source.",
      "Show a compact overview of the open source file.":"Tampilkan ringkasan visual file source yang terbuka.",
      "Choose the insertion cursor shape.":"Pilih bentuk kursor pengetikan.",
      "Interpolate scrolling in the source editor.":"Haluskan pengguliran pada editor source.",
      "Colorize matching bracket pairs.":"Beri warna pada pasangan kurung yang cocok.",
      "Control when spaces and tabs are visible.":"Atur kapan spasi dan tab ditampilkan.",
      "Highlight unmatched brackets and unfinished strings while typing.":"Tandai pasangan kurung yang tidak cocok dan string yang belum ditutup saat mengetik.",
      "Contextual suggestions for C, C++, Python and Assembly.":"Saran kontekstual untuk C, C++, Python, dan Assembly.",
      "Lightweight editor assistance is local. Native compiler diagnostics remain the source of truth for build errors.":"Bantuan editor ringan berjalan secara lokal. Diagnostik compiler native tetap menjadi acuan utama untuk kesalahan build.",
      "Architecture selected for this project.":"Arsitektur yang dipilih untuk proyek ini.",
      "Boot firmware for the target machine.":"Firmware boot untuk mesin target.",
      "Boot protocol and handoff layer.":"Protokol boot dan lapisan handoff.",
      "Primary freestanding kernel implementation language.":"Bahasa utama untuk implementasi kernel freestanding.",
      "Native compiler optimization level.":"Tingkat optimisasi compiler native.",
      "Applies only to the open project. New-project defaults remain unchanged.":"Hanya berlaku untuk proyek yang sedang dibuka. Default proyek baru tidak berubah.",
      "Used as the initial target when creating a new workspace.":"Digunakan sebagai target awal saat membuat workspace baru.",
      "Used the next time you create a project.":"Digunakan saat membuat proyek berikutnya.",
      "Initial firmware selection for new projects.":"Pilihan firmware awal untuk proyek baru.",
      "Initial bootloader selection for new projects.":"Pilihan bootloader awal untuk proyek baru.",
      "Changing a project's architecture, firmware or bootloader updates target metadata. The boot entry, compiler ABI and linker layout must also match; Kerno does not silently rewrite custom kernel code. Native ISO generation is currently gated to x86_64 + BIOS + GRUB / Multiboot2. Other architecture choices remain editable scaffolds.":"Mengubah arsitektur, firmware, atau bootloader proyek akan memperbarui metadata target. Entry boot, ABI compiler, dan tata letak linker juga harus sesuai; Kerno tidak mengubah source kernel kustom secara diam-diam. Pembuatan ISO native saat ini hanya didukung untuk x86_64 + BIOS + GRUB / Multiboot2. Pilihan arsitektur lain masih berupa scaffold yang dapat diedit.",
      "Memory assigned to the QEMU guest, not physical host memory.":"Memori yang diberikan kepada guest QEMU, bukan RAM fisik host.",
      "Planning budget for future dynamic allocation.":"Anggaran perencanaan untuk alokasi dinamis di masa mendatang.",
      "Budget for early boot stacks.":"Anggaran untuk stack pada tahap awal boot.",
      "Target granularity for paging configuration.":"Granularitas target untuk konfigurasi paging.",
      "Hexadecimal physical/virtual link base.":"Alamat dasar linker fisik/virtual dalam heksadesimal.",
      "This is a configuration estimate only. It does not allocate host RAM. The generated physical-frame allocator currently manages a capped identity-mapped region; it is separate from the guest RAM slider.":"Ini hanya estimasi konfigurasi dan tidak mengalokasikan RAM host. Physical-frame allocator yang dihasilkan saat ini mengelola wilayah identity-mapped yang dibatasi; mekanisme tersebut terpisah dari pengaturan RAM guest.",
      "Virtual motherboard or platform.":"Motherboard atau platform virtual.",
      "Virtual CPU feature model.":"Model fitur CPU virtual.",
      "Guest display device.":"Perangkat tampilan guest.",
      "Number of guest processor cores.":"Jumlah core prosesor guest.",
      "Loopback VNC display port.":"Port tampilan VNC loopback.",
      "Host acceleration backend.":"Backend akselerasi host.",
      "Network exposure for the guest.":"Akses jaringan untuk guest.",
      "QEMU starts only from the local Kerno service. The browser does not execute emulator binaries.":"QEMU hanya dijalankan melalui layanan lokal Kerno. Browser tidak menjalankan binary emulator.",
      "Default QEMU preferences for future projects remain in the OS & Architecture and project defaults settings.":"Preferensi default QEMU untuk proyek berikutnya tetap berada di pengaturan OS & Arsitektur dan default proyek.",
      "Assembler used for x86 assembly entry files.":"Assembler yang digunakan untuk file entry Assembly x86.",
      "Compiler target must report x86_64-elf.":"Target compiler harus melaporkan x86_64-elf.",
      "Separate C compiler for .c translation units.":"Compiler C terpisah untuk berkas translasi .c.",
      "Target ELF linker.":"Linker ELF target.",
      "Usually grub-mkrescue.":"Biasanya menggunakan grub-mkrescue.",
      "Optional ELF conversion and inspection tool.":"Tool opsional untuk konversi dan inspeksi ELF.",
      "ELF metadata inspection utility.":"Utilitas untuk memeriksa metadata ELF.",
      "Connect Kerno Local Service to inspect this computer safely.":"Hubungkan Kerno Local Service untuk memeriksa komputer ini secara aman.",
      "Read-only diagnostics. Kerno checks system metadata and PATH-resolved tools; it does not run arbitrary Command Prompt commands or install software.":"Diagnostik hanya-baca. Kerno memeriksa metadata sistem dan tool pada PATH; Kerno tidak menjalankan perintah Command Prompt sembarang atau memasang perangkat lunak.",
      "The local service resolves executable names through PATH. Arbitrary shell command strings are not accepted.":"Layanan lokal mencari executable melalui PATH. Perintah shell bebas tidak diterima.",
      "Seconds before the default menu entry starts.":"Waktu dalam detik sebelum entri menu default dijalankan.",
      "Zero-based menu entry index.":"Indeks entri menu yang dimulai dari nol.",
      "Plain arguments appended to the Multiboot2 kernel entry.":"Argumen teks biasa yang ditambahkan ke entri kernel Multiboot2.",
      "New projects use this firmware selection.":"Proyek baru menggunakan pilihan firmware ini.",
      "New projects use this bootloader selection.":"Proyek baru menggunakan pilihan bootloader ini.",
      "Boot settings update the generated GRUB menu when the current project uses GRUB. Custom boot stages and UEFI application handoff need their own boot configuration.":"Pengaturan boot memperbarui menu GRUB yang dihasilkan ketika proyek aktif menggunakan GRUB. Tahap boot kustom dan handoff aplikasi UEFI memerlukan konfigurasi boot tersendiri.",
      "Default verbosity for the generated kernel configuration.":"Tingkat detail log default untuk konfigurasi kernel yang dihasilkan.",
      "Configure whether the QEMU serial output is captured.":"Atur apakah keluaran serial QEMU direkam.",
      "Keep build and emulator logs in the local service data folder.":"Simpan log build dan emulator di folder data layanan lokal.",
      "Include debug information in native object files.":"Sertakan informasi debug pada object file native.",
      "Treat compiler warnings as build errors.":"Perlakukan peringatan compiler sebagai kesalahan build.",
      "Compiler diagnostics are applied by the local native builder. Kernel runtime log verbosity is a project configuration value; it does not automatically implement a full logging subsystem.":"Diagnostik compiler diterapkan oleh builder native lokal. Tingkat detail log runtime kernel merupakan nilai konfigurasi proyek dan tidak otomatis membangun subsistem logging lengkap.",
      "Project source is stored in this browser profile.":"Source proyek disimpan di profil browser ini.",
      "Local Kerno workspace count.":"Jumlah workspace Kerno lokal.",
      "Browser-provided quota and usage.":"Kuota dan penggunaan yang dilaporkan browser.",
      "Export a backup before deleting browser-local project data. This action does not delete files exported to your computer.":"Ekspor cadangan sebelum menghapus data proyek lokal browser. Tindakan ini tidak menghapus file yang telah diekspor ke komputer.",
      "Loopback URL for Kerno Local Service API.":"URL loopback untuk API Kerno Local Service.",
      "Token printed when the local service starts. Stored in this browser's settings.":"Token yang ditampilkan saat layanan lokal dijalankan. Token disimpan dalam pengaturan browser ini.",
      "Kerno sends a structured project manifest to a loopback-only service. The service validates relative paths, applies per-file and project limits, avoids shell execution, serializes builds with a build lock, and controls QEMU process lifetime.":"Kerno mengirim manifest proyek terstruktur ke layanan yang hanya terikat pada loopback. Layanan memvalidasi path relatif, menerapkan batas ukuran per file dan proyek, menghindari eksekusi shell, mengurutkan proses build dengan build lock, serta mengelola siklus hidup proses QEMU.",
      "The pairing token is a local capability credential. Do not paste it into source files, commit it to Git, or share it in screenshots.":"Token pairing merupakan kredensial akses lokal. Jangan masukkan token ke source code, commit ke Git, atau bagikan melalui tangkapan layar.",
      "Use a larger global scale for labels, navigation and controls.":"Gunakan skala global lebih besar untuk label, navigasi, dan kontrol.",
      "Override the selected animation profile for accessibility.":"Abaikan profil animasi terpilih demi aksesibilitas.",
      "Increase the visibility of keyboard focus indicators.":"Tingkatkan visibilitas indikator fokus keyboard.",
      "Use the browser zoom alongside these controls when a larger viewport scale is needed.":"Gunakan zoom browser bersama pengaturan ini ketika memerlukan skala tampilan yang lebih besar.",
      "Shortcut actions are handled by the Kerno workspace while the browser page is focused.":"Aksi pintasan ditangani workspace Kerno selama halaman browser aktif.",
      "Bare-metal text kernel":"Kernel teks bare-metal",
      "Framebuffer kernel":"Kernel framebuffer",
      "Minimal kernel foundation":"Fondasi kernel minimal",
      "Resume most recent project":"Lanjutkan proyek terakhir",
      "Black & white · monochrome":"Hitam putih · monokrom",
      "Sage green":"Hijau sage",
      "Comfortable":"Lega",
      "Cascadia Code":"Cascadia Code",
      "Courier New":"Courier New",
      "Dark":"Gelap",
      "Light":"Terang",
      "Hidden":"Tersembunyi",
      "On selection":"Saat dipilih",
      "At boundaries":"Pada batas",
      "Always":"Selalu",
      "Off":"Mati",
      "On":"Aktif",
      "Line":"Garis",
      "Block":"Blok",
      "Underline":"Garis bawah",
      "2 spaces":"2 spasi",
      "4 spaces":"4 spasi",
      "8 spaces":"8 spasi",
      "Sage green":"Hijau sage",
      "Cyan":"Sian",
      "Blue":"Biru",
      "Amber":"Jingga",
      "Compact":"Ringkas",
      "Balanced":"Seimbang",
      "Enhanced · polished visuals":"Ditingkatkan · visual halus",
      "Standard · balanced":"Standar · seimbang",
      "Minimal · subtle only":"Minimal · sangat ringan",
      "Off · no animation":"Mati · tanpa animasi",
      "Bare-metal text kernel":"Kernel teks bare-metal",
      "Framebuffer kernel":"Kernel framebuffer",
      "Minimal kernel foundation":"Fondasi kernel minimal",
      "Scan this PC":"Pindai PC ini",
      "Copy CMD checks":"Salin pemeriksaan CMD",
      "Not scanned":"Belum dipindai",
      "Not checked":"Belum diperiksa",
      "Not connected":"Belum terhubung",
      "Checking…":"Sedang memeriksa…",
      "Capture to serial.log":"Rekam ke serial.log",
      "Disable serial capture":"Nonaktifkan perekaman serial",
      "User-mode NAT":"NAT mode pengguna",
      "Standard VGA":"VGA standar",
      "Virtio GPU":"GPU Virtio",
      "Automatic":"Otomatis",
      "Disabled":"Dinonaktifkan",
      "Quiet":"Senyap",
      "Error":"Kesalahan",
      "Warning":"Peringatan",
      "Information":"Informasi",
      "Debug":"Debug",
      "Debug · -O0":"Debug · -O0",
      "Size · -Os":"Ukuran · -Os",
      "Speed · -O2":"Kecepatan · -O2",
      "Current project target":"Target proyek aktif",
      "Default OS target":"Target OS default",
      "Current project memory plan":"Rencana memori proyek aktif",
      "Default memory plan":"Rencana memori default",
      "Current project QEMU profile":"Profil QEMU proyek aktif",
      "Default QEMU profile":"Profil QEMU default",
      "Current project boot profile":"Profil boot proyek aktif",
      "Default boot profile":"Profil boot default",
      "New project defaults":"Default proyek baru",
      "Interface language":"Bahasa antarmuka",
      "Source languages":"Bahasa source",
      "Native kernel build":"Build kernel native",
      "Host PC & Command Prompt":"PC host & Command Prompt",
      "Local execution bridge":"Jembatan eksekusi lokal",
      "Connection status":"Status koneksi",
      "Execution and security boundary":"Batas eksekusi dan keamanan",
      "Readable interface":"Antarmuka yang mudah dibaca",
      "Keyboard shortcuts":"Pintasan keyboard",
      "Tool availability":"Ketersediaan tool",
      "Native toolchain executables":"Executable toolchain native",
      "Host capacity":"Kapasitas host",
      "Estimate host capacity":"Estimasi kapasitas host",
      "Export all projects":"Ekspor semua proyek",
      "Delete all local projects":"Hapus semua proyek lokal",
      "Apply settings":"Terapkan pengaturan",
      "QEMU & Emulator":"QEMU & Emulator",
      "Storage & Data":"Penyimpanan & Data",
      "OS & Architecture":"OS & Arsitektur"
    });
    for(const [english,indonesian] of Object.entries(dictionary))html=html.split(english).join(indonesian);
  }
  host.innerHTML=html;
  host.onchange=settingChanged;
  host.oninput=settingChanged;
  if(category==="memory")renderMemory();
  if(category==="storage")renderStorage();
  $("#estimateHostMemoryButton")&&$("#estimateHostMemoryButton").addEventListener("click",refreshHostMemoryEstimate);
  $("#testLocalServiceButton")&&$("#testLocalServiceButton").addEventListener("click",testService);
  $("#checkToolchainButton")&&$("#checkToolchainButton").addEventListener("click",checkToolchain);
  $("#scanHostPcButton")&&$("#scanHostPcButton").addEventListener("click",scanHostPc);
  $("#copyCmdChecksButton")&&$("#copyCmdChecksButton").addEventListener("click",copyCommandPromptChecks);
  $("#exportAllProjectsButton")&&$("#exportAllProjectsButton").addEventListener("click",exportAll);
  $("#clearProjectsButton")&&$("#clearProjectsButton").addEventListener("click",clearAllProjects);
}
function renderMemory(){
  const ramKey=state.project?"projectGuestMemoryMiB":"guestMemoryMiB";
  const heapKey=state.project?"projectHeapReserveMiB":"heapReserveMiB";
  const stackKey=state.project?"projectStackReserveKiB":"stackReserveKiB";
  const ram=Number(state.settings[ramKey]),heap=Number(state.settings[heapKey]),stackKiB=Number(state.settings[stackKey]);
  const fill=$("#memoryMeterFill"),reservedLabel=$("#memoryReservedLabel"),availableLabel=$("#memoryAvailableLabel");
  if(!fill&&!reservedLabel&&!availableLabel)return;
  const valid=Number.isFinite(ram)&&ram>0&&Number.isFinite(heap)&&heap>=0&&Number.isFinite(stackKiB)&&stackKiB>=0;
  if(!valid){
    if(fill)fill.style.width="0%";
    if(reservedLabel)reservedLabel.textContent=activeLocale()==="id"?"Periksa nilai RAM dan reservasi":"Check RAM and reservation values";
    if(availableLabel)availableLabel.textContent="";
    return;
  }
  // This is a planning estimate, not allocated memory. Reserve a small 1 MiB
  // early-boot allowance in addition to the configured heap and initial stack.
  const stackMiB=stackKiB/1024,reservedMiB=heap+stackMiB+1,availableMiB=ram-reservedMiB;
  const percentage=Math.max(0,Math.min(100,reservedMiB/ram*100));
  if(fill){
    fill.style.width=percentage.toFixed(2)+"%";
    fill.setAttribute("aria-valuenow",String(Math.round(percentage)));
    fill.setAttribute("aria-label",activeLocale()==="id"?"Estimasi reservasi memori":"Estimated memory reservation");
  }
  const format=value=>Number(value.toFixed(2)).toLocaleString(activeLocale()==="id"?"id-ID":"en-US",{maximumFractionDigits:2});
  if(reservedLabel)reservedLabel.textContent=activeLocale()==="id"?"Rencana reservasi: "+format(reservedMiB)+" MiB ("+Math.round(percentage)+"%)":"Planned reservation: "+format(reservedMiB)+" MiB ("+Math.round(percentage)+"%)";
  if(availableLabel)availableLabel.textContent=activeLocale()==="id"?"Estimasi tersisa: "+format(availableMiB)+" MiB":"Estimated remaining: "+format(availableMiB)+" MiB";
  const outOfRange=availableMiB<=0;
  if(reservedLabel)reservedLabel.classList.toggle("has-error",outOfRange);
  if(availableLabel)availableLabel.classList.toggle("has-error",outOfRange);
}
function settingChanged(e){const el=e.target,k=el.dataset.setting;if(!k)return;state.settings[k]=el.type==="checkbox"?el.checked:el.type==="number"?Number(el.value):el.value;if(k==="locale"){translate();renderSettings(state.category);Object.values(state.models).forEach(model=>scheduleQuickDiagnostics(model));return;}if(k==="theme")applyTheme();if(k==="accent")applyAccent();if(k==="density"||k==="motionLevel"||k==="reduceMotion")applyDensity();
  if(["editorFontSize","editorFontFamily","tabSize","wordWrap","lineNumbers","minimap","cursorStyle","smoothScrolling","bracketPairColorization","renderWhitespace","codeAssist"].includes(k))applyEditorSettings();
  if(k==="quickDiagnostics")Object.values(state.models).forEach(model=>scheduleQuickDiagnostics(model));
  if(["guestMemoryMiB","heapReserveMiB","stackReserveKiB","projectGuestMemoryMiB","projectHeapReserveMiB","projectStackReserveKiB"].includes(k))renderMemory();}
function validateSettings(){
  const s=state.settings;
  const requireInteger=(key,min,max,step=1)=>{
    const value=Number(s[key]);
    if(!Number.isInteger(value)||value<min||value>max||(step>1&&value%step!==0)){
      throw Error(key+" must be an integer between "+min+" and "+max+(step>1?" in steps of "+step:"")+".");
    }
  };
  const requireMemory=(ramKey,heapKey,stackKey,label)=>{
    const ram=Number(s[ramKey]),heap=Number(s[heapKey]),stack=Number(s[stackKey]);
    if(heap+stack/1024+1>=ram)throw Error(label+" heap and stack reservations exceed guest RAM.");
  };
  const requireHex=(key)=>{
    if(!/^0x[0-9a-fA-F]{6,16}$/.test(String(s[key]||""))){
      throw Error(key+" must be hexadecimal, for example 0x00100000.");
    }
  };
  const requireCommandLine=(key)=>{
    const value=String(s[key]||"");
    if(value.length>256||/[^A-Za-z0-9_.,=:+\/ -]/.test(value)){
      throw Error(key+" contains unsupported characters or exceeds 256 characters.");
    }
  };
  const requireEnum=(key,values)=>{
    if(!values.includes(s[key]))throw Error(key+" has an unsupported value.");
  };

  requireInteger("editorFontSize",10,24);
  requireInteger("autoSaveDelayMs",250,5000,50);
  requireInteger("guestMemoryMiB",64,32768,64);
  requireInteger("heapReserveMiB",1,8192);
  requireInteger("stackReserveKiB",64,1048576,64);
  requireInteger("qemuVcpus",1,32);
  requireInteger("qemuVncPort",5900,5999);
  requireInteger("grubTimeout",0,30);
  requireInteger("grubDefault",0,20);
  requireMemory("guestMemoryMiB","heapReserveMiB","stackReserveKiB","Default");
  requireHex("kernelBase");
  requireCommandLine("kernelCommandLine");

  requireEnum("defaultArchitecture",["x86_64","i686","aarch64","riscv64"]);
  requireEnum("defaultFirmware",["bios","uefi"]);
  requireEnum("defaultBootloader",["grub","uefi-app","custom"]);
  requireEnum("defaultKernelLanguage",["cpp","c"]);
  requireEnum("optimization",["debug","size","speed"]);
  requireEnum("qemuMachine",["q35","pc","virt"]);
  requireEnum("qemuCpuModel",["max","qemu64","Nehalem"]);
  requireEnum("qemuDisplay",["std","virtio","none"]);
  requireEnum("qemuAcceleration",["auto","kvm","whpx","tcg"]);
  requireEnum("qemuNetwork",["none","user"]);
  requireEnum("serialBackend",["file","null"]);
  requireEnum("kernelLogLevel",["quiet","error","warn","info","debug"]);
  requireEnum("defaultTemplate",["kernel-text","kernel-framebuffer","kernel-minimal"]);
  requireEnum("theme",["dark","light","mono"]);
  requireEnum("motionLevel",["enhanced","standard","minimal","off"]);
  requireEnum("accent",["sage","cyan","blue","amber"]);
  requireEnum("density",["compact","balanced","comfortable"]);
  requireEnum("wordWrap",["off","on"]);
  requireEnum("cursorStyle",["line","block","underline"]);
  requireEnum("renderWhitespace",["none","selection","boundary","all"]);
  if(![90,100,110,120].includes(Number(s.uiScale)))throw Error("Interface scale must be 90%, 100%, 110% or 120%.");

  if(state.project){
    requireInteger("projectGuestMemoryMiB",64,32768,64);
    requireInteger("projectHeapReserveMiB",1,8192);
    requireInteger("projectStackReserveKiB",64,1048576,64);
    requireInteger("projectQemuVcpus",1,32);
    requireInteger("projectQemuVncPort",5900,5999);
    requireInteger("projectGrubTimeout",0,30);
    requireInteger("projectGrubDefault",0,20);
    requireMemory("projectGuestMemoryMiB","projectHeapReserveMiB","projectStackReserveKiB","Current project");
    requireHex("projectKernelBase");
    requireCommandLine("projectKernelCommandLine");
    requireEnum("projectArchitecture",["x86_64","i686","aarch64","riscv64"]);
    requireEnum("projectFirmware",["bios","uefi"]);
    requireEnum("projectBootloader",["grub","uefi-app","custom"]);
    requireEnum("projectKernelLanguage",["cpp","c"]);
    requireEnum("projectOptimization",["debug","size","speed"]);
    requireEnum("projectQemuMachine",["q35","pc","virt"]);
    requireEnum("projectQemuCpuModel",["max","qemu64","Nehalem"]);
    requireEnum("projectQemuDisplay",["std","virtio","none"]);
    requireEnum("projectQemuAcceleration",["auto","kvm","whpx","tcg"]);
    requireEnum("projectQemuNetwork",["none","user"]);
  }

  KernoLocalService.configure(s.localServiceUrl,s.localServiceToken);
}
async function applySettings(){
  try{validateSettings();}catch(error){notify("Settings need attention",error.message);return;}
  await saveSettings();
  applyTheme();applyAccent();applyDensity();translate();applyEditorSettings();
  if(state.project){
    const config=state.project.config;
    config.architecture=state.settings.projectArchitecture;
    config.firmware=state.settings.projectFirmware;
    config.bootloader=state.settings.projectBootloader;
    config.kernelLanguage=state.settings.projectKernelLanguage;
    config.optimization=state.settings.projectOptimization;
    config.memory=Object.assign({},config.memory||{},{
      guestMiB:Number(state.settings.projectGuestMemoryMiB),
      heapReserveMiB:Number(state.settings.projectHeapReserveMiB),
      stackReserveKiB:Number(state.settings.projectStackReserveKiB),
      pageSize:state.settings.projectPageSize,
      kernelBase:state.settings.projectKernelBase
    });
    config.qemu=Object.assign({},config.qemu||{},{
      binary:state.settings.projectQemuBinary,
      machine:state.settings.projectQemuMachine,
      display:state.settings.projectQemuDisplay,
      vcpus:Number(state.settings.projectQemuVcpus),
      vncPort:Number(state.settings.projectQemuVncPort),
      acceleration:state.settings.projectQemuAcceleration,
      cpuModel:state.settings.projectQemuCpuModel,
      network:state.settings.projectQemuNetwork
    });
    config.boot=Object.assign({},config.boot||{},{
      grubTimeout:Number(state.settings.projectGrubTimeout),
      grubDefault:Number(state.settings.projectGrubDefault),
      kernelCommandLine:String(state.settings.projectKernelCommandLine||"").trim()
    });
    config.diagnostics=Object.assign({},config.diagnostics||{},{
      debugSymbols:!!state.settings.debugSymbols,
      warningsAsErrors:!!state.settings.warningsAsErrors,
      logLevel:state.settings.kernelLogLevel,
      serialBackend:state.settings.serialBackend,
      retainBuildLogs:!!state.settings.retainBuildLogs
    });
    if(state.project.files["linker.ld"]){
      const linkerLines=state.project.files["linker.ld"].split(/\r?\n/);
      let foundLinkBase=false;
      const updatedLinker=linkerLines.map(line=>{
        if(/^\s*\.\s*=\s*0x[0-9a-fA-F]+\s*;/.test(line)){
          foundLinkBase=true;
          return "    . = "+config.memory.kernelBase+";";
        }
        return line;
      });
      if(foundLinkBase)state.project.files["linker.ld"]=updatedLinker.join("\n");
    }
    if(config.bootloader==="grub"&&state.project.files["boot/grub.cfg"]){
      const lines=state.project.files["boot/grub.cfg"].split(/\r?\n/);
      const updated=lines.map(line=>{
        const trimmed=line.trim();
        if(trimmed.startsWith("set timeout="))return "set timeout="+config.boot.grubTimeout;
        if(trimmed.startsWith("set default="))return "set default="+config.boot.grubDefault;
        if(trimmed.startsWith("multiboot2 /boot/kernel.elf"))return "    multiboot2 /boot/kernel.elf"+(config.boot.kernelCommandLine?" "+config.boot.kernelCommandLine:"");
        return line;
      });
      if(!updated.some(line=>line.trim().startsWith("set timeout=")))updated.unshift("set timeout="+config.boot.grubTimeout);
      if(!updated.some(line=>line.trim().startsWith("set default=")))updated.unshift("set default="+config.boot.grubDefault);
      state.project.files["boot/grub.cfg"]=updated.join("\n");
    }
    // Keep the active machine profile aligned with project-level Settings.
    const savedQemu=Object.assign({},config.qemu||{}),savedGuestMemory=Number(config.memory.guestMiB);
    ensureMachineProfiles(state.project);
    const activeProfile=state.project.machines.find(profile=>profile.id===state.project.activeMachineId);
    if(activeProfile){
      activeProfile.memoryMiB=savedGuestMemory;
      activeProfile.qemu=Object.assign({},activeProfile.qemu||{},savedQemu);
      if(["x86_64","i686"].includes(config.architecture)){
        if(!["q35","pc"].includes(activeProfile.qemu.machine))activeProfile.qemu.machine="q35";
      }else activeProfile.qemu.machine="virt";
      syncMachineProfileToConfig(state.project);
    }
    await saveProject(true);
    updateProjectHeader();renderMachine();renderBuild();renderMemory();renderTree();
  }
  notify("Settings applied","IDE preferences saved. Current-project OS settings remain separate from defaults for new projects.");
  show(state.settingsReturn);
}

function applyTheme(){
  const theme=state.settings.theme||"dark";
  document.body.classList.toggle("light-theme",theme==="light");
  document.body.classList.toggle("monochrome-theme",theme==="mono");
  document.documentElement.style.colorScheme=theme==="light"?"light":"dark";
  const editorTheme=theme==="light"?"kerno-light":theme==="mono"?"kerno-mono":"kerno-dark";
  if(window.monaco)window.monaco.editor.setTheme(editorTheme);
  ["#themeToggleWelcome","#themeToggleApp"].forEach(selector=>{
    const button=$(selector);if(!button)return;
    button.textContent=theme==="mono"?"◑ B/W":theme==="light"?"☼ Light":"◐ Dark";
    button.title="Current theme: "+(theme==="mono"?"Black & white":theme==="light"?"Light":"Dark")+". Click to cycle.";
  });
}
function applyAccent(){const map={sage:"#79b8a3",cyan:"#63c9ca",blue:"#80aee8",amber:"#d7b16e"};document.documentElement.style.setProperty("--accent",map[state.settings.accent]||map.sage);}
function applyDensity(){
  document.documentElement.dataset.density=state.settings.density;
  document.documentElement.style.setProperty("--ui-scale",String(Number(state.settings.uiScale||100)/100));
  document.documentElement.dataset.motionLevel=state.settings.motionLevel||"standard";
  document.body.classList.toggle("reduce-motion",!!state.settings.reduceMotion);
  document.body.classList.toggle("high-contrast-focus",!!state.settings.highContrastFocus);
}
async function refreshHostMemoryEstimate(){
  const host=$("#hostMemoryEstimate");
  if(!host)return;
  host.textContent="Checking local host memory…";
  try{
    KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);
    let project;
    if(state.project){
      project=payload();
      if(state.screen==="settings"){
        project.config.memory=Object.assign({},project.config.memory||{},{
          guestMiB:Number(state.settings.projectGuestMemoryMiB),
          heapReserveMiB:Number(state.settings.projectHeapReserveMiB),
          stackReserveKiB:Number(state.settings.projectStackReserveKiB)
        });
      }
    }else{
      project={id:"memory-plan",name:"Memory plan",config:configFor("Memory plan"),files:{}};
    }
    const result=await KernoLocalService.resourceEstimate(project,state.settings);
    const hostMemory=result.host||{};
    const total=hostMemory.totalMiB==null?"unknown":formatBytes(hostMemory.totalMiB*1024*1024);
    const available=hostMemory.availableMiB==null?"unknown":formatBytes(hostMemory.availableMiB*1024*1024);
    const verdict=result.recommended==null?"capacity unavailable":result.recommended?"capacity estimate looks sufficient":"low available host memory";
    host.textContent="Host available: "+available+" / "+total+" · "+verdict;
  }catch(error){host.textContent="Unavailable · "+error.message;}
}
async function exportAll(){const projects=await all("projects");if(!projects.length){notify("No projects to export");return;}if(!window.JSZip){notify("ZIP library unavailable");return;}const z=new JSZip();projects.forEach(p=>{const d=z.folder(safeName(p.name)+"-"+p.id.slice(0,6));Object.entries(p.files).forEach(([path,text])=>d.file(path,text));d.file("KernoProject.json",JSON.stringify({format:"kerno-project",version:2,name:p.name,config:p.config,machines:p.machines||[],activeMachineId:p.activeMachineId||null,files:p.files},null,2));});download(await z.generateAsync({type:"blob"}),"kerno-workspaces-backup.zip");}
async function clearAllProjects(){if(state.settings.confirmDestructive&&!await confirmInApp("This permanently deletes every locally stored Kerno project in this browser profile.","Delete all local projects?"))return;await clear("projects");state.project=null;state.recent=[];renderRecent();show("welcome");notify("Local project storage cleared");}
const MAX_MACHINE_PROFILES=8;
function nextVncPort(project){const used=new Set((project.machines||[]).map(p=>Number(p.qemu&&p.qemu.vncPort)));for(let port=5901;port<=5999;port++)if(!used.has(port))return port;return 5901;}
function createDefaultMachineProfiles(config){
 const source=Object.assign({},config.qemu||{}),x86=["x86_64","i686"].includes(config.architecture),machine=x86?(["q35","pc"].includes(source.machine)?source.machine:"q35"):"virt";
 return [
  {id:makeId(),name:"Development machine",description:"Main development profile",memoryMiB:Number(config.memory&&config.memory.guestMiB)||512,qemu:Object.assign({},source,{machine,display:source.display||"std",vcpus:Number(source.vcpus)||2,cpuModel:source.cpuModel||"max",acceleration:source.acceleration||"auto",network:source.network||"none",vncPort:5901})},
  {id:makeId(),name:x86?"Legacy PC":"Compatibility profile",description:"Low-resource compatibility testing",memoryMiB:256,qemu:Object.assign({},source,{machine:x86?"pc":"virt",display:"std",vcpus:1,cpuModel:"qemu64",acceleration:"tcg",network:"none",vncPort:5902})},
  {id:makeId(),name:"Headless test",description:"Minimal guest without a graphical display",memoryMiB:128,qemu:Object.assign({},source,{machine,display:"none",vcpus:1,cpuModel:"Nehalem",acceleration:"tcg",network:"none",vncPort:5903})}
 ];
}
function ensureMachineProfiles(project){
 if(!project||!project.config)return [];
 if(!Array.isArray(project.machines)||!project.machines.length)project.machines=createDefaultMachineProfiles(project.config);
 project.machines=project.machines.slice(0,MAX_MACHINE_PROFILES).map((profile,index)=>{
  const old=profile&&typeof profile==="object"?profile:{},qemu=Object.assign({},project.config.qemu||{},old.qemu||{}),x86=["x86_64","i686"].includes(project.config.architecture);
  if(x86&&!["q35","pc"].includes(qemu.machine))qemu.machine="q35";if(!x86)qemu.machine="virt";
  return {id:String(old.id||makeId()),name:String(old.name||("Machine "+(index+1))).slice(0,32),description:String(old.description||"Saved QEMU hardware profile").slice(0,100),memoryMiB:Number.isInteger(Number(old.memoryMiB))?Math.max(64,Math.min(32768,Number(old.memoryMiB))):Number((project.config.memory||{}).guestMiB)||512,qemu:Object.assign({vcpus:2,machine:x86?"q35":"virt",display:"std",cpuModel:"max",acceleration:"auto",network:"none",vncPort:5901},qemu)};
 });
 if(!project.activeMachineId||!project.machines.some(p=>p.id===project.activeMachineId))project.activeMachineId=project.machines[0].id;
 syncMachineProfileToConfig(project);return project.machines;
}
function activeMachineProfile(){if(!state.project)return null;const p=ensureMachineProfiles(state.project);return p.find(m=>m.id===state.project.activeMachineId)||p[0]||null;}
function syncMachineProfileToConfig(project){
 if(!project||!Array.isArray(project.machines))return;const active=project.machines.find(p=>p.id===project.activeMachineId)||project.machines[0];if(!active)return;
 project.config.qemu=Object.assign({},project.config.qemu||{},active.qemu||{});
 project.config.memory=Object.assign({},project.config.memory||{},{guestMiB:Number(active.memoryMiB)||512});project.activeMachineId=active.id;
}
function selectMachineProfile(id){
 if(!state.project)return;if(state.qemuRunning){notify(wizardText("Mesin sedang berjalan","Machine is running"),wizardText("Hentikan guest QEMU sebelum mengganti profil mesin.","Stop the QEMU guest before switching machine profiles."),"error");return;}
 if(!state.project.machines.some(p=>p.id===id))return;state.project.activeMachineId=id;syncMachineProfileToConfig(state.project);
 saveProject(true).then(()=>{renderMachine();renderBuild();renderMemory();});
}
function renderMachineProfiles(){
 const host=$("#machineProfilesList");if(!host||!state.project)return;const profiles=ensureMachineProfiles(state.project);host.innerHTML="";
 profiles.forEach(profile=>{
  const card=document.createElement("button");card.type="button";card.className="machine-profile-card"+(profile.id===state.project.activeMachineId?" active":"");card.disabled=!!state.qemuRunning&&profile.id!==state.project.activeMachineId;
  const top=document.createElement("span");top.className="machine-profile-card-top";const title=document.createElement("strong");title.textContent=profile.name;
  const tag=document.createElement("small");tag.textContent=profile.id===state.project.activeMachineId?wizardText("AKTIF","ACTIVE"):wizardText("PROFIL","PROFILE");top.append(title,tag);
  const specs=document.createElement("span");specs.className="machine-profile-card-specs";specs.textContent=(profile.qemu.machine||"q35")+" · "+profile.memoryMiB+" MiB · "+(profile.qemu.vcpus||1)+" vCPU";
  const desc=document.createElement("span");desc.className="machine-profile-card-sub";desc.textContent=profile.description||"Saved QEMU profile";card.append(top,specs,desc);card.onclick=()=>selectMachineProfile(profile.id);host.append(card);
 });
 const summary=$("#machineProfileSummary");if(summary)summary.textContent=profiles.length+" "+wizardText("profil disimpan dalam proyek ini","profiles saved in this project")+(state.qemuRunning?" · "+wizardText("guest sedang berjalan","guest running"):"");
 $("#machineNewProfileButton").disabled=!!state.qemuRunning||profiles.length>=MAX_MACHINE_PROFILES;$("#machineDuplicateProfileButton").disabled=!!state.qemuRunning||profiles.length>=MAX_MACHINE_PROFILES;$("#machineDeleteProfileButton").disabled=!!state.qemuRunning||profiles.length<=1;
}
function renderMachine(){
 if(!state.project)return;const project=state.project,config=project.config,diagnostics=config.diagnostics||{},profile=activeMachineProfile();if(!profile)return;const qemu=profile.qemu||{};
 $("#machineArchitecture").textContent=config.architecture||"unknown";$("#machineSerialBackend").textContent=diagnostics.serialBackend==="null"?"Disabled":"File capture";
 $("#machineProfileNameInput").value=profile.name;$("#machineMemoryInput").value=profile.memoryMiB;$("#machineVcpusInput").value=qemu.vcpus||2;
 $("#machineTypeSelect").value=qemu.machine||"q35";$("#machineCpuSelect").value=qemu.cpuModel||"max";$("#machineDisplaySelect").value=qemu.display||"std";
 $("#machineAccelerationSelect").value=qemu.acceleration||"auto";$("#machineNetworkSelect").value=qemu.network||"none";
 const locked=!!state.qemuRunning;["#machineProfileNameInput","#machineMemoryInput","#machineVcpusInput","#machineTypeSelect","#machineCpuSelect","#machineDisplaySelect","#machineAccelerationSelect","#machineNetworkSelect"].forEach(id=>$(id).disabled=locked);renderMachineProfiles();
}
function machineProfileChanged(){
 if(!state.project)return;if(state.qemuRunning){notify(wizardText("Mesin sedang berjalan","Machine is running"),wizardText("Hentikan QEMU sebelum mengubah konfigurasi profil.","Stop QEMU before editing a machine profile."),"error");renderMachine();return;}
 const profile=activeMachineProfile();if(!profile)return;const name=$("#machineProfileNameInput").value.trim(),memory=Number($("#machineMemoryInput").value),vcpus=Number($("#machineVcpusInput").value);
 if(!/^[A-Za-z0-9][A-Za-z0-9 _.-]{0,31}$/.test(name)||!Number.isInteger(memory)||memory<64||memory>32768||!Number.isInteger(vcpus)||vcpus<1||vcpus>32){notify(wizardText("Konfigurasi mesin tidak valid","Invalid machine configuration"),wizardText("Nama profil, RAM, atau jumlah vCPU berada di luar batas yang diizinkan.","The profile name, RAM or vCPU count is outside the allowed range."),"error");renderMachine();return;}
 const x86=["x86_64","i686"].includes(state.project.config.architecture),machine=$("#machineTypeSelect").value;
 if((x86&&!["q35","pc"].includes(machine))||(!x86&&machine!=="virt")){notify(wizardText("Jenis mesin tidak cocok","Machine type mismatch"),wizardText("Pilih Q35 atau PC untuk x86; target lain menggunakan scaffold Virt.","Choose Q35 or PC for x86; other targets use the Virt scaffold."),"error");renderMachine();return;}
 profile.name=name;profile.memoryMiB=memory;profile.qemu=Object.assign({},profile.qemu,{vcpus,machine,cpuModel:$("#machineCpuSelect").value,display:$("#machineDisplaySelect").value,acceleration:$("#machineAccelerationSelect").value,network:$("#machineNetworkSelect").value});
 syncMachineProfileToConfig(state.project);saveProject(true).then(()=>{renderMachine();renderBuild();renderMemory();});
}
function addMachineProfile(duplicate=false){
 if(!state.project)return;if(state.qemuRunning){notify(wizardText("Mesin sedang berjalan","Machine is running"),wizardText("Hentikan guest sebelum mengelola profil mesin.","Stop the guest before managing machine profiles."),"error");return;}
 const profiles=ensureMachineProfiles(state.project);if(profiles.length>=MAX_MACHINE_PROFILES){notify(wizardText("Batas profil tercapai","Profile limit reached"),"Maximum "+MAX_MACHINE_PROFILES+" profiles per project.");return;}
 // Resolve the active profile from this exact array. activeMachineProfile()
 // normalizes and replaces project.machines, which would stale this reference.
 const current=profiles.find(profile=>profile.id===state.project.activeMachineId)||profiles[0],port=nextVncPort(state.project),n=profiles.length+1;
 const profile={id:makeId(),name:duplicate?(current.name+" Copy").slice(0,32):"Machine "+n,description:duplicate?"Copy of "+current.name:"Additional QEMU hardware profile",memoryMiB:current?current.memoryMiB:512,qemu:Object.assign({},current&&current.qemu||{},{vncPort:port})};
 profiles.push(profile);state.project.activeMachineId=profile.id;syncMachineProfileToConfig(state.project);saveProject(true).then(()=>{renderMachine();renderBuild();renderMemory();});
}
async function deleteMachineProfile(){
 if(!state.project||state.qemuRunning||ensureMachineProfiles(state.project).length<=1)return;
 if(state.settings.confirmDestructive&&!await confirmInApp(wizardText("Profil mesin ini akan dihapus dari proyek.","This machine profile will be removed from the project."),wizardText("Hapus profil mesin?","Delete machine profile?")))return;
 // Confirmation yields to the event loop. A pending profile save may normalize
 // project.machines during that time, so resolve the live list only afterward.
 if(!state.project||state.qemuRunning)return;
 const profiles=ensureMachineProfiles(state.project);if(profiles.length<=1)return;
 const index=profiles.findIndex(p=>p.id===state.project.activeMachineId);
 if(index<0)return;
 profiles.splice(index,1);
 state.project.activeMachineId=profiles[Math.max(0,index-1)]?.id||profiles[0].id;
 syncMachineProfileToConfig(state.project);
 await saveProject(true);renderMachine();renderBuild();renderMemory();
}
function renderBuild(){if(!state.project)return;$("#buildTarget").textContent=state.project.config.architecture;$("#buildBootloader").textContent=state.project.config.bootloader;$("#buildLanguage").textContent=state.project.config.kernelLanguage.toUpperCase();}
async function renameProject(){
  if(!state.project)return;
  const entered=await promptInApp("Masukkan nama baru untuk proyek ini.",state.project.name,"Ganti nama proyek");
  if(entered===null)return;
  const name=String(entered).trim();
  if(!validName(name)){notify("Nama proyek tidak valid","Gunakan 1–48 karakter: huruf, angka, spasi, titik, tanda hubung, atau garis bawah.","error");return;}
  if(name===state.project.name)return;
  const previous=state.project.name,previousConfigName=state.project.config.name;
  state.project.name=name;state.project.config.name=name;
  const saved=await saveProject(true);
  if(!saved){state.project.name=previous;state.project.config.name=previousConfigName;return;}
  updateProjectHeader();await refreshRecent();
  notify("Nama proyek diperbarui",previous+" → "+name);
}
function updateProjectHeader(){if(!state.project)return;$("#activeProjectName").textContent=state.project.name;$("#activeTargetChip").textContent=state.project.config.architecture+" · "+state.project.config.bootloader.toUpperCase();}
function toolCatalog(){return Array.isArray(window.KernoToolCatalog)?window.KernoToolCatalog:[];}
function toolAssetFilePath(item){
  if(item.filename)return item.filename;
  if(item.kind==="guide")return "docs/learning/"+safeName(item.id)+".md";
  if(item.kind==="snippet")return "src/"+safeName(item.id)+".asm";
  return "docs/references/"+safeName(item.id)+".md";
}
function toolAssetExtension(path){
  if(!path)return "—";
  const name=String(path).split("/").pop(),dot=name.lastIndexOf(".");
  return dot>0?name.slice(dot).toLowerCase():"(tanpa ekstensi)";
}
function renderToolAssetDetails(item,card,idLocale){
  const detail=document.createElement("section");detail.className="tools-asset-details";
  const heading=document.createElement("strong");heading.textContent=idLocale?"Detail aset":"Asset details";
  const path=toolAssetFilePath(item);
  const effectivePath=item.kind==="snippet"&&state.project&&state.activeFile?state.activeFile:path;
  const extension=toolAssetExtension(effectivePath);
  const pathLabel=document.createElement("span");pathLabel.className="tools-detail-label";pathLabel.textContent=idLocale?"Lokasi / path proyek":"Project destination";
  const pathValue=document.createElement("code");pathValue.className="tools-detail-path";
  let destination;
  if(item.url){
    destination=idLocale
      ?"Referensi eksternal. Kerno membuka sumber aslinya; tidak menyalin halaman tersebut ke proyek."
      :"External reference. Kerno opens the original source; it does not copy the webpage into the project.";
    pathValue.textContent=item.url;
  }else if(item.kind==="snippet"&&state.project&&state.activeFile){
    destination=idLocale
      ?"Kode disisipkan pada posisi kursor/seleksi di file aktif. Jika tidak ada file aktif, path cadangannya digunakan."
      :"Code is inserted at the cursor/selection in the active editor file. The fallback path is used when no file is active.";
    pathValue.textContent=state.activeFile;
  }else{
    destination=idLocale
      ?"Berkas dibuat di dalam root proyek Kerno; lihat Source → Project files. Ini bukan unduhan ke folder Downloads browser."
      :"The file is created inside the Kerno project root; open Source → Project files. This is not a browser Downloads-folder download.";
    pathValue.textContent=path;
  }
  const extValue=document.createElement("span");extValue.className="tools-detail-extension";
  extValue.textContent=item.url?(idLocale?"Tautan HTTPS · file unduhan mengikuti sumber":"HTTPS reference · downloaded file type follows the source"):(item.fileExtension||extension);
  const kind=document.createElement("span");kind.className="tools-detail-kind";
  kind.textContent=(item.kind||"reference").toUpperCase()+" · "+(item.source||"Kerno local");
  const explanation=document.createElement("p");explanation.textContent=(idLocale?item.storageHintId:item.storageHintEn)||destination;
  const architectureDetail=document.createElement("p");architectureDetail.textContent=(idLocale?item.detailId:item.detailEn)||"";
  detail.append(heading,pathLabel,pathValue,extValue,kind,explanation);
  if(architectureDetail.textContent)detail.append(architectureDetail);
  const example=item.exampleCode||((item.kind==="template"||item.kind==="snippet")?item.content:"");
  const notes=(idLocale?item.contentId:item.contentEn)||item.content||"";
  if(example){
    const codeTitle=document.createElement("span");codeTitle.className="tools-detail-label";
    codeTitle.textContent=idLocale?"Contoh kode":"Code example";
    const pre=document.createElement("pre");pre.className="tools-detail-code";pre.textContent=String(example).replace(/\\n/g,"\n").slice(0,1800);
    detail.append(codeTitle,pre);
    if(String(example).length>1800){const more=document.createElement("small");more.className="tools-detail-truncated";more.textContent=idLocale?"Pratinjau dipotong; file proyek berisi isi lengkap.":"Preview truncated; the project file contains the full content.";detail.append(more);}
  }
  if(notes&&notes!==example){
    const notesTitle=document.createElement("span");notesTitle.className="tools-detail-label";
    notesTitle.textContent=item.kind==="guide"?(idLocale?"Catatan belajar":"Learning note"):(idLocale?"Penjelasan referensi":"Reference notes");
    const pre=document.createElement("pre");pre.className="tools-detail-code tools-detail-notes";pre.textContent=String(notes).slice(0,1800);
    detail.append(notesTitle,pre);
  }
  if(item.url){
    const source=document.createElement("a");source.href=item.url;source.target="_blank";source.rel="noopener noreferrer";
    source.className="tools-detail-source";source.textContent=idLocale?"Buka dokumentasi sumber ↗":"Open source documentation ↗";detail.append(source);
  }
  card.append(detail);
}
function renderTools(){
  const catalog=toolCatalog(),filters=$("#toolsCategoryFilters"),grid=$("#toolsCatalogGrid");
  if(!filters||!grid)return;
  const idLocale=activeLocale()==="id";
  const categories=Array.isArray(window.KernoToolCategories)?window.KernoToolCategories:[{id:"all",label:idLocale?"Semua":"All"}];
  const total=$("#toolsCatalogCount");if(total)total.textContent=catalog.length.toLocaleString(idLocale?"id-ID":"en-US");
  filters.innerHTML="";
  categories.forEach(category=>{
    const button=document.createElement("button");button.type="button";
    button.className="tools-filter"+(activeToolCategory===category.id?" active":"");
    button.textContent=idLocale?(category.label||category.id):(category.labelEn||category.label||category.id);
    button.setAttribute("aria-pressed",String(activeToolCategory===category.id));
    button.onclick=()=>{activeToolCategory=category.id;activeToolPage=1;activeToolDetailId="";renderTools();};filters.append(button);
  });
  const query=activeToolSearch.trim().toLowerCase();
  const matches=catalog.filter(item=>{
    if(activeToolCategory!=="all"&&item.category!==activeToolCategory)return false;
    if(!query)return true;
    return [item.title,item.titleId,item.titleEn,item.summary,item.summaryId,item.summaryEn,item.category,item.source,item.filename,item.kind,...(item.tags||[])].filter(Boolean).join(" ").toLowerCase().includes(query);
  });
  const visibleCount=Math.min(matches.length,activeToolPage*TOOLS_PAGE_SIZE);
  const result=$("#toolsResultCount");
  if(result)result.textContent=idLocale
    ?"Menampilkan "+visibleCount+" dari "+matches.length+" hasil · "+catalog.length+" aset terindeks"
    :"Showing "+visibleCount+" of "+matches.length+" results · "+catalog.length+" indexed assets";
  const more=$("#toolsLoadMoreButton");
  if(more){
    more.hidden=visibleCount>=matches.length;
    more.textContent=idLocale?"Muat "+Math.min(TOOLS_PAGE_SIZE,matches.length-visibleCount)+" aset lagi":"Load "+Math.min(TOOLS_PAGE_SIZE,matches.length-visibleCount)+" more assets";
  }
  grid.innerHTML="";
  if(!matches.length){
    const empty=document.createElement("div");empty.className="tools-empty-state";
    const title=document.createElement("strong");title.textContent=idLocale?"Tidak ada hasil yang cocok":"No matching results";
    const detail=document.createElement("p");detail.textContent=idLocale?"Coba kata kunci atau kategori lain.":"Try another search term or category.";
    empty.append(title,detail);grid.append(empty);return;
  }
  matches.slice(0,visibleCount).forEach(item=>{
    const card=document.createElement("article");card.className="tools-asset-card";
    const top=document.createElement("div");top.className="tools-asset-top";
    const type=document.createElement("span");type.className="tools-asset-type";
    type.textContent=item.kind==="template"?"TEMPLATE":item.kind==="snippet"?"ASSEMBLY / CODE":item.kind==="guide"?(idLocale?"CATATAN BELAJAR":"LEARNING NOTE"):"REFERENCE";
    const category=document.createElement("span");category.className="tools-asset-category";
    const categoryEntry=categories.find(entry=>entry.id===item.category);category.textContent=categoryEntry?(idLocale?categoryEntry.label:(categoryEntry.labelEn||categoryEntry.label)):item.category;
    top.append(type,category);
    const title=document.createElement("h3");title.textContent=(idLocale?item.titleId:item.titleEn)||item.title;
    const summary=document.createElement("p");summary.textContent=(idLocale?item.summaryId:item.summaryEn)||item.summary||"";
    const tags=document.createElement("div");tags.className="tools-asset-tags";
    (item.tags||[]).slice(0,4).forEach(tag=>{const chip=document.createElement("span");chip.textContent=tag;tags.append(chip);});
    const location=document.createElement("div");location.className="tools-asset-meta";
    const locationText=document.createElement("span");
    if(item.url)locationText.textContent=idLocale?"Sumber eksternal · HTTPS":"External source · HTTPS";
    else{
      const path=toolAssetFilePath(item);
      locationText.textContent=(idLocale?"File: ":"File: ")+path+" · "+toolAssetExtension(path);
    }
    location.append(locationText);
    const footer=document.createElement("div");footer.className="tools-asset-footer";
    const source=document.createElement("small");source.textContent=item.source||item.filename||"Kerno local";
    const detailButton=document.createElement("button");detailButton.type="button";detailButton.className="quiet-button tools-detail-button";
    detailButton.textContent=activeToolDetailId===item.id?(idLocale?"Tutup detail":"Hide details"):(idLocale?"Detail & lokasi":"Details & location");
    detailButton.setAttribute("aria-expanded",String(activeToolDetailId===item.id));
    detailButton.onclick=()=>{activeToolDetailId=activeToolDetailId===item.id?"":item.id;renderTools();};
    const action=document.createElement("button");action.type="button";action.className=item.url?"quiet-button":"primary-button small-button";
    action.textContent=item.url?(idLocale?"Buka dokumentasi ↗":"Open documentation ↗"):item.kind==="snippet"?(idLocale?"Sisipkan kode":"Insert code"):item.kind==="template"?(idLocale?"Buat berkas":"Create file"):(idLocale?"Buat catatan":"Create note");
    action.onclick=()=>useToolAsset(item.id);
    footer.append(source,detailButton,action);card.append(top,title,summary,tags,location,footer);
    if(activeToolDetailId===item.id)renderToolAssetDetails(item,card,idLocale);
    grid.append(card);
  });
}
function insertToolSnippet(content){
  if(!state.project||!state.activeFile)return false;
  syncEditor();
  const model=state.models[state.activeFile];
  if(state.editor&&model){
    const selection=state.editor.getSelection()||model.getFullModelRange();
    state.editor.executeEdits("kerno-tools-library",[{range:selection,text:content,forceMoveMarkers:true}]);
    state.editor.focus();state.project.files[state.activeFile]=model.getValue();
  }else{
    const editor=$("#plainEditor");if(!editor)return false;
    const start=Number.isInteger(editor.selectionStart)?editor.selectionStart:editor.value.length;
    const end=Number.isInteger(editor.selectionEnd)?editor.selectionEnd:start;
    editor.value=editor.value.slice(0,start)+content+editor.value.slice(end);
    editor.focus();editor.selectionStart=editor.selectionEnd=start+content.length;
    state.project.files[state.activeFile]=editor.value;plainCursor();
  }
  saveProject(true);renderTree();return true;
}
async function useToolAsset(id){
  const item=toolCatalog().find(entry=>entry.id===id);if(!item)return;
  if(item.url){
    try{const url=new URL(item.url);if(url.protocol!=="https:")throw Error("Only HTTPS documentation links are allowed.");window.open(url.href,"_blank","noopener,noreferrer");}
    catch(error){notify("Referensi tidak dapat dibuka",error.message,"error");}
    return;
  }
  if(!state.project){notify("Buka proyek terlebih dahulu","Template dan catatan akan ditambahkan ke proyek aktif.");return;}
  if(item.kind==="snippet"){
    if(!state.activeFile){
      const path=resolveSourcePath(toolAssetFilePath(item),null),created=await createProjectFile(path,item.content||"");
      if(created){notify("Snippet ditambahkan",created);switchWorkspace("source");}
      return;
    }
    if(insertToolSnippet(item.content||"")){notify("Snippet disisipkan",item.title+" → "+state.activeFile);switchWorkspace("source");}
    return;
  }
  let content=(activeLocale()==="id"?item.contentId:item.contentEn)||item.content||("# "+item.title+"\n\n"+(item.summary||"")+
    "\n\n## Catatan belajar\n\n- Catat prasyarat dan istilah utama.\n- Bandingkan dengan dokumentasi resmi.\n- Uji satu konsep pada proyek kecil sebelum mengintegrasikannya ke kernel.\n");
  if(item.kind==="reference"||item.kind==="guide"){
    const idLocale=activeLocale()==="id";
    const detail=idLocale?item.detailId:item.detailEn;
    const extension=item.fileExtension||toolAssetExtension(toolAssetFilePath(item));
    content+="\n\n## "+(idLocale?"Detail teknis":"Technical details")+"\n\n"+(detail||item.summary||"");
    const marker=String.fromCharCode(96);
    content+="\n\n## "+(idLocale?"Lokasi berkas di proyek":"Project file location")+"\n\n- **Path:** "+marker+toolAssetFilePath(item)+marker+"\n- **Ekstensi:** "+marker+extension+marker+"\n- **Kategori:** "+item.category+"\n- **Sumber:** "+(item.source||"Kerno local")+"\n";
  }
  if(item.exampleCode&&item.kind!=="template"&&item.kind!=="snippet"){
    const codeLanguage=item.id.startsWith("x86-")?"nasm":item.id.startsWith("a64-")?"asm":item.id.startsWith("riscv-")?"asm":String(item.filename||"").endsWith(".asm")?"nasm":"text";
    const fence=String.fromCharCode(96).repeat(3);
    content+="\n\n## "+(activeLocale()==="id"?"Contoh kode":"Code example")+"\n\n"+fence+codeLanguage+"\n"+String(item.exampleCode).replace(/\\n/g,"\n").trimEnd()+"\n"+fence+"\n";
  }
  const suggested=item.filename||(item.kind==="guide"?"docs/learning/"+safeName(item.id)+".md":"docs/references/"+safeName(item.id)+".md");
  const path=resolveSourcePath(suggested,null);
  const created=await createProjectFile(path,content);
  if(created){notify(item.kind==="guide"?"Catatan belajar dibuat":item.kind==="reference"?"Catatan referensi dibuat":"Template ditambahkan",created);switchWorkspace("source");}
}
function clearToolsSearch(){activeToolSearch="";activeToolPage=1;activeToolDetailId="";const input=$("#toolsSearchInput");if(input)input.value="";renderTools();}
function switchWorkspace(name){
  ["source","machine","tools","build"].forEach(view=>$("#"+view+"Workspace").classList.toggle("hidden",view!==name));
  $$(".workspace-nav-item").forEach(button=>button.classList.toggle("active",button.dataset.workspace===name));
  if(name==="machine"&&!state.localConnected)renderMachineEmpty(tr("connectQemuPrompt"));
  if(name==="tools")renderTools();
  if(name==="build")renderBuild();
  if(name==="source"){state.editor&&state.editor.layout();state.splitEditor&&state.splitEditor.layout();}
}
function renderMachineEmpty(msg){const v=$("#machineViewport");v.innerHTML='<div class="viewport-empty"><div class="monitor-glyph">▣</div><strong></strong><p></p><span class="viewport-hint">QEMU / VNC OUTPUT</span></div>';$("strong",v).textContent=tr("noMachineSession");$("p",v).textContent=msg||tr("connectQemuPrompt");}
function setServiceStatus(on,msg){
  state.localConnected=on;
  $("#qemuStatusText").textContent=msg;
  $(".machine-status").classList.toggle("connected",on);
  $("#qemuStatusDot").style.background=on?"#77c99c":"#c58f62";
  $("#machineControlNote").textContent=on
    ?"Local service is reachable. QEMU runs on this computer through the native Local Agent."
    :"Local Agent is not connected. Start it on this computer and check the endpoint and pairing token.";
}
function localServiceGuidance(error){
  const message=String(error&&error.message||error||"Unknown connection error.");
  const url=String(state.settings.localServiceUrl||"http://127.0.0.1:8765");
  if(/pairing token is missing/i.test(message)||!String(state.settings.localServiceToken||"").trim())
    return activeLocale()==="id"
      ?"Token pairing belum diisi. Jalankan local-agent/start-local-agent.bat (Windows) atau start-local-agent.sh (Linux/macOS), lalu salin token dari terminal ke Pengaturan → Lanjutan → Pairing token."
      :"The pairing token is missing. Start local-agent/start-local-agent.bat (Windows) or start-local-agent.sh (Linux/macOS), then paste the terminal token into Settings → Advanced → Pairing token.";
  if(error&&error.status===401)
    return activeLocale()==="id"?"Local Agent merespons, tetapi token pairing salah/kedaluwarsa. Salin ulang token dari terminal Local Agent.":"The Local Agent responded, but the pairing token is invalid or outdated. Copy the current token from its terminal.";
  if(error&&error.status===403)
    return activeLocale()==="id"?"Local Agent menolak origin website ini. Restart Local Agent versi 0.4.0 atau tambahkan origin Kerno yang tepat ke KERNO_ALLOWED_ORIGINS.":"The Local Agent rejected this website origin. Restart Local Agent 0.4.0 or add this exact Kerno origin to KERNO_ALLOWED_ORIGINS.";
  if(error&&error.status===404)
    return activeLocale()==="id"?"Endpoint impor ISO tidak tersedia pada Local Agent yang sedang berjalan. Perbarui folder local-agent dari repository Kerno, hentikan proses lama, lalu jalankan kembali start-local-agent.bat atau start-local-agent.sh.":"The running Local Agent does not provide the ISO import endpoint. Update the local-agent folder from the Kerno repository, stop the old process, and restart start-local-agent.bat or start-local-agent.sh.";
  if(/cannot reach|failed to fetch|networkerror/i.test(message))
    return activeLocale()==="id"
      ?"Tidak ada respons dari "+url+". Pastikan Local Agent sedang berjalan pada komputer yang membuka browser. Jika terminal sudah aktif, perbarui/restart Local Agent 0.4.0 agar aturan CORS preview Kerno terbaru diterapkan."
      :"No response from "+url+". Make sure the Local Agent is running on the same computer as this browser. If its terminal is already open, update/restart Local Agent 0.4.0 to apply the current Kerno preview CORS policy.";
  if(/timed out|timeout/i.test(message))
    return activeLocale()==="id"?"Local Agent tidak merespons dalam batas waktu. Periksa terminal, endpoint, dan proses lain yang memakai port 8765.":"The Local Agent did not respond before the timeout. Check its terminal, endpoint and any process already using port 8765.";
  return message;
}
async function testService(){
  try{
    KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);
    const h=await KernoLocalService.health();
    setServiceStatus(true,"Local service connected · API "+(h.apiVersion||"unknown"));
    if($("#localServiceResult"))$("#localServiceResult").textContent="Connected · API "+(h.apiVersion||"unknown");
    notify("Local service connected","Native build and QEMU capabilities depend on tools installed on this computer.");
    return true;
  }catch(error){
    const guidance=localServiceGuidance(error);
    setServiceStatus(false,"Local service unavailable");
    $("#machineControlNote").textContent=guidance;
    if($("#localServiceResult"))$("#localServiceResult").textContent="Unavailable · "+guidance;
    notify(activeLocale()==="id"?"Local Service belum terhubung":"Local Service unavailable",guidance,"error");
    return false;
  }
}
function stopQemuPolling(){
  if(state.qemuPollTimer){clearInterval(state.qemuPollTimer);state.qemuPollTimer=null;}
}
async function pollQemuStatus(){
  if(!state.localConnected)return;
  try{
    const result=await KernoLocalService.emulatorStatus();
    if(result.status==="running"){
      const wasRunning=state.qemuRunning;state.qemuRunning=true;state.runningMachineProfileId=state.project&&state.project.activeMachineId||null;if(!wasRunning)renderMachine();
      setServiceStatus(true,state.kernelEntryConfirmed?"QEMU running · kernel entry confirmed":"QEMU running · checking kernel entry");
      if(result.displayUrl&&state.currentDisplayUrl!==result.displayUrl)showDisplay(result.displayUrl);
      const serial=String(result.serialOutput||"");
      if(serial!==state.lastSerialOutput){
        state.lastSerialOutput=serial;
        $("#serialOutput").textContent=serial||"Waiting for serial output…";
        const consolePanel=$("#serialOutput");if(consolePanel)consolePanel.scrollTop=consolePanel.scrollHeight;
        verifyBootMarker(serial);
      }
      if(!state.kernelEntryConfirmed){
        const serialEnabled=((state.project&&state.project.config&&state.project.config.diagnostics)||{}).serialBackend!=="null";
        if(serialEnabled&&state.qemuStartedAt&&Date.now()-state.qemuStartedAt>30000&&!state.qemuBootTimeoutShown){
          state.qemuBootTimeoutShown=true;
          $("#buildStateLabel").textContent="KERNEL ENTRY NOT CONFIRMED";
          notify("Kernel entry not confirmed","QEMU is running but the expected serial marker has not appeared. Inspect GRUB and COM1 output.","error");
        }
      }
      $("#stopQemuButton").disabled=false;
      $("#startQemuButton").disabled=true;
    }else{
      const wasRunning=state.qemuRunning;state.qemuRunning=false;state.runningMachineProfileId=null;if(wasRunning)renderMachine();
      stopQemuPolling();
      if(window.KernoNoVNC)window.KernoNoVNC.disconnect();
      state.currentDisplayUrl="";
      state.lastSerialOutput="";
      state.qemuStartedAt=0;
      state.qemuBootTimeoutShown=false;
      if(!state.kernelEntryConfirmed)$("#buildStateLabel").textContent="QEMU STOPPED · KERNEL ENTRY NOT CONFIRMED";
      $("#serialOutput").textContent="QEMU is stopped. No serial output is available.";
      renderMachineEmpty("Local service connected; no QEMU guest is running.");
      setServiceStatus(true,"Service connected · machine stopped");
      $("#startQemuButton").disabled=false;
      $("#stopQemuButton").disabled=true;
    }
  }catch(error){
    stopQemuPolling();
    setServiceStatus(false,"Local service disconnected");
    $("#machineControlNote").textContent=error.message;
    $("#startQemuButton").disabled=true;
    $("#stopQemuButton").disabled=true;
  }
}
function startQemuPolling(){
  if(state.qemuPollTimer)return;
  pollQemuStatus();
  state.qemuPollTimer=window.setInterval(pollQemuStatus,1500);
}

async function connectService(){
  if(!await testService())return;
  await pollQemuStatus();
  if(state.localConnected){
    try{
      const status=await KernoLocalService.emulatorStatus();
      if(status.status==="running")startQemuPolling();
      else renderMachineEmpty("Local service connected; no QEMU guest is running.");
    }catch(error){notify("Could not read emulator status",error.message);}
  }
}
function showDisplay(value){
  let url;
  try{url=new URL(value);}catch(_){notify("Invalid emulator display URL");return;}
  const host=url.hostname.replace(/^\[|\]$/g,"");
  if(!["localhost","127.0.0.1","::1"].includes(host)||!["ws:","wss:","http:","https:"].includes(url.protocol)){
    notify("Display URL rejected","The QEMU display must use a loopback address.");return;
  }
  if(state.currentDisplayUrl===url.href)return;
  if(window.KernoNoVNC)window.KernoNoVNC.disconnect();
  state.currentDisplayUrl=url.href;
  const viewport=$("#machineViewport");
  viewport.innerHTML="";
  if(url.protocol==="ws:"||url.protocol==="wss:"){
    if(!window.KernoNoVNC){
      const error=document.createElement("p");
      error.className="viewport-error";
      error.textContent="noVNC client is not loaded. Check the CDN connection and reload Kerno.";
      viewport.append(error);return;
    }
    try{window.KernoNoVNC.connect(viewport,url.href,status=>{$("#qemuStatusText").textContent=status;});}
    catch(error){notify("Could not attach QEMU display",error.message);}
    return;
  }
  const frame=document.createElement("iframe");
  frame.src=url.href;frame.title="QEMU guest display";
  frame.setAttribute("sandbox","allow-scripts allow-same-origin");
  viewport.append(frame);
}
async function startQemu(){
  if(!state.project)return;
  if(state.isoArtifact&&state.isoArtifact.kind==="imported-iso"&&(!state.isoReport||!state.isoReport.bootableBios)){
    notify(activeLocale()==="id"?"ISO tidak dapat boot melalui BIOS":"ISO cannot boot through BIOS",activeLocale()==="id"?"Image dikenali, tetapi katalog boot El Torito x86 BIOS tidak valid/tersedia. Pilih image BIOS bootable atau bangun ISO native Kerno.":"The image is recognized, but a valid x86 BIOS El Torito boot entry is not available. Choose a BIOS-bootable image or build a native Kerno ISO.","error");
    return;
  }
  if(!state.localConnected&&!await testService())return;
  $("#startQemuButton").disabled=true;
  try{
    const requestPayload=payload();
    if(state.isoArtifact&&state.isoArtifact.id)requestPayload.buildArtifact=state.isoArtifact;
    const result=await KernoLocalService.startEmulator(requestPayload,state.settings);
    if(result.status!=="running"&&!result.displayUrl)throw Error(result.message||"The service did not confirm a running QEMU guest.");
    state.kernelEntryConfirmed=false;state.qemuRunning=true;state.runningMachineProfileId=state.project.activeMachineId;
    state.qemuStartedAt=Date.now();
    state.qemuBootTimeoutShown=false;
    setServiceStatus(true,"QEMU process running · awaiting kernel entry");
    if(result.displayUrl)showDisplay(result.displayUrl);
    state.lastSerialOutput=String(result.serialOutput||"");
    verifyBootMarker(state.lastSerialOutput);
    $("#serialOutput").textContent=state.lastSerialOutput||"Waiting for serial output…";
    $("#stopQemuButton").disabled=false;
    if(Array.isArray(result.healthChecks))renderBuildHealth(result.healthChecks,false);
    startQemuPolling();
    notify("QEMU session started","Process confirmed. Kerno will verify kernel entry using the serial marker.");
  }catch(error){
    $("#startQemuButton").disabled=false;
    notify("QEMU could not start",error.message);
  }
}
async function stopQemu(){
  if(!state.localConnected){notify("Local service is not connected");return;}
  $("#stopQemuButton").disabled=true;
  try{
    const result=await KernoLocalService.stopEmulator();
    if(result.status&&result.status!=="stopped")throw Error(result.message||"The service did not confirm process termination.");
    stopQemuPolling();
    if(window.KernoNoVNC)window.KernoNoVNC.disconnect();
    state.currentDisplayUrl="";
    state.lastSerialOutput="";
    state.kernelEntryConfirmed=false;state.qemuRunning=false;state.runningMachineProfileId=null;
    state.qemuStartedAt=0;
    state.qemuBootTimeoutShown=false;
    $("#serialOutput").textContent="QEMU stopped. Serial output is closed.";
    renderMachineEmpty("QEMU was stopped by Kerno Local Service.");
    renderMachine();
    setServiceStatus(true,"Service connected · machine stopped");
    $("#startQemuButton").disabled=false;
    notify("QEMU stopped");
  }catch(error){
    $("#stopQemuButton").disabled=false;
    notify("Could not stop QEMU",error.message);
  }
}
function payload(){syncEditor();return {id:state.project.id,name:state.project.name,config:state.project.config,files:state.project.files};}
function renderBuildHealth(checks,building=false){
  const host=$("#buildHealthChecks");
  if(!host)return;
  host.innerHTML="";
  if(building){
    const note=document.createElement("p");note.className="build-health-note";
    note.textContent="Build submitted to Kerno Local Service. Waiting for the native pipeline to return its phase-by-phase checks; no simulated progress is shown.";
    host.append(note);
    return;
  }
  const entries=Array.isArray(checks)?checks:[];
  if(!entries.length){
    const empty=document.createElement("p");empty.className="build-health-note";
    empty.textContent="The Local Agent did not return build health checks. This result cannot be treated as an ISO validation report.";
    host.append(empty);return;
  }
  const heading=document.createElement("div");heading.className="build-health-heading";
  const title=document.createElement("strong");title.textContent="BUILD HEALTH REPORT";
  const count=document.createElement("span");
  const failed=entries.filter(item=>item.status==="failed").length;
  const passed=entries.filter(item=>item.status==="passed").length;
  const warnings=entries.filter(item=>item.status==="warning").length;
  count.textContent=passed+" passed · "+warnings+" warning · "+failed+" failed";
  heading.append(title,count);host.append(heading);
  entries.forEach(item=>{
    const row=document.createElement("div");row.className="build-health-row "+(item.status||"pending");
    const mark=document.createElement("span");mark.className="build-health-mark";
    mark.textContent=item.status==="passed"?"✓":item.status==="failed"?"!":item.status==="warning"?"△":"·";
    const copy=document.createElement("div");copy.className="build-health-copy";
    const name=document.createElement("strong");name.textContent=item.stage||"Unnamed check";
    const detail=document.createElement("small");detail.textContent=item.detail||item.status||"No detail";
    copy.append(name,detail);row.append(mark,copy);host.append(row);
  });
}
function buildHealthIsComplete(checks){
  if(!Array.isArray(checks)||checks.some(item=>item.status==="failed"))return false;
  const passed=new Set(checks.filter(item=>item.status==="passed").map(item=>item.stage));
  return [
    "Project manifest and target","Native toolchain health","Assembly",
    "Freestanding C/C++ compilation","ELF64 x86_64 linking and entry validation",
    "Multiboot2 header validation","ISO9660 filesystem","El Torito BIOS boot catalog",
    "ISO boot-file layout","Artifact integrity"
  ].every(stage=>passed.has(stage));
}
function verifyBootMarker(serial){
  if(!state.kernelEntryConfirmed&&/KERNO:\s*kernel entry reached\./i.test(String(serial||""))){
    state.kernelEntryConfirmed=true;
    $("#buildStateLabel").textContent="KERNEL ENTRY CONFIRMED";
    notify("Kernel entry confirmed","The guest emitted the expected COM1 startup marker.");
  }
}
function renderArtifactDownload(artifact){
  const host=$("#artifactDownloads");
  if(!host)return;
  host.innerHTML="";
  if(!artifact||!artifact.id)return;
  const button=document.createElement("button");
  button.type="button";
  button.className="artifact-download-link";
  button.textContent="Download ISO artifact · "+(artifact.name||"kernel.iso");
  button.addEventListener("click",async()=>{
    button.disabled=true;
    button.textContent="Preparing ISO download…";
    try{
      KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);
      const blob=await KernoLocalService.downloadArtifact(artifact.id);
      if(artifact.sha256&&window.crypto&&crypto.subtle){
        const digest=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
        const actual=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
        if(actual.toLowerCase()!==String(artifact.sha256).toLowerCase())throw Error("Downloaded ISO checksum does not match the registered artifact.");
      }
      download(blob,artifact.name||"kerno-kernel.iso");
      button.textContent="ISO downloaded · "+(artifact.name||"kernel.iso");
      notify("ISO artifact downloaded",artifact.name||"Kernel image");
    }catch(error){
      button.textContent="Retry ISO download";
      notify("ISO download failed",error.message);
    }finally{button.disabled=false;}
  });
  host.append(button);
}

function showIsoImportReport(title,detail,kind){
  const host=$("#isoImportReport");if(!host)return;
  host.innerHTML="";
  const mark=document.createElement("span");mark.className="iso-import-report-mark";mark.textContent=kind==="error"?"!":kind==="success"?"✓":"i";
  const copy=document.createElement("div");copy.className="iso-import-report-copy";
  const heading=document.createElement("strong");heading.textContent=title;
  const message=document.createElement("p");message.textContent=detail||"";
  copy.append(heading,message);host.append(mark,copy);host.classList.toggle("is-error",kind==="error");host.classList.toggle("is-success",kind==="success");
}
function setPendingIsoFile(file){
  pendingIsoFile=file||null;
  const label=$("#isoImportSelectedFile"),button=$("#importIsoButton");
  if(!label||!button)return;
  label.innerHTML="";
  const name=document.createElement("strong"),detail=document.createElement("small");
  if(!pendingIsoFile){
    name.textContent=tr("isoImport.noFile");detail.textContent=tr("isoImport.fileHint");button.disabled=true;
  }else{
    name.textContent=pendingIsoFile.name||"selected-image.iso";
    detail.textContent=formatBytes(pendingIsoFile.size)+" · "+(pendingIsoFile.type||"application/octet-stream")+" · "+(pendingIsoFile.size>8*1024*1024*1024?"Exceeds 8 GiB limit":"Ready for local inspection");
    button.disabled=!pendingIsoFile.size||pendingIsoFile.size>8*1024*1024*1024;
  }
  label.append(name,detail);
  $("#launchImportedIsoButton").hidden=true;
}
function renderIsoImportReport(report,artifact){
  const host=$("#isoImportReport");if(!host||!report)return;
  host.innerHTML="";
  const mark=document.createElement("span");mark.className="iso-import-report-mark";mark.textContent=report.bootableBios?"✓":"i";
  const copy=document.createElement("div");copy.className="iso-import-report-copy";
  const heading=document.createElement("strong");heading.textContent=report.bootableBios
    ?(activeLocale()==="id"?"ISO dikenali · entry BIOS terdeteksi":"ISO recognized · BIOS entry detected")
    :(activeLocale()==="id"?"ISO dikenali · boot entry BIOS tidak tersedia":"ISO recognized · no BIOS boot entry");
  copy.append(heading);
  const summary=document.createElement("div");summary.className="iso-import-summary-grid";
  const fields=[
    [activeLocale()==="id"?"Format":"Format",report.format||"Unknown"],
    [activeLocale()==="id"?"Volume ID":"Volume ID",report.volumeId||"(unnamed)"],
    [activeLocale()==="id"?"System ID":"System ID",report.systemId||"(not set)"],
    [activeLocale()==="id"?"Ukuran":"Image size",formatBytes(report.sizeBytes||0)],
    [activeLocale()==="id"?"Logical block":"Logical block",String(report.logicalBlockSizeBytes||report.sectorSizeBytes||"—")+" bytes"],
    [activeLocale()==="id"?"Jumlah sektor":"Sector count",Number(report.sectorCount||0).toLocaleString()],
    [activeLocale()==="id"?"Jumlah file":"File count",report.fileInventoryAvailable?Number(report.fileCount||0).toLocaleString():(activeLocale()==="id"?"Belum dipindai":"Not scanned")],
    [activeLocale()==="id"?"Boot catalog":"Boot catalog",report.elToritoCatalogValid?(report.elToritoPlatform||"Valid"):"Not valid / absent"],
    [activeLocale()==="id"?"Boot image LBA":"Boot image LBA",report.bootImageLba==null?"—":String(report.bootImageLba)],
    [activeLocale()==="id"?"Virtual sector dimuat":"Virtual load sectors",report.bootImageSectorCount512==null?"—":String(report.bootImageSectorCount512)+" × 512 B"],
    [activeLocale()==="id"?"Ukuran load image":"Boot image load size",report.bootImageBytes==null?"—":formatBytes(report.bootImageBytes)],
    [activeLocale()==="id"?"Boot BIOS":"BIOS boot",report.bootableBios?(activeLocale()==="id"?"Entry terdeteksi · perlu uji QEMU":"Entry detected · QEMU test required"):(activeLocale()==="id"?"Entry tidak tersedia":"Entry not available")]
  ];
  fields.forEach(([label,value])=>{const cell=document.createElement("div"),key=document.createElement("small"),val=document.createElement("strong");key.textContent=label;val.textContent=String(value);cell.append(key,val);summary.append(cell);});
  copy.append(summary);
  const reason=document.createElement("p");reason.textContent=report.bootabilityReason||"";copy.append(reason);
  if(artifact&&artifact.sha256){
    const checksum=document.createElement("code");checksum.className="iso-import-checksum";checksum.textContent="SHA-256 · "+artifact.sha256;copy.append(checksum);
  }
  if(!report.fileInventoryAvailable){const warning=document.createElement("p");warning.className="iso-import-inventory-warning";warning.textContent=activeLocale()==="id"?"Daftar file dan ekstensi di dalam ISO belum dipindai: pasang xorriso di komputer Local Agent untuk mengaktifkan inventaris isi ISO.":"The ISO file and extension inventory was not scanned: install xorriso on the Local Agent host to enable content inventory.";copy.append(warning);}
  if(report.extensionCounts&&report.extensionCounts.length){
    const extHeading=document.createElement("strong");extHeading.className="iso-import-subheading";extHeading.textContent=activeLocale()==="id"?"Ekstensi yang ditemukan":"Detected file extensions";
    const extList=document.createElement("div");extList.className="iso-import-extensions";
    report.extensionCounts.slice(0,12).forEach(entry=>{const chip=document.createElement("span");chip.textContent=entry.extension+" · "+entry.count;extList.append(chip);});
    copy.append(extHeading,extList);
  }
  if(report.fileSample&&report.fileSample.length){
    const filesHeading=document.createElement("strong");filesHeading.className="iso-import-subheading";filesHeading.textContent=activeLocale()==="id"?"Contoh path di dalam ISO":"Sample paths inside the ISO";
    const files=document.createElement("pre");files.className="iso-import-file-list";files.textContent=report.fileSample.slice(0,24).join("\n")+(report.fileCount>24?"\n…":"");
    copy.append(filesHeading,files);
  }
  const storage=document.createElement("p");storage.className="iso-import-storage-note";
  storage.textContent=activeLocale()==="id"
    ?"Salinan impor disimpan oleh Local Agent di ~/.kerno-local/artifacts (Windows: %USERPROFILE%\\.kerno-local\\artifacts). Image ini ditautkan ke proyek aktif sebagai artefak QEMU; isi binary ISO tidak diubah menjadi source C/C++/Assembly."
    :"The imported copy is stored by Local Agent in ~/.kerno-local/artifacts (Windows: %USERPROFILE%\\.kerno-local\\artifacts). It is attached to the active project as a QEMU artifact; binary ISO contents are not decompiled into C/C++/Assembly source.";
  copy.append(storage);host.append(mark,copy);
  host.classList.toggle("is-error",false);host.classList.toggle("is-success",!!report.bootableBios);
  $("#launchImportedIsoButton").hidden=!report.bootableBios;
}
async function importSelectedIso(){
  if(!state.project){notify(activeLocale()==="id"?"Buka proyek terlebih dahulu":"Open a project first","ISO will be attached to the active project's Local Agent artifact list.","error");return;}
  if(!pendingIsoFile){notify("Choose an ISO file first");return;}
  if(pendingIsoFile.size>8*1024*1024*1024){notify("ISO exceeds the 8 GiB import limit");return;}
  const button=$("#importIsoButton"),chooser=$("#chooseIsoImportButton");
  button.disabled=true;chooser.disabled=true;button.textContent=activeLocale()==="id"?"Mengunggah & memeriksa…":"Uploading & inspecting…";
  showIsoImportReport(activeLocale()==="id"?"Memeriksa ISO di komputer ini":"Inspecting ISO on this computer",activeLocale()==="id"?"File dialirkan ke Kerno Local Service. Validasi format dan boot catalog dilakukan di komputer host.":"The file is streamed to Kerno Local Service. Format and boot-catalog validation run on the host computer.","info");
  try{
    if(!state.localConnected&&!await testService()){showIsoImportReport(activeLocale()==="id"?"Local Service belum terhubung":"Local Service is not connected",localServiceGuidance(new Error("Cannot reach Kerno Local Service.")),"error");return;}
    KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);
    const result=await KernoLocalService.importIso(pendingIsoFile,state.project.id);
    if(!result.report||!result.artifact)throw new Error("The Local Agent returned an incomplete ISO report.");
    const keptBootTarget=!!(state.isoArtifact&&(!state.isoReport||state.isoReport.bootableBios));
    if(result.report.bootableBios||!state.isoArtifact){
      state.isoArtifact=result.artifact;state.isoReport=result.report;
    }
    renderArtifactDownload(result.artifact);
    renderIsoImportReport(result.report,result.artifact);
    if(result.report.bootableBios){
      notify(activeLocale()==="id"?"ISO BIOS berhasil dikenali":"BIOS-bootable ISO recognized",result.artifact.name+" · "+formatBytes(result.artifact.sizeBytes));
    }else{
      if(keptBootTarget&&state.isoArtifact&&state.isoArtifact.id!==result.artifact.id){
        $("#launchImportedIsoButton").hidden=!(state.isoArtifact.kind==="imported-iso"&&state.isoReport&&state.isoReport.bootableBios);
        showIsoImportReport(activeLocale()==="id"?"ISO data berhasil diimpor":"Data ISO imported",result.report.bootabilityReason+(activeLocale()==="id"?" Target ISO boot sebelumnya tetap dipertahankan.":" The previous bootable ISO remains the active QEMU target."),"warning");
      }
      notify(activeLocale()==="id"?"ISO dikenali, tetapi bukan boot BIOS":"ISO recognized, but not BIOS-bootable",result.report.bootabilityReason,"error");
    }
  }catch(error){
    const guidance=localServiceGuidance(error);
    const previousBootTarget=!!(state.isoArtifact&&(!state.isoReport||state.isoReport.bootableBios));
    $("#launchImportedIsoButton").hidden=!(state.isoArtifact&&state.isoArtifact.kind==="imported-iso"&&state.isoReport&&state.isoReport.bootableBios);
    showIsoImportReport(activeLocale()==="id"?"Impor ISO gagal":"ISO import failed",guidance+(previousBootTarget?(activeLocale()==="id"?" Target ISO yang sebelumnya tervalidasi tetap aktif.":" The previously validated ISO target remains active."):""),"error");
    notify(activeLocale()==="id"?"Impor ISO gagal":"ISO import failed",guidance,"error");
  }finally{
    button.disabled=!pendingIsoFile||pendingIsoFile.size>8*1024*1024*1024;
    chooser.disabled=false;
    button.textContent=tr("isoImport.import");
  }
}
async function launchImportedIso(){
  if(!state.isoArtifact||!state.isoReport||!state.isoReport.bootableBios){
    notify(activeLocale()==="id"?"ISO belum siap untuk boot BIOS":"ISO is not ready for BIOS boot","Import and validate a BIOS-bootable ISO first.","error");return;
  }
  switchWorkspace("machine");
  await startQemu();
}
async function nativeBuild(bootAfter){
  if(!state.project)return;
  if(!state.localConnected&&!await testService())return;
  $("#runBuildButton").disabled=true;
  $("#buildProjectButton").disabled=true;
  $("#buildStateLabel").textContent="BUILDING · HEALTH CHECKS";
  $("#buildHealthChecks").classList.add("is-building");
  renderBuildHealth([],true);
  $("#buildLog").textContent="Submitting native build request to Kerno Local Service…\\n";
  try{
    const result=await KernoLocalService.build(payload(),state.settings);
    const status=String(result.status||"").toLowerCase();
    renderBuildHealth(result.healthChecks||[],false);
    if(!["success","failed","cancelled"].includes(status))throw Error("Build service returned an unknown terminal status.");
    $("#buildStateLabel").textContent=status.toUpperCase();
    $("#buildLog").textContent=(result.log||result.message||"Build "+status)+"\\n";
    if(status!=="success"){
      notify("Native build "+status,result.message||"Review the build health report.","error");
      return;
    }
    if(!result.artifact){
      $("#buildStateLabel").textContent="ARTIFACT MISSING";
      throw Error("The service reported success but did not return a verified artifact.");
    }
    if(!buildHealthIsComplete(result.healthChecks)){
      $("#buildStateLabel").textContent="HEALTH CHECK INCOMPLETE";
      throw Error("The Local Agent reported success without every required kernel and ISO health check passing.");
    }
    if(!/^[a-f0-9]{64}$/i.test(String(result.artifact.sha256||""))){
      $("#buildStateLabel").textContent="CHECKSUM MISSING";
      throw Error("The Local Agent did not return a valid SHA-256 checksum for the ISO.");
    }
    state.isoArtifact=result.artifact;state.isoReport=null;$("#launchImportedIsoButton").hidden=true;
    notify("Native build completed",result.artifact.name||"Artifact returned by Kerno Local Service.");
    $("#buildLog").textContent+="Verified artifact: "+(result.artifact.name||"unnamed")+" ("+Number(result.artifact.sizeBytes||0)+" bytes)\\n";
    renderArtifactDownload(result.artifact);
    if(bootAfter){
      $("#buildLog").textContent+="Starting the configured QEMU machine…\\n";
      const boot=await KernoLocalService.startEmulator(Object.assign(payload(),{buildArtifact:result.artifact}),state.settings);
      if(boot.status!=="running"&&!boot.displayUrl)throw Error(boot.message||"Build succeeded, but QEMU did not confirm a running guest.");
      state.qemuStartedAt=Date.now();
      state.qemuBootTimeoutShown=false;
      setServiceStatus(true,"QEMU process running · awaiting kernel entry");
      if(boot.displayUrl)showDisplay(boot.displayUrl);
      state.lastSerialOutput=String(boot.serialOutput||"");
      state.kernelEntryConfirmed=false;
      verifyBootMarker(state.lastSerialOutput);
      $("#serialOutput").textContent=state.lastSerialOutput||"Waiting for serial output…";
      $("#startQemuButton").disabled=true;
      $("#stopQemuButton").disabled=false;
      if(Array.isArray(boot.healthChecks))renderBuildHealth((result.healthChecks||[]).concat(boot.healthChecks),false);
      startQemuPolling();
      $("#buildLog").textContent+="QEMU process is running. Waiting for the kernel COM1 entry marker.\\n";
      if(!state.kernelEntryConfirmed)$("#buildStateLabel").textContent="QEMU RUNNING · AWAITING KERNEL ENTRY";
      switchWorkspace("machine");
      notify("QEMU session started","Process confirmed. Kernel entry will be verified from serial output.");
    }
  }catch(error){
    $("#buildStateLabel").textContent="OPERATION ERROR";
    $("#buildLog").textContent+="\\n"+error.message;
    notify("Build / Boot operation failed",error.message);
  }finally{
    $("#runBuildButton").disabled=false;
    $("#buildProjectButton").disabled=false;
  }
}
async function checkToolchain(){
  const host=$("#toolchainResult");if(!host)return;
  host.textContent="Scanning tools on the connected host…";
  try{
    KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);
    const result=await KernoLocalService.toolchain(state.settings);
    const tools=Object.entries(result.tools||{});
    const available=tools.filter(([,value])=>value&&value.available);
    const missing=tools.filter(([,value])=>!value||!value.available);
    host.textContent=available.length+" available · "+missing.length+" missing";
    const details=document.createElement("div");details.className="toolchain-results";
    tools.forEach(([name,value])=>{
      const line=document.createElement("div");line.className="toolchain-result-row";
      const label=document.createElement("strong");label.textContent=name;
      const status=document.createElement("span");
      status.textContent=value&&value.available?"Available · "+(value.version||value.path||"detected"):"Missing · "+((value&&value.command)||"not configured");
      status.className=value&&value.available?"tool-found":"tool-missing";
      line.append(label,status);details.append(line);
    });
    host.append(details);
  }catch(error){host.textContent="Unavailable · "+error.message;}
}

async function scanHostPc(){
  const host=$("#hostDiagnosticsResult"),status=$("#hostDiagnosticsStatus");
  if(!host||!status)return;
  host.textContent="Scanning host hardware, runtime and PATH…";status.textContent="Scanning…";
  try{
    KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);
    const data=await KernoLocalService.hostDiagnostics(state.settings),memory=data.memory||{};
    const items=[
      ["Operating system",data.platform||data.system||"Unknown"],
      ["CPU architecture",data.machine||"Unknown"],
      ["Processor",String(data.processor||"Not reported")+" · "+String(data.logicalCpus||"—")+" logical CPUs"],
      ["Physical memory",memory.totalMiB==null?"Not reported":formatBytes(memory.totalMiB*1048576)+" total · "+formatBytes((memory.availableMiB||0)*1048576)+" available"],
      ["Python runtime",data.pythonVersion||"Unknown"],
      ["Command environment",data.commandPrompt||"Unknown"]
    ];
    host.innerHTML="";
    const grid=document.createElement("div");grid.className="host-summary-grid";
    items.forEach(([label,value])=>{const card=document.createElement("div");card.className="host-summary-card";const small=document.createElement("small");small.textContent=label;const strong=document.createElement("strong");strong.textContent=value;card.append(small,strong);grid.append(card);});
    host.append(grid);
    const heading=document.createElement("h4");heading.className="host-tools-heading";heading.textContent="Detected native tools";host.append(heading);
    const tools=document.createElement("div");tools.className="host-tool-chips";
    Object.entries(data.toolchain||{}).forEach(([name,tool])=>{const chip=document.createElement("span");chip.className="host-tool-chip "+(tool&&tool.available?"available":"missing");chip.textContent=name+(tool&&tool.available?" · ready":" · missing");chip.title=tool&&tool.path?tool.path:(tool&&tool.command)||name;tools.append(chip);});
    host.append(tools);status.textContent="Host scan completed";
    notify("PC diagnostics completed",String(data.system||"Host")+" · "+String(data.logicalCpus||"")+" logical CPUs");
  }catch(error){host.textContent="Host scan unavailable · "+error.message;status.textContent="Service unavailable";notify("PC diagnostics unavailable",error.message,"error");}
}
async function copyCommandPromptChecks(){
  const commands=["@echo off","echo Kerno host and toolchain diagnostics","echo ===================================","where python 2>nul && python --version","where nasm 2>nul && nasm --version","where x86_64-elf-gcc 2>nul && x86_64-elf-gcc --version","where x86_64-elf-g++ 2>nul && x86_64-elf-g++ --version","where x86_64-elf-ld 2>nul","where grub-mkrescue 2>nul && grub-mkrescue --version","where xorriso 2>nul && xorriso --version","where qemu-system-x86_64 2>nul && qemu-system-x86_64 --version","echo.","echo Install missing tools from their official sources and ensure their bin folders are on PATH.","pause"].join("\r\n");
  try{
    if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(commands);
    else{const temp=document.createElement("textarea");temp.value=commands;temp.style.position="fixed";temp.style.opacity="0";document.body.append(temp);temp.select();const copied=document.execCommand("copy");temp.remove();if(!copied)throw Error("Clipboard access unavailable.");}
    notify("CMD diagnostics copied","Paste into Command Prompt. The checks are read-only.");
  }catch(error){notify("Could not copy CMD checks",error.message,"error");}
}
async function quickOpenFile(){
  if(!state.project)return;
  const hint=await promptInApp("Type part or all of a relative source path. Example: src/kernel.cpp",state.activeFile||"","Quick open file");
  if(!hint)return;
  const query=hint.toLowerCase(),paths=Object.keys(state.project.files).sort();
  const exact=paths.find(path=>path.toLowerCase()===query);
  const matches=paths.filter(path=>path.toLowerCase().includes(query));
  if(exact){openFile(exact);return;}
  if(matches.length===1){openFile(matches[0]);return;}
  if(matches.length>1){
    const selected=await promptInApp("Matching files:\n"+matches.slice(0,12).join("\n")+"\n\nEnter the exact relative path to open.",matches[0],"Choose source file");
    if(selected&&state.project.files[selected]!==undefined)openFile(selected);else notify("File not found","Use an exact path from the Project Explorer.","error");
    return;
  }
  notify("No matching source file",hint,"error");
}
function cycleEditorTab(direction){
  if(!state.tabs.length)return;
  const index=Math.max(0,state.tabs.indexOf(state.activeFile));
  openFile(state.tabs[(index+direction+state.tabs.length)%state.tabs.length]);
}
async function loadArchive(file){const p={id:makeId(),name:file.name.replace(/\.(zip|kerno|json)$/i,""),config:configFor("Imported OS"),files:{},createdAt:Date.now(),updatedAt:Date.now()};state.project=p;if(file.name.toLowerCase().endsWith(".json")){const m=JSON.parse(await file.text());if(m.format!=="kerno-project"||!m.files)throw Error("Not a Kerno project manifest.");p.name=m.name||p.name;p.config=Object.assign(p.config,m.config||{});p.machines=Array.isArray(m.machines)?m.machines:[];p.activeMachineId=m.activeMachineId||null;p.files=m.files;}else{const r=await importZip(file);if(!r.n)throw Error("No supported text source files found.");}p.files=cleanFiles(p.files);if(!Object.keys(p.files).length)throw Error("Project archive contains no supported source files.");await saveProject(true);await openProject();notify("Project loaded",p.name);}
function cleanFiles(files){const out={};let total=0;Object.entries(files).forEach(([raw,text])=>{const path=normalizePath(raw);if(!path||binaryPath(path)||typeof text!=="string")return;const size=new Blob([text]).size;if(size>FILE_LIMIT||total+size>PROJECT_LIMIT)return;total+=size;out[path]=text;});return out;}
function openSettings(from){
  state.settingsReturn=from||state.screen;
  if(from==="app"&&state.project){
    const c=state.project.config||{},memory=c.memory||{},qemu=c.qemu||{},boot=c.boot||{};
    state.settings.projectArchitecture=c.architecture||state.settings.defaultArchitecture;
    state.settings.projectFirmware=c.firmware||state.settings.defaultFirmware;
    state.settings.projectBootloader=c.bootloader||state.settings.defaultBootloader;
    state.settings.projectKernelLanguage=c.kernelLanguage||state.settings.defaultKernelLanguage;
    state.settings.projectOptimization=c.optimization||state.settings.optimization;
    state.settings.projectGuestMemoryMiB=Number(memory.guestMiB||state.settings.guestMemoryMiB);
    state.settings.projectHeapReserveMiB=Number(memory.heapReserveMiB||state.settings.heapReserveMiB);
    state.settings.projectStackReserveKiB=Number(memory.stackReserveKiB||state.settings.stackReserveKiB);
    state.settings.projectPageSize=memory.pageSize||state.settings.pageSize;
    state.settings.projectKernelBase=memory.kernelBase||state.settings.kernelBase;
    state.settings.projectQemuBinary=qemu.binary||state.settings.qemuBinary;
    state.settings.projectQemuMachine=qemu.machine||state.settings.qemuMachine;
    state.settings.projectQemuDisplay=qemu.display||state.settings.qemuDisplay;
    state.settings.projectQemuVcpus=Number(qemu.vcpus||state.settings.qemuVcpus);
    state.settings.projectQemuVncPort=Number(qemu.vncPort||state.settings.qemuVncPort);
    state.settings.projectQemuAcceleration=qemu.acceleration||state.settings.qemuAcceleration;
    state.settings.projectQemuCpuModel=qemu.cpuModel||state.settings.qemuCpuModel;
    state.settings.projectQemuNetwork=qemu.network||state.settings.qemuNetwork;
    state.settings.projectGrubTimeout=Number(boot.grubTimeout??state.settings.grubTimeout);
    state.settings.projectGrubDefault=Number(boot.grubDefault??state.settings.grubDefault);
    state.settings.projectKernelCommandLine=boot.kernelCommandLine||"";
  }
  show("settings");
  renderSettings(state.category);
}
function applyStartup(){applyTheme();applyAccent();applyDensity();translate();if(state.settings.startScreen==="lastProject"){all("projects").then(list=>{list.sort((a,b)=>b.updatedAt-a.updatedAt);if(list[0]){state.project=list[0];openProject();}else show("welcome");}).catch(()=>show("welcome"));}else show("welcome");}
function bindEvents(){
 $("#retryEditorButton").onclick=()=>{initMonaco();};
$("#welcomeNewProject").onclick=()=>{state.newProjectReturn="welcome";syncWizardDefaults();show("newProject");};$("#landingFeaturesButton").onclick=()=>scrollLandingTo("platformSection");
$("#landingWorkflowButton").onclick=()=>scrollLandingTo("workflowSection");
$("#landingTutorialButton").onclick=openTutorial;
$("#heroStartButton").onclick=()=>{state.newProjectReturn="welcome";syncWizardDefaults();show("newProject");};
$("#heroTutorialButton").onclick=openTutorial;
$("#workflowTutorialButton").onclick=openTutorial;
$("#isoTutorialButton").onclick=()=>{openTutorial();requestAnimationFrame(()=>$("#tutorial-stage-7").scrollIntoView({behavior:"smooth",block:"start"}));};$("#footerTutorialButton").onclick=openTutorial;
$("#backFromTutorial").onclick=()=>show("welcome");
$("#tutorialFinishButton").onclick=()=>{state.newProjectReturn="tutorial";syncWizardDefaults();show("newProject");};
$("#tutorialBackTopButton").onclick=()=>$("#tutorialScreen").scrollTo({top:0,behavior:state.settings.reduceMotion?"auto":"smooth"});
$("#resetTutorialButton").onclick=async()=>{if(!state.tutorialCompleted.length){notify("No tutorial progress to reset");return;}if(!await confirmInApp("This clears the completion markers for all nine tutorial stages. The tutorial text remains available.","Reset tutorial progress?"))return;state.tutorialCompleted=[];await saveTutorialProgress();notify("Tutorial progress reset");};
$("#tutorialChapters").addEventListener("click",async event=>{
  const complete=event.target.closest("[data-complete-step]");
  if(complete){await toggleTutorialStep(Number(complete.dataset.completeStep));return;}
  const action=event.target.closest("[data-tutorial-action]");
  if(action){await handleTutorialAction(action.dataset.tutorialAction);return;}
});
$("#tutorialContents").addEventListener("click",event=>{
  const link=event.target.closest("a[href^='#tutorial-stage-']");
  if(!link)return;
  event.preventDefault();
  const target=$(link.getAttribute("href"));
  if(target)target.scrollIntoView({behavior:state.settings.reduceMotion?"auto":"smooth",block:"start"});
});
$("#themeToggleWelcome").onclick=cycleTheme;$("#themeToggleApp").onclick=cycleTheme;$("#welcomeLoadProject").onclick=()=>$("#loadProjectInput").click();$("#welcomeLoadFolder").onclick=()=>$("#projectFolderInput").click();$("#welcomeConfigure").onclick=()=>openSettings("welcome");$("#welcomeSettingsButton").onclick=()=>openSettings("welcome");
$("#backFromNewProject").onclick=()=>show(state.newProjectReturn||"welcome");$("#cancelNewProject").onclick=()=>show(state.newProjectReturn||"welcome");
$("#wizardPrevButton").onclick=()=>setWizardStep(state.wizardStep-1,false);$("#wizardNextButton").onclick=()=>setWizardStep(state.wizardStep+1,true);
$("#wizardStepper").addEventListener("click",event=>{const button=event.target.closest("[data-wizard-jump]");if(!button)return;const step=Number(button.dataset.wizardJump);if(step<=state.wizardStep)setWizardStep(step,false);});
$("#createProjectButton").onclick=createProject;
$("#backFromSettings").onclick=()=>show(state.settingsReturn);$("#saveSettingsButton").onclick=applySettings;
$("#clearRecentButton").onclick=async()=>{if(state.settings.confirmDestructive&&!await confirmInApp("Saved projects will remain available in browser storage.","Clear recent project list?"))return;await put("meta",{key:"hiddenRecent",value:state.recent.map(p=>p.id)});await refreshRecent();};
$("#loadProjectInput").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{await loadArchive(f);}catch(err){state.project=null;show("welcome");notify("Project load failed",err.message);}};
$("#projectFolderInput").onchange=async e=>{const files=Array.from(e.target.files||[]);e.target.value="";if(!files.length)return;disposeEditors();state.activeFile=null;state.tabs=[];$("#plainEditor").style.display="none";const name=files[0].webkitRelativePath.split("/")[0]||"Imported OS";state.project={id:makeId(),name,config:configFor(name),files:{},fileOrder:[],createdAt:Date.now(),updatedAt:Date.now()};await importMany(files,true);if(Object.keys(state.project.files).length){await saveProject(true);await openProject();}else{state.project=null;notify("No supported source files found");}};
$("#importProjectFilesButton").onclick=()=>$("#sourceImportInput").click();$("#sourceImportInput").onchange=e=>{importMany(e.target.files,false);e.target.value="";};$("#sourceFolderInput").onchange=e=>{importMany(e.target.files,true);e.target.value="";};
$("#addSourceFileButton").onclick=createSourceFile;$("#importSourceFolderButton").onclick=()=>$("#sourceFolderInput").click();$("#emptyNewFileButton").onclick=createSourceFile;
$("#saveProjectButton").onclick=()=>saveProject(false);$("#saveFileButton").onclick=()=>saveProject(false);$("#exportFileButton").onclick=exportFile;$("#exportProjectButton").onclick=exportProject;
$("#renameProjectButton").onclick=renameProject;$("#appSettingsButton").onclick=()=>openSettings("app");$("#backToWelcomeButton").onclick=async()=>{await saveProject(true);disposeEditors();state.project=null;state.activeFile=null;state.tabs=[];show("welcome");};
$("#splitEditorButton").onclick=toggleSplit;$("#closeSplitButton").onclick=()=>$("#splitPane").classList.add("hidden");$("#splitFileSelect").onchange=e=>{state.splitFile=e.target.value;if(state.splitEditor)state.splitEditor.setModel(ensureModel(state.splitFile));};
$("#plainEditor").oninput=()=>{if(state.activeFile){state.project.files[state.activeFile]=$("#plainEditor").value;if(state.settings.autosave){clearTimeout(state.saveTimer);state.saveTimer=setTimeout(()=>saveProject(true),Math.max(250,Math.min(5000,Number(state.settings.autoSaveDelayMs)||800)));}}};
$("#plainEditor").onkeyup=plainCursor;$("#plainEditor").onclick=plainCursor;
$("#toolsSearchInput").oninput=event=>{activeToolSearch=event.target.value||"";activeToolPage=1;renderTools();};
$("#toolsSearchClear").onclick=clearToolsSearch;
$("#toolsLoadMoreButton").onclick=()=>{activeToolPage++;renderTools();};
$("#chooseIsoImportButton").onclick=()=>$("#isoImportInput").click();
$("#isoImportInput").onchange=event=>{const file=event.target.files&&event.target.files[0];event.target.value="";setPendingIsoFile(file);if(file)showIsoImportReport(activeLocale()==="id"?"File dipilih · menunggu pemeriksaan":"File selected · awaiting inspection",activeLocale()==="id"?"Tekan Kenali & impor ISO untuk memvalidasi struktur sebenarnya di Local Agent.":"Select Recognize & import ISO to validate the actual structure in Local Agent.","info");};
$("#importIsoButton").onclick=importSelectedIso;
$("#launchImportedIsoButton").onclick=launchImportedIso;
$$(".workspace-nav-item").forEach(b=>b.onclick=()=>switchWorkspace(b.dataset.workspace));
$("#connectLocalServiceButton").onclick=connectService;$("#startQemuButton").onclick=startQemu;$("#stopQemuButton").onclick=stopQemu;$("#clearSerialButton").onclick=()=>$("#serialOutput").textContent="";
$("#machineNewProfileButton").onclick=()=>addMachineProfile(false);$("#machineDuplicateProfileButton").onclick=()=>addMachineProfile(true);$("#machineDeleteProfileButton").onclick=deleteMachineProfile;
["#machineProfileNameInput","#machineMemoryInput","#machineVcpusInput","#machineTypeSelect","#machineCpuSelect","#machineDisplaySelect","#machineAccelerationSelect","#machineNetworkSelect"].forEach(id=>$(id).addEventListener("change",machineProfileChanged));
$("#buildProjectButton").onclick=()=>{switchWorkspace("build");nativeBuild(true);};$("#runBuildButton").onclick=()=>nativeBuild(false);$("#openSettingsFromBuild").onclick=()=>{state.category="toolchain";openSettings("app");};
$$(".settings-nav-item").forEach(b=>b.onclick=()=>renderSettings(b.dataset.category));
$("#architectureSelect").onchange=()=>{
  const arch=$("#architectureSelect").value;
  if(arch==="aarch64"||arch==="riscv64"){$("#firmwareSelect").value="uefi";$("#bootloaderSelect").value="uefi-app";$("#wizardMachineType").value="virt";}
  else if($("#wizardMachineType").value==="virt")$("#wizardMachineType").value="q35";
  refreshWizard();
};
["#projectNameInput","#templateSelect","#firmwareSelect","#kernelLanguageSelect","#bootloaderSelect","#guestMemoryInput","#cpuCountInput","#wizardMachineType","#wizardCpuModel","#wizardDisplay","#wizardAcceleration","#wizardNetwork"].forEach(id=>{
  const node=$(id);node.addEventListener("input",refreshWizard);node.addEventListener("change",refreshWizard);
});
document.addEventListener("keydown",e=>{
    const mod=e.ctrlKey||e.metaKey;
    if(!mod||e.altKey)return;
    const key=e.key.toLowerCase();
    const inMonaco=!!(e.target&&e.target.closest&&e.target.closest(".monaco-editor"));
    const inPlainEditor=e.target&&e.target.id==="plainEditor";
    const inEditor=inMonaco||inPlainEditor;
    const inForm=e.target&&e.target.closest&&e.target.closest("input,select,textarea,[contenteditable='true']");
    if(inForm&&!inEditor&&key!=="s")return;
    if(!$("#kernoModal").classList.contains("hidden")&&key!=="s")return;
    if(key==="s"&&e.shiftKey){
      e.preventDefault();if(state.project)exportProject();return;
    }
    if(key==="s"){
      e.preventDefault();if(state.project){syncEditor();saveProject(false);}else saveSettings();return;
    }
    if(state.screen==="app"&&key==="w"){
      e.preventDefault();e.stopPropagation();
      if(state.activeFile)closeTab(state.activeFile);else notify("No open file","There is no active editor tab to close.");
      return;
    }
    if(state.screen==="app"&&key==="n"){e.preventDefault();createSourceFile();return;}
    if(state.screen==="app"&&key==="p"){e.preventDefault();quickOpenFile();return;}
    if(state.screen==="app"&&key==="tab"){e.preventDefault();cycleEditorTab(e.shiftKey?-1:1);return;}
    if(key==="o"){
      e.preventDefault();if(state.screen==="welcome")$("#loadProjectInput").click();else if(state.project)$("#sourceImportInput").click();return;
    }
    if(e.shiftKey&&key==="e"){e.preventDefault();if(state.project)exportFile();return;}
    if(key==="b"&&state.project){e.preventDefault();switchWorkspace("build");nativeBuild(false);return;}
    if(key===","){e.preventDefault();openSettings(state.screen==="app"?"app":state.screen);return;}
    if(state.screen==="app"&&["1","2","3"].includes(e.key)){e.preventDefault();switchWorkspace(({1:"source",2:"machine",3:"build"})[e.key]);}
  });
}
function plainCursor(){const el=$("#plainEditor"),lines=el.value.slice(0,el.selectionStart).split("\n");$("#cursorPosition").textContent="Ln "+lines.length+", Col "+(lines[lines.length-1].length+1);}
async function exportAllProjects(){const projects=await all("projects");if(!projects.length){notify("No projects to export");return;}if(!window.JSZip){notify("ZIP library unavailable");return;}const z=new JSZip();projects.forEach(p=>{const d=z.folder(safeName(p.name)+"-"+p.id.slice(0,6));Object.entries(p.files).forEach(([path,text])=>d.file(path,text));d.file("KernoProject.json",JSON.stringify({format:"kerno-project",version:2,name:p.name,config:p.config,machines:p.machines||[],activeMachineId:p.activeMachineId||null,files:p.files},null,2));});download(await z.generateAsync({type:"blob"}),"kerno-workspaces-backup.zip");}
async function clearProjects(){if(state.settings.confirmDestructive&&!await confirmInApp("This permanently deletes every Kerno project stored in this browser.","Delete all projects?"))return;await clear("projects");state.project=null;state.recent=[];renderRecent();show("welcome");notify("Local project storage cleared");}
async function renderStorage(){if($("#storedProjectCount"))$("#storedProjectCount").textContent=(await all("projects")).length;if($("#browserStorageEstimate")){if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();$("#browserStorageEstimate").textContent=formatBytes(e.usage||0)+" / "+formatBytes(e.quota||0);}else $("#browserStorageEstimate").textContent="Unavailable";}}
async function boot(){bindEvents();try{database=await dbOpen();}catch(e){notify("IndexedDB unavailable",e.message);}await loadSettings();await loadTutorialProgress();applyStartup();refreshRecent();setupLandingReveal();}
boot();
})();