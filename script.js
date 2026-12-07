(() => {
"use strict";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const DB_NAME = "kerno-workspaces";
const DB_VERSION = 2;
const FILE_LIMIT = 2 * 1024 * 1024;
const PROJECT_LIMIT = 20 * 1024 * 1024;
const KERNO_CONSENT_VERSION = "2026-12-06";
const KERNO_PENDING_CONSENT_KEY = "kerno.pendingAuthConsent";
const KERNO_AUTH_CANONICAL_URL = "https://kernomus.vercel.app/";
let kernoAuthHydrations = new Map();
let kernoAuthSubscription = null;
let kernoAuthEventVersion = 0;
let kernoCoreAuthEventsBound = false;
let kernoSettingsBaseline = null;
let kernoSettingsSaveInFlight = false;
let database = null;
let monacoLoad = null;
let jszipLoad = null;
let monacoAssistRegistered = false;
const externalScriptLoads = new Map();
const quickCheckTimers = new WeakMap();

const DEFAULTS = {
  locale:"id", theme:"dark", accent:"sage", density:"balanced",
  autosave:true, confirmDestructive:true, startScreen:"welcome",
  editorFontSize:15, editorFontFamily:"DM Mono", tabSize:4, wordWrap:"off", lineNumbers:true, minimap:false,
  cursorStyle:"line", smoothScrolling:true, bracketPairColorization:true, renderWhitespace:"selection",
  stickyScroll:true, renderLineHighlight:"line", autoClosingBrackets:true, formatOnPaste:true,
  explorerVisible:true, sidebarWidth:236, dockWidth:360, dockDefaultPanel:"closed",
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
  assembler:"nasm", crossCompiler:"x86_64-elf-g++", cCompiler:"x86_64-elf-gcc", linker:"x86_64-elf-ld", isoBuilder:"grub-mkrescue", xorriso:"xorriso", grubFile:"grub-file", objcopy:"x86_64-elf-objcopy", readelf:"x86_64-elf-readelf"
};

const LANGUAGES = {
  en:{startArrow:"Start a project →",openWorkspace:"Open workspace →",openSettings:"Open settings →",workspaceHistory:"WORKSPACE HISTORY",clearHistory:"Clear history",noAccount:"No account required · Project data stays in this browser until exported",newOsWorkspace:"New operating system workspace",newOsLead:"Choose the machine target and kernel foundation. Kerno creates the initial source tree and project configuration.",scaffoldNote:"These are editable source files. A verified boot image still requires a matching native toolchain and boot protocol.",machineDesc:"Live guest output is streamed from the connected local QEMU service.",buildConfiguration:"Build configuration",buildConfigurationDesc:"Review the target before invoking the connected native build service.",settings:"Settings",back:"Back",welcomeTitle:"Build an OS from the first instruction.",welcomeSubtitle:"Kerno is a focused IDE for writing C, C++, Assembly and Python, shaping a kernel project, validating a native build, and testing a bootable image in QEMU.",newProject:"New project",newProjectDesc:"Create a structured OS workspace from a kernel template.",loadProject:"Load project",loadProjectDesc:"Open a Kerno archive, project manifest or source directory.",configureIDE:"Configure IDE",configureDesc:"Set language, appearance, editor behavior and local tools.",recentProjects:"Recent projects",noRecent:"No recent projects",noRecentDesc:"Create or load an OS project to begin.",createWorkspace:"Create workspace",projectName:"Project name",starterTemplate:"Starter template",architecture:"Architecture",firmware:"Firmware",kernelLanguage:"Kernel language",bootloader:"Bootloader",guestMemory:"Guest RAM (MiB)",virtualCpus:"Virtual CPUs",applySettings:"Apply settings",general:"General",appearance:"Appearance",language:"Language",editor:"Editor",osArchitecture:"OS & Architecture",memory:"Memory",emulator:"QEMU & Emulator",toolchain:"Toolchain",storage:"Storage & Data",advanced:"Advanced",bootSettings:"Boot & Firmware",diagnostics:"Diagnostics",accessibility:"Accessibility",shortcuts:"Keyboard & Shortcuts",source:"Source",machine:"Machine",tools:"Tools",build:"Build",importFiles:"Import files",exportProject:"Export project",buildBoot:"Build & Boot",projectFiles:"Project files",cancel:"Cancel",machineDisplay:"Machine display",noMachineSession:"No machine session",connectQemuPrompt:"Connect Kerno Local Service to launch and display a QEMU guest."},
  id:{settings:"Pengaturan",back:"Kembali",welcomeTitle:"Bangun OS dari instruksi pertamanya.",welcomeSubtitle:"Kerno adalah IDE terfokus untuk menulis C, C++, Assembly, dan Python, menyusun proyek kernel, memvalidasi build native, serta menguji ISO bootable melalui QEMU.",newProject:"Proyek baru",newProjectDesc:"Buat workspace OS terstruktur dari template kernel.",loadProject:"Muat proyek",loadProjectDesc:"Buka arsip Kerno atau direktori source.",configureIDE:"Konfigurasi IDE",configureDesc:"Atur bahasa, tampilan, editor, dan tool lokal.",recentProjects:"Proyek terbaru",noRecent:"Belum ada proyek",noRecentDesc:"Buat atau muat proyek OS untuk memulai.",createWorkspace:"Buat workspace",projectName:"Nama proyek",starterTemplate:"Template awal",architecture:"Arsitektur",firmware:"Firmware",kernelLanguage:"Bahasa kernel",bootloader:"Bootloader",guestMemory:"RAM guest (MiB)",virtualCpus:"CPU virtual",applySettings:"Terapkan pengaturan",general:"Umum",appearance:"Tampilan",language:"Bahasa",editor:"Editor",osArchitecture:"OS & Arsitektur",memory:"Memori",emulator:"QEMU & Emulator",toolchain:"Toolchain",storage:"Penyimpanan & Data",advanced:"Lanjutan",bootSettings:"Boot & Firmware",diagnostics:"Diagnostik",accessibility:"Aksesibilitas",shortcuts:"Keyboard & Pintasan",source:"Source",machine:"Mesin",tools:"Tools",build:"Build",importFiles:"Impor file",exportProject:"Ekspor proyek",buildBoot:"Build & Boot",projectFiles:"File proyek",cancel:"Batal",machineDisplay:"Tampilan mesin",noMachineSession:"Belum ada sesi mesin",connectQemuPrompt:"Hubungkan Kerno Local Service untuk menjalankan guest QEMU."},
  ms:{settings:"Tetapan",back:"Kembali",welcomeTitle:"Bina sistem operasi anda.",welcomeSubtitle:"Persekitaran khusus untuk source kernel, konfigurasi mesin, memori dan emulator.",newProject:"Projek baharu",newProjectDesc:"Cipta workspace OS daripada templat kernel.",loadProject:"Muat projek",loadProjectDesc:"Buka arkib Kerno atau direktori source.",configureIDE:"Konfigurasi IDE",configureDesc:"Tetapkan bahasa, penampilan dan alat setempat.",recentProjects:"Projek terkini",noRecent:"Tiada projek terkini",noRecentDesc:"Cipta atau muat projek OS untuk bermula.",createWorkspace:"Cipta workspace",projectName:"Nama projek",starterTemplate:"Templat permulaan",architecture:"Seni bina",firmware:"Firmware",kernelLanguage:"Bahasa kernel",bootloader:"Bootloader",guestMemory:"RAM guest (MiB)",virtualCpus:"CPU maya",applySettings:"Gunakan tetapan",general:"Umum",appearance:"Penampilan",language:"Bahasa",editor:"Editor",osArchitecture:"OS & Seni bina",memory:"Memori",emulator:"QEMU & Emulator",toolchain:"Toolchain",storage:"Storan & Data",advanced:"Lanjutan",source:"Source",machine:"Mesin",build:"Build",importFiles:"Import fail",exportProject:"Eksport projek",buildBoot:"Build & Boot",projectFiles:"Fail projek",cancel:"Batal",machineDisplay:"Paparan mesin",noMachineSession:"Tiada sesi mesin",connectQemuPrompt:"Sambungkan Kerno Local Service untuk menjalankan QEMU."},
  zh:{settings:"设置",back:"返回",welcomeTitle:"构建你自己的操作系统。",welcomeSubtitle:"专注于内核源代码、机器配置、内存规划和模拟器工作流。",newProject:"新建项目",newProjectDesc:"从内核模板创建操作系统工作区。",loadProject:"加载项目",loadProjectDesc:"打开 Kerno 压缩包或源代码目录。",configureIDE:"配置 IDE",configureDesc:"设置语言、外观、编辑器和本地工具。",recentProjects:"最近项目",noRecent:"没有最近项目",noRecentDesc:"创建或加载操作系统项目以开始。",createWorkspace:"创建工作区",projectName:"项目名称",starterTemplate:"起始模板",architecture:"架构",firmware:"固件",kernelLanguage:"内核语言",bootloader:"引导程序",guestMemory:"客户机内存 (MiB)",virtualCpus:"虚拟 CPU",applySettings:"应用设置",general:"常规",appearance:"外观",language:"语言",editor:"编辑器",osArchitecture:"操作系统与架构",memory:"内存",emulator:"QEMU 与模拟器",toolchain:"工具链",storage:"存储与数据",advanced:"高级",source:"源代码",machine:"机器",build:"构建",importFiles:"导入文件",exportProject:"导出项目",buildBoot:"构建并启动",projectFiles:"项目文件",cancel:"取消",machineDisplay:"机器显示",noMachineSession:"没有机器会话",connectQemuPrompt:"连接 Kerno Local Service 以启动 QEMU 客户机。"},
  ja:{settings:"設定",back:"戻る",welcomeTitle:"自分のオペレーティングシステムを構築。",welcomeSubtitle:"カーネルソース、マシン構成、メモリ計画、エミュレーターに集中できる環境。",newProject:"新規プロジェクト",newProjectDesc:"カーネルテンプレートから OS ワークスペースを作成。",loadProject:"プロジェクトを読み込む",loadProjectDesc:"Kerno アーカイブまたはソースディレクトリを開く。",configureIDE:"IDE を設定",configureDesc:"言語、外観、エディター、ローカルツールを設定。",recentProjects:"最近のプロジェクト",noRecent:"最近のプロジェクトはありません",noRecentDesc:"OS プロジェクトを作成または読み込んで開始。",createWorkspace:"ワークスペースを作成",projectName:"プロジェクト名",starterTemplate:"開始テンプレート",architecture:"アーキテクチャ",firmware:"ファームウェア",kernelLanguage:"カーネル言語",bootloader:"ブートローダー",guestMemory:"ゲスト RAM (MiB)",virtualCpus:"仮想 CPU",applySettings:"設定を適用",general:"一般",appearance:"外観",language:"言語",editor:"エディター",osArchitecture:"OS とアーキテクチャ",memory:"メモリ",emulator:"QEMU とエミュレーター",toolchain:"ツールチェーン",storage:"ストレージとデータ",advanced:"詳細設定",source:"ソース",machine:"マシン",build:"ビルド",importFiles:"ファイルをインポート",exportProject:"プロジェクトをエクスポート",buildBoot:"ビルドして起動",projectFiles:"プロジェクトファイル",cancel:"キャンセル",machineDisplay:"マシン画面",noMachineSession:"マシンセッションなし",connectQemuPrompt:"Kerno Local Service に接続して QEMU を起動。"},
  ko:{settings:"설정",back:"뒤로",welcomeTitle:"나만의 운영체제를 만드세요.",welcomeSubtitle:"커널 소스, 머신 구성, 메모리 계획 및 에뮬레이터 환경입니다.",newProject:"새 프로젝트",newProjectDesc:"커널 템플릿으로 OS 작업 공간을 만듭니다.",loadProject:"프로젝트 불러오기",loadProjectDesc:"Kerno 아카이브 또는 소스 디렉터리를 엽니다.",configureIDE:"IDE 구성",configureDesc:"언어, 모양, 편집기 및 로컬 도구 설정.",recentProjects:"최근 프로젝트",noRecent:"최근 프로젝트가 없습니다",noRecentDesc:"OS 프로젝트를 만들거나 불러오세요.",createWorkspace:"작업 공간 만들기",projectName:"프로젝트 이름",starterTemplate:"시작 템플릿",architecture:"아키텍처",firmware:"펌웨어",kernelLanguage:"커널 언어",bootloader:"부트로더",guestMemory:"게스트 RAM (MiB)",virtualCpus:"가상 CPU",applySettings:"설정 적용",general:"일반",appearance:"모양",language:"언어",editor:"편집기",osArchitecture:"OS 및 아키텍처",memory:"메모리",emulator:"QEMU 및 에뮬레이터",toolchain:"도구체인",storage:"저장소 및 데이터",advanced:"고급",source:"소스",machine:"머신",build:"빌드",importFiles:"파일 가져오기",exportProject:"프로젝트 내보내기",buildBoot:"빌드 및 부팅",projectFiles:"프로젝트 파일",cancel:"취소",machineDisplay:"머신 디스플레이",noMachineSession:"머신 세션 없음",connectQemuPrompt:"Kerno Local Service에 연결하여 QEMU 실행."},
  de:{settings:"Einstellungen",back:"Zurück",welcomeTitle:"Baue dein eigenes Betriebssystem.",welcomeSubtitle:"Umgebung für Kernel-Quellcode, Maschinenkonfiguration, Speicher und Emulator.",newProject:"Neues Projekt",newProjectDesc:"OS-Arbeitsbereich aus Kernel-Vorlage erstellen.",loadProject:"Projekt laden",loadProjectDesc:"Kerno-Archiv oder Quellverzeichnis öffnen.",configureIDE:"IDE konfigurieren",configureDesc:"Sprache, Darstellung, Editor und lokale Tools einstellen.",recentProjects:"Zuletzt verwendete Projekte",noRecent:"Keine aktuellen Projekte",noRecentDesc:"Erstelle oder lade ein OS-Projekt.",createWorkspace:"Arbeitsbereich erstellen",projectName:"Projektname",starterTemplate:"Startvorlage",architecture:"Architektur",firmware:"Firmware",kernelLanguage:"Kernel-Sprache",bootloader:"Bootloader",guestMemory:"Gast-RAM (MiB)",virtualCpus:"Virtuelle CPUs",applySettings:"Einstellungen übernehmen",general:"Allgemein",appearance:"Darstellung",language:"Sprache",editor:"Editor",osArchitecture:"OS & Architektur",memory:"Speicher",emulator:"QEMU & Emulator",toolchain:"Toolchain",storage:"Speicher & Daten",advanced:"Erweitert",source:"Quellcode",machine:"Maschine",build:"Build",importFiles:"Dateien importieren",exportProject:"Projekt exportieren",buildBoot:"Build & Boot",projectFiles:"Projektdateien",cancel:"Abbrechen",machineDisplay:"Maschinenanzeige",noMachineSession:"Keine Maschinensitzung",connectQemuPrompt:"Verbinde Kerno Local Service, um QEMU zu starten."},
  fr:{settings:"Paramètres",back:"Retour",welcomeTitle:"Construisez votre système d’exploitation.",welcomeSubtitle:"Environnement dédié au noyau, à la configuration machine, à la mémoire et à l’émulation.",newProject:"Nouveau projet",newProjectDesc:"Créer un espace OS depuis un modèle de noyau.",loadProject:"Charger un projet",loadProjectDesc:"Ouvrir une archive Kerno ou un dossier source.",configureIDE:"Configurer l’IDE",configureDesc:"Régler la langue, l’apparence et les outils locaux.",recentProjects:"Projets récents",noRecent:"Aucun projet récent",noRecentDesc:"Créez ou chargez un projet OS.",createWorkspace:"Créer l’espace",projectName:"Nom du projet",starterTemplate:"Modèle de départ",architecture:"Architecture",firmware:"Firmware",kernelLanguage:"Langage du noyau",bootloader:"Chargeur d’amorçage",guestMemory:"RAM invitée (MiB)",virtualCpus:"CPU virtuels",applySettings:"Appliquer les paramètres",general:"Général",appearance:"Apparence",language:"Langue",editor:"Éditeur",osArchitecture:"OS & Architecture",memory:"Mémoire",emulator:"QEMU & Émulateur",toolchain:"Toolchain",storage:"Stockage & Données",advanced:"Avancé",source:"Sources",machine:"Machine",build:"Build",importFiles:"Importer fichiers",exportProject:"Exporter projet",buildBoot:"Build & Boot",projectFiles:"Fichiers du projet",cancel:"Annuler",machineDisplay:"Affichage machine",noMachineSession:"Aucune session machine",connectQemuPrompt:"Connectez Kerno Local Service pour lancer QEMU."},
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
    "landing.design.kicker": "OS INTERFACE INSPIRATION",
    "landing.design.title": "Explore classic operating-system desktops.",
    "landing.design.body": "A small visual gallery of real desktop-era interface references. Use them to explore window systems, file managers, utilities and desktop interaction patterns.",
    "landing.design.riscos.title": "RISC OS 3.11",
    "landing.design.riscos.meta": "Classic desktop · 1992",
    "landing.design.riscos.body": "A compact desktop with application icons, overlapping utility windows, a palette and built-in tools.",
    "landing.design.workstation.title": "Classic workstation desktop",
    "landing.design.workstation.meta": "Multi-window environment",
    "landing.design.workstation.body": "A denser workspace reference with file management, network configuration and several utility windows.",
    "landing.design.note": "Visual references only — these screenshots are not bootable Kerno templates or operating-system images.",
    "landing.direction.kicker": "PRODUCT ARCHITECTURE DIRECTION",
    "landing.direction.title": "One Kerno identity,",
    "landing.direction.accent": "two focused clients.",
    "landing.direction.body": "The long-term product separates project management from native operating-system engineering while keeping one account and project identity.",
    "landing.direction.web.index": "01 / CONTROL PLANE",
    "landing.direction.web.title": "Kerno Web · Project Hub",
    "landing.direction.web.body": "Account access, project organization, project analysis, activity, documentation, and import/export. The website coordinates work rather than becoming the primary code editor.",
    "landing.direction.desktop.index": "02 / DESKTOP CLIENT",
    "landing.direction.desktop.title": "Kerno Desktop · IDE",
    "landing.direction.desktop.body": "The dedicated editor for C/C++, Assembly and boot configuration, with native builds, ISO creation and QEMU workflows through the local runtime.",
    "landing.direction.note": "This is the target architecture, not a claim that the desktop app or online authentication is already available. The current browser workspace remains in place during the transition.",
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
    "landing.design.kicker": "INSPIRASI ANTARMUKA OS",
    "landing.design.title": "Jelajahi desain desktop sistem operasi klasik.",
    "landing.design.body": "Galeri visual singkat dari referensi antarmuka desktop lintas era. Amati sistem jendela, pengelola berkas, utilitas, serta pola interaksi desktop.",
    "landing.design.riscos.title": "RISC OS 3.11",
    "landing.design.riscos.meta": "Desktop klasik · 1992",
    "landing.design.riscos.body": "Desktop ringkas dengan ikon aplikasi, jendela utilitas yang bertumpuk, palet warna, dan perangkat bawaan.",
    "landing.design.workstation.title": "Desktop workstation klasik",
    "landing.design.workstation.meta": "Lingkungan multi-jendela",
    "landing.design.workstation.body": "Referensi ruang kerja yang lebih padat dengan pengelola berkas, konfigurasi jaringan, dan beberapa jendela utilitas.",
    "landing.design.note": "Hanya referensi visual — gambar ini bukan template Kerno yang dapat di-boot atau citra sistem operasi.",
    "landing.direction.kicker": "ARAH ARSITEKTUR PRODUK",
    "landing.direction.title": "Satu identitas Kerno,",
    "landing.direction.accent": "dua aplikasi dengan fokus berbeda.",
    "landing.direction.body": "Arah jangka panjang Kerno memisahkan pengelolaan proyek dari rekayasa sistem operasi native, tetapi tetap memakai satu akun dan identitas proyek.",
    "landing.direction.web.index": "01 / CONTROL PLANE",
    "landing.direction.web.title": "Kerno Web · Project Hub",
    "landing.direction.web.body": "Akses akun, organisasi proyek, analisis proyek, aktivitas, dokumentasi, serta impor/ekspor. Website mengatur pekerjaan dan bukan tempat utama penyuntingan kode.",
    "landing.direction.desktop.index": "02 / DESKTOP CLIENT",
    "landing.direction.desktop.title": "Kerno Desktop · IDE",
    "landing.direction.desktop.body": "Editor khusus untuk C/C++, Assembly, dan konfigurasi boot, termasuk build native, pembuatan ISO, serta alur QEMU melalui runtime lokal.",
    "landing.direction.note": "Ini adalah arsitektur tujuan, bukan klaim bahwa aplikasi desktop atau autentikasi online sudah tersedia. Workspace browser saat ini tetap dipertahankan selama masa transisi.",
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

const state={settings:Object.assign({},DEFAULTS),project:null,recent:[],screen:"welcome",authenticated:false,authUser:null,authProvider:null,authIdentityProvider:null,accountProfile:null,accountProfileUserId:null,authEpoch:0,hubRenderVersion:0,accountReauthNoncePending:false,accountEmailReauthNoncePending:false,accountPendingEmail:"",authMode:"login",tutorialReturnScreen:"welcome",pendingDesktopProjectId:null,hubProjects:[],hubQuery:"",hubStatus:"all",hubSort:"updated",hubView:"grid",settingsReturn:"hub",newProjectReturn:"hub",wizardStep:0,qemuRunning:false,runningMachineProfileId:null,category:"general",models:{},editorProjectId:null,editor:null,splitEditor:null,activeFile:null,tabs:[],splitFile:null,localConnected:false,qemuPollTimer:null,currentDisplayUrl:"",lastSerialOutput:"",kernelEntryConfirmed:false,qemuStartedAt:0,qemuBootTimeoutShown:false,tutorialCompleted:[],tutorialObserver:null,landingRevealObserver:null};

const KERNO_SETTING_HELP = {
 "Automatic save":"Saves source changes after you stop typing.",
 "Save delay":"Time after the last keystroke before changes are written to browser storage.",
 "Editor font size":"Code character size. Increase it to make source easier to read.",
 "Tab width":"Number of spaces inserted for one indentation level.",
 "Word wrap":"Visually wraps long code lines without changing file contents.",
 "Line numbers":"Line numbers help locate code and diagnostics.",
 "Minimap":"A small overview of the current file.",
 "Cursor style":"Shape of the text insertion cursor.",
 "Smooth scrolling":"Smooths movement while scrolling through source.",
 "Bracket pair colors":"Highlights matching brackets with matching colors.",
 "Whitespace marks":"Shows normally invisible spaces and tabs.",
 "Live structural diagnostics":"Lightweight checks such as unmatched brackets. This is not a compiler.",
 "Language snippets and completion":"Context-aware code templates and completion suggestions.",
 "CPU architecture":"Instruction set and ABI targeted by the kernel, such as x86_64 or AArch64.",
 "Firmware":"Initial platform software that starts the boot process.",
 "Bootloader":"Component that loads the kernel and passes boot information to it.",
 "Kernel language":"Main implementation language for the kernel. ABI and entry point must still match.",
 "Optimization profile":"Compiler choice balancing debugging, binary size and performance.",
 "Guest RAM (MiB)":"Memory assigned to the virtual operating system, not physical host RAM.",
 "Kernel heap budget (MiB)":"Planning budget for dynamic kernel allocation; it does not allocate memory by itself.",
 "Initial stack budget (KiB)":"Initial stack budget used by early kernel functions.",
 "Page size target":"Planned virtual-memory page size. Support depends on architecture and implementation.",
 "Kernel link base":"Base address where the linker places the kernel image.",
 "QEMU executable":"Emulator program name that the Local Service must resolve on the host.",
 "Machine model":"Virtual platform or chipset model presented to the guest by QEMU.",
 "CPU model":"Virtual processor model and the features exposed to the guest.",
 "Display adapter":"Virtual display hardware provided to the guest operating system.",
 "Virtual CPUs":"Number of virtual processor cores presented to the guest.",
 "VNC port":"Local network port used to stream the virtual machine display.",
 "Acceleration":"Runs the guest with host virtualization support or software emulation.",
 "Network adapter":"Controls whether the guest receives a virtual network device and its connection mode.",
 "NASM assembler":"Program that assembles x86 NASM instructions into object code.",
 "C++ cross compiler":"C++ compiler that runs on the host but generates code for the kernel target.",
 "C cross compiler":"C compiler targeting the kernel ABI. Kerno currently expects x86_64-elf.",
 "Linker":"Combines object files and applies the linker script to create the kernel ELF.",
 "GRUB ISO builder":"grub-mkrescue packages the kernel and boot files into an ISO image.",
 "objcopy":"Utility for copying or converting object and executable formats.",
 "readelf":"Utility for inspecting ELF headers, sections, symbols and metadata.",
 "GRUB menu timeout":"Seconds the GRUB menu waits before starting its default entry.",
 "Default GRUB entry":"Zero-based index of the default GRUB menu entry.",
 "Kernel command line":"Text parameters passed by the bootloader. The kernel needs a parser to read them."
};
function kernoEscape(value) {
 return String(value ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}
function kernoSettingHelp(label) {
 const explanation=KERNO_SETTING_HELP[label];
 if(!explanation)return "";
 return '<button class="kerno-help" type="button" data-help="'+kernoEscape(explanation)+'" aria-label="Help: '+kernoEscape(label)+'" title="Hover for an explanation">!</button>';
}


const TOOL_ASSET_CATALOG = Array.isArray(window.KERNO_ASSET_CATALOG) ? window.KERNO_ASSET_CATALOG : [];
let selectedToolAssetId = TOOL_ASSET_CATALOG[0] ? TOOL_ASSET_CATALOG[0].id : "";
const TOOL_ASSET_PAGE_SIZE = 48;
let toolAssetPage = 0;
const KERNO_GLOSSARY = [
 ["Kernel","Inti sistem operasi yang mengatur sumber daya dasar dan menyediakan layanan untuk komponen lain."],
 ["BIOS","Firmware PC generasi lama yang memulai proses boot dan memilih perangkat boot."],
 ["UEFI","Standar firmware modern dengan alur boot yang berbeda dari BIOS."],
 ["Bootloader","Program yang memuat kernel serta meneruskan informasi awal saat boot."],
 ["GRUB","Bootloader yang dapat memuat kernel melalui protokol seperti Multiboot2."],
 ["Multiboot2","Protokol untuk komunikasi antara bootloader dan kernel saat proses boot."],
 ["Freestanding","Mode program yang tidak mengasumsikan adanya sistem operasi host atau pustaka standar lengkap."],
 ["Cross-compiler","Compiler yang berjalan pada satu komputer tetapi menghasilkan kode untuk target lain."],
 ["Toolchain","Sekumpulan assembler, compiler, linker, dan utilitas yang bekerja dalam alur build."],
 ["Assembler","Program yang menerjemahkan instruksi Assembly menjadi object code."],
 ["Linker","Program yang menggabungkan object file dan menata alamat serta section executable."],
 ["ELF","Format executable dan object yang menyimpan section, simbol, dan metadata."],
 ["ISO9660","Sistem berkas yang lazim digunakan untuk isi citra ISO."],
 ["El Torito","Spesifikasi yang mendeskripsikan katalog boot pada media optik."],
 ["RAM guest","Memori yang diberikan kepada OS virtual, bukan RAM fisik yang dijanjikan browser."],
 ["vCPU","Inti prosesor virtual yang disajikan QEMU kepada guest OS."],
 ["Paging","Mekanisme penerjemahan alamat virtual ke alamat fisik menggunakan page table."],
 ["PMM","Physical Memory Manager, yaitu pengelola frame memori fisik di kernel."],
 ["MMIO","Memory-mapped I/O: register perangkat yang diakses melalui alamat memori."],
 ["I/O port","Ruang alamat perangkat x86 yang diakses menggunakan instruksi input/output."],
 ["IDT","Interrupt Descriptor Table, tabel x86 yang menunjuk handler interrupt dan exception."],
 ["GDT","Global Descriptor Table, struktur x86 yang menyimpan descriptor segment."],
 ["PIC","Programmable Interrupt Controller, pengatur interrupt pada PC kompatibel generasi lama."],
 ["PIT","Programmable Interval Timer, timer perangkat lama untuk peristiwa berkala."],
 ["COM1","Nama konvensional port serial pertama pada PC, sering dipakai untuk log kernel."],
 ["UART","Universal Asynchronous Receiver/Transmitter, perangkat pengirim dan penerima data serial."],
 ["QEMU","Emulator mesin untuk menjalankan guest OS dengan CPU dan perangkat virtual."],
 ["KVM","Fasilitas virtualisasi kernel Linux yang dapat mempercepat eksekusi guest."],
 ["WHPX","Windows Hypervisor Platform, antarmuka virtualisasi pada host Windows."],
 ["TCG","Tiny Code Generator QEMU untuk menerjemahkan instruksi guest saat emulasi perangkat lunak."],
 ["VNC","Protokol untuk mengirim tampilan layar mesin virtual."],
 ["SHA-256","Fungsi hash yang menghasilkan ringkasan 256-bit untuk memeriksa integritas file."],
 ["Preflight","Pemeriksaan prasyarat sebelum build; preflight belum menjalankan kompilasi."],
 ["Pairing token","Token otorisasi yang mengizinkan website mengirim permintaan ke Local Service."],
 ["Local Service","Agen di komputer pengguna yang menjadi jembatan website dengan tool native."]
];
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
  const opts=Object.assign({title:"Kerno",message:"",confirmLabel:"Continue",cancelLabel:"Cancel",cancelValue:null,dismissValue:null,input:false,initialValue:"",placeholder:"",danger:false,eyebrow:"KERNO WORKSPACE"},options||{});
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
    $("#modalCancelButton").onclick=()=>finish(opts.cancelValue);
    $("#modalDismissButton").onclick=()=>finish(opts.dismissValue);
    modal.onclick=e=>{if(e.target===modal)finish(opts.dismissValue);};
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
  if(state.screen==="settings")updateSettingsDirtyUI();else saveSettings();
  const label=state.settings.theme==="mono"?"Black & white":state.settings.theme==="light"?"Light":"Dark";
  notify("Theme changed",label+" appearance applied across Kerno.");
}
function makeId(){return crypto&&crypto.randomUUID?crypto.randomUUID():"kerno-"+Date.now()+"-"+Math.random().toString(36).slice(2);}
function dbOpen(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,DB_VERSION);r.onupgradeneeded=()=>{const d=r.result,tx=r.transaction;const projects=d.objectStoreNames.contains("projects")?tx.objectStore("projects"):d.createObjectStore("projects",{keyPath:"id"});if(!projects.indexNames.contains("ownerId"))projects.createIndex("ownerId","ownerId",{unique:false});if(!d.objectStoreNames.contains("meta"))d.createObjectStore("meta",{keyPath:"key"});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error("Tutup tab Kerno lain, lalu muat ulang agar penyimpanan lokal dapat diperbarui."));});}
function dbReq(store,mode,fn){return new Promise((resolve,reject)=>{const tx=database.transaction(store,mode),r=fn(tx.objectStore(store));r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error||Error("Storage transaction aborted"));});}
const get=(s,k)=>dbReq(s,"readonly",o=>o.get(k)), put=(s,v)=>dbReq(s,"readwrite",o=>o.put(v)), all=s=>dbReq(s,"readonly",o=>o.getAll()), clear=s=>dbReq(s,"readwrite",o=>o.clear());
function currentOwnerId(){return state.authenticated&&state.authUser&&state.authUser.id?String(state.authUser.id):"";}
function recentStorageKey(ownerId=currentOwnerId()){return "hiddenRecent:"+String(ownerId||"anonymous");}
async function listOwnedProjects(ownerId=currentOwnerId()){
  if(!ownerId||!database)return [];
  const rows=await dbReq("projects","readonly",store=>store.indexNames.contains("ownerId")?store.index("ownerId").getAll(String(ownerId)):store.getAll());
  return (rows||[]).filter(project=>project&&String(project.ownerId||"")===String(ownerId));
}
async function deleteOwnedProjects(ownerId=currentOwnerId()){
  if(!ownerId||!database)return 0;
  const projects=await listOwnedProjects(ownerId);
  for(const project of projects)await dbReq("projects","readwrite",store=>store.delete(project.id));
  return projects.length;
}
async function claimLegacyProjectsForUser(ownerId){
  if(!ownerId||!database)return 0;
  const claim=await get("meta","legacyProjectOwner");
  const legacy=(await all("projects")).filter(project=>project&&!project.ownerId);
  if(!legacy.length)return 0;
  if(claim&&claim.value&&String(claim.value)!==String(ownerId))return 0;
  if(!claim)await put("meta",{key:"legacyProjectOwner",value:String(ownerId),claimedAt:Date.now()});
  for(const project of legacy){project.ownerId=String(ownerId);await put("projects",project);}
  return legacy.length;
}
async function loadSettings(){try{const x=await get("meta","settings");if(x&&x.value)state.settings=Object.assign({},DEFAULTS,x.value);}catch(_){try{state.settings=Object.assign({},DEFAULTS,JSON.parse(localStorage.getItem("kerno-settings")||"{}"));}catch(__){}}}
async function saveSettings(){
  try{await put("meta",{key:"settings",value:state.settings});return true;}
  catch(error){try{localStorage.setItem("kerno-settings",JSON.stringify(state.settings));return true;}
    catch(_){notify("Settings could not be saved","Browser storage is unavailable.","error");return false;}}
}
function normalizePath(p){const raw=String(p||"").split(String.fromCharCode(92)).join("/").replace(/^\/+/,"");const parts=[];for(const x of raw.split("/")){if(!x||x===".")continue;if(x===".."||/[\x00-\x1f]/.test(x))return "";parts.push(x);}return parts.join("/");}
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
function show(name){if(["hub","newProject","settings","account","app"].includes(name)&&!state.authenticated){state.authMode="login";name="auth";}state.screen=name;["welcome","auth","hub","newProject","settings","account","app","tutorial"].forEach(x=>{const screen=$("#"+x+"Screen");if(screen)screen.classList.toggle("hidden",x!==name);});const active=$("#"+name+"Screen");if(active){active.scrollTop=0;active.classList.remove("screen-enter");requestAnimationFrame(()=>active.classList.add("screen-enter"));}if(name==="welcome"){refreshRecent();setupLandingReveal();updateLandingChrome();}if(name==="auth"){const signup=state.authMode==="signup";$("#authLoginForm").classList.toggle("hidden",signup);$("#authSignupForm").classList.toggle("hidden",!signup);}if(name==="hub"){setHubView(state.hubView);renderProjectHub();}if(name==="tutorial"){renderTutorialProgress();setupTutorialObserver();}}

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
  state.tutorialReturnScreen=state.screen==="hub"?"hub":"welcome";
  setLandingTabActive("academy");
  show("tutorial");
  const screen=$("#tutorialScreen");if(screen)screen.scrollTop=0;
}
function setupTutorialObserver(){
  if(state.tutorialObserver){state.tutorialObserver.disconnect();state.tutorialObserver=null;}
  if(!("IntersectionObserver" in window))return;
  const screen=$("#tutorialScreen");
  const links=$$("#tutorialContents a");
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

function openNewProjectWizard(returnScreen="hub"){
  if(!state.authenticated){showAuthScreen("signup");return;}
  try{
    state.newProjectReturn=returnScreen;
    syncWizardDefaults();
    show("newProject");
    const nameField=$("#projectNameInput");
    if(nameField)requestAnimationFrame(()=>nameField.focus({preventScroll:true}));
  }catch(error){
    console.error("Kerno project wizard failed to open:",error);
    notify("Wizard proyek tidak dapat dibuka",error&&error.message?error.message:"Terjadi kesalahan saat menyiapkan konfigurasi proyek.");
  }
}


function setLandingTabActive(tab){
  const map={features:$("#landingFeaturesButton"),workflow:$("#landingWorkflowButton"),academy:$("#landingTutorialButton")};
  Object.entries(map).forEach(([key,button])=>{
    if(!button)return;
    const active=key===tab;
    button.classList.toggle("active",active);
    if(active)button.setAttribute("aria-current","location");
    else button.removeAttribute("aria-current");
  });
}
function updateLandingChrome(){
  const screen=$("#welcomeScreen"),header=screen&&$(".welcome-top",screen);
  if(!screen||!header)return;
  header.classList.toggle("is-scrolled",screen.scrollTop>12);
  if(state.screen!=="welcome")return;
  const threshold=header.getBoundingClientRect().bottom+105;
  const workflow=$("#workflowSection"),platform=$("#platformSection");
  if(workflow&&workflow.getBoundingClientRect().top<=threshold)setLandingTabActive("workflow");
  else if(platform&&platform.getBoundingClientRect().top<=threshold)setLandingTabActive("features");
  else setLandingTabActive("features");
}
function setupLandingNavigation(){
  const screen=$("#welcomeScreen");
  if(!screen||screen.dataset.landingNavReady==="true")return;
  screen.dataset.landingNavReady="true";
  screen.addEventListener("scroll",()=>{
    if(state.landingScrollFrame)return;
    state.landingScrollFrame=requestAnimationFrame(()=>{
      state.landingScrollFrame=0;
      updateLandingChrome();
    });
  },{passive:true});
  updateLandingChrome();
}

function scrollLandingTo(id){
  const target=$("#"+id);
  if(!target)return;
  setLandingTabActive(id==="workflowSection"?"workflow":"features");
  target.scrollIntoView({behavior:state.settings.reduceMotion?"auto":"smooth",block:"start"});
}
async function handleTutorialAction(action){
  if(action==="settings-toolchain"){
    state.category="toolchain";openSettings("tutorial");return;
  }
  if(action==="new-project"){
    openNewProjectWizard("tutorial");return;
  }
  if(action==="build"){
    if(!state.project){notify("Create a project first","The Build workspace needs a kernel project.");openNewProjectWizard("tutorial");return;}
    await openProject();
    return;
  }
}

function emptyRecent(){const d=document.createElement("div");d.className="recent-empty";d.innerHTML="<span>⌁</span><div><strong></strong><p></p></div>";$("strong",d).textContent=tr("noRecent");$("p",d).textContent=tr("noRecentDesc");return d;}
async function clearRecentHistory(){
  const button=$("#clearRecentButton"),ownerId=currentOwnerId();
  if(!button||button.disabled)return;
  if(!ownerId){notify("History not cleared","Masuk ke akun untuk mengelola riwayat proyek.");return;}
  if(!database){notify("History not cleared","Browser storage is not ready. Reload Kerno and try again.");return;}
  button.disabled=true;button.setAttribute("aria-busy","true");
  try{
    if(state.settings.confirmDestructive&&!await confirmInApp(
      "Ini hanya menyembunyikan proyek akun aktif dari daftar terbaru. Source code tetap tersimpan di perangkat.",
      "Bersihkan riwayat akun ini?"
    ))return;
    const [allProjects,hidden]=await Promise.all([all("projects"),get("meta",recentStorageKey(ownerId))]);
    const projects=allProjects.filter(project=>String(project.ownerId||"")===String(ownerId));
    const previousIds=hidden&&Array.isArray(hidden.value)?hidden.value:[];
    const allIds=[...new Set([...previousIds,...projects.map(project=>project.id)])];
    await put("meta",{key:recentStorageKey(ownerId),value:allIds,updatedAt:Date.now()});
    await refreshRecent();
    notify("Recent history cleared",projects.length
      ?projects.length+" project(s) hidden. Project files were not deleted."
      :"There were no saved projects for this account.");
  }catch(error){
    notify("Could not clear history",error&&error.message?error.message:"Browser storage is unavailable.");
  }finally{
    button.disabled=false;button.removeAttribute("aria-busy");
  }
}
async function refreshRecent(){
  try{
    const ownerId=currentOwnerId(),key=recentStorageKey(ownerId);
    const [projects,hidden]=ownerId?await Promise.all([listOwnedProjects(ownerId),get("meta",key)]):[[],null];
    const hiddenIds=new Set(hidden&&hidden.value||[]);
    state.recent=projects.filter(project=>!hiddenIds.has(project.id)).sort((a,b)=>Number(b.updatedAt||b.createdAt||0)-Number(a.updatedAt||a.createdAt||0)).slice(0,12);
  }catch(_){state.recent=[];}
  const host=$("#recentProjects");host.innerHTML="";
  if(!state.recent.length){host.append(emptyRecent());return;}
  state.recent.forEach(project=>{
    const button=document.createElement("button");button.className="recent-item";
    button.innerHTML='<span class="recent-icon">K</span><span class="recent-copy"><strong></strong><small></small></span><span class="recent-open">OPEN →</span>';
    $("strong",button).textContent=project.name;
    $("small",button).textContent=(project.config&&project.config.architecture||"unknown")+" · "+Object.keys(project.files||{}).length+" files · "+new Date(project.updatedAt||project.createdAt).toLocaleDateString();
    button.onclick=()=>loadProject(project.id);host.append(button);
  });
}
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
  for(let step=0;step<3;step++)if(!validateWizardStep(step)){setWizardStep(step,false);return;}
  const c=wizardConfig(),name=c.name,template=$("#templateSelect").value;if(!validName(name)){setWizardStep(0,false);return;}
  state.settings.defaultArchitecture=c.architecture;state.settings.defaultFirmware=c.firmware;state.settings.defaultBootloader=c.bootloader;
  state.settings.defaultKernelLanguage=c.kernelLanguage;state.settings.guestMemoryMiB=c.memory.guestMiB;state.settings.qemuVcpus=c.qemu.vcpus;
  state.settings.qemuMachine=c.qemu.machine;state.settings.qemuCpuModel=c.qemu.cpuModel;state.settings.qemuDisplay=c.qemu.display;
  state.settings.qemuAcceleration=c.qemu.acceleration;state.settings.qemuNetwork=c.qemu.network;state.settings.defaultTemplate=template;await saveSettings();
  state.project={id:makeId(),ownerId:currentOwnerId(),name,config:c,files:scaffold(c,template),template,machines:createDefaultMachineProfiles(c),activeMachineId:null,createdAt:Date.now(),updatedAt:Date.now()};
  state.project.activeMachineId=state.project.machines[0].id;syncMachineProfileToConfig(state.project);
  await saveProject(true);await openProject();notify(wizardText("Workspace OS berhasil dibuat","OS workspace created"),Object.keys(state.project.files).length+" "+wizardText("berkas awal berhasil dibuat","editable starter files generated")+".");
}
const KERNO_CRITICAL_PROJECT_DIRS=["boot","arch","kernel","src/boot","src/arch"];
const KERNO_CRITICAL_PROJECT_FILES=["linker.ld","grub.cfg","boot.asm","boot.s","_start.asm","_start.s","entry.asm","entry.s","start.asm","start.s","kernel_entry.asm","kernel_entry.s"];
function safeProjectRelativePath(path){
  const normalized=normalizePath(path);
  if(!normalized)return "";
  const blocked=new Set(["__proto__","prototype","constructor"]);
  return normalized.split("/").some(part=>blocked.has(part.toLowerCase()))?"":normalized;
}
function isCriticalProjectPath(path){
  const normalized=normalizePath(path).toLowerCase();
  if(!normalized)return false;
  if(KERNO_CRITICAL_PROJECT_DIRS.some(dir=>normalized===dir||normalized.startsWith(dir+"/")))return true;
  return KERNO_CRITICAL_PROJECT_FILES.includes(normalized.split("/").pop());
}
function clearSourceTreeDropState(host){
  if(!host)return;
  host.classList.remove("is-root-drop-target");
  $$(".tree-folder.is-drop-target",host).forEach(folder=>folder.classList.remove("is-drop-target"));
}
function bindSourceTreeDnD(host){
  if(!host||host.dataset.dndBound==="true")return;
  host.dataset.dndBound="true";
  const canAccept=transfer=>{
    const types=Array.from(transfer&&transfer.types||[]);
    return !!state.draggingTreePath||types.includes("application/x-kerno-project-file")||types.includes("Files");
  };
  host.addEventListener("dragover",event=>{
    if(!canAccept(event.dataTransfer))return;
    event.preventDefault();
    clearSourceTreeDropState(host);
    const folder=event.target.closest(".tree-folder[data-folder-path]");
    if(folder)folder.classList.add("is-drop-target");
    else host.classList.add("is-root-drop-target");
    const internal=!!state.draggingTreePath||Array.from(event.dataTransfer.types||[]).includes("application/x-kerno-project-file");
    event.dataTransfer.dropEffect=internal?"move":"copy";
  });
  host.addEventListener("dragleave",event=>{
    if(event.relatedTarget&&host.contains(event.relatedTarget))return;
    clearSourceTreeDropState(host);
  });
  host.addEventListener("drop",async event=>{
    if(!canAccept(event.dataTransfer))return;
    event.preventDefault();
    clearSourceTreeDropState(host);
    const folder=event.target.closest(".tree-folder[data-folder-path]");
    const destination=folder?folder.dataset.folderPath:"";
    const source=state.draggingTreePath||event.dataTransfer.getData("application/x-kerno-project-file");
    if(source){await moveProjectFile(source,destination);return;}
    if(event.dataTransfer.files&&event.dataTransfer.files.length)await importDroppedFiles(event.dataTransfer.files,destination);
  });
}
async function moveProjectFile(sourcePath,targetDirectory){
  if(!state.project)return false;
  const source=safeProjectRelativePath(sourcePath),rawDirectory=normalizePath(targetDirectory||"");
  const directory=rawDirectory?safeProjectRelativePath(rawDirectory):"";
  if((rawDirectory&&!directory)||!source||!Object.prototype.hasOwnProperty.call(state.project.files,source)){
    notify("File move cancelled","The source file is no longer in this project.","error");return false;
  }
  const name=source.split("/").pop();
  const destination=safeProjectRelativePath(directory?directory+"/"+name:name);
  if(!destination||destination.length>180||destination.endsWith("/")||binaryPath(destination)){
    notify("Invalid destination","Choose a valid project folder for this source file.","error");return false;
  }
  if(source===destination){notify("File is already here",source);return false;}
  if(Object.prototype.hasOwnProperty.call(state.project.files,destination)){
    notify("File not moved","A file with that name already exists. Kerno will not overwrite it.","error");return false;
  }
  const critical=isCriticalProjectPath(source)||isCriticalProjectPath(destination);
  if(critical){
    const confirmed=await showInAppDialog({
      title:"Move a critical OS file?",
      message:"This file is part of the boot, architecture or linker structure. Moving it may break build paths or prevent the OS from booting. Continue only after reviewing the destination.",
      confirmLabel:"Move file",cancelLabel:"Cancel",danger:true
    });
    if(confirmed!==true)return false;
  }
  syncEditor();
  const content=state.project.files[source],oldModel=state.models[source];
  if(oldModel){
    if(state.editor&&state.editor.getModel()===oldModel)state.editor.setModel(null);
    if(state.splitEditor&&state.splitEditor.getModel()===oldModel)state.splitEditor.setModel(null);
    const timer=quickCheckTimers.get(oldModel);if(timer)clearTimeout(timer);
    delete state.models[source];
    try{oldModel.dispose();}catch(_){}
  }
  state.project.files[destination]=content;
  delete state.project.files[source];
  state.tabs=state.tabs.map(path=>path===source?destination:path);
  if(state.activeFile===source)state.activeFile=destination;
  if(state.splitFile===source)state.splitFile=destination;
  renderTree();renderTabs();renderEditor();
  if(state.editor)state.editor.setModel(state.activeFile?ensureModel(state.activeFile):null);
  const splitSelect=$("#splitFileSelect");
  if(splitSelect){
    splitSelect.replaceChildren();
    Object.keys(state.project.files).forEach(path=>{
      const option=document.createElement("option");option.value=path;option.textContent=path;option.selected=path===state.splitFile;splitSelect.append(option);
    });
  }
  if(state.splitEditor)state.splitEditor.setModel(state.splitFile?ensureModel(state.splitFile):null);
  const saved=await saveProject(true);
  if(state.editor)state.editor.layout();if(state.splitEditor)state.splitEditor.layout();
  if(!saved){notify("File moved in this session","The project could not be saved to browser storage. Export a backup before leaving.","error");return false;}
  notify("File moved",source+" → "+destination);
  if(critical)notify("Review OS structure","Check bootloader, linker and source references after moving a critical file.","warning");
  return true;
}
async function importDroppedFiles(fileList,targetDirectory){
  if(!state.project)return 0;
  const directory=normalizePath(targetDirectory||"");
  const candidates=Array.from(fileList||[]).map(file=>{
    const raw=file.webkitRelativePath||file.name||"";
    return {file,path:safeProjectRelativePath(directory?directory+"/"+raw:raw)};
  });
  const critical=candidates.some(item=>item.path&&isCriticalProjectPath(item.path));
  if(critical){
    const confirmed=await showInAppDialog({
      title:"Import into a critical OS folder?",
      message:"These files target boot, architecture or linker paths. Importing them can change how the OS builds or boots. Continue?",
      confirmLabel:"Import files",cancelLabel:"Cancel",danger:true
    });
    if(confirmed!==true)return 0;
  }
  let total=fileSize(state.project),skipped=0;
  const added=[];
  for(const item of candidates){
    const file=item.file,path=item.path;
    if(!path||path.length>180||path==="KernoProject.json"||/\.(zip|kerno)$/i.test(file.name)||binaryPath(path)||
      Object.prototype.hasOwnProperty.call(state.project.files,path)||file.size>FILE_LIMIT||total+file.size>PROJECT_LIMIT){
      skipped++;continue;
    }
    try{
      const content=await file.text(),size=new Blob([content]).size;
      if(size>FILE_LIMIT||total+size>PROJECT_LIMIT){skipped++;continue;}
      state.project.files[path]=content;total+=size;added.push(path);
    }catch(_){skipped++;}
  }
  if(!added.length){
    notify("No files imported",skipped?"Unsupported, duplicate or oversized files were skipped.":"Drop plain-text source files into a project folder.");
    return 0;
  }
  renderTree();
  if(added[0])openFile(added[0]);
  renderTabs();
  const saved=await saveProject(true);
  notify(saved?"Files imported":"Files imported in this session",added.length+" file(s) added"+(skipped?"; "+skipped+" skipped":"")+".",saved?"success":"warning");
  return added.length;
}
function renderTree(){
  const host=$("#sourceTree");
  if(!host||!state.project)return;
  bindSourceTreeDnD(host);
  host.replaceChildren();
  const root={dirs:{},files:[]};
  Object.keys(state.project.files).sort().forEach(path=>{
    let node=root;const parts=path.split("/");
    parts.slice(0,-1).forEach(dir=>{
      if(!node.dirs[dir])node.dirs[dir]={dirs:{},files:[]};
      node=node.dirs[dir];
    });
    node.files.push({path,name:parts[parts.length-1]});
  });
  function draw(parent,node,prefix=""){
    Object.keys(node.dirs).sort().forEach(name=>{
      const directory=prefix?prefix+"/"+name:name;
      const wrap=document.createElement("div");wrap.className="tree-folder";wrap.dataset.folderPath=directory;
      const head=document.createElement("button");head.type="button";head.className="tree-folder-head";head.dataset.folderPath=directory;
      head.innerHTML='<span class="folder-arrow">⌄</span><span class="folder-icon">▰</span><span></span>';
      $("span:last-child",head).textContent=name;
      const content=document.createElement("div");content.className="folder-contents";content.dataset.folderPath=directory;
      head.onclick=()=>{content.classList.toggle("hidden");$(".folder-arrow",head).textContent=content.classList.contains("hidden")?"›":"⌄";};
      wrap.append(head,content);draw(content,node.dirs[name],directory);parent.append(wrap);
    });
    node.files.forEach(file=>{
      const button=document.createElement("button");button.type="button";
      button.className="tree-file"+(file.path===state.activeFile?" active":"");
      button.draggable=true;button.dataset.filePath=file.path;
      const icon=fileBadge(file.path);
      button.innerHTML='<span class="file-type-mark"></span><span class="tree-file-name"></span><span class="tree-file-dirty" aria-hidden="true"></span>';
      $(".file-type-mark",button).classList.add(icon[1]);$(".file-type-mark",button).textContent=icon[0];
      $(".tree-file-name",button).textContent=file.name;
      $(".tree-file-dirty",button).hidden=true;
      button.setAttribute("aria-label",file.path+"; drag to move into a folder");
      button.onclick=()=>openFile(file.path);
      button.addEventListener("dragstart",event=>{
        state.draggingTreePath=file.path;
        button.classList.add("is-dragging");
        event.dataTransfer.effectAllowed="move";
        event.dataTransfer.setData("application/x-kerno-project-file",file.path);
        event.dataTransfer.setData("text/plain",file.path);
      });
      button.addEventListener("dragend",()=>{
        state.draggingTreePath=null;button.classList.remove("is-dragging");clearSourceTreeDropState(host);
      });
      parent.append(button);
    });
  }
  draw(host,root);
  $("#sourceCount").textContent=Object.keys(state.project.files).length+" files";
  $("#projectStorageSize").textContent=formatBytes(fileSize(state.project));
}
function renderTabs(){
  const host=$("#sourceTabs");if(!host||!state.project)return;
  host.replaceChildren();
  state.tabs=state.tabs.filter(path=>Object.prototype.hasOwnProperty.call(state.project.files,path));
  state.tabs.forEach(path=>{
    const b=document.createElement("div");b.className="source-tab"+(path===state.activeFile?" active":"");
    b.dataset.tabPath=path;b.draggable=true;b.tabIndex=0;b.setAttribute("role","tab");b.setAttribute("aria-selected",String(path===state.activeFile));b.setAttribute("aria-label","Open "+path);
    const ic=fileBadge(path);b.innerHTML='<span class="file-type-mark"></span><span class="source-tab-label"></span><button class="tab-close" type="button" aria-label="Close file" title="Close file">×</button>';
    $(".file-type-mark",b).classList.add(ic[1]);$(".file-type-mark",b).textContent=ic[0];$(".source-tab-label",b).textContent=path.split("/").pop();
    b.addEventListener("click",event=>{if(event.target.closest(".tab-close")){event.stopPropagation();closeTab(path);}else openFile(path);});
    b.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){if(event.target.closest(".tab-close"))return;event.preventDefault();openFile(path);}});
    b.addEventListener("dragstart",event=>{state.draggingTabPath=path;b.classList.add("is-dragging");event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",path);});
    b.addEventListener("dragover",event=>{if(state.draggingTabPath&&state.draggingTabPath!==path){event.preventDefault();event.dataTransfer.dropEffect="move";b.classList.add("drop-target");}});
    b.addEventListener("dragleave",()=>b.classList.remove("drop-target"));
    b.addEventListener("drop",event=>{
      event.preventDefault();b.classList.remove("drop-target");
      const dragged=state.draggingTabPath||event.dataTransfer.getData("text/plain");
      const from=state.tabs.indexOf(dragged),to=state.tabs.indexOf(path);
      if(from>=0&&to>=0&&from!==to){state.tabs.splice(from,1);state.tabs.splice(to,0,dragged);renderTabs();}
    });
    b.addEventListener("dragend",()=>{state.draggingTabPath=null;b.classList.remove("is-dragging");$$(".source-tab.drop-target",host).forEach(tab=>tab.classList.remove("drop-target"));});
    host.append(b);
  });
  const active=host.querySelector(".source-tab.active");
  if(active){const left=active.offsetLeft,right=left+active.offsetWidth;if(left<host.scrollLeft)host.scrollLeft=left;else if(right>host.scrollLeft+host.clientWidth)host.scrollLeft=right-host.clientWidth;}
  updateSourceTabScrollButtons();
}
function ensureModel(path){
  if(!window.monaco||!state.project||!(path in state.project.files))return null;
  if(state.models[path])return state.models[path];
  const projectId=String(state.project.id||"");
  const uri=window.monaco.Uri.parse("file:///kerno/"+path.split("/").map(encodeURIComponent).join("/"));
  // Discard an orphaned URI model so an old project's content-change listener cannot intercept edits.
  const orphan=window.monaco.editor.getModel(uri);
  if(orphan){try{orphan.dispose();}catch(_){}}
  const m=window.monaco.editor.createModel(state.project.files[path],langOf(path),uri);
  m.onDidChangeContent(()=>{
    // A Monaco model can outlive its originating project during a fast project switch.
    if(!state.project||String(state.project.id||"")!==projectId||state.models[path]!==m)return;
    state.project.files[path]=m.getValue();
    $("#editorStatus").textContent=editorText("modified");
    scheduleQuickDiagnostics(m);
    if(state.settings.autosave){clearTimeout(state.saveTimer);state.saveTimer=setTimeout(()=>saveProject(true),Math.max(250,Math.min(5000,Number(state.settings.autoSaveDelayMs)||800)));}
  });
  state.models[path]=m;scheduleQuickDiagnostics(m);return m;
}
function saveProject(silent){
  if(!state.project||!currentOwnerId())return Promise.resolve(false);
  state.project.ownerId=currentOwnerId();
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
    if(!silent) notify("Workspace saved","Project files are stored locally in IndexedDB for this account on this device.");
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
  if(next===3)renderWizardReview();renderWizardPreview();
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
function disposeEditors(){if(state.saveTimer){clearTimeout(state.saveTimer);state.saveTimer=null;}Object.values(state.models).forEach(m=>{const timer=quickCheckTimers.get(m);if(timer)clearTimeout(timer);try{m.dispose();}catch(_){}});state.models={};if(state.editor){state.editor.dispose();state.editor=null;}if(state.splitEditor){state.splitEditor.dispose();state.splitEditor=null;}state.editorProjectId=null;}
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
  const projectId=String(state.project.id||"");
  $("#editorLoading").classList.remove("hidden");$("#editorEngineFallback").classList.add("hidden");$("#editorStatus").textContent=editorText("loadingStatus");
  try{
    if(!monacoLoad)monacoLoad=loadMonacoEngine().catch(error=>{monacoLoad=null;throw error;});
    const m=await monacoLoad;
    if(!state.project||String(state.project.id||"")!==projectId||!state.activeFile)return;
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
    if(!state.project||String(state.project.id||"")!==projectId)return;
    $("#plainEditor").style.display=state.activeFile?"block":"none";
    if(state.activeFile)$("#plainEditor").value=state.project.files[state.activeFile];
    $("#editorEngineFallback").classList.toggle("hidden",!state.activeFile);$("#editorFallbackMessage").textContent=editorText("fallbackBody");
    $("#editorStatus").textContent=editorText("basicReady");
  }finally{
    if(state.project&&String(state.project.id||"")===projectId)$("#editorLoading").classList.add("hidden");
  }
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
    parameterHints:{enabled:!!state.settings.codeAssist},hover:{enabled:true},matchBrackets:"always",autoIndent:"full",
    formatOnPaste:!!state.settings.formatOnPaste,formatOnType:true,
    autoClosingBrackets:state.settings.autoClosingBrackets?"always":"never",autoClosingQuotes:state.settings.autoClosingBrackets?"always":"never",
    autoSurround:"languageDefined",wordBasedSuggestions:"currentDocument",suggestSelection:"first",tabCompletion:"on",
    stickyScroll:{enabled:!!state.settings.stickyScroll},renderLineHighlight:state.settings.renderLineHighlight||"line",
    unicodeHighlight:{invisibleCharacters:true,ambiguousCharacters:false}
  };
  [state.editor,state.splitEditor].forEach(e=>{if(e)e.updateOptions(options);});
  if(window.monaco)window.monaco.editor.setTheme(state.settings.theme==="light"?"kerno-light":state.settings.theme==="mono"?"kerno-mono":"kerno-dark");
}
function openSplit(){if(!window.monaco||!state.editor)return;$("#splitPane").classList.remove("hidden");const paths=Object.keys(state.project.files);state.splitFile=state.splitFile&&state.project.files[state.splitFile]!==undefined?state.splitFile:(paths.find(x=>x!==state.activeFile)||state.activeFile);const sel=$("#splitFileSelect");sel.innerHTML="";paths.forEach(path=>{const o=document.createElement("option");o.value=path;o.textContent=path;o.selected=path===state.splitFile;sel.append(o);});if(!state.splitEditor)state.splitEditor=window.monaco.editor.create($("#splitMonacoPane"),monacoOptions(ensureModel(state.splitFile)));else state.splitEditor.setModel(ensureModel(state.splitFile));}
function toggleSplit(){if($("#splitPane").classList.contains("hidden"))openSplit();else $("#splitPane").classList.add("hidden");}
async function openProject(){
  if(!state.authenticated){showAuthScreen("login");return;}
  if(!state.project){notify("Project tidak tersedia","Pilih atau buat workspace terlebih dahulu.","error");show("hub");return;}
  closeDesktopInstallPrompt();
  const nextProjectId=String(state.project.id||"");
  if(state.editorProjectId&&state.editorProjectId!==nextProjectId){
    disposeEditors();
    state.tabs=[];state.activeFile=null;state.splitFile=null;
  }
  state.editorProjectId=nextProjectId;
  const paths=Object.keys(state.project.files||{});
  state.tabs=(state.tabs||[]).filter(path=>Object.prototype.hasOwnProperty.call(state.project.files,path));
  if(!state.activeFile||!Object.prototype.hasOwnProperty.call(state.project.files,state.activeFile))state.activeFile=state.tabs.find(path=>state.project.files[path]!==undefined)||paths[0]||null;
  if(state.activeFile&&!state.tabs.includes(state.activeFile))state.tabs.push(state.activeFile);
  show("app");
  updateProjectHeader();renderTree();renderTabs();renderEditor();renderMachine();
  switchWorkspace("source");
  if(state.activeFile)initMonaco();
}
async function loadProject(id){
  try{
    if(!currentOwnerId())throw Error("Masuk ke akun Kerno terlebih dahulu.");
    const project=await get("projects",id);
    if(!project)throw Error("Project not found in browser storage.");
    if(String(project.ownerId||"")!==currentOwnerId())throw Error("Proyek ini bukan milik akun aktif.");
    state.project=project;
    const key=recentStorageKey(),hidden=await get("meta",key);
    const ids=(hidden&&hidden.value||[]).filter(value=>value!==id);
    await put("meta",{key,value:ids});
    await openProject();
  }catch(error){notify("Could not load project",error.message);}
}
function createSourceFile(){
  if(!state.project)return;
  const form=$("#sourceNewFileForm"),input=$("#sourceNewFilePath");
  if(!form||!input)return;
  form.classList.remove("hidden");input.value="src/new_module.cpp";
  requestAnimationFrame(()=>{input.focus({preventScroll:true});input.select();});
}
async function commitNewSourceFile(event){
  event.preventDefault();if(!state.project)return;
  const input=$("#sourceNewFilePath"),form=$("#sourceNewFileForm");
  const path=normalizePath(input.value.trim());
  if(!path||path.length>180||! /^[A-Za-z0-9_.\/-]+$/.test(path)||path.endsWith("/")||state.project.files[path]!==undefined){
    notify("Path file tidak valid","Gunakan path relatif baru, misalnya src/interrupts.cpp.","error");input.focus();return;
  }
  const ext=path.split(".").pop().toLowerCase();
  state.project.files[path]=["asm","s","inc"].includes(ext)?"; New NASM source\nBITS 32\nSECTION .text\n":["c","cpp","h","hpp"].includes(ext)?"#include <stdint.h>\n\n// New kernel module\n":"";
  form.classList.add("hidden");renderTree();openFile(path);await saveProject(true);notify("Source file created",path);
}
function binaryPath(p){return /\.(iso|elf|bin|o|a|so|dll|exe|png|jpe?g|gif|webp|ico|pdf|mp3|mp4|woff2?|ttf)$/i.test(p);}
async function importZip(file){const Zip=await loadJSZip();const zip=await Zip.loadAsync(file);let n=0,skip=0,total=fileSize(state.project);const entries=[];zip.forEach((p,e)=>{if(!e.dir)entries.push([p,e]);});for(const [raw,e] of entries){const p=normalizePath(raw);if(!p||binaryPath(p)||p==="KernoProject.json"){skip++;continue;}const content=await e.async("string"),size=new Blob([content]).size;if(size>FILE_LIMIT||total+size>PROJECT_LIMIT){skip++;continue;}total+=size;state.project.files[p]=content;n++;}const m=zip.file("KernoProject.json");if(m){try{const data=JSON.parse(await m.async("string"));if(data.config)state.project.config=Object.assign(state.project.config,data.config);if(Array.isArray(data.machines))state.project.machines=data.machines;if(data.activeMachineId)state.project.activeMachineId=data.activeMachineId;if(data.name)state.project.name=data.name;}catch(_){}}return {n,skip};}
async function importMany(list,strip){const files=Array.from(list||[]);let n=0,skip=0,total=fileSize(state.project);const root=files.length&&files.every(f=>f.webkitRelativePath)&&files.map(f=>f.webkitRelativePath.split("/")[0]).every(x=>x===files[0].webkitRelativePath.split("/")[0])?files[0].webkitRelativePath.split("/")[0]:"";for(const f of files){try{if(/\.(zip|kerno)$/i.test(f.name)){const r=await importZip(f);n+=r.n;skip+=r.skip;continue;}let p=f.webkitRelativePath||f.name;if(strip&&root)p=p.split("/").slice(1).join("/");p=normalizePath(p);if(!p||binaryPath(p)||f.size>FILE_LIMIT||total+f.size>PROJECT_LIMIT){skip++;continue;}state.project.files[p]=await f.text();total+=f.size;n++;}catch(_){skip++;}}if(n){const next=Object.keys(state.project.files).find(x=>!state.tabs.includes(x));if(next)openFile(next);renderTree();renderTabs();await saveProject(true);}notify(n+" file(s) imported",skip?skip+" item(s) skipped due to type/path/size limits.":"Project updated.");}
function exportFile(){if(!state.project||!state.activeFile)return;syncEditor();download(new Blob([state.project.files[state.activeFile]],{type:"text/plain;charset=utf-8"}),state.activeFile.split("/").pop());notify("Source file exported",state.activeFile);}
async function exportProject(){if(!state.project)return;syncEditor();const manifest={format:"kerno-project",version:2,id:state.project.id,name:state.project.name,config:state.project.config,machines:state.project.machines||[],activeMachineId:state.project.activeMachineId||null,files:state.project.files,createdAt:state.project.createdAt,exportedAt:new Date().toISOString()};let Zip;try{Zip=await loadJSZip();}catch(_){download(new Blob([JSON.stringify(manifest,null,2)],{type:"application/json"}),safeName(state.project.name)+".kerno-project.json");notify("ZIP library unavailable","A JSON project manifest was exported instead.");return;}const z=new Zip();Object.entries(state.project.files).forEach(([p,v])=>z.file(p,v));z.file("KernoProject.json",JSON.stringify(manifest,null,2));download(await z.generateAsync({type:"blob",compression:"DEFLATE"}),safeName(state.project.name)+".kerno.zip");notify("Project archive exported",Object.keys(state.project.files).length+" files included.");}
function cleanProjectFiles(files){const out={};let size=0;Object.entries(files).forEach(([raw,text])=>{const p=normalizePath(raw);if(!p||binaryPath(p)||typeof text!=="string")return;const n=new Blob([text]).size;if(n>FILE_LIMIT||size+n>PROJECT_LIMIT)return;size+=n;out[p]=text;});return out;}
async function refreshKernoAccountProfile(){
  const client=getSupabaseClient(),user=state.authUser;
  if(!client||!user||!user.id)return null;
  const ownerId=String(user.id);
  let {data,error}=await client.from("profiles").select("display_name,avatar_url,avatar_path,updated_at").eq("id",ownerId).maybeSingle();
  if(error)throw error;
  if(!state.authenticated||currentOwnerId()!==ownerId)return null;
  if(!data){
    const metadata=await client.auth.getUser();
    if(!state.authenticated||currentOwnerId()!==ownerId)return null;
    const fallbackName=user.name||metadata.data&&metadata.data.user&&metadata.data.user.user_metadata&&metadata.data.user.user_metadata.full_name||"Kerno User";
    const result=await client.from("profiles").upsert({
      id:ownerId,display_name:String(fallbackName).slice(0,80),updated_at:new Date().toISOString()
    },{onConflict:"id"}).select("display_name,avatar_url,avatar_path,updated_at").single();
    if(result.error)throw result.error;
    data=result.data;
  }
  if(!state.authenticated||currentOwnerId()!==ownerId)return null;
  state.accountProfile=data;state.accountProfileUserId=ownerId;
  if(data&&data.display_name)state.authUser={...state.authUser,name:data.display_name,avatar_url:data.avatar_url||null};
  return state.accountProfile;
}
function accountStatus(id,message,isError=false){
  const node=$("#"+id);if(!node)return;
  node.textContent=message||"";node.classList.toggle("is-error",!!isError);node.classList.toggle("is-success",!!message&&!isError);
}
function bindAccountSettings(){
  if(state.authProvider!=="supabase"){
    const signOut=$("#accountSignOutButton"),remove=$("#accountDeleteButton");
    if(signOut)signOut.onclick=logoutDemoUser;
    if(remove)remove.onclick=deleteKernoAccount;
    return;
  }
  const choose=()=>$("#accountAvatarInput").click();
  $("#accountChooseAvatarButton").onclick=choose;
  $("#accountChooseAvatarText").onclick=choose;
  $("#accountAvatarInput").onchange=async event=>{
    const file=event.target.files&&event.target.files[0];event.target.value="";
    if(!file)return;
    try{
      if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Gunakan foto JPG, PNG, atau WebP.");
      if(file.size>2*1024*1024)throw new Error("Ukuran foto maksimal 2 MiB.");
      await uploadKernoAvatar(file);
    }catch(error){accountStatus("accountProfileStatus",error.message||"Foto profil gagal diperbarui.",true);}
  };
  $("#accountRemoveAvatarButton").onclick=removeKernoAvatar;
  $("#accountSaveProfileButton").onclick=saveKernoProfile;
  $("#accountChangeEmailButton").onclick=changeKernoEmail;
  $("#accountChangePasswordButton").onclick=changeKernoPassword;
  $("#accountSignOutButton").onclick=logoutDemoUser;
  $("#accountDeleteButton").onclick=deleteKernoAccount;
}
async function uploadKernoAvatar(file){
  const client=getSupabaseClient(),user=state.authUser;
  if(!client||!user||state.authProvider!=="supabase")throw new Error("Foto profil cloud memerlukan akun Supabase.");
  accountStatus("accountProfileStatus","Mengunggah foto profil…");
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
  const oldPath=state.accountProfile&&state.accountProfile.avatar_path;
  const path=String(user.id)+"/"+makeId()+"."+ext;
  const {error:uploadError}=await client.storage.from("kerno-avatars").upload(path,file,{contentType:file.type,cacheControl:"3600",upsert:false});
  if(uploadError)throw uploadError;
  const {data:publicData}=client.storage.from("kerno-avatars").getPublicUrl(path);
  const avatarUrl=publicData&&publicData.publicUrl;
  const {data,error}=await client.from("profiles").update({
    avatar_url:avatarUrl,avatar_path:path,updated_at:new Date().toISOString()
  }).eq("id",user.id).select("display_name,avatar_url,avatar_path,updated_at").single();
  if(error){
    await client.storage.from("kerno-avatars").remove([path]);
    throw error;
  }
  state.accountProfile=data;state.authUser={...state.authUser,avatar_url:data.avatar_url};
  if(oldPath&&String(oldPath).startsWith(String(user.id)+"/"))await client.storage.from("kerno-avatars").remove([oldPath]);
  await renderSettings("account");await renderProjectHub();
  notify("Foto profil diperbarui","Foto baru tersimpan pada bucket avatar Kerno.");
}
async function removeKernoAvatar(){
  const client=getSupabaseClient(),user=state.authUser;
  if(!client||!user)return;
  if(!await confirmInApp("Foto profil Kerno akan dihapus dari Storage. Tindakan ini tidak menghapus akun.","Hapus foto profil?"))return;
  try{
    const oldPath=state.accountProfile&&state.accountProfile.avatar_path;
    if(oldPath&&String(oldPath).startsWith(String(user.id)+"/")){
      const {error}=await client.storage.from("kerno-avatars").remove([oldPath]);
      if(error)throw error;
    }
    const {data,error}=await client.from("profiles").update({avatar_url:null,avatar_path:null,updated_at:new Date().toISOString()}).eq("id",user.id).select("display_name,avatar_url,avatar_path,updated_at").single();
    if(error)throw error;
    state.accountProfile=data;state.authUser={...state.authUser,avatar_url:null};
    await renderSettings("account");await renderProjectHub();
    notify("Foto profil dihapus");
  }catch(error){accountStatus("accountProfileStatus",error.message||"Foto profil gagal dihapus.",true);}
}
async function saveKernoProfile(){
  const client=getSupabaseClient(),user=state.authUser;
  if(!client||!user)return;
  const name=$("#accountDisplayName").value.trim();
  if(name.length<2||name.length>80){accountStatus("accountProfileStatus","Nama tampilan harus terdiri dari 2–80 karakter.",true);return;}
  try{
    accountStatus("accountProfileStatus","Menyimpan profil…");
    const {data,error}=await client.from("profiles").update({display_name:name,updated_at:new Date().toISOString()}).eq("id",user.id).select("display_name,avatar_url,avatar_path,updated_at").single();
    if(error)throw error;
    const {error:metadataError}=await client.auth.updateUser({data:{display_name:name,full_name:name}});
    if(metadataError)console.warn("Kerno profile metadata sync deferred:",metadataError);
    state.accountProfile=data;state.authUser={...state.authUser,name:data.display_name};
    $("#hubGreeting").textContent="Welcome, "+name;
    $("#hubAvatarInitial").textContent=name.trim().charAt(0).toUpperCase();
    accountStatus("accountProfileStatus","Profil berhasil disimpan.");
    notify("Profil diperbarui","Nama tampilan Kerno telah diperbarui.");
  }catch(error){accountStatus("accountProfileStatus",error.message||"Profil gagal disimpan.",true);}
}
async function changeKernoEmail(){
  const client=getSupabaseClient(),user=state.authUser;
  if(!client||!user)return;
  const email=state.accountEmailReauthNoncePending?state.accountPendingEmail:$("#accountNewEmail").value.trim().toLowerCase();
  const nonce=$("#accountEmailNonce").value.trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){accountStatus("accountEmailStatus","Masukkan alamat email yang valid.",true);return;}
  if(email===String(user.email||"").toLowerCase()){accountStatus("accountEmailStatus","Email baru sama dengan email saat ini.",true);return;}
  try{
    accountStatus("accountEmailStatus","Mengirim permintaan perubahan email…");
    const attributes={email};
    if(state.accountEmailReauthNoncePending){
      if(!nonce){accountStatus("accountEmailStatus","Masukkan kode verifikasi yang dikirim ke email.",true);return;}
      attributes.nonce=nonce;
    }
    const {error}=await client.auth.updateUser(attributes);
    if(error){
      if(!state.accountEmailReauthNoncePending&&(error.code==="reauthentication_needed"||/reauthentication.*required/i.test(error.message||""))){
        const {error:reauthError}=await client.auth.reauthenticate();
        if(reauthError)throw reauthError;
        state.accountEmailReauthNoncePending=true;
        state.accountPendingEmail=email;
        $("#accountEmailNonceWrap").classList.remove("hidden");
        $("#accountChangeEmailButton").textContent="Verifikasi dan ubah email";
        accountStatus("accountEmailStatus","Kode verifikasi dikirim. Masukkan kode tersebut untuk melanjutkan.");
        return;
      }
      throw error;
    }
    state.accountEmailReauthNoncePending=false;state.accountPendingEmail="";
    $("#accountEmailNonceWrap").classList.add("hidden");
    $("#accountEmailNonce").value="";$("#accountNewEmail").value="";
    $("#accountChangeEmailButton").textContent="Kirim permintaan perubahan email";
    accountStatus("accountEmailStatus","Permintaan terkirim. Selesaikan konfirmasi email dari kotak masuk sesuai pengaturan Supabase.");
    notify("Konfirmasi email dikirim","Alamat email akan berubah setelah verifikasi selesai.");
  }catch(error){accountStatus("accountEmailStatus",error.message||"Perubahan email gagal.",true);}
}
async function changeKernoPassword(){
  const client=getSupabaseClient(),user=state.authUser;
  if(!client||!user)return;
  const password=$("#accountNewPassword").value,confirm=$("#accountConfirmPassword").value;
  const currentPassword=$("#accountCurrentPassword").value;
  const nonce=$("#accountPasswordNonce").value.trim();
  if(password.length<12){accountStatus("accountPasswordStatus","Gunakan kata sandi minimal 12 karakter.",true);return;}
  if(password!==confirm){accountStatus("accountPasswordStatus","Konfirmasi kata sandi belum cocok.",true);return;}
  try{
    accountStatus("accountPasswordStatus","Memperbarui kata sandi…");
    const attributes={password};
    if(currentPassword)attributes.current_password=currentPassword;
    if(state.accountReauthNoncePending){
      if(!nonce){accountStatus("accountPasswordStatus","Masukkan kode verifikasi yang dikirim ke email.",true);return;}
      attributes.nonce=nonce;
    }
    const {error}=await client.auth.updateUser(attributes);
    if(error){
      if(!state.accountReauthNoncePending&&(error.code==="reauthentication_needed"||/reauthentication.*required/i.test(error.message||""))){
        const {error:reauthError}=await client.auth.reauthenticate();
        if(reauthError)throw reauthError;
        state.accountReauthNoncePending=true;
        $("#accountPasswordNonceWrap").classList.remove("hidden");
        $("#accountChangePasswordButton").textContent="Verifikasi dan ubah kata sandi";
        accountStatus("accountPasswordStatus","Kode verifikasi dikirim. Masukkan kode tersebut untuk melanjutkan.");
        return;
      }
      throw error;
    }
    state.accountReauthNoncePending=false;
    $("#accountPasswordNonceWrap").classList.add("hidden");
    $("#accountPasswordNonce").value="";$("#accountCurrentPassword").value="";
    $("#accountNewPassword").value="";$("#accountConfirmPassword").value="";
    $("#accountChangePasswordButton").textContent="Perbarui kata sandi";
    accountStatus("accountPasswordStatus","Kata sandi berhasil diperbarui.");
    notify("Kata sandi diperbarui","Kata sandi akun Kerno telah diganti.");
  }catch(error){accountStatus("accountPasswordStatus",error.message||"Kata sandi gagal diperbarui.",true);}
}
async function deleteKernoAccount(){
  const user=state.authUser,client=getSupabaseClient();
  if(!user)return;
  if(state.authProvider==="supabase"){
    if(!client){notify("Penghapusan belum tersedia","Sesi Supabase tidak ditemukan.","error");return;}
    try{
      const {data,error}=await client.auth.getUser();
      if(error)throw error;
      const lastSignIn=data.user&&data.user.last_sign_in_at?new Date(data.user.last_sign_in_at).getTime():0;
      if(!Number.isFinite(lastSignIn)||lastSignIn<=0||Date.now()-lastSignIn>15*60*1000){
        const proceed=await confirmInApp(
          "Demi keamanan, sesi akun ini sudah terlalu lama untuk menghapus akun. Keluar sekarang, masuk kembali, lalu ulangi proses penghapusan dari Pengaturan Akun.",
          "Login ulang diperlukan"
        );
        if(proceed)await logoutDemoUser();
        return;
      }
    }catch(error){notify("Sesi tidak dapat diverifikasi",error.message||"Masuk kembali sebelum menghapus akun.","error");return;}
  }
  const typed=await promptInApp(
    "Penghapusan ini permanen. Identitas Supabase, profil dan foto cloud akan dihapus. Semua proyek lokal milik akun ini di browser ini juga akan dihapus. Ketik HAPUS untuk melanjutkan.",
    "",
    "Hapus akun Kerno secara permanen"
  );
  if(typed!=="HAPUS")return;
  try{
    if(state.authProvider==="supabase"){
      if(!client)throw new Error("Sesi Supabase tidak tersedia.");
      const {data,error}=await client.functions.invoke("kerno-delete-account",{body:{confirmation:"DELETE"}});
      if(error)throw error;
      if(!data||data.success!==true)throw new Error(data&&data.error||"Server tidak mengonfirmasi penghapusan akun.");
      try{await client.auth.signOut({scope:"local"});}catch(_){}
    }else{
      const users=readDemoUsers().filter(account=>account.id!==user.id);
      if(!writeDemoUsers(users))throw new Error("Akun lokal tidak dapat dihapus dari penyimpanan browser.");
      try{sessionStorage.removeItem(KERNO_DEMO_SESSION_KEY);}catch(_){}
    }
    await deleteOwnedProjects(String(user.id));
    try{await dbReq("meta","readwrite",store=>store.delete(recentStorageKey(String(user.id))));}catch(_){}
    state.authenticated=false;state.authProvider=null;state.authUser=null;state.accountProfile=null;
    state.project=null;state.activeFile=null;state.tabs=[];state.hubProjects=[];state.recent=[];
    show("welcome");
    notify("Akun telah dihapus","Identitas dan proyek lokal akun ini telah dihapus dari perangkat.");
  }catch(error){accountStatus("accountProfileStatus",error.message||"Penghapusan akun gagal.",true);notify("Akun belum dihapus",error.message||"Periksa koneksi dan coba lagi.","error");}
}
async function renderSettings(category){
  state.category=category;
  if(category==="account"&&state.authProvider==="supabase"){
    try{await refreshKernoAccountProfile();}
    catch(error){state.accountProfile=state.accountProfile||{};notify("Profil belum dapat dimuat",error.message||"Periksa koneksi Supabase.","warning");}
  }
  const isAccount=category==="account";
  if(!isAccount){
    $$(".settings-nav-item").forEach(button=>{
      const active=button.dataset.category===category;button.classList.toggle("active",active);
      if(active)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
    });
    const titleKeys={architecture:"osArchitecture",boot:"bootSettings",diagnostics:"diagnostics",accessibility:"accessibility",shortcuts:"shortcuts"};
    $("#settingsTitle").textContent=tr(titleKeys[category]||category);
    $("#settingsEyebrow").textContent=(category==="osArchitecture"?(activeLocale()==="id"?"OS & ARSITEKTUR":"OS & ARCHITECTURE"):category).replace(/-/g," ").toUpperCase();
  }else{
    $("#accountPageTitle").textContent="Account settings";
    $("#accountPageDescription").textContent="Identitas dan keamanan akun Kerno.";
  }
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
  if(!isAccount){
    const description=activeLocale()==="id"?(descriptionsId[category]||"Konfigurasikan lingkungan pengembangan Kerno."):descriptions[category]||"Configure the Kerno development environment.";
    const help=$("#settingsDescription");
    if(help){help.dataset.help=description;help.title=description;help.setAttribute("aria-label","Category help: "+description);}
  }
  const host=isAccount?$("#accountFields"):$("#settingsFields");
  if(!host)return;
  const s=state.settings;
  const esc=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const option=(key,value,label)=>'<option value="'+esc(value)+'" '+(String(s[key])===String(value)?"selected":"")+'>'+esc(label)+'</option>';
  const select=(key,items)=>'<select data-setting="'+key+'">'+items.map(item=>option(key,item[0],item[1])).join("")+'</select>';
  const input=(key,type,min,max,step,placeholder)=>'<input data-setting="'+key+'" type="'+type+'" value="'+esc(s[key])+'" '+(min!==undefined?'min="'+min+'"':"")+' '+(max!==undefined?'max="'+max+'"':"")+' '+(step!==undefined?'step="'+step+'"':"")+' '+(placeholder?'placeholder="'+esc(placeholder)+'"':"")+'/>';
  const check=key=>'<input data-setting="'+key+'" type="checkbox" '+(s[key]?"checked":"")+'/>';
  const help=(label,description)=>'<button class="kerno-help" type="button" data-help="'+esc(description)+'" aria-label="Help: '+esc(label)+'" title="'+esc(description)+'">!</button>';
  const row=(label,description,control)=>'<div class="setting-row"><div class="setting-copy"><div class="setting-title-row"><strong>'+label+'</strong>'+help(label,description)+'</div></div><div class="setting-control">'+control+'</div></div>';
  const group=(title,content,subtitle="")=>'<section class="settings-group"><div class="settings-group-heading"><h3>'+title+(subtitle?help(title,subtitle):"")+'</h3></div>'+content+'</section>';
  const note=(text)=>'<div class="setting-note-inline">'+help("Additional information",text)+'</div>';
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
  const accelerationItems=[["auto","Automatic · host-aware"],["kvm","KVM · Linux"],["whpx","WHPX · Windows"],["hvf","Hypervisor.framework · macOS"],["tcg","TCG · software"]];
  const languageItems=[["auto",activeLocale()==="id"?"Deteksi otomatis":"Detect automatically"],["id","Bahasa Indonesia"],["en","English"]];
  let html="";

  if(category==="account"&&state.authProvider!=="supabase"){
    const localName=esc(state.authUser&&state.authUser.name||"Local account");
    const localEmail=esc(state.authUser&&state.authUser.email||"");
    html='<section class="account-settings"><div class="settings-group account-session-group"><div><span class="section-kicker">LOCAL DEMO ACCOUNT</span><h3>'+localName+'</h3><p>'+localEmail+' · Akun demo hanya disimpan pada browser ini. Untuk mengelola profil cloud, masuk menggunakan Supabase Auth.</p></div><button class="quiet-button" id="accountSignOutButton" type="button">Keluar dari Kerno</button></div><div class="settings-group account-danger-group"><div><span class="section-kicker">DANGER ZONE</span><h3>Hapus akun lokal</h3><p>Penghapusan menghapus data akun demo dari browser ini dan menghapus proyek lokal milik akun tersebut.</p></div><button class="danger-button" id="accountDeleteButton" type="button">Hapus akun lokal</button></div></section>';
  }
  if(category==="account"&&state.authProvider==="supabase"){
    const user=state.authUser||{},profile=state.accountProfile||{};
    const name=esc(profile.display_name||user.name||"");
    const email=esc(user.email||"");
    const avatar=String(profile.avatar_url||"").startsWith("https://")?esc(profile.avatar_url):"";
    const accountId=esc(user.id||"");
    html='<section class="account-settings">';
    html+='<div class="account-profile-card"><div class="account-avatar-wrap"><img id="accountAvatarPreview" class="account-avatar-preview '+(avatar?"":"hidden")+'" src="'+avatar+'" alt="Foto profil Kerno"><div id="accountAvatarFallback" class="account-avatar-fallback '+(avatar?"hidden":"")+'">'+esc((profile.display_name||user.name||"K").trim().charAt(0).toUpperCase())+'</div><button class="account-avatar-edit" id="accountChooseAvatarButton" type="button" aria-label="Ubah foto profil">✎</button></div><div class="account-profile-summary"><span class="section-kicker">KERNO IDENTITY</span><strong>'+name+'</strong><span>'+email+'</span><small>UID · '+accountId+'</small></div><div class="account-avatar-actions"><button class="quiet-button" id="accountChooseAvatarText" type="button">Ganti foto</button><button class="quiet-button" id="accountRemoveAvatarButton" type="button">Hapus foto</button><input class="hidden" id="accountAvatarInput" type="file" accept="image/jpeg,image/png,image/webp"></div></div>';
    html+='<div class="settings-group account-form-group"><div class="settings-group-heading"><h3>Informasi profil</h3><p>Nama dan foto profil yang ditampilkan pada Kerno.</p></div><div class="account-form-grid"><label>Nama tampilan<input id="accountDisplayName" type="text" maxlength="80" value="'+name+'" autocomplete="name" placeholder="Nama kamu"></label><label>Email akun<input type="email" value="'+email+'" disabled><small>Email utama dikelola melalui Supabase Auth.</small></label></div><div class="account-form-actions"><button class="primary-button" id="accountSaveProfileButton" type="button">Simpan profil</button><span id="accountProfileStatus" role="status" aria-live="polite"></span></div></div>';
    html+='<div class="settings-group account-form-group"><div class="settings-group-heading"><h3>Ubah alamat email</h3><p>Supabase dapat meminta konfirmasi melalui email lama dan email baru sesuai konfigurasi keamanan project.</p></div><label class="account-field">Alamat email baru<input id="accountNewEmail" type="email" autocomplete="email" placeholder="email-baru@contoh.com"></label><label class="account-field hidden" id="accountEmailNonceWrap">Kode verifikasi keamanan<input id="accountEmailNonce" type="text" autocomplete="one-time-code" inputmode="numeric" maxlength="12" placeholder="Masukkan kode email"></label><div class="account-form-actions"><button class="quiet-button" id="accountChangeEmailButton" type="button">Kirim permintaan perubahan email</button><span id="accountEmailStatus" role="status" aria-live="polite"></span></div></div>';
    html+='<div class="settings-group account-form-group"><div class="settings-group-heading"><h3>Password akun</h3><p>Untuk akun Google/GitHub yang belum memiliki password email, isi password baru dan konfirmasi di bawah. Kata sandi saat ini boleh dikosongkan. Gunakan minimal 12 karakter.</p></div><div class="account-form-grid"><label>Kata sandi saat ini (opsional)<input id="accountCurrentPassword" type="password" autocomplete="current-password" placeholder="Kosongkan jika belum punya password"></label><label>Password baru<input id="accountNewPassword" type="password" minlength="12" autocomplete="new-password" placeholder="Minimal 12 karakter"></label><label>Konfirmasi password<input id="accountConfirmPassword" type="password" minlength="12" autocomplete="new-password" placeholder="Ulangi password baru"></label></div><label class="account-field hidden" id="accountPasswordNonceWrap">Kode verifikasi keamanan<input id="accountPasswordNonce" type="text" autocomplete="one-time-code" inputmode="numeric" maxlength="12" placeholder="Masukkan kode email"></label><div class="account-form-actions"><button class="quiet-button" id="accountChangePasswordButton" type="button">Tambahkan / perbarui password</button><span id="accountPasswordStatus" role="status" aria-live="polite"></span></div></div>';
    html+='<div class="settings-group account-session-group"><div><h3>Sesi aktif</h3><p>Keluar akan mengakhiri sesi pada browser ini. Proyek lokal tetap tersimpan pada perangkat.</p></div><button class="quiet-button" id="accountSignOutButton" type="button">Keluar dari Kerno</button></div>';
    html+='<div class="settings-group account-danger-group"><div><span class="section-kicker">DANGER ZONE</span><h3>Hapus akun Kerno</h3><p>Penghapusan akun bersifat permanen. Profil, identitas Supabase, dan foto profil cloud akan dihapus. Proyek lokal pada perangkat ini juga akan dihapus. Ekspor cadangan proyek terlebih dahulu bila masih dibutuhkan.</p></div><button class="danger-button" id="accountDeleteButton" type="button">Hapus akun secara permanen</button></div>';
    html+='</section>';
  }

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
      row("Editor font family","Choose an installed monospaced font for source code.",select("editorFontFamily",[["DM Mono","DM Mono"],["Cascadia Code","Cascadia Code"],["Consolas","Consolas"],["Courier New","Courier New"]]))+
      row("Editor font size","Changes the source editor and split editor immediately.",input("editorFontSize","number",10,24,1))+
      row("Tab width","Spaces inserted for one indentation level.",select("tabSize",[[2,"2 spaces"],[4,"4 spaces"],[8,"8 spaces"]]))+
      row("Word wrap","Wrap long lines visually without changing file content.",select("wordWrap",[["off","Off"],["on","On"]]))+
      row("Line numbers","Show or hide source line numbers.",check("lineNumbers"))+
      row("Minimap","Show a compact overview of the open file.",check("minimap"))+
      row("Current line highlight","Choose how the active cursor line is highlighted.",select("renderLineHighlight",[["none","None"],["gutter","Gutter"],["line","Full line"],["all","Line and gutter"]]))
    );
    html+=group("Explorer and tool windows",
      row("Show file explorer","Keep the project tree visible beside the source editor.",check("explorerVisible"))+
      row("Explorer width","Default width in pixels. You can also drag the divider.",input("sidebarWidth","number",180,420,10))+
      row("Runtime panel width","Default width of the QEMU, console and build side panel.",input("dockWidth","number",280,620,10))+
      row("Panel shown when opening Source","Choose whether a runtime tool opens automatically.",select("dockDefaultPanel",[["closed","Keep all tool windows closed"],["emulator","QEMU / Virtual machine"],["console","Serial console"],["build","Build output"],["terminal","Terminal diagnostics"]]))
    );
    html+=group("Editing behavior",
      row("Cursor style","Choose the insertion cursor shape.",select("cursorStyle",[["line","Line"],["block","Block"],["underline","Underline"]]))+
      row("Smooth scrolling","Interpolate scrolling through source code.",check("smoothScrolling"))+
      row("Sticky scroll","Keep enclosing code context visible while scrolling.",check("stickyScroll"))+
      row("Bracket pair colors","Colorize matching brackets.",check("bracketPairColorization"))+
      row("Auto-closing brackets and quotes","Insert the matching bracket or quote while typing.",check("autoClosingBrackets"))+
      row("Format on paste","Run the editor's language-aware paste formatting.",check("formatOnPaste"))+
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
      row("xorriso","ISO image backend required by grub-mkrescue.",input("xorriso","text"))+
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
  if(category==="account")bindAccountSettings();
  host.onchange=settingChanged;
  host.oninput=settingChanged;
  if(category==="memory")renderMemory();
  if(category==="storage")renderStorageSettings();
  updateSettingsDirtyUI();
  $("#estimateHostMemoryButton")&&$("#estimateHostMemoryButton").addEventListener("click",refreshHostMemoryEstimate);
  $("#testLocalServiceButton")&&$("#testLocalServiceButton").addEventListener("click",testService);
  $("#checkToolchainButton")&&$("#checkToolchainButton").addEventListener("click",checkToolchain);
  $("#scanHostPcButton")&&$("#scanHostPcButton").addEventListener("click",scanHostPc);
  $("#copyCmdChecksButton")&&$("#copyCmdChecksButton").addEventListener("click",copyCommandPromptChecks);
  $("#exportAllProjectsButton")&&$("#exportAllProjectsButton").addEventListener("click",exportAll);
  $("#clearProjectsButton")&&$("#clearProjectsButton").addEventListener("click",clearAllProjects);
}
function settingChanged(event){
  const el=event.target,key=el&&el.dataset&&el.dataset.setting;if(!key)return;
  let value;
  if(el.type==="checkbox")value=el.checked;
  else if(el.type==="number"){if(el.value===""){el.setAttribute("aria-invalid","true");updateSettingsDirtyUI();return;}value=Number(el.value);if(!Number.isFinite(value)){el.setAttribute("aria-invalid","true");updateSettingsDirtyUI();return;}}
  else value=el.value;
  el.removeAttribute("aria-invalid");state.settings[key]=value;
  if(key==="locale"){translate();renderSettings(state.category);Object.values(state.models).forEach(model=>scheduleQuickDiagnostics(model));updateSettingsDirtyUI();return;}
  if(key==="theme")applyTheme();
  if(key==="accent")applyAccent();
  if(["density","uiScale","motionLevel","reduceMotion","highContrastFocus"].includes(key))applyDensity();
  if(["editorFontSize","editorFontFamily","tabSize","wordWrap","lineNumbers","minimap","cursorStyle","smoothScrolling","bracketPairColorization","renderWhitespace","codeAssist","stickyScroll","renderLineHighlight","autoClosingBrackets","formatOnPaste"].includes(key))applyEditorSettings();
  if(["explorerVisible","sidebarWidth","dockWidth","dockDefaultPanel"].includes(key))applyWorkspaceLayoutSettings();
  if(key==="quickDiagnostics")Object.values(state.models).forEach(model=>scheduleQuickDiagnostics(model));
  if(["guestMemoryMiB","heapReserveMiB","stackReserveKiB","projectGuestMemoryMiB","projectHeapReserveMiB","projectStackReserveKiB"].includes(key))renderMemory();
  updateSettingsDirtyUI();
}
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
  requireInteger("sidebarWidth",180,420,10);
  requireInteger("dockWidth",280,620,10);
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
  requireEnum("dockDefaultPanel",["closed","emulator","console","build","terminal"]);
  requireEnum("renderLineHighlight",["none","gutter","line","all"]);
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
  if(kernoSettingsSaveInFlight)return false;
  kernoSettingsSaveInFlight=true;
  try{
    return await commitSettingsDraft();
  }catch(error){
    console.error("Kerno settings commit failed:",error);
    notify(
      state.settings.locale==="id"?"Pengaturan belum diterapkan":"Settings were not applied",
      error&&error.message||"Periksa nilai pengaturan dan koneksi penyimpanan, lalu coba lagi.",
      "error"
    );
    return false;
  }finally{
    kernoSettingsSaveInFlight=false;
  }
}
async function commitSettingsDraft(){
  try{validateSettings();}catch(error){notify("Settings need attention",error.message,"error");return false;}
  const persisted=await saveSettings();if(!persisted)return false;
  applyTheme();applyAccent();applyDensity();translate();applyEditorSettings();applyWorkspaceLayoutSettings();
  if(state.settingsReturn==="app"&&state.project){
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
  kernoSettingsBaseline=JSON.parse(JSON.stringify(state.settings));
  updateSettingsDirtyUI();
  notify("Settings applied","IDE preferences saved. Current-project OS settings remain separate from defaults for new projects.");
  returnFromSettings();
  return true;
}

function applyTheme(){
  const theme=["dark","light","mono"].includes(state.settings.theme)?state.settings.theme:"dark";
  document.body.classList.toggle("dark-theme",theme==="dark");
  document.body.classList.toggle("light-theme",theme==="light");
  document.body.classList.toggle("monochrome-theme",theme==="mono");
  document.documentElement.dataset.theme=theme;
  document.documentElement.style.colorScheme=theme==="light"?"light":"dark";
  const colorMeta=$('meta[name="theme-color"]');
  if(colorMeta)colorMeta.setAttribute("content",theme==="light"?"#f3f7f4":theme==="mono"?"#080808":"#10151c");
  const editorTheme=theme==="light"?"kerno-light":theme==="mono"?"kerno-mono":"kerno-dark";
  if(window.monaco)window.monaco.editor.setTheme(editorTheme);
  const labels={dark:"Dark",light:"Light",mono:"B/W"};
  const symbols={dark:"◐",light:"☼",mono:"◑"};
  $$("[data-theme-toggle]").forEach(button=>{
    button.textContent=symbols[theme]+" "+labels[theme];
    button.title="Current theme: "+(theme==="mono"?"Black & white":labels[theme])+". Click to cycle.";
    button.setAttribute("aria-label","Change appearance theme. Current theme: "+(theme==="mono"?"Black and white":labels[theme]));
    button.setAttribute("aria-pressed","true");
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
function applyWorkspaceLayoutSettings(){
  const sidebarWidth=Math.max(180,Math.min(420,Number(state.settings.sidebarWidth)||236));
  const dockWidth=Math.max(280,Math.min(620,Number(state.settings.dockWidth)||360));
  document.documentElement.style.setProperty("--kerno-sidebar-width",sidebarWidth+"px");
  document.documentElement.style.setProperty("--kerno-dock-width",dockWidth+"px");
  const source=$("#sourceWorkspace");if(source)source.classList.toggle("explorer-collapsed",state.settings.explorerVisible===false);
  const toggle=$("#toggleSourceSidebarButton");
  if(toggle){
    const visible=state.settings.explorerVisible!==false;
    toggle.setAttribute("aria-pressed",String(visible));toggle.title=visible?"Sembunyikan file explorer":"Tampilkan file explorer";
    toggle.setAttribute("aria-label",toggle.title);toggle.classList.toggle("is-active",visible);
  }
  const preferences={dockWidth,dockDefaultPanel:state.settings.dockDefaultPanel||"closed",explorerVisible:state.settings.explorerVisible!==false};
  window.kernoWorkbenchSettings=preferences;
  if(typeof window.KernoWorkbenchSettingsChanged==="function")window.KernoWorkbenchSettingsChanged(preferences);
  window.requestAnimationFrame(()=>{if(state.editor)state.editor.layout();if(state.splitEditor)state.splitEditor.layout();});
}
function settingsHasChanges(){
  if(!kernoSettingsBaseline)return false;
  if(JSON.stringify(state.settings)!==JSON.stringify(kernoSettingsBaseline))return true;
  return $("[data-setting]").some(el=>{
    const key=el.dataset.setting;if(!key)return false;
    if(el.getAttribute("aria-invalid")==="true")return true;
    const expected=state.settings[key];
    const current=el.type==="checkbox"?el.checked:el.type==="number"?(el.value===""?null:Number(el.value)):(typeof expected==="number"?Number(el.value):el.value);
    return current!==expected;
  });
}
function updateSettingsDirtyUI(){
  const dirty=settingsHasChanges(),button=$("#saveSettingsButton"),status=$("#settingsDraftStatus");
  if(button){button.disabled=!dirty;button.dataset.dirty=String(dirty);button.textContent=dirty?(state.settings.locale==="id"?"Simpan perubahan":"Save changes"):(state.settings.locale==="id"?"Tersimpan":"Saved");}
  if(status){status.textContent=dirty?(state.settings.locale==="id"?"Ada perubahan belum disimpan":"Unsaved changes"):(state.settings.locale==="id"?"Semua perubahan tersimpan":"All changes saved");status.classList.toggle("is-dirty",dirty);}
}
window.KernoWorkbenchDockWidthChanged=function(value){
  const width=Math.max(280,Math.min(620,Math.round(Number(value)/10)*10||360));
  state.settings.dockWidth=width;
  if(state.screen==="settings")updateSettingsDirtyUI();else saveSettings();
};
function restoreSettingsBaseline(){
  if(kernoSettingsBaseline)state.settings=JSON.parse(JSON.stringify(kernoSettingsBaseline));
  applyTheme();applyAccent();applyDensity();translate();applyEditorSettings();applyWorkspaceLayoutSettings();
}
function returnFromSettings(){
  const destination=state.settingsReturn||"hub";
  kernoSettingsBaseline=null;
  state.settingsReturn=null;
  if(destination==="account"){
    show("account");
    void renderSettings("account");
  }else{
    show(destination);
  }
}
async function requestSettingsExit(){
  if(!settingsHasChanges()){returnFromSettings();return true;}
  const choice=await showInAppDialog({
    title:state.settings.locale==="id"?"Perubahan belum disimpan":"Unsaved settings",
    message:state.settings.locale==="id"?"Simpan perubahan sebelum keluar? Pilih Buang untuk memulihkan semua nilai seperti saat halaman dibuka.":"Save your settings before leaving? Discard restores the values from when this page was opened.",
    confirmLabel:state.settings.locale==="id"?"Simpan perubahan":"Save changes",
    cancelLabel:state.settings.locale==="id"?"Buang perubahan":"Discard changes",
    cancelValue:"discard",dismissValue:null
  });
  if(choice===true)return await applySettings();
  if(choice==="discard"){restoreSettingsBaseline();returnFromSettings();return true;}
  return false;
}
function renderMemory(){
  const fill=$("#memoryMeterFill");
  const reservedLabel=$("#memoryReservedLabel");
  const availableLabel=$("#memoryAvailableLabel");
  if(!fill&&!reservedLabel&&!availableLabel)return;

  const projectMemory=state.project?.config?.memory||{};
  const settings=state.settings||{};
  const editingProject=!!state.project&&state.screen==="settings";
  const readNumber=(value,fallback)=>{
    const number=Number(value);
    return Number.isFinite(number)&&number>=0?number:fallback;
  };
  const guestMiB=readNumber(
    editingProject?settings.projectGuestMemoryMiB:(state.project?projectMemory.guestMiB:settings.guestMemoryMiB),
    512
  );
  const heapMiB=readNumber(
    editingProject?settings.projectHeapReserveMiB:(state.project?projectMemory.heapReserveMiB:settings.heapReserveMiB),
    16
  );
  const stackKiB=readNumber(
    editingProject?settings.projectStackReserveKiB:(state.project?projectMemory.stackReserveKiB:settings.stackReserveKiB),
    512
  );
  const stackMiB=stackKiB/1024;
  const reservedMiB=heapMiB+stackMiB;
  const availableMiB=Math.max(0,guestMiB-reservedMiB);
  const ratio=guestMiB>0?Math.min(100,(reservedMiB/guestMiB)*100):0;
  const formatMiB=value=>{
    const rounded=Math.round(value*10)/10;
    return (activeLocale()==="id"?String(rounded).replace(".",","):String(rounded))+" MiB";
  };

  if(fill){
    fill.style.width=ratio.toFixed(1)+"%";
    fill.setAttribute("aria-valuemin","0");
    fill.setAttribute("aria-valuemax","100");
    fill.setAttribute("aria-valuenow",ratio.toFixed(1));
    fill.setAttribute("role","progressbar");
  }
  if(reservedLabel){
    reservedLabel.textContent=(activeLocale()==="id"?"Anggaran reservasi: ":"Reservation budget: ")+formatMiB(reservedMiB);
  }
  if(availableLabel){
    availableLabel.textContent=(activeLocale()==="id"?"Sisa anggaran: ":"Remaining budget: ")+formatMiB(availableMiB);
  }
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
async function exportAll(){const projects=await listOwnedProjects();if(!projects.length){notify("No projects to export");return;}if(!window.JSZip){notify("ZIP library unavailable");return;}const z=new JSZip();projects.forEach(p=>{const d=z.folder(safeName(p.name)+"-"+p.id.slice(0,6));Object.entries(p.files||{}).forEach(([path,text])=>d.file(path,text));d.file("KernoProject.json",JSON.stringify({format:"kerno-project",version:2,name:p.name,config:p.config,machines:p.machines||[],activeMachineId:p.activeMachineId||null,files:p.files||{}},null,2));});download(await z.generateAsync({type:"blob"}),"kerno-workspaces-backup.zip");}
async function clearAllProjects(){if(!currentOwnerId()){notify("Masuk ke akun untuk menghapus proyek.");return;}if(state.settings.confirmDestructive&&!await confirmInApp("Ini menghapus permanen seluruh proyek milik akun aktif dari IndexedDB perangkat ini. Akun lain tidak terpengaruh.","Hapus semua proyek akun ini?"))return;const count=await deleteOwnedProjects();state.project=null;state.hubProjects=[];state.recent=[];renderRecent();if(state.authenticated)await renderProjectHub();show("hub");notify("Local project storage cleared",count+" project(s) deleted from this device.");}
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
  card.append(top,specs);card.onclick=()=>selectMachineProfile(profile.id);host.append(card);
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
 const current=activeMachineProfile(),port=nextVncPort(state.project),n=profiles.length+1;
 const profile={id:makeId(),name:duplicate?(current.name+" Copy").slice(0,32):"Machine "+n,description:duplicate?"Copy of "+current.name:"Additional QEMU hardware profile",memoryMiB:current?current.memoryMiB:512,qemu:Object.assign({},current&&current.qemu||{},{vncPort:port})};
 profiles.push(profile);state.project.activeMachineId=profile.id;syncMachineProfileToConfig(state.project);saveProject(true).then(()=>{renderMachine();renderBuild();renderMemory();});
}
async function deleteMachineProfile(){
 if(!state.project||state.qemuRunning)return;const profiles=ensureMachineProfiles(state.project);if(profiles.length<=1)return;
 if(state.settings.confirmDestructive&&!await confirmInApp(wizardText("Profil mesin ini akan dihapus dari proyek.","This machine profile will be removed from the project."),wizardText("Hapus profil mesin?","Delete machine profile?")))return;
 const index=profiles.findIndex(p=>p.id===state.project.activeMachineId);profiles.splice(Math.max(0,index),1);state.project.activeMachineId=profiles[Math.max(0,index-1)]?.id||profiles[0].id;syncMachineProfileToConfig(state.project);
 await saveProject(true);renderMachine();renderBuild();renderMemory();
}

function renderToolGlossary(){
  const host=$("#toolGlossaryList");if(!host)return;host.innerHTML="";
  KERNO_GLOSSARY.forEach(([term,description])=>{
    const card=document.createElement("article");card.className="glossary-entry";
    const title=document.createElement("strong");title.textContent=term;
    const body=document.createElement("p");body.textContent=description;
    card.append(title,body);host.append(card);
  });
}
function renderToolAssetDetail(asset){
  const host=$("#toolAssetDetail");if(!host)return;host.innerHTML="";
  if(!asset){
    const title=document.createElement("h3");title.textContent="Tidak ada hasil";
    const body=document.createElement("p");body.textContent="Ubah kata kunci atau kategori pencarian.";
    host.append(title,body);return;
  }
  const kicker=document.createElement("span");kicker.className="section-kicker";
  kicker.textContent=asset.category==="snippet"?"SOURCE TEMPLATE":asset.category==="cpu"?"CPU REFERENCE":asset.category==="hardware"?"HARDWARE REFERENCE":"TOOL REFERENCE";
  const title=document.createElement("h3");title.textContent=asset.title;
  const body=document.createElement("p");body.textContent=asset.description||"Referensi teknis Kerno.";
  host.append(kicker,title,body);
  const meta=document.createElement("div");meta.className="asset-meta";
  if(asset.path){const item=document.createElement("span");item.textContent="Path saran: "+asset.path;meta.append(item);}
  if(asset.language){const item=document.createElement("span");item.textContent="Bahasa: "+asset.language;meta.append(item);}
  if(asset.era){const item=document.createElement("span");item.textContent="Periode/kelompok: "+asset.era;meta.append(item);}
  if(asset.tags&&asset.tags.length){const item=document.createElement("span");item.textContent="Tag: "+asset.tags.join(" · ");meta.append(item);}
  host.append(meta);
  if(asset.content){const preview=document.createElement("pre");preview.className="asset-code-preview";preview.textContent=asset.content;host.append(preview);}
  const actions=document.createElement("div");actions.className="tool-asset-actions";
  if(asset.content){
    const add=document.createElement("button");add.type="button";add.className="primary-button";add.textContent="Tambah sebagai file";
    add.onclick=()=>addToolAssetAsFile(asset);actions.append(add);
    if(asset.category==="snippet"){
      const insert=document.createElement("button");insert.type="button";insert.className="quiet-button";insert.textContent="Sisipkan ke editor";
      insert.onclick=()=>insertToolSnippet(asset);actions.append(insert);
    }
    const copy=document.createElement("button");copy.type="button";copy.className="quiet-button";copy.textContent="Salin kode";
    copy.onclick=()=>copyToolAsset(asset);actions.append(copy);
  }
  if(asset.docsUrl){
    const link=document.createElement("a");link.className="tool-button";link.href=asset.docsUrl;
    link.target="_blank";link.rel="noopener noreferrer";link.textContent="Buka dokumentasi";actions.append(link);
  }
  host.append(actions);
}
function renderToolsWorkspace(){
  const grid=$("#toolAssetGrid"),pagination=$("#toolAssetPagination");if(!grid)return;
  const query=String($("#toolAssetSearch")?.value||"").trim().toLowerCase();
  const category=$("#toolAssetCategory")?.value||"all";
  const filtered=TOOL_ASSET_CATALOG.filter(asset=>{
    if(category!=="all"&&asset.category!==category)return false;
    const searchable=[asset.title,asset.description,asset.category,asset.language,asset.path,asset.era,...(asset.tags||[])].join(" ").toLowerCase();
    return !query||searchable.includes(query);
  });
  const total=$("#toolAssetCount");if(total)total.textContent=String(TOOL_ASSET_CATALOG.length);
  const count=$("#toolCatalogFilteredCount");if(count)count.textContent=filtered.length+" item";
  const pageCount=Math.max(1,Math.ceil(filtered.length/TOOL_ASSET_PAGE_SIZE));
  toolAssetPage=Math.max(0,Math.min(toolAssetPage,pageCount-1));
  const startIndex=toolAssetPage*TOOL_ASSET_PAGE_SIZE;
  const visible=filtered.slice(startIndex,startIndex+TOOL_ASSET_PAGE_SIZE);
  grid.innerHTML="";
  if(!filtered.length){
    const empty=document.createElement("div");empty.className="tool-asset-empty";
    empty.textContent="Tidak ada hasil yang cocok. Coba kata kunci atau kategori lain.";grid.append(empty);
  }
  visible.forEach(asset=>{
    const card=document.createElement("button");card.type="button";
    card.className="tool-asset-card"+(asset.id===selectedToolAssetId?" selected":"");
    card.setAttribute("role","listitem");
    const top=document.createElement("span");top.className="tool-asset-card-top";
    const categoryLabel=document.createElement("span");categoryLabel.className="tool-asset-category";
    categoryLabel.textContent=asset.category==="snippet"?"Snippet":asset.category==="cpu"?"CPU":asset.category==="hardware"?"Hardware":"Tools";
    const kind=document.createElement("span");kind.className="tool-asset-kind";kind.textContent=asset.content?"Code":asset.docsUrl?"Docs":"Reference";
    top.append(categoryLabel,kind);
    const title=document.createElement("strong");title.textContent=asset.title;
    const desc=document.createElement("p");desc.textContent=asset.description||"Referensi teknis Kerno.";
    const tags=document.createElement("span");tags.className="tool-asset-tags";
    (asset.tags||[]).slice(0,3).forEach(tag=>{const chip=document.createElement("span");chip.textContent=tag;tags.append(chip);});
    card.append(top,title,desc,tags);
    card.onclick=()=>{selectedToolAssetId=asset.id;renderToolsWorkspace();};
    grid.append(card);
  });
  const selected=filtered.find(asset=>asset.id===selectedToolAssetId)||filtered[0]||null;
  if(selected)selectedToolAssetId=selected.id;
  renderToolAssetDetail(selected);renderToolGlossary();
  if(pagination){
    pagination.innerHTML="";
    const from=filtered.length?startIndex+1:0;
    const to=Math.min(startIndex+TOOL_ASSET_PAGE_SIZE,filtered.length);
    const previous=document.createElement("button");previous.type="button";previous.className="quiet-button";
    previous.textContent="← Sebelumnya";previous.disabled=toolAssetPage===0;
    previous.onclick=()=>{toolAssetPage=Math.max(0,toolAssetPage-1);renderToolsWorkspace();};
    const summary=document.createElement("span");summary.className="tool-asset-page-summary";
    summary.textContent="Halaman "+(toolAssetPage+1)+" / "+pageCount+" · "+from+"–"+to+" dari "+filtered.length+" aset";
    const next=document.createElement("button");next.type="button";next.className="quiet-button";
    next.textContent="Berikutnya →";next.disabled=toolAssetPage>=pageCount-1;
    next.onclick=()=>{toolAssetPage=Math.min(pageCount-1,toolAssetPage+1);renderToolsWorkspace();};
    pagination.append(previous,summary,next);
    pagination.hidden=pageCount<=1;
  }
}
async function copyToolAsset(asset){
  const value=asset.content||asset.docsUrl||[asset.title,asset.description].join("\n");
  try{
    if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(value);
    else{
      const temp=document.createElement("textarea");temp.value=value;temp.style.position="fixed";temp.style.opacity="0";
      document.body.append(temp);temp.select();const copied=document.execCommand("copy");temp.remove();
      if(!copied)throw Error("Akses clipboard tidak tersedia.");
    }
    notify("Referensi disalin",asset.title);
  }catch(error){notify("Tidak dapat menyalin referensi",error.message,"error");}
}
async function addToolAssetAsFile(asset){
  if(!state.project){notify("Buat proyek terlebih dahulu","Buka workspace proyek sebelum menambahkan template.","error");return;}
  if(!asset.content){notify("Item bukan template source","Referensi ini tidak memiliki kode untuk ditambahkan.");return;}
  let path=normalizePath(asset.path||("docs/"+asset.id+".txt"));
  if(!path){notify("Path template tidak valid",asset.title,"error");return;}
  if(state.project.files[path]!==undefined){
    const dot=path.lastIndexOf("."),hasExtension=dot>path.lastIndexOf("/");
    const stem=hasExtension?path.slice(0,dot):path,ext=hasExtension?path.slice(dot):"";
    let candidate="",number=2;
    do{candidate=stem+"-"+number+ext;number++;}while(state.project.files[candidate]!==undefined&&number<1000);
    path=candidate;
  }
  state.project.files[path]=asset.content;
  if(!state.tabs.includes(path))state.tabs.push(path);
  openFile(path);await saveProject(true);switchWorkspace("source");
  notify("Template ditambahkan",path);
}
async function insertToolSnippet(asset){
  if(!state.project||!state.activeFile){
    notify("Pilih file source terlebih dahulu","Buka file pada workspace Source sebelum menyisipkan snippet.","error");
    switchWorkspace("source");return;
  }
  const snippet=String(asset.content||"");
  if(state.editor&&state.editor.getModel()){
    const selection=state.editor.getSelection();
    state.editor.executeEdits("kerno-tools-catalog",[{range:selection,text:snippet,forceMoveMarkers:true}]);
    state.editor.focus();
  }else{
    const area=$("#plainEditor");
    if(!area||area.style.display==="none"){notify("Editor belum siap","Buka file source terlebih dahulu.","error");return;}
    area.setRangeText(snippet,area.selectionStart,area.selectionEnd,"end");
    state.project.files[state.activeFile]=area.value;plainCursor();
  }
  syncEditor();await saveProject(true);notify("Snippet disisipkan",asset.title);
}
async function detectLocalService(){
  const status=$("#localServiceDiscoveryStatus"),badge=$("#localServiceDiscoveryBadge");
  if(status)status.textContent="Mendeteksi Local Service di komputer ini…";
  if(badge){badge.textContent="Memeriksa";badge.className="service-state-pill";}
  try{
    KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);
    const discovery=await KernoLocalService.discover();
    if(state.settings.localServiceToken){
      const connected=await testService();
      if(connected){
        if(status)status.textContent="Local Service aktif dan token pairing tervalidasi. Host scan, CMD, build, dan QEMU tersedia.";
        if(badge){badge.textContent="Terhubung";badge.className="service-state-pill is-ready";}
      }else{
        if(status)status.textContent="Agen terdeteksi, tetapi token belum valid. Periksa Pengaturan → Lanjutan → Pairing token.";
        if(badge){badge.textContent="Perlu pairing";badge.className="service-state-pill is-pairing";}
      }
    }else{
      if(status)status.textContent="Local Service ditemukan (API "+(discovery.apiVersion||"tersedia")+"), tetapi perlu pairing. Salin token dari terminal agen lalu masukkan ke Pengaturan → Lanjutan.";
      if(badge){badge.textContent="Terdeteksi · belum pairing";badge.className="service-state-pill is-pairing";}
    }
    return true;
  }catch(error){
    if(status)status.textContent="Local Service belum terdeteksi. Jalankan local-agent/start-local-agent.bat (Windows) atau local-agent/start-local-agent.sh (Linux/macOS), lalu ulangi deteksi.";
    if(badge){badge.textContent="Belum berjalan";badge.className="service-state-pill";}
    return false;
  }
}
async function runCommandPromptDiagnostics(){
  const output=$("#cmdDiagnosticsOutput"),status=$("#cmdDiagnosticsStatus");
  if(!output||!status)return;
  status.textContent="Memeriksa koneksi…";
  output.textContent="Memastikan Local Service terhubung dan pairing telah diotorisasi…";
  if(!await testService()){
    status.textContent="Pairing diperlukan";
    output.textContent="Agen lokal belum terhubung atau token belum benar. Ikuti langkah pairing pada panel di atas.";
    return;
  }
  try{
    const report=await KernoLocalService.commandPromptDiagnostics();
    if(!report.supported){
      status.textContent="Khusus Windows";
      output.textContent=report.message||"CMD native hanya tersedia di Windows. Gunakan Scan Host PC untuk Linux/macOS.";
      return;
    }
    const lines=["Command Prompt: "+(report.cmdVersion||"versi tidak tersedia"),"",report.message||"Pemeriksaan selesai.",""];
    (report.checks||[]).forEach(item=>{
      lines.push((item.available?"[FOUND] ":"[MISSING] ")+item.label+" ("+item.command+")");
      if(item.path)lines.push("  Path: "+item.path);
      if(item.version)lines.push("  Version: "+item.version);
      if(item.detail)lines.push("  Detail: "+item.detail);
    });
    lines.push("","Tool tersedia: "+(report.availableCount||0)+" · Tidak ditemukan: "+(report.missingCount||0));
    output.textContent=lines.join("\n");status.textContent="Pemeriksaan selesai";
    notify("CMD diagnostics selesai",(report.availableCount||0)+" tool ditemukan.");
  }catch(error){
    status.textContent="Pemeriksaan gagal";output.textContent=error.message;
    notify("CMD diagnostics gagal",error.message,"error");
  }
}
async function openNativeCommandPrompt(){
  if(!await testService())return;
  try{
    const result=await KernoLocalService.openCommandPrompt();
    if(result.opened)notify("Command Prompt dibuka","Folder kerja lokal: "+result.workingDirectory);
    else notify("CMD native tidak tersedia",result.message||"Gunakan terminal pada sistem operasi host.");
  }catch(error){notify("Tidak dapat membuka CMD",error.message,"error");}
}
async function runBuildPreflight(silent,requireQemu){
  if(!state.project){notify("Buat proyek terlebih dahulu","Build membutuhkan workspace kernel.","error");return {ok:false,checks:[]};}
  const summary=$("#buildPreflightSummary"),host=$("#buildPreflightChecks");
  if(summary)summary.textContent="Sedang memeriksa…";
  if(host)host.innerHTML="";
  const checks=[];
  const add=(label,passed,detail)=>checks.push({label,passed:!!passed,detail:String(detail||"")});
  const config=state.project.config||{},files=state.project.files||{};
  const supported=config.architecture==="x86_64"&&config.firmware==="bios"&&config.bootloader==="grub";
  add("Target x86_64 · BIOS · GRUB / Multiboot2",supported,supported?"Sesuai target native tervalidasi Kerno.":"Pilihan ini masih scaffold pembelajaran dan belum didukung native ISO.");
  const filePaths=Object.keys(files);
  const hasKernel=filePaths.some(path=>/^src\/.*\.(c|cpp|cc|cxx)$/i.test(path));
  const hasEntry=filePaths.some(path=>/^boot\/.*\.(asm|s)$/i.test(path));
  const hasGrub=typeof files["boot/grub.cfg"]==="string";
  const hasLinker=typeof files["linker.ld"]==="string";
  add("Source kernel C/C++",hasKernel,hasKernel?"Source kernel ditemukan.":"Tambahkan file kernel C/C++ di folder src/.");
  add("Boot entry Assembly",hasEntry,hasEntry?"File Assembly boot ditemukan.":"Tambahkan file entry Assembly di folder boot/.");
  add("Konfigurasi GRUB",hasGrub,hasGrub?"boot/grub.cfg ditemukan.":"File boot/grub.cfg belum tersedia.");
  add("Linker script",hasLinker,hasLinker?"linker.ld ditemukan.":"File linker.ld belum tersedia.");
  let connected=false,toolReport=null;
  try{
    KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);
    connected=await testService();
    add("Kerno Local Service",connected,connected?"Agen lokal aktif dan token tervalidasi.":"Jalankan agen lokal dan masukkan pairing token di Settings → Advanced.");
    if(connected)toolReport=await KernoLocalService.toolchain(state.settings);
  }catch(error){add("Kerno Local Service",false,error.message);}
  const tools=toolReport&&toolReport.tools||{};
  const required=[["assembler","NASM assembler"],["cCompiler","C cross compiler"],["crossCompiler","C++ cross compiler"],["linker","ELF linker"],["isoBuilder","GRUB ISO builder"],["xorriso","xorriso ISO utility"]];
  if(!toolReport)add("Native toolchain scan",false,"Scan memerlukan Local Service yang terhubung.");
  required.forEach(([key,label])=>{
    const tool=tools[key],ready=!!(tool&&tool.available);
    const detail=ready?((tool.version||"Terdeteksi")+(tool.path?" · "+tool.path:"")):"Tool tidak ditemukan. Periksa nama executable dan PATH di komputer host.";
    add(label,ready,detail);
  });
  [["cCompiler","C compiler ABI"],["crossCompiler","C++ compiler ABI"]].forEach(([key,label])=>{
    const tool=tools[key],abi=tool&&tool.abi;
    add(label,!!(tool&&tool.available&&abi&&abi.compatible),abi?((abi.target||"unknown")+" · "+abi.detail):"Target ABI belum dapat diverifikasi.");
  });
  if(requireQemu){
    const qemu=tools.qemu,ready=!!(qemu&&qemu.available);
    add("QEMU emulator",ready,ready?"QEMU ditemukan untuk proses boot guest.":"QEMU belum ditemukan. Instal QEMU atau jalankan Build tanpa boot otomatis.");
  }
  if(host){
    host.innerHTML="";
    checks.forEach(check=>{
      const row=document.createElement("div");row.className="preflight-check-row "+(check.passed?"pass":"fail");
      const label=document.createElement("strong");label.textContent=check.label;
      const detail=document.createElement("span");detail.textContent=(check.passed?"LULUS · ":"PERLU PERBAIKAN · ")+check.detail;
      row.append(label,detail);host.append(row);
    });
  }
  const ok=checks.every(check=>check.passed);
  if(summary)summary.textContent=ok?"Semua pemeriksaan lulus":"Ada "+checks.filter(check=>!check.passed).length+" pemeriksaan yang perlu diperbaiki";
  if(!silent)notify(ok?"Preflight lulus":"Preflight belum siap",ok?"Konfigurasi siap untuk native build.":"Lihat hasil pemeriksaan dan perbaiki item yang belum lulus.",ok?"success":"error");
  return {ok,checks};
}

function renderBuild(){
  if(!state.project)return;
  const config=state.project.config||{},memory=config.memory||{},boot=config.boot||{};
  const profile=activeMachineProfile(),qemu=profile&&profile.qemu?profile.qemu:(config.qemu||{});
  const set=(id,value)=>{const node=$("#"+id);if(node)node.textContent=String(value??"—");};
  set("buildTarget",config.architecture||"—");
  set("buildFirmware",String(config.firmware||"—").toUpperCase());
  set("buildBootloader",config.bootloader==="grub"?"GRUB · Multiboot2":(config.bootloader||"—"));
  set("buildLanguage",String(config.kernelLanguage||"—").toUpperCase());
  const optimization={debug:"Debug · O0",size:"Size · Os",speed:"Speed · O2"};
  set("buildOptimization",optimization[config.optimization]||config.optimization||"Debug");
  set("buildOutput","ISO / ELF");
  set("buildMemory",Number(profile&&profile.memoryMiB||memory.guestMiB||state.settings.guestMemoryMiB||512)+" MiB");
  set("buildVcpus",Number(qemu.vcpus||state.settings.qemuVcpus||2)+" vCPU");
  set("buildMachine",profile&&profile.name||qemu.machine||"QEMU default");
  set("buildAcceleration",qemu.acceleration||state.settings.qemuAcceleration||"auto");
  set("buildNetwork",qemu.network==="user"?"User-mode NAT":"Disabled");
  set("buildGrubTimeout",Number(boot.grubTimeout??state.settings.grubTimeout??3)+" seconds");
  set("buildKernelArgs",boot.kernelCommandLine||"Tidak ada");
  set("buildSourceCount",Object.keys(state.project.files||{}).length+" files");
}
function updateProjectHeader(){if(!state.project)return;$("#activeProjectName").textContent=state.project.name;$("#activeTargetChip").textContent=state.project.config.architecture+" · "+state.project.config.bootloader.toUpperCase();}
function switchWorkspace(name){if(window.KernoWorkbenchMove)window.KernoWorkbenchMove(name);["source","machine","tools","build"].forEach(x=>{const view=$("#"+x+"Workspace");if(view)view.classList.toggle("hidden",x!==name);});$$(".workspace-nav-item").forEach(b=>b.classList.toggle("active",b.dataset.workspace===name));if(name==="machine"&&!state.localConnected)renderMachineEmpty(tr("connectQemuPrompt"));if(name==="tools"){renderToolsWorkspace();detectLocalService();}if(name==="build")renderBuild();if(name==="source"){state.editor&&state.editor.layout();state.splitEditor&&state.splitEditor.layout();}}
function renderMachineEmpty(msg){
  const viewport=$("#machineViewport");if(!viewport)return;
  viewport.innerHTML='<div class="viewport-empty"><div class="monitor-glyph">▣</div><strong></strong><button class="kerno-help" type="button" aria-label="No machine session help">!</button><span class="viewport-hint">QEMU / VNC OUTPUT</span></div>';
  $("strong",viewport).textContent=tr("noMachineSession");
  const help=$(".kerno-help",viewport),description=msg||tr("connectQemuPrompt");
  help.dataset.help=description;help.title=description;
}
function setServiceStatus(on,msg){
  state.localConnected=on;$("#qemuStatusText").textContent=msg;$(".machine-status").classList.toggle("connected",on);$("#qemuStatusDot").style.background=on?"#77c99c":"#c58f62";
  const help=$("#machineControlNote"),description=on?"Local service reachable. QEMU process control is delegated to the local runtime.":"QEMU is unavailable until Kerno Local Service is installed and connected.";
  if(help){help.textContent="!";help.dataset.help=description;help.title=description;help.setAttribute("aria-label","Local service information");}
}
async function testService(){try{KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);const h=await KernoLocalService.health();setServiceStatus(true,"Local service connected");if($("#localServiceResult"))$("#localServiceResult").textContent="Connected · API "+(h.apiVersion||"unknown");notify("Local service connected");return true;}catch(e){setServiceStatus(false,"QEMU not connected");if($("#localServiceResult"))$("#localServiceResult").textContent="Unavailable · "+e.message;notify("Local service unavailable",e.message);return false;}}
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
  if(!state.localConnected&&!await testService())return;
  $("#startQemuButton").disabled=true;
  try{
    const result=await KernoLocalService.startEmulator(payload(),state.settings);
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
  button.textContent="Download verified ISO · "+(artifact.name||"kernel.iso");
  button.addEventListener("click",async()=>{
    button.disabled=true;
    button.textContent="Preparing ISO download…";
    try{
      KernoLocalService.configure(state.settings.localServiceUrl,state.settings.localServiceToken);
      const blob=await KernoLocalService.downloadArtifact(artifact.id);
      if(artifact.sha256&&window.crypto&&crypto.subtle){
        const digest=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
        const actual=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
        if(actual.toLowerCase()!==String(artifact.sha256).toLowerCase())throw Error("Downloaded ISO checksum does not match the verified build artifact.");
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

async function nativeBuild(bootAfter){
  if(!state.project)return;
  const preflight=await runBuildPreflight(true,!!bootAfter);
  if(!preflight.ok){switchWorkspace("build");notify("Build belum siap","Perbaiki semua item Preflight yang belum lulus sebelum menjalankan build.","error");return;}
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
    const incompatible=tools.filter(([,value])=>value&&value.available&&value.abi&&!value.abi.compatible);
    host.textContent=available.length+" found · "+missing.length+" missing · "+incompatible.length+" ABI mismatch";
    const details=document.createElement("div");details.className="toolchain-results";
    tools.forEach(([name,value])=>{
      const line=document.createElement("div");line.className="toolchain-result-row";
      const label=document.createElement("strong");label.textContent=name;
      const status=document.createElement("span");
      const badAbi=value&&value.abi&&!value.abi.compatible;
      status.textContent=!value||!value.available?"Missing · "+((value&&value.command)||"not configured"):badAbi?"Found · incompatible ABI "+(value.abi.target||"unknown"):"Available · "+(value.version||value.path||"detected");
      status.className=value&&value.available&&!badAbi?"tool-found":"tool-missing";
      line.append(label,status);details.append(line);
    });
    const qemuInfo=result.qemuCapabilities||{},hostInfo=result.host||{},whpx=result.windowsHypervisor||{};
    const meta=document.createElement("p");meta.className="setting-note";
    meta.textContent="Host: "+(hostInfo.system||"unknown")+" · QEMU accelerators: "+((qemuInfo.accelerators||[]).join(", ")||"not reported")+" · Machine types: "+((qemuInfo.machineTypes||[]).join(", ")||"not reported")+(hostInfo.system==="Windows"?" · WHPX: "+(whpx.enabled===true?"enabled":whpx.enabled===false?"disabled":"unknown"):"");
    details.append(meta);host.append(details);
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
    Object.entries(data.toolchain||{}).forEach(([name,tool])=>{const compatible=!(tool&&tool.abi)||tool.abi.compatible;const ready=!!(tool&&tool.available&&compatible);const chip=document.createElement("span");chip.className="host-tool-chip "+(ready?"available":"missing");chip.textContent=name+(ready?" · ready":tool&&tool.available?" · ABI mismatch":" · missing");chip.title=tool&&tool.abi?tool.abi.detail:(tool&&tool.path?tool.path:(tool&&tool.command)||name);tools.append(chip);});
    host.append(tools);
    const details=data.toolchainDetails||{},caps=details.qemuCapabilities||{},whpx=details.windowsHypervisor||{};
    const qemuLine=document.createElement("p");qemuLine.className="setting-note";qemuLine.textContent="QEMU accelerators: "+((caps.accelerators||[]).join(", ")||"not reported")+" · machine types: "+((caps.machineTypes||[]).join(", ")||"not reported")+(data.system==="Windows"?" · WHPX: "+(whpx.enabled===true?"enabled":whpx.enabled===false?"disabled":"unknown"):"");host.append(qemuLine);
    status.textContent="Host scan completed";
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
  if(state.category==="account")state.category="general";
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
  kernoSettingsBaseline=JSON.parse(JSON.stringify(state.settings));
  applyWorkspaceLayoutSettings();applyTheme();applyAccent();applyDensity();applyEditorSettings();
  show("settings");renderSettings(state.category);updateSettingsDirtyUI();
}
function openAccountSettings(from){
  if(!state.authenticated){showAuthScreen("login");return;}
  state.accountReturnScreen=from||state.screen||"hub";show("account");renderSettings("account");
}
function openTutorialAtStage(index){
  openTutorial();
  requestAnimationFrame(()=>{const target=$("#tutorial-stage-"+Math.max(0,Math.min(8,Number(index)||0)));if(target)target.scrollIntoView({behavior:state.settings.reduceMotion?"auto":"smooth",block:"start"});});
}
function updateSourceTabScrollButtons(){
  const tabs=$("#sourceTabs"),left=$("#sourceTabsScrollLeft"),right=$("#sourceTabsScrollRight");
  if(!tabs||!left||!right)return;
  const overflow=tabs.scrollWidth>tabs.clientWidth+2;
  // Keep the two grid slots in place even when arrows are not needed;
  // visibility:hidden preserves the full-width tab strip.
  left.hidden=false;right.hidden=false;
  left.style.visibility=overflow?"visible":"hidden";
  right.style.visibility=overflow?"visible":"hidden";
  left.disabled=!overflow||tabs.scrollLeft<=2;
  right.disabled=!overflow||tabs.scrollLeft+tabs.clientWidth>=tabs.scrollWidth-2;
}
function bindSourceSidebarResizer(){
  const handle=$("#sourceSidebarResizer"),sidebar=$("#sourceSidebar");
  if(!handle||!sidebar||handle.dataset.bound==="true")return;
  handle.dataset.bound="true";let dragging=false,startX=0,startWidth=0;
  const resize=width=>{
    const max=Math.min(420,Math.floor(window.innerWidth*.42)),next=Math.max(180,Math.min(max,width));
    sidebar.style.width=next+"px";sidebar.style.flexBasis=next+"px";state.settings.sidebarWidth=next;
    document.documentElement.style.setProperty("--kerno-sidebar-width",next+"px");
    if(state.editor)state.editor.layout();if(state.splitEditor)state.splitEditor.layout();
    if(state.screen==="settings")updateSettingsDirtyUI();
  };
  handle.addEventListener("pointerdown",event=>{if(event.button!==0)return;dragging=true;startX=event.clientX;startWidth=sidebar.getBoundingClientRect().width;handle.classList.add("is-dragging");handle.setPointerCapture(event.pointerId);event.preventDefault();});
  handle.addEventListener("pointermove",event=>{if(dragging)resize(startWidth+event.clientX-startX);});
  const stop=()=>{if(!dragging)return;dragging=false;handle.classList.remove("is-dragging");if(state.screen!=="settings")saveSettings();};
  handle.addEventListener("pointerup",stop);handle.addEventListener("pointercancel",stop);
  handle.addEventListener("keydown",event=>{if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();resize(sidebar.getBoundingClientRect().width+(event.key==="ArrowRight"?20:-20));if(state.screen!=="settings")saveSettings();}});
}
{applyTheme();applyAccent();applyDensity();translate();if(state.authenticated)show("hub");else show("welcome");}
function bindCoreAuthEvents(){
  if(kernoCoreAuthEventsBound)return;
  const required=id=>{
    const node=document.getElementById(id);
    if(!node)throw new Error("Auth control is missing: #"+id);
    return node;
  };
  // Bind critical account and theme controls before optional workspace widgets.
  $$("[data-theme-toggle]").forEach(button=>{
    if(button.dataset.themeBound==="true")return;
    button.dataset.themeBound="true";
    button.addEventListener("click",cycleTheme);
  });
  required("authLoginTab").addEventListener("click",()=>showAuthScreen("login"));
  required("authSignupTab").addEventListener("click",()=>showAuthScreen("signup"));
  required("authSwitchToSignup").addEventListener("click",()=>showAuthScreen("signup"));
  required("authSwitchToLogin").addEventListener("click",()=>showAuthScreen("login"));
  const guardedSubmit=(formId,handler)=>{
    const form=required(formId);
    form.addEventListener("submit",async event=>{
      const button=form.querySelector('button[type="submit"]');
      if(button&&button.disabled){event.preventDefault();return;}
      if(button){button.disabled=true;button.setAttribute("aria-busy","true");}
      try{await handler(event);}
      finally{if(button){button.disabled=false;button.removeAttribute("aria-busy");}}
    });
  };
  guardedSubmit("authLoginForm",handleDemoLogin);
  guardedSubmit("authSignupForm",handleDemoSignup);
  guardedSubmit("authRecoveryForm",handlePasswordRecovery);
  required("authForgotPasswordButton").addEventListener("click",requestKernoPasswordReset);
  required("authRecoveryBackLogin").addEventListener("click",()=>showAuthScreen("login"));
  required("authGithubButton").addEventListener("click",handleQuickAuth);
  required("authGoogleButton").addEventListener("click",handleQuickAuth);
  kernoCoreAuthEventsBound=true;
}

function bindEvents(){
 bindCoreAuthEvents();
 $("#retryEditorButton").onclick=()=>{initMonaco();};
 $("#quickOpenEditorButton").onclick=quickOpenFile;
$("#welcomeNewProject").onclick=()=>showAuthScreen("signup");$("#landingFeaturesButton").onclick=()=>scrollLandingTo("platformSection");
$("#landingWorkflowButton").onclick=()=>scrollLandingTo("workflowSection");
$("#landingTutorialButton").onclick=openTutorial;
$("#heroStartButton").onclick=()=>showAuthScreen("signup");
$("#heroTutorialButton").onclick=openTutorial;
$("#workflowTutorialButton").onclick=openTutorial;
$("#isoTutorialButton").onclick=()=>{openTutorial();requestAnimationFrame(()=>$("#tutorial-stage-7").scrollIntoView({behavior:"smooth",block:"start"}));};$("#footerTutorialButton").onclick=openTutorial;
$("#backFromTutorial").onclick=()=>show(state.tutorialReturnScreen||"welcome");
$("#tutorialFinishButton").onclick=()=>openNewProjectWizard("tutorial");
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
$("#welcomeLoadProject").onclick=()=>showAuthScreen("login");$("#welcomeLoadFolder").onclick=()=>showAuthScreen("login");$("#welcomeConfigure").onclick=()=>showAuthScreen("signup");$("#welcomeSettingsButton").onclick=()=>showAuthScreen("signup");
$("#backFromNewProject").onclick=()=>show(state.newProjectReturn||"welcome");$("#cancelNewProject").onclick=()=>show(state.newProjectReturn||"welcome");
$("#wizardPrevButton").onclick=()=>setWizardStep(state.wizardStep-1,false);$("#wizardNextButton").onclick=()=>setWizardStep(state.wizardStep+1,true);
$("#wizardStepper").addEventListener("click",event=>{const button=event.target.closest("[data-wizard-jump]");if(!button)return;const step=Number(button.dataset.wizardJump);if(step<=state.wizardStep)setWizardStep(step,false);});
$("#createProjectButton").onclick=createProject;
$("#backFromSettings").onclick=requestSettingsExit;$("#saveSettingsButton").onclick=applySettings;
$("#backFromAccount").onclick=()=>show(state.accountReturnScreen||"hub");
$("#accountGeneralSettingsButton").onclick=()=>{state.category="general";openSettings("account");};
$("#clearRecentButton").onclick=clearRecentHistory;
$("#loadProjectInput").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{await loadArchive(f);}catch(err){state.project=null;show("welcome");notify("Project load failed",err.message);}};
$("#projectFolderInput").onchange=async e=>{const files=Array.from(e.target.files||[]);e.target.value="";if(!files.length)return;disposeEditors();state.activeFile=null;state.tabs=[];$("#plainEditor").style.display="none";const name=files[0].webkitRelativePath.split("/")[0]||"Imported OS";state.project={id:makeId(),name,config:configFor(name),files:{},createdAt:Date.now(),updatedAt:Date.now()};await importMany(files,true);if(Object.keys(state.project.files).length){await saveProject(true);await openProject();}else{state.project=null;notify("No supported source files found");}};
$("#importProjectFilesButton").onclick=()=>$("#sourceImportInput").click();$("#sourceImportInput").onchange=e=>{importMany(e.target.files,false);e.target.value="";};$("#sourceFolderInput").onchange=e=>{importMany(e.target.files,true);e.target.value="";};
$("#addSourceFileButton").onclick=createSourceFile;$("#emptyNewFileButton").onclick=createSourceFile;
$("#sourceNewFileForm").addEventListener("submit",commitNewSourceFile);
$("#cancelNewSourceFileButton").onclick=()=>$("#sourceNewFileForm").classList.add("hidden");
$("#sourceNewFilePath").addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();$("#sourceNewFileForm").classList.add("hidden");$("#addSourceFileButton").focus();}});
$("#importSourceFolderButton").onclick=()=>$("#sourceFolderInput").click();
$("#sourceTabsScrollLeft").onclick=()=>$("#sourceTabs").scrollBy({left:-280,behavior:state.settings.reduceMotion?"auto":"smooth"});
$("#sourceTabsScrollRight").onclick=()=>$("#sourceTabs").scrollBy({left:280,behavior:state.settings.reduceMotion?"auto":"smooth"});
$("#sourceTabs").addEventListener("scroll",updateSourceTabScrollButtons,{passive:true});
window.addEventListener("resize",updateSourceTabScrollButtons,{passive:true});
$("#toggleSourceSidebarButton").onclick=()=>{
  state.settings.explorerVisible=state.settings.explorerVisible===false;
  applyWorkspaceLayoutSettings();if(state.screen!=="settings")saveSettings();else updateSettingsDirtyUI();
};
bindSourceSidebarResizer();
$("#saveProjectButton").onclick=()=>saveProject(false);$("#saveFileButton").onclick=()=>saveProject(false);$("#exportFileButton").onclick=exportFile;$("#exportProjectButton").onclick=exportProject;
$("#appSettingsButton").onclick=()=>openSettings("app");$("#appAccountButton").onclick=()=>openAccountSettings("app");$("#backToWelcomeButton").onclick=async()=>{await saveProject(true);disposeEditors();state.project=null;state.activeFile=null;state.tabs=[];show("hub");};
$("#splitEditorButton").onclick=toggleSplit;$("#closeSplitButton").onclick=()=>$("#splitPane").classList.add("hidden");$("#splitFileSelect").onchange=e=>{state.splitFile=e.target.value;if(state.splitEditor)state.splitEditor.setModel(ensureModel(state.splitFile));};
$("#plainEditor").oninput=()=>{if(state.activeFile){state.project.files[state.activeFile]=$("#plainEditor").value;if(state.settings.autosave){clearTimeout(state.saveTimer);state.saveTimer=setTimeout(()=>saveProject(true),Math.max(250,Math.min(5000,Number(state.settings.autoSaveDelayMs)||800)));}}};
$("#plainEditor").onkeyup=plainCursor;$("#plainEditor").onclick=plainCursor;
$$(".workspace-nav-item").forEach(b=>b.onclick=()=>switchWorkspace(b.dataset.workspace));
$("#connectLocalServiceButton").onclick=connectService;$("#startQemuButton").onclick=startQemu;$("#stopQemuButton").onclick=stopQemu;$("#clearSerialButton").onclick=()=>$("#serialOutput").textContent="";
$("#machineNewProfileButton").onclick=()=>addMachineProfile(false);$("#machineDuplicateProfileButton").onclick=()=>addMachineProfile(true);$("#machineDeleteProfileButton").onclick=deleteMachineProfile;
["#machineProfileNameInput","#machineMemoryInput","#machineVcpusInput","#machineTypeSelect","#machineCpuSelect","#machineDisplaySelect","#machineAccelerationSelect","#machineNetworkSelect"].forEach(id=>$(id).addEventListener("change",machineProfileChanged));
$("#buildProjectButton").onclick=()=>{switchWorkspace("build");nativeBuild(true);};$("#runBuildButton").onclick=()=>nativeBuild(false);$("#openSettingsFromBuild").onclick=()=>{state.category="toolchain";openSettings("app");};
 $("#detectLocalServiceButton").onclick=detectLocalService;$("#openLocalPairingSettingsButton").onclick=()=>{state.category="advanced";openSettings("app");};$("#runCmdDiagnosticsButton").onclick=runCommandPromptDiagnostics;$("#openNativeCmdButton").onclick=openNativeCommandPrompt;$("#copyCmdChecksToolsButton").onclick=copyCommandPromptChecks;
 $("#toolAssetSearch").oninput=()=>{toolAssetPage=0;renderToolsWorkspace();};$("#toolAssetCategory").onchange=()=>{toolAssetPage=0;renderToolsWorkspace();};$("#runBuildPreflightButton").onclick=()=>runBuildPreflight(false,false);
 $("#openBuildTargetSettings").onclick=()=>{state.category="architecture";openSettings("app");};$("#openBuildBootSettings").onclick=()=>{state.category="boot";openSettings("app");};$("#openBuildMachineSettings").onclick=()=>{state.category="emulator";openSettings("app");};$("#openBuildToolchainSettings").onclick=()=>{state.category="toolchain";openSettings("app");};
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
    if(state.screen==="app"&&["1","2","3","4"].includes(e.key)){e.preventDefault();switchWorkspace(({1:"source",2:"machine",3:"tools",4:"build"})[e.key]);}
  });
  bindHybridEvents();
  window.addEventListener("beforeunload",event=>{
    if(state.screen==="settings"&&settingsHasChanges()){event.preventDefault();event.returnValue="";}
  });
}

const KERNO_DEMO_USERS_KEY="kerno-demo-users-v1";
const KERNO_DEMO_SESSION_KEY="kerno-demo-session-v1";
let kernoSupabaseClient=null;
function readDemoUsers(){try{const value=JSON.parse(localStorage.getItem(KERNO_DEMO_USERS_KEY)||"[]");return Array.isArray(value)?value:[];}catch(_){return [];}}
function writeDemoUsers(users){try{localStorage.setItem(KERNO_DEMO_USERS_KEY,JSON.stringify(users));return true;}catch(_){return false;}}
function ensureDemoAccountId(account){
  const users=readDemoUsers();
  let stored=users.find(user=>user.email===account.email);
  if(!stored){stored=Object.assign({},account);users.push(stored);}
  if(!stored.id){
    stored.id=account.id||makeId();
    if(!writeDemoUsers(users))throw new Error("Identitas akun lokal tidak dapat disimpan pada browser ini.");
  }
  return stored;
}
function demoBytesToBase64(bytes){let binary="";bytes.forEach(value=>binary+=String.fromCharCode(value));return btoa(binary);}
async function deriveDemoPasswordHash(password,saltBase64){
  if(!window.crypto||!crypto.subtle)throw new Error("Prototipe autentikasi memerlukan browser modern melalui HTTPS atau localhost.");
  const salt=Uint8Array.from(atob(saltBase64),char=>char.charCodeAt(0));
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  const result=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:140000,hash:"SHA-256"},key,256);
  return demoBytesToBase64(new Uint8Array(result));
}
function demoHashEqual(left,right){if(typeof left!=="string"||typeof right!=="string"||left.length!==right.length)return false;let difference=0;for(let i=0;i<left.length;i++)difference|=left.charCodeAt(i)^right.charCodeAt(i);return difference===0;}
function supabaseSettings(){
  const config=window.KERNO_SUPABASE_CONFIG||{};
  return {url:String(config.url||"").trim(),key:String(config.publishableKey||config.anonKey||"").trim()};
}
function hasSupabaseConfig(){const config=supabaseSettings();return Boolean(config.url||config.key);}
function getSupabaseClient(){
  if(window.KERNO_SUPABASE_CLIENT&&window.KERNO_SUPABASE_CLIENT.auth)return window.KERNO_SUPABASE_CLIENT;
  if(kernoSupabaseClient)return kernoSupabaseClient;
  const config=supabaseSettings();
  if(!config.url||!config.key||!window.supabase||typeof window.supabase.createClient!=="function")return null;
  try{
    kernoSupabaseClient=window.supabase.createClient(config.url,config.key,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true,flowType:"pkce"}});
    window.__KERNO_SUPABASE_CLIENT=kernoSupabaseClient;
    return kernoSupabaseClient;
  }catch(error){console.error("Kerno Supabase initialization failed:",error);return null;}
}
const KERNO_OAUTH_PROVIDERS = [
  {key:"github",label:"GitHub",selector:"#authGithubButton"},
  {key:"google",label:"Google",selector:"#authGoogleButton"}
];
let kernoOAuthProviderStatus={github:null,google:null};
let kernoOAuthStatusCheckedAt=0;
let kernoOAuthStatusRequest=null;

function setAuthFeedback(message,isError=false){
  const element=$("#authFeedback");if(!element)return;
  element.textContent=message||"";element.classList.toggle("is-error",Boolean(isError));element.classList.toggle("is-success",Boolean(message)&&!isError);
}
function kernoAuthErrorMessage(error){
  const code=String(error&&error.code||"").toLowerCase();
  const message=String(error&&error.message||"");
  if(code==="invalid_credentials"||/invalid login credentials/i.test(message)){
    return "Email atau kata sandi tidak cocok. Akun yang dibuat melalui Google/GitHub tidak otomatis memiliki password email. Masuk menggunakan provider asal, atau setelah berhasil masuk buka Account Settings untuk menambahkan password email.";
  }
  if(code==="email_not_confirmed"||/email not confirmed/i.test(message)){
    return "Email akun ini belum diverifikasi. Buka email konfirmasi dari Supabase lalu coba masuk kembali.";
  }
  if(code==="over_request_rate_limit"||/too many requests|rate limit/i.test(message)){
    return "Terlalu banyak percobaan. Berhenti mencoba sementara, lalu ulangi setelah jeda.";
  }
  return message||"Login Supabase gagal. Periksa koneksi dan status akun.";
}
function updateAuthProviderPresentation(){
  const configured=Boolean(getSupabaseClient()),partial=hasSupabaseConfig()&&!configured;
  const heading=$("#authModeNoteHeading"),body=$("#authModeNoteBody"),hint=$("#authProviderHint"),security=$("#authSecurityNote");
  if(heading)heading.textContent=configured?"Identitas via Supabase":"Penyimpanan lokal";
  if(body)body.textContent=configured
    ?"Akun ditangani Supabase. Source code dan proyek tetap tersimpan lokal di perangkat ini."
    :"Akun demo tersimpan pada browser ini. Proyek dan source code tidak dikirim ke cloud.";

  const inactive=KERNO_OAUTH_PROVIDERS.filter(provider=>kernoOAuthProviderStatus[provider.key]===false);
  const active=KERNO_OAUTH_PROVIDERS.filter(provider=>kernoOAuthProviderStatus[provider.key]===true);
  const allUnknown=KERNO_OAUTH_PROVIDERS.every(provider=>kernoOAuthProviderStatus[provider.key]===null);
  if(hint){
    if(!configured)hint.textContent=partial
      ?"Konfigurasi Supabase belum lengkap. Isi Project URL dan Publishable/anon key."
      :"Login sosial membutuhkan koneksi Supabase Auth.";
    else if(inactive.length)hint.textContent="Belum aktif di Supabase Auth: "+inactive.map(provider=>provider.label).join(", ")+". Aktifkan provider dan simpan kredensial OAuth di Supabase Dashboard → Authentication → Sign In / Providers.";
    else if(active.length===KERNO_OAUTH_PROVIDERS.length)hint.textContent="GitHub dan Google terdeteksi aktif di Supabase Auth. Pilih metode login yang kamu inginkan.";
    else if(allUnknown&&kernoOAuthStatusCheckedAt)hint.textContent="Status provider tidak dapat diverifikasi saat ini. Periksa koneksi Supabase; server akan tetap memvalidasi provider saat login.";
    else if(active.length)hint.textContent="Provider aktif: "+active.map(provider=>provider.label).join(", ")+". Status provider lainnya belum dapat diverifikasi.";
    else hint.textContent="Memeriksa status GitHub dan Google langsung dari Supabase Auth…";
  }
  if(security)security.textContent=configured
    ?"Akun dan sesi ditangani Supabase. Proyek, file kernel, dan pengaturan workspace disimpan lokal menggunakan IndexedDB."
    :"Mode demo lokal: gunakan kata sandi khusus untuk prototipe. Proyek disimpan di IndexedDB pada browser ini.";
  const signupLabel=$("#authSignupButtonLabel");
  if(signupLabel)signupLabel.textContent=configured?"Buat akun Kerno":"Buat akun lokal";

  KERNO_OAUTH_PROVIDERS.forEach(provider=>{
    const button=$(provider.selector);
    if(!button)return;
    const enabled=kernoOAuthProviderStatus[provider.key];
    button.disabled=enabled===false;
    button.setAttribute("aria-disabled",String(enabled===false));
    button.title=enabled===false
      ?"Login "+provider.label+" belum aktif pada konfigurasi Supabase Auth."
      :enabled===true
        ?"Login dengan "+provider.label
        :"Status provider "+provider.label+" sedang diperiksa.";
  });
}
async function refreshKernoOAuthProviderStatus(force=false){
  const config=supabaseSettings();
  if(!getSupabaseClient()||!config.url||!config.key)return null;
  if(!force&&kernoOAuthStatusCheckedAt&&Date.now()-kernoOAuthStatusCheckedAt<60000)return kernoOAuthProviderStatus;
  if(kernoOAuthStatusRequest)return kernoOAuthStatusRequest;
  kernoOAuthStatusRequest=(async()=>{
    try{
      const endpoint=config.url.replace(/\/+$/,"")+"/auth/v1/settings";
      const response=await fetch(endpoint,{method:"GET",headers:{apikey:config.key,Accept:"application/json"},cache:"no-store"});
      if(!response.ok)throw new Error("Supabase Auth settings returned HTTP "+response.status);
      const settings=await response.json();
      const external=settings&&settings.external&&typeof settings.external==="object"?settings.external:{};
      kernoOAuthProviderStatus={
        github:external.github===true,
        google:external.google===true
      };
      kernoOAuthStatusCheckedAt=Date.now();
      updateAuthProviderPresentation();
      return kernoOAuthProviderStatus;
    }catch(error){
      console.warn("Kerno OAuth provider status check failed:",error);
      kernoOAuthProviderStatus={github:null,google:null};
      kernoOAuthStatusCheckedAt=Date.now();
      updateAuthProviderPresentation();
      return null;
    }finally{
      kernoOAuthStatusRequest=null;
    }
  })();
  return kernoOAuthStatusRequest;
}
function enterProjectHub(mode="login"){if(state.authenticated){show("hub");return;}showAuthScreen(mode);}
function startNewProjectFromIntro(){if(state.authenticated){openNewProjectWizard("hub");return;}showAuthScreen("signup");}
function showAuthScreen(mode="login"){
  state.authMode=mode==="signup"?"signup":"login";$(".auth-card").classList.remove("is-recovery");show("auth");
  const signup=state.authMode==="signup";
  $(".auth-card").classList.toggle("is-signup",signup);
  $(".auth-card").classList.toggle("is-login",!signup);
  $("#authLoginForm").classList.toggle("hidden",signup);$("#authSignupForm").classList.toggle("hidden",!signup);$("#authRecoveryForm").classList.add("hidden");
  $("#authLoginTab").parentElement.classList.remove("hidden");
  $("#authLoginTab").classList.toggle("active",!signup);$("#authSignupTab").classList.toggle("active",signup);
  $("#authLoginTab").setAttribute("aria-selected",String(!signup));$("#authSignupTab").setAttribute("aria-selected",String(signup));
  $(".auth-card").classList.toggle("is-signup",signup);
  $(".auth-card").classList.toggle("is-login",!signup);
  $("#authHeading").textContent=signup?"Buat akun Kerno":"Selamat datang kembali";
  $("#authSubheading").textContent=signup?"Buat akun untuk mulai membangun sistem operasi.":"Masuk untuk membuka workspace Kerno.";
  const localCallbackNote=$("#authLocalCallbackNote");
  if(localCallbackNote)localCallbackNote.classList.toggle("hidden",!["localhost","127.0.0.1"].includes(window.location.hostname));
  updateAuthProviderPresentation();void refreshKernoOAuthProviderStatus();setAuthFeedback("");
  requestAnimationFrame(()=>$(signup?"#authSignupName":"#authLoginEmail").focus({preventScroll:true}));
}
function authRedirectUrl(){
  const canonical=new URL(KERNO_AUTH_CANONICAL_URL);
  if(window.location.origin!==canonical.origin)return canonical.toString();
  return window.location.origin+window.location.pathname;
}
function redirectLocalAuthToHosted({mode="login",provider="",action=""}={}){
  const canonical=new URL(KERNO_AUTH_CANONICAL_URL);
  if(window.location.origin===canonical.origin)return false;
  const hostedUrl=new URL(canonical.toString());
  hostedUrl.searchParams.set("kerno_auth_mode",mode==="signup"?"signup":"login");
  if(provider)hostedUrl.searchParams.set("kerno_auth_provider",provider);
  if(action)hostedUrl.searchParams.set("kerno_auth_action",action);
  window.location.assign(hostedUrl.toString());
  return true;
}
function isKernoLocalOrigin(){
  return ["localhost","127.0.0.1"].includes(String(window.location.hostname||"").toLowerCase());
}
function clearKernoAuthCallbackUrl(){
  try{
    const url=new URL(window.location.href);
    let changed=false;
    const hasOAuthCode=url.searchParams.has("code");
    ["code","error","error_description","error_code"].forEach(key=>{
      if(url.searchParams.has(key)){url.searchParams.delete(key);changed=true;}
    });
    if(hasOAuthCode&&url.searchParams.has("state")){url.searchParams.delete("state");changed=true;}
    const hash=new URLSearchParams(url.hash.replace(/^#/,""));
    if(["access_token","refresh_token","token_type","expires_in","error","error_description","type"].some(key=>hash.has(key))){
      url.hash="";changed=true;
    }
    if(changed)window.history.replaceState(window.history.state,document.title,url.pathname+(url.search?url.search:"")+(url.hash||""));
  }catch(error){console.warn("Kerno callback URL cleanup skipped:",error&&error.message||"URL unavailable");}
}
function resetKernoAccountContext(nextUserId){
  const previousId=String(state.authUser&&state.authUser.id||"");
  if(!previousId||previousId===String(nextUserId||""))return false;
  try{if(state.project)void saveProject(true);}catch(_){}
  state.authEpoch=(state.authEpoch||0)+1;
  state.hubRenderVersion=(state.hubRenderVersion||0)+1;
  kernoAuthHydrations.clear();
  try{disposeEditors();}catch(error){console.warn("Kerno editor cleanup skipped:",error&&error.message||"");}
  state.project=null;state.activeFile=null;state.tabs=[];state.splitFile=null;
  state.recent=[];state.hubProjects=[];
  state.accountProfile=null;state.accountProfileUserId=null;
  return true;
}
function clearKernoAuthenticatedState({showWelcome=true}={}){
  state.authEpoch=(state.authEpoch||0)+1;
  state.hubRenderVersion=(state.hubRenderVersion||0)+1;
  kernoAuthHydrations.clear();
  try{disposeEditors();}catch(_){}
  state.authenticated=false;state.authUser=null;state.authProvider=null;state.authIdentityProvider=null;
  state.accountProfile=null;state.accountProfileUserId=null;
  state.project=null;state.activeFile=null;state.tabs=[];state.splitFile=null;
  state.hubProjects=[];state.recent=[];
  try{sessionStorage.removeItem(KERNO_DEMO_SESSION_KEY);}catch(_){}
  if(showWelcome&&state.screen!=="welcome")show("welcome");
}
function resolveKernoSupabaseIdentity(user){
  const metadata=user&&user.user_metadata||{};
  const identities=Array.isArray(user&&user.identities)?user.identities:[];
  const preferred=String(user&&user.app_metadata&&user.app_metadata.provider||"").toLowerCase();
  const identity=identities.find(item=>String(item&&item.provider||"").toLowerCase()===preferred)||identities[0]||null;
  const identityData=identity&&identity.identity_data||{};
  const email=String(user&&user.email||"");
  const name=[metadata.full_name,metadata.name,metadata.preferred_username,metadata.display_name,identityData.full_name,identityData.name,identityData.preferred_username,email.split("@")[0],"Kerno User"].find(value=>typeof value==="string"&&value.trim())||"Kerno User";
  const avatarUrl=[metadata.avatar_url,metadata.picture,identityData.avatar_url,identityData.picture].find(value=>typeof value==="string"&&/^https:\/\//i.test(value))||null;
  return {id:String(user&&user.id||""),email,name:String(name).trim().slice(0,80),avatarUrl,provider:preferred||String(identity&&identity.provider||"email").toLowerCase()};
}
function showPasswordRecoveryForm(){
  state.authMode="recovery";$(".auth-card").classList.add("is-recovery");show("auth");
  $("#authLoginForm").classList.add("hidden");$("#authSignupForm").classList.add("hidden");$("#authRecoveryForm").classList.remove("hidden");
  $("#authLoginTab").parentElement.classList.add("hidden");
  $("#authHeading").textContent="Atur kata sandi baru";
  $("#authSubheading").textContent="Tautan pemulihan terverifikasi. Buat kata sandi baru untuk akun Kerno.";
  setAuthFeedback("");
  requestAnimationFrame(()=>$("#authRecoveryPassword").focus({preventScroll:true}));
}
async function requestKernoPasswordReset(){
  const email=$("#authLoginEmail").value.trim().toLowerCase();
  const validEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if(!validEmail){setAuthFeedback("Masukkan email akun terlebih dahulu.",true);$("#authLoginEmail").focus();return;}
  if(hasSupabaseConfig()&&redirectLocalAuthToHosted({mode:"login",action:"password_recovery"}))return;
  const client=getSupabaseClient();
  if(!client){setAuthFeedback("Layanan pemulihan tidak tersedia. Periksa koneksi dan konfigurasi Supabase.",true);return;}
  const button=$("#authForgotPasswordButton");button.disabled=true;
  try{
    const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:authRedirectUrl()});
    if(error)throw error;
    setAuthFeedback("Permintaan pemulihan dikirim. Periksa kotak masuk dan folder spam email tersebut.");
  }catch(error){setAuthFeedback(error.message||"Email pemulihan gagal dikirim.",true);}
  finally{button.disabled=false;}
}
function consumeHostedOAuthHandoff(){
  if(state.authenticated)return false;
  const url=new URL(window.location.href);
  const provider=url.searchParams.get("kerno_auth_provider");
  const action=url.searchParams.get("kerno_auth_action");
  const validProvider=["google","github"].includes(provider);
  const validAction=["email_signup","email_login","password_recovery","auth_restart"].includes(action);
  if(!validProvider&&!validAction)return false;
  const mode=url.searchParams.get("kerno_auth_mode")==="signup"||action==="email_signup"?"signup":"login";
  url.searchParams.delete("kerno_auth_provider");
  url.searchParams.delete("kerno_auth_mode");
  url.searchParams.delete("kerno_auth_action");
  window.history.replaceState({},document.title,url.pathname+(url.search?url.search:"")+(url.hash||""));
  showAuthScreen(mode);
  if(validProvider){
    const targetButton=$(provider==="google"?"#authGoogleButton":"#authGithubButton");
    if(targetButton)targetButton.classList.add("auth-social-target");
    const providerLabel=provider==="google"?"Google":"GitHub";
    setAuthFeedback("Kerno akan menyelesaikan login di domain produksi agar verifikasi PKCE tidak terputus. Centang persetujuan Syarat & Ketentuan dan Privasi, lalu tekan tombol "+providerLabel+".");
  }else if(action==="email_signup"){
    setAuthFeedback("Pendaftaran email dilanjutkan di domain produksi. Masukkan kembali nama, email, dan kata sandi di halaman ini. Tidak ada data pribadi yang dipindahkan lewat URL.");
  }else if(action==="email_login"){
    $("#authLoginForm")?.classList.add("auth-form-target");
    setAuthFeedback("Login dilanjutkan di Kerno Web produksi. Masukkan kembali email dan kata sandi di sana; data login tidak dipindahkan melalui URL.");
  }else if(action==="password_recovery"){
    $("#authForgotPasswordButton")?.classList.add("auth-social-target");
    setAuthFeedback("Pemulihan akun dilanjutkan di domain utama Kerno. Masukkan kembali email akun, lalu tekan Lupa kata sandi?.");
  }else if(action==="auth_restart"){
    setAuthFeedback("Callback sebelumnya kembali ke alamat lokal atau preview dan tidak dapat memakai sesi lintas-domain. Mulai ulang autentikasi dari halaman ini; sesi baru akan diselesaikan di domain utama Kerno.",true);
  }
  return true;
}
async function handlePasswordRecovery(event){
  event.preventDefault();
  const password=$("#authRecoveryPassword").value,confirmation=$("#authRecoveryConfirm").value,client=getSupabaseClient();
  if(password.length<12){setAuthFeedback("Gunakan kata sandi minimal 12 karakter.",true);return;}
  if(password!==confirmation){setAuthFeedback("Konfirmasi kata sandi belum cocok.",true);return;}
  if(!client){setAuthFeedback("Sesi pemulihan tidak tersedia. Minta tautan pemulihan baru.",true);return;}
  const button=$("#authRecoveryForm button[type=submit]");button.disabled=true;
  try{
    const {data,error}=await client.auth.updateUser({password});
    if(error)throw error;
    $("#authRecoveryPassword").value="";$("#authRecoveryConfirm").value="";
    if(data&&data.user)await finishSupabaseAuth(data.user,{silent:true});
    show("hub");
    notify("Kata sandi berhasil diperbarui","Gunakan kata sandi baru pada login berikutnya.");
  }catch(error){setAuthFeedback(error.message||"Kata sandi gagal diperbarui.",true);}
  finally{button.disabled=false;}
}
async function finishDemoAuth(account){
  const stored=ensureDemoAccountId(account);
  resetKernoAccountContext(stored.id);
  state.authenticated=true;state.authProvider="local";state.authIdentityProvider="local";
  state.authUser={id:stored.id,name:stored.name,email:stored.email};
  state.accountProfile=null;state.accountProfileUserId=null;
  try{sessionStorage.setItem(KERNO_DEMO_SESSION_KEY,JSON.stringify({id:stored.id,email:stored.email,name:stored.name}));}
  catch(_){notify("Sesi tidak dapat disimpan","Browser memblokir session storage; sesi hanya aktif pada tab ini.","warning");}
  try{await claimLegacyProjectsForUser(stored.id);}catch(error){notify("Proyek lama belum dapat dipisahkan",error.message||"Periksa penyimpanan lokal.","warning");}
  show("hub");await renderProjectHub();
  notify("Berhasil masuk","Project Hub siap digunakan.");
}
function readKernoLegalConsent(){
  if($("#authLegalConsent")?.checked!==true)return null;
  return {accepted:true,version:KERNO_CONSENT_VERSION,analyticsOptIn:$("#authAnalyticsOptIn")?.checked===true};
}
function setPendingKernoConsent(consent){
  try{sessionStorage.setItem(KERNO_PENDING_CONSENT_KEY,JSON.stringify(consent));return true;}
  catch(error){console.warn("Kerno consent handoff unavailable:",error);return false;}
}
function clearPendingKernoConsent(){try{sessionStorage.removeItem(KERNO_PENDING_CONSENT_KEY);}catch(_){}}
function getPendingKernoConsent(){
  try{const value=JSON.parse(sessionStorage.getItem(KERNO_PENDING_CONSENT_KEY)||"null");return value&&value.accepted===true&&value.version===KERNO_CONSENT_VERSION?value:null;}
  catch(_){return null;}
}
async function persistKernoConsent(user,profile){
  const metadata=user&&user.user_metadata||{},pending=getPendingKernoConsent();
  const consent=pending||(metadata.kerno_consent&&metadata.kerno_consent.accepted===true?metadata.kerno_consent:null);
  if(!consent||consent.version!==KERNO_CONSENT_VERSION)return profile;
  const client=getSupabaseClient();if(!client)return profile;
  const current=profile||{},firstAcceptance=current.consent_version!==KERNO_CONSENT_VERSION;
  const grantAnalytics=consent.analyticsOptIn===true&&!current.analytics_opt_in;
  if(!firstAcceptance&&!grantAnalytics){clearPendingKernoConsent();return profile;}
  const now=new Date().toISOString(),provider=String(user?.app_metadata?.provider||"email").toLowerCase();
  const safeProvider=["email","github","google"].includes(provider)?provider:"email";
  const patch={
    terms_accepted_at:firstAcceptance?now:current.terms_accepted_at,
    privacy_accepted_at:firstAcceptance?now:current.privacy_accepted_at,
    consent_version:KERNO_CONSENT_VERSION,
    analytics_opt_in:Boolean(current.analytics_opt_in)||consent.analyticsOptIn===true,
    analytics_consented_at:grantAnalytics?now:current.analytics_consented_at||null,
    consent_source:firstAcceptance?safeProvider:current.consent_source||safeProvider,
    consent_updated_at:now
  };
  const {data,error}=await client.from("profiles").update(patch).eq("id",String(user.id))
    .select("display_name,avatar_url,avatar_path,terms_accepted_at,privacy_accepted_at,consent_version,analytics_opt_in,analytics_consented_at,consent_source,consent_updated_at").single();
  if(error)throw error;
  clearPendingKernoConsent();
  return data||{...current,...patch};
}

async function finishSupabaseAuth(user,{silent=false}={}){
  if(!user||!user.id)return false;
  const userId=String(user.id);
  const active=state.authenticated&&state.authUser&&String(state.authUser.id)===userId;
  if(active&&state.accountProfileUserId===userId){
    if(state.screen==="welcome"||state.screen==="auth")show("hub");
    return true;
  }
  if(kernoAuthHydrations.has(userId))return kernoAuthHydrations.get(userId);

  resetKernoAccountContext(userId);
  const epoch=state.authEpoch=(state.authEpoch||0)+1;
  let identity=resolveKernoSupabaseIdentity(user);
  state.authenticated=true;state.authProvider="supabase";state.authIdentityProvider=identity.provider;
  state.authUser={id:userId,name:identity.name,email:identity.email,avatar_url:identity.avatarUrl};
  // Never reuse another user's profile while this account is being hydrated.
  state.accountProfile=null;state.accountProfileUserId=null;
  show("hub");

  const task=(async()=>{
    const client=getSupabaseClient();
    let verifiedUser=user;
    if(client){
      try{
        const verified=await client.auth.getUser();
        if(verified.data&&verified.data.user){
          if(String(verified.data.user.id)!==userId)throw new Error("Authenticated identity changed during profile hydration.");
          verifiedUser=verified.data.user;
          identity=resolveKernoSupabaseIdentity(verifiedUser);
        }else if(verified.error){
          console.warn("Kerno server-side identity refresh deferred:",{code:verified.error.code,status:verified.error.status});
        }
      }catch(error){
        if(/identity changed/i.test(String(error&&error.message||"")))throw error;
        console.warn("Kerno server-side identity refresh deferred:",{code:error&&error.code,status:error&&error.status});
      }
    }
    if(state.authEpoch!==epoch||currentOwnerId()!==userId)return false;
    state.authIdentityProvider=identity.provider;
    state.authUser={id:userId,name:identity.name,email:identity.email,avatar_url:identity.avatarUrl};

    if(client){
      try{
        let {data:profile,error}=await client.from("profiles")
          .select("display_name,avatar_url,avatar_path,terms_accepted_at,privacy_accepted_at,consent_version,analytics_opt_in,analytics_consented_at,consent_source,consent_updated_at")
          .eq("id",userId).maybeSingle();
        if(error)throw error;
        if(!profile){
          const {data:created,error:createError}=await client.from("profiles").upsert({
            id:userId,
            display_name:identity.name,
            avatar_url:identity.avatarUrl,
            updated_at:new Date().toISOString()
          },{onConflict:"id"}).select("display_name,avatar_url,avatar_path,terms_accepted_at,privacy_accepted_at,consent_version,analytics_opt_in,analytics_consented_at,consent_source,consent_updated_at").single();
          if(createError)throw createError;
          profile=created;
        }
        if(state.authEpoch!==epoch||currentOwnerId()!==userId)return false;
        state.accountProfile=profile||{display_name:identity.name,avatar_url:identity.avatarUrl,avatar_path:null};
        state.accountProfileUserId=userId;
        try{
          const consentProfile=await persistKernoConsent(verifiedUser,state.accountProfile);
          if(consentProfile)state.accountProfile=consentProfile;
        }catch(consentError){
          console.warn("Kerno consent sync deferred:",{code:consentError&&consentError.code,message:consentError&&consentError.message});
          if(!silent)notify("Preferensi privasi belum tersinkron","Profil tetap dapat digunakan. Coba perbarui lagi dari Account Settings.","warning");
        }
        const profileName=state.accountProfile&&state.accountProfile.display_name;
        state.authUser={...state.authUser,name:profileName||identity.name,avatar_url:state.accountProfile&&state.accountProfile.avatar_url||identity.avatarUrl||null};
      }catch(profileError){
        console.warn("Kerno profile hydration deferred:",{code:profileError&&profileError.code,message:profileError&&profileError.message});
        if(state.authEpoch===epoch&&currentOwnerId()===userId){
          state.accountProfile={display_name:identity.name,avatar_url:identity.avatarUrl,avatar_path:null};
          state.accountProfileUserId=userId;
        }
        if(!silent)notify("Profil belum tersinkron","Kerno tetap membuka Home. Data profil akan dicoba kembali dari Account Settings.","warning");
      }
    }else{
      state.accountProfile={display_name:identity.name,avatar_url:identity.avatarUrl,avatar_path:null};
      state.accountProfileUserId=userId;
    }

    if(state.authEpoch!==epoch||currentOwnerId()!==userId)return false;
    try{await claimLegacyProjectsForUser(userId);}
    catch(error){if(!silent)notify("Proyek lama belum dapat dipisahkan",error.message||"Periksa penyimpanan lokal.","warning");}
    if(state.authEpoch!==epoch||currentOwnerId()!==userId)return false;
    clearKernoAuthCallbackUrl();
    await renderProjectHub();
    if(!silent)notify("Berhasil masuk","Akun terverifikasi dan Project Hub sudah siap.");
    return true;
  })();
  kernoAuthHydrations.set(userId,task);
  try{return await task;}
  finally{if(kernoAuthHydrations.get(userId)===task)kernoAuthHydrations.delete(userId);}
}
async function handleQuickAuth(event){
  const button=event.currentTarget;
  const provider=button.dataset.oauthProvider;
  const providerLabel=KERNO_OAUTH_PROVIDERS.find(item=>item.key===provider)?.label||provider;
  const consent=readKernoLegalConsent();
  if(!consent){
    setAuthFeedback("Untuk membuat akun atau menggunakan login sosial, setujui Syarat Penggunaan dan Pemberitahuan Privasi Kerno terlebih dahulu.",true);
    $("#authLegalConsent")?.focus();
    return;
  }
  if(redirectLocalAuthToHosted({mode:state.authMode==="signup"?"signup":"login",provider}))return;
  const client=getSupabaseClient();
  if(!client){
    setAuthFeedback(hasSupabaseConfig()
      ?"Supabase belum siap. Periksa Project URL, Publishable/anon key, dan pemuatan SDK."
      :"Login cepat belum aktif. Tambahkan Project URL dan Publishable/anon key Supabase terlebih dahulu.",true);
    return;
  }
  button.disabled=true;button.setAttribute("aria-busy","true");
  try{
    const providerStatus=await refreshKernoOAuthProviderStatus(true);
    if(providerStatus&&providerStatus[provider]===false){
      setAuthFeedback("Login "+providerLabel+" belum tersedia. Provider ini belum diaktifkan pada Supabase Auth → Sign In / Providers.",true);
      return;
    }
    setPendingKernoConsent(consent);
    const options={redirectTo:authRedirectUrl()};
    if(provider==="github")options.scopes="read:user user:email";
    if(provider==="google")options.scopes="openid email profile";
    const {error}=await client.auth.signInWithOAuth({provider,options});
    if(error)throw error;
    setAuthFeedback("Mengalihkan ke "+providerLabel+" untuk autentikasi…");
  }catch(error){
    clearPendingKernoConsent();
    const message=String(error&&error.message||"Autentikasi penyedia gagal dimulai.");
    if(/unsupported provider|provider.*not enabled/i.test(message)){
      kernoOAuthProviderStatus[provider]=false;
      kernoOAuthStatusCheckedAt=Date.now();
      updateAuthProviderPresentation();
      setAuthFeedback("Login "+providerLabel+" belum aktif di Supabase Auth. Aktifkan provider dan lengkapi Client ID serta Client Secret OAuth di Supabase Dashboard.",true);
    }else if(provider==="github"||provider==="google"){
      const friendly=/redirect_uri|redirect url/i.test(message)
        ?"Konfigurasi callback OAuth belum cocok. Periksa URL callback pada GitHub/Google dan Redirect URLs di Supabase."
        :/invalid_client|client_secret|client id/i.test(message)
          ?"Kredensial OAuth ditolak oleh penyedia. Periksa Client ID dan Client Secret di Supabase."
          :/email.*not.*verified|email_not_confirmed/i.test(message)
            ?"Penyedia tidak mengembalikan email terverifikasi. Periksa izin email pada akun OAuth."
            :message;
      setAuthFeedback(friendly,true);
    }else setAuthFeedback(message,true);
  }finally{
    button.removeAttribute("aria-busy");
    button.disabled=kernoOAuthProviderStatus[provider]===false;
  }
}
async function handleDemoSignup(event){
  event.preventDefault();
  const name=$("#authSignupName").value.trim(),email=$("#authSignupEmail").value.trim().toLowerCase();
  const password=$("#authSignupPassword").value,confirmation=$("#authSignupConfirm").value;
  if(name.length<2){setAuthFeedback("Nama tampilan minimal 2 karakter.",true);return;}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setAuthFeedback("Masukkan alamat email yang valid.",true);return;}
  if(password.length<12){setAuthFeedback("Kata sandi harus minimal 12 karakter.",true);return;}
  if(password!==confirmation){setAuthFeedback("Konfirmasi kata sandi belum cocok.",true);return;}
  const consent=readKernoLegalConsent();
  if(!consent){
    setAuthFeedback("Persetujuan Syarat Penggunaan dan Pemberitahuan Privasi diperlukan untuk membuat akun.",true);
    $("#authLegalConsent")?.focus();
    return;
  }
  if(hasSupabaseConfig()){
    const client=getSupabaseClient();
    if(!client){setAuthFeedback("Supabase belum siap. Periksa konfigurasi dan koneksi SDK.",true);return;}
    try{
      setPendingKernoConsent(consent);
      const {data,error}=await client.auth.signUp({email,password,options:{data:{display_name:name,full_name:name,kerno_consent:consent},emailRedirectTo:authRedirectUrl()}});
      if(error)throw error;
      if(data&&data.session&&data.user)await finishSupabaseAuth(data.user);
      else {
        const loginEmail=$("#authLoginEmail");
        if(loginEmail)loginEmail.value=email;
        showAuthScreen("login");
        setAuthFeedback("Akun berhasil dibuat. Periksa email untuk menyelesaikan verifikasi, lalu masuk menggunakan alamat email tersebut.");
      }
    }catch(error){clearPendingKernoConsent();setAuthFeedback(error.message||"Akun Supabase gagal dibuat.",true);}
    return;
  }
  const users=readDemoUsers();
  if(users.some(user=>user.email===email)){setAuthFeedback("Email ini sudah terdaftar di browser tersebut. Silakan masuk.",true);return;}
  try{
    const salt=demoBytesToBase64(crypto.getRandomValues(new Uint8Array(16)));
    const passwordHash=await deriveDemoPasswordHash(password,salt);
    const account={id:makeId(),name,email,salt,passwordHash,createdAt:Date.now()};
    users.push(account);
    if(!writeDemoUsers(users))throw new Error("Penyimpanan browser tidak tersedia. Periksa izin penyimpanan situs.");
    await finishDemoAuth(account);
  }catch(error){setAuthFeedback(error.message||"Akun lokal gagal dibuat.",true);}
}
async function handleDemoLogin(event){
  event.preventDefault();
  const email=$("#authLoginEmail").value.trim().toLowerCase(),password=$("#authLoginPassword").value;
  if(!email||!password){setAuthFeedback("Email dan kata sandi harus diisi.",true);return;}
  // Email/password sign-in does not use an OAuth callback. Keep it on the current
  // origin so a Vercel preview does not bounce the user to the production login
  // screen and appear to discard the sign-in attempt.
  if(hasSupabaseConfig()){
    const client=getSupabaseClient();
    if(!client){setAuthFeedback("Supabase belum siap. Periksa konfigurasi dan koneksi SDK.",true);return;}
    try{
      const {data,error}=await client.auth.signInWithPassword({email,password});
      if(error)throw error;
      if(data&&data.session&&data.user)await finishSupabaseAuth(data.user);
      else setAuthFeedback("Supabase belum mengembalikan sesi aktif. Periksa konfirmasi email atau mulai login kembali.",true);
    }catch(error){
      console.warn("Kerno email/password sign-in failed:",{code:error&&error.code,status:error&&error.status});
      setAuthFeedback(kernoAuthErrorMessage(error),true);
    }
    return;
  }
  const account=readDemoUsers().find(user=>user.email===email);
  if(!account){setAuthFeedback("Akun lokal tidak ditemukan. Buat akun pada browser ini terlebih dahulu.",true);return;}
  try{
    const hash=await deriveDemoPasswordHash(password,account.salt);
    if(!demoHashEqual(hash,account.passwordHash)){setAuthFeedback("Email atau kata sandi tidak cocok.",true);return;}
    await finishDemoAuth(ensureDemoAccountId(account));
  }catch(error){setAuthFeedback(error.message||"Login lokal gagal.",true);}
}
function inspectKernoOAuthCallback(client){
  const url=new URL(window.location.href),params=url.searchParams;
  const hashParams=new URLSearchParams(url.hash.replace(/^#/,""));
  const authError=params.get("error_description")||hashParams.get("error_description")||params.get("error")||hashParams.get("error");
  if(authError){
    const code=params.get("error_code")||hashParams.get("error_code")||"";
    const safeMessage=/access_denied/i.test(String(code)+" "+String(authError))
      ?"Autentikasi dibatalkan atau tidak diizinkan oleh penyedia. Kamu dapat mencoba lagi."
      :"Penyedia identitas tidak menyelesaikan autentikasi. Periksa konfigurasi OAuth lalu coba lagi.";
    showAuthScreen("login");setAuthFeedback(safeMessage,true);clearKernoAuthCallbackUrl();
    return;
  }
  if(!params.has("code"))return;
  showAuthScreen("login");
  setAuthFeedback("Callback diterima. Kerno sedang memverifikasi sesi dan memuat profil akun…");
  window.setTimeout(async()=>{
    if(state.authenticated)return;
    try{
      const {data,error}=await client.auth.getSession();
      if(error)throw error;
      if(data&&data.session&&data.session.user){
        await finishSupabaseAuth(data.session.user,{silent:false});
        clearKernoAuthCallbackUrl();
        return;
      }
      if(isKernoLocalOrigin()){
        const hosted=new URL(KERNO_AUTH_CANONICAL_URL);
        hosted.searchParams.set("kerno_auth_mode","login");
        hosted.searchParams.set("kerno_auth_action","auth_restart");
        window.location.replace(hosted.toString());
        return;
      }
      setAuthFeedback("Sesi tidak terbentuk setelah callback. Tidak ada akun yang dibuka. Mulai ulang login dari domain utama Kerno.",true);
      clearKernoAuthCallbackUrl();
    }catch(error){
      console.warn("Kerno OAuth callback could not restore session:",{code:error&&error.code,status:error&&error.status});
      if(isKernoLocalOrigin()){
        const hosted=new URL(KERNO_AUTH_CANONICAL_URL);
        hosted.searchParams.set("kerno_auth_mode","login");
        hosted.searchParams.set("kerno_auth_action","auth_restart");
        window.location.replace(hosted.toString());
        return;
      }
      setAuthFeedback("Sesi belum dapat diverifikasi. Mulai ulang login dari domain utama Kerno.",true);
      clearKernoAuthCallbackUrl();
    }
  },1600);
}
async function initSupabaseAuth(){
  const config=supabaseSettings();
  if(!config.url&&!config.key){updateAuthProviderPresentation();return false;}
  const client=getSupabaseClient();
  if(!client){
    setAuthFeedback(config.url&&config.key
      ?"Supabase SDK tidak berhasil dimuat. Periksa koneksi CDN."
      :"Konfigurasi Supabase belum lengkap. Isi Project URL dan Publishable/anon key.",true);
    updateAuthProviderPresentation();return true;
  }
  let resolveInitialSession;
  let initialSessionResolved=false;
  const initialSessionReady=new Promise(resolve=>{resolveInitialSession=resolve;});
  const markInitialSessionReady=()=>{
    if(initialSessionResolved)return;
    initialSessionResolved=true;
    resolveInitialSession();
  };
  try{
    if(kernoAuthSubscription&&typeof kernoAuthSubscription.unsubscribe==="function"){
      try{kernoAuthSubscription.unsubscribe();}catch(_){}
    }
    const registration=client.auth.onAuthStateChange((event,session)=>{
      const eventVersion=++kernoAuthEventVersion;
      if(event==="SIGNED_OUT"){
        // Supabase may emit SIGNED_OUT while replacing an old session with a
        // new login. Defer the clear and verify the current session; a newer
        // SIGNED_IN/TOKEN_REFRESHED event invalidates this stale callback.
        window.setTimeout(async()=>{
          if(eventVersion!==kernoAuthEventVersion)return;
          try{
            const {data,error}=await client.auth.getSession();
            if(error)throw error;
            if(eventVersion!==kernoAuthEventVersion)return;
            if(data&&data.session&&data.session.user){
              await finishSupabaseAuth(data.session.user,{silent:true});
              return;
            }
          }catch(error){
            console.warn("Kerno sign-out event verification failed:",{code:error&&error.code,status:error&&error.status});
          }
          if(eventVersion===kernoAuthEventVersion)clearKernoAuthenticatedState({showWelcome:true});
        },0);
        return;
      }
      if(event==="INITIAL_SESSION"){
        Promise.resolve().then(async()=>{
          if(session&&session.user)await finishSupabaseAuth(session.user,{silent:true});
        }).catch(error=>{
          console.warn("Kerno initial session restore failed:",{code:error&&error.code,status:error&&error.status});
        }).finally(markInitialSessionReady);
        return;
      }
      if(event==="PASSWORD_RECOVERY"){
        Promise.resolve().then(async()=>{
          if(session&&session.user)await finishSupabaseAuth(session.user,{silent:true});
          showPasswordRecoveryForm();
        }).catch(error=>setAuthFeedback("Sesi pemulihan belum dapat dipulihkan. Minta tautan baru.",true));
        return;
      }
      if(session&&session.user){
        if(event==="TOKEN_REFRESHED"&&state.authenticated&&state.authUser&&String(state.authUser.id)===String(session.user.id)&&state.accountProfileUserId===String(session.user.id))return;
        Promise.resolve().then(()=>finishSupabaseAuth(session.user,{silent:true}))
          .catch(error=>setAuthFeedback("Sesi akun belum dapat disiapkan. Muat ulang Kerno atau masuk kembali.",true));
      }
    });
    kernoAuthSubscription=registration&&registration.data&&registration.data.subscription||null;
  }catch(error){
    console.warn("Kerno Auth listener registration failed:",error&&error.message||"");
    markInitialSessionReady();
    setAuthFeedback("Pemulihan sesi belum tersedia. Periksa koneksi Supabase lalu masuk kembali.",true);
  }
  inspectKernoOAuthCallback(client);
  updateAuthProviderPresentation();
  void refreshKernoOAuthProviderStatus();
  // Wait for Supabase's INITIAL_SESSION event so an existing account is routed
  // to Home before the landing screen is painted. The timeout keeps a broken
  // network from trapping the app on a loading state.
  let bootstrapTimeout=0;
  await Promise.race([
    initialSessionReady,
    new Promise(resolve=>{bootstrapTimeout=window.setTimeout(resolve,6500);})
  ]);
  if(bootstrapTimeout)window.clearTimeout(bootstrapTimeout);
  return true;
}
async function restoreDemoSession(){
  try{
    const session=JSON.parse(sessionStorage.getItem(KERNO_DEMO_SESSION_KEY)||"null");
    if(!session||!session.email)return false;
    const account=readDemoUsers().find(user=>user.email===session.email);
    if(!account){sessionStorage.removeItem(KERNO_DEMO_SESSION_KEY);return false;}
    const stored=ensureDemoAccountId(account);
    state.authenticated=true;state.authProvider="local";state.authIdentityProvider="local";
    state.authUser={id:stored.id,name:stored.name,email:stored.email};
    state.accountProfile=null;state.accountProfileUserId=null;
    try{await claimLegacyProjectsForUser(stored.id);}catch(_){}
    return true;
  }catch(_){return false;}
}
async function logoutDemoUser(){
  if(state.project)try{await saveProject(true);}catch(_){}
  if(state.authProvider==="supabase"){
    const client=getSupabaseClient();
    if(client){
      const {error}=await client.auth.signOut();
      if(error){notify("Gagal keluar",error.message||"Sesi Supabase belum dapat diakhiri.","error");return;}
    }
  }
  clearKernoAuthenticatedState({showWelcome:true});
  notify("Sesi berakhir","Kamu sudah keluar. Proyek lokal tetap tersimpan pada akun pemiliknya di perangkat ini.");
}
function formatHubBytes(value){
  const bytes=Math.max(0,Number(value)||0);
  if(bytes<1024)return bytes+" B";
  if(bytes<1024*1024)return (bytes/1024).toFixed(1)+" KB";
  return (bytes/(1024*1024)).toFixed(2)+" MB";
}
function relativeHubDate(timestamp){
  if(!timestamp)return "—";
  const elapsed=Math.max(0,Date.now()-Number(timestamp));
  if(elapsed<60000)return "Baru saja";
  if(elapsed<3600000)return Math.floor(elapsed/60000)+" menit lalu";
  if(elapsed<86400000)return Math.floor(elapsed/3600000)+" jam lalu";
  return new Date(timestamp).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});
}
function renderHubProjectCards(){
  const host=$("#hubProjectGrid"),empty=$("#hubProjectEmpty");if(!host||!empty)return;
  const query=String(state.hubQuery||"").trim().toLowerCase(),now=Date.now();
  let projects=(state.hubProjects||[]).filter(project=>{
    const name=String(project.name||"").toLowerCase(),updated=Number(project.updatedAt||project.createdAt||0);
    return String(project.ownerId||"")===currentOwnerId()&&(!query||name.includes(query))&&(state.hubStatus!=="recent"||now-updated<=30*86400000);
  });
  projects.sort((a,b)=>state.hubSort==="name"
    ?String(a.name||"").localeCompare(String(b.name||""),undefined,{sensitivity:"base"})
    :Number(b.updatedAt||b.createdAt||0)-Number(a.updatedAt||a.createdAt||0));
  host.replaceChildren();$("#hubProjectCount").textContent=String(projects.length);
  empty.classList.toggle("hidden",projects.length!==0);
  if(!projects.length){$("#hubProjectStatus").textContent=query?"No projects match this search.":"No projects in this view.";return;}
  $("#hubProjectStatus").textContent=projects.length+" project"+(projects.length===1?"":"s")+" stored locally for this account";
  projects.forEach(project=>{
    const files=project.files&&typeof project.files==="object"?Object.keys(project.files):[];
    const architecture=project.config&&project.config.architecture||"x86_64";
    const bootloader=project.config&&project.config.bootloader||"GRUB";
    const card=document.createElement("article");card.className="hub-project-card";
    const open=document.createElement("button");open.type="button";open.className="hub-project-open";open.dataset.projectId=String(project.id||"");
    open.setAttribute("aria-label","Buka proyek "+(project.name||"Tanpa nama")+" di Kerno");
    const top=document.createElement("div");top.className="hub-card-top";
    const glyph=document.createElement("span");glyph.className="hub-card-glyph";
    const brandImage=document.createElement("img");brandImage.src="./assets/kerno-mark.webp";brandImage.alt="";brandImage.width=128;brandImage.height=128;brandImage.loading="lazy";glyph.append(brandImage);top.append(glyph);
    const name=document.createElement("strong");name.className="hub-card-name";name.textContent=project.name||"Untitled project";
    const target=document.createElement("span");target.className="hub-card-target";target.textContent=String(architecture)+" · "+String(bootloader);
    const footer=document.createElement("div");footer.className="hub-card-footer";
    const fileCount=document.createElement("span");fileCount.textContent="▤ "+files.length+" files";
    const updated=document.createElement("span");updated.textContent=relativeHubDate(project.updatedAt||project.createdAt);footer.append(fileCount,updated);
    const action=document.createElement("span");action.className="hub-card-open";action.textContent="Open project →";
    footer.append(action);open.append(top,name,target,footer);
    const remove=document.createElement("button");remove.type="button";remove.className="hub-project-delete";remove.dataset.deleteProjectId=String(project.id||"");
    remove.setAttribute("aria-label","Hapus proyek "+(project.name||"Tanpa nama"));remove.title="Hapus proyek ini";remove.textContent="Hapus";
    card.append(open,remove);host.append(card);
  });
}
async function renderProjectHub(){
  if(!state.authenticated||!currentOwnerId())return;
  const ownerId=currentOwnerId(),renderVersion=state.hubRenderVersion=(state.hubRenderVersion||0)+1;
  const isCurrent=()=>state.authenticated&&currentOwnerId()===ownerId&&state.hubRenderVersion===renderVersion;
  const user=state.authUser||{id:ownerId,name:"Kerno User",email:""};
  $("#hubUserEmail").textContent=user.email||"Local account";
  $("#hubGreeting").textContent="Welcome, "+(user.name||"Developer");
  $("#hubAvatarInitial").textContent=String(user.name||"K").trim().charAt(0).toUpperCase();
  const avatar=state.accountProfile&&state.accountProfile.avatar_url;
  if(avatar&&String(avatar).startsWith("https://")){
    $("#hubAvatarInitial").style.backgroundImage='url("'+String(avatar).replace(/["\\\\]/g,"")+'")';
    $("#hubAvatarInitial").classList.add("has-avatar");
    $("#hubAvatarInitial").textContent="";
  }else{
    $("#hubAvatarInitial").style.backgroundImage="";
    $("#hubAvatarInitial").classList.remove("has-avatar");
  }
  try{
    state.hubProjects=await listOwnedProjects(ownerId);
    if(!isCurrent())return;
    const totalFiles=state.hubProjects.reduce((count,project)=>count+Object.keys(project.files||{}).length,0);
    const totalBytes=state.hubProjects.reduce((count,project)=>count+Object.entries(project.files||{}).reduce((sum,entry)=>sum+new Blob([entry[0],String(entry[1]||"")]).size,0),0);
    $("#hubUsageProjects").textContent=String(state.hubProjects.length);
    $("#hubUsageFiles").textContent=String(totalFiles);
    $("#hubUsageBytes").textContent=formatHubBytes(totalBytes);
    const latest=state.hubProjects.reduce((max,project)=>Math.max(max,Number(project.updatedAt||project.createdAt||0)),0);
    $("#hubUsageLastActivity").textContent=relativeHubDate(latest);
    $("#hubProjectGrid").classList.toggle("is-list",state.hubView==="list");
    renderHubProjectCards();
    try{
      if(navigator.storage&&navigator.storage.estimate){
        const estimate=await navigator.storage.estimate();
        if(!isCurrent())return;
        if(estimate&&Number.isFinite(estimate.usage))$("#hubProjectStatus").textContent+=" · This browser "+formatHubBytes(estimate.usage)+" used";
      }
    }catch(_){}
  }catch(error){
    if(!isCurrent())return;
    state.hubProjects=[];renderHubProjectCards();
    $("#hubProjectStatus").textContent="Browser project database is unavailable.";
    notify("Project Hub tidak dapat dimuat",error.message||"IndexedDB tidak tersedia.","error");
  }
}
function showDesktopInstallPrompt(project){
  if(!project){notify("Project tidak tersedia","Pilih atau buat proyek terlebih dahulu.","error");show("hub");return;}
  state.pendingDesktopProjectId=project.id;
  $("#desktopInstallProjectName").textContent=project.name||"Untitled project";
  const config=project.config||{};
  $("#desktopInstallTarget").textContent=String(config.architecture||"Target belum ditentukan").toUpperCase();
  $("#desktopInstallBoot").textContent=String(config.bootloader||"Belum ditentukan").toUpperCase();
  const overlay=$("#desktopInstallOverlay");overlay.classList.remove("hidden");overlay.setAttribute("aria-hidden","false");
  document.body.classList.add("desktop-dialog-open");
  requestAnimationFrame(()=>$("#desktopInstallLaunchButton").focus({preventScroll:true}));
}
function closeDesktopInstallPrompt(){
  const overlay=$("#desktopInstallOverlay");if(!overlay)return;
  overlay.classList.add("hidden");overlay.setAttribute("aria-hidden","true");document.body.classList.remove("desktop-dialog-open");
}
async function deleteLocalProject(id){
  const ownerId=currentOwnerId();
  if(!ownerId){notify("Masuk ke akun untuk menghapus proyek.");return;}
  try{
    const project=await get("projects",id);
    if(!project||String(project.ownerId||"")!==ownerId){notify("Proyek tidak ditemukan","Proyek ini bukan milik akun aktif.","error");await renderProjectHub();return;}
    if(state.settings.confirmDestructive&&!await confirmInApp("Proyek "+String(project.name||"Untitled project")+" dan seluruh source code-nya akan dihapus permanen dari IndexedDB perangkat ini. Aksi ini tidak dapat dibatalkan.","Hapus proyek lokal?"))return;
    await dbReq("projects","readwrite",store=>store.delete(id));
    if(state.project&&state.project.id===id){state.project=null;state.activeFile=null;state.tabs=[];}
    await refreshRecent();await renderProjectHub();
    notify("Proyek dihapus",project.name+" telah dihapus dari perangkat ini.");
  }catch(error){notify("Gagal menghapus proyek",error.message||"Penyimpanan lokal tidak tersedia.","error");}
}
function setHubView(mode){
  state.hubView=mode==="list"?"list":"grid";
  $("#hubGridViewButton").classList.toggle("active",state.hubView==="grid");
  $("#hubListViewButton").classList.toggle("active",state.hubView==="list");
  $("#hubGridViewButton").setAttribute("aria-pressed",String(state.hubView==="grid"));
  $("#hubListViewButton").setAttribute("aria-pressed",String(state.hubView==="list"));
  $("#hubProjectGrid").classList.toggle("is-list",state.hubView==="list");
}
function bindHybridEvents(){
  $("#hubIntroButton").onclick=()=>show("welcome");
  $("#hubProjectsButton").onclick=()=>$("#hubScreen").scrollTo({top:0,behavior:"smooth"});
  $("#hubAcademyButton").onclick=()=>openTutorialAtStage(0);
  $("#hubToolchainButton").onclick=()=>openTutorialAtStage(6);
  $("#hubSettingsButton").onclick=()=>{state.category="general";openSettings("hub");};
  $("#hubAccountButton").onclick=()=>openAccountSettings("hub");
  $("#hubRailAccountButton").onclick=()=>openAccountSettings("hub");
  $("#hubContinueAcademyButton").onclick=()=>openTutorialAtStage(0);
  $$(".hub-workflow-step").forEach(button=>button.addEventListener("click",()=>openTutorialAtStage(button.dataset.guideStage)));
  $("#hubLogoutButton").onclick=logoutDemoUser;$("#hubTopLogoutButton").onclick=logoutDemoUser;
  $("#hubRefreshButton").onclick=renderProjectHub;$("#hubNewProjectButton").onclick=()=>openNewProjectWizard("hub");
  $("#hubEmptyCreateButton").onclick=()=>openNewProjectWizard("hub");
  $("#hubImportProjectButton").onclick=()=>$("#loadProjectInput").click();$("#hubEmptyImportButton").onclick=()=>$("#loadProjectInput").click();
  $("#hubDesktopInfoButton").onclick=openTutorial;
  $("#hubSearchInput").addEventListener("input",event=>{state.hubQuery=event.target.value||"";renderHubProjectCards();});
  $("#hubStatusFilter").onchange=event=>{state.hubStatus=event.target.value;renderHubProjectCards();};
  $("#hubSortSelect").onchange=event=>{state.hubSort=event.target.value;renderHubProjectCards();};
  $("#hubGridViewButton").onclick=()=>setHubView("grid");$("#hubListViewButton").onclick=()=>setHubView("list");
  $("#hubProjectGrid").addEventListener("click",event=>{
    const remove=event.target.closest("[data-delete-project-id]");
    if(remove){event.preventDefault();event.stopPropagation();deleteLocalProject(remove.dataset.deleteProjectId);return;}
    const open=event.target.closest("[data-project-id]");
    if(open&&open.dataset.projectId)loadProject(open.dataset.projectId);
  });
  $("#desktopInstallCloseButton").onclick=()=>{closeDesktopInstallPrompt();show("hub");};
  $("#desktopInstallLaterButton").onclick=()=>{closeDesktopInstallPrompt();show("hub");};
  $("#desktopInstallOverlay").addEventListener("click",event=>{if(event.target.id==="desktopInstallOverlay"){closeDesktopInstallPrompt();show("hub");}});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!$("#desktopInstallOverlay").classList.contains("hidden")){closeDesktopInstallPrompt();show("hub");}});
  $("#welcomeNewProject").onclick=startNewProjectFromIntro;$("#heroStartButton").onclick=()=>enterProjectHub("login");
  $("#welcomeLoadProject").onclick=()=>state.authenticated?$("#loadProjectInput").click():showAuthScreen("login");$("#welcomeLoadFolder").onclick=()=>state.authenticated?$("#projectFolderInput").click():showAuthScreen("login");
  $("#welcomeConfigure").onclick=()=>state.authenticated?openSettings("hub"):showAuthScreen("login");$("#welcomeSettingsButton").onclick=()=>enterProjectHub("signup");
  $("#backFromTutorial").onclick=()=>show(state.tutorialReturnScreen||"welcome");
}

function plainCursor(){const el=$("#plainEditor"),lines=el.value.slice(0,el.selectionStart).split("\n");$("#cursorPosition").textContent="Ln "+lines.length+", Col "+(lines[lines.length-1].length+1);}
async function exportAllProjects(){const projects=await listOwnedProjects();if(!projects.length){notify("No projects to export");return;}if(!window.JSZip){notify("ZIP library unavailable");return;}const z=new JSZip();projects.forEach(p=>{const d=z.folder(safeName(p.name)+"-"+p.id.slice(0,6));Object.entries(p.files||{}).forEach(([path,text])=>d.file(path,text));d.file("KernoProject.json",JSON.stringify({format:"kerno-project",version:2,name:p.name,config:p.config,machines:p.machines||[],activeMachineId:p.activeMachineId||null,files:p.files||{}},null,2));});download(await z.generateAsync({type:"blob"}),"kerno-workspaces-backup.zip");}
async function clearProjects(){if(!currentOwnerId()){notify("Masuk ke akun untuk menghapus proyek.");return;}if(state.settings.confirmDestructive&&!await confirmInApp("Ini menghapus permanen proyek milik akun aktif dari browser ini. Akun lain tidak terpengaruh.","Hapus semua proyek lokal akun ini?"))return;const count=await deleteOwnedProjects();state.project=null;state.hubProjects=[];state.recent=[];renderRecent();if(state.authenticated){show("hub");await renderProjectHub();}notify("Local project storage cleared",count+" project(s) deleted from this device.");}
async function renderStorage(){if($("#storedProjectCount"))$("#storedProjectCount").textContent=(await listOwnedProjects()).length;if($("#browserStorageEstimate")){if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();$("#browserStorageEstimate").textContent=formatBytes(e.usage||0)+" / "+formatBytes(e.quota||0);}else $("#browserStorageEstimate").textContent="Unavailable";}}
async function boot(){
  // Auth must remain usable even if an optional workspace widget has a bug.
  try{bindCoreAuthEvents();}catch(error){console.error("Kerno core Auth binding failed:",error);setAuthFeedback("Kontrol akun belum siap. Muat ulang halaman atau periksa koneksi frontend.",true);}
  try{bindEvents();}catch(error){console.error("Kerno workspace event binding failed:",error);notify("Sebagian kontrol workspace belum siap",error&&error.message||"Periksa ulang halaman.","error");}
  setupLandingNavigation();
  try{database=await dbOpen();}catch(error){notify("IndexedDB unavailable",error.message);}
  await loadSettings();await loadTutorialProgress();
  let supabaseConfigured=false;
  try{supabaseConfigured=await initSupabaseAuth();}catch(error){console.error("Kerno Supabase startup failed:",error);setAuthFeedback(kernoAuthErrorMessage(error),true);}
  if(!supabaseConfigured)await restoreDemoSession();
  try{applyStartup();}catch(error){console.error("Kerno appearance startup failed:",error);}
  try{consumeHostedOAuthHandoff();}catch(error){console.error("Kerno Auth handoff failed:",error);}
  refreshRecent();setupLandingReveal();
}
boot();
})();