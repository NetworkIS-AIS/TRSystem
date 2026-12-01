/* =====================================================================
   0. CONFIG & STATE
   ===================================================================== */
const API_URL = "https://script.google.com/macros/s/AKfycbyZG546py63Lh-jdIsvi0pjUnjWuIFTdeh2AFNSmvyhyYBx2M9iH0itIt7i_gPcgPbV/exec";
const SESSION_KEY = "ais_repair_session_v1";

const DEFAULT_PRIMARY_COLOR = "#3A57E8";
const DEFAULT_FONT_FAMILY = "IBM Plex Sans Thai";
const COLOR_STORAGE_KEY = "ais_repair_primary_color_v1";
const FONT_STORAGE_KEY = "ais_repair_font_family_v1";

const THEME_PALETTES = {
  "#3A57E8": {
    name: "Royal Blue",
    primary: "#3A57E8",
    hover: "#2A45D0",
    soft: "rgba(58, 87, 232, 0.12)",
    shadow: "0 4px 14px rgba(58, 87, 232, 0.34)",
    hero: "linear-gradient(110deg, #1E2E8A 0%, #3A57E8 52%, #08B1BA 100%)"
  },
  "#59B800": {
    name: "AIS Green",
    primary: "#59B800",
    hover: "#439300",
    soft: "rgba(89, 184, 0, 0.14)",
    shadow: "0 4px 14px rgba(89, 184, 0, 0.34)",
    hero: "linear-gradient(110deg, #1B4D18 0%, #439300 50%, #59B800 100%)"
  },
  "#0D9488": {
    name: "Teal",
    primary: "#0D9488",
    hover: "#0F766E",
    soft: "rgba(13, 148, 136, 0.13)",
    shadow: "0 4px 14px rgba(13, 148, 136, 0.32)",
    hero: "linear-gradient(110deg, #115E59 0%, #0D9488 55%, #06B6D4 100%)"
  },
  "#7C3AED": {
    name: "Violet",
    primary: "#7C3AED",
    hover: "#6D28D9",
    soft: "rgba(124, 58, 237, 0.13)",
    shadow: "0 4px 14px rgba(124, 58, 237, 0.32)",
    hero: "linear-gradient(110deg, #4C1D95 0%, #7C3AED 55%, #A855F7 100%)"
  }
};

let CURRENT_PRIMARY_COLOR = DEFAULT_PRIMARY_COLOR;
let CURRENT_FONT_FAMILY = DEFAULT_FONT_FAMILY;

let CURRENT_USER = null;
let MASTER_DATA = {
  assets: [],
  repairs: [],
  vendors: [],
  locations: [],
  users: [],
  transfers: []
};
let statusChartInstance = null;
let monthlyRepairChartInstance = null;
let isSyncing = false;
let assetDataTable = null;
let dashboardDataTable = null;
let transferHistoryDataTable = null;

/* =====================================================================
   1. INITIALIZATION & THEME / CUSTOMIZER
   ===================================================================== */
function getPaletteForColor(hex) {
  const normalized = String(hex || "").trim().toUpperCase();
  const matchedKey = Object.keys(THEME_PALETTES).find(k => k.toUpperCase() === normalized);
  if (matchedKey) return THEME_PALETTES[matchedKey];
  return THEME_PALETTES[DEFAULT_PRIMARY_COLOR];
}

function applyPrimaryColor(hex, save = true) {
  const palette = getPaletteForColor(hex);
  CURRENT_PRIMARY_COLOR = palette.primary;

  const root = document.documentElement;
  root.style.setProperty("--hope-primary", palette.primary);
  root.style.setProperty("--hope-primary-hover", palette.hover);
  root.style.setProperty("--hope-primary-soft", palette.soft);
  root.style.setProperty("--hope-primary-shadow", palette.shadow);
  root.style.setProperty("--hope-hero-gradient", palette.hero);

  if (save) {
    try { localStorage.setItem(COLOR_STORAGE_KEY, CURRENT_PRIMARY_COLOR); } catch (e) {}
  }

  document.querySelectorAll(".color-swatch-btn").forEach(btn => {
    const isActive = (btn.getAttribute("data-color") || "").toUpperCase() === CURRENT_PRIMARY_COLOR.toUpperCase();
    btn.classList.toggle("active", isActive);
  });

  applyChartThemeColors();
  if (document.getElementById("sec-dashboard")?.classList.contains("active")) {
    updateDashboard();
  }
}

function applyFontFamily(fontName, save = true) {
  const allowed = ["IBM Plex Sans Thai", "Sarabun", "Prompt", "Kanit", "Noto Sans Thai", "Inter"];
  const chosen = allowed.includes(fontName) ? fontName : DEFAULT_FONT_FAMILY;
  CURRENT_FONT_FAMILY = chosen;

  const stack = `'${chosen}', 'IBM Plex Sans Thai', 'Inter', sans-serif`;
  document.documentElement.style.setProperty("--app-font", stack);
  document.body.style.fontFamily = stack;

  if (save) {
    try { localStorage.setItem(FONT_STORAGE_KEY, CURRENT_FONT_FAMILY); } catch (e) {}
  }

  document.querySelectorAll(".font-option-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-font") === CURRENT_FONT_FAMILY);
  });

  applyChartThemeColors();
  if (document.getElementById("sec-dashboard")?.classList.contains("active")) {
    updateDashboard();
  }
}

function loadSavedAppearance() {
  try {
    const savedColor = localStorage.getItem(COLOR_STORAGE_KEY);
    if (savedColor) CURRENT_PRIMARY_COLOR = getPaletteForColor(savedColor).primary;
  } catch (e) {}

  try {
    const savedFont = localStorage.getItem(FONT_STORAGE_KEY);
    if (savedFont) CURRENT_FONT_FAMILY = savedFont;
  } catch (e) {}

  applyPrimaryColor(CURRENT_PRIMARY_COLOR, false);
  applyFontFamily(CURRENT_FONT_FAMILY, false);
}

function toggleCustomizerPanel(event) {
  if (event) event.stopPropagation();
  const panel = document.getElementById("customizer-panel");
  const btn = document.getElementById("btn-customizer");
  if (!panel) return;
  const willOpen = !panel.classList.contains("open");
  panel.classList.toggle("open", willOpen);
  if (btn) btn.classList.toggle("active-btn", willOpen);
}

function resetAppearanceSettings() {
  applyPrimaryColor(DEFAULT_PRIMARY_COLOR, true);
  applyFontFamily(DEFAULT_FONT_FAMILY, true);
  showToast("รีเซ็ตธีมสีและฟอนต์เป็นค่าเริ่มต้นแล้ว", "success");
}

document.addEventListener("click", (e) => {
  const panel = document.getElementById("customizer-panel");
  const btn = document.getElementById("btn-customizer");
  if (panel && panel.classList.contains("open")) {
    if (!panel.contains(e.target) && (!btn || !btn.contains(e.target))) {
      panel.classList.remove("open");
      if (btn) btn.classList.remove("active-btn");
    }
  }
});

document.addEventListener("DOMContentLoaded", () => {
  loadSavedAppearance();
  initTheme();
  initSidebarResponsive();
  initPasswordToggle();
  initRememberedLogin();
  initRepairFormValidation();
  initRemarkAccessoryPresets();
  setTodayDate();
  checkSavedSession();
  updateApiStatusIndicator(false);
});

function initTheme() {
  const saved = localStorage.getItem("ais_theme") || "light";
  setTheme(saved, false);
}

function setTheme(theme, save = true) {
  document.documentElement.setAttribute("data-theme", theme);
  if (save) localStorage.setItem("ais_theme", theme);
  const icon = document.getElementById("theme-icon");
  if (icon) {
    icon.className = theme === "dark" ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
  }
  applyChartThemeColors();
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  setTheme(current === "dark" ? "light" : "dark", true);
}

function applyChartThemeColors() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const legendColor = isDark ? "#E2E8F0" : "#232D42";
  const borderColor = isDark ? "#222738" : "#FFFFFF";
  const fontFamily = `'${CURRENT_FONT_FAMILY}', 'Inter', sans-serif`;

  if (statusChartInstance) {
    if (statusChartInstance.options?.plugins?.legend?.labels) {
      statusChartInstance.options.plugins.legend.labels.color = legendColor;
      statusChartInstance.options.plugins.legend.labels.font = { family: fontFamily, size: 12 };
    }
    if (statusChartInstance.data?.datasets?.[0]) {
      statusChartInstance.data.datasets[0].borderColor = borderColor;
    }
    statusChartInstance.update();
  }
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

/* =====================================================================
   2. AUTHENTICATION & SESSION
   ===================================================================== */
const REMEMBER_LOGIN_KEY = "ais_repair_remember_login_v1";

function initPasswordToggle() {
  const btn = document.getElementById("toggle-password-btn");
  const input = document.getElementById("login-password");
  if (!btn || !input) return;

  btn.addEventListener("click", () => {
    const isPassword = input.getAttribute("type") === "password";
    input.setAttribute("type", isPassword ? "text" : "password");
    btn.innerHTML = isPassword ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
    btn.setAttribute("aria-label", isPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน");
  });
}

function initRememberedLogin() {
  const usernameInput = document.getElementById("login-username");
  const passwordInput = document.getElementById("login-password");
  const rememberCheckbox = document.getElementById("remember-login-check");
  if (!usernameInput || !passwordInput || !rememberCheckbox) return;

  try {
    const raw = localStorage.getItem(REMEMBER_LOGIN_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && saved.remember) {
        usernameInput.value = saved.username || "";
        passwordInput.value = saved.password || "";
        rememberCheckbox.checked = true;
      }
    }
  } catch (e) {}

  const syncRememberStorage = () => {
    try {
      if (rememberCheckbox.checked) {
        localStorage.setItem(REMEMBER_LOGIN_KEY, JSON.stringify({
          remember: true,
          username: usernameInput.value.trim(),
          password: passwordInput.value
        }));
      } else {
        localStorage.removeItem(REMEMBER_LOGIN_KEY);
      }
    } catch (e) {}
  };

  rememberCheckbox.addEventListener("change", syncRememberStorage);
  usernameInput.addEventListener("input", () => { if (rememberCheckbox.checked) syncRememberStorage(); });
  passwordInput.addEventListener("input", () => { if (rememberCheckbox.checked) syncRememberStorage(); });
}

function handleForgotPassword() {
  Swal.fire({
    icon: "info",
    title: "ลืมรหัสผ่าน?",
    html: "กรุณาติดต่อผู้ดูแลระบบ <b>BBFMN Portal V.1.0</b> หรือแจ้งผ่านฝ่าย IT / คลังพัสดุ เพื่อรีเซ็ตรหัสผ่านและตรวจสอบสิทธิ์ผู้ใช้งาน",
    confirmButtonText: "รับทราบ",
    confirmButtonColor: CURRENT_PRIMARY_COLOR
  });
}

function checkSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    const session = JSON.parse(raw);
    if (session && session.username) {
      CURRENT_USER = session;
      enterApp(false);
    }
  } catch (e) {
    localStorage.removeItem(SESSION_KEY);
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const u = document.getElementById("login-username").value.trim();
  const p = document.getElementById("login-password").value.trim();
  const rememberCheckbox = document.getElementById("remember-login-check");
  const btn = document.getElementById("btn-login");

  if (!u || !p) {
    showToast("กรุณากรอก Username และ Password", "warning");
    return;
  }

  try {
    if (rememberCheckbox) {
      if (rememberCheckbox.checked) {
        localStorage.setItem(REMEMBER_LOGIN_KEY, JSON.stringify({
          remember: true,
          username: u,
          password: p
        }));
      } else {
        localStorage.removeItem(REMEMBER_LOGIN_KEY);
      }
    }
  } catch (err) {}

  btn.disabled = true;
  btn.innerHTML = '<i class="bi bi-hourglass-split"></i> กำลังตรวจสอบ...';

  try {
    const res = await callApi("login", { username: u, password: p });
    if (res.success && res.user) {
      CURRENT_USER = res.user;
      localStorage.setItem(SESSION_KEY, JSON.stringify(CURRENT_USER));
      enterApp(true);
    } else {
      showToast(res.message || "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง", "error");
    }
  } catch (err) {
    showToast("เกิดข้อผิดพลาดในการเชื่อมต่อระบบ: " + err.message, "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-box-arrow-in-right"></i> เข้าสู่ระบบ';
  }
}

function enterApp(showWelcomeToast = true) {
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("app-container").style.display = "flex";
  document.getElementById("display-username").innerText = CURRENT_USER.full_name || CURRENT_USER.username;

  if (showWelcomeToast) {
    showToast(`ยินดีต้อนรับ ${CURRENT_USER.full_name || CURRENT_USER.username}`, "success");
  }
  syncData(true);
}

function logout() {
  Swal.fire({
    title: "ออกจากระบบ?",
    text: "คุณต้องการออกจากระบบ BBFMN Portal V.1.0 หรือไม่",
    icon: "question",
    showCancelButton: true,
    confirmButtonColor: CURRENT_PRIMARY_COLOR,
    cancelButtonColor: "#64748B",
    confirmButtonText: "ออกจากระบบ",
    cancelButtonText: "ยกเลิก"
  }).then((result) => {
    if (result.isConfirmed) {
      localStorage.removeItem(SESSION_KEY);
      CURRENT_USER = null;
      document.getElementById("app-container").style.display = "none";
      document.getElementById("login-screen").style.display = "flex";
      const remRaw = localStorage.getItem(REMEMBER_LOGIN_KEY);
      let isRem = false;
      try { isRem = !!(remRaw && JSON.parse(remRaw).remember); } catch (e) {}
      if (!isRem) {
        document.getElementById("login-password").value = "";
      }
    }
  });
}

/* =====================================================================
   3. NAVIGATION, SIDEBAR RESPONSIVE & API SYNC
   ===================================================================== */
function isMobileViewport() {
  return window.innerWidth < 768;
}

function initSidebarResponsive() {
  const appContainer = document.getElementById("app-container");
  const backdrop = document.getElementById("sidebar-backdrop");

  const savedCollapsed = localStorage.getItem("ais_sidebar_collapsed") === "true";
  if (savedCollapsed && !isMobileViewport()) {
    appContainer.classList.add("sidebar-collapsed");
  }

  document.querySelectorAll("[data-tooltip]").forEach(el => {
    const updatePos = () => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--tooltip-top", `${rect.top + rect.height / 2}px`);
    };
    el.addEventListener("mouseenter", updatePos);
    el.addEventListener("focus", updatePos);
  });

  if (backdrop) {
    backdrop.addEventListener("click", closeMobileSidebar);
  }

  window.addEventListener("resize", () => {
    if (!isMobileViewport()) {
      closeMobileSidebar();
      if (localStorage.getItem("ais_sidebar_collapsed") === "true") {
        appContainer.classList.add("sidebar-collapsed");
      }
    } else {
      appContainer.classList.remove("sidebar-collapsed");
    }
  });
}

function toggleSidebar() {
  const appContainer = document.getElementById("app-container");
  const backdrop = document.getElementById("sidebar-backdrop");

  if (isMobileViewport()) {
    const isOpen = appContainer.classList.toggle("mobile-sidebar-open");
    if (backdrop) backdrop.classList.toggle("show", isOpen);
  } else {
    const isCollapsed = appContainer.classList.toggle("sidebar-collapsed");
    localStorage.setItem("ais_sidebar_collapsed", isCollapsed);
  }
}

function closeMobileSidebar() {
  const appContainer = document.getElementById("app-container");
  const backdrop = document.getElementById("sidebar-backdrop");
  if (appContainer) appContainer.classList.remove("mobile-sidebar-open");
  if (backdrop) backdrop.classList.remove("show");
}

const PAGE_META = {
  "dashboard": {
    title: "Dashboard ภาพรวม",
    subtitle: "สรุปสถานะการส่งซ่อมครุภัณฑ์และรายการอัปเดตล่าสุด",
    icon: "bi-speedometer2"
  },
  "create-repair": {
    title: "สร้างใบส่งซ่อม",
    subtitle: "บันทึกข้อมูลผู้ส่ง ครุภัณฑ์ และศูนย์ซ่อมเพื่อออกเลขที่เอกสาร",
    icon: "bi-file-earmark-plus"
  },
  "repair-list": {
    title: "รายการส่งซ่อม & ติดตามสถานะ",
    subtitle: "ค้นหา ตรวจสอบสถานะ อัปเดตการรับคืน/ตัดจำหน่าย และพิมพ์เอกสาร",
    icon: "bi-list-check"
  },
  "asset-list": {
    title: "ทะเบียนครุภัณฑ์",
    subtitle: "ค้นหาและตรวจสอบข้อมูลครุภัณฑ์ทั้งหมดในระบบ",
    icon: "bi-pc-display"
  },
  "change-holder": {
    title: "เปลี่ยนผู้ถือครองครุภัณฑ์",
    subtitle: "โอนย้ายผู้ถือครองครุภัณฑ์และดูประวัติการเปลี่ยนผู้ถือครอง",
    icon: "bi-person-check"
  },
  "master-data": {
    title: "ตั้งค่าข้อมูลหลัก",
    subtitle: "จัดการข้อมูลผู้ใช้งาน สถานที่/ศูนย์ซ่อม และผู้รับจ้าง/ซัพพลายเออร์",
    icon: "bi-database-gear"
  }
};

function navigateTo(pageId, navElement = null) {
  document.querySelectorAll(".page-section").forEach(sec => sec.classList.remove("active"));
  const target = document.getElementById("sec-" + pageId);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
  if (navElement) {
    navElement.classList.add("active");
  } else {
    const matched = document.querySelector(`.nav-item[data-page="${pageId}"]`);
    if (matched) matched.classList.add("active");
  }

  const meta = PAGE_META[pageId] || PAGE_META["dashboard"];
  const titleEl = document.getElementById("page-title");
  const subEl = document.getElementById("hero-subtitle");
  const iconEl = document.getElementById("top-nav-page-icon");
  if (titleEl) titleEl.innerText = meta.title;
  if (subEl) subEl.innerText = meta.subtitle;
  if (iconEl) iconEl.className = `bi ${meta.icon}`;

  if (pageId === "dashboard") updateDashboard();
  if (pageId === "create-repair") generateNextDocNo();
  if (pageId === "repair-list") renderRepairTable();
  if (pageId === "asset-list") renderAssetTable();
  if (pageId === "change-holder") {
    populateHolderDropdowns();
    renderTransferHistoryTable();
  }
  if (pageId === "master-data") renderMasterLists();

  if (isMobileViewport()) {
    closeMobileSidebar();
  }
}

function updateApiStatusIndicator(isConnected) {
  const box = document.getElementById("api-status-indicator");
  const label = document.getElementById("api-status-label");
  if (!box || !label) return;

  box.classList.remove("connected", "disconnected");
  if (isConnected) {
    box.classList.add("connected");
    label.textContent = "API เชื่อมต่อแล้ว";
    box.setAttribute("data-tooltip", "API เชื่อมต่อแล้ว (คลิกเพื่อซิงค์)");
  } else {
    box.classList.add("disconnected");
    label.textContent = "API ไม่เชื่อมต่อ";
    box.setAttribute("data-tooltip", "API ไม่เชื่อมต่อ (คลิกเพื่อลองใหม่)");
  }
}

async function syncData(showToastAfter = false) {
  if (isSyncing) return;
  isSyncing = true;
  const icon = document.getElementById("sync-icon");
  if (icon) icon.classList.add("spin-anim");

  try {
    const res = await callApi("getInitialData");
    if (res.success && res.data) {
      MASTER_DATA = {
        assets: res.data.assets || [],
        repairs: res.data.repairs || [],
        vendors: res.data.vendors || [],
        locations: res.data.locations || [],
        users: res.data.users || [],
        transfers: res.data.transfers || []
      };
      updateApiStatusIndicator(true);
      populateDropdowns();
      updateDashboard();
      renderRepairTable();
      renderAssetTable();
      renderTransferHistoryTable();
      renderMasterLists();
      generateNextDocNo();
      if (showToastAfter) showToast("ซิงค์ข้อมูลล่าสุดเรียบร้อยแล้ว", "success");
    } else {
      updateApiStatusIndicator(false);
      showToast(res.message || "ไม่สามารถดึงข้อมูลได้", "error");
    }
  } catch (err) {
    updateApiStatusIndicator(false);
    showToast("เชื่อมต่อ API ไม่สำเร็จ: " + err.message, "error");
  } finally {
    isSyncing = false;
    if (icon) icon.classList.remove("spin-anim");
  }
}

async function callApi(action, payload = {}) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, payload })
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return await response.json();
}

/* =====================================================================
   4. DASHBOARD & CHARTS
   ===================================================================== */
function parseRepairYearMonth(dateStr) {
  if (!dateStr) return null;
  const s = String(dateStr).trim();
  let m = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
  if (m) {
    let y = parseInt(m[1], 10);
    if (y > 2400) y -= 543;
    return { year: y, month: parseInt(m[2], 10) };
  }
  m = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
  if (m) {
    let y = parseInt(m[3], 10);
    if (y > 2400) y -= 543;
    return { year: y, month: parseInt(m[2], 10) };
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    let y = d.getFullYear();
    if (y > 2400) y -= 543;
    return { year: y, month: d.getMonth() + 1 };
  }
  return null;
}

const doughnutOutsidePercentPlugin = {
  id: 'doughnutOutsidePercentPlugin',
  afterDatasetsDraw(chart) {
    if (chart.config.type !== 'doughnut') return;
    const { ctx } = chart;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const dataset = chart.data.datasets[0];
    if (!dataset || !Array.isArray(dataset.data)) return;

    const total = dataset.data.reduce((sum, val) => sum + (Number(val) || 0), 0);
    if (!total) return;

    const meta = chart.getDatasetMeta(0);
    if (!meta || !Array.isArray(meta.data) || meta.data.length === 0) return;

    ctx.save();
    ctx.font = `700 12px '${CURRENT_FONT_FAMILY}', 'Inter', sans-serif`;

    meta.data.forEach((arc, idx) => {
      const val = Number(dataset.data[idx]) || 0;
      if (val <= 0 || typeof arc.getProps !== 'function') return;

      const props = arc.getProps(['x', 'y', 'startAngle', 'endAngle', 'outerRadius'], true);
      const angle = (props.startAngle + props.endAngle) / 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      const edgeX = props.x + cos * props.outerRadius;
      const edgeY = props.y + sin * props.outerRadius;
      const elbowX = props.x + cos * (props.outerRadius + 10);
      const elbowY = props.y + sin * (props.outerRadius + 10);
      const isRight = cos >= 0;
      const textX = elbowX + (isRight ? 8 : -8);

      const pct = ((val / total) * 100).toFixed(1).replace(/\.0$/, '');
      const lineColor = isDark ? '#94A3B8' : '#64748B';
      const textColor = isDark ? '#F1F5F9' : '#1E293B';

      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(edgeX, edgeY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(textX, elbowY);
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.textAlign = isRight ? 'left' : 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${pct}%`, textX + (isRight ? 4 : -4), elbowY);
    });

    ctx.restore();
  }
};

const barTopValuePlugin = {
  id: 'barTopValuePlugin',
  afterDatasetsDraw(chart) {
    if (chart.config.type !== 'bar') return;
    const { ctx } = chart;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const dataset = chart.data.datasets[0];
    if (!dataset || !Array.isArray(dataset.data)) return;

    const meta = chart.getDatasetMeta(0);
    if (!meta || !Array.isArray(meta.data)) return;

    ctx.save();
    ctx.font = `700 11.5px '${CURRENT_FONT_FAMILY}', 'Inter', sans-serif`;
    ctx.fillStyle = isDark ? '#E2E8F0' : '#1E293B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    meta.data.forEach((bar, idx) => {
      const val = Number(dataset.data[idx]) || 0;
      if (val <= 0) return;
      ctx.fillText(String(val), bar.x, bar.y - 4);
    });

    ctx.restore();
  }
};

function updateDashboard() {
  const repairs = Array.isArray(MASTER_DATA.repairs) ? MASTER_DATA.repairs : [];
  const total = repairs.length;
  const pending = repairs.filter(r => String(r.status || '').trim() === 'รอส่งศูนย์ซ่อม').length;
  const repairing = repairs.filter(r => ['กำลังซ่อม', 'กำลังส่งซ่อม', 'ส่งซ่อม'].includes(String(r.status || '').trim())).length;
  const returned = repairs.filter(r => String(r.status || '').trim() === 'ได้รับคืนแล้ว').length;
  const scrapped = repairs.filter(r => String(r.status || '').trim() === 'ตัดจำหน่าย').length;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.innerText = val;
  };
  setText('kpi-total', total);
  setText('kpi-pending', pending);
  setText('kpi-repairing', repairing);
  setText('kpi-returned', returned);
  setText('kpi-scrapped', scrapped);

  try {
    if (dashboardDataTable) { dashboardDataTable.destroy(); dashboardDataTable = null; }
    const dashTbody = document.getElementById('dashboard-recent-table');
    if (dashTbody) {
      const recentList = repairs.slice(0, 10);
      if (recentList.length === 0) {
        dashTbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">ยังไม่มีรายการส่งซ่อมล่าสุด</td></tr>`;
      } else {
        dashTbody.innerHTML = recentList.map(r => {
          const stMeta = getStatusStyleMeta(r.status);
          return `
          <tr class="${stMeta.rowClass}">
            <td><strong class="${stMeta.fontClass}">${r.doc_no}</strong></td>
            <td>${r.repair_date}</td>
            <td>${r.asset_id}</td>
            <td>${r.asset_detail}</td>
            <td>${getStatusBadge(r.status)}</td>
          </tr>
        `;
        }).join('');
        if (window.DataTable && document.getElementById('dashboard-recent-datatable')) {
          dashboardDataTable = new DataTable('#dashboard-recent-datatable', {
            responsive: {
              details: {
                display: DataTable.Responsive.display.modal({
                  header: function(row) {
                    const data = row.data();
                    return 'รายละเอียดรายการส่งซ่อม ' + $('<div>').html(data[0]).text().trim();
                  }
                }),
                renderer: DataTable.Responsive.renderer.tableAll({
                  tableClass: 'table is-fullwidth is-striped'
                })
              }
            },
            paging: false,
            searching: false,
            info: false,
            ordering: false,
            autoWidth: false
          });
        }
      }
    }
  } catch (tblErr) {
    console.error('dashboard table error:', tblErr);
  }

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  try {
    const statusCanvas = document.getElementById('statusChart');
    if (statusCanvas && typeof Chart !== 'undefined') {
      const wrap = statusCanvas.parentElement;
      if (wrap) {
        wrap.style.minHeight = '250px';
        wrap.style.height = '250px';
        wrap.style.width = '100%';
        wrap.style.maxWidth = '100%';
      }
      const ctx = statusCanvas.getContext('2d');
      if (statusChartInstance) statusChartInstance.destroy();
      statusChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['รอส่งศูนย์ซ่อม', 'กำลังซ่อม', 'ได้รับคืนแล้ว', 'ตัดจำหน่าย'],
          datasets: [{
            data: [pending, repairing, returned, scrapped],
            backgroundColor: ['#EAB308', '#F16A1B', '#1AA053', '#C03221'],
            borderColor: isDark ? '#222738' : '#FFFFFF',
            borderWidth: 2,
            radius: '96%'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '58%',
          layout: {
            padding: { top: 14, right: 24, bottom: 14, left: 42 }
          },
          plugins: {
            legend: {
              position: 'right',
              align: 'center',
              maxWidth: 180,
              labels: {
                boxWidth: 12,
                boxHeight: 12,
                padding: 12,
                color: isDark ? '#E2E8F0' : '#232D42',
                font: {
                  family: `'${CURRENT_FONT_FAMILY}', 'Inter', sans-serif`,
                  size: 12
                }
              }
            }
          }
        },
        plugins: [doughnutOutsidePercentPlugin]
      });
      applyChartThemeColors();
    }
  } catch (pieErr) {
    console.error('statusChart error:', pieErr);
  }

  try {
    renderMonthlyRepairChart(repairs, isDark);
  } catch (chartErr) {
    console.error('renderMonthlyRepairChart error:', chartErr);
  }
}

function renderMonthlyRepairChart(repairs, isDark) {
  const canvas = document.getElementById('monthlyRepairChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const wrap = canvas.parentElement;
  if (wrap) {
    wrap.style.minHeight = '250px';
    wrap.style.height = '250px';
    wrap.style.width = '100%';
  }

  const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const now = new Date();
  let targetYear = now.getFullYear();

  const safeRepairs = Array.isArray(repairs) ? repairs : [];
  const parsedList = safeRepairs.map(r => parseRepairYearMonth(r && r.repair_date)).filter(Boolean);
  const hasCurrentYear = parsedList.some(item => item.year === targetYear);
  if (!hasCurrentYear && parsedList.length > 0) {
    targetYear = Math.max(...parsedList.map(item => item.year));
  }

  const yearBadge = document.getElementById('monthly-chart-year-badge');
  if (yearBadge) {
    yearBadge.textContent = targetYear === now.getFullYear()
      ? `ปีปัจจุบัน (${targetYear + 543})`
      : `ปี ${targetYear + 543}`;
  }

  const monthlyCounts = new Array(12).fill(0);
  parsedList.forEach(item => {
    if (item.year === targetYear && item.month >= 1 && item.month <= 12) {
      monthlyCounts[item.month - 1] += 1;
    }
  });

  const barCtx = canvas.getContext('2d');
  if (monthlyRepairChartInstance) monthlyRepairChartInstance.destroy();
  monthlyRepairChartInstance = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels: thaiMonths,
      datasets: [{
        label: 'จำนวนรายการส่งซ่อม',
        data: monthlyCounts,
        backgroundColor: '#2563EB',
        hoverBackgroundColor: '#1D4ED8',
        borderRadius: { topLeft: 8, topRight: 8, bottomLeft: 4, bottomRight: 4 },
        borderSkipped: false,
        barThickness: 22,
        maxBarThickness: 28
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 18, right: 8, bottom: 0, left: 0 }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => ` ส่งซ่อม: ${context.parsed.y} รายการ`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { color: isDark ? '#2E3446' : '#E5E7EB' },
          ticks: {
            color: isDark ? '#94A3B8' : '#6B7280',
            font: {
              family: `'${CURRENT_FONT_FAMILY}', 'Inter', sans-serif`,
              size: 11.5
            }
          }
        },
        y: {
          beginAtZero: true,
          suggestedMax: Math.max(...monthlyCounts, 1) + 1,
          border: { display: false },
          grid: {
            color: isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9'
          },
          ticks: {
            stepSize: 1,
            precision: 0,
            color: isDark ? '#94A3B8' : '#6B7280',
            font: {
              family: `'${CURRENT_FONT_FAMILY}', 'Inter', sans-serif`,
              size: 11.5
            }
          }
        }
      }
    },
    plugins: [barTopValuePlugin]
  });
}

/* =====================================================================
   5. CREATE REPAIR & DROPDOWNS & AUTO DOC NO
   ===================================================================== */
function setTodayDate() {
  const today = new Date().toISOString().split("T")[0];
  const el = document.getElementById("rep-date");
  if (el) el.value = today;
}

function generateNextDocNo() {
  const now = new Date();
  const yyyymm = now.getFullYear().toString() + String(now.getMonth() + 1).padStart(2, "0");
  const prefix = `AIS-${yyyymm}-`;

  let maxNum = 0;
  MASTER_DATA.repairs.forEach(r => {
    if (r.doc_no && r.doc_no.startsWith(prefix)) {
      const parts = r.doc_no.split("-");
      const num = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    }
  });

  const nextNum = String(maxNum + 1).padStart(3, "0");
  const docEl = document.getElementById("rep-doc-no");
  if (docEl) docEl.value = `${prefix}${nextNum}`;
}

function populateDropdowns() {
  const senderSelect = document.getElementById("rep-sender-name");
  if (senderSelect) {
    const prevVal = senderSelect.value;
    senderSelect.innerHTML = '<option value="">-- เลือกผู้ส่ง --</option>';
    MASTER_DATA.users.forEach(u => {
      const opt = document.createElement("option");
      opt.value = u.full_name || u.username;
      opt.textContent = u.full_name ? `${u.full_name} (${u.username})` : u.username;
      opt.dataset.position = u.position || "";
      opt.dataset.mobile = u.mobile || "";
      opt.dataset.email = u.email || "";
      opt.dataset.department = u.department || "";
      senderSelect.appendChild(opt);
    });
    if (prevVal) senderSelect.value = prevVal;
  }

  const vendorSelect = document.getElementById("rep-vendor");
  if (vendorSelect) {
    const prevVal = vendorSelect.value;
    vendorSelect.innerHTML = '<option value="">-- เลือกบริษัทผู้รับจ้าง --</option>';
    MASTER_DATA.vendors.forEach(v => {
      const opt = document.createElement("option");
      opt.value = v.vendor_name;
      opt.textContent = v.vendor_name;
      opt.dataset.phone = v.phone || "";
      vendorSelect.appendChild(opt);
    });
    if (prevVal) vendorSelect.value = prevVal;
  }

  const locSelect = document.getElementById("rep-location");
  if (locSelect) {
    const prevVal = locSelect.value;
    locSelect.innerHTML = '<option value="">-- เลือกศูนย์ซ่อม / สถานที่ --</option>';
    MASTER_DATA.locations.forEach(l => {
      const opt = document.createElement("option");
      opt.value = l.location_name;
      opt.textContent = l.location_name;
      opt.dataset.address = l.address || "";
      opt.dataset.phone = l.phone || "";
      locSelect.appendChild(opt);
    });
    if (prevVal) locSelect.value = prevVal;
  }
}

function onSenderChange() {
  const sel = document.getElementById("rep-sender-name");
  const opt = sel.options[sel.selectedIndex];
  if (opt && opt.value) {
    document.getElementById("rep-sender-position").value = opt.dataset.position || "";
    document.getElementById("rep-sender-mobile").value = opt.dataset.mobile || "";
    document.getElementById("rep-sender-email").value = opt.dataset.email || "";
    document.getElementById("rep-sender-dept").value = opt.dataset.department || "";
  } else {
    document.getElementById("rep-sender-position").value = "";
    document.getElementById("rep-sender-mobile").value = "";
    document.getElementById("rep-sender-email").value = "";
    document.getElementById("rep-sender-dept").value = "";
  }
  validateRepairForm();
}

function onVendorChange() {
  const sel = document.getElementById("rep-vendor");
  const opt = sel.options[sel.selectedIndex];
  document.getElementById("rep-vendor-phone").value = (opt && opt.dataset.phone) ? opt.dataset.phone : "";
  validateRepairForm();
}

function onLocationChange() {
  const sel = document.getElementById("rep-location");
  const opt = sel.options[sel.selectedIndex];
  if (opt && opt.value) {
    document.getElementById("rep-location-address").value = opt.dataset.address || "";
    document.getElementById("rep-location-phone").value = opt.dataset.phone || "";
  } else {
    document.getElementById("rep-location-address").value = "";
    document.getElementById("rep-location-phone").value = "";
  }
  validateRepairForm();
}

function getActiveRepairForAsset(assetId) {
  const targetId = String(assetId || "").trim().toLowerCase();
  if (!targetId) return null;
  const activeStatuses = ["รอส่งศูนย์ซ่อม", "กำลังซ่อม", "กำลังส่งซ่อม", "ส่งซ่อม"];
  return (MASTER_DATA.repairs || []).find(r =>
    String(r.asset_id || "").trim().toLowerCase() === targetId &&
    activeStatuses.includes(String(r.status || "").trim())
  ) || null;
}

function updateAssetLockBanner(assetId, assetName) {
  const banner = document.getElementById("asset-lock-alert");
  const msgEl = document.getElementById("asset-lock-msg");
  const submitBtn = document.getElementById("btn-submit-repair");
  if (!banner || !msgEl) return;

  const activeRepair = getActiveRepairForAsset(assetId);
  if (activeRepair) {
    msgEl.innerHTML = `ครุภัณฑ์ <b>${assetId}</b> (${assetName || "-"}) อยู่ระหว่างส่งซ่อมแล้ว (เลขที่เอกสาร <b>${activeRepair.doc_no}</b> • สถานะ: <b>${activeRepair.status}</b>) ไม่สามารถสร้างใบส่งซ่อมซ้ำได้จนกว่าจะได้รับคืนหรือตัดจำหน่าย`;
    banner.classList.add("show");
    if (submitBtn) submitBtn.dataset.assetLocked = "true";
  } else {
    msgEl.textContent = "";
    banner.classList.remove("show");
    if (submitBtn) submitBtn.dataset.assetLocked = "false";
  }
}

function lookupAsset() {
  const idInput = document.getElementById("rep-asset-id").value.trim().toLowerCase();
  if (!idInput) {
    showToast("กรุณากรอกเลขครุภัณฑ์ก่อนค้นหา", "warning");
    return;
  }

  const found = MASTER_DATA.assets.find(a =>
    (a.asset_id && a.asset_id.toLowerCase() === idInput) ||
    (a.serial_no && a.serial_no.toLowerCase() === idInput)
  );

  if (found) {
    document.getElementById("rep-asset-id").value = found.asset_id;
    document.getElementById("rep-asset-name").value = found.asset_name || "";
    document.getElementById("rep-asset-brand").value = found.brand || "";
    document.getElementById("rep-asset-model").value = found.model || "";
    document.getElementById("rep-asset-serial").value = found.serial_no || "";
    document.getElementById("rep-holder-name").value = found.holder_name || "";
    document.getElementById("rep-holder-dept").value = found.holder_dept || "";
    document.getElementById("rep-holder-mobile").value = found.holder_mobile || "";
    updateAssetLockBanner(found.asset_id, found.asset_name);
    showToast(`พบข้อมูลครุภัณฑ์: ${found.asset_name}`, "success");
  } else {
    updateAssetLockBanner("", "");
    showToast("ไม่พบเลขครุภัณฑ์หรือ S/N ในระบบ", "warning");
  }
  validateRepairForm();
}

function initRemarkAccessoryPresets() {
  const checkboxes = document.querySelectorAll(".remark-acc-cb");
  const remarkInput = document.getElementById("rep-remark");
  if (!checkboxes.length || !remarkInput) return;

  checkboxes.forEach(cb => {
    cb.addEventListener("change", () => {
      const checkedItems = Array.from(document.querySelectorAll(".remark-acc-cb:checked"))
        .map(el => el.value.trim())
        .filter(Boolean);

      const presetSet = new Set(Array.from(checkboxes).map(el => el.value.trim()));
      const customParts = remarkInput.value
        .split(",")
        .map(s => s.trim())
        .filter(s => s && !presetSet.has(s));

      const combined = [...checkedItems, ...customParts];
      remarkInput.value = combined.join(", ");
    });
  });
}

function initRepairFormValidation() {
  const fieldIds = [
    "rep-date", "rep-sender-name", "rep-vendor",
    "rep-asset-id", "rep-asset-name", "rep-symptom", "rep-location"
  ];
  fieldIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", validateRepairForm);
      el.addEventListener("change", validateRepairForm);
    }
  });
  validateRepairForm();
}

function validateRepairForm() {
  const requiredFields = [
    { id: "rep-date", label: "วันที่ส่งซ่อม" },
    { id: "rep-sender-name", label: "ชื่อผู้ส่ง" },
    { id: "rep-vendor", label: "ผู้รับจ้าง" },
    { id: "rep-asset-id", label: "เลขครุภัณฑ์" },
    { id: "rep-asset-name", label: "ชื่อครุภัณฑ์" },
    { id: "rep-symptom", label: "อาการเสีย" },
    { id: "rep-location", label: "ศูนย์ซ่อม/สถานที่" }
  ];

  const missing = requiredFields.filter(f => {
    const el = document.getElementById(f.id);
    return !el || !String(el.value || "").trim();
  });

  const assetIdVal = (document.getElementById("rep-asset-id")?.value || "").trim();
  const activeRepair = getActiveRepairForAsset(assetIdVal);

  const btn = document.getElementById("btn-submit-repair");
  const hint = document.getElementById("repair-validation-hint");

  if (activeRepair) {
    if (btn) btn.disabled = true;
    if (hint) {
      hint.className = "validation-hint";
      hint.innerHTML = `<i class="bi bi-lock-fill"></i> ครุภัณฑ์นี้กำลังอยู่ในใบส่งซ่อม ${activeRepair.doc_no} (${activeRepair.status})`;
    }
    return false;
  }

  if (missing.length === 0) {
    if (btn) btn.disabled = false;
    if (hint) {
      hint.className = "validation-hint ready";
      hint.innerHTML = '<i class="bi bi-check-circle-fill"></i> ข้อมูลครบถ้วน พร้อมบันทึกใบส่งซ่อม';
    }
    return true;
  } else {
    if (btn) btn.disabled = true;
    if (hint) {
      hint.className = "validation-hint";
      hint.innerHTML = `<i class="bi bi-exclamation-circle"></i> กรุณากรอกข้อมูลบังคับให้ครบ: ${missing.map(m => m.label).join(", ")}`;
    }
    return false;
  }
}

async function submitRepair(e) {
  e.preventDefault();
  if (!validateRepairForm()) {
    showToast("กรุณากรอกข้อมูลที่จำเป็น (*) ให้ครบถ้วน", "warning");
    return;
  }

  const assetId = document.getElementById("rep-asset-id").value.trim();
  const activeRepair = getActiveRepairForAsset(assetId);
  if (activeRepair) {
    updateAssetLockBanner(assetId, document.getElementById("rep-asset-name").value.trim());
    showToast(`ครุภัณฑ์ ${assetId} อยู่ระหว่างส่งซ่อมแล้ว (เอกสาร ${activeRepair.doc_no})`, "warning");
    return;
  }

  const assetName = document.getElementById("rep-asset-name").value.trim();
  const brand = document.getElementById("rep-asset-brand").value.trim();
  const model = document.getElementById("rep-asset-model").value.trim();
  const serial = document.getElementById("rep-asset-serial").value.trim();
  const detailParts = [assetName, brand, model, serial ? `S/N:${serial}` : ""].filter(Boolean);

  const payload = {
    doc_no: document.getElementById("rep-doc-no").value.trim(),
    repair_date: document.getElementById("rep-date").value,
    sender_name: document.getElementById("rep-sender-name").value.trim(),
    sender_position: document.getElementById("rep-sender-position").value.trim(),
    sender_mobile: document.getElementById("rep-sender-mobile").value.trim(),
    sender_email: document.getElementById("rep-sender-email").value.trim(),
    sender_dept: document.getElementById("rep-sender-dept").value.trim(),
    vendor: document.getElementById("rep-vendor").value.trim(),
    vendor_phone: document.getElementById("rep-vendor-phone").value.trim(),
    asset_id: assetId,
    asset_name: assetName,
    brand: brand,
    model: model,
    serial_no: serial,
    asset_detail: detailParts.join(" / "),
    holder_name: document.getElementById("rep-holder-name").value.trim(),
    holder_dept: document.getElementById("rep-holder-dept").value.trim(),
    holder_mobile: document.getElementById("rep-holder-mobile").value.trim(),
    symptom: document.getElementById("rep-symptom").value.trim(),
    location: document.getElementById("rep-location").value.trim(),
    location_address: document.getElementById("rep-location-address").value.trim(),
    location_phone: document.getElementById("rep-location-phone").value.trim(),
    remark: document.getElementById("rep-remark").value.trim(),
    status: "รอส่งศูนย์ซ่อม",
    created_by: CURRENT_USER ? (CURRENT_USER.full_name || CURRENT_USER.username) : "system"
  };

  const btn = document.getElementById("btn-submit-repair");
  btn.disabled = true;
  btn.innerHTML = '<i class="bi bi-hourglass-split"></i> กำลังบันทึก...';

  try {
    const res = await callApi("createRepair", payload);
    if (res.success) {
      showToast(`บันทึกใบส่งซ่อม ${payload.doc_no} สำเร็จ`, "success");
      resetRepairForm();
      await syncData(false);
      navigateTo("repair-list");
    } else {
      showToast(res.message || "บันทึกไม่สำเร็จ", "error");
    }
  } catch (err) {
    showToast("เกิดข้อผิดพลาด: " + err.message, "error");
  } finally {
    btn.innerHTML = '<i class="bi bi-save"></i> บันทึกใบส่งซ่อม';
    validateRepairForm();
  }
}

function resetRepairForm() {
  document.getElementById("repair-form").reset();
  document.querySelectorAll(".remark-acc-cb").forEach(cb => { cb.checked = false; });
  updateAssetLockBanner("", "");
  setTodayDate();
  generateNextDocNo();
  validateRepairForm();
}

/* =====================================================================
   6. REPAIR LIST, STATUS UPDATE & PRINT A4
   ===================================================================== */
function getStatusStyleMeta(status) {
  const s = String(status || "").trim();
  if (s === "รอส่งศูนย์ซ่อม") {
    return {
      badgeClass: "badge-pending-center",
      fontClass: "status-font-pending",
      rowClass: "repair-row-pending"
    };
  }
  if (s === "กำลังซ่อม" || s === "กำลังส่งซ่อม" || s === "ส่งซ่อม") {
    return {
      badgeClass: "badge-repairing",
      fontClass: "status-font-repairing",
      rowClass: "repair-row-repairing"
    };
  }
  if (s === "ได้รับคืนแล้ว") {
    return {
      badgeClass: "badge-returned",
      fontClass: "status-font-returned",
      rowClass: "repair-row-returned"
    };
  }
  if (s === "ตัดจำหน่าย") {
    return {
      badgeClass: "badge-scrapped",
      fontClass: "status-font-scrapped",
      rowClass: "repair-row-scrapped"
    };
  }
  return {
    badgeClass: "badge-ready",
    fontClass: "",
    rowClass: ""
  };
}

function getStatusBadge(status) {
  const meta = getStatusStyleMeta(status);
  return `<span class="badge ${meta.badgeClass}">${status || "-"}</span>`;
}

function renderRepairTable() {
  const tbody = document.getElementById("repair-table-body");
  if (!tbody) return;

  const q = (document.getElementById("search-repair")?.value || "").trim().toLowerCase();
  const stFilter = document.getElementById("filter-status")?.value || "";

  const filtered = MASTER_DATA.repairs.filter(r => {
    const matchStatus = !stFilter || r.status === stFilter;
    const matchText = !q ||
      (r.doc_no && r.doc_no.toLowerCase().includes(q)) ||
      (r.asset_id && r.asset_id.toLowerCase().includes(q)) ||
      (r.asset_detail && r.asset_detail.toLowerCase().includes(q)) ||
      (r.holder_name && r.holder_name.toLowerCase().includes(q)) ||
      (r.symptom && r.symptom.toLowerCase().includes(q));
    return matchStatus && matchText;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">ไม่พบข้อมูลรายการส่งซ่อม</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const stMeta = getStatusStyleMeta(r.status);
    return `
    <tr class="${stMeta.rowClass}">
      <td><strong class="${stMeta.fontClass}">${r.doc_no}</strong></td>
      <td>${r.repair_date}</td>
      <td><strong class="${stMeta.fontClass}">${r.asset_id}</strong><br><small style="color:var(--text-muted);">${r.asset_detail}</small></td>
      <td>${r.holder_name || "-"}<br><small style="color:var(--text-muted);">${r.holder_dept || ""}</small></td>
      <td>${r.symptom}</td>
      <td>${getStatusBadge(r.status)}</td>
      <td style="white-space:nowrap;">
        <button class="btn btn-outline btn-sm" onclick="openUpdateStatusModal('${r.doc_no}')" title="อัปเดตสถานะ">
          <i class="bi bi-pencil-square"></i> สถานะ
        </button>
        <button class="btn btn-ais btn-sm" onclick="printRepairDoc('${r.doc_no}')" title="พิมพ์ใบส่งซ่อม A4">
          <i class="bi bi-printer"></i> พิมพ์
        </button>
      </td>
    </tr>
  `;
  }).join("");
}

function openUpdateStatusModal(docNo) {
  const item = MASTER_DATA.repairs.find(r => r.doc_no === docNo);
  if (!item) return;

  Swal.fire({
    title: `อัปเดตสถานะ: ${docNo}`,
    html: `
      <div style="text-align:left; font-size:14px;">
        <p><strong>ครุภัณฑ์:</strong> ${item.asset_id} - ${item.asset_detail}</p>
        <label style="display:block; margin-top:10px; font-weight:600;">สถานะใหม่</label>
        <select id="swal-status" class="swal2-select" style="width:100%; margin:6px 0 12px 0;">
          <option value="รอส่งศูนย์ซ่อม" ${item.status === "รอส่งศูนย์ซ่อม" ? "selected" : ""}>รอส่งศูนย์ซ่อม</option>
          <option value="กำลังซ่อม" ${item.status === "กำลังซ่อม" ? "selected" : ""}>กำลังซ่อม</option>
          <option value="ได้รับคืนแล้ว" ${item.status === "ได้รับคืนแล้ว" ? "selected" : ""}>ได้รับคืนแล้ว</option>
          <option value="ตัดจำหน่าย" ${item.status === "ตัดจำหน่าย" ? "selected" : ""}>ตัดจำหน่าย</option>
        </select>
        <label style="display:block; font-weight:600;">หมายเหตุ / รายละเอียดเพิ่มเติม</label>
        <textarea id="swal-remark" class="swal2-textarea" style="width:100%; height:75px; margin:6px 0 0 0;" placeholder="ระบุเลขที่ใบรับคืน / สาเหตุการตัดจำหน่าย / หมายเหตุ...">${item.remark || ""}</textarea>
      </div>
    `,
    showCancelButton: true,
    confirmButtonColor: CURRENT_PRIMARY_COLOR,
    confirmButtonText: "บันทึกสถานะ",
    cancelButtonText: "ยกเลิก",
    preConfirm: () => {
      return {
        status: document.getElementById("swal-status").value,
        remark: document.getElementById("swal-remark").value.trim()
      };
    }
  }).then(async (result) => {
    if (result.isConfirmed && result.value) {
      try {
        const res = await callApi("updateRepairStatus", {
          doc_no: docNo,
          asset_id: item.asset_id,
          status: result.value.status,
          remark: result.value.remark,
          updated_by: CURRENT_USER ? (CURRENT_USER.full_name || CURRENT_USER.username) : "system"
        });
        if (res.success) {
          showToast(`อัปเดตสถานะ ${docNo} เป็น "${result.value.status}" แล้ว`, "success");
          await syncData(false);
        } else {
          showToast(res.message || "อัปเดตไม่สำเร็จ", "error");
        }
      } catch (err) {
        showToast("เกิดข้อผิดพลาด: " + err.message, "error");
      }
    }
  });
}

function formatThaiPrintDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear() + 543;
    return `${day}/${month}/${year}`;
  }
  return dateStr;
}

function buildHalfSheetHtml(r, copyLabel) {
  const formattedDate = formatThaiPrintDate(r.repair_date);
  return `
    <div class="a4-half">
      <div class="doc-header">
        <div class="doc-title-wrap">
          <div class="ais-logo-badge">AIS<br><span style="font-size:9px; font-weight:500;">ASSET</span></div>
          <div>
            <div style="font-size:15px; font-weight:700; color:#111;">ใบส่งซ่อมครุภัณฑ์ / อุปกรณ์ (${copyLabel})</div>
            <div style="font-size:11.5px; color:#555;">ผู้ส่ง: ${r.sender_name || "-"} (${r.sender_dept || "-"}) • ผู้รับจ้าง: ${r.vendor || "-"}</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div class="doc-badge">เลขที่: ${r.doc_no}</div>
          <div style="font-size:11.5px; margin-top:3px; color:#333;">วันที่ส่งซ่อม: <strong>${formattedDate}</strong></div>
        </div>
      </div>

      <table class="doc-table">
        <tr>
          <th style="width:16%;">เลขครุภัณฑ์</th>
          <td style="width:34%;"><strong>${r.asset_id || "-"}</strong></td>
          <th style="width:16%;">ผู้ถือครอง</th>
          <td style="width:34%;">${r.holder_name || "-"} (${r.holder_dept || "-"})</td>
        </tr>
        <tr>
          <th>รายละเอียด</th>
          <td colspan="3">${r.asset_detail || "-"}</td>
        </tr>
        <tr>
          <th>อาการเสีย</th>
          <td>${r.symptom || "-"}</td>
          <th>ศูนย์ซ่อม/สถานที่</th>
          <td>${r.location || "-"}</td>
        </tr>
        <tr>
          <th>หมายเหตุ</th>
          <td colspan="3">${r.remark || "-"}</td>
        </tr>
      </table>

      <div class="sign-grid">
        <div>
          <div class="sign-line"></div>
          <div>ผู้ส่งมอบครุภัณฑ์</div>
          <div class="sign-date">วันที่ ...../...../........</div>
        </div>
        <div>
          <div class="sign-line"></div>
          <div>ผู้รับมอบ / ศูนย์ซ่อม</div>
          <div class="sign-date">วันที่ ...../...../........</div>
        </div>
        <div>
          <div class="sign-line"></div>
          <div>ผู้รับคืนครุภัณฑ์</div>
          <div class="sign-date">วันที่ ...../...../........</div>
        </div>
      </div>
    </div>
  `;
}

function printRepairDoc(docNo) {
  const r = MASTER_DATA.repairs.find(item => item.doc_no === docNo);
  if (!r) {
    showToast("ไม่พบข้อมูลใบส่งซ่อม", "error");
    return;
  }

  const printArea = document.getElementById("print-area");
  printArea.innerHTML = `
    ${buildHalfSheetHtml(r, "ต้นฉบับ")}
    <div class="cut-line"><span>✂ ตัดตามรอยปะ ✂</span></div>
    ${buildHalfSheetHtml(r, "สำเนา")}
  `;

  window.print();
}

function buildTransferHalfSheetHtml(t, copyLabel) {
  const formattedDate = formatThaiPrintDate(t.transfer_date);
  return `
    <div class="a4-half">
      <div class="doc-header">
        <div class="doc-title-wrap">
          <div class="ais-logo-badge">AIS<br><span style="font-size:9px; font-weight:500;">ASSET</span></div>
          <div>
            <div style="font-size:15px; font-weight:700; color:#111;">ใบโอนย้ายผู้ถือครองครุภัณฑ์ (${copyLabel})</div>
            <div style="font-size:11.5px; color:#555;">ผู้ดำเนินการ: ${t.transferred_by || "-"} • อ้างอิง: ${t.transfer_id || "-"}</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div class="doc-badge">รหัสโอน: ${t.transfer_id || "-"}</div>
          <div style="font-size:11.5px; margin-top:3px; color:#333;">วันที่โอนย้าย: <strong>${formattedDate}</strong></div>
        </div>
      </div>

      <div class="transfer-party-grid">
        <div class="transfer-party-card">
          <div class="transfer-party-label">ผู้ถือครองเดิม</div>
          <div><strong>${t.old_holder_name || "-"}</strong></div>
          <div style="color:#475569;">หน่วยงาน: ${t.old_holder_dept || "-"} • โทร: ${t.old_holder_mobile || "-"}</div>
        </div>
        <div class="transfer-arrow-badge">➜</div>
        <div class="transfer-party-card new-holder">
          <div class="transfer-party-label">ผู้ถือครองใหม่</div>
          <div><strong>${t.new_holder_name || "-"}</strong></div>
          <div style="color:#1E2E8A;">หน่วยงาน: ${t.new_holder_dept || "-"} • โทร: ${t.new_holder_mobile || "-"}</div>
        </div>
      </div>

      <table class="pretty-doc-table">
        <tr>
          <th>เลขครุภัณฑ์</th>
          <td><span class="code-mono">${t.asset_id || "-"}</span></td>
          <th>ชื่อครุภัณฑ์</th>
          <td><strong>${t.asset_name || "-"}</strong></td>
        </tr>
        <tr>
          <th>ยี่ห้อ / รุ่น</th>
          <td>${[t.brand, t.model].filter(Boolean).join(" / ") || "-"}</td>
          <th>Serial No.</th>
          <td><span class="code-mono">${t.serial_no || "-"}</span></td>
        </tr>
      </table>

      <div class="doc-remark-box">
        <strong>เหตุผล / หมายเหตุการโอนย้าย:</strong> ${t.reason || "-"}
      </div>

      <div class="sign-grid">
        <div>
          <div class="sign-line"></div>
          <div>ผู้ส่งมอบ / ผู้ถือครองเดิม</div>
          <div class="sign-date">วันที่ ...../...../........</div>
        </div>
        <div>
          <div class="sign-line"></div>
          <div>ผู้รับมอบ / ผู้ถือครองใหม่</div>
          <div class="sign-date">วันที่ ...../...../........</div>
        </div>
        <div>
          <div class="sign-line"></div>
          <div>ผู้ตรวจสอบ / ผู้อนุมัติ</div>
          <div class="sign-date">วันที่ ...../...../........</div>
        </div>
      </div>
    </div>
  `;
}

function printTransferDoc(transferId) {
  const t = (MASTER_DATA.transfers || []).find(item => item.transfer_id === transferId);
  if (!t) {
    showToast("ไม่พบข้อมูลการโอนย้ายผู้ถือครอง", "error");
    return;
  }

  const printArea = document.getElementById("print-area");
  printArea.innerHTML = `
    ${buildTransferHalfSheetHtml(t, "ต้นฉบับ")}
    <div class="cut-line"><span>✂ ตัดตามรอยปะ ✂</span></div>
    ${buildTransferHalfSheetHtml(t, "สำเนา")}
  `;

  window.print();
}

/* =====================================================================
   7. ASSET REGISTRY & CHANGE HOLDER
   ===================================================================== */
function getAssetStatusBadge(status) {
  const s = (status || "พร้อมใช้งาน").trim();
  if (s.includes("ซ่อม")) return `<span class="badge badge-repair">${s}</span>`;
  if (s.includes("จำหน่าย")) return `<span class="badge badge-scrap">${s}</span>`;
  return `<span class="badge badge-ready">${s}</span>`;
}

function renderAssetTable() {
  const tableEl = document.getElementById("asset-datatable");
  const tbody = document.getElementById("asset-table-body");
  if (!tableEl || !tbody) return;

  if (assetDataTable) {
    assetDataTable.destroy();
    assetDataTable = null;
  }

  const assets = MASTER_DATA.assets || [];
  if (assets.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:var(--text-muted);">ไม่พบข้อมูลครุภัณฑ์</td></tr>`;
    return;
  }

  tbody.innerHTML = assets.map(a => `
    <tr>
      <td></td>
      <td><strong>${a.asset_id || "-"}</strong></td>
      <td>${a.asset_name || "-"}</td>
      <td>${a.brand || "-"}</td>
      <td>${a.model || "-"}</td>
      <td>${a.serial_no || "-"}</td>
      <td>${a.holder_name || "-"}</td>
      <td>${a.holder_dept || "-"}</td>
      <td>${getAssetStatusBadge(a.status)}</td>
    </tr>
  `).join("");

  if (window.DataTable) {
    assetDataTable = new DataTable("#asset-datatable", {
      responsive: {
        details: {
          type: "column",
          target: 0,
          display: DataTable.Responsive.display.modal({
            header: function(row) {
              const data = row.data();
              return "รายละเอียดครุภัณฑ์ " + $("<div>").html(data[1]).text().trim();
            }
          }),
          renderer: DataTable.Responsive.renderer.tableAll({
            tableClass: "table is-fullwidth is-striped"
          })
        }
      },
      columnDefs: [
        { className: "dtr-control", orderable: false, targets: 0 },
        { targets: [0, 1, 2, 3, 4, 5, 6, 7, 8], responsivePriority: 1 }
      ],
      order: [[1, "asc"]],
      pageLength: 10,
      lengthMenu: [10, 25, 50, 100],
      autoWidth: false,
      language: {
        search: "ค้นหา:",
        lengthMenu: "แสดง _MENU_ รายการ",
        info: "แสดง _START_ ถึง _END_ จาก _TOTAL_ รายการ",
        infoEmpty: "ไม่มีข้อมูลครุภัณฑ์",
        infoFiltered: "(กรองจากทั้งหมด _MAX_ รายการ)",
        zeroRecords: "ไม่พบข้อมูลครุภัณฑ์ที่ค้นหา",
        paginate: {
          first: "หน้าแรก",
          last: "หน้าสุดท้าย",
          next: "ถัดไป",
          previous: "ก่อนหน้า"
        }
      }
    });
  }
}

function populateHolderDropdowns() {
  const assetSel = document.getElementById("ch-asset-select");
  if (assetSel) {
    const prev = assetSel.value;
    assetSel.innerHTML = '<option value="">-- เลือกครุภัณฑ์จากทะเบียน --</option>';
    MASTER_DATA.assets.forEach(a => {
      const opt = document.createElement("option");
      opt.value = a.asset_id;
      opt.textContent = `${a.asset_id} - ${a.asset_name} (${a.holder_name || "ไม่มีผู้ถือครอง"})`;
      assetSel.appendChild(opt);
    });
    if (prev) assetSel.value = prev;
  }

  const newHolderSel = document.getElementById("ch-new-holder-select");
  if (newHolderSel) {
    const prev = newHolderSel.value;
    newHolderSel.innerHTML = '<option value="">-- เลือกผู้ถือครองใหม่ --</option>';
    MASTER_DATA.users.forEach(u => {
      const name = u.full_name || u.username;
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = u.department ? `${name} (${u.department})` : name;
      opt.dataset.dept = u.department || "";
      opt.dataset.mobile = u.mobile || "";
      newHolderSel.appendChild(opt);
    });
    if (prev) newHolderSel.value = prev;
  }
}

function onSelectAssetForHolderChange() {
  const assetId = document.getElementById("ch-asset-select").value;
  const found = MASTER_DATA.assets.find(a => a.asset_id === assetId);
  if (found) {
    document.getElementById("ch-old-holder").value = found.holder_name || "-";
    document.getElementById("ch-old-dept").value = found.holder_dept || "-";
    document.getElementById("ch-old-mobile").value = found.holder_mobile || "-";
    document.getElementById("ch-asset-name").value = found.asset_name || "-";
    document.getElementById("ch-asset-brand-model").value = [found.brand, found.model].filter(Boolean).join(" / ") || "-";
    document.getElementById("ch-asset-serial").value = found.serial_no || "-";
  } else {
    document.getElementById("ch-old-holder").value = "";
    document.getElementById("ch-old-dept").value = "";
    document.getElementById("ch-old-mobile").value = "";
    document.getElementById("ch-asset-name").value = "";
    document.getElementById("ch-asset-brand-model").value = "";
    document.getElementById("ch-asset-serial").value = "";
  }
}

function onSelectNewHolder() {
  const sel = document.getElementById("ch-new-holder-select");
  const opt = sel.options[sel.selectedIndex];
  if (opt && opt.value) {
    document.getElementById("ch-new-dept").value = opt.dataset.dept || "";
    document.getElementById("ch-new-mobile").value = opt.dataset.mobile || "";
  }
}

async function submitChangeHolder(e) {
  e.preventDefault();
  const assetId = document.getElementById("ch-asset-select").value;
  const newHolder = document.getElementById("ch-new-holder-select").value.trim();
  const newDept = document.getElementById("ch-new-dept").value.trim();
  const newMobile = document.getElementById("ch-new-mobile").value.trim();
  const reason = document.getElementById("ch-reason").value.trim();

  if (!assetId || !newHolder) {
    showToast("กรุณาเลือกครุภัณฑ์และผู้ถือครองใหม่", "warning");
    return;
  }

  const assetObj = MASTER_DATA.assets.find(a => a.asset_id === assetId) || {};
  const oldHolder = document.getElementById("ch-old-holder").value.trim();
  const oldDept = document.getElementById("ch-old-dept").value.trim();
  const oldMobile = document.getElementById("ch-old-mobile").value.trim();
  const actor = CURRENT_USER ? (CURRENT_USER.full_name || CURRENT_USER.username) : "system";

  const payload = {
    asset_id: assetId,
    asset_name: assetObj.asset_name || "",
    brand: assetObj.brand || "",
    model: assetObj.model || "",
    serial_no: assetObj.serial_no || "",
    old_holder_name: oldHolder,
    old_holder_dept: oldDept,
    old_holder_mobile: oldMobile,
    holder_name: newHolder,
    new_holder_name: newHolder,
    holder_dept: newDept,
    new_holder_dept: newDept,
    holder_mobile: newMobile,
    new_holder_mobile: newMobile,
    reason: reason,
    transferred_by: actor,
    updated_by: actor
  };

  try {
    const res = await callApi("changeAssetHolder", payload);
    if (res.success) {
      showToast(`เปลี่ยนผู้ถือครองครุภัณฑ์ ${assetId} เป็น ${newHolder} เรียบร้อยแล้ว`, "success");
      document.getElementById("change-holder-form").reset();
      onSelectAssetForHolderChange();
      await syncData(false);
      populateHolderDropdowns();
    } else {
      showToast(res.message || "เปลี่ยนผู้ถือครองไม่สำเร็จ", "error");
    }
  } catch (err) {
    showToast("เกิดข้อผิดพลาด: " + err.message, "error");
  }
}

function renderTransferHistoryTable() {
  const tableEl = document.getElementById("transfer-history-datatable");
  const tbody = document.getElementById("transfer-history-body");
  if (!tableEl || !tbody) return;

  if (transferHistoryDataTable) {
    transferHistoryDataTable.destroy();
    transferHistoryDataTable = null;
  }

  const transfers = MASTER_DATA.transfers || [];
  if (transfers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">ยังไม่มีประวัติการเปลี่ยนผู้ถือครอง</td></tr>`;
    return;
  }

  tbody.innerHTML = transfers.map(t => {
    const dateText = formatThaiPrintDate(t.transfer_date);
    return `
      <tr>
        <td>${dateText}</td>
        <td><strong>${t.asset_id || "-"}</strong><br><small style="color:var(--text-muted);">${t.asset_name || ""}</small></td>
        <td>${t.old_holder_name || "-"}<br><small style="color:var(--text-muted);">${t.old_holder_dept || ""}</small></td>
        <td><strong>${t.new_holder_name || "-"}</strong><br><small style="color:var(--text-muted);">${t.new_holder_dept || ""}</small></td>
        <td>${t.reason || "-"}</td>
        <td>${t.transferred_by || "-"}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-ais btn-sm" onclick="printTransferDoc('${t.transfer_id}')" title="พิมพ์ใบโอนย้ายผู้ถือครอง A4">
            <i class="bi bi-printer"></i> พิมพ์
          </button>
        </td>
      </tr>
    `;
  }).join("");

  if (window.DataTable) {
    transferHistoryDataTable = new DataTable("#transfer-history-datatable", {
      responsive: {
        details: {
          display: DataTable.Responsive.display.modal({
            header: function(row) {
              const data = row.data();
              return "รายละเอียดการโอนย้าย " + $("<div>").html(data[1]).text().trim();
            }
          }),
          renderer: DataTable.Responsive.renderer.tableAll({
            tableClass: "table is-fullwidth is-striped"
          })
        }
      },
      paging: true,
      pageLength: 5,
      lengthMenu: [5, 10, 25],
      searching: true,
      ordering: false,
      autoWidth: false,
      language: {
        search: "ค้นหาประวัติ:",
        lengthMenu: "แสดง _MENU_ รายการ",
        info: "แสดง _START_ ถึง _END_ จาก _TOTAL_ รายการ",
        infoEmpty: "ไม่มีประวัติการเปลี่ยนผู้ถือครอง",
        infoFiltered: "(กรองจากทั้งหมด _MAX_ รายการ)",
        zeroRecords: "ไม่พบประวัติการเปลี่ยนผู้ถือครอง",
        paginate: {
          first: "หน้าแรก",
          last: "หน้าสุดท้าย",
          next: "ถัดไป",
          previous: "ก่อนหน้า"
        }
      }
    });
  }
}

/* =====================================================================
   8. MASTER DATA MANAGEMENT
   ===================================================================== */
function renderMasterLists() {
  const uBody = document.getElementById("master-users-table");
  if (uBody) {
    uBody.innerHTML = (MASTER_DATA.users || []).map(u => `
      <tr>
        <td><strong>${u.username}</strong></td>
        <td>${u.full_name || "-"}</td>
        <td>${u.position || "-"}</td>
        <td>${u.department || "-"}</td>
        <td>${u.role || "user"}</td>
      </tr>
    `).join("") || `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">ไม่มีข้อมูล</td></tr>`;
  }

  const lBody = document.getElementById("master-locations-table");
  if (lBody) {
    lBody.innerHTML = (MASTER_DATA.locations || []).map(l => `
      <tr>
        <td><strong>${l.location_name}</strong></td>
        <td>${l.address || "-"}</td>
        <td>${l.phone || "-"}</td>
      </tr>
    `).join("") || `<tr><td colspan="3" style="text-align:center; color:var(--text-muted);">ไม่มีข้อมูล</td></tr>`;
  }

  const vBody = document.getElementById("master-vendors-table");
  if (vBody) {
    vBody.innerHTML = (MASTER_DATA.vendors || []).map(v => `
      <tr>
        <td><strong>${v.vendor_name}</strong></td>
        <td>${v.phone || "-"}</td>
      </tr>
    `).join("") || `<tr><td colspan="2" style="text-align:center; color:var(--text-muted);">ไม่มีข้อมูล</td></tr>`;
  }
}

function openAddMasterModal(type) {
  if (type === "user") {
    Swal.fire({
      title: "เพิ่มผู้ใช้งานใหม่",
      html: `
        <div style="text-align:left; font-size:13.5px;">
          <label>Username *</label>
          <input id="m-u-user" class="swal2-input" style="margin:4px 0 10px 0; width:100%;" placeholder="เช่น somchai.k">
          <label>Password *</label>
          <input id="m-u-pass" type="password" class="swal2-input" style="margin:4px 0 10px 0; width:100%;" placeholder="รหัสผ่าน">
          <label>ชื่อ-นามสกุล *</label>
          <input id="m-u-name" class="swal2-input" style="margin:4px 0 10px 0; width:100%;" placeholder="สมชาย ใจดี">
          <label>ตำแหน่ง</label>
          <input id="m-u-pos" class="swal2-input" style="margin:4px 0 10px 0; width:100%;" placeholder="เจ้าหน้าที่ปฏิบัติการ">
          <label>เบอร์มือถือ</label>
          <input id="m-u-mob" class="swal2-input" style="margin:4px 0 10px 0; width:100%;" placeholder="08x-xxx-xxxx">
          <label>อีเมล</label>
          <input id="m-u-email" class="swal2-input" style="margin:4px 0 10px 0; width:100%;" placeholder="name@ais.co.th">
          <label>สังกัด / หน่วยงาน</label>
          <input id="m-u-dept" class="swal2-input" style="margin:4px 0 10px 0; width:100%;" placeholder="ฝ่ายปฏิบัติการเครือข่าย">
          <label>สิทธิ์ (Role)</label>
          <select id="m-u-role" class="swal2-select" style="margin:4px 0 0 0; width:100%;">
            <option value="user">user</option>
            <option value="admin">admin</option>
          </select>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: CURRENT_PRIMARY_COLOR,
      confirmButtonText: "บันทึก",
      cancelButtonText: "ยกเลิก",
      preConfirm: () => {
        const username = document.getElementById("m-u-user").value.trim();
        const password = document.getElementById("m-u-pass").value.trim();
        const full_name = document.getElementById("m-u-name").value.trim();
        if (!username || !password || !full_name) {
          Swal.showValidationMessage("กรุณากรอก Username, Password และชื่อ-นามสกุล");
          return false;
        }
        return {
          username,
          password,
          full_name,
          position: document.getElementById("m-u-pos").value.trim(),
          mobile: document.getElementById("m-u-mob").value.trim(),
          email: document.getElementById("m-u-email").value.trim(),
          department: document.getElementById("m-u-dept").value.trim(),
          role: document.getElementById("m-u-role").value
        };
      }
    }).then(async (res) => {
      if (res.isConfirmed && res.value) {
        await saveMasterItem("addUser", res.value, "เพิ่มผู้ใช้งานสำเร็จ");
      }
    });
  } else if (type === "location") {
    Swal.fire({
      title: "เพิ่มศูนย์ซ่อม / สถานที่",
      html: `
        <div style="text-align:left; font-size:13.5px;">
          <label>ชื่อศูนย์ซ่อม / สถานที่ *</label>
          <input id="m-l-name" class="swal2-input" style="margin:4px 0 10px 0; width:100%;" placeholder="เช่น ศูนย์บริการ AIS พระราม 4">
          <label>ที่อยู่</label>
          <textarea id="m-l-addr" class="swal2-textarea" style="margin:4px 0 10px 0; width:100%; height:70px;" placeholder="รายละเอียดที่อยู่"></textarea>
          <label>เบอร์โทร</label>
          <input id="m-l-phone" class="swal2-input" style="margin:4px 0 0 0; width:100%;" placeholder="02-xxx-xxxx">
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: CURRENT_PRIMARY_COLOR,
      confirmButtonText: "บันทึก",
      cancelButtonText: "ยกเลิก",
      preConfirm: () => {
        const location_name = document.getElementById("m-l-name").value.trim();
        if (!location_name) {
          Swal.showValidationMessage("กรุณากรอกชื่อศูนย์ซ่อม / สถานที่");
          return false;
        }
        return {
          location_name,
          address: document.getElementById("m-l-addr").value.trim(),
          phone: document.getElementById("m-l-phone").value.trim()
        };
      }
    }).then(async (res) => {
      if (res.isConfirmed && res.value) {
        await saveMasterItem("addLocation", res.value, "เพิ่มสถานที่/ศูนย์ซ่อมสำเร็จ");
      }
    });
  } else if (type === "vendor") {
    Swal.fire({
      title: "เพิ่มผู้รับจ้าง / ซัพพลายเออร์",
      html: `
        <div style="text-align:left; font-size:13.5px;">
          <label>ชื่อบริษัทผู้รับจ้าง *</label>
          <input id="m-v-name" class="swal2-input" style="margin:4px 0 10px 0; width:100%;" placeholder="เช่น บจก. เอไอเอส เซอร์วิส">
          <label>เบอร์โทร</label>
          <input id="m-v-phone" class="swal2-input" style="margin:4px 0 0 0; width:100%;" placeholder="02-xxx-xxxx">
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: CURRENT_PRIMARY_COLOR,
      confirmButtonText: "บันทึก",
      cancelButtonText: "ยกเลิก",
      preConfirm: () => {
        const vendor_name = document.getElementById("m-v-name").value.trim();
        if (!vendor_name) {
          Swal.showValidationMessage("กรุณากรอกชื่อผู้รับจ้าง");
          return false;
        }
        return {
          vendor_name,
          phone: document.getElementById("m-v-phone").value.trim()
        };
      }
    }).then(async (res) => {
      if (res.isConfirmed && res.value) {
        await saveMasterItem("addVendor", res.value, "เพิ่มผู้รับจ้างสำเร็จ");
      }
    });
  }
}

async function saveMasterItem(action, payload, successMsg) {
  try {
    const res = await callApi(action, payload);
    if (res.success) {
      showToast(successMsg, "success");
      await syncData(false);
    } else {
      showToast(res.message || "บันทึกไม่สำเร็จ", "error");
    }
  } catch (err) {
    showToast("เกิดข้อผิดพลาด: " + err.message, "error");
  }
}

/* =====================================================================
   9. TOAST HELPER (ONLY FOR IMPORTANT EVENTS)
   ===================================================================== */
function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast-item ${type}`;

  let icon = '<i class="bi bi-check-circle-fill" style="color:var(--hope-primary); font-size:18px;"></i>';
  if (type === "error") icon = '<i class="bi bi-x-circle-fill" style="color:var(--hope-danger); font-size:18px;"></i>';
  if (type === "warning") icon = '<i class="bi bi-exclamation-triangle-fill" style="color:var(--hope-warning); font-size:18px;"></i>';

  toast.innerHTML = `${icon}<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3400);
}
