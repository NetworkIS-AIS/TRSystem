(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- visionOS DARK / LIGHT & FONT ENGINE ---------- */
  const THEME_STORAGE_KEY = 'bbfmn_vision_theme';
  const FONT_STORAGE_KEY = 'bbfmn_font_family';
  const DEFAULT_THEME = 'dark';
  const DEFAULT_FONT = 'Prompt';
  const ALLOWED_FONTS = [
    'Prompt',
    'Sarabun',
    'Kanit',
    'Bai Jamjuree',
    'IBM Plex Sans Thai',
    'Noto Sans Thai'
  ];

  function getActiveTheme() {
    return document.documentElement.getAttribute('data-theme') || DEFAULT_THEME;
  }

  function getActiveFont() {
    return localStorage.getItem(FONT_STORAGE_KEY) || DEFAULT_FONT;
  }

  function syncAppearanceLabels(theme = getActiveTheme(), fontName = getActiveFont()) {
    const modeLabel = theme === 'light' ? 'Light' : 'Dark';
    if ($('#appearanceBtnLabel')) $('#appearanceBtnLabel').textContent = `${modeLabel} · ${fontName}`;
    if ($('#activeThemeName')) $('#activeThemeName').textContent = modeLabel;
    if ($('#loginThemeLabel')) $('#loginThemeLabel').textContent = `${modeLabel} Mode`;
  }

  function applyVisionTheme(themeName, persist = true, rebuildCharts = true) {
    const theme = themeName === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);

    if (persist) {
      try { localStorage.setItem(THEME_STORAGE_KEY, theme); } catch {}
    }

    $$('[data-set-theme]').forEach(btn => {
      btn.classList.toggle('is-selected', btn.dataset.setTheme === theme);
    });

    syncAppearanceLabels(theme, getActiveFont());

    if (rebuildCharts) {
      render3DDonut();
      rebuildHomeBarChart();
    }
  }

  function applyAppFont(fontName, persist = true, rebuildCharts = true) {
    const selected = ALLOWED_FONTS.includes(fontName) ? fontName : DEFAULT_FONT;
    const stack = `"${selected}", "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
    document.documentElement.style.setProperty('--app-font', stack);

    if (persist) {
      try { localStorage.setItem(FONT_STORAGE_KEY, selected); } catch {}
    }

    $$('#fontPicker .font-option').forEach(btn => {
      btn.classList.toggle('is-selected', btn.dataset.font === selected);
    });

    if ($('#activeFontName')) $('#activeFontName').textContent = selected;
    syncAppearanceLabels(getActiveTheme(), selected);

    if (rebuildCharts) {
      render3DDonut();
      rebuildHomeBarChart();
    }
  }

  /* ---------- Supabase Config & State ---------- */
  const SUPABASE_URL = 'https://fsxyvpcamnskexkrflpi.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZzeHl2cGNhbW5za2V4a3JmbHBpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjA2MTAsImV4cCI6MjExMTc5NjYxMH0.gLqkBY4C1WmhszzhZTUvOU6hXK5tx4b4vhml2Pw0XaM';
  const STORAGE_QUOTA_GB = 1.0;
  const STORAGE_QUOTA_BYTES = STORAGE_QUOTA_GB * 1024 * 1024 * 1024;

  const hasValidConfig =
    Boolean(window.supabase) &&
    !SUPABASE_URL.includes('YOUR-PROJECT-REF') &&
    !SUPABASE_ANON_KEY.includes('YOUR-SUPABASE-ANON-KEY');

  const supabaseClient = hasValidConfig
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  const authState = {
    session: null,
    employee: null,
    isTransitioning: false,
    shellInitialized: false
  };

  /* ---------- Icons ---------- */
  const ICON = {
    leaf: '<path d="M5.2 14.2C4.4 9.6 8.6 5.2 19 4.6c.4 9.6-3.6 14.6-9.4 14.6-2.3 0-4.1-1.9-4.4-5z"/><path d="M4.5 20.2c2.5-5.2 6-8.8 11-11.4"/>',
    open: '<rect x="3.5" y="4.5" width="17" height="15" rx="3.2"/><path d="M9.2 4.7v14.6"/><path d="m13.2 9.6 2.4 2.4-2.4 2.4"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.2"/><path d="m15.4 15.4 4.4 4.4"/>',
    home: '<path d="M4 10.6 12 4l8 6.6v7.9a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 18.5z"/><path d="M9.4 14.2c.7.9 1.6 1.4 2.6 1.4s1.9-.5 2.6-1.4"/>',
    measure: '<g transform="rotate(45 12 12)"><rect x="9.4" y="2.4" width="5.2" height="19.2" rx="1.4"/><path d="M9.4 6.4h2.2M9.4 10.2h2.8M9.4 14h2.2M9.4 17.8h2.8"/></g><g transform="rotate(-45 12 12)"><path d="M10 3.4h4v12.6l-2 3.8-2-3.8z"/><path d="M10 7.4h4"/></g>',
    analyze: '<path d="M3.8 3.8v14.6a1.8 1.8 0 0 0 1.8 1.8h14.6"/><path d="m18.6 8.6-5 5-3.6-3.6-3.4 3.6"/>',
    reduce: '<rect x="3.6" y="4.6" width="4.2" height="14.8" rx="1.3"/><rect x="9.6" y="9" width="4.2" height="10.4" rx="1.3"/><circle cx="18.2" cy="16.8" r="2.4"/>',
    report: '<rect x="4.2" y="3.6" width="15.6" height="16.8" rx="3"/><path d="M8.2 8.4h7.6M8.2 12h7.6M8.2 15.6h4.4"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13"/><path d="M4.5 12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8"/>',
    chevD: '<path d="m6 9.5 6 6 6-6"/>',
    bars: '<path d="M5 20V10M12 20V4M19 20v-7"/>'
  };
  const svg = n => `<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;
  const fillIcons = (root = document) => {
    $$('[data-i]', root).forEach(el => { if (!el.firstChild) el.innerHTML = svg(el.dataset.i); });
  };
  fillIcons();

  /* ---------- Live Clock ---------- */
  function updateLiveClock() {
    const el = $('#liveClockText');
    if (!el) return;
    const now = new Date();
    const datePart = now.toLocaleDateString('th-TH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const timePart = now.toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    el.textContent = `${datePart} · ${timePart}`;
  }
  updateLiveClock();
  setInterval(updateLiveClock, 15000);

  /* ---------- เมนูหลัก + ซ่อนส่วนที่เอาออก ---------- */
  function resolveMainMenuTitle(title) {
    const subToMain = {
      'อุปกรณ์คงเหลือ': 'ระบบคลัง & เบิก-ยืม',
      'เบิก-ยืม-คืน': 'ระบบคลัง & เบิก-ยืม',
      'ประวัติเบิก-ยืม-คืน': 'ระบบคลัง & เบิก-ยืม',
      'เพิ่มอุปกรณ์ในคลัง': 'ระบบคลัง & เบิก-ยืม',
      'รายการทรัพย์สิน': 'ทะเบียนทรัพย์สิน',
      'ผู้ถือครองทรัพย์สิน': 'ทะเบียนทรัพย์สิน',
      'ประวัติทรัพย์สิน': 'ทะเบียนทรัพย์สิน',
      'ใบส่งซ่อม': 'ระบบส่งซ่อม (Repair)',
      'สถานะการซ่อม': 'ระบบส่งซ่อม (Repair)',
      'ตาราง PM รายเดือน': 'แผนบำรุงรักษา (PM)',
      'บันทึกตรวจเช็ก': 'แผนบำรุงรักษา (PM)',
      'ข้อมูลพนักงาน': 'ระบบผู้ดูแล'
    };
    if (subToMain[title]) return subToMain[title];

    const activeNav = $('.nav.on');
    const mainFromNav = activeNav?.dataset?.page || activeNav?.querySelector('.nav-label')?.textContent?.trim();
    return mainFromNav || title;
  }

  function stripMinStockNotes() {
    // Keep min_stock notes intact for enterprise inventory visibility
  }

  function formatNum(n) {
    return Number(n || 0).toLocaleString('th-TH');
  }

  function getUserRole() {
    return String(authState.employee?.role || 'employee').trim().toLowerCase();
  }

  function canManageEmployees() {
    return getUserRole() === 'admin';
  }

  function canManageInventory() {
    const r = getUserRole();
    return r === 'admin' || r === 'staff';
  }

  function exportRowsToCsv(filename, headers, rows) {
    const escCsv = val => {
      const s = String(val ?? '');
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.map(escCsv).join(',')];
    rows.forEach(r => lines.push(r.map(escCsv).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* ---------- Enterprise Status Donut (Real Supabase Data) ---------- */
  function getStatusBreakdown() {
    const items = invState.items || [];
    const onhand = items.reduce((s, i) => s + Math.max(0, Number(i.onhand || 0)), 0);
    const borrowed = items.reduce((s, i) => s + Math.max(0, Number(i.borrowed_out || 0)), 0);
    const repair = items.reduce((s, i) => s + Math.max(0, Number(i.in_repair || 0)), 0);
    const disposed = items.reduce((s, i) => s + Math.max(0, Number(i.disposed_total || 0)), 0);
    return [
      { key: 'onhand',   label: 'พร้อมใช้ (onhand)', value: onhand,   color: '#2563eb' },
      { key: 'borrowed', label: 'ยืมออก (borrowed)', value: borrowed, color: '#16a34a' },
      { key: 'repair',   label: 'ส่งซ่อม (in_repair)', value: repair,  color: '#d97706' },
      { key: 'disposed', label: 'จำหน่ายออก (disposed)', value: disposed, color: '#dc2626' }
    ];
  }

  function render3DDonut() {
    const svgEl = $('#donut3dSvg');
    const legendEl = $('#donutLegendList');
    if (!svgEl) return;

    const activeFont = getActiveFont();
    const isLight = getActiveTheme() === 'light';
    const textMain = isLight ? '#0f172a' : '#f8fafc';
    const textSub = isLight ? '#64748b' : '#94a3b8';
    const trackColor = isLight ? '#e2e8f0' : 'rgba(148, 163, 184, 0.18)';

    const data = getStatusBreakdown();
    const total = data.reduce((s, d) => s + d.value, 0);

    const cx = 110, cy = 110, r = 76, strokeW = 24;
    const circumference = 2 * Math.PI * r;

    let circles = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${trackColor}" stroke-width="${strokeW}" />`;

    if (total > 0) {
      let offset = 0;
      data.forEach(item => {
        if (item.value <= 0) return;
        const frac = item.value / total;
        const segLen = frac * circumference;
        const pct = (frac * 100).toFixed(1);
        circles += `
          <circle
            cx="${cx}" cy="${cy}" r="${r}"
            fill="none"
            stroke="${item.color}"
            stroke-width="${strokeW}"
            stroke-dasharray="${segLen.toFixed(2)} ${circumference.toFixed(2)}"
            stroke-dashoffset="${(-offset).toFixed(2)}"
            transform="rotate(-90 ${cx} ${cy})"
          >
            <title>${escapeHtml(item.label)}: ${formatNum(item.value)} (${pct}%)</title>
          </circle>
        `;
        offset += segLen;
      });
    }

    const centerSub = total > 0 ? 'หน่วยทั้งหมด' : 'ยังไม่มีข้อมูล';
    svgEl.innerHTML = `
      ${circles}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="${textMain}" font-family="${activeFont}, sans-serif" font-size="26" font-weight="700" style="font-variant-numeric:tabular-nums;">${formatNum(total)}</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="${textSub}" font-family="${activeFont}, sans-serif" font-size="11.5" font-weight="500">${centerSub}</text>
    `;

    if (legendEl) {
      legendEl.innerHTML = data.map(item => {
        const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0';
        return `
          <div class="donut-legend-row">
            <span class="donut-legend-label">
              <i class="donut-swatch" style="background:${item.color};"></i>
              <span>${escapeHtml(item.label)}</span>
            </span>
            <span class="donut-legend-val">
              <span>${formatNum(item.value)}</span>
              <small>${pct}%</small>
            </span>
          </div>
        `;
      }).join('');
    }
  }

  function buildLast6MonthsBuckets(txRows) {
    const now = new Date();
    const buckets = [];
    const bucketMap = new Map();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('th-TH', { month: 'short', year: '2-digit' });
      const entry = { key, label, outQty: 0, inQty: 0 };
      buckets.push(entry);
      bucketMap.set(key, entry);
    }

    (txRows || []).forEach(tx => {
      if (!tx?.created_at) return;
      const dt = new Date(tx.created_at);
      if (Number.isNaN(dt.getTime())) return;
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = bucketMap.get(key);
      if (!bucket) return;
      const qty = Math.max(0, Number(tx.qty || 0));
      const rawType = String(tx.transaction_type ?? tx.tx_type ?? '').trim();
      const type = rawType.toUpperCase();
      const isOut = ['WITHDRAW', 'BORROW', 'REPAIR_OUT', 'DISPOSE', 'OUT', 'ISSUE', 'TAKE'].includes(type)
        || /เบิก|ยืม|ส่งซ่อม|จำหน่าย/.test(rawType);
      const isIn = ['RETURN', 'REPAIR_IN', 'IN', 'RECEIVE', 'RESTOCK'].includes(type)
        || /คืน|รับเข้า|รับกลับ/.test(rawType);
      if (isOut) {
        bucket.outQty += qty;
      } else if (isIn) {
        bucket.inQty += qty;
      }
    });

    return buckets;
  }

  let barChart = null;
  function rebuildHomeBarChart() {
    const canvas = $('#homeBarChart');
    const emptyEl = $('#barChartEmpty');
    const metaEl = $('#barChartMeta');
    if (!canvas || !window.Chart) return;

    const activeFont = getActiveFont();
    const isLight = getActiveTheme() === 'light';
    const textColor = isLight ? '#475569' : '#cbd5e1';
    const gridColor = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.14)';

    const sourceRows = (invState.chartTxList && invState.chartTxList.length)
      ? invState.chartTxList
      : invState.txList;
    const buckets = buildLast6MonthsBuckets(sourceRows);
    const totalOut = buckets.reduce((s, b) => s + b.outQty, 0);
    const totalIn = buckets.reduce((s, b) => s + b.inQty, 0);
    const hasActivity = (totalOut + totalIn) > 0;

    if (metaEl) {
      metaEl.textContent = hasActivity
        ? `ออก ${formatNum(totalOut)} · รับเข้า ${formatNum(totalIn)} หน่วย`
        : 'ไม่มีรายการ';
    }
    if (emptyEl) {
      emptyEl.style.display = hasActivity ? 'none' : 'grid';
    }

    if (barChart) {
      barChart.destroy();
      barChart = null;
    }

    barChart = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: buckets.map(b => b.label),
        datasets: [
          {
            label: 'เบิก / ยืม / ส่งซ่อม / จำหน่าย',
            data: buckets.map(b => b.outQty),
            backgroundColor: '#2563eb',
            borderRadius: 5,
            maxBarThickness: 28
          },
          {
            label: 'รับคืน / รับกลับจากซ่อม',
            data: buckets.map(b => b.inQty),
            backgroundColor: '#16a34a',
            borderRadius: 5,
            maxBarThickness: 28
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              color: textColor,
              font: { family: `${activeFont}, sans-serif`, size: 11.5 }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: textColor, font: { family: `${activeFont}, sans-serif`, size: 11.5 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              precision: 0,
              color: textColor,
              font: { family: `${activeFont}, sans-serif`, size: 11.5 }
            }
          }
        }
      }
    });
  }

  /* ---------- DOM Refs & Helpers ---------- */
  const sidebar = $('#sidebar'), band = $('#band');
  const appShell = $('#appShell'), loginScreen = $('#loginScreen');
  const toastEl = $('#toast'), userMenuModal = $('#userMenuModal'), logoutModal = $('#logoutModal');
  const meDotsBtn = $('#meDotsBtn');
  const W_COL = 78, W_EXP = 316, OVERLAP = 8, BORDER = 1;
  const isCollapsed = () => sidebar.classList.contains('collapsed');

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  let toastT;
  function notify(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function setLoginError(msg = '') {
    const el = $('#loginError');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('show', Boolean(msg));
  }

  function setAuthMode(mode = 'login') {
    const isReset = mode === 'reset';
    const isRecovery = mode === 'recovery';
    if ($('#loginForm')) $('#loginForm').style.display = (isReset || isRecovery) ? 'none' : 'flex';
    if ($('#resetRequestForm')) $('#resetRequestForm').style.display = isReset ? 'flex' : 'none';
    if ($('#newPasswordForm')) $('#newPasswordForm').style.display = isRecovery ? 'flex' : 'none';
    if ($('#authCardTitle')) {
      $('#authCardTitle').textContent = isRecovery
        ? 'ตั้งรหัสผ่านใหม่'
        : isReset
          ? 'รีเซ็ตรหัสผ่าน'
          : 'เข้าสู่ระบบผู้ใช้งาน';
    }
    if ($('#authCardSub')) {
      $('#authCardSub').textContent = isRecovery
        ? 'กรอกรหัสผ่านใหม่ที่ต้องการใช้งานสำหรับบัญชีของคุณ'
        : isReset
          ? 'กรอกอีเมลเพื่อรับลิงก์สำหรับตั้งรหัสผ่านใหม่'
          : 'BBFNM Portal V.1.0 · Network Workspace';
    }
    if ($('#gmSubmitActionLabel')) {
      $('#gmSubmitActionLabel').textContent = isRecovery
        ? 'บันทึกรหัสผ่านใหม่'
        : isReset
          ? 'ส่งลิงก์รีเซ็ต'
          : 'เข้าสู่ระบบ';
    }
    setLoginError('');
  }

  function normalizeEmployeeRecord(raw) {
    if (!raw) return null;
    if (Array.isArray(raw)) return raw[0] || null;
    if (raw.employee && typeof raw.employee === 'object') return raw.employee;
    return raw;
  }

  async function fetchAndLinkEmployeeProfile() {
    if (!supabaseClient) throw new Error('ยังไม่ได้ตั้งค่า Supabase Client');
    const { data, error } = await supabaseClient.rpc('link_my_employee_profile');
    if (error) throw new Error('ไม่สามารถดึงข้อมูลพนักงานจากฐานข้อมูลได้');
    const employee = normalizeEmployeeRecord(data);
    if (!employee) throw new Error('ไม่พบข้อมูลพนักงานในระบบ');
    authState.employee = employee;
    return employee;
  }

  function applyRolePermissionsUI() {
    const isAdmin = canManageEmployees();
    const canInv = canManageInventory();

    const empCreateBtn = $('#empOpenCreateBtn');
    if (empCreateBtn) empCreateBtn.style.display = isAdmin ? 'inline-flex' : 'none';

    const invQuickAddBtn = $('#invQuickAddBtn');
    if (invQuickAddBtn) invQuickAddBtn.style.display = canInv ? 'inline-flex' : 'none';

    const invAddTabBtn = $('#invAddTabBtn');
    if (invAddTabBtn) invAddTabBtn.style.display = canInv ? 'inline-block' : 'none';

    const disposeOpt = $('#invTxType option[value="DISPOSE"]');
    if (disposeOpt) disposeOpt.disabled = !isAdmin;
    const adjustOpt = $('#invTxType option[value="ADJUST"]');
    if (adjustOpt) adjustOpt.disabled = !isAdmin;

    $$('[data-tx-mode="DISPOSE"], [data-tx-mode="ADJUST"]').forEach(btn => {
      btn.disabled = !isAdmin;
      btn.classList.toggle('is-disabled', !isAdmin);
      btn.title = isAdmin ? '' : 'เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้น';
    });

    const roleBanner = $('#empRoleBanner');
    if (roleBanner) {
      const roleUpper = getUserRole().toUpperCase();
      roleBanner.textContent = isAdmin
        ? `สิทธิ์ ${roleUpper}: จัดการเพิ่ม แก้ไข และลบข้อมูลพนักงานได้`
        : `สิทธิ์ ${roleUpper}: ดูรายชื่อพนักงานได้อย่างเดียว (ต้องเป็น ADMIN เพื่อแก้ไข)`;
    }
  }

  function renderEmployeeInfo(employee) {
    const fullnameTh = employee.fullname_th || employee.fullname_en || employee.email || 'ผู้ใช้งาน';
    const roleLabel = String(employee.role || 'employee').toUpperCase();
    const rawInitials = fullnameTh.replace(/^(นาย|นาง|นางสาว|น\.ส\.|ดร\.)\s*/g, '').slice(0, 2).toUpperCase() || 'PT';
    const safeInitials = escapeHtml(rawInitials);

    if ($('#currentUserName')) $('#currentUserName').textContent = fullnameTh;
    if ($('#currentUserRole')) $('#currentUserRole').textContent = roleLabel;
    if ($('#modalUserName')) $('#modalUserName').textContent = fullnameTh;
    if ($('#modalUserMeta')) $('#modalUserMeta').textContent = `${roleLabel} · Network Workspace`;
    if ($('#me .avatar')) $('#me .avatar').innerHTML = `${safeInitials}<i></i>`;
    if ($('#modalUserAv')) $('#modalUserAv').textContent = rawInitials;
    applyRolePermissionsUI();
  }

  function toggleUserMenuPopover(forceOpen) {
    if (!userMenuModal) return;
    const nextOpen = typeof forceOpen === 'boolean'
      ? forceOpen
      : !userMenuModal.classList.contains('show');

    if (nextOpen) {
      const currentName = $('#currentUserName')?.textContent || 'ผู้ใช้งาน';
      const currentRole = $('#currentUserRole')?.textContent || 'EMPLOYEE';
      const initials = currentName.replace(/^(นาย|นาง|นางสาว|น\.ส\.|ดร\.)\s*/g, '').slice(0, 2).toUpperCase() || 'PT';
      if ($('#modalUserName')) $('#modalUserName').textContent = currentName;
      if ($('#modalUserMeta')) $('#modalUserMeta').textContent = `${currentRole} · Network Workspace`;
      if ($('#modalUserAv')) $('#modalUserAv').textContent = initials;
    }

    userMenuModal.classList.toggle('show', nextOpen);
    userMenuModal.setAttribute('aria-hidden', String(!nextOpen));
    meDotsBtn?.setAttribute('aria-expanded', String(nextOpen));
  }

  let realtimeChannel = null;
  let realtimeTimer = null;
  function subscribeInventoryRealtime() {
    if (!supabaseClient || realtimeChannel) return;
    try {
      realtimeChannel = supabaseClient
        .channel('bbfnm-inventory-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_items' }, () => {
          clearTimeout(realtimeTimer);
          realtimeTimer = setTimeout(() => loadInventoryData(false), 600);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_transections' }, () => {
          clearTimeout(realtimeTimer);
          realtimeTimer = setTimeout(() => loadInventoryData(false), 600);
        })
        .subscribe();
    } catch (err) {
      console.warn('Realtime subscription unavailable:', err);
    }
  }

  function unsubscribeInventoryRealtime() {
    clearTimeout(realtimeTimer);
    if (supabaseClient && realtimeChannel) {
      supabaseClient.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
  }

  function enterAppShell(employee, showToast = false) {
    setLoginError('');
    loginScreen?.classList.add('hidden');
    appShell?.classList.remove('locked');
    renderEmployeeInfo(employee);
    refreshStorageUsage(false);
    render3DDonut();
    rebuildHomeBarChart();
    loadInventoryData(false);
    subscribeInventoryRealtime();
    if (!authState.shellInitialized) {
      buildDock();
      authState.shellInitialized = true;
    }
    kick(1000);
    if (showToast) notify(`เข้าสู่ระบบสำเร็จ (${employee.fullname_th || employee.email})`);
  }

  function exitToLoginScreen(clearPassword = true) {
    unsubscribeInventoryRealtime();
    authState.session = null;
    authState.employee = null;
    toggleUserMenuPopover(false);
    if ($('#loginPass') && clearPassword) $('#loginPass').value = '';
    setAuthMode('login');
    appShell?.classList.add('locked');
    loginScreen?.classList.remove('hidden');
  }

  async function signInEmployee(email, password) {
    if (!supabaseClient) throw new Error('ยังไม่ได้ตั้งค่า Supabase Client');
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !password) throw new Error('กรุณากรอกอีเมลและรหัสผ่าน');

    authState.isTransitioning = true;
    try {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
      authState.session = data.session;
      const employee = await fetchAndLinkEmployeeProfile();
      enterAppShell(employee, true);
    } finally {
      authState.isTransitioning = false;
    }
  }

  async function requestPasswordReset(email) {
    if (!supabaseClient) throw new Error('ยังไม่ได้ตั้งค่า Supabase Client');
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) throw new Error('กรุณากรอกอีเมล');
    const { error } = await supabaseClient.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: window.location.origin
    });
    if (error) throw new Error('ไม่สามารถส่งลิงก์รีเซ็ตรหัสผ่านได้');
  }

  async function signOutEmployee() {
    authState.isTransitioning = true;
    try {
      if (supabaseClient) await supabaseClient.auth.signOut();
      exitToLoginScreen(true);
      notify('ออกจากระบบแล้ว');
    } finally {
      authState.isTransitioning = false;
    }
  }

  async function refreshStorageUsage(showToastOnClick = false) {
    if (!supabaseClient) return;
    const { data, error } = await supabaseClient.rpc('get_storage_usage');
    if (error || !data) return;
    const payload = Array.isArray(data) ? data[0] : data;
    const usedBytes = Number(payload?.used_bytes || 0);
    const usedGb = (usedBytes / (1024 ** 3)).toFixed(2);
    const usedPct = Math.min(100, (usedBytes / STORAGE_QUOTA_BYTES) * 100);
    const metaLabel = `${usedGb} / ${STORAGE_QUOTA_GB.toFixed(1)} GB (${usedPct.toFixed(1)}%)`;

    if ($('#storageMeta')) $('#storageMeta').textContent = metaLabel;
    if (showToastOnClick) notify(`Supabase storage · ${metaLabel}`);
  }

  /* ---------- Dock & Band ---------- */
  let dock = [];
  function buildDock() {
    dock = $$('.dock').map(el => ({
      el,
      b: parseFloat(getComputedStyle(el).getPropertyValue('--b')) || 40,
      s: 1,
      t: 1,
      max: el.classList.contains('logo') ? 1.16 : 1.30
    }));
  }
  const ptr = { y: 0, in: false };

  function updateDock(dt) {
    const coll = isCollapsed(), live = coll && ptr.in && !reduce;
    const info = []; let E = 0;
    dock.forEach(d => {
      const r = d.el.getBoundingClientRect(), b = d.b, extra = r.height - b;
      info.push({ top: r.top, h: r.height, b, extra, E }); E += extra;
    });
    if (live) {
      const sig = 54;
      dock.forEach((d, i) => {
        const c = info[i].top - info[i].E + info[i].b / 2, dd = ptr.y - c;
        d.t = 1 + (d.max - 1) * Math.exp(-(dd * dd) / (2 * sig * sig));
      });
    } else dock.forEach(d => d.t = 1);
    const a = 1 - Math.exp(-dt / 70); let busy = false;
    dock.forEach(d => {
      const prev = d.s; d.s += (d.t - d.s) * a;
      if (Math.abs(d.t - d.s) < 0.002) d.s = d.t; else busy = true;
      if (d.s !== prev) d.el.style.setProperty('--s', d.s.toFixed(4));
    });
    return busy;
  }

  const off = { t: 0, h: 0 };
  function measureBand() {
    const act = $('.nav.on'); if (!act || !band || !sidebar) return null;
    const sb = sidebar.getBoundingClientRect(), r = act.getBoundingClientRect();
    const iw = sidebar.clientWidth;
    const p = clamp((sidebar.offsetWidth - W_COL) / (W_EXP - W_COL), 0, 1);
    const h = r.height, top = (r.top - sb.top) - BORDER, left = (r.left - sb.left) - BORDER;
    const right = iw - 12 + OVERLAP, cx = iw / 2;
    const colBox = 44;
    return {
      p,
      top,
      h,
      L: lerp(cx - colBox / 2, left, p),
      R: lerp(cx + colBox / 2, right, p)
    };
  }

  function updateBand(dt) {
    const m = measureBand(); if (!m || !band) return false;
    const k = 1 - Math.pow(0.0008, dt / 620);
    off.t -= off.t * k; off.h -= off.h * k;
    let busy = true;
    if (Math.abs(off.t) < 0.1 && Math.abs(off.h) < 0.1) { off.t = off.h = 0; busy = false; }
    const T = m.top + off.t, Hh = Math.max(8, m.h + off.h), p = m.p;
    band.style.transform = `translate(${m.L}px,${T}px)`;
    band.style.width = Math.max(Hh, m.R - m.L) + 'px';
    band.style.height = Hh + 'px';
    band.style.borderRadius = lerp(Hh / 2, 15, p) + 'px';
    return busy;
  }

  let raf = 0, last = 0, runUntil = 0;
  function kick(ms = 1200) {
    runUntil = Math.max(runUntil, performance.now() + ms);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(now) {
    const dt = Math.min(50, now - last); last = now;
    const a = updateDock(dt), b = updateBand(dt);
    raf = (now < runUntil || a || b) ? requestAnimationFrame(tick) : 0;
  }

  /* ---------- Collapsed Sidebar Tooltip ---------- */
  const tipEl = $('#tip');

  function showTipForTarget(target) {
    if (!tipEl || !isCollapsed() || !target) return hideTip();
    const label =
      target.dataset.tip ||
      target.dataset.page ||
      target.querySelector('.nav-label')?.textContent?.trim() ||
      target.getAttribute('title') ||
      '';
    if (!label) return hideTip();

    const rect = target.getBoundingClientRect();
    tipEl.textContent = label;
    tipEl.style.left = `${Math.round(rect.right + 12)}px`;
    tipEl.style.top = `${Math.round(rect.top + rect.height / 2)}px`;
    tipEl.classList.add('show');
  }

  function hideTip() {
    tipEl?.classList.remove('show');
  }

  sidebar?.addEventListener('mouseover', e => {
    if (!isCollapsed()) return hideTip();
    const item = e.target.closest('.nav, .logo, .pro, .me');
    if (item) showTipForTarget(item);
  });

  sidebar?.addEventListener('mouseout', e => {
    const item = e.target.closest('.nav, .logo, .pro, .me');
    if (!item) return;
    if (!item.contains(e.relatedTarget)) hideTip();
  });

  sidebar?.addEventListener('pointermove', e => {
    ptr.y = e.clientY;
    ptr.in = true;
    if (isCollapsed()) kick(180);
  });

  sidebar?.addEventListener('pointerleave', () => {
    ptr.in = false;
    hideTip();
    kick(300);
  });

  /* ---------- Inventory Module ---------- */
  const INV_PAGES = ['ระบบคลัง & เบิก-ยืม', 'เบิก-ยืม-คืน', 'ประวัติเบิก-ยืม-คืน', 'เพิ่มอุปกรณ์ในคลัง', 'อุปกรณ์คงเหลือ'];

  const invState = {
    activeTab: 'อุปกรณ์คงเหลือ',
    items: [],
    txList: [],
    chartTxList: [],
    totalTxCount: 0,
    lastSyncAt: null,
    directoryEmployees: [],
    loading: false,
    dbError: '',
    search: '',
    category: '',
    stockStatus: 'all',
    kpiFilter: 'all',
    page: 1,
    pageSize: 10,
    storageBuckets: [],
    bucketsChecked: false,
    imageUrlCache: new Map(),
    histSearch: '',
    histType: 'all',
    txItemQuery: '',
    txEmpQuery: '',
    selectedItemId: '',
    voucherPage: 'entry',
    voucherDocNo: '',
    cart: [],
    isSubmittingTx: false,
    isSubmittingItem: false
  };

  const getItemTitle = item => item?.article_desc || item?.short_name || item?.article_no || item?.article_id || '-';
  const getShelfText = item => [item?.shelf_id, item?.shelf_row].filter(Boolean).join(' / ') || '-';
  const getBrandModelText = item => [item?.brand, item?.model].filter(Boolean).join(' · ') || '-';

  function setInventoryBanner(message, isError = false) {
    const banner = $('#invStatusBanner');
    if (!banner) return;
    banner.textContent = message;
    banner.style.color = isError ? 'var(--badge-err-text)' : 'var(--text-muted)';
  }

  async function loadEmployeeDirectoryForTx() {
    if (!supabaseClient) return;
    const { data, error } = await supabaseClient
      .from('employees')
      .select('emp_id, fullname_th, fullname_en, email, phone, section, team, location_name, role, is_active')
      .order('emp_id', { ascending: true });
    if (!error && Array.isArray(data)) {
      invState.directoryEmployees = data;
      empDtState.items = data;
      empDtState.dbError = '';
      updateDashboardEmployeeTile();
    }
  }

  function updateDashboardEmployeeTile() {
    const emps = invState.directoryEmployees || [];
    const activeCount = emps.filter(r =>
      typeof r.is_active === 'boolean' ? r.is_active : String(r.status || 'ACTIVE').toUpperCase() === 'ACTIVE'
    ).length;
    const total = emps.length;
    const pct = total > 0 ? Math.round((activeCount / total) * 100) : 0;

    if ($('#tileEmpStatus')) $('#tileEmpStatus').textContent = total > 0 ? `${formatNum(activeCount)}/${formatNum(total)}` : '—';
    if ($('#tileEmpSub')) {
      $('#tileEmpSub').textContent = total > 0
        ? `ปฏิบัติงาน ${formatNum(activeCount)} คน จากทั้งหมด ${formatNum(total)} คน`
        : 'ยังไม่มีข้อมูลพนักงาน';
    }
    if ($('#tileEmpBar')) $('#tileEmpBar').style.width = `${pct}%`;
  }

  function renderHomeRecentTransactions() {
    const tbody = $('#homeRecentTxBody');
    if (!tbody) return;

    if (invState.dbError) {
      tbody.innerHTML = `<tr><td colspan="6" class="emp-empty-cell">${escapeHtml(invState.dbError)}</td></tr>`;
      return;
    }

    const recent = (invState.txList || []).slice(0, 8);
    if (!recent.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="emp-empty-cell">ยังไม่มีรายการเคลื่อนไหวในตาราง inventory_transections</td></tr>';
      return;
    }

    const itemMap = new Map(invState.items.map(i => [String(i.article_id), i]));
    tbody.innerHTML = recent.map(tx => {
      const code = String(tx.transaction_type ?? tx.tx_type ?? '').trim();
      const upper = code.toUpperCase();
      const refItem = itemMap.get(String(tx.article_id));
      const dateStr = tx.created_at
        ? new Date(tx.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
        : '-';
      const isOut = ['WITHDRAW', 'BORROW', 'REPAIR_OUT', 'DISPOSE', 'OUT', 'ISSUE', 'TAKE'].includes(upper)
        || /เบิก|ยืม|ส่งซ่อม|จำหน่าย/.test(code);
      const pillClass = isOut ? 'is-admin' : 'is-staff';
      const title = tx.short_name || tx.article_desc || tx.article_no || (refItem ? getItemTitle(refItem) : (tx.article_id || '-'));
      const empLabel = [tx.emp_id, tx.emp_name].filter(Boolean).join(' · ') || '-';

      return `
        <tr>
          <td class="tabular">${escapeHtml(dateStr)}</td>
          <td><span class="emp-role-pill ${pillClass}">${escapeHtml(code || '-')}</span></td>
          <td>
            <div class="emp-name-th">${escapeHtml(title)}</div>
            <div class="emp-name-en">${escapeHtml(tx.article_id || '-')}</div>
          </td>
          <td class="num-col"><strong>${formatNum(tx.qty)}</strong> <span class="emp-sub-txt">${escapeHtml(tx.unit || refItem?.unit || 'PC')}</span></td>
          <td>${escapeHtml(empLabel)}</td>
          <td>${escapeHtml(tx.doc_no || tx.job_id || '-')}</td>
        </tr>
      `;
    }).join('');
  }

  function updateDashboardKpisFromInventory() {
    const items = invState.items || [];
    const totalItems = items.length;
    const totalOnhand = items.reduce((s, i) => s + Math.max(0, Number(i.onhand || 0)), 0);
    const totalBorrowed = items.reduce((s, i) => s + Math.max(0, Number(i.borrowed_out || 0)), 0);
    const totalRepair = items.reduce((s, i) => s + Math.max(0, Number(i.in_repair || 0)), 0);
    const totalDisposed = items.reduce((s, i) => s + Math.max(0, Number(i.disposed_total || 0)), 0);
    const activeTx = totalBorrowed + totalRepair;
    const totalUnits = totalOnhand + activeTx + totalDisposed;
    const lowStockItems = items.filter(i => Number(i.onhand || 0) <= Number(i.min_stock || 0)).length;
    const healthyItems = Math.max(0, totalItems - lowStockItems);
    const txCount = Number(invState.totalTxCount || invState.txList.length || 0);

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayTxCount = (invState.txList || []).filter(tx => {
      if (!tx?.created_at) return false;
      const dt = new Date(tx.created_at);
      if (Number.isNaN(dt.getTime())) return false;
      return dt.toISOString().slice(0, 10) === todayStr;
    }).length;

    const healthyItemPct = totalItems > 0 ? Math.round((healthyItems / totalItems) * 100) : 0;
    const onhandUnitPct = totalUnits > 0 ? Math.round((totalOnhand / totalUnits) * 100) : 0;
    const activeUnitPct = totalUnits > 0 ? Math.round((activeTx / totalUnits) * 100) : 0;
    const lowItemPct = totalItems > 0 ? Math.round((lowStockItems / totalItems) * 100) : 0;
    const repairUnitPct = totalUnits > 0 ? Math.round(((totalRepair + totalDisposed) / totalUnits) * 100) : 0;
    const chartMonthCount = (invState.chartTxList || invState.txList || []).length;

    // Top meta bar
    const syncEl = $('#dashSyncState');
    if (syncEl) {
      if (invState.dbError) {
        syncEl.textContent = 'เชื่อมต่อผิดพลาด';
        syncEl.className = 'is-err';
      } else {
        syncEl.textContent = 'เชื่อมต่อแล้ว';
        syncEl.className = 'is-ok';
      }
    }
    if ($('#dashLastSync')) {
      $('#dashLastSync').textContent = invState.lastSyncAt
        ? invState.lastSyncAt.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        : '—';
    }
    if ($('#dashLowStockCount')) $('#dashLowStockCount').textContent = formatNum(lowStockItems);
    if ($('#dashTodayTxCount')) $('#dashTodayTxCount').textContent = formatNum(todayTxCount);

    // 4 primary KPI cards
    if ($('#dashKpiItems')) $('#dashKpiItems').textContent = formatNum(totalItems);
    if ($('#dashSubItems')) $('#dashSubItems').textContent = `พร้อมใช้งานปกติ ${formatNum(healthyItems)} รายการ (${healthyItemPct}%)`;
    if ($('#dashBarItems')) $('#dashBarItems').style.width = `${healthyItemPct}%`;

    if ($('#dashKpiOnhand')) $('#dashKpiOnhand').textContent = formatNum(totalOnhand);
    if ($('#dashSubOnhand')) $('#dashSubOnhand').textContent = `คิดเป็น ${onhandUnitPct}% ของอุปกรณ์ทั้งหมด`;
    if ($('#dashBarOnhand')) $('#dashBarOnhand').style.width = `${onhandUnitPct}%`;

    if ($('#dashKpiActiveTx')) $('#dashKpiActiveTx').textContent = formatNum(activeTx);
    if ($('#dashSubActiveTx')) $('#dashSubActiveTx').textContent = `ยืมออก ${formatNum(totalBorrowed)} · ส่งซ่อม ${formatNum(totalRepair)}`;
    if ($('#dashBarActiveTx')) $('#dashBarActiveTx').style.width = `${activeUnitPct}%`;

    if ($('#dashKpiTxCount')) $('#dashKpiTxCount').textContent = formatNum(txCount);
    if ($('#dashSubTxCount')) $('#dashSubTxCount').textContent = `6 เดือนล่าสุด ${formatNum(chartMonthCount)} รายการ`;
    if ($('#dashBarTxCount')) $('#dashBarTxCount').style.width = `${txCount > 0 ? Math.min(100, Math.round((chartMonthCount / txCount) * 100)) : 0}%`;

    // 4 module tiles
    if ($('#tileInvStatus')) $('#tileInvStatus').textContent = `${healthyItemPct}%`;
    if ($('#tileInvSub')) $('#tileInvSub').textContent = `คงเหลือ ${formatNum(totalOnhand)} หน่วย · ${formatNum(totalItems)} รายการ`;
    if ($('#tileInvBar')) $('#tileInvBar').style.width = `${onhandUnitPct}%`;

    if ($('#tileLowStatus')) $('#tileLowStatus').textContent = `${formatNum(lowStockItems)} รายการ`;
    if ($('#tileLowSub')) $('#tileLowSub').textContent = lowStockItems > 0 ? `ต้องตรวจสอบจุดสั่งซื้อ (${lowItemPct}%)` : 'ทุกรายการสูงกว่าเกณฑ์ขั้นต่ำ';
    if ($('#tileLowBar')) $('#tileLowBar').style.width = `${lowItemPct}%`;

    if ($('#tileRepairStatus')) $('#tileRepairStatus').textContent = `${formatNum(totalRepair + totalDisposed)} หน่วย`;
    if ($('#tileRepairSub')) $('#tileRepairSub').textContent = `ส่งซ่อม ${formatNum(totalRepair)} · จำหน่ายออก ${formatNum(totalDisposed)}`;
    if ($('#tileRepairBar')) $('#tileRepairBar').style.width = `${repairUnitPct}%`;

    updateDashboardEmployeeTile();
    renderHomeRecentTransactions();
    render3DDonut();
    rebuildHomeBarChart();
  }

  async function loadInventoryData(showToast = false) {
    invState.loading = true;
    invState.dbError = '';
    renderInventoryTable();

    if (!supabaseClient) {
      invState.loading = false;
      invState.dbError = 'ยังไม่ได้ตั้งค่า Supabase Client';
      setInventoryBanner(invState.dbError, true);
      updateDashboardKpisFromInventory();
      renderInventoryTable();
      return;
    }

    try {
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
      sixMonthsAgo.setDate(1);
      sixMonthsAgo.setHours(0, 0, 0, 0);

      const [itemsRes, txRes, countRes, chartTxRes] = await Promise.all([
        supabaseClient.from('inventory_items').select('*').order('article_id', { ascending: true }),
        supabaseClient.from('inventory_transections').select('*').order('created_at', { ascending: false }).limit(200),
        supabaseClient.from('inventory_transections').select('id', { count: 'exact', head: true }),
        supabaseClient.from('inventory_transections').select('transaction_type, qty, created_at').gte('created_at', sixMonthsAgo.toISOString()).limit(2000)
      ]);
      if (itemsRes.error) throw itemsRes.error;
      if (txRes.error) throw txRes.error;

      invState.items = Array.isArray(itemsRes.data) ? itemsRes.data : [];
      invState.txList = Array.isArray(txRes.data) ? txRes.data : [];
      invState.totalTxCount = (!countRes.error && typeof countRes.count === 'number')
        ? countRes.count
        : invState.txList.length;
      invState.chartTxList = (!chartTxRes.error && Array.isArray(chartTxRes.data))
        ? chartTxRes.data
        : invState.txList;
      invState.lastSyncAt = new Date();

      await loadEmployeeDirectoryForTx();
      discoverInventoryStorageBuckets();

      updateDashboardKpisFromInventory();
      setInventoryBanner(
        `เชื่อมต่อ Supabase สำเร็จ · อุปกรณ์ ${formatNum(invState.items.length)} รายการ · ธุรกรรมทั้งหมด ${formatNum(invState.totalTxCount)} รายการ`,
        false
      );
      syncInventoryUI();
      if (showToast) notify('รีเฟรชข้อมูลจาก Supabase แล้ว');
    } catch (err) {
      console.error('loadInventoryData error:', err);
      invState.dbError = `เชื่อมต่อตารางคลังไม่สำเร็จ: ${err?.message || 'ตรวจสอบสิทธิ์ RLS และคอลัมน์'}`;
      setInventoryBanner(invState.dbError, true);
      updateDashboardKpisFromInventory();
      syncInventoryUI();
      if (showToast) notify('โหลดข้อมูลไม่สำเร็จ');
    } finally {
      invState.loading = false;
      renderInventoryTable();
    }
  }

  function switchInventoryTab(tabName) {
    const allowedTabs = ['อุปกรณ์คงเหลือ', 'เบิก-ยืม-คืน', 'ประวัติเบิก-ยืม-คืน', 'เพิ่มอุปกรณ์ในคลัง'];
    let targetTab = allowedTabs.includes(tabName) ? tabName : 'อุปกรณ์คงเหลือ';
    if (targetTab === 'เพิ่มอุปกรณ์ในคลัง' && !canManageInventory()) {
      targetTab = 'อุปกรณ์คงเหลือ';
    }
    invState.activeTab = targetTab;

    $$('[data-inv-tab]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.invTab === targetTab);
    });

    if ($('#invTabStock')) $('#invTabStock').style.display = targetTab === 'อุปกรณ์คงเหลือ' ? 'flex' : 'none';
    if ($('#invTabTxForm')) $('#invTabTxForm').style.display = targetTab === 'เบิก-ยืม-คืน' ? 'block' : 'none';
    if ($('#invTabHistory')) $('#invTabHistory').style.display = targetTab === 'ประวัติเบิก-ยืม-คืน' ? 'flex' : 'none';
    if ($('#invTabAddItem')) $('#invTabAddItem').style.display = targetTab === 'เพิ่มอุปกรณ์ในคลัง' ? 'block' : 'none';

    if (targetTab === 'เบิก-ยืม-คืน') {
      ensureVoucherDocNo(false);
      renderFilteredInventorySelect(invState.selectedItemId, Boolean(invState.selectedItemId));
      renderTxEmployeeSearchResults();
      syncWorkbenchModeUI();
      renderVoucherCart();
      updateWorkbenchPreview();
      setVoucherPage(invState.voucherPage || 'entry');
    } else if (targetTab === 'ประวัติเบิก-ยืม-คืน') {
      renderInventoryHistoryTable();
    } else if (targetTab === 'อุปกรณ์คงเหลือ') {
      renderInventoryTable();
    } else if (targetTab === 'เพิ่มอุปกรณ์ในคลัง') {
      renderNewItemGroupSuggestions();
      updateNewItemPreview();
    }
  }

  const INV_CARD_SPECS = [
    {
      kpiKey: 'all',
      title: 'รายการอุปกรณ์ในคลัง',
      color: '#2563eb',
      icon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      getValue: () => formatNum(invState.items.length),
      getPct: () => invState.items.length > 0 ? 100 : 0
    },
    {
      kpiKey: 'available',
      title: 'ยอดคงคลังรวม (onhand)',
      color: '#16a34a',
      icon: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5Z"/><path d="m9 14 2 2 4-4"/>',
      getValue: () => formatNum(invState.items.reduce((sum, i) => sum + Math.max(0, Number(i.onhand || 0)), 0)),
      getPct: () => {
        const avail = invState.items.filter(i => Number(i.onhand || 0) > 0).length;
        return invState.items.length > 0 ? Math.round((avail / invState.items.length) * 100) : 0;
      }
    },
    {
      kpiKey: 'low',
      title: 'ต่ำกว่าจุดสั่งซื้อ / หมดคลัง',
      color: '#d97706',
      icon: '<path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/>',
      getValue: () => formatNum(invState.items.filter(i => Number(i.onhand || 0) <= Number(i.min_stock || 0)).length),
      getPct: () => {
        const low = invState.items.filter(i => Number(i.onhand || 0) <= Number(i.min_stock || 0)).length;
        return invState.items.length > 0 ? Math.round((low / invState.items.length) * 100) : 0;
      }
    },
    {
      kpiKey: 'borrowed',
      title: 'กำลังยืม / ส่งซ่อม',
      color: '#7c3aed',
      icon: '<rect x="5" y="12" width="3" height="7" rx="1"/><rect x="10.5" y="8" width="3" height="11" rx="1"/><rect x="16" y="5" width="3" height="14" rx="1"/>',
      getValue: () => formatNum(invState.items.reduce((sum, i) => sum + Number(i.borrowed_out || 0) + Number(i.in_repair || 0), 0)),
      getPct: () => {
        const withOut = invState.items.filter(i => Number(i.borrowed_out || 0) + Number(i.in_repair || 0) > 0).length;
        return invState.items.length > 0 ? Math.round((withOut / invState.items.length) * 100) : 0;
      }
    }
  ];

  function buildDashboardStyleInventoryCards() {
    const invView = $('#inventoryView');
    if (!invView) return;

    const kpiEls = $$('[data-inv-kpi]', invView);
    if (!kpiEls.length) return;

    const container = kpiEls[0].parentElement;
    if (!container) return;

    container.classList.add('inv-kpi-grid');

    kpiEls.forEach((el, idx) => {
      const spec = INV_CARD_SPECS[idx] || INV_CARD_SPECS[0];
      const valText = spec.getValue();
      const pct = spec.getPct();
      const isActive = invState.kpiFilter === spec.kpiKey;

      el.className = `bbfmn-kpi-card${isActive ? ' is-active' : ''}`;
      el.dataset.invKpi = spec.kpiKey;
      el.innerHTML = `
        <div class="bbfmn-kpi-top">
          <span class="bbfmn-kpi-title">${spec.title}</span>
          <span class="bbfmn-kpi-icon" style="background:${spec.color}">
            <svg viewBox="0 0 24 24">${spec.icon}</svg>
          </span>
        </div>
        <div class="bbfmn-kpi-value">${valText}</div>
        <div class="bbfmn-kpi-bar">
          <i style="width:${pct}%;background:${spec.color}"></i>
        </div>
      `;
    });
  }

  function syncInventoryUI() {
    const badge = $('#invDataSourceBadge');
    if (badge) {
      if (invState.dbError) {
        badge.textContent = 'เชื่อมต่อผิดพลาด';
        badge.className = 'inline-meta-tag is-err';
      } else {
        badge.textContent = 'Supabase เชื่อมต่อแล้ว';
        badge.className = 'inline-meta-tag is-ok';
      }
    }

    const catSel = $('#invCategoryFilter');
    if (catSel) {
      const prev = invState.category;
      const cats = [...new Set(invState.items.map(i => i.group_name).filter(Boolean))].sort();
      catSel.innerHTML = '<option value="">ทุกกลุ่มอุปกรณ์ (group_name)</option>' +
        cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      catSel.value = cats.includes(prev) ? prev : '';
    }

    buildDashboardStyleInventoryCards();
    renderFilteredInventorySelect();
    renderInventoryTable();
    renderInventoryHistoryTable();
  }

  const TX_MODE_META = {
    WITHDRAW:   { label: 'เบิกใช้งาน', verb: 'ยืนยันการเบิก', docPrefix: 'RW', docTitle: 'ใบเบิกอุปกรณ์' },
    BORROW:     { label: 'ยืมใช้งาน', verb: 'ยืนยันการยืม', docPrefix: 'BR', docTitle: 'ใบยืมอุปกรณ์' },
    RETURN:     { label: 'รับคืนเข้าคลัง', verb: 'ยืนยันรับคืน', docPrefix: 'RT', docTitle: 'ใบคืนอุปกรณ์' },
    REPAIR_OUT: { label: 'ส่งซ่อม', verb: 'ยืนยันส่งซ่อม', docPrefix: 'RP', docTitle: 'ใบส่งซ่อมอุปกรณ์' },
    REPAIR_IN:  { label: 'รับกลับจากซ่อม', verb: 'ยืนยันรับกลับ', docPrefix: 'RE', docTitle: 'ใบรับกลับจากซ่อม' },
    DISPOSE:    { label: 'จำหน่ายออก', verb: 'ยืนยันจำหน่าย', docPrefix: 'WO', docTitle: 'ใบตัดจำหน่ายอุปกรณ์' },
    ADJUST:     { label: 'ปรับยอดสต็อก', verb: 'ยืนยันปรับยอด', docPrefix: 'AJ', docTitle: 'ใบปรับยอดสต็อก' }
  };

  let docNoRequestSeq = 0;

  function getDocPrefixByMode(mode) {
    const clean = String(mode || $('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    return (TX_MODE_META[clean] || TX_MODE_META.WITHDRAW).docPrefix || 'RW';
  }

  function getTodayRwPrefix(mode) {
    const docPrefix = getDocPrefixByMode(mode);
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${docPrefix}${yy}-${mm}${dd}`;
  }

  function extractMaxRwSeq(rows, prefix) {
    const re = new RegExp(`^${prefix}(\\d+)$`, 'i');
    let maxSeq = 0;
    (rows || []).forEach(r => {
      const m = String(r?.doc_no || '').trim().match(re);
      if (m) {
        const n = parseInt(m[1], 10);
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      }
    });
    return maxSeq;
  }

  function applyDocNoUI(docNo) {
    invState.voucherDocNo = docNo;
    if ($('#invTxSite')) $('#invTxSite').value = docNo;
    if ($('#wbAutoDocNo')) $('#wbAutoDocNo').textContent = docNo;
    if ($('#wbSlipDocNo')) $('#wbSlipDocNo').textContent = docNo;
    if ($('#wbSumDocNo')) $('#wbSumDocNo').textContent = docNo;
  }

  async function ensureVoucherDocNo(forceRefresh = false, modeOverride = '') {
    const mode = String(modeOverride || $('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    const prefix = getTodayRwPrefix(mode);
    if (!forceRefresh && invState.voucherDocNo && invState.voucherDocNo.startsWith(prefix)) {
      applyDocNoUI(invState.voucherDocNo);
      return invState.voucherDocNo;
    }

    const reqId = ++docNoRequestSeq;
    let maxSeq = extractMaxRwSeq(invState.txList, prefix);
    const provisionalDoc = `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
    applyDocNoUI(provisionalDoc);

    if (supabaseClient) {
      try {
        const { data } = await supabaseClient
          .from('inventory_transections')
          .select('doc_no')
          .ilike('doc_no', `${prefix}%`)
          .order('doc_no', { ascending: false })
          .limit(30);
        const dbMax = extractMaxRwSeq(data, prefix);
        if (dbMax > maxSeq) maxSeq = dbMax;
      } catch (err) {
        console.warn('doc_no sequence lookup fallback:', err);
      }
    }

    const nextDoc = `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
    if (reqId === docNoRequestSeq) {
      applyDocNoUI(nextDoc);
    }
    return nextDoc;
  }

  function getSelectedWorkbenchItem() {
    const id = String(invState.selectedItemId || $('#invTxItemSelect')?.value || '').trim();
    if (!id) return null;
    return invState.items.find(i => String(i.article_id) === id) || null;
  }

  function getCartReservedQty(articleId, excludeUid = '') {
    const target = String(articleId || '');
    return (invState.cart || []).reduce((sum, entry) => {
      if (excludeUid && entry.uid === excludeUid) return sum;
      return String(entry.article_id) === target ? sum + Number(entry.qty || 0) : sum;
    }, 0);
  }

  function getAvailableStockForDraft(item, txType, adjustDir, excludeUid = '') {
    if (!item) return 0;
    const reserved = getCartReservedQty(item.article_id, excludeUid);
    if (['WITHDRAW', 'BORROW', 'REPAIR_OUT', 'DISPOSE'].includes(txType) || (txType === 'ADJUST' && adjustDir === 'sub')) {
      return Math.max(0, Number(item.onhand || 0) - reserved);
    }
    return Number(item.onhand || 0);
  }

  function computeTxDelta(item, txType, qty, adjustDir, baseOverride = null) {
    const prev = baseOverride ? { ...baseOverride } : {
      onhand: Number(item?.onhand || 0),
      borrowed_out: Number(item?.borrowed_out || 0),
      in_repair: Number(item?.in_repair || 0),
      disposed_total: Number(item?.disposed_total || 0)
    };
    const next = { ...prev };
    let error = '';

    if (!item) return { prev, next, error: '' };
    const safeQty = Math.max(0, Number(qty || 0));
    if (!Number.isFinite(safeQty) || safeQty < 1) {
      return { prev, next, error: 'กรุณาระบุจำนวนตั้งแต่ 1 ขึ้นไป' };
    }

    if (txType === 'WITHDRAW') {
      if (safeQty > prev.onhand) error = `ยอดคงคลังไม่เพียงพอ (เหลือให้เบิก ${prev.onhand})`;
      else next.onhand -= safeQty;
    } else if (txType === 'BORROW') {
      if (safeQty > prev.onhand) error = `ยอดคงคลังไม่เพียงพอ (เหลือให้ยืม ${prev.onhand})`;
      else { next.onhand -= safeQty; next.borrowed_out += safeQty; }
    } else if (txType === 'RETURN') {
      next.onhand += safeQty;
      next.borrowed_out = Math.max(0, prev.borrowed_out - safeQty);
    } else if (txType === 'REPAIR_OUT') {
      if (safeQty > prev.onhand) error = `ยอดคงคลังไม่เพียงพอ (เหลือให้ส่งซ่อม ${prev.onhand})`;
      else { next.onhand -= safeQty; next.in_repair += safeQty; }
    } else if (txType === 'REPAIR_IN') {
      next.onhand += safeQty;
      next.in_repair = Math.max(0, prev.in_repair - safeQty);
    } else if (txType === 'DISPOSE') {
      if (safeQty > prev.onhand) error = `ยอดคงคลังไม่เพียงพอ (เหลือให้จำหน่าย ${prev.onhand})`;
      else { next.onhand -= safeQty; next.disposed_total += safeQty; }
    } else if (txType === 'ADJUST') {
      if (adjustDir === 'sub') {
        if (safeQty > prev.onhand) error = `ไม่สามารถปรับลดเกินยอดคงคลังได้ (เหลือ ${prev.onhand})`;
        else next.onhand -= safeQty;
      } else {
        next.onhand += safeQty;
      }
    }
    return { prev, next, error };
  }

  function syncWorkbenchModeUI() {
    const mode = String($('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    const adjustDir = $('#invTxAdjustDir')?.value || 'add';
    $$('#invModeGrid [data-tx-mode]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.txMode === mode);
    });
    if ($('#invTxDueDateGroup')) $('#invTxDueDateGroup').style.display = mode === 'BORROW' ? 'flex' : 'none';
    if ($('#invTxAdjustDirWrap')) $('#invTxAdjustDirWrap').style.display = mode === 'ADJUST' ? 'flex' : 'none';
    $$('[data-adjust-dir]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.adjustDir === adjustDir);
    });
    const meta = TX_MODE_META[mode] || TX_MODE_META.WITHDRAW;
    const modeText = mode === 'ADJUST'
      ? `${meta.label} (${adjustDir === 'sub' ? 'ลดยอด' : 'เพิ่มยอด'})`
      : meta.label;
    if ($('#wbSlipModeTitle')) $('#wbSlipModeTitle').textContent = modeText;
  }

  function setTxMode(mode) {
    const clean = String(mode || 'WITHDRAW').toUpperCase();
    if ((clean === 'DISPOSE' || clean === 'ADJUST') && !canManageEmployees()) {
      notify('เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้น');
      return;
    }
    if ($('#invTxType')) $('#invTxType').value = clean;
    syncWorkbenchModeUI();
    ensureVoucherDocNo(false, clean);
    renderVoucherCart();
    updateWorkbenchPreview();
  }

  function setAdjustDir(dir) {
    const clean = dir === 'sub' ? 'sub' : 'add';
    if ($('#invTxAdjustDir')) $('#invTxAdjustDir').value = clean;
    syncWorkbenchModeUI();
    renderVoucherCart();
    updateWorkbenchPreview();
  }

  function setVoucherPage(page) {
    const target = page === 'summary' ? 'summary' : 'entry';
    invState.voucherPage = target;
    if ($('#wbPageEntry')) $('#wbPageEntry').style.display = target === 'entry' ? 'grid' : 'none';
    if ($('#wbPageSummary')) $('#wbPageSummary').style.display = target === 'summary' ? 'block' : 'none';

    const s1 = $('#wbFlowStep1Btn');
    const s2 = $('#wbFlowStep2Btn');
    if (s1) {
      s1.classList.toggle('is-active', target === 'entry');
      s1.classList.toggle('is-done', target === 'summary');
    }
    if (s2) {
      s2.classList.toggle('is-active', target === 'summary');
    }

    if (target === 'summary') {
      renderVoucherSummary();
    } else {
      renderVoucherCart();
      updateWorkbenchPreview();
    }
  }

  function clearDraftFields() {
    invState.selectedItemId = '';
    invState.txItemQuery = '';
    if ($('#invTxItemSelect')) $('#invTxItemSelect').value = '';
    if ($('#invTxItemSearch')) $('#invTxItemSearch').value = '';
    if ($('#invTxQty')) $('#invTxQty').value = '1';
    if ($('#wbSparePartChk')) $('#wbSparePartChk').checked = false;
    syncSparePartUI();
    if ($('#invTxError')) { $('#invTxError').textContent = ''; $('#invTxError').classList.remove('show'); }
    renderFilteredInventorySelect('', false);
    updateWorkbenchPreview();
  }

  function syncSparePartUI() {
    const chk = $('#wbSparePartChk');
    const noteInp = $('#invTxNote');
    const labelWrap = chk?.closest('.wb-spare-toggle');
    const checked = Boolean(chk?.checked);
    if (labelWrap) labelWrap.classList.toggle('is-checked', checked);
    if (noteInp) {
      if (checked) {
        noteInp.value = 'Spare Part';
        noteInp.disabled = true;
      } else {
        if (noteInp.value === 'Spare Part') noteInp.value = '';
        noteInp.disabled = false;
      }
    }
  }

  function renderWorkbenchSelectedItem(item) {
    const card = $('#wbSelectedItemCard');
    const changeBtn = $('#wbChangeItemBtn');
    const emptyState = $('#wbItemEmptyState');
    const quickList = $('#wbItemQuickList');
    if (!card) return;

    if (!item) {
      card.style.display = 'none';
      if (changeBtn) changeBtn.style.display = 'none';
      return;
    }

    const unit = item.unit || 'PC';
    const reserved = getCartReservedQty(item.article_id);
    const availableAfterCart = Math.max(0, Number(item.onhand || 0) - reserved);
    card.innerHTML = `
      <div class="wb-sel-main">
        <div class="wb-sel-kicker">${escapeHtml(item.article_id)}${item.article_no ? ` · ${escapeHtml(item.article_no)}` : ''}</div>
        <div class="wb-sel-title">${escapeHtml(getItemTitle(item))}</div>
        <div class="wb-sel-meta">${escapeHtml(getBrandModelText(item))} · ${escapeHtml(getShelfText(item))}${reserved > 0 ? ` · ในใบนี้แล้ว ${formatNum(reserved)} ${escapeHtml(unit)}` : ''}</div>
      </div>
      <div class="wb-sel-stats">
        <div class="wb-sel-stat">
          <small>คงเหลือพร้อมใช้</small>
          <strong>${formatNum(availableAfterCart)}</strong>
        </div>
        <div class="wb-sel-stat">
          <small>ยืมค้าง</small>
          <strong>${formatNum(item.borrowed_out)}</strong>
        </div>
        <div class="wb-sel-stat">
          <small>ซ่อม (${escapeHtml(unit)})</small>
          <strong>${formatNum(item.in_repair)}</strong>
        </div>
      </div>
    `;
    card.style.display = 'flex';
    if (changeBtn) changeBtn.style.display = 'inline-flex';
    if (emptyState) emptyState.style.display = 'none';
    if (quickList) quickList.style.display = 'none';
  }

  function renderFilteredInventorySelect(preferredArticleId = '', lockSelected = false) {
    const sel = $('#invTxItemSelect');
    const quickList = $('#wbItemQuickList');
    const emptyState = $('#wbItemEmptyState');
    if (!sel) return;

    if (preferredArticleId && lockSelected) {
      invState.selectedItemId = String(preferredArticleId);
    }

    const q = (invState.txItemQuery || '').trim().toLowerCase();
    const selectedItem = invState.selectedItemId
      ? invState.items.find(i => String(i.article_id) === String(invState.selectedItemId)) || null
      : null;

    // Keep hidden select synchronized with full options when needed
    sel.innerHTML = '<option value="">-- ยังไม่ได้เลือก --</option>' + invState.items.map(item =>
      `<option value="${escapeHtml(item.article_id)}">${escapeHtml(item.article_id)}</option>`
    ).join('');
    sel.value = selectedItem ? selectedItem.article_id : '';

    // Case 1: item is explicitly selected and locked
    if (selectedItem && !q) {
      renderWorkbenchSelectedItem(selectedItem);
      updateTxStockHint(selectedItem.article_id);
      updateWorkbenchPreview();
      return;
    }

    // Case 2: nothing selected and search box is empty -> keep list BLANK until user searches & picks
    if (!q) {
      renderWorkbenchSelectedItem(null);
      if (quickList) {
        quickList.innerHTML = '';
        quickList.style.display = 'none';
      }
      if (emptyState) emptyState.style.display = 'block';
      updateTxStockHint('');
      updateWorkbenchPreview();
      return;
    }

    // Case 3: user is actively searching -> show matches below the search input
    const matches = invState.items.filter(item => [
      item.article_id, item.article_no, item.article_desc, item.short_name,
      item.group_name, item.brand, item.model, getShelfText(item)
    ].filter(Boolean).join(' ').toLowerCase().includes(q));

    if (emptyState) emptyState.style.display = 'none';
    if (!quickList) return;

    if (!matches.length) {
      quickList.innerHTML = '<div class="wb-empty-note">ไม่พบอุปกรณ์ที่ตรงกับคำค้นหา ลองใช้คำค้นอื่น</div>';
      quickList.style.display = 'grid';
      if (!selectedItem) renderWorkbenchSelectedItem(null);
      return;
    }

    const displaySlice = matches.slice(0, 12);
    quickList.innerHTML = displaySlice.map(item => {
      const reserved = getCartReservedQty(item.article_id);
      const onhand = Number(item.onhand || 0);
      const available = Math.max(0, onhand - reserved);
      const minStock = Number(item.min_stock || 0);
      const stockCls = available === 0 ? 'is-out' : (available <= minStock ? 'is-low' : '');
      const isSel = String(item.article_id) === String(invState.selectedItemId);
      return `
        <button type="button" class="wb-item-card${isSel ? ' is-selected' : ''}" data-wb-pick-item="${escapeHtml(item.article_id)}">
          <div class="wb-item-card-top">
            <span class="wb-item-code">${escapeHtml(item.article_id)}</span>
            <span class="wb-item-stock ${stockCls}">คงคลัง ${formatNum(available)} ${escapeHtml(item.unit || 'PC')}</span>
          </div>
          <div class="wb-item-title">${escapeHtml(getItemTitle(item))}</div>
          <div class="wb-item-meta">${escapeHtml(item.group_name || '-')} · ${escapeHtml(getShelfText(item))}${reserved > 0 ? ` · ในใบแล้ว ${formatNum(reserved)}` : ''}</div>
        </button>
      `;
    }).join('') + (matches.length > 12 ? `<div class="wb-empty-note">แสดง 12 จาก ${formatNum(matches.length)} รายการ — พิมพ์ค้นหาเพื่อกรองเพิ่มเติม</div>` : '');
    quickList.style.display = 'grid';
  }

  function updateTxStockHint(articleId) {
    const hint = $('#invTxStockHint');
    if (!hint) return;
    const item = articleId ? invState.items.find(i => String(i.article_id) === String(articleId)) : null;
    if (!item) {
      hint.textContent = 'พิมพ์คำค้นหาด้านบนเพื่อค้นหาอุปกรณ์ แล้วคลิกเลือก';
      return;
    }
    hint.textContent = `เลือกแล้ว: ${item.article_id} · คงคลัง ${formatNum(item.onhand)} ${item.unit || 'PC'} · ยืมค้าง ${formatNum(item.borrowed_out)} · ซ่อม ${formatNum(item.in_repair)}`;
  }

  function renderWorkbenchSelectedEmployee() {
    const banner = $('#wbSelectedEmpBanner');
    if (!banner) return;
    const empId = ($('#invTxEmpId')?.value || '').trim();
    const empName = ($('#invTxPerson')?.value || '').trim();
    if (!empId && !empName) {
      banner.style.display = 'none';
      return;
    }
    const initials = (empName || empId).replace(/^(นาย|นาง|นางสาว|น\.ส\.|ดร\.)\s*/g, '').slice(0, 2).toUpperCase() || 'EM';
    banner.innerHTML = `
      <div class="wb-selected-emp-info">
        <span class="wb-emp-avatar">${escapeHtml(initials)}</span>
        <div>
          <strong>${escapeHtml(empName || empId)}</strong>
          <small>${escapeHtml(empId || 'ไม่ระบุรหัส')}</small>
        </div>
      </div>
      <button type="button" class="emp-btn-ghost btn-sm" id="wbClearEmpBtn">เปลี่ยนคน</button>
    `;
    banner.style.display = 'flex';
  }

  function formatDeltaHtml(prevVal, nextVal, hasErr) {
    if (hasErr && prevVal !== nextVal) return `<span class="wb-delta-err">ไม่พอ</span>`;
    if (prevVal === nextVal) return `<strong>${formatNum(prevVal)}</strong>`;
    const cls = nextVal > prevVal ? 'wb-delta-up' : 'wb-delta-down';
    return `${formatNum(prevVal)} → <span class="${cls}">${formatNum(nextVal)}</span>`;
  }

  function updateWorkbenchPreview() {
    const mode = String($('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    const adjustDir = $('#invTxAdjustDir')?.value || 'add';
    const qty = Math.max(1, parseInt($('#invTxQty')?.value || '1', 10) || 1);
    const item = getSelectedWorkbenchItem();
    const unit = item?.unit || '—';
    const empId = ($('#invTxEmpId')?.value || '').trim();
    const empName = ($('#invTxPerson')?.value || '').trim();
    const dueDate = ($('#invTxDueDate')?.value || '').trim();

    if ($('#wbQtyUnitHint')) $('#wbQtyUnitHint').textContent = `หน่วย: ${unit}`;
    $$('[data-qty-set]').forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.dataset.qtySet) === qty);
    });

    const reserved = item ? getCartReservedQty(item.article_id) : 0;
    const isOutMode = ['WITHDRAW', 'BORROW', 'REPAIR_OUT', 'DISPOSE'].includes(mode) || (mode === 'ADJUST' && adjustDir === 'sub');
    const baseSnapshot = item ? {
      onhand: Math.max(0, Number(item.onhand || 0) - (isOutMode ? reserved : 0)),
      borrowed_out: Number(item.borrowed_out || 0),
      in_repair: Number(item.in_repair || 0),
      disposed_total: Number(item.disposed_total || 0)
    } : null;
    const { prev, next, error } = computeTxDelta(item, mode, qty, adjustDir, baseSnapshot);

    // Capacity bar
    const capLabel = $('#wbCapacityLabel');
    const capPct = $('#wbCapacityPct');
    const capFill = $('#wbCapacityFill');
    if (capLabel && capPct && capFill) {
      if (!item) {
        capLabel.textContent = 'เลือกรายการอุปกรณ์ในขั้นตอนที่ 3 เพื่อดูยอดคงเหลือ';
        capLabel.parentElement?.classList.remove('is-warn', 'is-err');
        capPct.textContent = '—';
        capFill.style.width = '0%';
        capFill.className = '';
      } else if (error) {
        capLabel.textContent = error;
        capLabel.parentElement?.classList.add('is-err');
        capLabel.parentElement?.classList.remove('is-warn');
        capPct.textContent = 'เกินยอด';
        capFill.style.width = '100%';
        capFill.className = 'is-err';
      } else {
        const minStock = Number(item.min_stock || 0);
        const base = Math.max(1, prev.onhand, next.onhand, minStock * 2);
        const pct = Math.min(100, Math.round((next.onhand / base) * 100));
        capLabel.textContent = `คงคลังหลังเพิ่มรายการนี้: ${formatNum(next.onhand)} ${unit}${reserved > 0 ? ` (หักในใบแล้ว ${formatNum(reserved)})` : ''}`;
        const isLow = next.onhand <= minStock;
        capLabel.parentElement?.classList.toggle('is-warn', isLow);
        capLabel.parentElement?.classList.remove('is-err');
        capPct.textContent = `${pct}%`;
        capFill.style.width = `${pct}%`;
        capFill.className = isLow ? 'is-warn' : '';
      }
    }

    if ($('#wbSlipEmp')) $('#wbSlipEmp').textContent = [empId, empName].filter(Boolean).join(' · ') || 'ยังไม่ระบุ (ข้อ 2)';
    if ($('#wbSlipDueRow')) $('#wbSlipDueRow').style.display = mode === 'BORROW' ? 'flex' : 'none';
    if ($('#wbSlipDue')) $('#wbSlipDue').textContent = dueDate || 'ยังไม่ระบุ';

    const chkEmp = $('[data-check="emp"]');
    const chkCart = $('[data-check="cart"]');
    if (chkEmp) chkEmp.className = `wb-check-item${(empId || empName) ? ' is-ready' : ''}`;
    if (chkCart) chkCart.className = `wb-check-item${invState.cart.length > 0 ? ' is-ready' : ''}`;

    const addBtn = $('#wbAddToCartBtn');
    if (addBtn) {
      addBtn.disabled = !item || Boolean(error);
    }

    renderWorkbenchSelectedEmployee();
  }

  function renderVoucherCart() {
    const listEl = $('#wbCartList');
    const countEl = $('#wbCartCountLabel');
    const nextBtn = $('#wbNextStepBtn');
    const cart = invState.cart || [];
    const totalUnits = cart.reduce((s, entry) => s + Number(entry.qty || 0), 0);

    if (countEl) countEl.textContent = `${formatNum(cart.length)} รายการ · ${formatNum(totalUnits)} ชิ้น`;

    if (listEl) {
      if (!cart.length) {
        listEl.innerHTML = '<div class="wb-cart-empty">ยังไม่มีรายการในใบนี้<br />เลือกอุปกรณ์แล้วกด &ldquo;+ เพิ่มรายการลงใบนี้&rdquo;</div>';
      } else {
        const itemMap = new Map(invState.items.map(i => [String(i.article_id), i]));
        listEl.innerHTML = cart.map(entry => {
          const item = itemMap.get(String(entry.article_id));
          const title = item ? getItemTitle(item) : entry.article_id;
          const unit = item?.unit || 'PC';
          const jobText = entry.isSparePart ? 'Spare Part' : (entry.job_id || 'ไม่ระบุ Job ID');
          return `
            <div class="wb-cart-item">
              <div class="wb-cart-item-top">
                <div class="wb-cart-item-info">
                  <div class="wb-cart-item-code">${escapeHtml(entry.article_id)}</div>
                  <div class="wb-cart-item-name">${escapeHtml(title)}</div>
                </div>
                <button type="button" class="wb-cart-remove" data-cart-remove="${escapeHtml(entry.uid)}" title="ลบรายการนี้">×</button>
              </div>
              <div class="wb-cart-item-bottom">
                <span class="wb-cart-job" title="${escapeHtml(jobText)}">${escapeHtml(jobText)}</span>
                <div class="wb-cart-qty-ctrl">
                  <button type="button" class="wb-cart-qbtn" data-cart-step="${escapeHtml(entry.uid)}" data-delta="-1">−</button>
                  <span class="wb-cart-qval">${formatNum(entry.qty)} ${escapeHtml(unit)}</span>
                  <button type="button" class="wb-cart-qbtn" data-cart-step="${escapeHtml(entry.uid)}" data-delta="1">+</button>
                </div>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    if (nextBtn) {
      nextBtn.textContent = cart.length
        ? `Next · ใบสรุปรายการ (${formatNum(cart.length)}) ›`
        : 'Next · ใบสรุปรายการ ›';
    }
    const chkCart = $('[data-check="cart"]');
    if (chkCart) chkCart.className = `wb-check-item${cart.length > 0 ? ' is-ready' : ''}`;
  }

  function addDraftItemToCart(silentIfEmpty = false) {
    const errEl = $('#invTxError');
    const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.add('show'); } };
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }

    const mode = String($('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    const adjustDir = $('#invTxAdjustDir')?.value || 'add';
    const item = getSelectedWorkbenchItem();
    if (!item) {
      if (!silentIfEmpty) showErr('กรุณาค้นหาและเลือกอุปกรณ์ในขั้นตอนที่ 3 ก่อน');
      return false;
    }

    const qty = Math.max(1, parseInt($('#invTxQty')?.value || '1', 10) || 1);
    const reserved = getCartReservedQty(item.article_id);
    const isOutMode = ['WITHDRAW', 'BORROW', 'REPAIR_OUT', 'DISPOSE'].includes(mode) || (mode === 'ADJUST' && adjustDir === 'sub');
    const baseSnapshot = {
      onhand: Math.max(0, Number(item.onhand || 0) - (isOutMode ? reserved : 0)),
      borrowed_out: Number(item.borrowed_out || 0),
      in_repair: Number(item.in_repair || 0),
      disposed_total: Number(item.disposed_total || 0)
    };
    const { error } = computeTxDelta(item, mode, qty, adjustDir, baseSnapshot);
    if (error) {
      showErr(error);
      return false;
    }

    const isSparePart = Boolean($('#wbSparePartChk')?.checked);
    const rawJob = isSparePart ? 'Spare Part' : ($('#invTxNote')?.value || '').trim();
    if (!isSparePart && !rawJob) {
      showErr('กรุณาระบุเลขงาน (Job ID) / หมายเหตุ หรือติ๊กช่อง Spare Part');
      $('#invTxNote')?.focus();
      return false;
    }

    const existing = invState.cart.find(c =>
      String(c.article_id) === String(item.article_id) && c.job_id === rawJob
    );
    if (existing) {
      existing.qty += qty;
    } else {
      invState.cart.push({
        uid: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        article_id: item.article_id,
        qty,
        job_id: rawJob,
        isSparePart
      });
    }

    clearDraftFields();
    renderVoucherCart();
    updateWorkbenchPreview();
    notify(`เพิ่ม ${item.article_id} (${qty} ${item.unit || 'PC'}) ลงใบ ${invState.voucherDocNo}`);
    return true;
  }

  function renderVoucherSummary() {
    const mode = String($('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    const adjustDir = $('#invTxAdjustDir')?.value || 'add';
    const meta = TX_MODE_META[mode] || TX_MODE_META.WITHDRAW;
    const modeLabel = mode === 'ADJUST'
      ? `${meta.label} (${adjustDir === 'sub' ? 'ลดยอด' : 'เพิ่มยอด'})`
      : meta.label;
    const empId = ($('#invTxEmpId')?.value || '').trim();
    const empName = ($('#invTxPerson')?.value || '').trim();
    const hasEmp = Boolean(empId || empName);
    const dueDate = ($('#invTxDueDate')?.value || '').trim();
    const cart = invState.cart || [];
    const totalUnits = cart.reduce((s, e) => s + Number(e.qty || 0), 0);

    if ($('#wbSumDocNo')) $('#wbSumDocNo').textContent = invState.voucherDocNo || '—';
    if ($('#wbSumMode')) $('#wbSumMode').textContent = modeLabel;
    if ($('#wbSumModeFull')) $('#wbSumModeFull').textContent = `${modeLabel} (${mode})`;
    if ($('#wbSumDate')) $('#wbSumDate').textContent = new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
    if ($('#wbSumEmp')) $('#wbSumEmp').textContent = [empId, empName].filter(Boolean).join(' · ') || 'ยังไม่ระบุ (กรุณาระบุในข้อ 2)';
    if ($('#wbSumDueCell')) $('#wbSumDueCell').style.display = mode === 'BORROW' ? 'block' : 'none';
    if ($('#wbSumDue')) $('#wbSumDue').textContent = dueDate || 'ยังไม่ระบุ';
    if ($('#wbSumTotals')) $('#wbSumTotals').textContent = `${formatNum(cart.length)} รายการ · ${formatNum(totalUnits)} ชิ้น`;

    const tbody = $('#wbSummaryTableBody');
    const sumErr = $('#wbSummaryError');
    if (sumErr) { sumErr.textContent = ''; sumErr.classList.remove('show'); }

    if (!tbody) return;
    if (!cart.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="emp-empty-cell">ยังไม่มีรายการในใบสรุป — กดกลับไปเพิ่มรายการ</td></tr>';
      if ($('#invTxSubmitBtn')) $('#invTxSubmitBtn').disabled = true;
      return;
    }

    const itemMap = new Map(invState.items.map(i => [String(i.article_id), i]));
    const runningMap = new Map();
    let hasAnyErr = false;

    tbody.innerHTML = cart.map((entry, idx) => {
      const item = itemMap.get(String(entry.article_id));
      const unit = item?.unit || 'PC';
      const title = item ? getItemTitle(item) : entry.article_id;
      const shelf = item ? getShelfText(item) : '-';
      const base = runningMap.get(String(entry.article_id)) || (item ? {
        onhand: Number(item.onhand || 0),
        borrowed_out: Number(item.borrowed_out || 0),
        in_repair: Number(item.in_repair || 0),
        disposed_total: Number(item.disposed_total || 0)
      } : { onhand: 0, borrowed_out: 0, in_repair: 0, disposed_total: 0 });

      const { prev, next, error } = computeTxDelta(item, mode, entry.qty, adjustDir, base);
      if (error) hasAnyErr = true;
      else runningMap.set(String(entry.article_id), next);

      return `
        <tr>
          <td class="tabular">${idx + 1}</td>
          <td>
            <div class="emp-name-th">${escapeHtml(title)}</div>
            <div class="emp-name-en tabular">${escapeHtml(entry.article_id)}</div>
          </td>
          <td>${escapeHtml(shelf)}</td>
          <td>${escapeHtml(entry.job_id || '-')}</td>
          <td class="num-col"><strong>${formatNum(entry.qty)}</strong> <span class="emp-sub-txt">${escapeHtml(unit)}</span></td>
          <td class="tabular">${item ? formatDeltaHtml(prev.onhand, next.onhand, Boolean(error)) : '—'}</td>
          <td style="text-align:right;">
            <button type="button" class="inv-row-btn" data-sum-remove="${escapeHtml(entry.uid)}">ลบ</button>
          </td>
        </tr>
      `;
    }).join('');

    const hasMissingJob = cart.some(entry => !String(entry.job_id || '').trim());
    const submitBtn = $('#invTxSubmitBtn');
    if (submitBtn && !invState.isSubmittingTx) {
      submitBtn.disabled = hasAnyErr || !hasEmp || hasMissingJob || !cart.length;
      submitBtn.textContent = `${meta.verb}ทั้งหมด (${formatNum(cart.length)} รายการ)`;
    }
    if (sumErr) {
      if (!hasEmp) {
        sumErr.textContent = 'กรุณากลับไประบุผู้ทำรายการในขั้นตอนที่ 2 ก่อนยืนยันบันทึก';
        sumErr.classList.add('show');
      } else if (hasMissingJob) {
        sumErr.textContent = 'มีรายการที่ยังไม่ได้ระบุเลขงาน (Job ID) / หมายเหตุ กรุณากลับไปแก้ไข';
        sumErr.classList.add('show');
      } else if (hasAnyErr) {
        sumErr.textContent = 'มีรายการที่ยอดคงคลังไม่เพียงพอ กรุณาลดจำนวนหรือลบรายการนั้นก่อนยืนยัน';
        sumErr.classList.add('show');
      }
    }
  }

  function openQuickTransaction(mode, articleId, prefill = {}) {
    if ((mode === 'DISPOSE' || mode === 'ADJUST') && !canManageEmployees()) {
      notify('เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้น');
      return;
    }
    invState.txItemQuery = '';
    invState.selectedItemId = String(articleId || '');
    invState.voucherPage = 'entry';
    if ($('#invTxItemSearch')) $('#invTxItemSearch').value = '';
    setTxMode(mode);
    if (prefill.qty && $('#invTxQty')) $('#invTxQty').value = String(Math.max(1, Number(prefill.qty)));
    if (prefill.empId !== undefined && $('#invTxEmpId')) $('#invTxEmpId').value = prefill.empId || '';
    if (prefill.empName !== undefined && $('#invTxPerson')) $('#invTxPerson').value = prefill.empName || '';
    if (prefill.jobId !== undefined) {
      const isSpare = String(prefill.jobId).toLowerCase() === 'spare part';
      if ($('#wbSparePartChk')) $('#wbSparePartChk').checked = isSpare;
      if ($('#invTxNote')) $('#invTxNote').value = prefill.jobId || '';
      syncSparePartUI();
    }
    switchInventoryTab('เบิก-ยืม-คืน');
  }

  function renderNewItemGroupSuggestions() {
    const box = $('#wbGroupSuggestions');
    if (!box) return;
    const groups = [...new Set(invState.items.map(i => i.group_name).filter(Boolean))].sort().slice(0, 6);
    if (!groups.length) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = groups.map(g =>
      `<button type="button" class="wb-chip-btn" data-group-pick="${escapeHtml(g)}">${escapeHtml(g)}</button>`
    ).join('');
  }

  function updateNewItemPreview() {
    const code = ($('#invNewCode')?.value || '').trim().toUpperCase();
    const cat = ($('#invNewCategory')?.value || '').trim();
    const name = ($('#invNewName')?.value || '').trim();
    const brand = ($('#invNewBrand')?.value || '').trim();
    const model = ($('#invNewModel')?.value || '').trim();
    const onhand = Math.max(0, parseInt($('#invNewQty')?.value || '0', 10) || 0);
    const minStock = Math.max(0, parseInt($('#invNewMinQty')?.value || '1', 10) || 0);
    const unit = ($('#invNewUnit')?.value || 'PC').trim() || 'PC';
    const shelfRaw = ($('#invNewLocation')?.value || '').trim();
    const [shelfId, shelfRow] = shelfRaw.includes('/') ? shelfRaw.split('/').map(s => s.trim()) : [shelfRaw, ''];

    if ($('#wbNewPreviewCode')) $('#wbNewPreviewCode').textContent = code || 'AR--------';
    if ($('#wbNewPreviewName')) $('#wbNewPreviewName').textContent = name || 'ชื่อและรายละเอียดอุปกรณ์จะแสดงที่นี่';
    if ($('#wbNewPreviewMeta')) {
      const bm = [brand, model].filter(Boolean).join(' ') || '—';
      $('#wbNewPreviewMeta').textContent = `กลุ่ม: ${cat || '—'} · ยี่ห้อ/รุ่น: ${bm}`;
    }
    if ($('#wbNewPreviewShelf')) $('#wbNewPreviewShelf').textContent = [shelfId, shelfRow].filter(Boolean).join(' / ') || '—';
    if ($('#wbNewPreviewQty')) $('#wbNewPreviewQty').textContent = `${formatNum(onhand)} ${unit}`;
    if ($('#wbNewPreviewMin')) $('#wbNewPreviewMin').textContent = `${formatNum(minStock)} ${unit}`;
    if ($('#wbShelfTagLoc')) $('#wbShelfTagLoc').textContent = `${shelfId || 'SH-?'} · ${shelfRow || 'R?'}`;
    if ($('#wbShelfTagId')) $('#wbShelfTagId').textContent = code || 'ARTICLE ID';

    const statusEl = $('#wbNewPreviewStatus');
    if (statusEl) {
      if (onhand === 0) {
        statusEl.textContent = 'หมดคลัง';
        statusEl.className = 'wb-preview-state';
      } else if (onhand <= minStock) {
        statusEl.textContent = 'สต็อกต่ำ';
        statusEl.className = 'wb-preview-state is-low';
      } else {
        statusEl.textContent = 'พร้อมใช้งาน';
        statusEl.className = 'wb-preview-state is-ok';
      }
    }

    $$('[data-unit-pick]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.unitPick.toUpperCase() === unit.toUpperCase());
    });
  }

  function renderTxEmployeeSearchResults() {
    const box = $('#invTxEmpResults');
    if (!box) return;
    const q = (invState.txEmpQuery || '').trim().toLowerCase();
    if (!q) {
      box.innerHTML = '';
      box.style.display = 'none';
      return;
    }

    const matches = invState.directoryEmployees.filter(emp =>
      [emp.emp_id, emp.fullname_th, emp.fullname_en].filter(Boolean).join(' ').toLowerCase().includes(q)
    ).slice(0, 8);

    if (!matches.length) {
      box.innerHTML = '<div class="emp-search-option">ไม่พบพนักงาน</div>';
      box.style.display = 'flex';
      return;
    }

    box.innerHTML = matches.map(emp => `
      <button type="button" class="emp-search-option" data-pick-emp-id="${escapeHtml(emp.emp_id)}" data-pick-emp-name="${escapeHtml(emp.fullname_th || '')}">
        <strong>${escapeHtml(emp.emp_id || '-')}</strong>
        <span>${escapeHtml(emp.fullname_th || '-')}</span>
        <small>${escapeHtml(emp.section || '')}</small>
      </button>
    `).join('');
    box.style.display = 'flex';
  }

  const INVENTORY_IMAGE_BUCKET = 'part-images';
  const INV_IMG_PLACEHOLDER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/></svg>';

  function isDirectImageUrl(raw) {
    return /^(https?:\/\/|data:image\/|\/)/i.test(String(raw || '').trim());
  }

  function getCachedInventoryImageUrl(rawImage) {
    const raw = String(rawImage || '').trim();
    if (!raw) return '';
    if (isDirectImageUrl(raw)) return raw;
    if (invState.imageUrlCache.has(raw)) return invState.imageUrlCache.get(raw) || '';
    const directPublicUrl = `${SUPABASE_URL}/storage/v1/object/public/${INVENTORY_IMAGE_BUCKET}/${encodeURIComponent(raw)}`;
    return directPublicUrl;
  }

  async function discoverInventoryStorageBuckets() {
    if (!supabaseClient || invState.bucketsChecked) return;
    invState.bucketsChecked = true;
    try {
      const { data, error } = await supabaseClient.storage.listBuckets();
      if (error || !Array.isArray(data) || !data.length) return;
      invState.storageBuckets = data;

      const uniqueNames = [...new Set(invState.items.map(i => String(i.image || '').trim()).filter(v => v && !isDirectImageUrl(v)))];
      if (!uniqueNames.length) return;

      let resolvedAny = false;
      await Promise.all(uniqueNames.map(async filename => {
        for (const bucket of invState.storageBuckets) {
          if (bucket.public) {
            const pub = supabaseClient.storage.from(bucket.name).getPublicUrl(filename)?.data?.publicUrl;
            if (pub) {
              try {
                const res = await fetch(pub, { method: 'HEAD' });
                if (res.ok) {
                  invState.imageUrlCache.set(filename, pub);
                  resolvedAny = true;
                  return;
                }
              } catch {}
            }
          } else {
            try {
              const { data: signed } = await supabaseClient.storage.from(bucket.name).createSignedUrl(filename, 3600);
              if (signed?.signedUrl) {
                invState.imageUrlCache.set(filename, signed.signedUrl);
                resolvedAny = true;
                return;
              }
            } catch {}
          }
        }
      }));
      if (resolvedAny) renderInventoryTable();
    } catch (err) {
      console.warn('storage bucket discovery skipped:', err);
    }
  }

  function openInventoryImageModal(item) {
    const modal = $('#invImagePreviewModal');
    const body = $('#invImgModalBody');
    if (!modal || !body || !item) return;
    const rawImg = String(item.image || '').trim();
    const resolvedUrl = getCachedInventoryImageUrl(rawImg);

    const renderEmpty = message => {
      body.innerHTML = `<div class="inv-img-modal-empty">${INV_IMG_PLACEHOLDER_SVG}<span>${escapeHtml(message)}</span></div>`;
    };
    if (resolvedUrl) {
      body.innerHTML = '';
      const img = document.createElement('img');
      img.src = resolvedUrl;
      img.alt = getItemTitle(item);
      img.addEventListener('error', () => {
        renderEmpty(`ไม่พบไฟล์รูปภาพ: ${rawImg || '-'}`);
      });
      body.appendChild(img);
    } else {
      renderEmpty('รายการนี้ยังไม่มีรูปภาพ');
    }

    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeInventoryImageModal() {
    const modal = $('#invImagePreviewModal');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
  }

  let voucherPrintOnClose = null;
  let currentVoucherMeta = null;

  function openVoucherPrintModal(voucher, onClose = null) {
    const modal = $('#invVoucherPrintModal');
    const sheet = $('#voucherPrintSheet');
    if (!modal || !sheet || !voucher) return;
    voucherPrintOnClose = onClose;

    const meta = TX_MODE_META[voucher.txType] || TX_MODE_META.WITHDRAW;
    const docTitle = meta.docTitle || meta.label;
    currentVoucherMeta = { docNo: voucher.docNo || 'DOC', docTitle };
    const modeLabel = voucher.txType === 'ADJUST'
      ? `${meta.label} (${voucher.adjustDir === 'sub' ? 'ลดยอด' : 'เพิ่มยอด'})`
      : meta.label;
    const createdDate = voucher.createdAt instanceof Date ? voucher.createdAt : new Date(voucher.createdAt || Date.now());
    const dateFull = createdDate.toLocaleString('th-TH', { dateStyle: 'long', timeStyle: 'short' });
    const dateShort = createdDate.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });

    const issuerEmp = authState.employee || {};
    const issuerName = (issuerEmp.fullname_th || issuerEmp.fullname_en || authState.session?.user?.email || 'ผู้ใช้งานระบบ').trim();
    const issuerId = (issuerEmp.emp_id || '').trim();

    const opName = (voucher.empName || '').trim() || '-';
    const opId = (voucher.empId || '').trim();
    const rows = Array.isArray(voucher.items) ? voucher.items : [];
    const totalUnits = rows.reduce((s, r) => s + Number(r.qty || 0), 0);

    if ($('#vpToolbarDocNo')) $('#vpToolbarDocNo').textContent = voucher.docNo || '-';

    // Chunk rows explicitly so every A4 portrait page has its own header, table, and bottom signature block
    const ROWS_PER_PAGE = 12;
    const pages = [];
    if (!rows.length) {
      pages.push([]);
    } else {
      for (let i = 0; i < rows.length; i += ROWS_PER_PAGE) {
        pages.push(rows.slice(i, i + ROWS_PER_PAGE));
      }
    }
    const totalPages = pages.length;

    sheet.innerHTML = pages.map((pageRows, pageIdx) => {
      const startIndex = pageIdx * ROWS_PER_PAGE;
      const isLastPage = pageIdx === totalPages - 1;
      const rowHtml = pageRows.map((r, idx) => `
        <tr>
          <td class="vp-center">${startIndex + idx + 1}</td>
          <td><strong>${escapeHtml(r.article_id || '-')}</strong>${r.article_no ? `<div class="vp-item-sub">${escapeHtml(r.article_no)}</div>` : ''}</td>
          <td>
            <strong>${escapeHtml(r.title || r.article_desc || r.short_name || r.article_id || '-')}</strong>
            ${(r.brand || r.model) ? `<div class="vp-item-sub">${escapeHtml([r.brand, r.model].filter(Boolean).join(' · '))}</div>` : ''}
          </td>
          <td class="vp-center">${escapeHtml(r.shelf || '-')}</td>
          <td>${escapeHtml(r.job_id || '-')}</td>
          <td class="vp-num"><strong>${formatNum(Number(r.qty || 0))}</strong></td>
          <td class="vp-center">${escapeHtml(r.unit || 'PC')}</td>
        </tr>
      `).join('');

      const tfootHtml = isLastPage ? `
        <tfoot>
          <tr>
            <td colspan="5" style="text-align:right;">รวมทั้งสิ้น (${formatNum(rows.length)} รายการ)</td>
            <td class="vp-num">${formatNum(totalUnits)}</td>
            <td class="vp-center">ชิ้น</td>
          </tr>
        </tfoot>
      ` : '';

      return `
        <article class="vp-sheet-page">
          <div class="vp-page-top">
            <header class="vp-doc-head">
              <div class="vp-brand">
                <img src="/favicon.ico" alt="BBFNM Portal" />
                <div>
                  <h2>BBFNM Portal V.1.0</h2>
                  <p>Network Workspace · ระบบบริหารคลังอุปกรณ์โครงข่าย</p>
                </div>
              </div>
              <div class="vp-doc-title-box">
                <h1 class="vp-doc-title">${escapeHtml(docTitle)}</h1>
                <div class="vp-doc-no">เลขที่เอกสาร: ${escapeHtml(voucher.docNo || '-')}</div>
                <div class="vp-doc-date">วันที่บันทึก: ${escapeHtml(dateFull)}</div>
                <span class="vp-page-badge">หน้า ${pageIdx + 1} / ${totalPages}</span>
              </div>
            </header>

            <section class="vp-meta-grid">
              <div class="vp-meta-cell">
                <small>ผู้ทำรายการ / ผู้ขอเบิก (อ้างอิงข้อ 2)</small>
                <strong>${escapeHtml([opId, opName].filter(Boolean).join(' · ') || '-')}</strong>
              </div>
              <div class="vp-meta-cell">
                <small>ประเภทรายการ</small>
                <strong>${escapeHtml(modeLabel)} (${escapeHtml(voucher.txType)})</strong>
              </div>
              <div class="vp-meta-cell">
                <small>${voucher.txType === 'BORROW' ? 'กำหนดวันคืน' : 'ผู้บันทึก / ผู้ออกเอกสาร'}</small>
                <strong>${voucher.txType === 'BORROW' ? escapeHtml(voucher.dueDate || 'ไม่ระบุ') : escapeHtml([issuerId, issuerName].filter(Boolean).join(' · '))}</strong>
              </div>
              <div class="vp-meta-cell">
                <small>รวมรายการทั้งใบ</small>
                <strong>${formatNum(rows.length)} รายการ · ${formatNum(totalUnits)} ชิ้น</strong>
              </div>
            </section>

            <table class="vp-table">
              <thead>
                <tr>
                  <th style="width:40px;text-align:center;">#</th>
                  <th style="width:112px;">รหัสอุปกรณ์</th>
                  <th>รายการอุปกรณ์ / ยี่ห้อ &amp; รุ่น</th>
                  <th style="width:84px;text-align:center;">จุดจัดเก็บ</th>
                  <th style="width:136px;">Job ID / หมายเหตุ</th>
                  <th style="width:66px;text-align:right;">จำนวน</th>
                  <th style="width:58px;text-align:center;">หน่วย</th>
                </tr>
              </thead>
              <tbody>
                ${rowHtml || '<tr><td colspan="7" style="text-align:center;color:#64748b;">ไม่มีรายการ</td></tr>'}
              </tbody>
              ${tfootHtml}
            </table>
          </div>

          <div class="vp-page-bottom">
            <section class="vp-signatures">
              <div class="vp-sig-box">
                <div class="vp-sig-role">ผู้ทำรายการ / ผู้ขอเบิก</div>
                <div class="vp-sig-line"></div>
                <div class="vp-sig-name">( ${escapeHtml(opName)} )</div>
                <div class="vp-sig-id">${opId ? `รหัสพนักงาน: ${escapeHtml(opId)}` : '&nbsp;'}</div>
                <div class="vp-sig-date">วันที่ ______ / ______ / ________</div>
              </div>
              <div class="vp-sig-box">
                <div class="vp-sig-role">ผู้จ่ายของ / ผู้บันทึกรายการ</div>
                <div class="vp-sig-line"></div>
                <div class="vp-sig-name">( ${escapeHtml(issuerName)} )</div>
                <div class="vp-sig-id">${issuerId ? `รหัสพนักงาน: ${escapeHtml(issuerId)}` : escapeHtml(authState.session?.user?.email || '')}</div>
                <div class="vp-sig-date">วันที่ ${escapeHtml(dateShort)}</div>
              </div>
              <div class="vp-sig-box">
                <div class="vp-sig-role">ผู้อนุมัติ / ผู้รับทราบ</div>
                <div class="vp-sig-line"></div>
                <div class="vp-sig-name">( ________________________ )</div>
                <div class="vp-sig-id">&nbsp;</div>
                <div class="vp-sig-date">วันที่ ______ / ______ / ________</div>
              </div>
            </section>

            <footer class="vp-footer-note">
              <span>พิมพ์จากระบบ BBFNM Portal V.1.0</span>
              <span>เอกสารอ้างอิง: ${escapeHtml(voucher.docNo || '-')} · หน้า ${pageIdx + 1}/${totalPages}</span>
            </footer>
          </div>
        </article>
      `;
    }).join('');

    document.body.classList.add('is-printing-voucher');
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeVoucherPrintModal() {
    const modal = $('#invVoucherPrintModal');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-printing-voucher');
    if (typeof voucherPrintOnClose === 'function') {
      const cb = voucherPrintOnClose;
      voucherPrintOnClose = null;
      cb();
    }
  }

  function triggerVoucherPrint(mode = 'print') {
    const origTitle = document.title;
    if (mode === 'pdf' && currentVoucherMeta?.docNo) {
      document.title = `${currentVoucherMeta.docNo}_${currentVoucherMeta.docTitle || 'voucher'}`;
      notify('เลือกปลายทางเป็น "Save as PDF" ในหน้าต่างพิมพ์เพื่อบันทึกไฟล์ PDF');
    }
    document.body.classList.add('is-printing-voucher');
    const restore = () => {
      document.title = origTitle;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    setTimeout(() => {
      window.print();
      setTimeout(restore, 1500);
    }, 60);
  }

  async function openVoucherFromHistoryRow(txKey, mode = 'print') {
    const itemMap = new Map(invState.items.map(i => [String(i.article_id), i]));
    const targetTx = invState.txList.find(t => String(t.id) === String(txKey))
      || invState.txList.find(t => String(t.doc_no || '') === String(txKey));
    if (!targetTx) return notify('ไม่พบข้อมูลรายการสำหรับพิมพ์เอกสาร');

    const docNo = String(targetTx.doc_no || '').trim();
    let docRows = docNo
      ? invState.txList.filter(t => String(t.doc_no || '').trim() === docNo)
      : [targetTx];

    if (docNo && supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from('inventory_transections')
          .select('*')
          .eq('doc_no', docNo)
          .order('id', { ascending: true });
        if (!error && Array.isArray(data) && data.length) {
          docRows = data;
        }
      } catch (err) {
        console.warn('voucher history lookup fallback:', err);
      }
    }

    const head = docRows[0] || targetTx;
    const dueMatch = String(head.job_id || '').match(/DUE:(\d{4}-\d{2}-\d{2})/);
    const voucher = {
      docNo: docNo || `TX-${head.id || ''}`,
      txType: String(head.transaction_type || head.tx_type || 'WITHDRAW').toUpperCase(),
      adjustDir: String(head.job_id || '').includes('ADJUST:-') ? 'sub' : 'add',
      dueDate: dueMatch ? dueMatch[1] : '',
      empId: head.emp_id || '',
      empName: head.emp_name || '',
      createdAt: head.created_at ? new Date(head.created_at) : new Date(),
      items: docRows.map(r => {
        const ref = itemMap.get(String(r.article_id));
        return {
          ...r,
          title: r.short_name || r.article_desc || r.article_no || (ref ? getItemTitle(ref) : r.article_id),
          brand: r.brand || ref?.brand || '',
          model: r.model || ref?.model || '',
          shelf: ref ? getShelfText(ref) : '-',
          unit: r.unit || ref?.unit || 'PC'
        };
      })
    };

    openVoucherPrintModal(voucher, null);
    if (mode === 'pdf' || mode === 'print') {
      setTimeout(() => triggerVoucherPrint(mode), 180);
    }
  }

  function renderInventoryThumbHtml(item) {
    const rawImg = String(item?.image || '').trim();
    const resolvedUrl = getCachedInventoryImageUrl(rawImg);
    const title = getItemTitle(item);
    if (!rawImg && !resolvedUrl) {
      return `<div class="inv-thumb-btn is-empty" title="ไม่มีรูปภาพ"><span class="inv-thumb-placeholder">${INV_IMG_PLACEHOLDER_SVG}</span></div>`;
    }
    if (resolvedUrl) {
      return `<button type="button" class="inv-thumb-btn" data-preview-img="${escapeHtml(item.article_id)}" title="คลิกเพื่อดูรูปขนาดใหญ่">
        <img class="inv-thumb-img" src="${escapeHtml(resolvedUrl)}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
        <span class="inv-thumb-placeholder" style="display:none;">${INV_IMG_PLACEHOLDER_SVG}</span>
      </button>`;
    }
    return `<button type="button" class="inv-thumb-btn" data-preview-img="${escapeHtml(item.article_id)}" title="${escapeHtml(rawImg)} (คลิกเพื่อดูรายละเอียด)">
      <span class="inv-thumb-placeholder">${INV_IMG_PLACEHOLDER_SVG}</span>
    </button>`;
  }

  function getFilteredInventoryItems() {
    const q = invState.search.trim().toLowerCase();
    return invState.items.filter(item => {
      const onhand = Number(item.onhand || 0);
      const minStock = Number(item.min_stock || 0);
      const borrowedAndRepair = Number(item.borrowed_out || 0) + Number(item.in_repair || 0);

      if (invState.kpiFilter === 'available' && onhand <= 0) return false;
      if (invState.kpiFilter === 'low' && onhand > minStock) return false;
      if (invState.kpiFilter === 'borrowed' && borrowedAndRepair <= 0) return false;

      if (invState.stockStatus === 'normal' && onhand <= minStock) return false;
      if (invState.stockStatus === 'low' && (onhand === 0 || onhand > minStock)) return false;
      if (invState.stockStatus === 'out' && onhand > 0) return false;

      if (invState.category && item.group_name !== invState.category) return false;
      if (!q) return true;

      return [
        item.article_id, item.article_no, item.article_desc, item.short_name,
        item.group_name, item.brand, item.model, item.type, item.image, getShelfText(item)
      ].filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }

  function renderInventoryTable() {
    const tbody = $('#invTableBody');
    const infoEl = $('#invDtInfo');
    const pageListEl = $('#invPageList');
    const prevBtn = $('#invPrevPageBtn');
    const nextBtn = $('#invNextPageBtn');
    const sizeSel = $('#invPageSizeSelect');
    if (!tbody) return;

    if (![10, 20, 50, 100].includes(Number(invState.pageSize))) invState.pageSize = 10;
    if (sizeSel && Number(sizeSel.value) !== Number(invState.pageSize)) {
      sizeSel.value = String(invState.pageSize);
    }

    if (invState.loading) {
      tbody.innerHTML = '<tr><td colspan="9" class="emp-empty-cell">กำลังดึงข้อมูลคลังอุปกรณ์จาก Supabase...</td></tr>';
      if (infoEl) infoEl.textContent = 'กำลังโหลดข้อมูล...';
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (pageListEl) pageListEl.innerHTML = '';
      return;
    }
    if (invState.dbError) {
      tbody.innerHTML = `<tr><td colspan="9" class="emp-empty-cell">${escapeHtml(invState.dbError)}</td></tr>`;
      if (infoEl) infoEl.textContent = 'แสดง 0 ถึง 0 จาก 0 รายการ';
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (pageListEl) pageListEl.innerHTML = '';
      return;
    }

    const filtered = getFilteredInventoryItems();
    const total = filtered.length;
    const size = Number(invState.pageSize) || 10;
    const totalPages = Math.max(1, Math.ceil(total / size));
    if (invState.page > totalPages) invState.page = totalPages;
    if (invState.page < 1) invState.page = 1;

    const startIdx = (invState.page - 1) * size;
    const endIdx = Math.min(total, startIdx + size);
    const pageRows = filtered.slice(startIdx, endIdx);

    if (infoEl) {
      infoEl.textContent = total === 0
        ? 'แสดง 0 ถึง 0 จาก 0 รายการ'
        : `แสดง ${formatNum(startIdx + 1)} ถึง ${formatNum(endIdx)} จาก ${formatNum(total)} รายการ (หน้าละ ${size} แถว · หน้า ${invState.page}/${totalPages})`;
    }
    if (prevBtn) prevBtn.disabled = invState.page <= 1;
    if (nextBtn) nextBtn.disabled = invState.page >= totalPages;

    if (pageListEl) {
      pageListEl.innerHTML = '';
      buildPaginationPages(invState.page, totalPages).forEach(token => {
        const li = document.createElement('li');
        if (token === '...') {
          const span = document.createElement('span');
          span.className = 'pagination-ellipsis';
          span.textContent = '…';
          li.appendChild(span);
        } else {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `pagination-link ${token === invState.page ? 'is-current' : ''}`;
          btn.textContent = String(token);
          btn.addEventListener('click', () => {
            invState.page = token;
            renderInventoryTable();
          });
          li.appendChild(btn);
        }
        pageListEl.appendChild(li);
      });
    }

    if (!pageRows.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="emp-empty-cell">ไม่พบรายการอุปกรณ์ในตาราง inventory_items</td></tr>';
      return;
    }

    tbody.innerHTML = pageRows.map(item => {
      const onhand = Number(item.onhand || 0);
      const minStock = Number(item.min_stock || 0);
      const inRepair = Number(item.in_repair || 0);
      const borrowedOut = Number(item.borrowed_out || 0);
      const disposedTotal = Number(item.disposed_total || 0);
      const unit = item.unit || 'PC';

      let statusHtml = '<span class="emp-status-pill is-active">พร้อมใช้งาน</span>';
      if (onhand === 0) {
        statusHtml = '<span class="emp-status-pill is-inactive">หมดคลัง</span>';
      } else if (onhand <= minStock) {
        statusHtml = '<span class="emp-role-pill is-admin">สต็อกต่ำ</span>';
      }

      const quickBtns = [
        onhand > 0 ? `<button type="button" class="inv-row-btn" data-quick-tx="WITHDRAW" data-quick-id="${escapeHtml(item.article_id)}">เบิก</button>` : '',
        onhand > 0 ? `<button type="button" class="inv-row-btn" data-quick-tx="BORROW" data-quick-id="${escapeHtml(item.article_id)}">ยืม</button>` : '',
        borrowedOut > 0 ? `<button type="button" class="inv-row-btn is-return" data-quick-tx="RETURN" data-quick-id="${escapeHtml(item.article_id)}">รับคืน</button>` : '',
        inRepair > 0 ? `<button type="button" class="inv-row-btn is-return" data-quick-tx="REPAIR_IN" data-quick-id="${escapeHtml(item.article_id)}">รับกลับซ่อม</button>` : ''
      ].filter(Boolean).join('') || `<button type="button" class="inv-row-btn" data-quick-tx="RETURN" data-quick-id="${escapeHtml(item.article_id)}">รับเข้า</button>`;

      return `
        <tr>
          <td data-label="รูปภาพ" style="text-align:center;">
            ${renderInventoryThumbHtml(item)}
          </td>
          <td data-label="รหัสอุปกรณ์">
            <div>
              <div class="emp-code-badge">${escapeHtml(item.article_id)}</div>
              <div class="emp-sub-txt">${escapeHtml(item.article_no || '-')}</div>
            </div>
          </td>
          <td data-label="รายละเอียด">
            <div>
              <div class="emp-name-th">${escapeHtml(getItemTitle(item))}</div>
              <div class="emp-name-en">${escapeHtml(getBrandModelText(item))}</div>
            </div>
          </td>
          <td data-label="กลุ่ม">
            <div>
              <div>${escapeHtml(item.group_name || '-')}</div>
              <div class="emp-sub-txt">${escapeHtml(item.type || 'Equipment')}</div>
            </div>
          </td>
          <td data-label="จุดจัดเก็บ">
            <div>
              <div>${escapeHtml(getShelfText(item))}</div>
              <div class="emp-sub-txt">ชั้น ${escapeHtml(item.shelf_id || '-')} · แถว ${escapeHtml(item.shelf_row || '-')}</div>
            </div>
          </td>
          <td data-label="คงคลัง" class="num-col">
            <div><strong>${formatNum(onhand)}</strong> <span class="emp-sub-txt">${escapeHtml(unit)} <span class="inv-min-note">(ขั้นต่ำ ${formatNum(minStock)})</span></span></div>
          </td>
          <td data-label="สถานะ">${statusHtml}</td>
          <td data-label="ติดตามยอด">
            <div>
              <div class="emp-sub-txt tabular">ยืม ${formatNum(borrowedOut)} · ซ่อม ${formatNum(inRepair)}</div>
              <div class="emp-sub-txt tabular">จำหน่าย ${formatNum(disposedTotal)} ${escapeHtml(unit)}</div>
            </div>
          </td>
          <td data-label="ทำรายการด่วน" style="text-align:right;">
            <div class="inv-row-actions">${quickBtns}</div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderInventoryHistoryTable() {
    const tbody = $('#invHistTableBody');
    const countLabel = $('#invHistCountLabel');
    if (!tbody) return;

    if (invState.dbError) {
      tbody.innerHTML = `<tr><td colspan="8" class="emp-empty-cell">${escapeHtml(invState.dbError)}</td></tr>`;
      if (countLabel) countLabel.textContent = 'ไม่สามารถโหลดประวัติได้';
      return;
    }

    const itemMap = new Map(invState.items.map(i => [String(i.article_id), i]));
    const q = invState.histSearch.trim().toLowerCase();

    const filtered = invState.txList.filter(tx => {
      const txCode = String(tx.transaction_type ?? tx.tx_type ?? '').trim();
      if (invState.histType !== 'all' && txCode.toUpperCase() !== invState.histType.toUpperCase()) return false;
      if (!q) return true;
      const refItem = itemMap.get(String(tx.article_id));
      return [
        tx.id, tx.doc_no, tx.article_id, tx.article_no || refItem?.article_no,
        tx.article_desc || refItem?.article_desc, tx.short_name, tx.brand, tx.model,
        txCode, tx.emp_id, tx.emp_name, tx.job_id
      ].filter(Boolean).join(' ').toLowerCase().includes(q);
    });

    if (countLabel) {
      const totalAll = Number(invState.totalTxCount || invState.txList.length);
      countLabel.textContent = `แสดง ${formatNum(filtered.length)} จาก ${formatNum(invState.txList.length)} รายการล่าสุด (ทั้งหมดในฐานข้อมูล ${formatNum(totalAll)} รายการ)`;
    }

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">ไม่พบประวัติในตาราง inventory_transections</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(tx => {
      const code = String(tx.transaction_type ?? tx.tx_type ?? '').trim();
      const upper = code.toUpperCase();
      const refItem = itemMap.get(String(tx.article_id));
      const dateStr = tx.created_at
        ? new Date(tx.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
        : '-';
      const isOut = ['WITHDRAW', 'BORROW', 'REPAIR_OUT', 'DISPOSE', 'OUT', 'ISSUE', 'TAKE'].includes(upper)
        || /เบิก|ยืม|ส่งซ่อม|จำหน่าย/.test(code);
      const pillClass = isOut ? 'is-admin' : 'is-staff';
      const title = tx.short_name || tx.article_desc || tx.article_no || (refItem ? getItemTitle(refItem) : (tx.article_id || '-'));
      const empLabel = [tx.emp_id, tx.emp_name].filter(Boolean).join(' · ') || '-';
      const txKey = String(tx.id ?? tx.doc_no ?? '');
      const actionBtn = `
        <div class="inv-hist-actions">
          <button type="button" class="inv-row-btn is-pdf" data-hist-pdf="${escapeHtml(txKey)}" title="บันทึกเป็น PDF">PDF</button>
          <button type="button" class="inv-row-btn is-print" data-hist-print="${escapeHtml(txKey)}" title="พิมพ์เอกสาร A4">Print</button>
        </div>
      `;

      return `
        <tr>
          <td class="tabular">${escapeHtml(dateStr)}</td>
          <td><span class="emp-role-pill ${pillClass}">${escapeHtml(code || '-')}</span></td>
          <td>
            <div class="emp-name-th">${escapeHtml(title)}</div>
            <div class="emp-name-en">${escapeHtml(tx.article_id || '-')}</div>
          </td>
          <td class="num-col"><strong>${formatNum(tx.qty)}</strong> <span class="emp-sub-txt">${escapeHtml(tx.unit || refItem?.unit || 'PC')}</span></td>
          <td>${escapeHtml(empLabel)}</td>
          <td>${escapeHtml(tx.doc_no || '-')}</td>
          <td>${escapeHtml(tx.job_id || '-')}</td>
          <td style="text-align:right;">${actionBtn}</td>
        </tr>
      `;
    }).join('');
  }

  /* ---------- Employee Bulma Responsive DataTable (10, 20, 50, 100) + CRUD Modal ---------- */
  const empDtState = {
    items: [],
    page: 1,
    pageSize: 10,
    search: '',
    role: 'all',
    status: 'all',
    mode: 'create',
    editingEmpId: null,
    deletingEmp: null,
    dbError: '',
    bound: false
  };

  function getFilteredEmployees() {
    const q = empDtState.search.trim().toLowerCase();
    return empDtState.items.filter(row => {
      const roleVal = String(row.role || 'EMPLOYEE').toUpperCase();
      const isActive = typeof row.is_active === 'boolean'
        ? row.is_active
        : String(row.status || 'ACTIVE').toUpperCase() === 'ACTIVE';
      const statusVal = isActive ? 'ACTIVE' : 'INACTIVE';

      if (empDtState.role !== 'all' && roleVal !== empDtState.role) return false;
      if (empDtState.status !== 'all' && statusVal !== empDtState.status) return false;
      if (!q) return true;

      return [
        row.emp_id,
        row.fullname_th,
        row.fullname_en,
        row.email,
        row.phone,
        row.section,
        row.team,
        row.location_name,
        roleVal,
        statusVal
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }

  function syncEmployeePageSizeControl() {
    const sel = $('#empPageSizeSelect');
    if (!sel) return;
    if (![10, 20, 50, 100].includes(Number(empDtState.pageSize))) {
      empDtState.pageSize = 10;
    }
    sel.value = String(empDtState.pageSize);
  }

  function setEmpDbBanner(msg = '') {
    const banner = $('#empDbBanner');
    if (!banner) return;
    banner.textContent = msg;
    banner.classList.toggle('show', Boolean(msg));
  }

  async function loadEmployeesData(showToast = false) {
    const tbody = $('#empTableBody');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">กำลังโหลดข้อมูลพนักงานจาก Supabase...</td></tr>';
    }

    syncEmployeePageSizeControl();
    setEmpDbBanner('');
    applyRolePermissionsUI();

    if (!supabaseClient) {
      empDtState.dbError = 'ยังไม่ได้ตั้งค่า Supabase Client';
      setEmpDbBanner(empDtState.dbError);
      renderEmployeeDataTable();
      return;
    }

    const { data, error } = await supabaseClient
      .from('employees')
      .select('emp_id, fullname_th, fullname_en, email, phone, section, team, location_name, role, is_active')
      .order('emp_id', { ascending: true });

    if (error) {
      empDtState.dbError = `โหลดข้อมูลพนักงานไม่สำเร็จ: ${error.message || 'ตรวจสอบสิทธิ์ RLS'}`;
      setEmpDbBanner(empDtState.dbError);
      renderEmployeeDataTable();
      if (showToast) notify('โหลดข้อมูลพนักงานไม่สำเร็จ');
      return;
    }

    empDtState.dbError = '';
    empDtState.items = Array.isArray(data) ? data : [];
    invState.directoryEmployees = empDtState.items;
    updateDashboardEmployeeTile();
    renderEmployeeDataTable();
    if (showToast) notify('รีเฟรชข้อมูลพนักงานแล้ว');
  }

  function buildPaginationPages(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push('...');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < total - 1) pages.push('...');
    pages.push(total);
    return pages;
  }

  function renderEmployeeDataTable() {
    const tbody = $('#empTableBody');
    const infoEl = $('#empDtInfo');
    const pageListEl = $('#empPageList');
    const prevBtn = $('#empPrevPageBtn');
    const nextBtn = $('#empNextPageBtn');
    if (!tbody) return;

    syncEmployeePageSizeControl();
    const isAdmin = canManageEmployees();
    const filtered = getFilteredEmployees();
    const total = filtered.length;
    const size = Number(empDtState.pageSize) || 10;
    const totalPages = Math.max(1, Math.ceil(total / size));

    if (empDtState.page > totalPages) empDtState.page = totalPages;
    if (empDtState.page < 1) empDtState.page = 1;

    const startIdx = (empDtState.page - 1) * size;
    const endIdx = Math.min(total, startIdx + size);
    const pageRows = filtered.slice(startIdx, endIdx);

    if (infoEl) {
      infoEl.textContent = total === 0
        ? 'แสดง 0 ถึง 0 จาก 0 รายการ'
        : `แสดง ${formatNum(startIdx + 1)} ถึง ${formatNum(endIdx)} จาก ${formatNum(total)} รายการ (หน้าละ ${size} แถว · หน้า ${empDtState.page}/${totalPages})`;
    }

    if (prevBtn) prevBtn.disabled = empDtState.page <= 1;
    if (nextBtn) nextBtn.disabled = empDtState.page >= totalPages;

    if (pageListEl) {
      pageListEl.innerHTML = '';
      buildPaginationPages(empDtState.page, totalPages).forEach(token => {
        const li = document.createElement('li');
        if (token === '...') {
          const span = document.createElement('span');
          span.className = 'pagination-ellipsis';
          span.textContent = '…';
          li.appendChild(span);
        } else {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `pagination-link ${token === empDtState.page ? 'is-current' : ''}`;
          btn.textContent = String(token);
          btn.addEventListener('click', () => {
            empDtState.page = token;
            renderEmployeeDataTable();
          });
          li.appendChild(btn);
        }
        pageListEl.appendChild(li);
      });
    }

    if (!pageRows.length) {
      const emptyMsg = empDtState.dbError
        ? escapeHtml(empDtState.dbError)
        : 'ไม่พบข้อมูลพนักงานตามเงื่อนไขที่เลือก';
      tbody.innerHTML = `<tr><td colspan="8" class="emp-empty-cell">${emptyMsg}</td></tr>`;
      return;
    }

    tbody.innerHTML = pageRows.map(row => {
      const roleUpper = String(row.role || 'EMPLOYEE').toUpperCase();
      const isActive = typeof row.is_active === 'boolean'
        ? row.is_active
        : String(row.status || 'ACTIVE').toUpperCase() === 'ACTIVE';
      const statusLabel = isActive ? 'ACTIVE' : 'INACTIVE';
      const roleClass = roleUpper === 'ADMIN' ? 'is-admin' : 'is-staff';
      const statusClass = isActive ? 'is-active' : 'is-inactive';
      const safeId = escapeHtml(row.emp_id || '');
      const sectionTeam = [row.section, row.team].filter(Boolean).join(' / ') || '-';
      const actionsHtml = isAdmin
        ? `
          <div class="emp-action-group">
            <button type="button" class="emp-act-btn is-edit" data-emp-edit="${safeId}">แก้ไข</button>
            <button type="button" class="emp-act-btn is-delete" data-emp-delete="${safeId}">ลบ</button>
          </div>
        `
        : '<span class="emp-sub-txt">ดูได้อย่างเดียว</span>';

      return `
        <tr data-emp-id="${safeId}">
          <td data-label="รหัส (emp_id)"><span class="emp-code-badge">${safeId}</span></td>
          <td data-label="ชื่อ-นามสกุล">
            <div class="emp-name-th">${escapeHtml(row.fullname_th || '-')}</div>
            <div class="emp-name-en">${escapeHtml(row.fullname_en || '-')}</div>
          </td>
          <td data-label="อีเมล / โทรศัพท์">
            <div>${escapeHtml(row.email || '-')}</div>
            <div class="emp-sub-txt tabular">${escapeHtml(row.phone || '-')}</div>
          </td>
          <td data-label="Section / Team">${escapeHtml(sectionTeam)}</td>
          <td data-label="Location">${escapeHtml(row.location_name || '-')}</td>
          <td data-label="Role"><span class="emp-role-pill ${roleClass}">${escapeHtml(roleUpper)}</span></td>
          <td data-label="Status"><span class="emp-status-pill ${statusClass}">${escapeHtml(statusLabel)}</span></td>
          <td data-label="จัดการ" style="text-align:right;white-space:nowrap;">${actionsHtml}</td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-emp-edit]').forEach(btn => {
      btn.addEventListener('click', () => openEmpCrudModal('edit', btn.getAttribute('data-emp-edit')));
    });
    tbody.querySelectorAll('[data-emp-delete]').forEach(btn => {
      btn.addEventListener('click', () => openEmpDeleteModal(btn.getAttribute('data-emp-delete')));
    });
  }

  function openEmpCrudModal(mode, empId = null) {
    if (!canManageEmployees()) {
      notify('เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้นที่แก้ไขข้อมูลพนักงานได้');
      return;
    }
    const modal = $('#empCrudModal');
    const titleEl = $('#empCrudModalTitle');
    const subEl = $('#empCrudModalSub');
    const errEl = $('#empCrudError');
    const form = $('#empCrudForm');
    if (!modal || !form) return;

    empDtState.mode = mode;
    empDtState.editingEmpId = empId;
    form.reset();
    if (errEl) {
      errEl.textContent = '';
      errEl.classList.remove('show');
    }

    const idInput = $('#empFormId');
    if (mode === 'edit' && empId) {
      const target = empDtState.items.find(r => String(r.emp_id) === String(empId));
      const isActive = typeof target?.is_active === 'boolean'
        ? target.is_active
        : String(target?.status || 'ACTIVE').toUpperCase() === 'ACTIVE';

      if (titleEl) titleEl.textContent = `แก้ไขข้อมูลพนักงาน (${empId})`;
      if (subEl) subEl.textContent = 'อัปเดตข้อมูลในตาราง employees บน Supabase';
      if (idInput) {
        idInput.value = target?.emp_id || empId;
        idInput.disabled = true;
      }
      if ($('#empFormNameTh')) $('#empFormNameTh').value = target?.fullname_th || '';
      if ($('#empFormNameEn')) $('#empFormNameEn').value = target?.fullname_en || '';
      if ($('#empFormEmail')) $('#empFormEmail').value = target?.email || '';
      if ($('#empFormPhone')) $('#empFormPhone').value = target?.phone || '';
      if ($('#empFormSection')) $('#empFormSection').value = target?.section || '';
      if ($('#empFormTeam')) $('#empFormTeam').value = target?.team || '';
      if ($('#empFormLocation')) $('#empFormLocation').value = target?.location_name || '';
      if ($('#empFormRole')) $('#empFormRole').value = String(target?.role || 'EMPLOYEE').toUpperCase();
      if ($('#empFormStatus')) $('#empFormStatus').value = isActive ? 'ACTIVE' : 'INACTIVE';
    } else {
      if (titleEl) titleEl.textContent = 'เพิ่มข้อมูลพนักงานใหม่';
      if (subEl) subEl.textContent = 'สร้างรายการใหม่ในตาราง employees บน Supabase';
      if (idInput) idInput.disabled = false;
    }

    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeEmpCrudModal() {
    const modal = $('#empCrudModal');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
  }

  function openEmpDeleteModal(empId) {
    const target = empDtState.items.find(r => String(r.emp_id) === String(empId));
    empDtState.deletingEmp = target || { emp_id: empId };
    const modal = $('#empDeleteModal');
    const desc = $('#empDeleteDesc');
    const errEl = $('#empDeleteError');
    if (errEl) {
      errEl.textContent = '';
      errEl.classList.remove('show');
    }
    if (desc) {
      desc.textContent = `ต้องการลบพนักงานรหัส ${empId} (${target?.fullname_th || ''}) ออกจากระบบใช่หรือไม่`;
    }
    if (modal) {
      modal.classList.add('show');
      modal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeEmpDeleteModal() {
    const modal = $('#empDeleteModal');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    empDtState.deletingEmp = null;
  }

  function initEmployeeDataTable() {
    syncEmployeePageSizeControl();

    if (!empDtState.bound) {
      empDtState.bound = true;

      $('#empRefreshBtn')?.addEventListener('click', () => loadEmployeesData(true));
      $('#empOpenCreateBtn')?.addEventListener('click', () => openEmpCrudModal('create'));

      $('#empSearchInput')?.addEventListener('input', e => {
        empDtState.search = e.target.value || '';
        empDtState.page = 1;
        renderEmployeeDataTable();
      });

      $('#empPageSizeSelect')?.addEventListener('change', e => {
        empDtState.pageSize = Number(e.target.value) || 10;
        empDtState.page = 1;
        renderEmployeeDataTable();
      });

      $('#empRoleFilter')?.addEventListener('change', e => {
        empDtState.role = e.target.value || 'all';
        empDtState.page = 1;
        renderEmployeeDataTable();
      });

      $('#empStatusFilter')?.addEventListener('change', e => {
        empDtState.status = e.target.value || 'all';
        empDtState.page = 1;
        renderEmployeeDataTable();
      });

      $('#empPrevPageBtn')?.addEventListener('click', () => {
        if (empDtState.page > 1) {
          empDtState.page -= 1;
          renderEmployeeDataTable();
        }
      });

      $('#empNextPageBtn')?.addEventListener('click', () => {
        empDtState.page += 1;
        renderEmployeeDataTable();
      });

      $('#empCrudCloseBtn')?.addEventListener('click', closeEmpCrudModal);
      $('#empCrudCancelBtn')?.addEventListener('click', closeEmpCrudModal);

      $('#empCrudForm')?.addEventListener('submit', async e => {
        e.preventDefault();
        const errEl = $('#empCrudError');
        if (errEl) {
          errEl.textContent = '';
          errEl.classList.remove('show');
        }

        const isActiveVal = ($('#empFormStatus')?.value || 'ACTIVE').toUpperCase() === 'ACTIVE';
        const payload = {
          emp_id: ($('#empFormId')?.value || '').trim(),
          fullname_th: ($('#empFormNameTh')?.value || '').trim(),
          fullname_en: ($('#empFormNameEn')?.value || '').trim() || null,
          email: ($('#empFormEmail')?.value || '').trim(),
          phone: ($('#empFormPhone')?.value || '').trim() || null,
          section: ($('#empFormSection')?.value || '').trim() || null,
          team: ($('#empFormTeam')?.value || '').trim() || null,
          location_name: ($('#empFormLocation')?.value || '').trim() || null,
          role: ($('#empFormRole')?.value || 'EMPLOYEE').toLowerCase(),
          is_active: isActiveVal
        };

        if (!payload.emp_id || !payload.fullname_th || !payload.email) {
          if (errEl) {
            errEl.textContent = 'กรุณากรอกรหัสพนักงาน ชื่อภาษาไทย และอีเมลให้ครบถ้วน';
            errEl.classList.add('show');
          }
          return;
        }

        if (supabaseClient) {
          const res = empDtState.mode === 'edit'
            ? await supabaseClient.from('employees').update(payload).eq('emp_id', empDtState.editingEmpId)
            : await supabaseClient.from('employees').insert([payload]);

          if (res.error) {
            if (errEl) {
              errEl.textContent = res.error.message || 'บันทึกข้อมูลไม่สำเร็จ';
              errEl.classList.add('show');
            }
            return;
          }
          await loadEmployeesData(false);
        } else {
          if (empDtState.mode === 'edit') {
            empDtState.items = empDtState.items.map(r => (r.emp_id === empDtState.editingEmpId ? { ...r, ...payload } : r));
          } else {
            empDtState.items.unshift(payload);
          }
          renderEmployeeDataTable();
        }

        closeEmpCrudModal();
        notify(empDtState.mode === 'edit' ? 'อัปเดตข้อมูลพนักงานเรียบร้อยแล้ว' : 'เพิ่มพนักงานใหม่เรียบร้อยแล้ว');
      });

      $('#empDeleteCancelBtn')?.addEventListener('click', closeEmpDeleteModal);
      $('#empDeleteConfirmBtn')?.addEventListener('click', async () => {
        const target = empDtState.deletingEmp;
        const errEl = $('#empDeleteError');
        if (!target?.emp_id) return;

        if (supabaseClient) {
          const { error } = await supabaseClient.from('employees').delete().eq('emp_id', target.emp_id);
          if (error) {
            if (errEl) {
              errEl.textContent = error.message || 'ลบข้อมูลไม่สำเร็จ';
              errEl.classList.add('show');
            }
            return;
          }
          await loadEmployeesData(false);
        } else {
          empDtState.items = empDtState.items.filter(r => r.emp_id !== target.emp_id);
          renderEmployeeDataTable();
        }

        closeEmpDeleteModal();
        notify(`ลบพนักงาน ${target.emp_id} เรียบร้อยแล้ว`);
      });
    }

    loadEmployeesData(false);
  }

  /* ---------- Navigation & View Render ---------- */
  function syncTopTabs(title) {
    $$('[data-top-jump]').forEach(tab => {
      const target = tab.dataset.topJump;
      const isMatch =
        target === title ||
        (target === 'อุปกรณ์คงเหลือ' && title === 'ระบบคลัง & เบิก-ยืม');
      tab.classList.toggle('is-active', isMatch);
    });
  }

  const ASSET_PAGES = ['ทะเบียนทรัพย์สิน', 'รายการทรัพย์สิน', 'ผู้ถือครองทรัพย์สิน', 'ประวัติทรัพย์สิน'];

  function renderView(title, sub, isHome = false) {
    const mainTitle = resolveMainMenuTitle(title);
    const isEmpPage = title === 'ข้อมูลพนักงาน';
    const isInvPage = INV_PAGES.includes(title);
    const isAssetPage = ASSET_PAGES.includes(title);
    const cleanSub = sub || `${mainTitle} · BBFNM Portal V.1.0 · Network Workspace`;

    if ($('#contentTitle')) $('#contentTitle').textContent = mainTitle;
    if ($('#contentSub')) $('#contentSub').textContent = cleanSub;
    syncTopTabs(title);

    if ($('#homeView')) $('#homeView').style.display = 'none';
    if ($('#inventoryView')) $('#inventoryView').style.display = 'none';
    if ($('#employeeView')) $('#employeeView').style.display = 'none';
    if ($('#assetView')) $('#assetView').style.display = 'none';
    if ($('#otherView')) $('#otherView').style.display = 'none';

    if (isHome) {
      if ($('#homeView')) $('#homeView').style.display = 'flex';
      render3DDonut();
      rebuildHomeBarChart();
    } else if (isEmpPage) {
      if ($('#employeeView')) $('#employeeView').style.display = 'flex';
      empDtState.page = 1;
      initEmployeeDataTable();
    } else if (isInvPage) {
      if ($('#inventoryView')) $('#inventoryView').style.display = 'flex';
      loadInventoryData(false);
      switchInventoryTab(title === 'ระบบคลัง & เบิก-ยืม' ? 'อุปกรณ์คงเหลือ' : title);
      buildDashboardStyleInventoryCards();
    } else if (isAssetPage) {
      if ($('#assetView')) $('#assetView').style.display = 'flex';
      initAssetRegistry(title === 'ทะเบียนทรัพย์สิน' ? 'รายการทรัพย์สิน' : title);
    } else {
      if ($('#otherView')) $('#otherView').style.display = 'flex';
      if ($('#otherViewTitle')) $('#otherViewTitle').textContent = mainTitle;
    }
  }

  function setExpanded(on) {
    if (!sidebar || on === !isCollapsed()) return;
    sidebar.classList.toggle('expanded', on);
    sidebar.classList.toggle('collapsed', !on);
    hideTip();
    kick(1000);
  }

  function setActive(el) {
    $$('.nav').forEach(n => {
      const on = n === el;
      n.classList.toggle('on', on);
      if (on) n.setAttribute('aria-current', 'page');
      else n.removeAttribute('aria-current');
    });
    kick(1000);
  }

  function toggleSubmenu(btnId, subId) {
    const sub = $(subId), btn = $(btnId);
    if (!sub || !btn) return;
    if (isCollapsed()) {
      setExpanded(true);
      setTimeout(() => { sub.classList.add('show'); btn.classList.add('open'); }, 150);
      return;
    }
    const open = !sub.classList.contains('show');
    sub.classList.toggle('show', open);
    btn.classList.toggle('open', open);
  }

  function activate(btn) {
    const page = btn.dataset.page;
    setActive(btn);
    renderView(page, `${page} · BBFNM Portal V.1.0 · Network Workspace`, page === 'แดชบอร์ดภาพรวม');

    const subMap = {
      inventoryBtn: '#inventorySub',
      holderBtn: '#holderSub',
      repairBtn: '#repairSub',
      maintenanceBtn: '#maintenanceSub',
      dataMgmtBtn: '#dataMgmtSub'
    };
    if (subMap[btn.id]) toggleSubmenu('#' + btn.id, subMap[btn.id]);
  }

  /* ---------- Events ---------- */
  const appearanceBtn = $('#appearanceToggleBtn');
  const appearanceMenu = $('#appearanceMenu');

  function toggleAppearanceMenu(forceOpen) {
    if (!appearanceMenu || !appearanceBtn) return;
    const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !appearanceMenu.classList.contains('show');
    appearanceMenu.classList.toggle('show', nextOpen);
    appearanceBtn.setAttribute('aria-expanded', String(nextOpen));
  }

  appearanceBtn?.addEventListener('click', e => {
    e.stopPropagation();
    toggleAppearanceMenu();
  });

  $$('[data-set-theme]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyVisionTheme(btn.dataset.setTheme, true, true);
    });
  });

  $('#loginThemeToggleBtn')?.addEventListener('click', () => {
    const next = getActiveTheme() === 'dark' ? 'light' : 'dark';
    applyVisionTheme(next, true, true);
  });

  $('#fontPicker')?.addEventListener('click', e => {
    const opt = e.target.closest('.font-option');
    if (!opt) return;
    applyAppFont(opt.dataset.font, true, true);
  });

  $$('[data-top-jump]').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.topJump;
      if (target === 'แดชบอร์ดภาพรวม') {
        const homeBtn = $('.nav[data-page="แดชบอร์ดภาพรวม"]');
        if (homeBtn) activate(homeBtn);
      } else {
        const invBtn = $('#inventoryBtn');
        if (invBtn) setActive(invBtn);
        renderView(target, `ระบบคลัง & เบิก-ยืม · ${target}`, false);
      }
    });
  });

  $$('[data-jump-module]').forEach(tile => {
    tile.addEventListener('click', () => {
      const target = tile.dataset.jumpModule;
      const matchNav = $(`.nav[data-page="${target}"]`) || $('#inventoryBtn');
      if (matchNav) setActive(matchNav);
      renderView(target, `${target} · BBFNM Portal V.1.0 · Network Workspace`, false);
    });
  });

  $$('[data-target-pass]').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = $(`#${btn.dataset.targetPass}`);
      if (input) input.type = input.type === 'password' ? 'text' : 'password';
    });
  });

  $('#openResetViewBtn')?.addEventListener('click', () => setAuthMode('reset'));
  $('#backToLoginBtn')?.addEventListener('click', () => setAuthMode('login'));
  $('#cancelRecoveryBtn')?.addEventListener('click', () => setAuthMode('login'));

  $('#gmSubmitActionBtn')?.addEventListener('click', () => {
    const isRecovery = $('#newPasswordForm')?.style.display !== 'none';
    const isReset = $('#resetRequestForm')?.style.display !== 'none';
    if (isRecovery) $('#newPasswordForm')?.requestSubmit();
    else if (isReset) $('#resetRequestForm')?.requestSubmit();
    else $('#loginForm')?.requestSubmit();
  });

  $('#loginForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    setLoginError('');
    try {
      await signInEmployee($('#loginUser')?.value || '', $('#loginPass')?.value || '');
    } catch (err) {
      setLoginError(err.message || 'เข้าสู่ระบบไม่สำเร็จ');
    }
  });

  $('#resetRequestForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const errEl = $('#resetRequestError');
    const okEl = $('#resetRequestSuccess');
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
    if (okEl) { okEl.textContent = ''; okEl.classList.remove('show'); }
    try {
      await requestPasswordReset($('#resetEmail')?.value || '');
      if (okEl) {
        okEl.textContent = 'ส่งลิงก์รีเซ็ตรหัสผ่านเรียบร้อยแล้ว กรุณาตรวจสอบอีเมล';
        okEl.classList.add('show');
      }
    } catch (err) {
      if (errEl) {
        errEl.textContent = err.message || 'ส่งลิงก์ไม่สำเร็จ';
        errEl.classList.add('show');
      }
    }
  });

  $('#newPasswordForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const errEl = $('#newPasswordError');
    const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.add('show'); } };
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
    const p1 = $('#newPasswordInput')?.value || '';
    const p2 = $('#confirmPasswordInput')?.value || '';
    if (p1.length < 6) return showErr('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
    if (p1 !== p2) return showErr('รหัสผ่านยืนยันไม่ตรงกัน');
    if (!supabaseClient) return showErr('ยังไม่ได้ตั้งค่า Supabase Client');
    try {
      const { error } = await supabaseClient.auth.updateUser({ password: p1 });
      if (error) throw error;
      notify('เปลี่ยนรหัสผ่านสำเร็จแล้ว');
      const employee = await fetchAndLinkEmployeeProfile();
      enterAppShell(employee, false);
    } catch (err) {
      showErr(err?.message || 'บันทึกรหัสผ่านใหม่ไม่สำเร็จ');
    }
  });

  $('#logoutTopBtn')?.addEventListener('click', () => {
    logoutModal?.classList.add('show');
    logoutModal?.setAttribute('aria-hidden', 'false');
  });
  $('#cancelLogoutBtn')?.addEventListener('click', () => {
    logoutModal?.classList.remove('show');
    logoutModal?.setAttribute('aria-hidden', 'true');
  });
  $('#confirmLogoutBtn')?.addEventListener('click', async () => {
    logoutModal?.classList.remove('show');
    await signOutEmployee();
  });

  meDotsBtn?.addEventListener('click', e => {
    e.stopPropagation();
    toggleUserMenuPopover();
  });
  userMenuModal?.addEventListener('click', e => e.stopPropagation());

  $('#modalProfileBtn')?.addEventListener('click', () => {
    toggleUserMenuPopover(false);
    const name = $('#currentUserName')?.textContent || 'P.Thapwarit';
    const role = $('#currentUserRole')?.textContent || 'STAFF';
    notify(`${name} (${role})`);
  });
  $('#modalResetPassBtn')?.addEventListener('click', () => {
    toggleUserMenuPopover(false);
    exitToLoginScreen(true);
    setAuthMode('reset');
  });
  $('#modalSignOutBtn')?.addEventListener('click', () => {
    toggleUserMenuPopover(false);
    logoutModal?.classList.add('show');
  });

  $('#fullscreenBtn')?.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {}
  });

  $('#logo')?.addEventListener('click', () => { if (isCollapsed()) setExpanded(true); });
  $('#toggleSidebarBtn')?.addEventListener('click', () => setExpanded(isCollapsed()));
  $('#csBackHomeBtn')?.addEventListener('click', () => {
    const homeBtn = $('.nav[data-page="แดชบอร์ดภาพรวม"]');
    if (homeBtn) activate(homeBtn);
  });

  $('#navs')?.addEventListener('click', e => {
    const sub = e.target.closest('[data-sub]');
    if (sub) {
      const subName = sub.dataset.sub;
      const parentNav = sub.closest('.sub-wrap')?.previousElementSibling;
      if (parentNav?.classList.contains('nav')) setActive(parentNav);
      renderView(subName, `${resolveMainMenuTitle(subName)} · ${subName}`, false);
      return;
    }
    const b = e.target.closest('.nav');
    if (b) activate(b);
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('#appearanceDropdownWrap')) toggleAppearanceMenu(false);
    if (!e.target.closest('#meRow')) toggleUserMenuPopover(false);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      toggleAppearanceMenu(false);
      toggleUserMenuPopover(false);
      logoutModal?.classList.remove('show');
      closeEmpCrudModal();
      closeEmpDeleteModal();
    }
  });

  /* Dashboard Quick Actions */
  $('#dashRefreshBtn')?.addEventListener('click', () => loadInventoryData(true));
  $('#dashViewAllTxBtn')?.addEventListener('click', () => {
    const invBtn = $('#inventoryBtn');
    if (invBtn) setActive(invBtn);
    renderView('ประวัติเบิก-ยืม-คืน', 'ระบบคลัง & เบิก-ยืม · ประวัติเบิก-ยืม-คืน', false);
  });
  $$('[data-dash-jump]').forEach(card => {
    card.addEventListener('click', () => {
      const target = card.dataset.dashJump;
      const invBtn = $('#inventoryBtn');
      if (invBtn) setActive(invBtn);
      if (target === 'history') {
        renderView('ประวัติเบิก-ยืม-คืน', 'ระบบคลัง & เบิก-ยืม · ประวัติเบิก-ยืม-คืน', false);
      } else {
        invState.kpiFilter = target || 'all';
        renderView('อุปกรณ์คงเหลือ', 'ระบบคลัง & เบิก-ยืม · อุปกรณ์คงเหลือ', false);
        syncInventoryUI();
      }
    });
  });

  /* Inventory Events */
  $$('[data-inv-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchInventoryTab(btn.dataset.invTab));
  });
  $('#invRefreshBtn')?.addEventListener('click', () => loadInventoryData(true));
  $('#invQuickAddBtn')?.addEventListener('click', () => switchInventoryTab('เพิ่มอุปกรณ์ในคลัง'));
  $('#invExportBtn')?.addEventListener('click', () => {
    if (!invState.items.length) return notify('ไม่มีข้อมูลอุปกรณ์สำหรับส่งออก');
    exportRowsToCsv(
      `inventory_items_${new Date().toISOString().slice(0, 10)}.csv`,
      ['article_id', 'article_no', 'article_desc', 'group_name', 'brand', 'model', 'shelf_id', 'shelf_row', 'onhand', 'min_stock', 'unit', 'borrowed_out', 'in_repair', 'disposed_total'],
      invState.items.map(i => [
        i.article_id, i.article_no, i.article_desc, i.group_name, i.brand, i.model,
        i.shelf_id, i.shelf_row, i.onhand, i.min_stock, i.unit, i.borrowed_out, i.in_repair, i.disposed_total
      ])
    );
    notify('ส่งออกไฟล์ CSV รายการอุปกรณ์แล้ว');
  });
  $('#invHistExportBtn')?.addEventListener('click', () => {
    if (!invState.txList.length) return notify('ไม่มีข้อมูลประวัติสำหรับส่งออก');
    exportRowsToCsv(
      `inventory_transections_${new Date().toISOString().slice(0, 10)}.csv`,
      ['created_at', 'doc_no', 'transaction_type', 'article_id', 'article_no', 'article_desc', 'qty', 'unit', 'emp_id', 'emp_name', 'job_id'],
      invState.txList.map(t => [
        t.created_at, t.doc_no, t.transaction_type, t.article_id, t.article_no,
        t.article_desc, t.qty, t.unit, t.emp_id, t.emp_name, t.job_id
      ])
    );
    notify('ส่งออกไฟล์ CSV ประวัติธุรกรรมแล้ว');
  });
  $('#empExportBtn')?.addEventListener('click', () => {
    const rows = getFilteredEmployees();
    if (!rows.length) return notify('ไม่มีข้อมูลพนักงานสำหรับส่งออก');
    exportRowsToCsv(
      `employees_${new Date().toISOString().slice(0, 10)}.csv`,
      ['emp_id', 'fullname_th', 'fullname_en', 'email', 'phone', 'section', 'team', 'location_name', 'role', 'is_active'],
      rows.map(r => [r.emp_id, r.fullname_th, r.fullname_en, r.email, r.phone, r.section, r.team, r.location_name, r.role, r.is_active])
    );
    notify('ส่งออกไฟล์ CSV ข้อมูลพนักงานแล้ว');
  });
  $$('[data-inv-kpi]').forEach(c => {
    c.addEventListener('click', () => {
      invState.kpiFilter = c.dataset.invKpi || 'all';
      invState.page = 1;
      syncInventoryUI();
    });
  });
  $('#invSearchInput')?.addEventListener('input', e => {
    invState.search = e.target.value;
    invState.page = 1;
    renderInventoryTable();
  });
  $('#invCategoryFilter')?.addEventListener('change', e => {
    invState.category = e.target.value;
    invState.page = 1;
    renderInventoryTable();
  });
  $('#invStockStatusFilter')?.addEventListener('change', e => {
    invState.stockStatus = e.target.value;
    invState.page = 1;
    renderInventoryTable();
  });
  $('#invPageSizeSelect')?.addEventListener('change', e => {
    invState.pageSize = Number(e.target.value) || 10;
    invState.page = 1;
    renderInventoryTable();
  });
  $('#invPrevPageBtn')?.addEventListener('click', () => {
    if (invState.page > 1) {
      invState.page -= 1;
      renderInventoryTable();
    }
  });
  $('#invNextPageBtn')?.addEventListener('click', () => {
    invState.page += 1;
    renderInventoryTable();
  });
  $('#invImgModalCloseBtn')?.addEventListener('click', closeInventoryImageModal);
  $('#invImagePreviewModal')?.addEventListener('click', e => {
    if (e.target === $('#invImagePreviewModal')) closeInventoryImageModal();
  });
  $('#vpPdfBtn')?.addEventListener('click', () => triggerVoucherPrint('pdf'));
  $('#vpPrintBtn')?.addEventListener('click', () => triggerVoucherPrint('print'));
  $('#vpCloseBtn')?.addEventListener('click', closeVoucherPrintModal);
  $('#invVoucherPrintModal')?.addEventListener('click', e => {
    if (e.target === $('#invVoucherPrintModal')) closeVoucherPrintModal();
  });

  $('#invTxItemSearch')?.addEventListener('input', e => {
    invState.txItemQuery = e.target.value;
    if (!e.target.value.trim()) {
      renderFilteredInventorySelect(invState.selectedItemId, Boolean(invState.selectedItemId));
    } else {
      renderFilteredInventorySelect('', false);
    }
  });
  $('#invTxItemSelect')?.addEventListener('change', e => {
    invState.selectedItemId = e.target.value || '';
    renderFilteredInventorySelect(invState.selectedItemId, Boolean(invState.selectedItemId));
  });

  // Visual mode tiles & ADJUST segmented toggle
  $('#invModeGrid')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-tx-mode]');
    if (!btn || btn.disabled) return;
    setTxMode(btn.dataset.txMode);
  });
  $$('[data-adjust-dir]').forEach(btn => {
    btn.addEventListener('click', () => setAdjustDir(btn.dataset.adjustDir));
  });

  // Spare Part checkbox toggle
  $('#wbSparePartChk')?.addEventListener('change', () => {
    syncSparePartUI();
    if ($('#invTxError')) { $('#invTxError').textContent = ''; $('#invTxError').classList.remove('show'); }
  });

  // Equipment picker card selection & change button
  $('#wbItemQuickList')?.addEventListener('click', e => {
    const card = e.target.closest('[data-wb-pick-item]');
    if (!card) return;
    const id = card.dataset.wbPickItem || '';
    invState.txItemQuery = '';
    if ($('#invTxItemSearch')) $('#invTxItemSearch').value = '';
    renderFilteredInventorySelect(id, true);
  });
  $('#wbChangeItemBtn')?.addEventListener('click', () => {
    invState.selectedItemId = '';
    invState.txItemQuery = '';
    if ($('#invTxItemSearch')) $('#invTxItemSearch').value = '';
    renderFilteredInventorySelect('', false);
    $('#invTxItemSearch')?.focus();
  });

  // Add item to voucher cart / clear draft
  $('#wbAddToCartBtn')?.addEventListener('click', () => addDraftItemToCart(false));
  $('#wbClearDraftBtn')?.addEventListener('click', clearDraftFields);

  // Right cart panel controls (+ / - / remove)
  $('#wbCartList')?.addEventListener('click', e => {
    const rmBtn = e.target.closest('[data-cart-remove]');
    if (rmBtn) {
      invState.cart = invState.cart.filter(c => c.uid !== rmBtn.dataset.cartRemove);
      renderVoucherCart();
      updateWorkbenchPreview();
      return;
    }
    const stepBtn = e.target.closest('[data-cart-step]');
    if (stepBtn) {
      const uid = stepBtn.dataset.cartStep;
      const delta = Number(stepBtn.dataset.delta || 0);
      const entry = invState.cart.find(c => c.uid === uid);
      if (!entry) return;
      const nextQty = entry.qty + delta;
      if (nextQty < 1) return;
      const item = invState.items.find(i => String(i.article_id) === String(entry.article_id));
      const mode = String($('#invTxType')?.value || 'WITHDRAW').toUpperCase();
      const adjustDir = $('#invTxAdjustDir')?.value || 'add';
      const maxAvail = getAvailableStockForDraft(item, mode, adjustDir, uid);
      const isOutMode = ['WITHDRAW', 'BORROW', 'REPAIR_OUT', 'DISPOSE'].includes(mode) || (mode === 'ADJUST' && adjustDir === 'sub');
      if (isOutMode && item && nextQty > maxAvail) {
        notify(`คงเหลือสูงสุด ${maxAvail} ${item.unit || 'PC'}`);
        return;
      }
      entry.qty = nextQty;
      renderVoucherCart();
      updateWorkbenchPreview();
    }
  });

  // Stepper & Next / Back navigation between Entry and Summary pages
  $('#wbNextStepBtn')?.addEventListener('click', () => {
    const errEl = $('#invTxError');
    const showStepErr = msg => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.add('show');
      }
    };
    if (!invState.cart.length && invState.selectedItemId) {
      const added = addDraftItemToCart(false);
      if (!added) return;
    }
    if (!invState.cart.length) {
      showStepErr('กรุณาเพิ่มรายการอุปกรณ์ลงในใบอย่างน้อย 1 รายการก่อนกด Next');
      return;
    }
    const empId = ($('#invTxEmpId')?.value || '').trim();
    const empName = ($('#invTxPerson')?.value || '').trim();
    if (!empId && !empName) {
      showStepErr('กรุณาระบุผู้ทำรายการในขั้นตอนที่ 2 ก่อนไปหน้าใบสรุปรายการ');
      $('#invTxEmpSearch')?.focus();
      return;
    }
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
    setVoucherPage('summary');
  });
  $('#wbBackToEntryBtn')?.addEventListener('click', () => setVoucherPage('entry'));
  $('#wbFlowStep1Btn')?.addEventListener('click', () => setVoucherPage('entry'));
  $('#wbFlowStep2Btn')?.addEventListener('click', () => {
    if (!invState.cart.length) return notify('กรุณาเพิ่มรายการอย่างน้อย 1 รายการก่อน');
    const empId = ($('#invTxEmpId')?.value || '').trim();
    const empName = ($('#invTxPerson')?.value || '').trim();
    if (!empId && !empName) return notify('กรุณาระบุผู้ทำรายการในขั้นตอนที่ 2 ก่อน');
    setVoucherPage('summary');
  });

  // Summary page item removal
  $('#wbSummaryTableBody')?.addEventListener('click', e => {
    const rmBtn = e.target.closest('[data-sum-remove]');
    if (!rmBtn) return;
    invState.cart = invState.cart.filter(c => c.uid !== rmBtn.dataset.sumRemove);
    renderVoucherCart();
    renderVoucherSummary();
    if (!invState.cart.length) setVoucherPage('entry');
  });

  // Catalog image preview & quick action buttons
  $('#invTableBody')?.addEventListener('click', e => {
    const imgBtn = e.target.closest('[data-preview-img]');
    if (imgBtn) {
      const target = invState.items.find(i => String(i.article_id) === String(imgBtn.dataset.previewImg));
      if (target) openInventoryImageModal(target);
      return;
    }
    const btn = e.target.closest('[data-quick-tx]');
    if (!btn) return;
    openQuickTransaction(btn.dataset.quickTx, btn.dataset.quickId);
  });
  $('#invHistTableBody')?.addEventListener('click', e => {
    const pdfBtn = e.target.closest('[data-hist-pdf]');
    if (pdfBtn) {
      openVoucherFromHistoryRow(pdfBtn.dataset.histPdf, 'pdf');
      return;
    }
    const printBtn = e.target.closest('[data-hist-print]');
    if (printBtn) {
      openVoucherFromHistoryRow(printBtn.dataset.histPrint, 'print');
      return;
    }
    const retBtn = e.target.closest('[data-hist-return]');
    if (retBtn) {
      openQuickTransaction('RETURN', retBtn.dataset.histReturn, {
        qty: retBtn.dataset.histQty,
        empId: retBtn.dataset.histEmpId,
        empName: retBtn.dataset.histEmpName
      });
      return;
    }
    const repBtn = e.target.closest('[data-hist-repair-in]');
    if (repBtn) {
      openQuickTransaction('REPAIR_IN', repBtn.dataset.histRepairIn, {
        qty: repBtn.dataset.histQty,
        empId: repBtn.dataset.histEmpId,
        empName: repBtn.dataset.histEmpName
      });
    }
  });

  // Quantity stepper & presets
  $$('[data-qty-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = $('#invTxQty');
      if (!inp) return;
      const cur = Math.max(1, parseInt(inp.value || '1', 10) || 1);
      const next = Math.max(1, cur + Number(btn.dataset.qtyStep || 0));
      inp.value = String(next);
      updateWorkbenchPreview();
    });
  });
  $$('[data-qty-set]').forEach(btn => {
    btn.addEventListener('click', () => {
      if ($('#invTxQty')) $('#invTxQty').value = String(btn.dataset.qtySet || 1);
      updateWorkbenchPreview();
    });
  });
  $('#wbQtyMaxBtn')?.addEventListener('click', () => {
    const item = getSelectedWorkbenchItem();
    const mode = String($('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    const adjustDir = $('#invTxAdjustDir')?.value || 'add';
    if (!item) return;
    let maxVal = getAvailableStockForDraft(item, mode, adjustDir);
    if (mode === 'RETURN') maxVal = Number(item.borrowed_out || 0);
    else if (mode === 'REPAIR_IN') maxVal = Number(item.in_repair || 0);
    if ($('#invTxQty')) $('#invTxQty').value = String(Math.max(1, maxVal));
    updateWorkbenchPreview();
  });

  // Borrow due date presets
  $$('[data-due-days]').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = new Date();
      d.setDate(d.getDate() + Number(btn.dataset.dueDays || 7));
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if ($('#invTxDueDate')) $('#invTxDueDate').value = iso;
      $$('[data-due-days]').forEach(b => b.classList.toggle('is-active', b === btn));
      updateWorkbenchPreview();
    });
  });

  // Live preview triggers on form inputs
  ['#invTxQty', '#invTxEmpId', '#invTxPerson', '#invTxDueDate', '#invTxNote'].forEach(sel => {
    $(sel)?.addEventListener('input', updateWorkbenchPreview);
    $(sel)?.addEventListener('change', updateWorkbenchPreview);
  });

  $('#invTxEmpSearch')?.addEventListener('input', e => { invState.txEmpQuery = e.target.value; renderTxEmployeeSearchResults(); });
  $('#invTxEmpResults')?.addEventListener('click', e => {
    const opt = e.target.closest('[data-pick-emp-id]');
    if (!opt) return;
    if ($('#invTxEmpId')) $('#invTxEmpId').value = opt.dataset.pickEmpId || '';
    if ($('#invTxPerson')) $('#invTxPerson').value = opt.dataset.pickEmpName || '';
    if ($('#invTxEmpSearch')) $('#invTxEmpSearch').value = '';
    invState.txEmpQuery = '';
    renderTxEmployeeSearchResults();
    updateWorkbenchPreview();
  });
  $('#wbSelectedEmpBanner')?.addEventListener('click', e => {
    if (!e.target.closest('#wbClearEmpBtn')) return;
    if ($('#invTxEmpId')) $('#invTxEmpId').value = '';
    if ($('#invTxPerson')) $('#invTxPerson').value = '';
    updateWorkbenchPreview();
    $('#invTxEmpSearch')?.focus();
  });

  // Close search dropdown / preview / asset modals on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if ($('#invVoucherPrintModal')?.classList.contains('show')) {
        closeVoucherPrintModal();
        return;
      }
      if ($('#invImagePreviewModal')?.classList.contains('show')) {
        closeInventoryImageModal();
        return;
      }
      if ($('#assetDeleteModal')?.classList.contains('show')) {
        closeAssetModal('assetDeleteModal');
        return;
      }
      if ($('#assetStatusModal')?.classList.contains('show')) {
        closeAssetModal('assetStatusModal');
        return;
      }
      if ($('#assetHolderModal')?.classList.contains('show')) {
        closeAssetModal('assetHolderModal');
        return;
      }
      if ($('#assetItemModal')?.classList.contains('show')) {
        closeAssetModal('assetItemModal');
        return;
      }
      if (invState.txEmpQuery) {
        invState.txEmpQuery = '';
        renderTxEmployeeSearchResults();
      }
    }
  });

  $('#invTxType')?.addEventListener('change', () => {
    syncWorkbenchModeUI();
    renderVoucherCart();
    updateWorkbenchPreview();
  });
  $('#invTxResetBtn')?.addEventListener('click', () => {
    invState.cart = [];
    invState.txEmpQuery = '';
    if ($('#invTxType')) $('#invTxType').value = 'WITHDRAW';
    if ($('#invTxAdjustDir')) $('#invTxAdjustDir').value = 'add';
    if ($('#invTxEmpId')) $('#invTxEmpId').value = '';
    if ($('#invTxPerson')) $('#invTxPerson').value = '';
    if ($('#invTxDueDate')) $('#invTxDueDate').value = '';
    $$('[data-due-days]').forEach(b => b.classList.remove('is-active'));
    clearDraftFields();
    renderTxEmployeeSearchResults();
    syncWorkbenchModeUI();
    renderVoucherCart();
    setVoucherPage('entry');
    ensureVoucherDocNo(true);
  });

  // Add Item live preview & quick chips
  ['#invNewCode', '#invNewCategory', '#invNewName', '#invNewBrand', '#invNewModel', '#invNewQty', '#invNewMinQty', '#invNewUnit', '#invNewLocation'].forEach(sel => {
    $(sel)?.addEventListener('input', updateNewItemPreview);
    $(sel)?.addEventListener('change', updateNewItemPreview);
  });
  $$('[data-unit-pick]').forEach(btn => {
    btn.addEventListener('click', () => {
      if ($('#invNewUnit')) $('#invNewUnit').value = btn.dataset.unitPick || 'PC';
      updateNewItemPreview();
    });
  });
  $('#wbGroupSuggestions')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-group-pick]');
    if (!btn) return;
    if ($('#invNewCategory')) $('#invNewCategory').value = btn.dataset.groupPick || '';
    updateNewItemPreview();
  });

  // Batch voucher submit on Summary Confirmation Page
  $('#invTxForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (invState.voucherPage !== 'summary') {
      $('#wbNextStepBtn')?.click();
      return;
    }
    if (invState.isSubmittingTx) return;
    const errEl = $('#wbSummaryError');
    const submitBtn = $('#invTxSubmitBtn');
    const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.add('show'); } };
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
    if (!supabaseClient) return showErr('ไม่พบการเชื่อมต่อ Supabase');
    if (!invState.cart.length) return showErr('ยังไม่มีรายการในใบเบิก');

    const txType = String($('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    if ((txType === 'DISPOSE' || txType === 'ADJUST') && !canManageEmployees()) {
      return showErr('เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้นที่ทำรายการ DISPOSE หรือ ADJUST ได้');
    }

    const adjustDir = $('#invTxAdjustDir')?.value || 'add';
    const employeeId = ($('#invTxEmpId')?.value || '').trim() || null;
    const personName = ($('#invTxPerson')?.value || '').trim() || null;
    if (!employeeId && !personName) {
      return showErr('กรุณาระบุผู้ทำรายการในขั้นตอนที่ 2 ก่อนยืนยันบันทึก');
    }
    if (invState.cart.some(entry => !String(entry.job_id || '').trim())) {
      return showErr('ทุกรายการต้องระบุเลขงาน (Job ID) / หมายเหตุ หรือติ๊ก Spare Part');
    }
    const dueDate = ($('#invTxDueDate')?.value || '').trim();
    const docNo = await ensureVoucherDocNo(false, txType);

    // Aggregate per-article stock updates so multiple lines of the same item stay exact
    const itemMap = new Map(invState.items.map(i => [String(i.article_id), i]));
    const prevSnapshots = new Map();
    const finalSnapshots = new Map();
    const txRows = [];

    for (const entry of invState.cart) {
      const item = itemMap.get(String(entry.article_id));
      if (!item) return showErr(`ไม่พบอุปกรณ์ ${entry.article_id} ในคลัง`);
      if (!prevSnapshots.has(item.article_id)) {
        const snap = {
          onhand: Number(item.onhand || 0),
          in_repair: Number(item.in_repair || 0),
          borrowed_out: Number(item.borrowed_out || 0),
          disposed_total: Number(item.disposed_total || 0)
        };
        prevSnapshots.set(item.article_id, snap);
        finalSnapshots.set(item.article_id, { ...snap });
      }
      const cur = finalSnapshots.get(item.article_id);
      const { next, error } = computeTxDelta(item, txType, entry.qty, adjustDir, cur);
      if (error) return showErr(`${item.article_id}: ${error}`);
      finalSnapshots.set(item.article_id, next);

      const jobIdText = [
        entry.job_id || (entry.isSparePart ? 'Spare Part' : ''),
        txType === 'ADJUST' ? `ADJUST:${adjustDir === 'sub' ? '-' : '+'}${entry.qty}` : '',
        txType === 'BORROW' && dueDate ? `DUE:${dueDate}` : ''
      ].filter(Boolean).join(' | ');

      txRows.push({
        doc_no: docNo,
        article_id: item.article_id,
        article_no: item.article_no || null,
        article_desc: item.article_desc || null,
        short_name: item.short_name || null,
        brand: item.brand || null,
        model: item.model || null,
        qty: entry.qty,
        unit: item.unit || 'PC',
        transaction_type: txType,
        emp_id: employeeId,
        emp_name: personName,
        job_id: jobIdText || null
      });
    }

    invState.isSubmittingTx = true;
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'กำลังบันทึกรายการ...'; }
    const updatedArticleIds = [];

    try {
      for (const [articleId, snap] of finalSnapshots.entries()) {
        const { error: uErr } = await supabaseClient
          .from('inventory_items')
          .update({ ...snap, updated_at: new Date().toISOString() })
          .eq('article_id', articleId);
        if (uErr) throw uErr;
        updatedArticleIds.push(articleId);
      }

      const { error: iErr } = await supabaseClient
        .from('inventory_transections')
        .insert(txRows);
      if (iErr) {
        // Best-effort rollback for all updated items
        await Promise.all(updatedArticleIds.map(articleId =>
          supabaseClient
            .from('inventory_items')
            .update({ ...prevSnapshots.get(articleId), updated_at: new Date().toISOString() })
            .eq('article_id', articleId)
        ));
        throw new Error(`บันทึกประวัติไม่สำเร็จ (คืนยอดคงคลังเดิมแล้ว): ${iErr.message}`);
      }

      const savedCount = txRows.length;
      const voucherSnapshot = {
        docNo,
        txType,
        adjustDir,
        dueDate,
        empId: employeeId,
        empName: personName,
        createdAt: new Date(),
        items: txRows.map(row => {
          const srcItem = itemMap.get(String(row.article_id));
          return {
            ...row,
            title: srcItem ? getItemTitle(srcItem) : (row.article_desc || row.short_name || row.article_id),
            shelf: srcItem ? getShelfText(srcItem) : '-'
          };
        })
      };

      invState.cart = [];
      clearDraftFields();
      if ($('#invTxType')) $('#invTxType').value = 'WITHDRAW';
      if ($('#invTxAdjustDir')) $('#invTxAdjustDir').value = 'add';
      if ($('#invTxDueDate')) $('#invTxDueDate').value = '';
      $$('[data-due-days]').forEach(b => b.classList.remove('is-active'));
      setVoucherPage('entry');
      await loadInventoryData(false);
      await ensureVoucherDocNo(true);
      syncWorkbenchModeUI();
      renderVoucherCart();
      updateWorkbenchPreview();
      notify(`บันทึกใบ ${docNo} สำเร็จ (${savedCount} รายการ)`);
      openVoucherPrintModal(voucherSnapshot, () => {
        switchInventoryTab('ประวัติเบิก-ยืม-คืน');
      });
    } catch (err) {
      // Rollback any already-updated item if a later item update failed
      if (updatedArticleIds.length && err?.message && !err.message.includes('คืนยอดคงคลังเดิมแล้ว')) {
        await Promise.all(updatedArticleIds.map(articleId =>
          supabaseClient
            .from('inventory_items')
            .update({ ...prevSnapshots.get(articleId), updated_at: new Date().toISOString() })
            .eq('article_id', articleId)
        ));
      }
      showErr(err?.message || 'บันทึกรายการไม่สำเร็จ');
    } finally {
      invState.isSubmittingTx = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        if (invState.voucherPage === 'summary') renderVoucherSummary();
      }
    }
  });

  $('#invHistSearchInput')?.addEventListener('input', e => { invState.histSearch = e.target.value; renderInventoryHistoryTable(); });
  $('#invHistTypeFilter')?.addEventListener('change', e => { invState.histType = e.target.value; renderInventoryHistoryTable(); });
  $('#invAddItemCancelBtn')?.addEventListener('click', () => switchInventoryTab('อุปกรณ์คงเหลือ'));

  $('#invAddItemForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (invState.isSubmittingItem) return;
    const errEl = $('#invAddItemError');
    const submitBtn = $('#invAddItemSubmitBtn');
    const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.add('show'); } };
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
    if (!supabaseClient) return showErr('ไม่พบการเชื่อมต่อ Supabase');
    if (!canManageInventory()) return showErr('คุณไม่มีสิทธิ์เพิ่มอุปกรณ์ในคลัง');

    const articleId = ($('#invNewCode')?.value || '').trim().toUpperCase();
    const groupName = ($('#invNewCategory')?.value || '').trim() || 'ทั่วไป';
    const articleDesc = ($('#invNewName')?.value || '').trim();
    const brand = ($('#invNewBrand')?.value || '').trim() || null;
    const model = ($('#invNewModel')?.value || '').trim() || null;
    const onhand = Math.max(0, parseInt($('#invNewQty')?.value || '0', 10));
    const minStock = Math.max(0, parseInt($('#invNewMinQty')?.value || '1', 10));
    const unit = ($('#invNewUnit')?.value || 'PC').trim() || 'PC';
    const shelfRaw = ($('#invNewLocation')?.value || '').trim();
    const [shelfId, shelfRow] = shelfRaw.includes('/') ? shelfRaw.split('/').map(s => s.trim() || null) : [shelfRaw || null, null];

    if (!articleId || !articleDesc) return showErr('กรุณากรอก article_id และ article_desc');

    invState.isSubmittingItem = true;
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'กำลังบันทึก...'; }

    try {
      const { error } = await supabaseClient.from('inventory_items').insert([{
        article_id: articleId,
        group_name: groupName,
        article_no: articleId,
        article_desc: articleDesc,
        short_name: articleDesc.slice(0, 60),
        brand,
        model,
        unit,
        type: 'Equipment',
        shelf_id: shelfId,
        shelf_row: shelfRow,
        onhand,
        min_stock: minStock,
        updated_at: new Date().toISOString()
      }]);
      if (error) throw error;

      await loadInventoryData(false);
      $('#invAddItemForm')?.reset();
      updateNewItemPreview();
      renderNewItemGroupSuggestions();
      notify(`เพิ่ม ${articleId} ลง inventory_items แล้ว`);
      switchInventoryTab('อุปกรณ์คงเหลือ');
    } catch (err) {
      showErr(err?.message || 'บันทึกข้อมูลไม่สำเร็จ');
    } finally {
      invState.isSubmittingItem = false;
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'บันทึกอุปกรณ์เข้าคลัง'; }
    }
  });

  /* ---------- Session Init ---------- */
  async function restoreSessionOnLoad() {
    if (!supabaseClient) return exitToLoginScreen(false);
    if (window.location.hash && window.location.hash.includes('type=recovery')) {
      appShell?.classList.add('locked');
      loginScreen?.classList.remove('hidden');
      setAuthMode('recovery');
      return;
    }
    const { data, error } = await supabaseClient.auth.getSession();
    if (error || !data?.session) return exitToLoginScreen(false);
    authState.session = data.session;
    try {
      const employee = await fetchAndLinkEmployeeProfile();
      enterAppShell(employee, false);
    } catch {
      await supabaseClient.auth.signOut();
      exitToLoginScreen(false);
    }
  }

  supabaseClient?.auth.onAuthStateChange(async (event, session) => {
    authState.session = session;
    if (event === 'PASSWORD_RECOVERY') {
      appShell?.classList.add('locked');
      loginScreen?.classList.remove('hidden');
      setAuthMode('recovery');
      return;
    }
    if (authState.isTransitioning) return;
    if (event === 'SIGNED_OUT' || !session) return exitToLoginScreen(false);
    if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && !authState.employee) {
      try {
        const employee = await fetchAndLinkEmployeeProfile();
        enterAppShell(employee, false);
      } catch {}
    }
  });

  const savedTheme = (() => {
    try { return localStorage.getItem(THEME_STORAGE_KEY) || DEFAULT_THEME; }
    catch { return DEFAULT_THEME; }
  })();
  const savedFont = (() => {
    try { return localStorage.getItem(FONT_STORAGE_KEY) || DEFAULT_FONT; }
    catch { return DEFAULT_FONT; }
  })();

  /* ==========================================================================
     ASSET REGISTRY MODULE (asset_items / asset_holder / asset_transections)
     ========================================================================== */
  const assetState = {
    activeTab: 'รายการทรัพย์สิน',
    items: [],
    holders: [],
    txList: [],
    employees: [],
    loading: false,
    dbError: '',
    bound: false,
    itemPage: 1,
    itemPageSize: 10,
    itemSearch: '',
    itemGroup: '',
    itemType: '',
    itemStock: 'all',
    itemKpi: 'all',
    holderPage: 1,
    holderPageSize: 10,
    holderSearch: '',
    holderStatus: 'all',
    holderActive: 'all',
    holderKpi: 'all',
    txPage: 1,
    txPageSize: 10,
    txSearch: '',
    txType: 'all',
    itemModalMode: 'create',
    editingArticleId: null,
    holderModalMode: 'create',
    editingHolderId: null,
    editingHolderSnapshot: null,
    statusTargetHolder: null,
    deleteTarget: null
  };

  const ASSET_TX_LABELS = {
    RECEIVE: 'รับเข้า',
    ASSIGN: 'มอบหมาย/โอน',
    RETURN: 'รับคืน',
    REPAIR_IN: 'รับกลับจากซ่อม',
    REPAIR_OUT: 'ส่งซ่อม',
    LOST: 'สูญหาย',
    DISPOSE: 'เสื่อมสภาพ/จำหน่าย',
    ADJUST: 'ปรับยอด'
  };

  function closeAssetModal(modalId) {
    const m = $(`#${modalId}`);
    if (!m) return;
    m.classList.remove('show');
    m.setAttribute('aria-hidden', 'true');
  }

  function openAssetModal(modalId) {
    const m = $(`#${modalId}`);
    if (!m) return;
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }

  function getAssetStatusPillHtml(status, isActive) {
    const st = String(status || 'กำลังใช้งาน');
    let cls = 'is-using';
    if (st === 'ส่งซ่อม') cls = 'is-repair';
    else if (st === 'สูญหาย') cls = 'is-lost';
    else if (st === 'เสื่อมสภาพ') cls = 'is-degraded';
    const dotHtml = isActive === undefined
      ? ''
      : `<div class="asset-active-meta"><span class="asset-active-dot${isActive ? ' is-on' : ''}"></span>${isActive ? 'Active' : 'Inactive'}</div>`;
    return `<div><span class="asset-status-pill ${cls}">${escapeHtml(st)}</span>${dotHtml}</div>`;
  }

  function renderAssetThumbHtml(rawImage, altTitle, previewArticleId) {
    const raw = String(rawImage || '').trim();
    const url = getCachedInventoryImageUrl(raw);
    if (!raw && !url) {
      return `<div class="inv-thumb-btn is-empty" title="ไม่มีรูปภาพ"><span class="inv-thumb-placeholder">${INV_IMG_PLACEHOLDER_SVG}</span></div>`;
    }
    if (url) {
      return `<button type="button" class="inv-thumb-btn" data-asset-preview-img="${escapeHtml(previewArticleId || '')}" data-asset-preview-raw="${escapeHtml(raw)}" data-asset-preview-alt="${escapeHtml(altTitle || '')}" title="คลิกเพื่อดูรูปขนาดใหญ่">
        <img class="inv-thumb-img" src="${escapeHtml(url)}" alt="${escapeHtml(altTitle || '')}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
        <span class="inv-thumb-placeholder" style="display:none;">${INV_IMG_PLACEHOLDER_SVG}</span>
      </button>`;
    }
    return `<button type="button" class="inv-thumb-btn" data-asset-preview-img="${escapeHtml(previewArticleId || '')}" data-asset-preview-raw="${escapeHtml(raw)}" data-asset-preview-alt="${escapeHtml(altTitle || '')}" title="${escapeHtml(raw)}">
      <span class="inv-thumb-placeholder">${INV_IMG_PLACEHOLDER_SVG}</span>
    </button>`;
  }

  function getJoinedAssetHolders() {
    const itemMap = new Map(assetState.items.map(i => [String(i.article_id), i]));
    const empMap = new Map(assetState.employees.map(e => [String(e.emp_id), e]));
    return assetState.holders.map(h => {
      const item = itemMap.get(String(h.article_id)) || {};
      const emp = h.emp_id ? (empMap.get(String(h.emp_id)) || {}) : {};
      return {
        ...h,
        article_no: item.article_no || '',
        article_desc: item.article_desc || '',
        brand: item.brand || '',
        model: item.model || '',
        image: item.image || '',
        fullname_th: emp.fullname_th || '',
        fullname_en: emp.fullname_en || '',
        team: emp.team || '',
        section: emp.section || '',
        location_name: emp.location_name || ''
      };
    });
  }

  function setAssetBanner(msg, isError = false) {
    const banner = $('#assetDbBanner');
    if (!banner) return;
    if (!msg) {
      banner.textContent = '';
      banner.classList.remove('show');
      return;
    }
    banner.textContent = msg;
    banner.classList.toggle('show', Boolean(isError || msg));
  }

  function getAssetEmployeePool() {
    if (assetState.employees.length) return assetState.employees;
    if (invState.directoryEmployees.length) return invState.directoryEmployees;
    return empDtState.items || [];
  }

  function populateAssetFilterDropdowns() {
    const gSel = $('#assetGroupFilter');
    const tSel = $('#assetTypeFilter');
    const gList = $('#asGroupList');
    const aSel = $('#ahArticleSelect');

    const groups = [...new Set(assetState.items.map(i => i.group_name).filter(Boolean))].sort();
    const types = [...new Set(assetState.items.map(i => i.type).filter(Boolean))].sort();

    if (gSel) {
      const prev = assetState.itemGroup;
      gSel.innerHTML = '<option value="">ทุกกลุ่มทรัพย์สิน</option>' +
        groups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
      gSel.value = groups.includes(prev) ? prev : '';
    }
    if (tSel) {
      const prev = assetState.itemType;
      tSel.innerHTML = '<option value="">ทุกประเภท</option>' +
        types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
      tSel.value = types.includes(prev) ? prev : '';
    }
    if (gList) {
      gList.innerHTML = groups.map(g => `<option value="${escapeHtml(g)}"></option>`).join('');
    }
    if (aSel) {
      const prev = aSel.value;
      aSel.innerHTML = '<option value="">— เลือกรายการทรัพย์สิน —</option>' +
        assetState.items.map(i => `<option value="${escapeHtml(i.article_id)}">${escapeHtml(i.article_id)} · ${escapeHtml(i.article_desc || i.article_no)}</option>`).join('');
      if (prev && assetState.items.some(i => i.article_id === prev)) aSel.value = prev;
    }
  }

  function renderAssetPagination(prefix, page, total, pageSize, onPage) {
    const infoEl = $(`#${prefix}DtInfo`);
    const prevBtn = $(`#${prefix}PrevBtn`);
    const nextBtn = $(`#${prefix}NextBtn`);
    const pageListEl = $(`#${prefix}PageList`);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const startIdx = (safePage - 1) * pageSize;
    const endIdx = Math.min(total, startIdx + pageSize);

    if (infoEl) {
      infoEl.textContent = total === 0
        ? 'แสดง 0 ถึง 0 จาก 0 รายการ'
        : `แสดง ${formatNum(startIdx + 1)} ถึง ${formatNum(endIdx)} จาก ${formatNum(total)} รายการ (หน้าละ ${pageSize} แถว · หน้า ${safePage}/${totalPages})`;
    }
    if (prevBtn) prevBtn.disabled = safePage <= 1;
    if (nextBtn) nextBtn.disabled = safePage >= totalPages;

    if (pageListEl) {
      pageListEl.innerHTML = '';
      buildPaginationPages(safePage, totalPages).forEach(token => {
        const li = document.createElement('li');
        if (token === '...') {
          const span = document.createElement('span');
          span.className = 'pagination-ellipsis';
          span.textContent = '…';
          li.appendChild(span);
        } else {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `pagination-link ${token === safePage ? 'is-current' : ''}`;
          btn.textContent = String(token);
          btn.addEventListener('click', () => onPage(token));
          li.appendChild(btn);
        }
        pageListEl.appendChild(li);
      });
    }
    return { safePage, startIdx, endIdx };
  }

  function updateAssetKpis() {
    const items = assetState.items;
    const holders = assetState.holders;
    if ($('#assetKpiTotalItems')) $('#assetKpiTotalItems').textContent = formatNum(items.length);
    if ($('#assetKpiOnhand')) $('#assetKpiOnhand').textContent = formatNum(items.reduce((s, i) => s + Number(i.onhand || 0), 0));
    if ($('#assetKpiBorrowed')) $('#assetKpiBorrowed').textContent = formatNum(items.reduce((s, i) => s + Number(i.borrowed_out || 0), 0));
    if ($('#assetKpiIssue')) $('#assetKpiIssue').textContent = formatNum(items.reduce((s, i) => s + Number(i.in_repair || 0) + Number(i.disposed_total || 0), 0));

    if ($('#assetKpiHolderTotal')) $('#assetKpiHolderTotal').textContent = formatNum(holders.length);
    if ($('#assetKpiHolderActive')) $('#assetKpiHolderActive').textContent = formatNum(holders.filter(h => h.item_status === 'กำลังใช้งาน').length);
    if ($('#assetKpiHolderRepair')) $('#assetKpiHolderRepair').textContent = formatNum(holders.filter(h => h.item_status === 'ส่งซ่อม').length);
    if ($('#assetKpiHolderInactive')) $('#assetKpiHolderInactive').textContent = formatNum(holders.filter(h => ['สูญหาย', 'เสื่อมสภาพ'].includes(h.item_status)).length);

    $$('[data-asset-item-kpi]').forEach(el => el.classList.toggle('is-active', el.dataset.assetItemKpi === assetState.itemKpi));
    $$('[data-asset-holder-kpi]').forEach(el => el.classList.toggle('is-active', el.dataset.assetHolderKpi === assetState.holderKpi));
  }

  function renderAssetItemsTable() {
    const tbody = $('#assetItemsTableBody');
    if (!tbody) return;

    if (assetState.loading) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">กำลังโหลดข้อมูลทะเบียนทรัพย์สินจาก Supabase...</td></tr>';
      return;
    }

    const q = assetState.itemSearch.trim().toLowerCase();
    const filtered = assetState.items.filter(item => {
      const onhand = Number(item.onhand || 0);
      const minStock = Number(item.min_stock || 0);
      const borrowed = Number(item.borrowed_out || 0);
      const issue = Number(item.in_repair || 0) + Number(item.disposed_total || 0);

      if (assetState.itemKpi === 'available' && onhand <= 0) return false;
      if (assetState.itemKpi === 'borrowed' && borrowed <= 0) return false;
      if (assetState.itemKpi === 'issue' && issue <= 0) return false;

      if (assetState.itemGroup && item.group_name !== assetState.itemGroup) return false;
      if (assetState.itemType && item.type !== assetState.itemType) return false;
      if (assetState.itemStock === 'normal' && onhand <= minStock) return false;
      if (assetState.itemStock === 'low' && (onhand === 0 || onhand > minStock)) return false;
      if (assetState.itemStock === 'out' && onhand > 0) return false;

      if (!q) return true;
      return [item.article_id, item.article_no, item.article_desc, item.group_name, item.brand, item.model, item.type]
        .filter(Boolean).join(' ').toLowerCase().includes(q);
    });

    const { safePage, startIdx, endIdx } = renderAssetPagination(
      'assetItems',
      assetState.itemPage,
      filtered.length,
      assetState.itemPageSize,
      p => { assetState.itemPage = p; renderAssetItemsTable(); }
    );
    assetState.itemPage = safePage;
    const pageRows = filtered.slice(startIdx, endIdx);

    if (!pageRows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">ไม่พบรายการทรัพย์สินในตาราง asset_items</td></tr>';
      return;
    }

    const holderCountMap = new Map();
    assetState.holders.forEach(h => {
      const k = String(h.article_id);
      holderCountMap.set(k, (holderCountMap.get(k) || 0) + 1);
    });

    tbody.innerHTML = pageRows.map(item => {
      const onhand = Number(item.onhand || 0);
      const minStock = Number(item.min_stock || 0);
      const tagCount = holderCountMap.get(String(item.article_id)) || 0;
      const unit = item.unit || 'PC';

      let statusHtml = '<span class="emp-status-pill is-active">พร้อมใช้งาน</span>';
      if (onhand === 0) statusHtml = '<span class="emp-status-pill is-inactive">หมดคลัง</span>';
      else if (onhand <= minStock) statusHtml = '<span class="emp-role-pill is-admin">สต็อกต่ำ</span>';

      return `
        <tr>
          <td data-label="รูปภาพ" style="text-align:center;">
            ${renderAssetThumbHtml(item.image, item.article_desc || item.article_id, item.article_id)}
          </td>
          <td data-label="รหัสทรัพย์สิน">
            <div>
              <div class="emp-code-badge">${escapeHtml(item.article_id)}</div>
              <div class="emp-sub-txt">${escapeHtml(item.article_no || '-')}</div>
            </div>
          </td>
          <td data-label="รายละเอียด">
            <div>
              <div class="emp-name-th">${escapeHtml(item.article_desc || '-')}</div>
              <div class="emp-name-en">${escapeHtml([item.brand, item.model].filter(Boolean).join(' · ') || '-')}</div>
            </div>
          </td>
          <td data-label="กลุ่ม / ประเภท">
            <div>
              <div>${escapeHtml(item.group_name || '-')}</div>
              <div class="emp-sub-txt">${escapeHtml(item.type || 'Equipment')}</div>
            </div>
          </td>
          <td data-label="คงคลัง" class="num-col">
            <div><strong>${formatNum(onhand)}</strong> <span class="emp-sub-txt">${escapeHtml(unit)} <span class="inv-min-note">(ขั้นต่ำ ${formatNum(minStock)})</span></span></div>
          </td>
          <td data-label="ติดตามยอด">
            <div>
              <div class="emp-sub-txt tabular">ถือครอง ${formatNum(item.borrowed_out)} · ซ่อม ${formatNum(item.in_repair)}</div>
              <div class="emp-sub-txt tabular">จำหน่าย ${formatNum(item.disposed_total)} · ผูก Tag ${formatNum(tagCount)}</div>
            </div>
          </td>
          <td data-label="สถานะ">${statusHtml}</td>
          <td data-label="จัดการ" style="text-align:right;">
            <div class="inv-row-actions">
              <button type="button" class="inv-row-btn" data-as-bind-holder="${escapeHtml(item.article_id)}">+ ผูก Tag</button>
              <button type="button" class="inv-row-btn" data-as-edit-item="${escapeHtml(item.article_id)}">แก้ไข</button>
              <button type="button" class="inv-row-btn is-pdf" data-as-del-item="${escapeHtml(item.article_id)}">ลบ</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderAssetHoldersTable() {
    const tbody = $('#assetHoldersTableBody');
    if (!tbody) return;

    if (assetState.loading) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">กำลังโหลดข้อมูลผู้ถือครองทรัพย์สิน...</td></tr>';
      return;
    }

    const joined = getJoinedAssetHolders();
    const q = assetState.holderSearch.trim().toLowerCase();
    const filtered = joined.filter(h => {
      if (assetState.holderKpi === 'กำลังใช้งาน' && h.item_status !== 'กำลังใช้งาน') return false;
      if (assetState.holderKpi === 'ส่งซ่อม' && h.item_status !== 'ส่งซ่อม') return false;
      if (assetState.holderKpi === 'inactive' && !['สูญหาย', 'เสื่อมสภาพ'].includes(h.item_status)) return false;

      if (assetState.holderStatus !== 'all' && h.item_status !== assetState.holderStatus) return false;
      if (assetState.holderActive === 'active' && !h.is_active) return false;
      if (assetState.holderActive === 'inactive' && h.is_active) return false;

      if (!q) return true;
      return [
        h.asset_tag, h.serial_no, h.article_id, h.article_no, h.article_desc,
        h.brand, h.model, h.emp_id, h.fullname_th, h.fullname_en, h.team, h.section, h.location_name, h.notes
      ].filter(Boolean).join(' ').toLowerCase().includes(q);
    });

    const { safePage, startIdx, endIdx } = renderAssetPagination(
      'assetHolders',
      assetState.holderPage,
      filtered.length,
      assetState.holderPageSize,
      p => { assetState.holderPage = p; renderAssetHoldersTable(); }
    );
    assetState.holderPage = safePage;
    const pageRows = filtered.slice(startIdx, endIdx);

    if (!pageRows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">ไม่พบรายการผู้ถือครองในตาราง asset_holder</td></tr>';
      return;
    }

    tbody.innerHTML = pageRows.map(h => {
      const assignedStr = h.assigned_at
        ? new Date(h.assigned_at).toLocaleDateString('th-TH', { dateStyle: 'medium' })
        : '-';
      const holderName = h.fullname_th || h.fullname_en || (h.emp_id ? h.emp_id : 'อยู่ในคลัง (ไม่ระบุผู้ถือครอง)');
      const holderSub = h.emp_id
        ? [h.emp_id, h.team, h.section].filter(Boolean).join(' · ')
        : 'พร้อมมอบหมาย';

      return `
        <tr>
          <td data-label="รูปภาพ" style="text-align:center;">
            ${renderAssetThumbHtml(h.image, h.article_desc || h.asset_tag, h.article_id)}
          </td>
          <td data-label="Asset Tag / S/N">
            <div>
              <span class="asset-tag-code">${escapeHtml(h.asset_tag)}</span>
              <div class="emp-sub-txt">S/N: ${escapeHtml(h.serial_no || '-')}</div>
            </div>
          </td>
          <td data-label="ทรัพย์สิน">
            <div>
              <div class="emp-name-th">${escapeHtml(h.article_desc || h.article_id)}</div>
              <div class="emp-name-en">${escapeHtml([h.article_id, h.brand, h.model].filter(Boolean).join(' · '))}</div>
            </div>
          </td>
          <td data-label="ผู้ถือครอง">
            <div>
              <div class="emp-name-th">${escapeHtml(holderName)}</div>
              <div class="emp-sub-txt">${escapeHtml(holderSub)}</div>
            </div>
          </td>
          <td data-label="สถานที่">${escapeHtml(h.location_name || '-')}</td>
          <td data-label="สถานะ">${getAssetStatusPillHtml(h.item_status, Boolean(h.is_active))}</td>
          <td data-label="วันที่มอบหมาย" class="tabular">${escapeHtml(assignedStr)}</td>
          <td data-label="จัดการ" style="text-align:right;">
            <div class="inv-row-actions">
              <button type="button" class="inv-row-btn is-return" data-as-status-holder="${escapeHtml(h.holder_id)}">โอน/สถานะ</button>
              <button type="button" class="inv-row-btn" data-as-edit-holder="${escapeHtml(h.holder_id)}">แก้ไข</button>
              <button type="button" class="inv-row-btn is-pdf" data-as-del-holder="${escapeHtml(h.holder_id)}">ลบ</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderAssetTxTable() {
    const tbody = $('#assetTxTableBody');
    if (!tbody) return;

    if (assetState.loading) {
      tbody.innerHTML = '<tr><td colspan="7" class="emp-empty-cell">กำลังโหลดประวัติการเคลื่อนไหว...</td></tr>';
      return;
    }

    const itemMap = new Map(assetState.items.map(i => [String(i.article_id), i]));
    const holderMap = new Map(assetState.holders.map(h => [String(h.holder_id), h]));
    const empMap = new Map(assetState.employees.map(e => [String(e.emp_id), e]));
    const q = assetState.txSearch.trim().toLowerCase();

    const filtered = assetState.txList.filter(tx => {
      if (assetState.txType !== 'all' && tx.tx_type !== assetState.txType) return false;
      if (!q) return true;
      const item = itemMap.get(String(tx.article_id)) || {};
      const holder = tx.holder_id ? (holderMap.get(String(tx.holder_id)) || {}) : {};
      const emp = tx.emp_id ? (empMap.get(String(tx.emp_id)) || {}) : {};
      return [
        tx.tx_type, tx.article_id, item.article_desc, holder.asset_tag, holder.serial_no,
        tx.emp_id, emp.fullname_th, tx.from_status, tx.to_status, tx.remark
      ].filter(Boolean).join(' ').toLowerCase().includes(q);
    });

    const { safePage, startIdx, endIdx } = renderAssetPagination(
      'assetTx',
      assetState.txPage,
      filtered.length,
      assetState.txPageSize,
      p => { assetState.txPage = p; renderAssetTxTable(); }
    );
    assetState.txPage = safePage;
    const pageRows = filtered.slice(startIdx, endIdx);

    if (!pageRows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="emp-empty-cell">ไม่พบประวัติในตาราง asset_transections</td></tr>';
      return;
    }

    tbody.innerHTML = pageRows.map(tx => {
      const item = itemMap.get(String(tx.article_id)) || {};
      const holder = tx.holder_id ? (holderMap.get(String(tx.holder_id)) || {}) : {};
      const emp = tx.emp_id ? (empMap.get(String(tx.emp_id)) || {}) : {};
      const dateStr = tx.created_at
        ? new Date(tx.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
        : '-';
      const isOut = ['ASSIGN', 'REPAIR_OUT', 'LOST', 'DISPOSE'].includes(tx.tx_type);
      const pillClass = isOut ? 'is-admin' : 'is-staff';
      const empLabel = tx.emp_id ? [tx.emp_id, emp.fullname_th].filter(Boolean).join(' · ') : '-';
      const statusHtml = (tx.from_status || tx.to_status)
        ? `<div class="asset-delta-inline"><span>${escapeHtml(tx.from_status || '—')}</span><span>→</span><strong>${escapeHtml(tx.to_status || '—')}</strong></div>`
        : '<span class="emp-sub-txt">—</span>';

      return `
        <tr>
          <td data-label="วัน-เวลา" class="tabular">${escapeHtml(dateStr)}</td>
          <td data-label="ประเภท">
            <span class="emp-role-pill ${pillClass}">${escapeHtml(tx.tx_type || '-')}</span>
            <div class="emp-sub-txt">${escapeHtml(ASSET_TX_LABELS[tx.tx_type] || '')}</div>
          </td>
          <td data-label="ทรัพย์สิน / Asset Tag">
            <div>
              <div class="emp-name-th">${escapeHtml(item.article_desc || tx.article_id || '-')}</div>
              <div class="emp-sub-txt">${escapeHtml(tx.article_id || '-')}${holder.asset_tag ? ` · Tag: ${escapeHtml(holder.asset_tag)}` : ''}</div>
            </div>
          </td>
          <td data-label="จำนวน" class="num-col"><strong>${formatNum(tx.qty || 1)}</strong></td>
          <td data-label="พนักงาน">${escapeHtml(empLabel)}</td>
          <td data-label="เปลี่ยนสถานะ">${statusHtml}</td>
          <td data-label="หมายเหตุ">${escapeHtml(tx.remark || '-')}</td>
        </tr>
      `;
    }).join('');
  }

  function syncAssetPrimaryButton() {
    const btn = $('#assetPrimaryAddBtn');
    if (!btn) return;
    if (assetState.activeTab === 'ผู้ถือครองทรัพย์สิน') {
      btn.textContent = '+ ผูก Asset Tag / ผู้ถือครอง';
      btn.style.display = 'inline-flex';
    } else if (assetState.activeTab === 'ประวัติทรัพย์สิน') {
      btn.style.display = 'none';
    } else {
      btn.textContent = '+ เพิ่มทรัพย์สิน';
      btn.style.display = 'inline-flex';
    }
  }

  function switchAssetTab(tabName) {
    const allowed = ['รายการทรัพย์สิน', 'ผู้ถือครองทรัพย์สิน', 'ประวัติทรัพย์สิน'];
    const target = allowed.includes(tabName) ? tabName : 'รายการทรัพย์สิน';
    assetState.activeTab = target;

    $$('[data-asset-tab]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.assetTab === target);
    });
    if ($('#assetTabItems')) $('#assetTabItems').style.display = target === 'รายการทรัพย์สิน' ? 'block' : 'none';
    if ($('#assetTabHolders')) $('#assetTabHolders').style.display = target === 'ผู้ถือครองทรัพย์สิน' ? 'block' : 'none';
    if ($('#assetTabHistory')) $('#assetTabHistory').style.display = target === 'ประวัติทรัพย์สิน' ? 'block' : 'none';
    syncAssetPrimaryButton();

    if (target === 'รายการทรัพย์สิน') renderAssetItemsTable();
    else if (target === 'ผู้ถือครองทรัพย์สิน') renderAssetHoldersTable();
    else renderAssetTxTable();
  }

  async function loadAssetData(showToast = false) {
    assetState.loading = true;
    assetState.dbError = '';
    setAssetBanner('', false);
    renderAssetItemsTable();
    renderAssetHoldersTable();
    renderAssetTxTable();

    if (!supabaseClient) {
      assetState.loading = false;
      assetState.dbError = 'ไม่พบการเชื่อมต่อ Supabase Client';
      setAssetBanner(assetState.dbError, true);
      return;
    }

    try {
      const [itemsRes, holdersRes, txRes, empRes] = await Promise.all([
        supabaseClient.from('asset_items').select('*').order('article_id', { ascending: true }),
        supabaseClient.from('asset_holder').select('*').order('created_at', { ascending: false }),
        supabaseClient.from('asset_transections').select('*').order('created_at', { ascending: false }).limit(300),
        supabaseClient.from('employees').select('emp_id, fullname_th, fullname_en, team, section, location_name, is_active').order('emp_id', { ascending: true })
      ]);

      if (itemsRes.error) throw itemsRes.error;
      if (holdersRes.error) throw holdersRes.error;
      if (txRes.error) throw txRes.error;

      assetState.items = Array.isArray(itemsRes.data) ? itemsRes.data : [];
      assetState.holders = Array.isArray(holdersRes.data) ? holdersRes.data : [];
      assetState.txList = Array.isArray(txRes.data) ? txRes.data : [];
      if (!empRes.error && Array.isArray(empRes.data)) {
        assetState.employees = empRes.data;
      }

      populateAssetFilterDropdowns();
      updateAssetKpis();
      if (showToast) notify('รีเฟรชข้อมูลทะเบียนทรัพย์สินแล้ว');
    } catch (err) {
      console.error('loadAssetData error:', err);
      assetState.dbError = `โหลดข้อมูลทะเบียนทรัพย์สินไม่สำเร็จ: ${err?.message || 'ตรวจสอบสิทธิ์ RLS และตาราง asset_items / asset_holder / asset_transections'}`;
      setAssetBanner(assetState.dbError, true);
      if (showToast) notify('โหลดข้อมูลไม่สำเร็จ');
    } finally {
      assetState.loading = false;
      renderAssetItemsTable();
      renderAssetHoldersTable();
      renderAssetTxTable();
    }
  }

  function renderEmpPickerResults(query, resultsEl) {
    if (!resultsEl) return;
    const q = String(query || '').trim().toLowerCase();
    if (!q) {
      resultsEl.style.display = 'none';
      resultsEl.innerHTML = '';
      return;
    }
    const pool = getAssetEmployeePool();
    const matches = pool.filter(e =>
      [e.emp_id, e.fullname_th, e.fullname_en, e.team, e.section, e.location_name]
        .filter(Boolean).join(' ').toLowerCase().includes(q)
    ).slice(0, 12);

    if (!matches.length) {
      resultsEl.innerHTML = '<div class="wb-search-empty">ไม่พบรายชื่อพนักงานที่ค้นหา</div>';
      resultsEl.style.display = 'block';
      return;
    }
    resultsEl.innerHTML = matches.map(e => `
      <button type="button" class="wb-search-opt" data-pick-emp="${escapeHtml(e.emp_id)}">
        <strong>${escapeHtml(e.fullname_th || e.fullname_en || e.emp_id)}</strong>
        <small>${escapeHtml([e.emp_id, e.team, e.section].filter(Boolean).join(' · '))}</small>
      </button>
    `).join('');
    resultsEl.style.display = 'block';
  }

  function renderSelectedEmpBadge(empId, boxEl, clearBtnAttr) {
    if (!boxEl) return;
    const id = String(empId || '').trim();
    if (!id) {
      boxEl.style.display = 'none';
      boxEl.innerHTML = '';
      return;
    }
    const emp = getAssetEmployeePool().find(e => String(e.emp_id) === id) || {};
    const label = [id, emp.fullname_th || emp.fullname_en || ''].filter(Boolean).join(' · ');
    const sub = [emp.team, emp.section, emp.location_name].filter(Boolean).join(' · ');
    boxEl.innerHTML = `
      <div>
        <strong>${escapeHtml(label)}</strong>
        ${sub ? `<div class="emp-sub-txt">${escapeHtml(sub)}</div>` : ''}
      </div>
      <button type="button" class="emp-btn-ghost btn-sm" ${clearBtnAttr}>ล้างออก</button>
    `;
    boxEl.style.display = 'flex';
  }

  function openAssetItemModal(mode = 'create', articleId = null) {
    assetState.itemModalMode = mode;
    assetState.editingArticleId = mode === 'edit' ? articleId : null;
    const errEl = $('#assetItemError');
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }

    const item = mode === 'edit'
      ? assetState.items.find(i => String(i.article_id) === String(articleId))
      : null;

    if ($('#assetItemModalTitle')) $('#assetItemModalTitle').textContent = mode === 'edit' ? 'แก้ไขรายการทรัพย์สิน' : 'เพิ่มรายการทรัพย์สิน';
    if ($('#asArticleId')) {
      $('#asArticleId').value = item?.article_id || '';
      $('#asArticleId').disabled = mode === 'edit';
    }
    if ($('#asArticleNo')) $('#asArticleNo').value = item?.article_no || '';
    if ($('#asArticleDesc')) $('#asArticleDesc').value = item?.article_desc || '';
    if ($('#asGroupName')) $('#asGroupName').value = item?.group_name || '';
    if ($('#asType')) $('#asType').value = item?.type || 'Equipment';
    if ($('#asBrand')) $('#asBrand').value = item?.brand || '';
    if ($('#asModel')) $('#asModel').value = item?.model || '';
    if ($('#asUnit')) $('#asUnit').value = item?.unit || 'PC';
    if ($('#asImage')) $('#asImage').value = item?.image || '';
    if ($('#asOnhand')) $('#asOnhand').value = String(Number(item?.onhand ?? 0));
    if ($('#asMinStock')) $('#asMinStock').value = String(Number(item?.min_stock ?? 0));
    if ($('#asBorrowedOut')) $('#asBorrowedOut').value = String(Number(item?.borrowed_out ?? 0));
    if ($('#asInRepair')) $('#asInRepair').value = String(Number(item?.in_repair ?? 0));
    if ($('#asDisposedTotal')) $('#asDisposedTotal').value = String(Number(item?.disposed_total ?? 0));

    openAssetModal('assetItemModal');
  }

  function syncHolderActiveCheckbox() {
    const status = $('#ahItemStatus')?.value || 'กำลังใช้งาน';
    const chk = $('#ahIsActive');
    if (!chk) return;
    const forcedOff = status === 'สูญหาย' || status === 'เสื่อมสภาพ';
    if (forcedOff) {
      chk.checked = false;
      chk.disabled = true;
    } else {
      chk.disabled = false;
    }
  }

  function openAssetHolderModal(mode = 'create', holderId = null, prefillArticleId = '') {
    assetState.holderModalMode = mode;
    assetState.editingHolderId = mode === 'edit' ? holderId : null;
    const errEl = $('#assetHolderError');
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }

    const h = mode === 'edit'
      ? assetState.holders.find(row => String(row.holder_id) === String(holderId))
      : null;
    assetState.editingHolderSnapshot = h ? { ...h } : null;

    if ($('#assetHolderModalTitle')) {
      $('#assetHolderModalTitle').textContent = mode === 'edit' ? 'แก้ไขข้อมูลผู้ถือครอง / Asset Tag' : 'เพิ่มผู้ถือครอง / ผูก Asset Tag';
    }
    populateAssetFilterDropdowns();
    if ($('#ahArticleSelect')) {
      $('#ahArticleSelect').value = h?.article_id || prefillArticleId || '';
      $('#ahArticleSelect').disabled = mode === 'edit';
    }
    if ($('#ahAssetTag')) $('#ahAssetTag').value = h?.asset_tag || '';
    if ($('#ahSerialNo')) $('#ahSerialNo').value = h?.serial_no || '';
    if ($('#ahEmpId')) $('#ahEmpId').value = h?.emp_id || '';
    if ($('#ahEmpSearch')) $('#ahEmpSearch').value = '';
    if ($('#ahEmpResults')) $('#ahEmpResults').style.display = 'none';
    renderSelectedEmpBadge(h?.emp_id || '', $('#ahSelectedEmpBox'), 'data-ah-clear-emp');

    if ($('#ahItemStatus')) $('#ahItemStatus').value = h?.item_status || 'กำลังใช้งาน';
    if ($('#ahIsActive')) $('#ahIsActive').checked = h ? Boolean(h.is_active) : true;
    syncHolderActiveCheckbox();

    const dateVal = h?.assigned_at ? new Date(h.assigned_at).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
    if ($('#ahAssignedAt')) $('#ahAssignedAt').value = dateVal;
    if ($('#ahNotes')) $('#ahNotes').value = h?.notes || '';

    openAssetModal('assetHolderModal');
  }

  function openAssetStatusModal(holderId) {
    const joined = getJoinedAssetHolders().find(h => String(h.holder_id) === String(holderId));
    if (!joined) return;
    assetState.statusTargetHolder = joined;
    const errEl = $('#assetStatusError');
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }

    if ($('#assetStatusModalSub')) $('#assetStatusModalSub').textContent = `${joined.asset_tag} · ${joined.article_desc || joined.article_id}`;
    if ($('#assetStatusCurrentBox')) {
      $('#assetStatusCurrentBox').innerHTML = `
        <div><small>ผู้ถือครองปัจจุบัน</small><strong>${escapeHtml([joined.emp_id, joined.fullname_th].filter(Boolean).join(' · ') || 'ไม่ระบุ (ในคลัง)')}</strong></div>
        <div><small>สถานะปัจจุบัน</small>${getAssetStatusPillHtml(joined.item_status, Boolean(joined.is_active))}</div>
      `;
    }
    if ($('#asTxTypeSelect')) $('#asTxTypeSelect').value = joined.item_status === 'ส่งซ่อม' ? 'REPAIR_IN' : 'ASSIGN';
    if ($('#asTransferEmpId')) $('#asTransferEmpId').value = '';
    if ($('#asTransferEmpSearch')) $('#asTransferEmpSearch').value = '';
    if ($('#asTransferEmpResults')) $('#asTransferEmpResults').style.display = 'none';
    renderSelectedEmpBadge('', $('#asTransferSelectedEmp'), 'data-as-clear-transfer-emp');
    if ($('#asStatusRemark')) $('#asStatusRemark').value = '';
    syncStatusTransferEmpVisibility();

    openAssetModal('assetStatusModal');
  }

  function syncStatusTransferEmpVisibility() {
    const txType = $('#asTxTypeSelect')?.value || 'ASSIGN';
    if ($('#asTransferEmpWrap')) $('#asTransferEmpWrap').style.display = txType === 'ASSIGN' ? 'flex' : 'none';
  }

  function openAssetDeleteModal(kind, id, label) {
    assetState.deleteTarget = { kind, id, label };
    const errEl = $('#assetDeleteError');
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
    if ($('#assetDeleteTitle')) {
      $('#assetDeleteTitle').textContent = kind === 'item' ? 'ยืนยันลบรายการทรัพย์สิน' : 'ยืนยันลบผู้ถือครอง / Asset Tag';
    }
    if ($('#assetDeleteDesc')) {
      $('#assetDeleteDesc').textContent = `ต้องการลบ "${label}" ออกจากระบบใช่หรือไม่?`;
    }
    openAssetModal('assetDeleteModal');
  }

  function exportAssetActiveTabCsv() {
    const today = new Date().toISOString().slice(0, 10);
    if (assetState.activeTab === 'ผู้ถือครองทรัพย์สิน') {
      const rows = getJoinedAssetHolders();
      if (!rows.length) return notify('ไม่มีข้อมูลผู้ถือครองสำหรับส่งออก');
      exportRowsToCsv(
        `asset_holder_${today}.csv`,
        ['asset_tag', 'serial_no', 'article_id', 'article_desc', 'emp_id', 'fullname_th', 'team', 'section', 'location_name', 'item_status', 'is_active', 'assigned_at', 'notes'],
        rows.map(r => [r.asset_tag, r.serial_no, r.article_id, r.article_desc, r.emp_id, r.fullname_th, r.team, r.section, r.location_name, r.item_status, r.is_active, r.assigned_at, r.notes])
      );
      notify('ส่งออกไฟล์ CSV ผู้ถือครองทรัพย์สินแล้ว');
      return;
    }
    if (assetState.activeTab === 'ประวัติทรัพย์สิน') {
      if (!assetState.txList.length) return notify('ไม่มีประวัติสำหรับส่งออก');
      exportRowsToCsv(
        `asset_transections_${today}.csv`,
        ['created_at', 'tx_type', 'article_id', 'holder_id', 'emp_id', 'qty', 'from_status', 'to_status', 'remark'],
        assetState.txList.map(r => [r.created_at, r.tx_type, r.article_id, r.holder_id, r.emp_id, r.qty, r.from_status, r.to_status, r.remark])
      );
      notify('ส่งออกไฟล์ CSV ประวัติทรัพย์สินแล้ว');
      return;
    }
    if (!assetState.items.length) return notify('ไม่มีข้อมูลทรัพย์สินสำหรับส่งออก');
    exportRowsToCsv(
      `asset_items_${today}.csv`,
      ['article_id', 'article_no', 'article_desc', 'group_name', 'brand', 'model', 'unit', 'type', 'onhand', 'borrowed_out', 'in_repair', 'disposed_total', 'min_stock', 'image'],
      assetState.items.map(r => [r.article_id, r.article_no, r.article_desc, r.group_name, r.brand, r.model, r.unit, r.type, r.onhand, r.borrowed_out, r.in_repair, r.disposed_total, r.min_stock, r.image])
    );
    notify('ส่งออกไฟล์ CSV รายการทรัพย์สินแล้ว');
  }

  function bindAssetRegistryEvents() {
    if (assetState.bound) return;
    assetState.bound = true;

    $$('[data-asset-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchAssetTab(btn.dataset.assetTab));
    });
    $('#assetRefreshBtn')?.addEventListener('click', () => loadAssetData(true));
    $('#assetExportBtn')?.addEventListener('click', exportAssetActiveTabCsv);
    $('#assetPrimaryAddBtn')?.addEventListener('click', () => {
      if (assetState.activeTab === 'ผู้ถือครองทรัพย์สิน') openAssetHolderModal('create');
      else openAssetItemModal('create');
    });

    // KPI filters
    $$('[data-asset-item-kpi]').forEach(c => {
      c.addEventListener('click', () => {
        assetState.itemKpi = c.dataset.assetItemKpi || 'all';
        assetState.itemPage = 1;
        updateAssetKpis();
        renderAssetItemsTable();
      });
    });
    $$('[data-asset-holder-kpi]').forEach(c => {
      c.addEventListener('click', () => {
        assetState.holderKpi = c.dataset.assetHolderKpi || 'all';
        assetState.holderPage = 1;
        updateAssetKpis();
        renderAssetHoldersTable();
      });
    });

    // Item filters & pagination
    $('#assetItemSearchInput')?.addEventListener('input', e => { assetState.itemSearch = e.target.value; assetState.itemPage = 1; renderAssetItemsTable(); });
    $('#assetItemPageSize')?.addEventListener('change', e => { assetState.itemPageSize = Number(e.target.value) || 10; assetState.itemPage = 1; renderAssetItemsTable(); });
    $('#assetGroupFilter')?.addEventListener('change', e => { assetState.itemGroup = e.target.value; assetState.itemPage = 1; renderAssetItemsTable(); });
    $('#assetTypeFilter')?.addEventListener('change', e => { assetState.itemType = e.target.value; assetState.itemPage = 1; renderAssetItemsTable(); });
    $('#assetStockFilter')?.addEventListener('change', e => { assetState.itemStock = e.target.value; assetState.itemPage = 1; renderAssetItemsTable(); });
    $('#assetItemsPrevBtn')?.addEventListener('click', () => { if (assetState.itemPage > 1) { assetState.itemPage -= 1; renderAssetItemsTable(); } });
    $('#assetItemsNextBtn')?.addEventListener('click', () => { assetState.itemPage += 1; renderAssetItemsTable(); });

    // Holder filters & pagination
    $('#assetHolderSearchInput')?.addEventListener('input', e => { assetState.holderSearch = e.target.value; assetState.holderPage = 1; renderAssetHoldersTable(); });
    $('#assetHolderPageSize')?.addEventListener('change', e => { assetState.holderPageSize = Number(e.target.value) || 10; assetState.holderPage = 1; renderAssetHoldersTable(); });
    $('#assetHolderStatusFilter')?.addEventListener('change', e => { assetState.holderStatus = e.target.value; assetState.holderPage = 1; renderAssetHoldersTable(); });
    $('#assetHolderActiveFilter')?.addEventListener('change', e => { assetState.holderActive = e.target.value; assetState.holderPage = 1; renderAssetHoldersTable(); });
    $('#assetHoldersPrevBtn')?.addEventListener('click', () => { if (assetState.holderPage > 1) { assetState.holderPage -= 1; renderAssetHoldersTable(); } });
    $('#assetHoldersNextBtn')?.addEventListener('click', () => { assetState.holderPage += 1; renderAssetHoldersTable(); });

    // History filters & pagination
    $('#assetTxSearchInput')?.addEventListener('input', e => { assetState.txSearch = e.target.value; assetState.txPage = 1; renderAssetTxTable(); });
    $('#assetTxPageSize')?.addEventListener('change', e => { assetState.txPageSize = Number(e.target.value) || 10; assetState.txPage = 1; renderAssetTxTable(); });
    $('#assetTxTypeFilter')?.addEventListener('change', e => { assetState.txType = e.target.value; assetState.txPage = 1; renderAssetTxTable(); });
    $('#assetTxPrevBtn')?.addEventListener('click', () => { if (assetState.txPage > 1) { assetState.txPage -= 1; renderAssetTxTable(); } });
    $('#assetTxNextBtn')?.addEventListener('click', () => { assetState.txPage += 1; renderAssetTxTable(); });

    // Shared delegated click handler for #assetView (thumbnails + row actions)
    $('#assetView')?.addEventListener('click', e => {
      const imgBtn = e.target.closest('[data-asset-preview-img]');
      if (imgBtn) {
        openInventoryImageModal({
          article_id: imgBtn.dataset.assetPreviewImg,
          image: imgBtn.dataset.assetPreviewRaw,
          article_desc: imgBtn.dataset.assetPreviewAlt
        });
        return;
      }
      const bindBtn = e.target.closest('[data-as-bind-holder]');
      if (bindBtn) {
        openAssetHolderModal('create', null, bindBtn.dataset.asBindHolder);
        return;
      }
      const editItemBtn = e.target.closest('[data-as-edit-item]');
      if (editItemBtn) {
        openAssetItemModal('edit', editItemBtn.dataset.asEditItem);
        return;
      }
      const delItemBtn = e.target.closest('[data-as-del-item]');
      if (delItemBtn) {
        const it = assetState.items.find(i => String(i.article_id) === String(delItemBtn.dataset.asDelItem));
        openAssetDeleteModal('item', delItemBtn.dataset.asDelItem, it ? `${it.article_id} · ${it.article_desc}` : delItemBtn.dataset.asDelItem);
        return;
      }
      const stBtn = e.target.closest('[data-as-status-holder]');
      if (stBtn) {
        openAssetStatusModal(stBtn.dataset.asStatusHolder);
        return;
      }
      const editHolderBtn = e.target.closest('[data-as-edit-holder]');
      if (editHolderBtn) {
        openAssetHolderModal('edit', editHolderBtn.dataset.asEditHolder);
        return;
      }
      const delHolderBtn = e.target.closest('[data-as-del-holder]');
      if (delHolderBtn) {
        const h = assetState.holders.find(r => String(r.holder_id) === String(delHolderBtn.dataset.asDelHolder));
        openAssetDeleteModal('holder', delHolderBtn.dataset.asDelHolder, h ? `Asset Tag: ${h.asset_tag}` : delHolderBtn.dataset.asDelHolder);
      }
    });

    // Modal close buttons & backdrop clicks
    ['assetItemCloseBtn', 'assetItemCancelBtn'].forEach(id => $(`#${id}`)?.addEventListener('click', () => closeAssetModal('assetItemModal')));
    ['assetHolderCloseBtn', 'assetHolderCancelBtn'].forEach(id => $(`#${id}`)?.addEventListener('click', () => closeAssetModal('assetHolderModal')));
    ['assetStatusCloseBtn', 'assetStatusCancelBtn'].forEach(id => $(`#${id}`)?.addEventListener('click', () => closeAssetModal('assetStatusModal')));
    ['assetDeleteCancelBtn'].forEach(id => $(`#${id}`)?.addEventListener('click', () => closeAssetModal('assetDeleteModal')));
    ['assetItemModal', 'assetHolderModal', 'assetStatusModal', 'assetDeleteModal'].forEach(mid => {
      $(`#${mid}`)?.addEventListener('click', e => {
        if (e.target === $(`#${mid}`)) closeAssetModal(mid);
      });
    });

    // Holder modal employee search + status sync
    $('#ahItemStatus')?.addEventListener('change', syncHolderActiveCheckbox);
    $('#ahEmpSearch')?.addEventListener('input', e => renderEmpPickerResults(e.target.value, $('#ahEmpResults')));
    $('#ahEmpResults')?.addEventListener('click', e => {
      const opt = e.target.closest('[data-pick-emp]');
      if (!opt) return;
      if ($('#ahEmpId')) $('#ahEmpId').value = opt.dataset.pickEmp || '';
      if ($('#ahEmpSearch')) $('#ahEmpSearch').value = '';
      if ($('#ahEmpResults')) $('#ahEmpResults').style.display = 'none';
      renderSelectedEmpBadge(opt.dataset.pickEmp, $('#ahSelectedEmpBox'), 'data-ah-clear-emp');
    });
    $('#ahSelectedEmpBox')?.addEventListener('click', e => {
      if (!e.target.closest('[data-ah-clear-emp]')) return;
      if ($('#ahEmpId')) $('#ahEmpId').value = '';
      renderSelectedEmpBadge('', $('#ahSelectedEmpBox'), 'data-ah-clear-emp');
    });

    // Status modal employee search + tx_type visibility
    $('#asTxTypeSelect')?.addEventListener('change', syncStatusTransferEmpVisibility);
    $('#asTransferEmpSearch')?.addEventListener('input', e => renderEmpPickerResults(e.target.value, $('#asTransferEmpResults')));
    $('#asTransferEmpResults')?.addEventListener('click', e => {
      const opt = e.target.closest('[data-pick-emp]');
      if (!opt) return;
      if ($('#asTransferEmpId')) $('#asTransferEmpId').value = opt.dataset.pickEmp || '';
      if ($('#asTransferEmpSearch')) $('#asTransferEmpSearch').value = '';
      if ($('#asTransferEmpResults')) $('#asTransferEmpResults').style.display = 'none';
      renderSelectedEmpBadge(opt.dataset.pickEmp, $('#asTransferSelectedEmp'), 'data-as-clear-transfer-emp');
    });
    $('#asTransferSelectedEmp')?.addEventListener('click', e => {
      if (!e.target.closest('[data-as-clear-transfer-emp]')) return;
      if ($('#asTransferEmpId')) $('#asTransferEmpId').value = '';
      renderSelectedEmpBadge('', $('#asTransferSelectedEmp'), 'data-as-clear-transfer-emp');
    });

    // Submit: Create / Edit asset_items
    $('#assetItemForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const errEl = $('#assetItemError');
      const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.add('show'); } };
      if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
      if (!supabaseClient) return showErr('ไม่พบการเชื่อมต่อ Supabase');

      const articleId = ($('#asArticleId')?.value || '').trim();
      const articleNo = ($('#asArticleNo')?.value || '').trim();
      const articleDesc = ($('#asArticleDesc')?.value || '').trim();
      const groupName = ($('#asGroupName')?.value || '').trim();
      if (!articleId || !articleNo || !articleDesc || !groupName) {
        return showErr('กรุณากรอกช่องที่มีเครื่องหมาย * ให้ครบถ้วน');
      }

      const payload = {
        article_no: articleNo,
        article_desc: articleDesc,
        group_name: groupName,
        type: ($('#asType')?.value || '').trim() || 'Equipment',
        brand: ($('#asBrand')?.value || '').trim() || null,
        model: ($('#asModel')?.value || '').trim() || null,
        unit: ($('#asUnit')?.value || '').trim() || 'PC',
        image: ($('#asImage')?.value || '').trim() || null,
        onhand: Math.max(0, parseInt($('#asOnhand')?.value || '0', 10) || 0),
        min_stock: Math.max(0, parseInt($('#asMinStock')?.value || '0', 10) || 0),
        borrowed_out: Math.max(0, parseInt($('#asBorrowedOut')?.value || '0', 10) || 0),
        in_repair: Math.max(0, parseInt($('#asInRepair')?.value || '0', 10) || 0),
        disposed_total: Math.max(0, parseInt($('#asDisposedTotal')?.value || '0', 10) || 0)
      };

      const btn = $('#assetItemSaveBtn');
      if (btn) btn.disabled = true;
      try {
        if (assetState.itemModalMode === 'edit') {
          const { error } = await supabaseClient.from('asset_items').update(payload).eq('article_id', assetState.editingArticleId);
          if (error) throw error;
          notify(`แก้ไขทรัพย์สิน ${assetState.editingArticleId} สำเร็จ`);
        } else {
          const { error } = await supabaseClient.from('asset_items').insert([{ article_id: articleId, ...payload }]);
          if (error) {
            if (error.code === '23505') throw new Error(`รหัส ${articleId} มีอยู่ในระบบแล้ว`);
            throw error;
          }
          if (payload.onhand > 0) {
            await supabaseClient.from('asset_transections').insert([{
              article_id: articleId,
              tx_type: 'RECEIVE',
              qty: payload.onhand,
              to_status: 'กำลังใช้งาน',
              remark: 'เพิ่มรายการทรัพย์สินตั้งต้น',
              created_by: authState.session?.user?.id || null
            }]);
          }
          notify(`เพิ่มทรัพย์สิน ${articleId} สำเร็จ`);
        }
        closeAssetModal('assetItemModal');
        await loadAssetData(false);
      } catch (err) {
        showErr(err?.message || 'บันทึกรายการทรัพย์สินไม่สำเร็จ');
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    // Submit: Create / Edit asset_holder
    $('#assetHolderForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const errEl = $('#assetHolderError');
      const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.add('show'); } };
      if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
      if (!supabaseClient) return showErr('ไม่พบการเชื่อมต่อ Supabase');

      const articleId = ($('#ahArticleSelect')?.value || '').trim();
      const assetTag = ($('#ahAssetTag')?.value || '').trim();
      const serialNo = ($('#ahSerialNo')?.value || '').trim() || null;
      const empId = ($('#ahEmpId')?.value || '').trim() || null;
      const itemStatus = $('#ahItemStatus')?.value || 'กำลังใช้งาน';
      const isActive = ['สูญหาย', 'เสื่อมสภาพ'].includes(itemStatus) ? false : Boolean($('#ahIsActive')?.checked);
      const assignedDate = ($('#ahAssignedAt')?.value || '').trim();
      const assignedAt = assignedDate ? new Date(`${assignedDate}T09:00:00`).toISOString() : null;
      const notes = ($('#ahNotes')?.value || '').trim() || null;

      if (!articleId || !assetTag) {
        return showErr('กรุณาเลือกรายการทรัพย์สินและระบุ Asset Tag');
      }

      const btn = $('#assetHolderSaveBtn');
      if (btn) btn.disabled = true;
      try {
        if (assetState.holderModalMode === 'edit') {
          const prev = assetState.editingHolderSnapshot || {};
          const { error } = await supabaseClient
            .from('asset_holder')
            .update({ asset_tag: assetTag, serial_no: serialNo, emp_id: empId, item_status: itemStatus, is_active: isActive, assigned_at: assignedAt, notes })
            .eq('holder_id', assetState.editingHolderId);
          if (error) {
            if (error.code === '23505') throw new Error('Asset Tag หรือ Serial No. นี้ซ้ำในระบบ');
            throw error;
          }
          await supabaseClient.from('asset_transections').insert([{
            holder_id: assetState.editingHolderId,
            article_id: articleId,
            emp_id: empId,
            tx_type: 'ADJUST',
            qty: 1,
            from_status: prev.item_status || null,
            to_status: itemStatus,
            remark: notes || `แก้ไขข้อมูล Tag ${assetTag}`,
            created_by: authState.session?.user?.id || null
          }]);
          notify(`แก้ไข ${assetTag} สำเร็จ`);
        } else {
          const { data: inserted, error } = await supabaseClient
            .from('asset_holder')
            .insert([{
              article_id: articleId,
              asset_tag: assetTag,
              serial_no: serialNo,
              emp_id: empId,
              item_status: itemStatus,
              is_active: isActive,
              assigned_at: empId ? (assignedAt || new Date().toISOString()) : assignedAt,
              notes
            }])
            .select()
            .single();
          if (error) {
            if (error.code === '23505') throw new Error('Asset Tag หรือ Serial No. นี้มีอยู่ในระบบแล้ว');
            throw error;
          }
          await supabaseClient.from('asset_transections').insert([{
            holder_id: inserted?.holder_id || null,
            article_id: articleId,
            emp_id: empId,
            tx_type: empId ? 'ASSIGN' : 'RECEIVE',
            qty: 1,
            from_status: null,
            to_status: itemStatus,
            remark: notes || (empId ? `ผูก Tag ${assetTag} มอบหมายให้ ${empId}` : `ลงทะเบียน Tag ${assetTag}`),
            created_by: authState.session?.user?.id || null
          }]);
          notify(`เพิ่ม Asset Tag ${assetTag} สำเร็จ`);
        }
        closeAssetModal('assetHolderModal');
        await loadAssetData(false);
      } catch (err) {
        showErr(err?.message || 'บันทึกข้อมูลผู้ถือครองไม่สำเร็จ');
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    // Submit: Status / Transfer workflow
    $('#assetStatusForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const errEl = $('#assetStatusError');
      const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.remove('show'); errEl.classList.add('show'); } };
      if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
      const target = assetState.statusTargetHolder;
      if (!supabaseClient || !target) return showErr('ไม่พบข้อมูลทรัพย์สินที่เลือก');

      const txType = $('#asTxTypeSelect')?.value || 'ASSIGN';
      const remark = ($('#asStatusRemark')?.value || '').trim();
      if (!remark) return showErr('กรุณาระบุหมายเหตุ / เหตุผล');

      let nextEmpId = target.emp_id || null;
      let nextStatus = target.item_status;
      let nextActive = Boolean(target.is_active);
      let nextAssignedAt = target.assigned_at || null;

      if (txType === 'ASSIGN') {
        const pickedEmp = ($('#asTransferEmpId')?.value || '').trim();
        if (!pickedEmp) return showErr('กรุณาเลือกผู้รับมอบหมายใหม่');
        nextEmpId = pickedEmp;
        nextStatus = 'กำลังใช้งาน';
        nextActive = true;
        nextAssignedAt = new Date().toISOString();
      } else if (txType === 'RETURN') {
        nextEmpId = null;
        nextStatus = 'กำลังใช้งาน';
        nextActive = true;
        nextAssignedAt = null;
      } else if (txType === 'REPAIR_OUT') {
        nextStatus = 'ส่งซ่อม';
        nextActive = true;
      } else if (txType === 'REPAIR_IN') {
        nextStatus = 'กำลังใช้งาน';
        nextActive = true;
      } else if (txType === 'LOST') {
        nextStatus = 'สูญหาย';
        nextActive = false;
      } else if (txType === 'DISPOSE') {
        nextStatus = 'เสื่อมสภาพ';
        nextActive = false;
      }

      const btn = $('#assetStatusSaveBtn');
      if (btn) btn.disabled = true;
      try {
        const { error: hErr } = await supabaseClient
          .from('asset_holder')
          .update({ emp_id: nextEmpId, item_status: nextStatus, is_active: nextActive, assigned_at: nextAssignedAt })
          .eq('holder_id', target.holder_id);
        if (hErr) throw hErr;

        // Keep asset_items aggregate counters synchronized safely (non-negative clamped)
        const item = assetState.items.find(i => String(i.article_id) === String(target.article_id));
        if (item) {
          let onhand = Number(item.onhand || 0);
          let borrowed = Number(item.borrowed_out || 0);
          let inRepair = Number(item.in_repair || 0);
          let disposed = Number(item.disposed_total || 0);

          if (txType === 'ASSIGN' && !target.emp_id) {
            onhand = Math.max(0, onhand - 1);
            borrowed += 1;
          } else if (txType === 'RETURN' && target.emp_id) {
            borrowed = Math.max(0, borrowed - 1);
            onhand += 1;
          } else if (txType === 'REPAIR_OUT' && target.item_status !== 'ส่งซ่อม') {
            if (target.emp_id) borrowed = Math.max(0, borrowed - 1);
            else onhand = Math.max(0, onhand - 1);
            inRepair += 1;
          } else if (txType === 'REPAIR_IN' && target.item_status === 'ส่งซ่อม') {
            inRepair = Math.max(0, inRepair - 1);
            if (target.emp_id) borrowed += 1;
            else onhand += 1;
          } else if ((txType === 'LOST' || txType === 'DISPOSE') && !['สูญหาย', 'เสื่อมสภาพ'].includes(target.item_status)) {
            if (target.item_status === 'ส่งซ่อม') inRepair = Math.max(0, inRepair - 1);
            else if (target.emp_id) borrowed = Math.max(0, borrowed - 1);
            else onhand = Math.max(0, onhand - 1);
            disposed += 1;
          }

          await supabaseClient
            .from('asset_items')
            .update({ onhand, borrowed_out: borrowed, in_repair: inRepair, disposed_total: disposed })
            .eq('article_id', item.article_id);
        }

        const { error: txErr } = await supabaseClient.from('asset_transections').insert([{
          holder_id: target.holder_id,
          article_id: target.article_id,
          emp_id: nextEmpId || target.emp_id || null,
          tx_type: txType,
          qty: 1,
          from_status: target.item_status,
          to_status: nextStatus,
          remark,
          created_by: authState.session?.user?.id || null
        }]);
        if (txErr) throw txErr;

        closeAssetModal('assetStatusModal');
        notify(`อัปเดตสถานะ ${target.asset_tag} เป็น "${nextStatus}" สำเร็จ`);
        await loadAssetData(false);
      } catch (err) {
        showErr(err?.message || 'อัปเดตสถานะไม่สำเร็จ');
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    // Confirm Delete
    $('#assetDeleteConfirmBtn')?.addEventListener('click', async () => {
      const target = assetState.deleteTarget;
      const errEl = $('#assetDeleteError');
      const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.add('show'); } };
      if (!target || !supabaseClient) return;

      const btn = $('#assetDeleteConfirmBtn');
      if (btn) btn.disabled = true;
      try {
        if (target.kind === 'item') {
          const { error } = await supabaseClient.from('asset_items').delete().eq('article_id', target.id);
          if (error) {
            if (error.code === '23503') throw new Error('ไม่สามารถลบได้ เนื่องจากมี Asset Tag หรือประวัติอ้างอิงรายการนี้อยู่');
            throw error;
          }
          notify(`ลบทรัพย์สิน ${target.id} แล้ว`);
        } else {
          const { error } = await supabaseClient.from('asset_holder').delete().eq('holder_id', target.id);
          if (error) throw error;
          notify(`ลบ ${target.label} แล้ว`);
        }
        closeAssetModal('assetDeleteModal');
        await loadAssetData(false);
      } catch (err) {
        showErr(err?.message || 'ลบข้อมูลไม่สำเร็จ');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function initAssetRegistry(initialTab = 'รายการทรัพย์สิน') {
    bindAssetRegistryEvents();
    switchAssetTab(initialTab);
    loadAssetData(false);
  }

  applyVisionTheme(savedTheme, false, false);
  applyAppFont(savedFont, false, false);
  render3DDonut();
  rebuildHomeBarChart();
  buildDock();
  kick(800);
  restoreSessionOnLoad();
})();
