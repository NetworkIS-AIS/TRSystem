/* ==========================================================================
   BBFMN Portal V.1.0 - Frontend Application Logic (by P.Thapwarit)
   ========================================================================== */

const CONFIG = {
  // เปลี่ยนเป็น URL ของ Google Apps Script Web App ของคุณ
  API_URL: "https://script.google.com/macros/s/AKfycbyZG546py63Lh-jdIsvi0pjUnjWuIFTdeh2AFNSmvyhyYBx2M9iH0itIt7i_gPcgPbV/exec",
  STORAGE_TOKEN_KEY: "bbfmn_session_token",
  STORAGE_USER_KEY: "bbfmn_session_user",
  STORAGE_REMEMBER_KEY: "bbfmn_remember_user",
  STORAGE_THEME_KEY: "bbfmn_theme_mode"
};

let SESSION = {
  token: "",
  user: null
};

let MASTER_DATA = {
  assets: [],
  repairs: [],
  transfers: [],
  locations: [],
  employees: [],
  users: []
};

let statusChartInstance = null;
let monthlyChartInstance = null;
let assetDataTableInstance = null;

/* ---------------- SECURITY & UTILITIES ---------------- */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const iconMap = {
    success: "bi-check-circle-fill",
    warning: "bi-exclamation-triangle-fill",
    error: "bi-x-circle-fill",
    info: "bi-info-circle-fill"
  };

  const el = document.createElement("div");
  el.className = `toast-item ${type}`;
  el.innerHTML = `<i class="bi ${iconMap[type] || iconMap.info}"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateX(14px)";
    el.style.transition = "all 0.2s ease";
    setTimeout(() => el.remove(), 220);
  }, 3200);
}

function setApiStatus(connected) {
  const box = document.getElementById("api-status-indicator");
  const label = document.getElementById("api-status-label");
  if (!box || !label) return;

  box.classList.toggle("connected", !!connected);
  box.classList.toggle("disconnected", !connected);
  label.textContent = connected ? "API เชื่อมต่อแล้ว" : "API ไม่เชื่อมต่อ";
  box.setAttribute(
    "data-tooltip",
    connected ? "เชื่อมต่อ Google Apps Script สำเร็จ (คลิกเพื่อซิงค์)" : "API ไม่เชื่อมต่อ (คลิกเพื่อซิงค์)"
  );
}

async function apiRequest(action, params = {}, requireAuth = true) {
  if (!CONFIG.API_URL || CONFIG.API_URL.includes("YOUR_DEPLOYMENT_ID")) {
    throw new Error("กรุณาตั้งค่า CONFIG.API_URL เป็น URL ของ Google Apps Script Web App");
  }

  const body = {
    action,
    params,
    token: requireAuth ? SESSION.token : ""
  };

  const resp = await fetch(CONFIG.API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body)
  });

  if (!resp.ok) {
    throw new Error(`HTTP Error ${resp.status}`);
  }

  const data = await resp.json();
  if (!data.success && data.code === "UNAUTHORIZED") {
    forceRelogin(data.message || "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่");
    throw new Error(data.message || "Unauthorized");
  }

  return data;
}

function forceRelogin(msg) {
  clearSessionStorage();
  showToast(msg, "warning");
  showLoginScreen();
}

function saveSessionStorage(token, user) {
  sessionStorage.setItem(CONFIG.STORAGE_TOKEN_KEY, token || "");
  sessionStorage.setItem(CONFIG.STORAGE_USER_KEY, JSON.stringify(user || null));
}

function clearSessionStorage() {
  SESSION.token = "";
  SESSION.user = null;
  sessionStorage.removeItem(CONFIG.STORAGE_TOKEN_KEY);
  sessionStorage.removeItem(CONFIG.STORAGE_USER_KEY);
  document.body.classList.remove("is-admin");
}

/* ---------------- THEME & LAYOUT ---------------- */
function applySavedTheme() {
  const saved = localStorage.getItem(CONFIG.STORAGE_THEME_KEY) || "light";
  const isDark = saved === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  const icon = document.getElementById("theme-icon");
  if (icon) {
    icon.className = isDark ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
  }
}

function toggleTheme() {
  const nextDark = !document.body.classList.contains("dark-mode");
  document.body.classList.toggle("dark-mode", nextDark);
  localStorage.setItem(CONFIG.STORAGE_THEME_KEY, nextDark ? "dark" : "light");

  const icon = document.getElementById("theme-icon");
  if (icon) {
    icon.className = nextDark ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
  }
  renderDashboard();
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

function toggleSidebar() {
  if (window.innerWidth <= 768) {
    document.body.classList.toggle("mobile-sidebar-open");
  } else {
    document.body.classList.toggle("sidebar-collapsed");
  }
}

function closeMobileSidebar() {
  document.body.classList.remove("mobile-sidebar-open");
}

const PAGE_META = {
  "dashboard": { title: "แดชบอร์ดภาพรวม", icon: "bi-speedometer2", subtitle: "สรุปสถานะการส่งซ่อมทรัพย์สินและรายการอัปเดตล่าสุด" },
  "create-repair": { title: "สร้างใบส่งซ่อม", icon: "bi-file-earmark-plus", subtitle: "บันทึกใบส่งซ่อมทรัพย์สิน ค้นหาผู้ส่งจากรายชื่อพนักงาน และตรวจสอบสถานะทรัพย์สิน" },
  "repair-list": { title: "ประวัติการส่งซ่อม", icon: "bi-clock-history", subtitle: "ตรวจสอบและอัปเดตสถานะใบส่งซ่อม พร้อมพิมพ์เอกสารรับรอง" },
  "asset-list": { title: "ทะเบียนทรัพย์สิน", icon: "bi-pc-display", subtitle: "ข้อมูลสถานะปัจจุบันและผู้ถือครองทรัพย์สินในองค์กร" },
  "change-holder": { title: "เปลี่ยนผู้ถือครอง", icon: "bi-person-check", subtitle: "โอนย้ายผู้ถือครองทรัพย์สิน บันทึกประวัติ Snapshot และพิมพ์ใบโอนย้าย" },
  "reports": { title: "รายงาน", icon: "bi-file-earmark-bar-graph", subtitle: "กรองข้อมูลตามช่วงวันที่หรือสถานะ และส่งออกไฟล์ CSV สำหรับ Excel" },
  "master-data": { title: "จัดการข้อมูลหลัก", icon: "bi-database-gear", subtitle: "ตั้งค่าผู้ใช้งานระบบ (RBAC) ศูนย์ซ่อม และตรวจสอบรายชื่อพนักงาน" }
};

function navigateTo(pageKey, navEl = null) {
  const isAdmin = String(SESSION.user?.role || "").toLowerCase() === "admin";
  if (pageKey === "master-data" && !isAdmin) {
    showToast("เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่เข้าถึงหน้านี้ได้", "warning");
    return;
  }

  const meta = PAGE_META[pageKey] || PAGE_META.dashboard;
  document.querySelectorAll(".page-section").forEach(sec => sec.classList.remove("active"));
  const targetSec = document.getElementById(`sec-${pageKey}`);
  if (targetSec) targetSec.classList.add("active");

  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
  const activeNav = navEl || document.querySelector(`.nav-item[data-page="${pageKey}"]`);
  if (activeNav) activeNav.classList.add("active");

  const titleEl = document.getElementById("page-title");
  const iconEl = document.getElementById("top-nav-page-icon");
  const subEl = document.getElementById("hero-subtitle");
  if (titleEl) titleEl.textContent = meta.title;
  if (iconEl) iconEl.className = `bi ${meta.icon}`;
  if (subEl) subEl.textContent = meta.subtitle;

  closeMobileSidebar();

  if (pageKey === "dashboard") renderDashboard();
  if (pageKey === "create-repair") prepareCreateRepairForm();
  if (pageKey === "repair-list") renderRepairTable();
  if (pageKey === "asset-list") renderAssetTable();
  if (pageKey === "change-holder") {
    populateHolderDropdowns();
    renderTransferTable();
  }
  if (pageKey === "reports") renderReportTable();
  if (pageKey === "master-data" && isAdmin) renderMasterDataTables();
}

/* ---------------- AUTHENTICATION ---------------- */
function showLoginScreen() {
  document.getElementById("login-screen").style.display = "grid";
  const appEl = document.getElementById("app-container");
  appEl.style.display = "none";
  appEl.classList.remove("authenticated");

  const savedUser = localStorage.getItem(CONFIG.STORAGE_REMEMBER_KEY) || "";
  const userInput = document.getElementById("login-username");
  const remCheck = document.getElementById("remember-login-check");
  if (userInput && savedUser) {
    userInput.value = savedUser;
    if (remCheck) remCheck.checked = true;
  }
}

function showMainApp() {
  document.getElementById("login-screen").style.display = "none";
  const appEl = document.getElementById("app-container");
  appEl.style.display = "flex";
  appEl.classList.add("authenticated");

  const role = String(SESSION.user?.role || "staff").toLowerCase();
  document.body.classList.toggle("is-admin", role === "admin");

  const nameEl = document.getElementById("display-username");
  const roleEl = document.getElementById("display-user-role");
  if (nameEl) nameEl.textContent = SESSION.user?.full_name || SESSION.user?.username || "ผู้ใช้งาน";
  if (roleEl) roleEl.textContent = role.toUpperCase();
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("login-username")?.value.trim() || "";
  const password = document.getElementById("login-password")?.value || "";
  const remember = document.getElementById("remember-login-check")?.checked;
  const btn = document.getElementById("btn-login");

  if (!username || !password) {
    showToast("กรุณากรอกชื่อผู้ใช้งานและรหัสผ่าน", "warning");
    return;
  }

  try {
    if (btn) btn.disabled = true;
    const res = await apiRequest("login", { username, password }, false);
    if (!res.success || !res.token || !res.user) {
      showToast(res.message || "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง", "error");
      return;
    }

    SESSION.token = res.token;
    SESSION.user = res.user;
    saveSessionStorage(res.token, res.user);

    if (remember) {
      localStorage.setItem(CONFIG.STORAGE_REMEMBER_KEY, username);
    } else {
      localStorage.removeItem(CONFIG.STORAGE_REMEMBER_KEY);
    }

    document.getElementById("login-password").value = "";
    showMainApp();
    showToast(`ยินดีต้อนรับ ${res.user.full_name || res.user.username}`, "success");
    await syncData(false);
    navigateTo("dashboard");
  } catch (err) {
    showToast(err.message || "ไม่สามารถเชื่อมต่อระบบได้", "error");
  } finally {
    if (btn) btn.disabled = false;
  }
}

function handleForgotPassword() {
  Swal.fire({
    icon: "info",
    title: "ลืมรหัสผ่าน?",
    text: "กรุณาติดต่อผู้ดูแลระบบ (Admin) เพื่อรีเซ็ตรหัสผ่านหรือปลดล็อกบัญชีผู้ใช้งาน",
    confirmButtonColor: "#59B800"
  });
}

function logout() {
  clearSessionStorage();
  setApiStatus(false);
  showToast("ออกจากระบบเรียบร้อยแล้ว", "info");
  showLoginScreen();
}

/* ---------------- DATA SYNC ---------------- */
async function syncData(notify = true) {
  if (!SESSION.token) return;
  const syncIcon = document.getElementById("sync-icon");
  try {
    if (syncIcon) syncIcon.classList.add("bi-arrow-clockwise");
    const res = await apiRequest("getInitialData", {}, true);
    if (!res.success || !res.data) {
      throw new Error(res.message || "โหลดข้อมูลไม่สำเร็จ");
    }

    MASTER_DATA = {
      assets: Array.isArray(res.data.assets) ? res.data.assets : [],
      repairs: Array.isArray(res.data.repairs) ? res.data.repairs : [],
      transfers: Array.isArray(res.data.transfers) ? res.data.transfers : [],
      locations: Array.isArray(res.data.locations) ? res.data.locations : [],
      employees: Array.isArray(res.data.employees) ? res.data.employees : [],
      users: Array.isArray(res.data.users) ? res.data.users : []
    };

    setApiStatus(true);
    populateLocationDropdown();
    renderDashboard();
    renderRepairTable();
    renderAssetTable();
    populateHolderDropdowns();
    renderTransferTable();
    renderReportTable();
    if (String(SESSION.user?.role || "").toLowerCase() === "admin") {
      renderMasterDataTables();
    }

    if (notify) {
      showToast("ซิงค์ข้อมูลล่าสุดเรียบร้อยแล้ว", "success");
    }
  } catch (err) {
    setApiStatus(false);
    if (notify) {
      showToast(err.message || "ซิงค์ข้อมูลไม่สำเร็จ", "error");
    }
  } finally {
    if (syncIcon) syncIcon.classList.remove("bi-arrow-clockwise");
  }
}

/* ---------------- DASHBOARD ---------------- */
function getStatusBadgeClass(status) {
  const s = String(status || "").trim();
  if (s === "รอส่งศูนย์ซ่อม") return "badge-pending";
  if (s === "กำลังซ่อม" || s === "กำลังส่งซ่อม" || s === "ส่งซ่อม") return "badge-repairing";
  if (s === "ได้รับคืนแล้ว" || s === "พร้อมใช้งาน") return "badge-returned";
  if (s === "ตัดจำหน่าย") return "badge-scrapped";
  return "badge-pending";
}

function renderDashboard() {
  const repairs = MASTER_DATA.repairs || [];
  const total = repairs.length;
  const pending = repairs.filter(r => r.status === "รอส่งศูนย์ซ่อม").length;
  const repairing = repairs.filter(r => ["กำลังซ่อม", "กำลังส่งซ่อม", "ส่งซ่อม"].includes(r.status)).length;
  const returned = repairs.filter(r => r.status === "ได้รับคืนแล้ว").length;
  const scrapped = repairs.filter(r => r.status === "ตัดจำหน่าย").length;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setText("kpi-total", total);
  setText("kpi-pending", pending);
  setText("kpi-repairing", repairing);
  setText("kpi-returned", returned);
  setText("kpi-scrapped", scrapped);

  const recentBody = document.getElementById("dashboard-recent-table");
  if (recentBody) {
    const recent = repairs.slice(0, 8);
    if (!recent.length) {
      recentBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">ยังไม่มีรายการส่งซ่อม</td></tr>`;
    } else {
      recentBody.innerHTML = recent.map(r => `
        <tr>
          <td><strong>${escapeHtml(r.doc_no || "-")}</strong></td>
          <td>${escapeHtml(r.repair_date || "-")}</td>
          <td>${escapeHtml(r.asset_id || "-")}</td>
          <td>${escapeHtml(r.asset_detail || [r.asset_name, r.brand, r.model].filter(Boolean).join(" ") || "-")}</td>
          <td><span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status || "-")}</span></td>
        </tr>
      `).join("");
    }
  }

  renderDashboardCharts({ pending, repairing, returned, scrapped }, repairs);
}

function renderDashboardCharts(counts, repairs) {
  const isDark = document.body.classList.contains("dark-mode");
  const textColor = isDark ? "#E2E8F0" : "#1E293B";
  const gridColor = isDark ? "rgba(148,163,184,0.16)" : "rgba(15,23,42,0.08)";

  const doughnutCanvas = document.getElementById("statusChart");
  if (doughnutCanvas && typeof Chart !== "undefined") {
    if (statusChartInstance) statusChartInstance.destroy();
    const values = [counts.pending, counts.repairing, counts.returned, counts.scrapped];
    const sum = values.reduce((a, b) => a + b, 0);

    statusChartInstance = new Chart(doughnutCanvas, {
      type: "doughnut",
      data: {
        labels: ["รอส่งศูนย์ซ่อม", "กำลังซ่อม", "ได้รับคืนแล้ว", "ตัดจำหน่าย"],
        datasets: [{
          data: sum > 0 ? values : [0, 0, 0, 0],
          backgroundColor: ["#F59E0B", "#0284C7", "#59B800", "#EF4444"],
          borderWidth: 2,
          borderColor: isDark ? "#151F18" : "#FFFFFF"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: textColor, font: { family: "'Inter', 'IBM Plex Sans Thai', sans-serif", size: 12 } }
          }
        }
      }
    });
  }

  const barCanvas = document.getElementById("monthlyRepairChart");
  if (barCanvas && typeof Chart !== "undefined") {
    if (monthlyChartInstance) monthlyChartInstance.destroy();

    const yearBadge = document.getElementById("monthly-chart-year-badge");
    const targetYear = String(new Date().getFullYear());
    if (yearBadge) yearBadge.textContent = `ปี ${targetYear}`;

    const monthCounts = Array(12).fill(0);
    repairs.forEach(r => {
      const d = String(r.repair_date || "");
      const m = d.match(/^(\d{4})[-\/](\d{1,2})/);
      if (m && m[1] === targetYear) {
        const idx = parseInt(m[2], 10) - 1;
        if (idx >= 0 && idx < 12) monthCounts[idx] += 1;
      }
    });

    monthlyChartInstance = new Chart(barCanvas, {
      type: "bar",
      data: {
        labels: ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."],
        datasets: [{
          label: "จำนวนใบส่งซ่อม",
          data: monthCounts,
          backgroundColor: "#59B800",
          borderRadius: 6,
          maxBarThickness: 28
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: { color: textColor, stepSize: 1 },
            grid: { color: gridColor }
          }
        }
      }
    });
  }
}

/* ---------------- CREATE REPAIR & EMPLOYEES LOOKUP ---------------- */
function prepareCreateRepairForm() {
  const dateInput = document.getElementById("rep-date");
  if (dateInput && !dateInput.value) {
    dateInput.value = getTodayIso();
  }
  updateRepairDocNoPreview();
  validateRepairForm();
}

function updateRepairDocNoPreview() {
  const dateVal = document.getElementById("rep-date")?.value || getTodayIso();
  const dt = new Date(dateVal);
  const y = !isNaN(dt.getTime()) ? String(dt.getFullYear()).slice(-2) : String(new Date().getFullYear()).slice(-2);
  const m = !isNaN(dt.getTime()) ? String(dt.getMonth() + 1).padStart(2, "0") : String(new Date().getMonth() + 1).padStart(2, "0");

  let maxSeq = 0;
  (MASTER_DATA.repairs || []).forEach(r => {
    const doc = String(r.doc_no || "").trim();
    if (doc.startsWith(`RP-${y}`)) {
      const seq = parseInt(doc.split("-").pop(), 10);
      if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  });

  const docInput = document.getElementById("rep-doc-no");
  if (docInput) {
    docInput.value = `RP-${y}${m}-${String(maxSeq + 1).padStart(4, "0")}`;
  }
}

function lookupSenderByEmpId() {
  const empInput = document.getElementById("rep-sender-empid");
  const query = String(empInput?.value || "").trim().toLowerCase();

  if (!query) {
    showToast("กรุณากรอกรหัสพนักงานผู้ส่งก่อนค้นหา", "warning");
    return;
  }

  const foundEmp = (MASTER_DATA.employees || []).find(emp =>
    String(emp.emp_id || "").trim().toLowerCase() === query
  );

  if (foundEmp) {
    const deptText = [foundEmp.department, foundEmp.section].filter(Boolean).join(" / ") || "-";
    empInput.value = foundEmp.emp_id || "";
    document.getElementById("rep-sender-name").value = foundEmp.fullname || foundEmp.full_name || "";
    document.getElementById("rep-sender-position").value = foundEmp.position || "-";
    document.getElementById("rep-sender-mobile").value = foundEmp.phone || foundEmp.mobile || "-";
    document.getElementById("rep-sender-dept").value = deptText;
    document.getElementById("rep-sender-location").value = foundEmp.location_name || foundEmp.location_id || "-";
    showToast(`พบข้อมูลพนักงาน: ${foundEmp.fullname || foundEmp.emp_id}`, "success");
  } else {
    document.getElementById("rep-sender-name").value = "";
    document.getElementById("rep-sender-position").value = "";
    document.getElementById("rep-sender-mobile").value = "";
    document.getElementById("rep-sender-dept").value = "";
    document.getElementById("rep-sender-location").value = "";
    showToast("ไม่พบรหัสพนักงานนี้ในชีต Employees", "warning");
  }

  validateRepairForm();
}

function lookupAsset() {
  const assetInput = document.getElementById("rep-asset-id");
  const query = String(assetInput?.value || "").trim().toLowerCase();
  if (!query) {
    showToast("กรุณากรอกเลขทรัพย์สินหรือ Serial No.", "warning");
    return;
  }

  const found = (MASTER_DATA.assets || []).find(a =>
    String(a.asset_id || "").trim().toLowerCase() === query ||
    String(a.serial_no || "").trim().toLowerCase() === query
  );

  if (!found) {
    showToast("ไม่พบทรัพย์สินในทะเบียน สามารถกรอกชื่อทรัพย์สินเพิ่มเติมได้", "warning");
    validateRepairForm();
    return;
  }

  assetInput.value = found.asset_id || "";
  document.getElementById("rep-asset-name").value = found.asset_name || "";
  document.getElementById("rep-asset-category").value = found.category || found.asset_type || "-";
  document.getElementById("rep-asset-brand").value = found.brand || "-";
  document.getElementById("rep-asset-model").value = found.model || "-";
  document.getElementById("rep-asset-serial").value = found.serial_no || "-";
  document.getElementById("rep-asset-location").value = found.location || "-";
  document.getElementById("rep-asset-status").value = found.status || "-";

  const holderId = String(found.holder_id || "").trim();
  const holderName = String(found.holder_name || "").trim();
  const holderEmp = (MASTER_DATA.employees || []).find(emp =>
    (holderId && String(emp.emp_id || "").trim().toLowerCase() === holderId.toLowerCase()) ||
    (holderName && String(emp.fullname || "").trim().toLowerCase() === holderName.toLowerCase())
  );

  const holderDept = found.holder_dept ||
    (holderEmp ? ([holderEmp.department, holderEmp.section].filter(Boolean).join(" / ") || "-") : "-");

  document.getElementById("rep-holder-id").value = holderId || holderEmp?.emp_id || "-";
  document.getElementById("rep-holder-name").value = holderName || holderEmp?.fullname || "-";
  document.getElementById("rep-holder-position").value = found.holder_position || holderEmp?.position || "-";
  document.getElementById("rep-holder-dept").value = holderDept;
  document.getElementById("rep-holder-mobile").value = found.holder_mobile || holderEmp?.phone || "-";
  document.getElementById("rep-holder-location").value = holderEmp?.location_name || found.location || "-";

  checkAssetActiveRepairLock(found.asset_id);
  validateRepairForm();
}

function checkAssetActiveRepairLock(assetId) {
  const lockBox = document.getElementById("asset-lock-alert");
  const lockMsg = document.getElementById("asset-lock-msg");
  const activeStatuses = ["รอส่งศูนย์ซ่อม", "กำลังซ่อม", "กำลังส่งซ่อม", "ส่งซ่อม"];

  const activeRepair = (MASTER_DATA.repairs || []).find(r =>
    String(r.asset_id || "").trim().toLowerCase() === String(assetId || "").trim().toLowerCase() &&
    activeStatuses.includes(String(r.status || "").trim())
  );

  if (activeRepair) {
    if (lockBox) lockBox.classList.add("show");
    if (lockMsg) {
      lockMsg.textContent = `ทรัพย์สิน ${assetId} มีใบส่งซ่อมที่ยังไม่ปิดงาน (${activeRepair.doc_no} — ${activeRepair.status}) จึงไม่สามารถสร้างใบซ่อมซ้ำได้`;
    }
    return true;
  }

  if (lockBox) lockBox.classList.remove("show");
  if (lockMsg) lockMsg.textContent = "";
  return false;
}

function populateLocationDropdown() {
  const sel = document.getElementById("rep-location");
  if (!sel) return;
  const currentVal = sel.value;
  sel.innerHTML = `<option value="">-- เลือกศูนย์ซ่อม / สถานที่ --</option>`;

  (MASTER_DATA.locations || []).forEach(loc => {
    const name = loc.location_name || loc.name || "";
    if (!name) return;
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    opt.dataset.address = loc.address || "";
    opt.dataset.phone = loc.phone || "";
    sel.appendChild(opt);
  });

  if (currentVal) sel.value = currentVal;
}

function onLocationChange() {
  const sel = document.getElementById("rep-location");
  const opt = sel?.selectedOptions?.[0];
  document.getElementById("rep-location-address").value = opt?.dataset?.address || "";
  document.getElementById("rep-location-phone").value = opt?.dataset?.phone || "";
  validateRepairForm();
}

function buildCombinedRemark() {
  const checked = Array.from(document.querySelectorAll(".remark-acc-cb:checked")).map(cb => cb.value);
  const extra = String(document.getElementById("rep-remark")?.value || "").trim();
  const parts = [];
  if (checked.length) parts.push(`อุปกรณ์แนบ: ${checked.join(", ")}`);
  if (extra) parts.push(extra);
  return parts.join(" | ");
}

function validateRepairForm() {
  const assetId = String(document.getElementById("rep-asset-id")?.value || "").trim();
  const assetName = String(document.getElementById("rep-asset-name")?.value || "").trim();
  const senderName = String(document.getElementById("rep-sender-name")?.value || "").trim();
  const symptom = String(document.getElementById("rep-symptom")?.value || "").trim();
  const location = String(document.getElementById("rep-location")?.value || "").trim();
  const isLocked = checkAssetActiveRepairLock(assetId);

  const valid = !isLocked && Boolean(assetId && assetName && senderName && symptom && location);
  const btn = document.getElementById("btn-submit-repair");
  const hint = document.getElementById("repair-validation-hint");

  if (btn) btn.disabled = !valid;
  if (hint) {
    hint.classList.toggle("ready", valid);
    if (isLocked) {
      hint.innerHTML = `<i class="bi bi-lock-fill"></i> ทรัพย์สินนี้มีรายการซ่อมค้างอยู่`;
    } else if (valid) {
      hint.innerHTML = `<i class="bi bi-check-circle-fill"></i> ข้อมูลครบถ้วน พร้อมบันทึกใบส่งซ่อม`;
    } else {
      hint.innerHTML = `<i class="bi bi-exclamation-circle"></i> กรุณากรอกข้อมูลบังคับให้ครบ (รหัส/ชื่อผู้ส่ง, เลข/ชื่อทรัพย์สิน, อาการเสีย, ศูนย์ซ่อม)`;
    }
  }
}

function resetRepairForm() {
  document.getElementById("repair-form")?.reset();
  document.getElementById("rep-date").value = getTodayIso();
  document.getElementById("asset-lock-alert")?.classList.remove("show");
  updateRepairDocNoPreview();
  validateRepairForm();
}

async function submitRepair(e) {
  e.preventDefault();
  validateRepairForm();
  const btn = document.getElementById("btn-submit-repair");
  if (btn?.disabled) return;

  const assetId = document.getElementById("rep-asset-id").value.trim();
  const assetName = document.getElementById("rep-asset-name").value.trim();
  const brand = document.getElementById("rep-asset-brand").value.trim();
  const model = document.getElementById("rep-asset-model").value.trim();
  const serialNo = document.getElementById("rep-asset-serial").value.trim();

  const payload = {
    repair_date: document.getElementById("rep-date").value || getTodayIso(),
    sender_empid: document.getElementById("rep-sender-empid").value.trim(),
    sender_name: document.getElementById("rep-sender-name").value.trim(),
    sender_position: document.getElementById("rep-sender-position").value.trim(),
    sender_mobile: document.getElementById("rep-sender-mobile").value.trim(),
    sender_dept: document.getElementById("rep-sender-dept").value.trim(),
    sender_email: document.getElementById("rep-sender-location").value.trim(),
    asset_id: assetId,
    asset_name: assetName,
    asset_category: document.getElementById("rep-asset-category").value.trim(),
    brand,
    model,
    serial_no: serialNo,
    asset_detail: [assetName, brand, model, serialNo ? `S/N:${serialNo}` : ""].filter(Boolean).join(" "),
    holder_id: document.getElementById("rep-holder-id").value.trim(),
    holder_name: document.getElementById("rep-holder-name").value.trim(),
    holder_position: document.getElementById("rep-holder-position").value.trim(),
    holder_dept: document.getElementById("rep-holder-dept").value.trim(),
    holder_mobile: document.getElementById("rep-holder-mobile").value.trim(),
    holder_email: document.getElementById("rep-holder-location").value.trim(),
    symptom: document.getElementById("rep-symptom").value.trim(),
    location: document.getElementById("rep-location").value.trim(),
    location_address: document.getElementById("rep-location-address").value.trim(),
    location_phone: document.getElementById("rep-location-phone").value.trim(),
    other_eq: Array.from(document.querySelectorAll(".remark-acc-cb:checked")).map(c => c.value).join(", "),
    remark: buildCombinedRemark(),
    status: "รอส่งศูนย์ซ่อม",
    created_by: SESSION.user?.full_name || SESSION.user?.username || ""
  };

  try {
    btn.disabled = true;
    const res = await apiRequest("createRepair", { payload }, true);
    if (!res.success) {
      showToast(res.message || "บันทึกใบส่งซ่อมไม่สำเร็จ", "error");
      btn.disabled = false;
      return;
    }

    showToast(`บันทึกใบส่งซ่อมเลขที่ ${res.doc_no} เรียบร้อยแล้ว`, "success");
    resetRepairForm();
    await syncData(false);
    navigateTo("repair-list");
  } catch (err) {
    showToast(err.message || "เกิดข้อผิดพลาดระหว่างบันทึก", "error");
    btn.disabled = false;
  }
}

/* ---------------- REPAIR LIST & STATUS UPDATE ---------------- */
function renderRepairTable() {
  const tbody = document.getElementById("repair-table-body");
  if (!tbody) return;

  const q = String(document.getElementById("search-repair")?.value || "").trim().toLowerCase();
  const statusFilter = String(document.getElementById("filter-status")?.value || "").trim();

  const list = (MASTER_DATA.repairs || []).filter(r => {
    const matchStatus = !statusFilter || String(r.status || "").trim() === statusFilter;
    const hay = [r.doc_no, r.asset_id, r.asset_name, r.brand, r.model, r.holder_name, r.symptom]
      .join(" ")
      .toLowerCase();
    const matchQuery = !q || hay.includes(q);
    return matchStatus && matchQuery;
  });

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">ไม่พบรายการส่งซ่อมตามเงื่อนไข</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(r => `
    <tr>
      <td><strong>${escapeHtml(r.doc_no || "-")}</strong></td>
      <td>${escapeHtml(r.repair_date || "-")}</td>
      <td>
        <div><strong>${escapeHtml(r.asset_id || "-")}</strong> — ${escapeHtml(r.asset_name || "-")}</div>
        <div style="font-size:12px; color:var(--text-muted);">${escapeHtml([r.brand, r.model, r.serial_no].filter(Boolean).join(" / "))}</div>
      </td>
      <td>
        <div>${escapeHtml(r.holder_name || "-")}</div>
        <div style="font-size:12px; color:var(--text-muted);">${escapeHtml(r.holder_dept || "")}</div>
      </td>
      <td>${escapeHtml(r.symptom || "-")}</td>
      <td><span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status || "-")}</span></td>
      <td>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" onclick="openStatusModal('${escapeHtml(r.doc_no)}', '${escapeHtml(r.asset_id)}', '${escapeHtml(r.status)}')">
            <i class="bi bi-pencil-square"></i> อัปเดต
          </button>
          <button type="button" class="btn btn-ais btn-sm" onclick="printRepairSlip('${escapeHtml(r.doc_no)}')">
            <i class="bi bi-printer"></i> พิมพ์
          </button>
        </div>
      </td>
    </tr>
  `).join("");
}

async function openStatusModal(docNo, assetId, currentStatus) {
  const { value: formValues } = await Swal.fire({
    title: `อัปเดตสถานะ ${escapeHtml(docNo)}`,
    html: `
      <div style="text-align:left; display:flex; flex-direction:column; gap:10px; font-size:13.5px;">
        <label style="font-weight:600;">สถานะใหม่</label>
        <select id="swal-status" class="swal2-select" style="margin:0; width:100%;">
          <option value="รอส่งศูนย์ซ่อม" ${currentStatus === "รอส่งศูนย์ซ่อม" ? "selected" : ""}>รอส่งศูนย์ซ่อม</option>
          <option value="กำลังซ่อม" ${currentStatus === "กำลังซ่อม" ? "selected" : ""}>กำลังซ่อม</option>
          <option value="ได้รับคืนแล้ว" ${currentStatus === "ได้รับคืนแล้ว" ? "selected" : ""}>ได้รับคืนแล้ว</option>
          <option value="ตัดจำหน่าย" ${currentStatus === "ตัดจำหน่าย" ? "selected" : ""}>ตัดจำหน่าย</option>
        </select>
        <label style="font-weight:600;">เลขที่เอกสาร AAM (ถ้ามี)</label>
        <input id="swal-aam" class="swal2-input" style="margin:0; width:100%;" placeholder="เช่น AAM-2026-001" />
        <label style="font-weight:600;">หมายเหตุ / ผลซ่อม</label>
        <input id="swal-remark" class="swal2-input" style="margin:0; width:100%;" placeholder="ระบุรายละเอียดเพิ่มเติม..." />
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: "บันทึกสถานะ",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#59B800",
    preConfirm: () => ({
      status: document.getElementById("swal-status").value,
      aam_doc: document.getElementById("swal-aam").value.trim(),
      remark: document.getElementById("swal-remark").value.trim()
    })
  });

  if (!formValues) return;

  try {
    const res = await apiRequest("updateRepairStatus", {
      docNo,
      assetId,
      status: formValues.status,
      aam_doc: formValues.aam_doc,
      remark: formValues.remark
    }, true);

    if (!res.success) {
      showToast(res.message || "อัปเดตสถานะไม่สำเร็จ", "error");
      return;
    }

    showToast("อัปเดตสถานะเรียบร้อยแล้ว", "success");
    await syncData(false);
  } catch (err) {
    showToast(err.message || "เกิดข้อผิดพลาด", "error");
  }
}

/* ---------------- ASSET LIST (DATATABLES) ---------------- */
function renderAssetTable() {
  const tbody = document.getElementById("asset-table-body");
  if (!tbody) return;

  if (assetDataTableInstance) {
    assetDataTableInstance.destroy();
    assetDataTableInstance = null;
  }

  const assets = MASTER_DATA.assets || [];
  if (!assets.length) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:var(--text-muted);">ไม่พบข้อมูลทรัพย์สิน</td></tr>`;
    return;
  }

  tbody.innerHTML = assets.map(a => `
    <tr>
      <td></td>
      <td><strong>${escapeHtml(a.asset_id || "-")}</strong></td>
      <td>${escapeHtml(a.asset_name || "-")}</td>
      <td>${escapeHtml(a.brand || "-")}</td>
      <td>${escapeHtml(a.model || "-")}</td>
      <td>${escapeHtml(a.serial_no || "-")}</td>
      <td>${escapeHtml(a.holder_name || "-")}</td>
      <td>${escapeHtml(a.holder_dept || "-")}</td>
      <td><span class="badge ${getStatusBadgeClass(a.status)}">${escapeHtml(a.status || "พร้อมใช้งาน")}</span></td>
    </tr>
  `).join("");

  if (window.jQuery && $.fn.DataTable) {
    assetDataTableInstance = $("#asset-datatable").DataTable({
      responsive: {
        details: {
          type: "column",
          target: 0
        }
      },
      columnDefs: [
        { className: "dtr-control", orderable: false, targets: 0 }
      ],
      pageLength: 10,
      language: {
        search: "ค้นหา:",
        lengthMenu: "แสดง _MENU_ รายการ",
        info: "แสดง _START_ ถึง _END_ จาก _TOTAL_ รายการ",
        paginate: { first: "แรก", last: "สุดท้าย", next: "ถัดไป", previous: "ก่อนหน้า" },
        emptyTable: "ไม่มีข้อมูลทรัพย์สิน"
      }
    });
  }
}

/* ---------------- CHANGE HOLDER ---------------- */
function populateHolderDropdowns() {
  const assetSel = document.getElementById("ch-asset-select");
  if (assetSel) {
    assetSel.innerHTML = `<option value="">-- เลือกทรัพย์สินจากทะเบียน --</option>`;
    (MASTER_DATA.assets || []).forEach(a => {
      const opt = document.createElement("option");
      opt.value = a.asset_id;
      opt.textContent = `${a.asset_id} — ${a.asset_name} (ผู้ถือครอง: ${a.holder_name || "-"})`;
      assetSel.appendChild(opt);
    });
  }

  const holderSel = document.getElementById("ch-new-holder-select");
  if (holderSel) {
    holderSel.innerHTML = `<option value="">-- เลือกผู้ถือครองใหม่จากรายชื่อพนักงาน --</option>`;
    (MASTER_DATA.employees || []).forEach(emp => {
      const fullName = emp.fullname || emp.full_name || emp.emp_id;
      const deptText = [emp.department, emp.section].filter(Boolean).join(" / ") || emp.location_name || "";
      const opt = document.createElement("option");
      opt.value = fullName;
      opt.textContent = deptText ? `${emp.emp_id} — ${fullName} (${deptText})` : `${emp.emp_id} — ${fullName}`;
      opt.dataset.empId = emp.emp_id || "";
      opt.dataset.dept = deptText;
      opt.dataset.phone = emp.phone || emp.mobile || "";
      holderSel.appendChild(opt);
    });
  }
}

function onSelectAssetForHolderChange() {
  const assetId = document.getElementById("ch-asset-select")?.value || "";
  const found = (MASTER_DATA.assets || []).find(a => String(a.asset_id) === String(assetId));

  document.getElementById("ch-asset-name").value = found?.asset_name || "";
  document.getElementById("ch-asset-brand-model").value = [found?.brand, found?.model].filter(Boolean).join(" / ");
  document.getElementById("ch-asset-serial").value = found?.serial_no || "";
  document.getElementById("ch-old-holder").value = found?.holder_name || "";
  document.getElementById("ch-old-dept").value = found?.holder_dept || "";
  document.getElementById("ch-old-mobile").value = found?.holder_mobile || "";
}

function onSelectNewHolder() {
  const sel = document.getElementById("ch-new-holder-select");
  const opt = sel?.selectedOptions?.[0];
  document.getElementById("ch-new-dept").value = opt?.dataset?.dept || "";
  document.getElementById("ch-new-mobile").value = opt?.dataset?.phone || "";
}

async function submitChangeHolder(e) {
  e.preventDefault();
  const assetId = document.getElementById("ch-asset-select")?.value || "";
  const holderSel = document.getElementById("ch-new-holder-select");
  const holderOpt = holderSel?.selectedOptions?.[0];
  const newHolderName = holderSel?.value || "";

  if (!assetId || !newHolderName) {
    showToast("กรุณาเลือกทรัพย์สินและผู้ถือครองใหม่", "warning");
    return;
  }

  const assetObj = (MASTER_DATA.assets || []).find(a => String(a.asset_id) === String(assetId)) || {};
  const payload = {
    transfer_date: getTodayIso(),
    asset_id: assetId,
    asset_name: assetObj.asset_name || document.getElementById("ch-asset-name").value,
    brand: assetObj.brand || "",
    model: assetObj.model || "",
    serial_no: assetObj.serial_no || "",
    old_holder_id: assetObj.holder_id || "",
    old_holder_name: document.getElementById("ch-old-holder").value,
    old_holder_dept: document.getElementById("ch-old-dept").value,
    old_holder_mobile: document.getElementById("ch-old-mobile").value,
    new_holder_id: holderOpt?.dataset?.empId || "",
    new_holder_name: newHolderName,
    new_holder_dept: document.getElementById("ch-new-dept").value.trim(),
    new_holder_mobile: document.getElementById("ch-new-mobile").value.trim(),
    reason: document.getElementById("ch-reason").value.trim(),
    transferred_by: SESSION.user?.full_name || SESSION.user?.username || ""
  };

  try {
    const res = await apiRequest("saveHolderTransfer", { payload }, true);
    if (!res.success) {
      showToast(res.message || "บันทึกการโอนย้ายไม่สำเร็จ", "error");
      return;
    }

    showToast(`บันทึกใบโอนย้าย ${res.doc_no} เรียบร้อยแล้ว`, "success");
    document.getElementById("change-holder-form").reset();
    await syncData(false);
  } catch (err) {
    showToast(err.message || "เกิดข้อผิดพลาด", "error");
  }
}

function renderTransferTable() {
  const tbody = document.getElementById("transfer-history-body");
  if (!tbody) return;

  const list = MASTER_DATA.transfers || [];
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">ยังไม่มีประวัติการเปลี่ยนผู้ถือครอง</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(t => `
    <tr>
      <td>${escapeHtml(t.transfer_date || "-")}</td>
      <td><strong>${escapeHtml(t.asset_id || "-")}</strong> — ${escapeHtml(t.asset_name || "-")}</td>
      <td>${escapeHtml(t.old_holder_name || "-")} <span style="color:var(--text-muted);">(${escapeHtml(t.old_holder_dept || "-")})</span></td>
      <td><strong>${escapeHtml(t.new_holder_name || "-")}</strong> <span style="color:var(--text-muted);">(${escapeHtml(t.new_holder_dept || "-")})</span></td>
      <td>${escapeHtml(t.reason || "-")}</td>
      <td>${escapeHtml(t.transferred_by || "-")}</td>
      <td>
        <button type="button" class="btn btn-ais btn-sm" onclick="printTransferSlip('${escapeHtml(t.doc_no || t.transfer_id || "")}')">
          <i class="bi bi-printer"></i> พิมพ์
        </button>
      </td>
    </tr>
  `).join("");
}

/* ---------------- REPORTS & EXPORT CSV ---------------- */
function getFilteredReportRows() {
  const type = document.getElementById("rep-filter-type")?.value || "repairs";
  const fromDate = document.getElementById("rep-filter-from")?.value || "";
  const toDate = document.getElementById("rep-filter-to")?.value || "";
  const statusFilter = document.getElementById("rep-filter-status")?.value || "";

  if (type === "transfers") {
    return (MASTER_DATA.transfers || []).filter(t => {
      const d = String(t.transfer_date || "");
      if (fromDate && d && d < fromDate) return false;
      if (toDate && d && d > toDate) return false;
      return true;
    });
  }

  return (MASTER_DATA.repairs || []).filter(r => {
    const d = String(r.repair_date || "");
    if (fromDate && d && d < fromDate) return false;
    if (toDate && d && d > toDate) return false;
    if (statusFilter && String(r.status || "").trim() !== statusFilter) return false;
    return true;
  });
}

function renderReportTable() {
  const thead = document.getElementById("report-table-head");
  const tbody = document.getElementById("report-table-body");
  if (!thead || !tbody) return;

  const type = document.getElementById("rep-filter-type")?.value || "repairs";
  const rows = getFilteredReportRows();

  if (type === "transfers") {
    thead.innerHTML = `
      <tr>
        <th>เลขที่เอกสาร</th>
        <th>วันที่โอนย้าย</th>
        <th>เลขทรัพย์สิน</th>
        <th>ชื่อทรัพย์สิน</th>
        <th>ผู้ถือครองเดิม</th>
        <th>ผู้ถือครองใหม่</th>
        <th>หน่วยงานใหม่</th>
        <th>เหตุผล</th>
      </tr>
    `;
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted);">ไม่พบข้อมูลรายงาน</td></tr>`;
      return;
    }
    tbody.innerHTML = rows.map(t => `
      <tr>
        <td><strong>${escapeHtml(t.doc_no || "-")}</strong></td>
        <td>${escapeHtml(t.transfer_date || "-")}</td>
        <td>${escapeHtml(t.asset_id || "-")}</td>
        <td>${escapeHtml(t.asset_name || "-")}</td>
        <td>${escapeHtml(t.old_holder_name || "-")}</td>
        <td>${escapeHtml(t.new_holder_name || "-")}</td>
        <td>${escapeHtml(t.new_holder_dept || "-")}</td>
        <td>${escapeHtml(t.reason || "-")}</td>
      </tr>
    `).join("");
    return;
  }

  thead.innerHTML = `
    <tr>
      <th>เลขที่เอกสาร</th>
      <th>วันที่ส่งซ่อม</th>
      <th>เลขทรัพย์สิน</th>
      <th>ชื่อทรัพย์สิน</th>
      <th>ผู้ถือครอง (ณ วันซ่อม)</th>
      <th>ศูนย์ซ่อม</th>
      <th>อาการเสีย</th>
      <th>สถานะ</th>
    </tr>
  `;
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted);">ไม่พบข้อมูลรายงาน</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td><strong>${escapeHtml(r.doc_no || "-")}</strong></td>
      <td>${escapeHtml(r.repair_date || "-")}</td>
      <td>${escapeHtml(r.asset_id || "-")}</td>
      <td>${escapeHtml(r.asset_name || "-")}</td>
      <td>${escapeHtml(r.holder_name || "-")}</td>
      <td>${escapeHtml(r.location || "-")}</td>
      <td>${escapeHtml(r.symptom || "-")}</td>
      <td><span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status || "-")}</span></td>
    </tr>
  `).join("");
}

function exportReportCsv() {
  const type = document.getElementById("rep-filter-type")?.value || "repairs";
  const rows = getFilteredReportRows();
  if (!rows.length) {
    showToast("ไม่มีข้อมูลสำหรับส่งออก CSV", "warning");
    return;
  }

  const headers = type === "transfers"
    ? ["doc_no", "transfer_date", "asset_id", "asset_name", "old_holder_name", "new_holder_name", "new_holder_dept", "reason", "transferred_by"]
    : ["doc_no", "repair_date", "asset_id", "asset_name", "brand", "model", "serial_no", "holder_name", "holder_dept", "location", "symptom", "status"];

  const csvLines = [
    headers.join(","),
    ...rows.map(row => headers.map(h => {
      const cell = String(row[h] ?? "").replace(/"/g, '""');
      return `"${cell}"`;
    }).join(","))
  ];

  const bom = "\uFEFF";
  const blob = new Blob([bom + csvLines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `bbfmn-${type}-${getTodayIso()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast("ส่งออกไฟล์ CSV เรียบร้อยแล้ว", "success");
}

/* ---------------- MASTER DATA (ADMIN) ---------------- */
let empCurrentPage = 1;

function resetEmployeePageAndRender() {
  empCurrentPage = 1;
  renderEmployeesTable();
}

function goEmployeePage(page) {
  empCurrentPage = Math.max(1, page);
  renderEmployeesTable();
}

function renderMasterDataTables() {
  const usersBody = document.getElementById("master-users-table");
  if (usersBody) {
    const currentUser = String(SESSION.user?.username || "").trim().toLowerCase();
    usersBody.innerHTML = (MASTER_DATA.users || []).map(u => {
      const uname = u.username || "";
      const isSelf = uname.trim().toLowerCase() === currentUser;
      return `
        <tr>
          <td><strong>${escapeHtml(uname || "-")}</strong></td>
          <td>${escapeHtml(u.emp_id || "-")}</td>
          <td>${escapeHtml(u.full_name || "-")}</td>
          <td>${escapeHtml(u.department || "-")}</td>
          <td><span class="badge badge-repairing">${escapeHtml(u.role || "staff")}</span></td>
          <td>${escapeHtml(u.status || "active")}</td>
          <td>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" onclick="openChangeUserPasswordModal('${escapeHtml(uname)}')">
                <i class="bi bi-key"></i> เปลี่ยนรหัส
              </button>
              <button type="button" class="btn btn-outline btn-sm" onclick="sendResetPasswordLink('${escapeHtml(uname)}')">
                <i class="bi bi-link-45deg"></i> ส่งลิงก์ Reset
              </button>
              <button type="button" class="btn btn-outline btn-sm" style="color:#DC2626; border-color:#FCA5A5;" ${isSelf ? "disabled" : ""} onclick="confirmDeleteUser('${escapeHtml(uname)}')">
                <i class="bi bi-trash"></i> ลบ
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  const locBody = document.getElementById("master-locations-table");
  if (locBody) {
    locBody.innerHTML = (MASTER_DATA.locations || []).map(l => `
      <tr>
        <td><strong>${escapeHtml(l.location_name || "-")}</strong></td>
        <td>${escapeHtml(l.address || "-")}</td>
        <td>${escapeHtml(l.phone || "-")}</td>
      </tr>
    `).join("");
  }

  renderEmployeesTable();
}

function renderEmployeesTable() {
  const empBody = document.getElementById("master-employees-table");
  const pagerBar = document.getElementById("emp-pagination-bar");
  if (!empBody) return;

  const pageSize = parseInt(document.getElementById("emp-page-size")?.value || "10", 10);
  const query = String(document.getElementById("emp-search-input")?.value || "").trim().toLowerCase();

  const filtered = (MASTER_DATA.employees || []).filter(emp => {
    if (!query) return true;
    const hay = [
      emp.emp_id, emp.fullname, emp.position,
      emp.section, emp.department, emp.phone,
      emp.location_id, emp.location_name
    ].join(" ").toLowerCase();
    return hay.includes(query);
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (empCurrentPage > totalPages) empCurrentPage = totalPages;

  const startIdx = (empCurrentPage - 1) * pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + pageSize);

  if (!pageItems.length) {
    empBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">ไม่พบข้อมูลพนักงาน</td></tr>`;
  } else {
    empBody.innerHTML = pageItems.map(emp => {
      const secDept = [emp.section, emp.department].filter(Boolean).join(" / ") || "-";
      const locText = [emp.location_id, emp.location_name].filter(Boolean).join(" - ") || "-";
      return `
        <tr>
          <td><strong>${escapeHtml(emp.emp_id || "-")}</strong></td>
          <td>${escapeHtml(emp.fullname || "-")}</td>
          <td>${escapeHtml(emp.position || "-")}</td>
          <td>${escapeHtml(secDept)}</td>
          <td>${escapeHtml(emp.phone || "-")}</td>
          <td>${escapeHtml(locText)}</td>
        </tr>
      `;
    }).join("");
  }

  if (pagerBar) {
    const showFrom = totalItems === 0 ? 0 : startIdx + 1;
    const showTo = Math.min(totalItems, startIdx + pageSize);
    pagerBar.innerHTML = `
      <div>แสดง ${showFrom} ถึง ${showTo} จากทั้งหมด ${totalItems} รายการ (หน้า ${empCurrentPage}/${totalPages})</div>
      <div style="display:flex; gap:6px;">
        <button type="button" class="btn btn-outline btn-sm" ${empCurrentPage <= 1 ? "disabled" : ""} onclick="goEmployeePage(${empCurrentPage - 1})">
          <i class="bi bi-chevron-left"></i> ก่อนหน้า
        </button>
        <button type="button" class="btn btn-outline btn-sm" ${empCurrentPage >= totalPages ? "disabled" : ""} onclick="goEmployeePage(${empCurrentPage + 1})">
          ถัดไป <i class="bi bi-chevron-right"></i>
        </button>
      </div>
    `;
  }
}

async function openChangeUserPasswordModal(username) {
  const { value: newPassword } = await Swal.fire({
    title: `เปลี่ยนรหัสผ่าน: ${escapeHtml(username)}`,
    input: "password",
    inputLabel: "กรอกรหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร)",
    inputPlaceholder: "รหัสผ่านใหม่",
    showCancelButton: true,
    confirmButtonText: "บันทึกรหัสผ่าน",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#59B800",
    inputValidator: (val) => {
      if (!val || val.trim().length < 4) return "กรุณากรอกรหัสผ่านอย่างน้อย 4 ตัวอักษร";
    }
  });
  if (!newPassword) return;

  try {
    const res = await apiRequest("resetUserPassword", { username, newPassword: newPassword.trim() }, true);
    if (!res.success) return showToast(res.message || "เปลี่ยนรหัสผ่านไม่สำเร็จ", "error");
    showToast(`เปลี่ยนรหัสผ่านของ ${username} เรียบร้อยแล้ว`, "success");
  } catch (err) {
    showToast(err.message || "เกิดข้อผิดพลาด", "error");
  }
}

async function sendResetPasswordLink(username) {
  try {
    const baseUrl = window.location.origin + window.location.pathname;
    const res = await apiRequest("generateResetLink", { username, baseUrl }, true);
    if (!res.success) return showToast(res.message || "สร้างลิงก์ Reset ไม่สำเร็จ", "error");

    await Swal.fire({
      icon: "success",
      title: `สร้างลิงก์ Reset สำหรับ ${escapeHtml(username)}`,
      html: `
        <div style="text-align:left; font-size:13px;">
          <div style="margin-bottom:6px;">
            ${res.emailed
              ? `ส่งอีเมลไปยัง <strong>${escapeHtml(res.email)}</strong> แล้ว`
              : `ยังไม่ได้ส่งอีเมล (คัดลอกลิงก์ด้านล่างส่งให้ผู้ใช้ได้เลย):`}
          </div>
          <input type="text" readonly class="swal2-input" style="margin:0; width:100%; font-size:12px;" value="${escapeHtml(res.resetLink)}" onclick="this.select()" />
          <div style="margin-top:6px; color:#64748B;">รหัสยืนยัน: <strong>${escapeHtml(res.resetCode)}</strong> (หมดอายุใน 1 ชั่วโมง)</div>
        </div>
      `,
      confirmButtonColor: "#59B800"
    });
  } catch (err) {
    showToast(err.message || "เกิดข้อผิดพลาด", "error");
  }
}

async function confirmDeleteUser(username) {
  const check = await Swal.fire({
    icon: "warning",
    title: `ยืนยันการลบผู้ใช้งาน "${escapeHtml(username)}"?`,
    text: "บัญชีนี้จะถูกลบออกจากชีต Users และไม่สามารถเข้าสู่ระบบได้อีก",
    showCancelButton: true,
    confirmButtonText: "ยืนยันลบ",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#DC2626"
  });
  if (!check.isConfirmed) return;

  try {
    const res = await apiRequest("deleteUser", { username }, true);
    if (!res.success) return showToast(res.message || "ลบผู้ใช้งานไม่สำเร็จ", "error");
    showToast(`ลบผู้ใช้งาน ${username} เรียบร้อยแล้ว`, "success");
    await syncData(false);
  } catch (err) {
    showToast(err.message || "เกิดข้อผิดพลาด", "error");
  }
}

async function openAddEmployeeModal() {
  if (String(SESSION.user?.role || "").toLowerCase() !== "admin") {
    showToast("เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น", "warning");
    return;
  }

  const { value } = await Swal.fire({
    title: "เพิ่มพนักงานใหม่ (ชีต Employees)",
    html: `
      <div style="text-align:left; display:flex; flex-direction:column; gap:8px; font-size:13px;">
        <input id="m-e-id" class="swal2-input" style="margin:0; width:100%;" placeholder="รหัสพนักงาน (emp_id) *" />
        <input id="m-e-name" class="swal2-input" style="margin:0; width:100%;" placeholder="ชื่อ-นามสกุล (fullname) *" />
        <input id="m-e-pos" class="swal2-input" style="margin:0; width:100%;" placeholder="ตำแหน่ง (position)" />
        <input id="m-e-phone" class="swal2-input" style="margin:0; width:100%;" placeholder="เบอร์โทรศัพท์ (phone)" />
        <input id="m-e-sec" class="swal2-input" style="margin:0; width:100%;" placeholder="ส่วนงาน (section)" />
        <input id="m-e-dept" class="swal2-input" style="margin:0; width:100%;" placeholder="แผนก / สังกัด (department)" />
        <input id="m-e-loc-id" class="swal2-input" style="margin:0; width:100%;" placeholder="รหัสสถานที่ (location_id)" />
        <input id="m-e-loc-name" class="swal2-input" style="margin:0; width:100%;" placeholder="ชื่อสถานที่ปฏิบัติงาน (location_name)" />
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: "บันทึกพนักงาน",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#59B800",
    preConfirm: () => ({
      emp_id: document.getElementById("m-e-id").value.trim(),
      fullname: document.getElementById("m-e-name").value.trim(),
      position: document.getElementById("m-e-pos").value.trim(),
      phone: document.getElementById("m-e-phone").value.trim(),
      section: document.getElementById("m-e-sec").value.trim(),
      department: document.getElementById("m-e-dept").value.trim(),
      location_id: document.getElementById("m-e-loc-id").value.trim(),
      location_name: document.getElementById("m-e-loc-name").value.trim()
    })
  });
  if (!value) return;

  try {
    const res = await apiRequest("addEmployee", { payload: value }, true);
    if (!res.success) return showToast(res.message || "เพิ่มพนักงานไม่สำเร็จ", "error");
    showToast(`เพิ่มพนักงาน ${value.fullname} เรียบร้อยแล้ว`, "success");
    await syncData(false);
  } catch (err) {
    showToast(err.message || "เกิดข้อผิดพลาด", "error");
  }
}

async function openAddMasterModal(kind) {
  if (String(SESSION.user?.role || "").toLowerCase() !== "admin") {
    showToast("เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น", "warning");
    return;
  }

  if (kind === "user") {
    const { value } = await Swal.fire({
      title: "เพิ่มผู้ใช้งานระบบ (ชีต Users)",
      html: `
        <div style="text-align:left; display:flex; flex-direction:column; gap:8px; font-size:13px;">
          <input id="m-u-username" class="swal2-input" style="margin:0; width:100%;" placeholder="Username *" />
          <input id="m-u-password" type="password" class="swal2-input" style="margin:0; width:100%;" placeholder="รหัสผ่านเริ่มต้น *" />
          <input id="m-u-empid" class="swal2-input" style="margin:0; width:100%;" placeholder="รหัสพนักงาน (emp_id)" />
          <input id="m-u-fullname" class="swal2-input" style="margin:0; width:100%;" placeholder="ชื่อ-นามสกุล *" />
          <input id="m-u-dept" class="swal2-input" style="margin:0; width:100%;" placeholder="สังกัด / แผนก" />
          <select id="m-u-role" class="swal2-select" style="margin:0; width:100%;">
            <option value="staff">staff</option>
            <option value="admin">admin</option>
          </select>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "บันทึก",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#59B800",
      preConfirm: () => ({
        username: document.getElementById("m-u-username").value.trim(),
        password: document.getElementById("m-u-password").value,
        emp_id: document.getElementById("m-u-empid").value.trim(),
        full_name: document.getElementById("m-u-fullname").value.trim(),
        department: document.getElementById("m-u-dept").value.trim(),
        role: document.getElementById("m-u-role").value
      })
    });
    if (!value) return;
    const res = await apiRequest("addUser", { payload: value }, true);
    if (!res.success) return showToast(res.message || "เพิ่มผู้ใช้งานไม่สำเร็จ", "error");
    showToast("เพิ่มผู้ใช้งานระบบเรียบร้อยแล้ว", "success");
    await syncData(false);
    return;
  }

  if (kind === "location") {
    const { value } = await Swal.fire({
      title: "เพิ่มศูนย์ซ่อม / สถานที่",
      html: `
        <div style="text-align:left; display:flex; flex-direction:column; gap:8px; font-size:13px;">
          <input id="m-l-name" class="swal2-input" style="margin:0; width:100%;" placeholder="ชื่อศูนย์ซ่อม / สถานที่ *" />
          <input id="m-l-addr" class="swal2-input" style="margin:0; width:100%;" placeholder="ที่อยู่" />
          <input id="m-l-phone" class="swal2-input" style="margin:0; width:100%;" placeholder="เบอร์โทรศัพท์" />
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "บันทึก",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#59B800",
      preConfirm: () => ({
        location_name: document.getElementById("m-l-name").value.trim(),
        address: document.getElementById("m-l-addr").value.trim(),
        phone: document.getElementById("m-l-phone").value.trim()
      })
    });
    if (!value) return;
    const res = await apiRequest("addLocation", { payload: value }, true);
    if (!res.success) return showToast(res.message || "เพิ่มสถานที่ไม้สำเร็จ", "error");
    showToast("เพิ่มศูนย์ซ่อม / สถานที่เรียบร้อยแล้ว", "success");
    await syncData(false);
  }
}

/* ---------------- PRINT A4 HALF-SHEET (ต้นฉบับ / สำเนา) ---------------- */
function buildHalfSlipHtml(title, copyLabel, metaLeft, metaRight, rowsHtml, signLabels) {
  return `
    <div class="print-half-slip">
      <div>
        <div class="print-slip-header">
          <div>
            <div class="print-slip-title">${escapeHtml(title)}</div>
            <div style="font-size:9pt; color:#475569;">${escapeHtml(metaLeft)}</div>
          </div>
          <div style="text-align:right;">
            <span class="print-copy-tag">${escapeHtml(copyLabel)}</span>
            <div style="font-size:9pt; color:#334155; margin-top:2px;">${escapeHtml(metaRight)}</div>
          </div>
        </div>
        <div class="print-info-grid">${rowsHtml}</div>
      </div>
      <div class="print-sign-grid">
        ${signLabels.map(lbl => `
          <div>
            <div class="print-sign-line"></div>
            <div>(${escapeHtml(lbl)})</div>
            <div style="font-size:8.5pt; color:#64748B;">วันที่ ...../...../........</div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function printRepairSlip(docNo) {
  const r = (MASTER_DATA.repairs || []).find(item => String(item.doc_no) === String(docNo));
  if (!r) {
    showToast("ไม่พบข้อมูลใบส่งซ่อมสำหรับพิมพ์", "warning");
    return;
  }

  const rowsHtml = `
    <div><strong>เลขที่เอกสาร:</strong> ${escapeHtml(r.doc_no || "-")}</div>
    <div><strong>วันที่ส่งซ่อม:</strong> ${escapeHtml(r.repair_date || "-")}</div>
    <div><strong>ผู้ส่งมอบ:</strong> ${escapeHtml(r.sender_name || "-")} (${escapeHtml(r.sender_empid || "-")})</div>
    <div><strong>หน่วยงานผู้ส่ง:</strong> ${escapeHtml(r.sender_dept || "-")}</div>
    <div><strong>ทรัพย์สิน:</strong> ${escapeHtml(r.asset_id || "-")} — ${escapeHtml(r.asset_name || "-")}</div>
    <div><strong>ยี่ห้อ / รุ่น / S/N:</strong> ${escapeHtml([r.brand, r.model, r.serial_no].filter(Boolean).join(" / ") || "-")}</div>
    <div><strong>ผู้ถือครอง (ณ วันซ่อม):</strong> ${escapeHtml(r.holder_name || "-")}</div>
    <div><strong>ศูนย์ซ่อม:</strong> ${escapeHtml(r.location || "-")}</div>
    <div style="grid-column:1 / -1;"><strong>อาการเสีย:</strong> ${escapeHtml(r.symptom || "-")}</div>
    <div style="grid-column:1 / -1;"><strong>อุปกรณ์แนบ / หมายเหตุ:</strong> ${escapeHtml(r.remark || "-")}</div>
  `;

  const printArea = document.getElementById("print-area");
  printArea.innerHTML = `
    <div class="print-a4-sheet">
      ${buildHalfSlipHtml("BBFMN Portal V.1.0 — ใบส่งซ่อมทรัพย์สิน", "ต้นฉบับ", "by P.Thapwarit", `สถานะ: ${r.status || ""}`, rowsHtml, ["ผู้ส่งมอบทรัพย์สิน", "ผู้รับมอบ / ศูนย์ซ่อม", "ผู้รับคืนทรัพย์สิน"])}
      <div class="print-cut-line">✂ ---------------------------------------- ตัดตามรอยปะ ---------------------------------------- ✂</div>
      ${buildHalfSlipHtml("BBFMN Portal V.1.0 — ใบส่งซ่อมทรัพย์สิน", "สำเนา", "by P.Thapwarit", `สถานะ: ${r.status || ""}`, rowsHtml, ["ผู้ส่งมอบทรัพย์สิน", "ผู้รับมอบ / ศูนย์ซ่อม", "ผู้รับคืนทรัพย์สิน"])}
    </div>
  `;
  window.print();
}

function printTransferSlip(docNo) {
  const t = (MASTER_DATA.transfers || []).find(item => String(item.doc_no || item.transfer_id) === String(docNo));
  if (!t) {
    showToast("ไม่พบข้อมูลใบโอนย้ายสำหรับพิมพ์", "warning");
    return;
  }

  const rowsHtml = `
    <div><strong>เลขที่ใบโอนย้าย:</strong> ${escapeHtml(t.doc_no || t.transfer_id || "-")}</div>
    <div><strong>วันที่โอนย้าย:</strong> ${escapeHtml(t.transfer_date || "-")}</div>
    <div><strong>ทรัพย์สิน:</strong> ${escapeHtml(t.asset_id || "-")} — ${escapeHtml(t.asset_name || "-")}</div>
    <div><strong>ยี่ห้อ / รุ่น / S/N:</strong> ${escapeHtml([t.brand, t.model, t.serial_no].filter(Boolean).join(" / ") || "-")}</div>
    <div><strong>ผู้ถือครองเดิม:</strong> ${escapeHtml(t.old_holder_name || "-")} (${escapeHtml(t.old_holder_dept || "-")})</div>
    <div><strong>ผู้ถือครองใหม่:</strong> ${escapeHtml(t.new_holder_name || "-")} (${escapeHtml(t.new_holder_dept || "-")})</div>
    <div style="grid-column:1 / -1;"><strong>เหตุผลการโอนย้าย:</strong> ${escapeHtml(t.reason || "-")}</div>
    <div style="grid-column:1 / -1;"><strong>ผู้ดำเนินการ:</strong> ${escapeHtml(t.transferred_by || "-")}</div>
  `;

  const printArea = document.getElementById("print-area");
  printArea.innerHTML = `
    <div class="print-a4-sheet">
      ${buildHalfSlipHtml("BBFMN Portal V.1.0 — ใบโอนย้ายผู้ถือครองทรัพย์สิน", "ต้นฉบับ", "by P.Thapwarit", `วันที่: ${t.transfer_date || ""}`, rowsHtml, ["ผู้ส่งมอบทรัพย์สิน", "ผู้รับมอบทรัพย์สิน", "ผู้อนุมัติ / ผู้บันทึก"])}
      <div class="print-cut-line">✂ ---------------------------------------- ตัดตามรอยปะ ---------------------------------------- ✂</div>
      ${buildHalfSlipHtml("BBFMN Portal V.1.0 — ใบโอนย้ายผู้ถือครองทรัพย์สิน", "สำเนา", "by P.Thapwarit", `วันที่: ${t.transfer_date || ""}`, rowsHtml, ["ผู้ส่งมอบทรัพย์สิน", "ผู้รับมอบทรัพย์สิน", "ผู้อนุมัติ / ผู้บันทึก"])}
    </div>
  `;
  window.print();
}

/* ---------------- INIT ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  applySavedTheme();

  document.getElementById("toggle-password-btn")?.addEventListener("click", () => {
    const pwdInput = document.getElementById("login-password");
    const icon = document.querySelector("#toggle-password-btn i");
    if (!pwdInput) return;
    const isPwd = pwdInput.type === "password";
    pwdInput.type = isPwd ? "text" : "password";
    if (icon) icon.className = isPwd ? "bi bi-eye-slash" : "bi bi-eye";
  });

  document.getElementById("sidebar-backdrop")?.addEventListener("click", closeMobileSidebar);

  ["rep-date"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", () => {
      updateRepairDocNoPreview();
      validateRepairForm();
    });
  });

  ["rep-asset-id", "rep-asset-name", "rep-sender-name", "rep-symptom", "rep-location"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", validateRepairForm);
    document.getElementById(id)?.addEventListener("change", validateRepairForm);
  });

  const savedToken = sessionStorage.getItem(CONFIG.STORAGE_TOKEN_KEY) || "";
  const savedUserRaw = sessionStorage.getItem(CONFIG.STORAGE_USER_KEY) || "";

  if (savedToken && savedUserRaw) {
    try {
      SESSION.token = savedToken;
      SESSION.user = JSON.parse(savedUserRaw);
      showMainApp();
      syncData(false).then(() => navigateTo("dashboard"));
      return;
    } catch (_) {
      clearSessionStorage();
    }
  }

  showLoginScreen();
});
