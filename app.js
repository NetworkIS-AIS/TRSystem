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

  /* ---------- กรอบสีเหลือง / แดง / เขียว: เมนูหลัก + ซ่อนส่วนที่เอาออก ---------- */
  function resolveMainMenuTitle(title) {
    const subToMain = {
      'อุปกรณ์คงเหลือ': 'ระบบคลัง & เบิก-ยืม',
      'เบิก-ยืม-คืน': 'ระบบคลัง & เบิก-ยืม',
      'ประวัติเบิก-ยืม-คืน': 'ระบบคลัง & เบิก-ยืม',
      'เพิ่มอุปกรณ์ในคลัง': 'ระบบคลัง & เบิก-ยืม',
      'ข้อมูลพนักงาน': 'ระบบผู้ดูแล'
    };
    if (subToMain[title]) return subToMain[title];

    const activeNav = $('.nav.on');
    const mainFromNav = activeNav?.dataset?.page || activeNav?.querySelector('.nav-label')?.textContent?.trim();
    return mainFromNav || title;
  }

  function stripMinStockNotes() {
    const tbody = $('#invTableBody');
    if (!tbody) return;
    tbody.querySelectorAll('td').forEach(td => {
      if (td.dataset.minStripped) return;
      if (td.textContent && td.textContent.includes('ขั้นต่ำ')) {
        td.innerHTML = td.innerHTML.replace(/\s*\(?\s*ขั้นต่ำ[^)<]*/g, '');
        td.dataset.minStripped = '1';
      }
    });
  }

  if (typeof renderView === 'function') {
    const _origRenderView = renderView;
    renderView = function (title, sub, isHome = false) {
      const isInv = INV_PAGES.includes(title);
      document.body.classList.toggle('is-inv-clean', Boolean(isInv));

      const mainTitle = resolveMainMenuTitle(title);
      const cleanSub = isInv ? `${mainTitle} · BBFMN Portal V.1.0` : (sub || `${mainTitle} · BBFMN Portal V.1.0`);

      const res = _origRenderView.call(this, mainTitle, cleanSub, isHome);

      if ($('#contentTitle')) $('#contentTitle').textContent = mainTitle;
      if ($('#contentSub')) $('#contentSub').textContent = cleanSub;

      if (isInv) {
        setTimeout(stripMinStockNotes, 0);
        setTimeout(stripMinStockNotes, 250);
      }
      return res;
    };
  }

  if (typeof renderInventoryTable === 'function') {
    const _origRenderInvTable = renderInventoryTable;
    renderInventoryTable = function (...args) {
      const res = _origRenderInvTable.apply(this, args);
      stripMinStockNotes();
      return res;
    };
  }
  
  /* ---------- 3D Donut (Dark & Light Adaptive) ---------- */
  function render3DDonut() {
    const svgEl = $('#donut3dSvg');
    if (!svgEl) return;

    const activeFont = getActiveFont();
    const isLight = getActiveTheme() === 'light';
    const labelColor = isLight ? '#0f172a' : '#f8fafc';
    const strokeColor = isLight ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.30)';

    const donutData = [
      { label: 'คงคลังพร้อมใช้', pct: 44, color: '#0ea5e9', dark: '#0369a1' },
      { label: 'ยืมออก',        pct: 25, color: '#10b981', dark: '#047857' },
      { label: 'ส่งซ่อม',        pct: 19, color: '#f97316', dark: '#c2410c' },
      { label: 'จำหน่ายออก',    pct: 12, color: '#ec4899', dark: '#be185d' }
    ];

    const cx = 152, cy = 112;
    const rxOuter = 92, ryOuter = 62;
    const rxInner = 45, ryInner = 30;
    const depth = 16;
    const total = donutData.reduce((s, d) => s + d.pct, 0);

    const pt = (rx, ry, deg, dy = 0) => {
      const rad = (deg - 90) * Math.PI / 180;
      return { x: cx + rx * Math.cos(rad), y: cy + dy + ry * Math.sin(rad) };
    };

    const ringSlicePath = (a0, a1, dy = 0) => {
      const large = (a1 - a0) > 180 ? 1 : 0;
      const o1 = pt(rxOuter, ryOuter, a0, dy);
      const o2 = pt(rxOuter, ryOuter, a1, dy);
      const i2 = pt(rxInner, ryInner, a1, dy);
      const i1 = pt(rxInner, ryInner, a0, dy);
      return [
        `M ${o1.x.toFixed(2)} ${o1.y.toFixed(2)}`,
        `A ${rxOuter} ${ryOuter} 0 ${large} 1 ${o2.x.toFixed(2)} ${o2.y.toFixed(2)}`,
        `L ${i2.x.toFixed(2)} ${i2.y.toFixed(2)}`,
        `A ${rxInner} ${ryInner} 0 ${large} 0 ${i1.x.toFixed(2)} ${i1.y.toFixed(2)}`,
        'Z'
      ].join(' ');
    };

    const outerWallPath = (a0, a1) => {
      const large = (a1 - a0) > 180 ? 1 : 0;
      const t1 = pt(rxOuter, ryOuter, a0, 0);
      const t2 = pt(rxOuter, ryOuter, a1, 0);
      const b2 = pt(rxOuter, ryOuter, a1, depth);
      const b1 = pt(rxOuter, ryOuter, a0, depth);
      return [
        `M ${t1.x.toFixed(2)} ${t1.y.toFixed(2)}`,
        `A ${rxOuter} ${ryOuter} 0 ${large} 1 ${t2.x.toFixed(2)} ${t2.y.toFixed(2)}`,
        `L ${b2.x.toFixed(2)} ${b2.y.toFixed(2)}`,
        `A ${rxOuter} ${ryOuter} 0 ${large} 0 ${b1.x.toFixed(2)} ${b1.y.toFixed(2)}`,
        'Z'
      ].join(' ');
    };

    let startDeg = 0;
    const slices = donutData.map(item => {
      const sweep = (item.pct / total) * 360;
      const a0 = startDeg;
      const a1 = startDeg + sweep;
      const midDeg = a0 + sweep / 2;
      startDeg = a1;

      const rad = (midDeg - 90) * Math.PI / 180;
      const nx = Math.cos(rad);
      const ny = Math.sin(rad);
      const startPt = pt(rxOuter, ryOuter, midDeg, 0);
      const elbowPt = { x: startPt.x + nx * 13, y: startPt.y + ny * 9 };
      const isRightSide = nx >= 0;
      const endPt = isRightSide
        ? { x: Math.max(elbowPt.x + 12, 272), y: elbowPt.y }
        : { x: Math.min(elbowPt.x - 12, 32), y: elbowPt.y };

      return { ...item, a0, a1, isRightSide, startPt, elbowPt, endPt };
    });

    let markup = `<ellipse cx="${cx}" cy="${cy + depth + 5}" rx="${rxOuter + 6}" ry="${ryOuter + 3}" fill="rgba(14, 165, 233, 0.14)"/>`;
    slices.forEach(s => {
      markup += `<path d="${outerWallPath(s.a0, s.a1)}" fill="${s.dark}" stroke="${strokeColor}" stroke-width="0.6"/>`;
    });
    slices.forEach(s => {
      markup += `<path d="${ringSlicePath(s.a0, s.a1, 0)}" fill="${s.color}" stroke="${strokeColor}" stroke-width="1"/>`;
    });
    slices.forEach(s => {
      const textX = s.isRightSide ? s.endPt.x + 6 : s.endPt.x - 6;
      const anchor = s.isRightSide ? 'start' : 'end';
      markup += `
        <polyline points="${s.startPt.x.toFixed(1)},${s.startPt.y.toFixed(1)} ${s.elbowPt.x.toFixed(1)},${s.elbowPt.y.toFixed(1)} ${s.endPt.x.toFixed(1)},${s.endPt.y.toFixed(1)}" fill="none" stroke="${s.color}" stroke-width="1.6"/>
        <circle cx="${s.endPt.x.toFixed(1)}" cy="${s.endPt.y.toFixed(1)}" r="3" fill="${s.color}"/>
        <text x="${textX.toFixed(1)}" y="${(s.endPt.y + 4).toFixed(1)}" text-anchor="${anchor}" fill="${labelColor}" font-family="${activeFont}, sans-serif" font-size="11.5" font-weight="700">${s.pct}%</text>
      `;
    });

    svgEl.innerHTML = markup;
  }

  let barChart = null;
  function rebuildHomeBarChart() {
    const canvas = $('#homeBarChart');
    if (!canvas || !window.Chart) return;
    const activeFont = getActiveFont();
    const isLight = getActiveTheme() === 'light';
    const textColor = isLight ? '#334155' : '#cbd5e1';
    const gridColor = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';

    if (barChart) {
      barChart.destroy();
      barChart = null;
    }

    barChart = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.'],
        datasets: [
          {
            label: 'WITHDRAW / BORROW',
            data: [14, 19, 12, 17, 21, 16],
            backgroundColor: 'rgba(14, 165, 233, 0.78)',
            borderColor: '#0ea5e9',
            borderWidth: 1,
            borderRadius: 8
          },
          {
            label: 'RETURN / REPAIR',
            data: [9, 13, 15, 11, 14, 18],
            backgroundColor: 'rgba(16, 185, 129, 0.74)',
            borderColor: '#10b981',
            borderWidth: 1,
            borderRadius: 8
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: textColor, font: { family: `${activeFont}, sans-serif`, size: 11 } } }
        },
        scales: {
          x: { grid: { color: gridColor }, ticks: { color: textColor, font: { family: `${activeFont}, sans-serif`, size: 11 } } },
          y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor, font: { family: `${activeFont}, sans-serif`, size: 11 } } }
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
    toastT = setTimeout(() => toastEl.classList.remove('show'), 2000);
  }

  function setLoginError(msg = '') {
    const el = $('#loginError');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('show', Boolean(msg));
  }

  function setAuthMode(mode = 'login') {
    const isReset = mode === 'reset';
    if ($('#loginForm')) $('#loginForm').style.display = isReset ? 'none' : 'flex';
    if ($('#resetRequestForm')) $('#resetRequestForm').style.display = isReset ? 'flex' : 'none';
    if ($('#authCardTitle')) $('#authCardTitle').textContent = isReset ? 'รีเซ็ตรหัสผ่าน' : 'เข้าสู่ระบบผู้ใช้งาน';
    if ($('#authCardSub')) {
      $('#authCardSub').textContent = isReset
        ? 'กรอกอีเมลเพื่อรับลิงก์สำหรับตั้งรหัสผ่านใหม่'
        : 'BBFNM Portal V.1.0 · Network Workspace';
    }
    if ($('#gmSubmitActionLabel')) {
      $('#gmSubmitActionLabel').textContent = isReset ? 'ส่งลิงก์รีเซ็ต' : 'เข้าสู่ระบบ';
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

  function renderEmployeeInfo(employee) {
    const fullnameTh = employee.fullname_th || employee.fullname_en || employee.email || 'P.Thapwarit';
    const roleLabel = String(employee.role || 'staff').toUpperCase();
    const initials = fullnameTh.replace(/^(นาย|นาง|นางสาว|น\.ส\.|ดร\.)\s*/g, '').slice(0, 2).toUpperCase() || 'PT';

    if ($('#currentUserName')) $('#currentUserName').textContent = fullnameTh;
    if ($('#currentUserRole')) $('#currentUserRole').textContent = roleLabel;
    if ($('#modalUserName')) $('#modalUserName').textContent = fullnameTh;
    if ($('#modalUserMeta')) $('#modalUserMeta').textContent = `${roleLabel} · Network Workspace`;
    if ($('#me .avatar')) $('#me .avatar').innerHTML = `${initials}<i></i>`;
    if ($('#modalUserAv')) $('#modalUserAv').textContent = initials;
  }

  function toggleUserMenuPopover(forceOpen) {
    if (!userMenuModal) return;
    const nextOpen = typeof forceOpen === 'boolean'
      ? forceOpen
      : !userMenuModal.classList.contains('show');

    if (nextOpen) {
      const currentName = $('#currentUserName')?.textContent || 'P.Thapwarit';
      const currentRole = $('#currentUserRole')?.textContent || 'STAFF';
      const initials = currentName.replace(/^(นาย|นาง|นางสาว|น\.ส\.|ดร\.)\s*/g, '').slice(0, 2).toUpperCase() || 'PT';
      if ($('#modalUserName')) $('#modalUserName').textContent = currentName;
      if ($('#modalUserMeta')) $('#modalUserMeta').textContent = `${currentRole} · Network Workspace`;
      if ($('#modalUserAv')) $('#modalUserAv').textContent = initials;
    }

    userMenuModal.classList.toggle('show', nextOpen);
    userMenuModal.setAttribute('aria-hidden', String(!nextOpen));
    meDotsBtn?.setAttribute('aria-expanded', String(nextOpen));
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
    if (!authState.shellInitialized) {
      buildDock();
      authState.shellInitialized = true;
    }
    kick(1000);
    if (showToast) notify(`เข้าสู่ระบบสำเร็จ (${employee.fullname_th || employee.email})`);
  }

  function exitToLoginScreen(clearPassword = true) {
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
    directoryEmployees: [],
    loading: false,
    dbError: '',
    search: '',
    category: '',
    stockStatus: 'all',
    kpiFilter: 'all',
    histSearch: '',
    histType: 'all',
    txItemQuery: '',
    txEmpQuery: ''
  };

  const getItemTitle = item => item?.article_desc || item?.short_name || item?.article_no || item?.article_id || '-';
  const getShelfText = item => [item?.shelf_id, item?.shelf_row].filter(Boolean).join(' / ') || '-';
  const getBrandModelText = item => [item?.brand, item?.model].filter(Boolean).join(' · ') || '-';

  function setInventoryBanner(message, isError = false) {
    const banner = $('#invStatusBanner');
    if (!banner) return;
    banner.textContent = message;
    banner.style.color = isError ? '#ef4444' : 'var(--text-sub)';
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
    }
  }

  function updateDashboardKpisFromInventory() {
    const totalItems = invState.items.length;
    const totalOnhand = invState.items.reduce((s, i) => s + Number(i.onhand || 0), 0);
    const activeTx = invState.items.reduce((s, i) => s + Number(i.borrowed_out || 0) + Number(i.in_repair || 0), 0);
    const txCount = invState.txList.length;

    if ($('#dashKpiItems')) $('#dashKpiItems').textContent = String(totalItems);
    if ($('#dashKpiOnhand')) $('#dashKpiOnhand').textContent = String(totalOnhand);
    if ($('#dashKpiActiveTx')) $('#dashKpiActiveTx').textContent = String(activeTx);
    if ($('#dashKpiTxCount')) $('#dashKpiTxCount').textContent = String(txCount);
    if ($('#tileInvSub')) $('#tileInvSub').textContent = `คงเหลือ ${totalOnhand} หน่วย · ${totalItems} รายการ`;
  }

  async function loadInventoryData(showToast = false) {
    invState.loading = true;
    invState.dbError = '';
    renderInventoryTable();

    if (!supabaseClient) {
      invState.loading = false;
      invState.dbError = 'ยังไม่ได้ตั้งค่า Supabase Client';
      setInventoryBanner(invState.dbError, true);
      renderInventoryTable();
      return;
    }

    try {
      const [itemsRes, txRes] = await Promise.all([
        supabaseClient.from('inventory_items').select('*').order('article_id', { ascending: true }),
        supabaseClient.from('inventory_transactions').select('*').order('created_at', { ascending: false }).limit(200)
      ]);
      if (itemsRes.error) throw itemsRes.error;
      if (txRes.error) throw txRes.error;

      invState.items = Array.isArray(itemsRes.data) ? itemsRes.data : [];
      invState.txList = Array.isArray(txRes.data) ? txRes.data : [];
      await loadEmployeeDirectoryForTx();

      updateDashboardKpisFromInventory();
      setInventoryBanner(
        `เชื่อมต่อ Supabase สำเร็จ · inventory_items ${invState.items.length} รายการ · inventory_transactions ${invState.txList.length} รายการ`,
        false
      );
      syncInventoryUI();
      if (showToast) notify('รีเฟรชข้อมูลคลังจาก Supabase แล้ว');
    } catch (err) {
      console.error('loadInventoryData error:', err);
      invState.items = [];
      invState.txList = [];
      invState.dbError = `เชื่อมต่อตารางคลังไม่สำเร็จ: ${err?.message || 'ตรวจสอบสิทธิ์ RLS และคอลัมน์'}`;
      setInventoryBanner(invState.dbError, true);
      syncInventoryUI();
      if (showToast) notify('โหลดข้อมูลคลังไม่สำเร็จ');
    } finally {
      invState.loading = false;
      renderInventoryTable();
    }
  }

  function switchInventoryTab(tabName) {
    const targetTab = ['อุปกรณ์คงเหลือ', 'เบิก-ยืม-คืน', 'ประวัติเบิก-ยืม-คืน', 'เพิ่มอุปกรณ์ในคลัง'].includes(tabName)
      ? tabName
      : 'อุปกรณ์คงเหลือ';
    invState.activeTab = targetTab;

    $$('[data-inv-tab]').forEach(btn => {
      btn.className = btn.dataset.invTab === targetTab ? 'emp-btn-primary' : 'emp-btn-ghost';
    });

    if ($('#invTabStock')) $('#invTabStock').style.display = targetTab === 'อุปกรณ์คงเหลือ' ? 'flex' : 'none';
    if ($('#invTabTxForm')) $('#invTabTxForm').style.display = targetTab === 'เบิก-ยืม-คืน' ? 'flex' : 'none';
    if ($('#invTabHistory')) $('#invTabHistory').style.display = targetTab === 'ประวัติเบิก-ยืม-คืน' ? 'flex' : 'none';
    if ($('#invTabAddItem')) $('#invTabAddItem').style.display = targetTab === 'เพิ่มอุปกรณ์ในคลัง' ? 'flex' : 'none';

    if (targetTab === 'เบิก-ยืม-คืน') {
      renderFilteredInventorySelect();
      renderTxEmployeeSearchResults();
    } else if (targetTab === 'ประวัติเบิก-ยืม-คืน') {
      renderInventoryHistoryTable();
    } else if (targetTab === 'อุปกรณ์คงเหลือ') {
      renderInventoryTable();
    }
  }

  function syncInventoryUI() {
    if ($('#invDataSourceBadge')) {
      $('#invDataSourceBadge').textContent = invState.dbError ? 'Supabase Error' : 'Supabase Live';
    }

    const catSel = $('#invCategoryFilter');
    if (catSel) {
      const prev = invState.category;
      const cats = [...new Set(invState.items.map(i => i.group_name).filter(Boolean))].sort();
      catSel.innerHTML = '<option value="">ทุกกลุ่มอุปกรณ์ (group_name)</option>' +
        cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      catSel.value = cats.includes(prev) ? prev : '';
    }

    const totalItems = invState.items.length;
    const totalOnhand = invState.items.reduce((s, i) => s + Number(i.onhand || 0), 0);
    const lowCount = invState.items.filter(i => Number(i.onhand || 0) <= Number(i.min_stock || 0)).length;
    const borrowedTotal = invState.items.reduce((s, i) => s + Number(i.borrowed_out || 0), 0);

    if ($('#invKpiTotal')) $('#invKpiTotal').textContent = String(totalItems);
    if ($('#invKpiAvailQty')) $('#invKpiAvailQty').textContent = String(totalOnhand);
    if ($('#invKpiLow')) $('#invKpiLow').textContent = String(lowCount);
    if ($('#invKpiBorrowed')) $('#invKpiBorrowed').textContent = String(borrowedTotal);

    $$('[data-inv-kpi]').forEach(c => {
      c.classList.toggle('is-active', c.dataset.invKpi === invState.kpiFilter);
    });

    renderFilteredInventorySelect();
    renderInventoryTable();
    renderInventoryHistoryTable();
  }

  function renderFilteredInventorySelect(preferredArticleId = '') {
    const sel = $('#invTxItemSelect');
    if (!sel) return;
    const currentSelection = preferredArticleId || sel.value;
    const q = (invState.txItemQuery || '').trim().toLowerCase();

    const matches = invState.items.filter(item => {
      if (!q) return true;
      return [
        item.article_id, item.article_no, item.article_desc, item.short_name,
        item.group_name, item.brand, item.model, getShelfText(item)
      ].filter(Boolean).join(' ').toLowerCase().includes(q);
    });

    if (!matches.length) {
      sel.innerHTML = '<option value="" disabled>-- ไม่พบอุปกรณ์ที่ตรงกับคำค้นหา --</option>';
      updateTxStockHint('');
      return;
    }

    sel.innerHTML = matches.map(item =>
      `<option value="${escapeHtml(item.article_id)}">[${escapeHtml(item.article_id)}] ${escapeHtml(getItemTitle(item))} · คงคลัง ${Number(item.onhand || 0)} ${escapeHtml(item.unit || 'PC')}</option>`
    ).join('');

    const hasPrev = matches.some(m => String(m.article_id) === String(currentSelection));
    sel.value = hasPrev ? currentSelection : matches[0].article_id;
    updateTxStockHint(sel.value);
  }

  function updateTxStockHint(articleId) {
    const hint = $('#invTxStockHint');
    if (!hint) return;
    const item = invState.items.find(i => String(i.article_id) === String(articleId));
    if (!item) {
      hint.textContent = 'ยังไม่ได้เลือกรายการอุปกรณ์';
      return;
    }
    hint.textContent = `เลือกแล้ว: [${item.article_id}] ${getItemTitle(item)} — คงคลัง (onhand) ${Number(item.onhand || 0)} ${item.unit || 'PC'} · ยืมค้าง ${Number(item.borrowed_out || 0)} · ซ่อม ${Number(item.in_repair || 0)}`;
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

  function renderInventoryTable() {
    const tbody = $('#invTableBody');
    if (!tbody) return;

    if (invState.loading) {
      tbody.innerHTML = '<tr><td colspan="7" class="emp-empty-cell">กำลังดึงข้อมูลคลังอุปกรณ์จาก Supabase...</td></tr>';
      return;
    }
    if (invState.dbError) {
      tbody.innerHTML = `<tr><td colspan="7" class="emp-empty-cell">${escapeHtml(invState.dbError)}</td></tr>`;
      return;
    }

    const q = invState.search.trim().toLowerCase();
    const filtered = invState.items.filter(item => {
      const onhand = Number(item.onhand || 0);
      const minStock = Number(item.min_stock || 0);
      const borrowed = Number(item.borrowed_out || 0);

      if (invState.kpiFilter === 'available' && onhand <= 0) return false;
      if (invState.kpiFilter === 'low' && onhand > minStock) return false;
      if (invState.kpiFilter === 'borrowed' && borrowed <= 0) return false;

      if (invState.stockStatus === 'normal' && onhand <= minStock) return false;
      if (invState.stockStatus === 'low' && (onhand === 0 || onhand > minStock)) return false;
      if (invState.stockStatus === 'out' && onhand > 0) return false;

      if (invState.category && item.group_name !== invState.category) return false;
      if (!q) return true;

      return [
        item.article_id, item.article_no, item.article_desc, item.short_name,
        item.group_name, item.brand, item.model, item.type, getShelfText(item)
      ].filter(Boolean).join(' ').toLowerCase().includes(q);
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="emp-empty-cell">ไม่พบรายการอุปกรณ์ในตาราง inventory_items</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(item => {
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

      return `
        <tr>
          <td>
            <div class="emp-code-badge">${escapeHtml(item.article_id)}</div>
            <div class="emp-sub-txt">No: ${escapeHtml(item.article_no || '-')}</div>
          </td>
          <td>
            <div class="emp-name-th">${escapeHtml(getItemTitle(item))}</div>
            <div class="emp-name-en">${escapeHtml(getBrandModelText(item))}</div>
          </td>
          <td>
            <div>${escapeHtml(item.group_name || '-')}</div>
            <div class="emp-sub-txt">${escapeHtml(item.type || 'Equipment')}</div>
          </td>
          <td>
            <div>${escapeHtml(getShelfText(item))}</div>
            <div class="emp-sub-txt">ชั้น: ${escapeHtml(item.shelf_id || '-')} · แถว: ${escapeHtml(item.shelf_row || '-')}</div>
          </td>
          <td>
            <strong>${onhand}</strong> <span class="emp-sub-txt">${escapeHtml(unit)} (ขั้นต่ำ ${minStock})</span>
          </td>
          <td>${statusHtml}</td>
          <td>
            <div class="emp-sub-txt">ยืมค้าง: <strong>${borrowedOut}</strong> · ซ่อม: <strong>${inRepair}</strong></div>
            <div class="emp-sub-txt">จำหน่ายออก: <strong>${disposedTotal}</strong> ${escapeHtml(unit)}</div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderInventoryHistoryTable() {
    const tbody = $('#invHistTableBody');
    if (!tbody) return;

    if (invState.dbError) {
      tbody.innerHTML = `<tr><td colspan="7" class="emp-empty-cell">${escapeHtml(invState.dbError)}</td></tr>`;
      return;
    }

    const itemMap = new Map(invState.items.map(i => [String(i.article_id), i]));
    const q = invState.histSearch.trim().toLowerCase();

    const filtered = invState.txList.filter(tx => {
      if (invState.histType !== 'all' && String(tx.tx_type || '').toUpperCase() !== invState.histType) return false;
      if (!q) return true;
      const refItem = itemMap.get(String(tx.article_id));
      return [
        tx.id, tx.article_id, refItem?.article_no, refItem?.article_desc,
        tx.tx_type, tx.employee_id, tx.ref_doc_no, tx.note
      ].filter(Boolean).join(' ').toLowerCase().includes(q);
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="emp-empty-cell">ไม่พบประวัติในตาราง inventory_transactions</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(tx => {
      const code = String(tx.tx_type || '').toUpperCase();
      const refItem = itemMap.get(String(tx.article_id));
      const dateStr = tx.created_at
        ? new Date(tx.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
        : '-';
      const pillClass = ['WITHDRAW', 'BORROW', 'REPAIR_OUT', 'DISPOSE'].includes(code)
        ? 'is-admin'
        : 'is-staff';

      return `
        <tr>
          <td>${escapeHtml(dateStr)}</td>
          <td><span class="emp-role-pill ${pillClass}">${escapeHtml(code || '-')}</span></td>
          <td>
            <div class="emp-name-th">${escapeHtml(refItem ? getItemTitle(refItem) : (tx.article_id || '-'))}</div>
            <div class="emp-name-en">${escapeHtml(tx.article_id || '-')}</div>
          </td>
          <td><strong>${Number(tx.qty || 0)}</strong> <span class="emp-sub-txt">${escapeHtml(refItem?.unit || 'PC')}</span></td>
          <td>${escapeHtml(tx.employee_id || '-')}</td>
          <td>${escapeHtml(tx.ref_doc_no || '-')}</td>
          <td>${escapeHtml(tx.note || '-')}</td>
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

  async function loadEmployeesData(showToast = false) {
    const tbody = $('#empTableBody');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">กำลังโหลดข้อมูลพนักงานจาก Supabase...</td></tr>';
    }

    syncEmployeePageSizeControl();

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('employees')
        .select('emp_id, fullname_th, fullname_en, email, phone, section, team, location_name, role, is_active')
        .order('emp_id', { ascending: true });

      if (!error && Array.isArray(data)) {
        empDtState.items = data;
        invState.directoryEmployees = data;
        renderEmployeeDataTable();
        if (showToast) notify('รีเฟรชข้อมูลพนักงานแล้ว');
        return;
      }
    }

    if (!empDtState.items.length) {
      empDtState.items = invState.directoryEmployees.length ? [...invState.directoryEmployees] : [];
    }
    renderEmployeeDataTable();
    if (showToast) notify('รีเฟรชข้อมูลพนักงานแล้ว');
  }

  function renderEmployeeDataTable() {
    const tbody = $('#empTableBody');
    const infoEl = $('#empDtInfo');
    const pageListEl = $('#empPageList');
    const prevBtn = $('#empPrevPageBtn');
    const nextBtn = $('#empNextPageBtn');
    if (!tbody) return;

    syncEmployeePageSizeControl();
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
        : `แสดง ${startIdx + 1} ถึง ${endIdx} จาก ${total} รายการ (หน้าละ ${size} แถว · หน้า ${empDtState.page}/${totalPages})`;
    }

    if (prevBtn) prevBtn.disabled = empDtState.page <= 1;
    if (nextBtn) nextBtn.disabled = empDtState.page >= totalPages;

    if (pageListEl) {
      pageListEl.innerHTML = '';
      for (let p = 1; p <= totalPages; p++) {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pagination-link ${p === empDtState.page ? 'is-current' : ''}`;
        btn.textContent = String(p);
        btn.addEventListener('click', () => {
          empDtState.page = p;
          renderEmployeeDataTable();
        });
        li.appendChild(btn);
        pageListEl.appendChild(li);
      }
    }

    if (!pageRows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">ไม่พบข้อมูลพนักงานตามเงื่อนไขที่เลือก</td></tr>';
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

      return `
        <tr data-emp-id="${safeId}">
          <td data-label="รหัส (emp_id)"><span class="emp-code-badge">${safeId}</span></td>
          <td data-label="ชื่อ-นามสกุล">
            <div class="emp-name-th">${escapeHtml(row.fullname_th || '-')}</div>
            <div class="emp-name-en">${escapeHtml(row.fullname_en || '-')}</div>
          </td>
          <td data-label="อีเมล / โทรศัพท์">
            <div>${escapeHtml(row.email || '-')}</div>
            <div class="emp-sub-txt">${escapeHtml(row.phone || '-')}</div>
          </td>
          <td data-label="Section / Team">${escapeHtml(sectionTeam)}</td>
          <td data-label="Location">${escapeHtml(row.location_name || '-')}</td>
          <td data-label="Role"><span class="emp-role-pill ${roleClass}">${escapeHtml(roleUpper)}</span></td>
          <td data-label="Status"><span class="emp-status-pill ${statusClass}">${escapeHtml(statusLabel)}</span></td>
          <td data-label="จัดการ" style="text-align:right;white-space:nowrap;">
            <div class="emp-action-group">
              <button type="button" class="emp-act-btn is-edit" data-emp-edit="${safeId}">แก้ไข</button>
              <button type="button" class="emp-act-btn is-delete" data-emp-delete="${safeId}">ลบ</button>
            </div>
          </td>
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

  function renderView(title, sub, isHome = false) {
    if ($('#contentTitle')) $('#contentTitle').textContent = title;
    if (sub && $('#contentSub')) $('#contentSub').textContent = sub;
    syncTopTabs(title);

    if ($('#homeView')) $('#homeView').style.display = 'none';
    if ($('#inventoryView')) $('#inventoryView').style.display = 'none';
    if ($('#employeeView')) $('#employeeView').style.display = 'none';
    if ($('#otherView')) $('#otherView').style.display = 'none';

    if (isHome) {
      if ($('#homeView')) $('#homeView').style.display = 'flex';
      render3DDonut();
      rebuildHomeBarChart();
    } else if (INV_PAGES.includes(title)) {
      if ($('#inventoryView')) $('#inventoryView').style.display = 'flex';
      loadInventoryData(false);
      switchInventoryTab(title === 'ระบบคลัง & เบิก-ยืม' ? 'อุปกรณ์คงเหลือ' : title);
    } else if (title === 'ข้อมูลพนักงาน') {
      if ($('#employeeView')) $('#employeeView').style.display = 'flex';
      initEmployeeDataTable();
    } else {
      if ($('#otherView')) $('#otherView').style.display = 'flex';
      if ($('#otherViewTitle')) $('#otherViewTitle').textContent = title;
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

  $('#gmSubmitActionBtn')?.addEventListener('click', () => {
    const isReset = $('#resetRequestForm')?.style.display !== 'none';
    if (isReset) $('#resetRequestForm')?.requestSubmit();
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
    if (okEl) okEl.style.display = 'none';
    try {
      await requestPasswordReset($('#resetEmail')?.value || '');
      if (okEl) {
        okEl.textContent = 'ส่งลิงก์รีเซ็ตรหัสผ่านเรียบร้อยแล้ว กรุณาตรวจสอบอีเมล';
        okEl.style.display = 'block';
      }
    } catch (err) {
      if (errEl) {
        errEl.textContent = err.message || 'ส่งลิงก์ไม่สำเร็จ';
        errEl.classList.add('show');
      }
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
      renderView(sub.dataset.sub, `เมนูย่อย: ${sub.dataset.sub}`, false);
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

  /* Inventory Events */
  $$('[data-inv-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchInventoryTab(btn.dataset.invTab));
  });
  $('#invRefreshBtn')?.addEventListener('click', () => loadInventoryData(true));
  $('#invQuickAddBtn')?.addEventListener('click', () => switchInventoryTab('เพิ่มอุปกรณ์ในคลัง'));
  $$('[data-inv-kpi]').forEach(c => {
    c.addEventListener('click', () => {
      invState.kpiFilter = c.dataset.invKpi || 'all';
      syncInventoryUI();
    });
  });
  $('#invSearchInput')?.addEventListener('input', e => { invState.search = e.target.value; renderInventoryTable(); });
  $('#invCategoryFilter')?.addEventListener('change', e => { invState.category = e.target.value; renderInventoryTable(); });
  $('#invStockStatusFilter')?.addEventListener('change', e => { invState.stockStatus = e.target.value; renderInventoryTable(); });

  $('#invTxItemSearch')?.addEventListener('input', e => { invState.txItemQuery = e.target.value; renderFilteredInventorySelect(); });
  $('#invTxItemSelect')?.addEventListener('change', e => updateTxStockHint(e.target.value));
  $('#invTxEmpSearch')?.addEventListener('input', e => { invState.txEmpQuery = e.target.value; renderTxEmployeeSearchResults(); });
  $('#invTxEmpResults')?.addEventListener('click', e => {
    const opt = e.target.closest('[data-pick-emp-id]');
    if (!opt) return;
    if ($('#invTxEmpId')) $('#invTxEmpId').value = opt.dataset.pickEmpId || '';
    if ($('#invTxPerson')) $('#invTxPerson').value = opt.dataset.pickEmpName || '';
    if ($('#invTxEmpSearch')) $('#invTxEmpSearch').value = `${opt.dataset.pickEmpId} — ${opt.dataset.pickEmpName}`;
    invState.txEmpQuery = '';
    renderTxEmployeeSearchResults();
  });
  $('#invTxType')?.addEventListener('change', e => {
    if ($('#invTxDueDateGroup')) $('#invTxDueDateGroup').style.display = e.target.value === 'BORROW' ? 'flex' : 'none';
  });

  $('#invTxForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const errEl = $('#invTxError');
    const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.add('show'); } };
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
    if (!supabaseClient) return showErr('ไม่พบการเชื่อมต่อ Supabase');

    const txType = String($('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    const articleId = ($('#invTxItemSelect')?.value || '').trim();
    const qty = Math.max(1, parseInt($('#invTxQty')?.value || '1', 10));
    const employeeId = ($('#invTxEmpId')?.value || '').trim() || authState.employee?.emp_id || null;
    const personName = ($('#invTxPerson')?.value || '').trim();
    const refDocNo = ($('#invTxSite')?.value || '').trim() || null;
    const dueDate = ($('#invTxDueDate')?.value || '').trim();
    const rawNote = ($('#invTxNote')?.value || '').trim();

    const item = invState.items.find(i => String(i.article_id) === String(articleId));
    if (!item) return showErr('ไม่พบข้อมูลอุปกรณ์');

    let onhand = Number(item.onhand || 0);
    let inRepair = Number(item.in_repair || 0);
    let borrowedOut = Number(item.borrowed_out || 0);
    let disposedTotal = Number(item.disposed_total || 0);

    if (txType === 'WITHDRAW') {
      if (qty > onhand) return showErr(`ยอดคงคลังไม่เพียงพอ (คงเหลือ ${onhand})`);
      onhand -= qty;
    } else if (txType === 'BORROW') {
      if (qty > onhand) return showErr(`ยอดคงคลังไม่เพียงพอ (คงเหลือ ${onhand})`);
      onhand -= qty; borrowedOut += qty;
    } else if (txType === 'RETURN') {
      onhand += qty; borrowedOut = Math.max(0, borrowedOut - qty);
    } else if (txType === 'REPAIR_OUT') {
      if (qty > onhand) return showErr(`ยอดคงคลังไม่เพียงพอ (คงเหลือ ${onhand})`);
      onhand -= qty; inRepair += qty;
    } else if (txType === 'REPAIR_IN') {
      onhand += qty; inRepair = Math.max(0, inRepair - qty);
    } else if (txType === 'DISPOSE') {
      if (qty > onhand) return showErr(`ยอดคงคลังไม่เพียงพอ (คงเหลือ ${onhand})`);
      onhand -= qty; disposedTotal += qty;
    } else if (txType === 'ADJUST') {
      onhand = Math.max(0, onhand + qty);
    }

    const noteParts = [
      personName ? `ผู้ทำรายการ: ${personName}` : '',
      txType === 'BORROW' && dueDate ? `กำหนดคืน: ${dueDate}` : '',
      rawNote
    ].filter(Boolean);

    try {
      const { error: uErr } = await supabaseClient
        .from('inventory_items')
        .update({ onhand, in_repair: inRepair, borrowed_out: borrowedOut, disposed_total: disposedTotal, updated_at: new Date().toISOString() })
        .eq('article_id', item.article_id);
      if (uErr) throw uErr;

      const { error: iErr } = await supabaseClient
        .from('inventory_transactions')
        .insert([{
          article_id: item.article_id,
          tx_type: txType,
          qty,
          employee_id: employeeId,
          ref_doc_no: refDocNo,
          note: noteParts.join(' · ') || null,
          created_by: authState.session?.user?.id || null
        }]);
      if (iErr) throw iErr;

      await loadInventoryData(false);
      $('#invTxForm')?.reset();
      notify('บันทึกรายการลง Supabase แล้ว');
      switchInventoryTab('ประวัติเบิก-ยืม-คืน');
    } catch (err) {
      showErr(err?.message || 'บันทึกรายการไม่สำเร็จ');
    }
  });

  $('#invHistSearchInput')?.addEventListener('input', e => { invState.histSearch = e.target.value; renderInventoryHistoryTable(); });
  $('#invHistTypeFilter')?.addEventListener('change', e => { invState.histType = e.target.value; renderInventoryHistoryTable(); });
  $('#invAddItemCancelBtn')?.addEventListener('click', () => switchInventoryTab('อุปกรณ์คงเหลือ'));

  $('#invAddItemForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const errEl = $('#invAddItemError');
    const showErr = m => { if (errEl) { errEl.textContent = m; errEl.classList.add('show'); } };
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }
    if (!supabaseClient) return showErr('ไม่พบการเชื่อมต่อ Supabase');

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
      notify(`เพิ่ม ${articleId} ลง inventory_items แล้ว`);
      switchInventoryTab('อุปกรณ์คงเหลือ');
    } catch (err) {
      showErr(err?.message || 'บันทึกข้อมูลไม่สำเร็จ');
    }
  });

  /* ---------- Session Init ---------- */
  async function restoreSessionOnLoad() {
    if (!supabaseClient) return exitToLoginScreen(false);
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

  applyVisionTheme(savedTheme, false, false);
  applyAppFont(savedFont, false, false);
  render3DDonut();
  rebuildHomeBarChart();
  buildDock();
  kick(800);
  restoreSessionOnLoad();
})();

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const INV_CARD_SPECS = [
    {
      kpiKey: 'all',
      title: 'รายการอุปกรณ์ในคลัง',
      badge: 'INVENTORY',
      color: '#1d8cf8',
      pct: 68,
      icon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      getValue: () => String(invState?.items?.length ?? 0)
    },
    {
      kpiKey: 'available',
      title: 'ยอดคงคลังรวม (onhand)',
      badge: 'HEALTHY',
      color: '#22c55e',
      pct: 76,
      icon: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5Z"/><path d="m9 14 2 2 4-4"/>',
      getValue: () => String((invState?.items || []).reduce((sum, i) => sum + Number(i.onhand || 0), 0))
    },
    {
      kpiKey: 'borrowed',
      title: 'กำลังยืม / ส่งซ่อม',
      badge: 'IN USE',
      color: '#f43f5e',
      pct: 32,
      icon: '<rect x="5" y="12" width="3" height="7" rx="1"/><rect x="10.5" y="8" width="3" height="11" rx="1"/><rect x="16" y="5" width="3" height="14" rx="1"/>',
      getValue: () => String((invState?.items || []).reduce((sum, i) => sum + Number(i.borrowed_out || 0) + Number(i.in_repair || 0), 0))
    },
    {
      kpiKey: 'low',
      title: 'ธุรกรรมคลังทั้งหมด',
      badge: 'LIVE LOG',
      color: '#a855f7',
      pct: 58,
      icon: '<path d="M4 19h16"/><path d="M7 16v-4"/><path d="M12 16V7"/><path d="M17 16v-6"/>',
      getValue: () => String(invState?.txList?.length ?? 0)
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
      const isActive = typeof invState !== 'undefined' && invState.kpiFilter === spec.kpiKey;

      el.className = `bbfmn-kpi-card${isActive ? ' is-active' : ''}`;
      el.dataset.invKpi = spec.kpiKey;
      el.innerHTML = `
        <div class="bbfmn-kpi-top">
          <span class="bbfmn-kpi-icon" style="background:${spec.color}">
            <svg viewBox="0 0 24 24">${spec.icon}</svg>
          </span>
          <span class="bbfmn-kpi-badge">${spec.badge}</span>
        </div>
        <div>
          <div class="bbfmn-kpi-title">${spec.title}</div>
          <div class="bbfmn-kpi-value">${valText}</div>
        </div>
        <div class="bbfmn-kpi-bar">
          <i style="width:${spec.pct}%;background:${spec.color}"></i>
        </div>
      `;
    });
  }

  function restoreEmployeeTableView() {
    const empView = $('#employeeView');
    if (!empView) return;

    // ซ่อนวิวอื่นและแสดงเฉพาะ #employeeView
    ['#homeView', '#inventoryView', '#otherView'].forEach(sel => {
      const node = $(sel);
      if (node) node.style.display = 'none';
    });
    empView.style.display = 'block';
    document.body.classList.remove('is-inv-clean');

    if (typeof empDtState !== 'undefined') {
      empDtState.pageSize = 10;
      empDtState.page = 1;
    }

    if (typeof initEmployeeDataTable === 'function') {
      initEmployeeDataTable();
    } else if (typeof loadEmployeesData === 'function') {
      loadEmployeesData();
    }
  }

  // ดักคลิกเมนู "ข้อมูลพนักงาน" และเมนูย่อยทั้งหมดให้เปิดถูกหน้าเสมอ
  document.addEventListener('click', e => {
    const subTrigger = e.target.closest('[data-sub]');
    if (subTrigger) {
      const subName = subTrigger.dataset.sub;
      if (subName === 'ข้อมูลพนักงาน') {
        setTimeout(restoreEmployeeTableView, 0);
      }
      return;
    }

    const navTrigger = e.target.closest('.nav[data-page]');
    if (navTrigger && navTrigger.dataset.page === 'ข้อมูลพนักงาน') {
      setTimeout(restoreEmployeeTableView, 0);
    }
  });

  // ครอบ syncInventoryUI เพื่อสร้าง Card KPI สไตล์แดชบอร์ดภาพรวมทุกครั้งที่อัปเดตข้อมูลคลัง
  if (typeof syncInventoryUI === 'function') {
    const _origSyncInvUI = syncInventoryUI;
    syncInventoryUI = function (...args) {
      const res = _origSyncInvUI.apply(this, args);
      buildDashboardStyleInventoryCards();
      return res;
    };
  }

  // ครอบ renderView ให้จัดการชื่อเมนูหลักและไม่ซ่อนตารางพนักงาน
  if (typeof renderView === 'function') {
    const _origRenderView2 = renderView;
    renderView = function (title, sub, isHome = false) {
      const isEmpPage = title === 'ข้อมูลพนักงาน';
      const isInvPage = typeof INV_PAGES !== 'undefined' && INV_PAGES.includes(title);

      document.body.classList.toggle('is-inv-clean', Boolean(isInvPage && !isEmpPage));

      const res = _origRenderView2.call(this, title, sub, isHome);

      if (isInvPage && !isEmpPage) {
        buildDashboardStyleInventoryCards();
      } else if (isEmpPage) {
        restoreEmployeeTableView();
      }
      return res;
    };
  }

  setTimeout(buildDashboardStyleInventoryCards, 100);
})();
