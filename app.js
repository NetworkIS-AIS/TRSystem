(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Supabase Auth Config & State ---------- */
  const SUPABASE_URL = 'https://fsxyvpcamnskexkrflpi.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZzeHl2cGNhbW5za2V4a3JmbHBpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjA2MTAsImV4cCI6MjExMTc5NjYxMH0.gLqkBY4C1WmhszzhZTUvOU6hXK5tx4b4vhml2Pw0XaM';
  const RECOVERY_REDIRECT_URL = 'https://networkis-ais.github.io/TRSystem/';

  const STORAGE_QUOTA_GB = 1.0;
  const STORAGE_QUOTA_BYTES = STORAGE_QUOTA_GB * 1024 * 1024 * 1024;
  const STORAGE_RING_CIRCUMFERENCE = 2 * Math.PI * 19; // r = 19 -> ~119.38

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
    isRecoveryFlow: false
  };

  /* ---------- icons ---------- */
  const ICON = {
    leaf:'<path d="M5.2 14.2C4.4 9.6 8.6 5.2 19 4.6c.4 9.6-3.6 14.6-9.4 14.6-2.3 0-4.1-1.9-4.4-5z"/><path d="M4.5 20.2c2.5-5.2 6-8.8 11-11.4"/>',
    open:'<rect x="3.5" y="4.5" width="17" height="15" rx="3.2"/><path d="M9.2 4.7v14.6"/><path d="m13.2 9.6 2.4 2.4-2.4 2.4"/>',
    search:'<circle cx="10.8" cy="10.8" r="6.2"/><path d="m15.4 15.4 4.4 4.4"/>',
    home:'<path d="M4 10.6 12 4l8 6.6v7.9a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 18.5z"/><path d="M9.4 14.2c.7.9 1.6 1.4 2.6 1.4s1.9-.5 2.6-1.4"/>',
    measure:'<g transform="rotate(45 12 12)"><rect x="9.4" y="2.4" width="5.2" height="19.2" rx="1.4"/><path d="M9.4 6.4h2.2M9.4 10.2h2.8M9.4 14h2.2M9.4 17.8h2.8"/></g><g transform="rotate(-45 12 12)"><path d="M10 3.4h4v12.6l-2 3.8-2-3.8z"/><path d="M10 7.4h4"/></g>',
    analyze:'<path d="M3.8 3.8v14.6a1.8 1.8 0 0 0 1.8 1.8h14.6"/><path d="m18.6 8.6-5 5-3.6-3.6-3.4 3.6"/>',
    reduce:'<rect x="3.6" y="4.6" width="4.2" height="14.8" rx="1.3"/><rect x="9.6" y="9" width="4.2" height="10.4" rx="1.3"/><circle cx="18.2" cy="16.8" r="2.4"/>',
    report:'<rect x="4.2" y="3.6" width="15.6" height="16.8" rx="3"/><path d="M8.2 8.4h7.6M8.2 12h7.6M8.2 15.6h4.4"/>',
    chevD:'<path d="m6 9.5 6 6 6-6"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    folderPlus:'<path d="M3.6 8.2a2.6 2.6 0 0 1 2.6-2.6h3.4l2 2.2h6.2a2.6 2.6 0 0 1 2.6 2.6v7.4a2.6 2.6 0 0 1-2.6 2.6H6.2a2.6 2.6 0 0 1-2.6-2.6z"/><path d="M12 11.2v5M9.5 13.7h5"/>',
    refresh:'<path d="M20 11.5a8 8 0 0 0-14-4.6L4 9"/><path d="M4 4.5V9h4.5"/><path d="M4 12.5a8 8 0 0 0 14 4.6l2-2.1"/><path d="M20 19.5V15h-4.5"/>',
    share:'<circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="m8.3 10.8 7.4-4.1M8.3 13.2l7.4 4.1"/>',
    upload:'<path d="M12 16V4.5M7.5 9 12 4.5 16.5 9"/><path d="M4.5 15.5v2.2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.2"/>',
    download:'<path d="M12 4.5V16M7.5 11.5 12 16l4.5-4.5"/><path d="M4.5 15.5v2.2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.2"/>',
    filter:'<path d="M4 6h16M7 12h10M10.5 18h3"/>',
    target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.6"/>',
    print:'<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>',
    bars:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
    crown:'<path d="m4 8.5 4.2 3.4L12 5.5l3.8 6.4L20 8.5 18.4 18H5.6z"/><path d="M6 21h12"/>'
  };
  const svg = n => `<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;
  const fillIcons = (root = document) => {
    $$('[data-i]', root).forEach(el => { if (!el.firstChild) el.innerHTML = svg(el.dataset.i); });
    $$('[data-i-raw]', root).forEach(el => { el.innerHTML = ICON[el.dataset.iRaw]; });
  };
  fillIcons();

  /* ---------- sky ---------- */
  (() => {
    const box = $('#stars'); if (!box) return;
    let h = '';
    for (let i = 0; i < 90; i++) {
      const s = Math.random() < .12 ? 2 : 1;
      h += `<i style="left:${Math.random()*100}%;top:${Math.random()*100}%;width:${s}px;height:${s}px;--d:${3+Math.random()*6}s;animation-delay:-${Math.random()*6}s"></i>`;
    }
    box.innerHTML = h;
  })();

  /* ---------- 3D Donut Chart ---------- */
  const DONUT_DATA = [
    { label: 'ส่งซ่อม',       pct: 40, color: '#4a90f0', dark: '#1b4796' },
    { label: 'ผู้ถือครอง',     pct: 30, color: '#34d399', dark: '#047857' },
    { label: 'รื้อถอนอุปกรณ์', pct: 18, color: '#f1b94a', dark: '#9a4907' },
    { label: 'Report',         pct: 12, color: '#f472b6', dark: '#9d174d' }
  ];

  function render3DDonut() {
    const svgEl = $('#donut3dSvg');
    if (!svgEl) return;

    const cx = 122, cy = 114;
    const rxOuter = 94, ryOuter = 66;
    const rxInner = 46, ryInner = 32;
    const depth = 18;
    const total = DONUT_DATA.reduce((s, d) => s + d.pct, 0);

    const pt = (rx, ry, deg, dy = 0) => {
      const rad = (deg - 90) * Math.PI / 180;
      return {
        x: cx + rx * Math.cos(rad),
        y: cy + dy + ry * Math.sin(rad)
      };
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
    const slices = DONUT_DATA.map((item, idx) => {
      const sweep = (item.pct / total) * 360;
      const a0 = startDeg;
      const a1 = startDeg + sweep;
      const midDeg = a0 + sweep / 2;
      startDeg = a1;

      const rad = (midDeg - 90) * Math.PI / 180;
      const nx = Math.cos(rad);
      const ny = Math.sin(rad);

      const startPt = pt(rxOuter, ryOuter, midDeg, 0);
      const elbowPt = {
        x: startPt.x + nx * 16,
        y: startPt.y + ny * 12
      };
      const isRightSide = nx >= -0.05;
      const endPt = isRightSide
        ? { x: Math.max(elbowPt.x + 14, 248), y: elbowPt.y }
        : { x: Math.min(elbowPt.x - 14, 18), y: elbowPt.y };

      return {
        ...item,
        idx,
        a0,
        a1,
        isRightSide,
        startPt,
        elbowPt,
        endPt
      };
    });

    let markup = `
      <defs>
        <filter id="donutShadow" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#000000" flood-opacity="0.55"/>
        </filter>
      </defs>
      <ellipse cx="${cx}" cy="${cy + depth + 4}" rx="${rxOuter + 4}" ry="${ryOuter + 2}" fill="rgba(0,0,0,0.42)" filter="url(#donutShadow)"/>
    `;

    slices.forEach(s => {
      markup += `<path d="${outerWallPath(s.a0, s.a1)}" fill="${s.dark}" stroke="rgba(255,255,255,.12)" stroke-width="0.6"/>`;
    });

    slices.forEach(s => {
      markup += `<path d="${ringSlicePath(s.a0, s.a1, 0)}" fill="${s.color}" stroke="rgba(255,255,255,.28)" stroke-width="1"/>`;
    });

    slices.forEach(s => {
      const textX = s.isRightSide ? s.endPt.x + 7 : s.endPt.x - 7;
      const anchor = s.isRightSide ? 'start' : 'end';
      markup += `
        <polyline
          points="${s.startPt.x.toFixed(1)},${s.startPt.y.toFixed(1)} ${s.elbowPt.x.toFixed(1)},${s.elbowPt.y.toFixed(1)} ${s.endPt.x.toFixed(1)},${s.endPt.y.toFixed(1)}"
          fill="none"
          stroke="${s.color}"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          opacity="0.95"
        />
        <circle cx="${s.startPt.x.toFixed(1)}" cy="${s.startPt.y.toFixed(1)}" r="3.2" fill="#fff" stroke="${s.color}" stroke-width="1.8"/>
        <circle cx="${s.endPt.x.toFixed(1)}" cy="${s.endPt.y.toFixed(1)}" r="3.5" fill="${s.color}"/>
        <text
          x="${textX.toFixed(1)}"
          y="${(s.endPt.y + 4).toFixed(1)}"
          text-anchor="${anchor}"
          fill="${s.color}"
          font-family="Inter, IBM Plex Sans Thai, sans-serif"
          font-size="12.5"
          font-weight="800"
        >${s.pct}%</text>
      `;
    });

    svgEl.innerHTML = markup;
  }

  /* ---------- home bar chart ---------- */
  let barChart = null;
  function initHomeBarChart() {
    const canvas = $('#homeBarChart');
    if (!canvas || !window.Chart) return;
    if (barChart) barChart.destroy();
    barChart = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.'],
        datasets: [
          {
            label: 'ใบส่งซ่อม',
            data: [8, 12, 6, 9, 11, 7],
            backgroundColor: 'rgba(74, 144, 240, 0.78)',
            borderColor: 'rgba(176, 206, 255, 0.85)',
            borderWidth: 1,
            borderRadius: 8
          },
          {
            label: 'เปลี่ยนผู้ถือครอง',
            data: [5, 7, 9, 6, 8, 10],
            backgroundColor: 'rgba(52, 211, 153, 0.72)',
            borderColor: 'rgba(167, 243, 208, 0.85)',
            borderWidth: 1,
            borderRadius: 8
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#dce8f8', font: { family: 'IBM Plex Sans Thai, Inter, sans-serif', size: 11 } }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(176, 206, 255, 0.08)' },
            ticks: { color: '#bdd2f2', font: { family: 'IBM Plex Sans Thai, Inter, sans-serif', size: 11 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(176, 206, 255, 0.10)' },
            ticks: { color: '#bdd2f2', font: { family: 'IBM Plex Sans Thai, Inter, sans-serif', size: 11 } }
          }
        }
      }
    });
  }

  /* ---------- refs / state ---------- */
  const sidebar = $('#sidebar'), band = $('#band'), rail = $('#rail');
  const appShell = $('#appShell'), loginScreen = $('#loginScreen');
  const toastEl = $('#toast'), tip = $('#tip'), pop = $('#pop');
  const logoutModal = $('#logoutModal');
  const newPasswordModal = $('#newPasswordModal');
  const sinput = $('#sinput'), plist = $('#plist'), empty = $('#empty');
  const W_COL = 100, W_EXP = 350, RAIL_R = 6, OVERLAP = 16, BORDER = 1;
  const isCollapsed = () => sidebar.classList.contains('collapsed');

  const projects = [
    { n:'Solar rollout', c:'#f6b94c', k:12 },
    { n:'Fleet electrification', c:'#34d399', k:8 },
    { n:'Supplier audit', c:'#f472b6', k:5 }
  ];
  const palette = ['#f6b94c', '#34d399', '#f472b6', '#60a5fa', '#a78bfa'];
  let selectedProject = 'Solar rollout';

  function renderProjects() {
    plist.innerHTML = '';
    projects.forEach(p => {
      const b = document.createElement('button');
      b.className = 'dock proj' + (p.n === selectedProject ? ' on' : '');
      b.style.setProperty('--c', p.c);
      b.dataset.project = p.n; b.dataset.tip = p.n;
      b.innerHTML = '<span class="face"></span><span class="ico"><span class="pdot"></span></span><span class="lbl"></span><span class="pcnt"></span>';
      $('.lbl', b).textContent = p.n; $('.pcnt', b).textContent = p.k;
      plist.appendChild(b);
    });
    buildDock(); filterProjects();
  }

  /* ---------- Auth View Switcher & New Password Modal ---------- */
  function switchAuthMode(mode = 'login') {
    const isReset = mode === 'reset';
    const titleEl = $('#authCardTitle');
    const subEl = $('#authCardSub');
    const loginForm = $('#loginForm');
    const resetForm = $('#resetRequestForm');

    setLoginError('');
    setResetRequestMessage('');

    if (titleEl) {
      titleEl.textContent = isReset ? 'ส่งลิงก์รีเซ็ตรหัสผ่าน' : 'เข้าสู่ระบบ BBFNM Portal';
    }
    if (subEl) {
      subEl.textContent = isReset
        ? 'กรอกอีเมลเพื่อรับลิงก์สำหรับตั้งรหัสผ่านใหม่'
        : 'Network workspace · ยืนยันตัวตนเพื่อเข้าใช้งาน';
    }

    if (loginForm) loginForm.style.display = isReset ? 'none' : 'flex';
    if (resetForm) resetForm.style.display = isReset ? 'flex' : 'none';

    if (isReset) {
      const resetEmailInput = $('#resetEmail');
      const currentLoginEmail = ($('#loginUser')?.value || '').trim();
      if (resetEmailInput && currentLoginEmail && !resetEmailInput.value) {
        resetEmailInput.value = currentLoginEmail;
      }
      resetEmailInput?.focus();
    } else {
      $('#loginUser')?.focus();
    }
  }

  function setResetRequestMessage(errorText = '', successText = '') {
    const errEl = $('#resetRequestError');
    const okEl = $('#resetRequestSuccess');
    if (errEl) {
      errEl.textContent = errorText;
      errEl.classList.toggle('show', Boolean(errorText));
    }
    if (okEl) {
      okEl.textContent = successText;
      okEl.classList.toggle('show', Boolean(successText));
    }
  }

  function setNewPasswordError(message = '') {
    const errEl = $('#newPasswordError');
    if (!errEl) return;
    errEl.textContent = message;
    errEl.classList.toggle('show', Boolean(message));
  }

  function openNewPasswordModal() {
    authState.isRecoveryFlow = true;
    setNewPasswordError('');
    const p1 = $('#newPassInput');
    const p2 = $('#confirmPassInput');
    if (p1) p1.value = '';
    if (p2) p2.value = '';
    newPasswordModal?.classList.add('show');
    newPasswordModal?.setAttribute('aria-hidden', 'false');
    setTimeout(() => p1?.focus(), 60);
  }

  function closeNewPasswordModal() {
    newPasswordModal?.classList.remove('show');
    newPasswordModal?.setAttribute('aria-hidden', 'true');
  }

  function hasRecoveryTokenInUrl() {
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    return hash.includes('type=recovery') || search.includes('type=recovery');
  }

  function clearUrlHash() {
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  /* ---------- Supabase Storage Usage ---------- */
  async function refreshStorageUsage(showToastOnClick = false) {
    if (!supabaseClient) return;

    const { data, error } = await supabaseClient.rpc('get_storage_usage');
    if (error || !data) {
      console.warn('get_storage_usage error:', error);
      return;
    }

    const payload = Array.isArray(data) ? data[0] : data;
    const usedBytes = Number(payload?.used_bytes || 0);
    const usedGb = (usedBytes / (1024 ** 3)).toFixed(2);
    const usedPct = Math.min(100, (usedBytes / STORAGE_QUOTA_BYTES) * 100);
    const pctText = usedPct > 0 && usedPct < 0.1 ? '<0.1%' : `${usedPct.toFixed(1)}%`;
    const metaLabel = `${usedGb} / ${STORAGE_QUOTA_GB.toFixed(1)} GB (${pctText} used)`;

    const titleEl = $('#storageTitle');
    const metaEl = $('#storageMeta');
    const proBox = $('#pro');
    const ringProgress = $('#pro svg.r circle:last-of-type');

    if (titleEl) titleEl.textContent = 'File storage';
    if (metaEl) metaEl.textContent = metaLabel;
    if (proBox) proBox.dataset.tip = `File storage · ${metaLabel}`;

    if (ringProgress) {
      const dashLen = (usedPct / 100) * STORAGE_RING_CIRCUMFERENCE;
      ringProgress.setAttribute(
        'stroke-dasharray',
        `${dashLen.toFixed(1)} ${STORAGE_RING_CIRCUMFERENCE.toFixed(1)}`
      );
    }

    if (showToastOnClick) {
      notify(`File storage · ${metaLabel}`);
    }
  }

  /* ---------- Supabase Auth & Employee Profile Helpers ---------- */
  function normalizeEmployeeRecord(raw) {
    if (!raw) return null;
    if (Array.isArray(raw)) return raw[0] || null;
    if (raw.employee && typeof raw.employee === 'object') return raw.employee;
    return raw;
  }

  function setLoginError(message = '') {
    const errEl = $('#loginError');
    if (!errEl) return;
    if (message) {
      errEl.textContent = message;
      errEl.classList.add('show');
    } else {
      errEl.classList.remove('show');
    }
  }

  async function fetchAndLinkEmployeeProfile() {
    if (!supabaseClient) {
      throw new Error('ยังไม่ได้ตั้งค่า Supabase Client');
    }

    const { data, error } = await supabaseClient.rpc('link_my_employee_profile');
    if (error) {
      console.error('link_my_employee_profile error:', error);
      throw new Error('ไม่สามารถดึงข้อมูลพนักงานจากฐานข้อมูลได้');
    }

    const employee = normalizeEmployeeRecord(data);
    if (!employee) {
      throw new Error('ไม่พบข้อมูลพนักงานที่เปิดใช้งานในระบบ กรุณาติดต่อผู้ดูแลระบบ');
    }

    authState.employee = employee;
    return employee;
  }

  function applyRolePermissions(role) {
    const isAdmin = String(role || '').toLowerCase() === 'admin';

    $$('[data-admin-only="true"]').forEach(el => {
      el.classList.toggle('hidden', !isAdmin);
      if (el.style) el.style.display = isAdmin ? '' : 'none';
    });

    $$('[data-action="delete"]').forEach(btn => {
      btn.disabled = !isAdmin;
      btn.classList.toggle('hidden', !isAdmin);
      if (btn.style) btn.style.display = isAdmin ? '' : 'none';
    });
  }

  function renderEmployeeInfo(employee) {
    const fullnameTh = employee.fullname_th || employee.fullname_en || employee.email || 'ผู้ใช้งาน';
    const roleLabel = String(employee.role || 'staff').toUpperCase();
    const initials = fullnameTh
      .replace(/^(นาย|นาง|นางสาว|น\.ส\.|ดร\.)\s*/g, '')
      .replace(/[^A-Za-zก-๙]/g, '')
      .slice(0, 2)
      .toUpperCase() || 'US';

    const nameEl = $('#currentUserName');
    const roleEl = $('#currentUserRole');
    const meBtn = $('#me');
    const popName = $('#popUserName');
    const popSub = $('#popUserSub');
    const meAvatar = $('#me .avatar');
    const popAvatar = $('#pop .av');

    if (nameEl) nameEl.textContent = fullnameTh;
    if (roleEl) roleEl.textContent = roleLabel;
    if (meBtn) meBtn.dataset.tip = `${fullnameTh} · ${roleLabel}`;
    if (popName) popName.textContent = fullnameTh;
    if (popSub) popSub.textContent = `${roleLabel}${employee.emp_id ? ` · ${employee.emp_id}` : ''} · Online`;
    if (meAvatar) meAvatar.innerHTML = `${initials}<i></i>`;
    if (popAvatar) popAvatar.textContent = initials;

    applyRolePermissions(employee.role);
  }

  function enterAppShell(employee, showToast = false) {
    setLoginError('');
    switchAuthMode('login');
    loginScreen?.classList.add('hidden');
    appShell?.classList.remove('locked');
    renderEmployeeInfo(employee);
    refreshStorageUsage(false);
    render3DDonut();
    initHomeBarChart();
    buildDock();
    kick(1000);
    if (showToast) {
      notify(`เข้าสู่ระบบสำเร็จ (${employee.fullname_th || employee.email})`);
    }
  }

  function exitToLoginScreen(clearPassword = true) {
    authState.session = null;
    authState.employee = null;
    applyRolePermissions(null);
    const passInput = $('#loginPass');
    if (passInput && clearPassword) passInput.value = '';
    appShell?.classList.add('locked');
    loginScreen?.classList.remove('hidden');
    switchAuthMode('login');
  }

  async function signInEmployee(email, password) {
    if (!supabaseClient) {
      throw new Error('ยังไม่ได้ตั้งค่า Supabase Client');
    }
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new Error('กรุณากรอกอีเมลและรหัสผ่าน');
    }

    authState.isTransitioning = true;
    try {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: cleanEmail,
        password
      });

      if (error) {
        throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
      }

      authState.session = data.session;
      const employee = await fetchAndLinkEmployeeProfile();
      enterAppShell(employee, true);
      return employee;
    } finally {
      authState.isTransitioning = false;
    }
  }

async function requestPasswordResetLink(email) {
    if (!supabaseClient) {
      throw new Error('ยังไม่ได้ตั้งค่า Supabase Client');
    }

    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) {
      throw new Error('กรุณากรอกอีเมลสำหรับรับลิงก์รีเซ็ตรหัสผ่าน');
    }

    const { error } = await supabaseClient.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: RECOVERY_REDIRECT_URL
    });

    if (error) {
      if (error.status === 429 || /rate limit|too many requests/i.test(error.message || '')) {
        throw new Error('ส่งคำขอรีเซ็ตรหัสผ่านถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง');
      }
      throw new Error(
        `ไม่สามารถส่งลิงก์รีเซ็ตรหัสผ่านได้ (${error.message || 'Unknown error'}${error.status ? ` · ${error.status}` : ''})`
      );
    }
  }

  async function updateRecoveredPassword(newPassword, confirmPassword) {
    if (!supabaseClient) {
      throw new Error('ยังไม่ได้ตั้งค่า Supabase Client');
    }
    if (!newPassword || newPassword.length < 6) {
      throw new Error('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
    }
    if (newPassword !== confirmPassword) {
      throw new Error('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
    }

    const { data, error } = await supabaseClient.auth.updateUser({
      password: newPassword
    });

    if (error) {
      throw new Error('ไม่สามารถบันทึกรหัสผ่านใหม่ได้ ลิงก์อาจหมดอายุแล้ว');
    }

    authState.isRecoveryFlow = false;
    clearUrlHash();
    closeNewPasswordModal();

    if (data?.user) {
      const employee = await fetchAndLinkEmployeeProfile();
      enterAppShell(employee, false);
    }
    notify('ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว');
  }

  async function signOutEmployee() {
    authState.isTransitioning = true;
    authState.isRecoveryFlow = false;
    try {
      if (supabaseClient) {
        const { error } = await supabaseClient.auth.signOut();
        if (error) console.error('signOut error:', error);
      }
      exitToLoginScreen(true);
      notify('ออกจากระบบแล้ว');
    } finally {
      authState.isTransitioning = false;
    }
  }

  /* ---------- dock ---------- */
  let dock = [];
  function buildDock() {
    dock = $$('.dock').map(el => ({
      el, b: parseFloat(getComputedStyle(el).getPropertyValue('--b')) || 42, s: 1, t: 1,
      max: el.classList.contains('logo') ? 1.25 : 1.5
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
      let k = -1; info.forEach((o, i) => { if (o.top <= ptr.y) k = i; });
      let pBase = ptr.y;
      if (k >= 0) {
        const o = info[k];
        pBase = ptr.y <= o.top + o.h ? (o.top - o.E) + ((ptr.y - o.top) / o.h) * o.b : ptr.y - o.E - o.extra;
      }
      const sig = 54;
      dock.forEach((d, i) => {
        const c = info[i].top - info[i].E + info[i].b / 2, dd = pBase - c;
        d.t = 1 + (d.max - 1) * Math.exp(-(dd * dd) / (2 * sig * sig));
      });
    } else dock.forEach(d => d.t = 1);
    const a = 1 - Math.exp(-dt / 70); let busy = false;
    dock.forEach(d => {
      const prev = d.s; d.s += (d.t - d.s) * a;
      if (Math.abs(d.t - d.s) < .002) d.s = d.t; else busy = true;
      if (d.s !== prev) d.el.style.setProperty('--s', d.s.toFixed(4));
    });
    return busy;
  }

  /* ---------- band ---------- */
  const off = { t: 0, h: 0 };
  let lastBand = null;
  function measureBand() {
    const act = $('.nav.on'); if (!act) return null;
    const sb = sidebar.getBoundingClientRect(), r = act.getBoundingClientRect();
    const iw = sidebar.clientWidth;
    const p = clamp((sidebar.offsetWidth - W_COL) / (W_EXP - W_COL), 0, 1);
    const h = r.height, top = (r.top - sb.top) - BORDER, left = (r.left - sb.left) - BORDER;
    const railLeft = iw - RAIL_R - rail.offsetWidth, cx = iw / 2;
    return { p, top, h, L: lerp(cx - h / 2, left, p), R: lerp(cx + h / 2, railLeft + OVERLAP, p) };
  }
  function updateBand(dt) {
    const m = measureBand(); if (!m) return false;
    const k = 1 - Math.pow(0.0008, dt / 620);
    off.t -= off.t * k; off.h -= off.h * k;
    let busy = true;
    if (Math.abs(off.t) < .1 && Math.abs(off.h) < .1) { off.t = off.h = 0; busy = false; }
    const T = m.top + off.t, Hh = Math.max(8, m.h + off.h), p = m.p;
    band.style.transform = `translate(${m.L}px,${T}px)`;
    band.style.width = Math.max(Hh, m.R - m.L) + 'px';
    band.style.height = Hh + 'px';
    band.style.borderRadius = lerp(Hh / 2, 15, p) + 'px';
    band.style.setProperty('--fil', clamp((p - .55) / .45, 0, 1).toFixed(3));
    band.style.setProperty('--sha', (.3 * (1 - p)).toFixed(3));
    lastBand = { t: T, h: Hh };
    return busy;
  }

  /* ---------- animation loop ---------- */
  let raf = 0, last = 0, runUntil = 0;
  function kick(ms = 1400) {
    runUntil = Math.max(runUntil, performance.now() + ms);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(now) {
    const dt = Math.min(50, now - last); last = now;
    const a = updateDock(dt), b = updateBand(dt);
    placeTip();
    raf = (now < runUntil || a || b) ? requestAnimationFrame(tick) : 0;
  }

  /* ---------- toast / tooltip / popover / logout modal ---------- */
  let toastT;
  function notify(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }
  let tipFor = null;
  function showTip(el) {
    if (!isCollapsed()) return;
    tipFor = el; tip.textContent = '';
    const s = document.createElement('span'); s.textContent = el.dataset.tip; tip.appendChild(s);
    if (el.dataset.kbd) { const k = document.createElement('kbd'); k.textContent = el.dataset.kbd; tip.appendChild(k); }
    tip.classList.add('show'); placeTip();
  }
  function hideTip() { tipFor = null; tip.classList.remove('show'); }
  function placeTip() {
    if (!tipFor || !isCollapsed()) return;
    const r = tipFor.getBoundingClientRect(), sb = sidebar.getBoundingClientRect();
    tip.style.left = (sb.right + 12) + 'px'; tip.style.top = (r.top + r.height / 2) + 'px';
  }
  function closePop() { pop.classList.remove('show'); $('#me').setAttribute('aria-expanded', 'false'); }
  function togglePop() {
    const open = !pop.classList.contains('show');
    if (open) {
      const r = $('#me').getBoundingClientRect(), sb = sidebar.getBoundingClientRect();
      pop.style.left = (sb.right + 12) + 'px';
      pop.style.top = Math.max(12, Math.min(innerHeight - 210, r.bottom - 196)) + 'px';
      hideTip();
    }
    pop.classList.toggle('show', open); $('#me').setAttribute('aria-expanded', String(open));
  }
  function openLogoutModal() {
    closePop();
    logoutModal.classList.add('show');
    logoutModal.setAttribute('aria-hidden', 'false');
    $('#cancelLogoutBtn').focus();
  }
  function closeLogoutModal() {
    logoutModal.classList.remove('show');
    logoutModal.setAttribute('aria-hidden', 'true');
  }

  /* ---------- fullscreen toggle ---------- */
  function syncFullscreenUI() {
    const active = Boolean(document.fullscreenElement);
    const btn = $('#fullscreenBtn');
    const lbl = $('#fullscreenLabel');
    const ico = $('#fullscreenIcon');
    if (!btn || !lbl || !ico) return;
    btn.setAttribute('aria-pressed', String(active));
    lbl.textContent = active ? 'Exit full screen' : 'Full screen';
    ico.innerHTML = active
      ? '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>'
      : '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>';
  }
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        notify('เปิดโหมดเต็มหน้าจอแล้ว');
      } else {
        await document.exitFullscreen();
        notify('ออกจากโหมดเต็มหน้าจอแล้ว');
      }
    } catch {
      notify('เบราว์เซอร์ไม่รองรับหรือไม่อนุญาต Full screen');
    }
  }
  document.addEventListener('fullscreenchange', () => {
    syncFullscreenUI();
    render3DDonut();
    if (barChart) barChart.resize();
    kick(400);
  });

  /* ---------- rail ---------- */
  const RAIL = {
    Home:             [['plus','Create'], ['refresh','Refresh'], ['share','Share']],
    คลังอุปกรณ์:      [['plus','เบิก-ยืม-คืน'], ['upload','เพิ่มอุปกรณ์ในคลัง'], ['filter','อุปกรณ์คงเหลือ']],
    ระบบส่งซ่อม:       [['plus','สร้างใบส่งซ่อม'], ['upload','Import'], ['filter','Filter']],
    ทรัพย์สินถือครอง: [['plus','สร้างใบถือครองทรัพย์สิน'], ['bars','Insights'], ['download','Export']],
    รื้อถอนอุปกรณ์:   [['plus','สร้างใบรื้อถอนอุปกรณ์'], ['bars','ประวัติการรื้อถอน'], ['download','Export']],
    การบำรุงรักษา:    [['plus','บันทึกการบำรุงรักษา'], ['bars','Insights'], ['download','Export']],
    Report:           [['plus','Create'], ['download','Export'], ['print','Print']]
  };
  function renderRail(page) {
    const box = $('#railBtns');
    const items = RAIL[page] || RAIL.Home;
    let h = `<button class="rbtn primary in" style="--i:0" data-act="New folder" aria-label="New folder" title="New folder">${svg('folderPlus')}</button><i class="rdiv"></i>`;
    items.forEach(([ic, label], i) => { h += `<button class="rbtn in" style="--i:${i + 1}" data-act="${label}" aria-label="${label}" title="${label}">${svg(ic)}</button>`; });
    box.innerHTML = h;
    $('#railLabel').textContent = page.toUpperCase();
  }

  function renderView(title, sub, isHome = false) {
    $('#contentTitle').textContent = title;
    if (sub) $('#contentSub').textContent = sub;
    const homeView = $('#homeView');
    const otherView = $('#otherView');
    if (isHome) {
      homeView.style.display = 'flex';
      otherView.style.display = 'none';
      render3DDonut();
      initHomeBarChart();
    } else {
      homeView.style.display = 'none';
      otherView.style.display = 'flex';
      $('#otherViewTitle').textContent = title;
    }
  }

  /* ---------- actions ---------- */
  let morphT;
  function setExpanded(on, focusSearch = false) {
    if (on === !isCollapsed()) { if (on && focusSearch) sinput.focus(); return; }
    sidebar.classList.add('morph');
    sidebar.classList.toggle('expanded', on); sidebar.classList.toggle('collapsed', !on);
    dock.forEach(d => { d.s = d.t = 1; d.el.style.setProperty('--s', 1); });
    hideTip(); closePop(); if (!on) sinput.blur();
    clearTimeout(morphT); morphT = setTimeout(() => sidebar.classList.remove('morph'), 1000);
    if (on && focusSearch) setTimeout(() => sinput.focus(), 520);
    kick(1500);
  }
  function setActive(el) {
    const prev = lastBand;
    $$('.nav').forEach(n => { const on = n === el; n.classList.toggle('on', on); on ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'); });
    const m = measureBand();
    if (prev && m) { off.t = prev.t - m.top; off.h = prev.h - m.h; }
    kick(1400);
  }
  function closeOtherSubmenus(exceptBtnId) {
    const groups = [
      ['#inventoryBtn', '#inventorySub'],
      ['#repairBtn', '#repairSub'],
      ['#holderBtn', '#holderSub'],
      ['#dismantleBtn', '#dismantleSub'],
      ['#maintenanceBtn', '#maintenanceSub']
    ];
    groups.forEach(([bId, sId]) => {
      if (bId !== exceptBtnId) {
        $(sId)?.classList.remove('show');
        $(bId)?.classList.remove('open');
        $(bId)?.setAttribute('aria-expanded', 'false');
      }
    });
  }
  function toggleSubmenu(btnId, subId) {
    const sub = $(subId), btn = $(btnId);
    if (!sub || !btn) return false;
    if (isCollapsed()) {
      setExpanded(true);
      setTimeout(() => {
        sub.classList.add('show');
        btn.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        kick(1000);
      }, 180);
      return true;
    }
    const open = !sub.classList.contains('show');
    sub.classList.toggle('show', open);
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    return open;
  }
  function activate(btn) {
    const page = btn.dataset.page;
    setActive(btn); renderRail(page);
    renderView(page, page === 'Home' ? 'ภาพรวมระบบและสถานะการทำงานล่าสุด' : `กำลังแสดงหน้า ${page}`, page === 'Home');

    const subMap = {
      inventoryBtn: '#inventorySub',
      repairBtn: '#repairSub',
      holderBtn: '#holderSub',
      dismantleBtn: '#dismantleSub',
      maintenanceBtn: '#maintenanceSub'
    };

    if (subMap[btn.id]) {
      closeOtherSubmenus('#' + btn.id);
      toggleSubmenu('#' + btn.id, subMap[btn.id]);
    } else {
      closeOtherSubmenus(null);
    }
    kick(900); notify(`${page} selected`);
  }
  function selectProject(btn) {
    selectedProject = btn.dataset.project;
    $$('.proj').forEach(p => p.classList.toggle('on', p === btn));
    notify(`${selectedProject} selected`);
  }
  function filterProjects() {
    const q = sinput.value.trim().toLowerCase(); let vis = 0;
    $$('.proj').forEach(p => { const m = p.dataset.project.toLowerCase().includes(q); p.style.display = m ? '' : 'none'; if (m) vis++; });
    empty.style.display = vis || isCollapsed() ? 'none' : 'block';
  }

  /* ---------- login, reset request & new password events ---------- */
  $('#togglePassBtn')?.addEventListener('click', () => {
    const passInput = $('#loginPass');
    if (!passInput) return;
    passInput.type = passInput.type === 'password' ? 'text' : 'password';
  });

  $('#openResetViewBtn')?.addEventListener('click', () => {
    switchAuthMode('reset');
  });

  $('#backToLoginBtn')?.addEventListener('click', () => {
    switchAuthMode('login');
  });

  $('#loginForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    setLoginError('');

    const emailVal = $('#loginUser')?.value || '';
    const passVal = $('#loginPass')?.value || '';
    const submitBtn = e.currentTarget.querySelector('button[type="submit"]');

    try {
      if (submitBtn) submitBtn.disabled = true;
      await signInEmployee(emailVal, passVal);
    } catch (err) {
      setLoginError(err.message || 'ไม่สามารถเข้าสู่ระบบได้');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  $('#resetRequestForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    setResetRequestMessage('', '');

    const emailVal = $('#resetEmail')?.value || '';
    const submitBtn = $('#sendResetLinkBtn');

    try {
      if (submitBtn) submitBtn.disabled = true;
      await requestPasswordResetLink(emailVal);
      setResetRequestMessage('', 'ส่งลิงก์รีเซ็ตรหัสผ่านเรียบร้อยแล้ว กรุณาตรวจสอบกล่องจดหมายหรือโฟลเดอร์ Spam');
      notify('ส่งลิงก์รีเซ็ตรหัสผ่านแล้ว');
    } catch (err) {
      setResetRequestMessage(err.message || 'ส่งลิงก์รีเซ็ตรหัสผ่านไม่สำเร็จ', '');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  $('#newPasswordForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    setNewPasswordError('');

    const p1 = $('#newPassInput')?.value || '';
    const p2 = $('#confirmPassInput')?.value || '';
    const submitBtn = $('#saveNewPassBtn');

    try {
      if (submitBtn) submitBtn.disabled = true;
      await updateRecoveredPassword(p1, p2);
    } catch (err) {
      setNewPasswordError(err.message || 'ไม่สามารถบันทึกรหัสผ่านใหม่ได้');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  $('#cancelNewPassBtn')?.addEventListener('click', async () => {
    closeNewPasswordModal();
    clearUrlHash();
    if (authState.isRecoveryFlow) {
      await signOutEmployee();
    }
  });

  newPasswordModal?.addEventListener('click', async e => {
    if (e.target === newPasswordModal) {
      closeNewPasswordModal();
      clearUrlHash();
      if (authState.isRecoveryFlow) {
        await signOutEmployee();
      }
    }
  });

  /* ---------- dashboard events ---------- */
  $('#fullscreenBtn').addEventListener('click', toggleFullscreen);
  $('#logoutTopBtn').addEventListener('click', openLogoutModal);
  $('#logo').addEventListener('click', () => { if (isCollapsed()) setExpanded(true); });
  $('#collapse').addEventListener('click', () => setExpanded(false));
  $('#toggleSidebarBtn').addEventListener('click', () => setExpanded(isCollapsed()));
  $('#search').addEventListener('click', e => { if (isCollapsed()) setExpanded(true, true); else sinput.focus(); });
  sinput.addEventListener('input', filterProjects);

  $('#csBackHomeBtn').addEventListener('click', () => {
    const homeBtn = $('.nav[data-page="Home"]');
    if (homeBtn) activate(homeBtn);
  });

  $('#navs').addEventListener('click', e => {
    const sub = e.target.closest('[data-sub]');
    if (sub) {
      renderView(sub.dataset.sub, `เมนูย่อย: ${sub.dataset.sub}`, false);
      notify(`${sub.dataset.sub} opened`);
      return;
    }
    const b = e.target.closest('.nav'); if (b) activate(b);
  });
  plist.addEventListener('click', e => { const b = e.target.closest('.proj'); if (b) selectProject(b); });
  $('#addProject').addEventListener('click', () => {
    if (projects.length >= 5) { notify('Project limit reached'); return; }
    const name = (window.prompt('Enter a project name:') || '').trim().slice(0, 34);
    if (!name) return;
    projects.push({ n: name, c: palette[projects.length % palette.length], k: 0 });
    sinput.value = ''; selectedProject = name; renderProjects(); notify(`${name} added`);
    kick(600);
  });
  $('#railBtns').addEventListener('click', e => { const b = e.target.closest('.rbtn'); if (b) notify(`${b.dataset.act} quick action`); });
  $('#pro')?.addEventListener('click', () => {
    refreshStorageUsage(isCollapsed());
  });
  $('#me').addEventListener('click', e => { e.stopPropagation(); togglePop(); });
  pop.addEventListener('click', e => {
    const b = e.target.closest('[data-pop]');
    if (!b) return;
    if (b.dataset.pop === 'Sign out') {
      openLogoutModal();
      return;
    }
    notify(`${b.dataset.pop} (demo)`);
    closePop();
  });
  $('#cancelLogoutBtn').addEventListener('click', closeLogoutModal);
  $('#confirmLogoutBtn').addEventListener('click', async () => {
    closeLogoutModal();
    await signOutEmployee();
  });
  logoutModal.addEventListener('click', e => {
    if (e.target === logoutModal) closeLogoutModal();
  });
  document.addEventListener('click', e => { if (!e.target.closest('#me') && !e.target.closest('#pop')) closePop(); });

  sidebar.addEventListener('pointermove', e => {
    ptr.y = e.clientY; ptr.in = true;
    const d = e.target.closest('.dock'), f = d && $('.face', d);
    if (f) { const r = f.getBoundingClientRect(); f.style.setProperty('--mx', (e.clientX - r.left) + 'px'); f.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    kick(350);
  });
  sidebar.addEventListener('pointerleave', () => { ptr.in = false; hideTip(); kick(700); });
  sidebar.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-tip]');
    if (t && isCollapsed() && !pop.classList.contains('show')) showTip(t); else if (!t) hideTip();
  });

  document.addEventListener('keydown', e => {
    const mod = e.metaKey || e.ctrlKey, k = (e.key || '').toLowerCase();
    if (mod && k === 'b') { e.preventDefault(); setExpanded(isCollapsed()); }
    else if (mod && k === 'k') { e.preventDefault(); setExpanded(true, true); }
    else if (e.key === 'Escape') {
      if (newPasswordModal?.classList.contains('show')) closeNewPasswordModal();
      else if (logoutModal.classList.contains('show')) closeLogoutModal();
      else if (pop.classList.contains('show')) closePop();
      else if (document.activeElement === sinput && sinput.value) { sinput.value = ''; filterProjects(); }
      else if (!isCollapsed()) setExpanded(false);
    }
  });

  addEventListener('resize', () => {
    render3DDonut();
    if (barChart) barChart.resize();
    kick(400);
  });

  /* ---------- init & session restore ---------- */
  async function restoreSessionOnLoad() {
    const recoveryFromUrl = hasRecoveryTokenInUrl();
    if (recoveryFromUrl) {
      authState.isRecoveryFlow = true;
      openNewPasswordModal();
    }

    if (!supabaseClient) {
      exitToLoginScreen(false);
      return;
    }

    const { data, error } = await supabaseClient.auth.getSession();
    if (error || !data?.session) {
      exitToLoginScreen(false);
      return;
    }

    authState.session = data.session;
    if (authState.isRecoveryFlow) {
      openNewPasswordModal();
      return;
    }

    try {
      const employee = await fetchAndLinkEmployeeProfile();
      enterAppShell(employee, false);
    } catch (err) {
      console.error('Session profile restore error:', err);
      await supabaseClient.auth.signOut();
      exitToLoginScreen(false);
    }
  }

  supabaseClient?.auth.onAuthStateChange(async (event, session) => {
    authState.session = session;

    if (event === 'PASSWORD_RECOVERY') {
      authState.isRecoveryFlow = true;
      openNewPasswordModal();
      return;
    }

    if (authState.isTransitioning) return;

    if (event === 'SIGNED_OUT' || !session) {
      exitToLoginScreen(false);
      return;
    }

    if (authState.isRecoveryFlow) return;

    if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && !authState.employee) {
      try {
        const employee = await fetchAndLinkEmployeeProfile();
        enterAppShell(employee, false);
      } catch (err) {
        console.error(err);
      }
    }
  });

  renderProjects(); renderRail('Home'); render3DDonut();
  const init = () => { buildDock(); kick(800); };
  init();
  restoreSessionOnLoad();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => kick(500));
  addEventListener('load', init);
})();
