(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Supabase Auth Config & State (V.8) ---------- */
  const SUPABASE_URL = 'https://fsxyvpcamnskexkrflpi.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZzeHl2cGNhbW5za2V4a3JmbHBpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjA2MTAsImV4cCI6MjExMTc5NjYxMH0.gLqkBY4C1WmhszzhZTUvOU6hXK5tx4b4vhml2Pw0XaM';
  const RECOVERY_REDIRECT_URL = 'https://networkis-ais.github.io/TRSystem/';

  const STORAGE_QUOTA_GB = 1.0;
  const STORAGE_QUOTA_BYTES = STORAGE_QUOTA_GB * 1024 * 1024 * 1024;
  const STORAGE_RING_CIRCUMFERENCE = 2 * Math.PI * 19;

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
    isRecoveryFlow: false,
    shellInitialized: false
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
    database:'<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13"/><path d="M4.5 12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8"/>',
    chevD:'<path d="m6 9.5 6 6 6-6"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    folderPlus:'<path d="M3.6 8.2a2.6 2.6 0 0 1 2.6-2.6h3.4l2 2.2h6.2a2.6 2.6 0 0 1 2.6 2.6v7.4a2.6 2.6 0 0 1-2.6 2.6H6.2a2.6 2.6 0 0 1-2.6-2.6z"/><path d="M12 11.2v5M9.5 13.7h5"/>',
    refresh:'<path d="M20 11.5a8 8 0 0 0-14-4.6L4 9"/><path d="M4 4.5V9h4.5"/><path d="M4 12.5a8 8 0 0 0 14 4.6l2-2.1"/><path d="M20 19.5V15h-4.5"/>',
    share:'<circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="m8.3 10.8 7.4-4.1M8.3 13.2l7.4 4.1"/>',
    upload:'<path d="M12 16V4.5M7.5 9 12 4.5 16.5 9"/><path d="M4.5 15.5v2.2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.2"/>',
    download:'<path d="M12 4.5V16M7.5 11.5 12 16l4.5-4.5"/><path d="M4.5 15.5v2.2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.2"/>',
    filter:'<path d="M4 6h16M7 12h10M10.5 18h3"/>',
    print:'<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>',
    bars:'<path d="M5 20V10M12 20V4M19 20v-7"/>'
  };
  const svg = n => `<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;
  const fillIcons = (root = document) => {
    $$('[data-i]', root).forEach(el => { if (!el.firstChild) el.innerHTML = svg(el.dataset.i); });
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

      return { ...item, idx, a0, a1, isRightSide, startPt, elbowPt, endPt };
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
    if (barChart) {
      barChart.resize();
      return;
    }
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
  const W_COL = 100, W_EXP = 350, RAIL_R = 6, OVERLAP = 16, BORDER = 1;
  const isCollapsed = () => sidebar.classList.contains('collapsed');

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function switchAuthMode(mode = 'login') {
    const isReset = mode === 'reset';
    const titleEl = $('#authCardTitle');
    const subEl = $('#authCardSub');
    const loginForm = $('#loginForm');
    const resetForm = $('#resetRequestForm');

    setLoginError('');
    setResetRequestMessage('');

    if (titleEl) {
      titleEl.textContent = isReset ? 'ส่งลิงก์รีเซ็ตรหัสผ่าน' : 'เข้าสู่ระบบ BBFNM Portal V.8';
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

  function evaluatePasswordPolicy(pw = '') {
    const val = String(pw || '');
    const hasUpper = /[A-Z]/.test(val);
    const hasLower = /[a-z]/.test(val);
    const caseOk = hasUpper && hasLower;

    const digitsOnly = val.replace(/\D/g, '');
    const hasDigit = digitsOnly.length > 0;
    const digitCounts = {};
    for (const ch of digitsOnly) {
      digitCounts[ch] = (digitCounts[ch] || 0) + 1;
      if (digitCounts[ch] > 2) break;
    }
    const noExcessRepeatDigit = Object.values(digitCounts).every(cnt => cnt <= 2);

    let hasSequentialDigit = false;
    for (let i = 0; i <= val.length - 3; i++) {
      const s3 = val.slice(i, i + 3);
      if (/^\d{3}$/.test(s3)) {
        const d0 = Number(s3[0]);
        const d1 = Number(s3[1]);
        const d2 = Number(s3[2]);
        if ((d1 - d0 === 1 && d2 - d1 === 1) || (d0 - d1 === 1 && d1 - d2 === 1)) {
          hasSequentialDigit = true;
          break;
        }
      }
    }
    const digitOk = hasDigit && noExcessRepeatDigit && !hasSequentialDigit;

    const specialOk = /[^A-Za-z0-9\s]/.test(val);
    const lengthOk = val.length >= 8;

    return {
      case: caseOk,
      digit: digitOk,
      special: specialOk,
      length: lengthOk,
      allValid: caseOk && digitOk && specialOk && lengthOk
    };
  }

  function syncPasswordPolicyUI() {
    const pw = $('#newPassInput')?.value || '';
    const res = evaluatePasswordPolicy(pw);
    $$('#passPolicyList .pass-policy-item').forEach(item => {
      const key = item.dataset.policy;
      item.classList.toggle('is-valid', Boolean(res[key]));
    });
    const saveBtn = $('#saveNewPassBtn');
    if (saveBtn) {
      saveBtn.disabled = !res.allValid;
    }
    return res;
  }

  function openNewPasswordModal() {
    authState.isRecoveryFlow = true;
    setNewPasswordError('');
    const p1 = $('#newPassInput');
    const p2 = $('#confirmPassInput');
    if (p1) p1.value = '';
    if (p2) p2.value = '';
    syncPasswordPolicyUI();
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

  async function refreshStorageUsage(showToastOnClick = false) {
    if (!supabaseClient) return;

    const { data, error } = await supabaseClient.rpc('get_storage_usage');
    if (error || !data) {
      console.warn('get_storage_usage error:', error);
      if (showToastOnClick) notify('ไม่สามารถตรวจสอบพื้นที่จัดเก็บได้ในขณะนี้');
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
    if (!authState.shellInitialized) {
      buildDock();
      authState.shellInitialized = true;
    }
    kick(1000);
    if (showToast) {
      notify(`เข้าสู่ระบบ V.8 สำเร็จ (${employee.fullname_th || employee.email})`);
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
    const policy = syncPasswordPolicyUI();
    if (!policy.allValid) {
      throw new Error('กรุณาตั้งรหัสผ่านให้ครบทั้ง 4 เงื่อนไข');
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
      el, b: parseFloat(getComputedStyle(el).getPropertyValue('--b')) || 40, s: 1, t: 1,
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
  function closePop() {
    pop.classList.remove('show');
    $('#me')?.setAttribute('aria-expanded', 'false');
    $('#meDotsBtn')?.setAttribute('aria-expanded', 'false');
  }
  function togglePop(anchorEl) {
    const open = !pop.classList.contains('show');
    if (open) {
      const target = anchorEl || $('#meDotsBtn') || $('#me');
      const r = target.getBoundingClientRect();
      const sb = sidebar.getBoundingClientRect();
      pop.style.left = (sb.right + 12) + 'px';
      pop.style.top = Math.max(12, Math.min(innerHeight - 210, r.bottom - 196)) + 'px';
      hideTip();
    }
    pop.classList.toggle('show', open);
    $('#me')?.setAttribute('aria-expanded', String(open));
    $('#meDotsBtn')?.setAttribute('aria-expanded', String(open));
  }
  function openLogoutModal() {
    closePop();
    logoutModal.classList.add('show');
    logoutModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => $('#cancelLogoutBtn')?.focus(), 40);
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
    หน้าหลัก:         [['plus','Create'], ['refresh','Refresh'], ['share','Share']],
    คลังอุปกรณ์:      [['plus','เบิก-ยืม-คืน'], ['upload','เพิ่มอุปกรณ์ในคลัง'], ['filter','อุปกรณ์คงเหลือ']],
    ระบบส่งซ่อม:       [['plus','สร้างใบส่งซ่อม'], ['upload','Import'], ['filter','Filter']],
    ทรัพย์สินถือครอง: [['plus','สร้างใบถือครองทรัพย์สิน'], ['bars','Insights'], ['download','Export']],
    รื้อถอนอุปกรณ์:   [['plus','สร้างใบรื้อถอนอุปกรณ์'], ['bars','ประวัติการรื้อถอน'], ['download','Export']],
    การบำรุงรักษา:    [['plus','บันทึกการบำรุงรักษา'], ['bars','Insights'], ['download','Export']],
    รายงาน:           [['plus','Create'], ['download','Export'], ['print','Print']],
    จัดการข้อมูล:      [['plus','เพิ่มข้อมูล'], ['upload','Import'], ['download','Export']]
  };
  function renderRail(page) {
    const box = $('#railBtns');
    const items = RAIL[page] || RAIL['หน้าหลัก'];
    let h = `<button class="rbtn primary in" style="--i:0" data-act="New folder" aria-label="New folder" title="New folder">${svg('folderPlus')}</button><i class="rdiv"></i>`;
    items.forEach(([ic, label], i) => { h += `<button class="rbtn in" style="--i:${i + 1}" data-act="${label}" aria-label="${label}" title="${label}">${svg(ic)}</button>`; });
    box.innerHTML = h;
    $('#railLabel').textContent = page.toUpperCase();
  }

  /* ---------- Inventory Module (Supabase Live · article_id) ---------- */
  const INV_PAGES = ['คลังอุปกรณ์', 'เบิก-ยืม-คืน', 'ประวัติเบิก-ยืม-คืน', 'เพิ่มอุปกรณ์ในคลัง', 'อุปกรณ์คงเหลือ'];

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
    txEmpQuery: '',
    editingArticleId: null
  };

  function setInventoryBanner(message, isError = false) {
    const banner = $('#invStatusBanner');
    if (!banner) return;
    banner.textContent = message;
    banner.style.color = isError ? '#fecaca' : '';
    banner.style.borderColor = isError ? 'rgba(248,113,113,.45)' : '';
    banner.style.background = isError ? 'rgba(127,29,29,.25)' : '';
  }

  async function loadEmployeeDirectoryForTx() {
    if (!supabaseClient) return;
    const { data, error } = await supabaseClient
      .from('employees')
      .select('emp_id, fullname_th, fullname_en, section, team, location_name, is_active')
      .order('emp_id', { ascending: true });

    if (!error && Array.isArray(data)) {
      invState.directoryEmployees = data;
    } else if (Array.isArray(empState.rows) && empState.rows.length) {
      invState.directoryEmployees = empState.rows;
    }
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

      setInventoryBanner(
        `เชื่อมต่อ Supabase สำเร็จ (article_id) · อุปกรณ์ ${invState.items.length} รายการ · ประวัติ ${invState.txList.length} รายการ`,
        false
      );
      syncInventoryUI();
      if (showToast) notify('รีเฟรชข้อมูลคลังอุปกรณ์จาก Supabase แล้ว');
    } catch (err) {
      console.error('loadInventoryData error:', err);
      invState.items = [];
      invState.txList = [];
      invState.dbError = `เชื่อมต่อตารางคลังใน Supabase ไม่สำเร็จ: ${err?.message || 'ตรวจสอบตาราง inventory_items / inventory_transactions และ RLS'}`;
      setInventoryBanner(invState.dbError, true);
      syncInventoryUI();
      if (showToast) notify('โหลดข้อมูลคลังจาก Supabase ไม่สำเร็จ');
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
      const active = btn.dataset.invTab === targetTab;
      btn.className = active ? 'emp-btn-primary' : 'emp-btn-ghost';
    });

    const secStock = $('#invTabStock');
    const secTx = $('#invTabTxForm');
    const secHist = $('#invTabHistory');
    const secAdd = $('#invTabAddItem');

    if (secStock) secStock.style.display = targetTab === 'อุปกรณ์คงเหลือ' ? 'flex' : 'none';
    if (secTx) secTx.style.display = targetTab === 'เบิก-ยืม-คืน' ? 'flex' : 'none';
    if (secHist) secHist.style.display = targetTab === 'ประวัติเบิก-ยืม-คืน' ? 'flex' : 'none';
    if (secAdd) secAdd.style.display = targetTab === 'เพิ่มอุปกรณ์ในคลัง' ? 'flex' : 'none';

    if (targetTab === 'เบิก-ยืม-คืน') {
      if (!invState.directoryEmployees.length) {
        loadEmployeeDirectoryForTx().then(() => renderTxEmployeeSearchResults());
      } else {
        renderTxEmployeeSearchResults();
      }
      renderFilteredInventorySelect();
      $('#invTxItemSearch')?.focus();
    } else if (targetTab === 'ประวัติเบิก-ยืม-คืน') {
      renderInventoryHistoryTable();
    } else if (targetTab === 'อุปกรณ์คงเหลือ') {
      renderInventoryTable();
    }
  }

  function syncInventoryUI() {
    const badge = $('#invDataSourceBadge');
    if (badge) {
      badge.textContent = invState.dbError ? 'Supabase Error' : 'Supabase Live';
    }

    const catSel = $('#invCategoryFilter');
    if (catSel) {
      const prev = invState.category;
      const cats = [...new Set(invState.items.map(i => i.category).filter(Boolean))].sort();
      catSel.innerHTML = '<option value="">ทุกหมวดหมู่</option>' +
        cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      catSel.value = cats.includes(prev) ? prev : '';
    }

    const totalItems = invState.items.length;
    const totalQty = invState.items.reduce((sum, i) => sum + Number(i.qty || 0), 0);
    const lowCount = invState.items.filter(i => Number(i.qty || 0) <= Number(i.min_qty || 0)).length;
    const borrowingCount = invState.txList.filter(t => t.tx_type === 'borrow' && t.status === 'borrowing').length;

    if ($('#invKpiTotal')) $('#invKpiTotal').textContent = String(totalItems);
    if ($('#invKpiAvailQty')) $('#invKpiAvailQty').textContent = String(totalQty);
    if ($('#invKpiLow')) $('#invKpiLow').textContent = String(lowCount);
    if ($('#invKpiBorrowed')) $('#invKpiBorrowed').textContent = String(borrowingCount);

    $$('[data-inv-kpi]').forEach(c => {
      c.classList.toggle('is-active', c.dataset.invKpi === invState.kpiFilter);
    });

    renderFilteredInventorySelect();
    renderInventoryTable();
    renderInventoryHistoryTable();
  }

  /* --- ค้นหาอุปกรณ์ในฟอร์ม เบิก-ยืม-คืน --- */
  function renderFilteredInventorySelect(preferredArticleId = '') {
    const sel = $('#invTxItemSelect');
    if (!sel) return;

    const currentSelection = preferredArticleId || sel.value;
    const q = (invState.txItemQuery || '').trim().toLowerCase();

    const matches = invState.items.filter(item => {
      if (!q) return true;
      const hay = [
        item.article_id,
        item.item_name,
        item.category,
        item.serial_no,
        item.location
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });

    if (!matches.length) {
      sel.innerHTML = '<option value="" disabled>-- ไม่พบอุปกรณ์ที่ตรงกับคำค้นหา --</option>';
      updateTxStockHint('');
      return;
    }

    sel.innerHTML = matches.map(item => {
      const qty = Number(item.qty || 0);
      const unit = item.unit || 'ชิ้น';
      return `<option value="${escapeHtml(item.article_id)}">[${escapeHtml(item.article_id)}] ${escapeHtml(item.item_name)} · คงเหลือ ${qty} ${escapeHtml(unit)}</option>`;
    }).join('');

    const hasPrev = matches.some(m => String(m.article_id) === String(currentSelection));
    sel.value = hasPrev ? currentSelection : matches[0].article_id;
    updateTxStockHint(sel.value);
  }

  function updateTxStockHint(articleId) {
    const hint = $('#invTxStockHint');
    if (!hint) return;
    if (!articleId) {
      hint.textContent = 'ยังไม่ได้เลือกรายการอุปกรณ์';
      return;
    }
    const item = invState.items.find(i => String(i.article_id) === String(articleId));
    if (!item) {
      hint.textContent = 'ไม่พบข้อมูลอุปกรณ์';
      return;
    }
    hint.textContent = `เลือกแล้ว: [${item.article_id}] ${item.item_name} — คงเหลือ ${Number(item.qty || 0)} ${item.unit || 'ชิ้น'} (จุดสั่งซื้อขั้นต่ำ ${Number(item.min_qty || 0)})`;
  }

  /* --- ค้นหาพนักงานจาก emp_id หรือ fullname_th --- */
  function renderTxEmployeeSearchResults() {
    const box = $('#invTxEmpResults');
    if (!box) return;

    const q = (invState.txEmpQuery || '').trim().toLowerCase();
    if (!q) {
      box.innerHTML = '';
      box.style.display = 'none';
      return;
    }

    const matches = invState.directoryEmployees.filter(emp => {
      const empId = String(emp.emp_id || '').toLowerCase();
      const nameTh = String(emp.fullname_th || '').toLowerCase();
      const nameEn = String(emp.fullname_en || '').toLowerCase();
      return empId.includes(q) || nameTh.includes(q) || nameEn.includes(q);
    }).slice(0, 8);

    if (!matches.length) {
      box.innerHTML = '<div class="emp-search-empty">ไม่พบพนักงานที่ตรงกับ emp_id หรือชื่อ-นามสกุล</div>';
      box.style.display = 'block';
      return;
    }

    box.innerHTML = matches.map(emp => `
      <button type="button" class="emp-search-option" data-pick-emp-id="${escapeHtml(emp.emp_id)}" data-pick-emp-name="${escapeHtml(emp.fullname_th || '')}">
        <strong>${escapeHtml(emp.emp_id || '-')}</strong>
        <span>${escapeHtml(emp.fullname_th || '-')}</span>
        <small>${escapeHtml(emp.section || '')}${emp.team ? ` · ${escapeHtml(emp.team)}` : ''}</small>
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
      const qty = Number(item.qty || 0);
      const minQty = Number(item.min_qty || 0);

      if (invState.kpiFilter === 'available' && qty <= 0) return false;
      if (invState.kpiFilter === 'low' && qty > minQty) return false;
      if (invState.kpiFilter === 'borrowed') {
        const isBorrowed = invState.txList.some(t => String(t.article_id) === String(item.article_id) && t.status === 'borrowing');
        if (!isBorrowed) return false;
      }

      if (invState.stockStatus === 'normal' && qty <= minQty) return false;
      if (invState.stockStatus === 'low' && (qty === 0 || qty > minQty)) return false;
      if (invState.stockStatus === 'out' && qty > 0) return false;

      if (invState.category && item.category !== invState.category) return false;

      if (!q) return true;
      const hay = [item.article_id, item.item_name, item.category, item.serial_no, item.location]
        .filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="emp-empty-cell">ไม่พบรายการอุปกรณ์ในตาราง inventory_items</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(item => {
      const qty = Number(item.qty || 0);
      const minQty = Number(item.min_qty || 0);
      let statusHtml = '<span class="emp-status-pill is-active">พร้อมใช้งาน</span>';
      if (qty === 0) {
        statusHtml = '<span class="emp-role-pill is-admin">หมดคลัง</span>';
      } else if (qty <= minQty) {
        statusHtml = '<span class="emp-status-pill is-inactive" style="border-color:rgba(241,185,74,.5);color:#fde68a;">สต็อกต่ำ</span>';
      }

      return `
        <tr>
          <td><span class="emp-code-badge">${escapeHtml(item.article_id)}</span></td>
          <td>
            <div class="emp-name-th">${escapeHtml(item.item_name)}</div>
            <div class="emp-name-en">S/N: ${escapeHtml(item.serial_no || '-')}</div>
          </td>
          <td>${escapeHtml(item.category || '-')}</td>
          <td>${escapeHtml(item.location || '-')}</td>
          <td>
            <strong>${qty}</strong> <span class="emp-sub-txt">/ ขั้นต่ำ ${minQty} ${escapeHtml(item.unit || 'ชิ้น')}</span>
          </td>
          <td>${statusHtml}</td>
          <td class="td-actions">
            <button type="button" class="emp-row-btn edit" data-inv-quick-tx="${escapeHtml(item.article_id)}">เบิก/ยืม</button>
            <button type="button" class="emp-row-btn warn" data-inv-edit-item="${escapeHtml(item.article_id)}">แก้ไข</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderInventoryHistoryTable() {
    const tbody = $('#invHistTableBody');
    if (!tbody) return;

    if (invState.dbError) {
      tbody.innerHTML = `<tr><td colspan="8" class="emp-empty-cell">${escapeHtml(invState.dbError)}</td></tr>`;
      return;
    }

    const q = invState.histSearch.trim().toLowerCase();
    const filtered = invState.txList.filter(tx => {
      if (invState.histType !== 'all' && tx.tx_type !== invState.histType) return false;
      if (!q) return true;
      const hay = [tx.id, tx.article_id, tx.item_name, tx.emp_id, tx.person_name, tx.site_ref, tx.note]
        .filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">ไม่พบประวัติการเบิก-ยืม-คืนในตาราง inventory_transactions</td></tr>';
      return;
    }

    const typeMap = {
      withdraw: { label: 'เบิกใช้งาน', cls: 'is-staff' },
      borrow:   { label: 'ยืมใช้งาน', cls: 'is-employee' },
      return:   { label: 'รับคืนเข้าคลัง', cls: 'is-admin' },
      restock:  { label: 'เพิ่มสต็อก', cls: 'is-staff' }
    };

    tbody.innerHTML = filtered.map(tx => {
      const meta = typeMap[tx.tx_type] || { label: tx.tx_type, cls: 'is-staff' };
      const dateStr = tx.created_at
        ? new Date(tx.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
        : '-';
      const isBorrowing = tx.tx_type === 'borrow' && tx.status === 'borrowing';

      return `
        <tr>
          <td>${escapeHtml(dateStr)}</td>
          <td><span class="emp-role-pill ${meta.cls}">${escapeHtml(meta.label)}</span></td>
          <td>
            <div class="emp-name-th">${escapeHtml(tx.item_name || tx.article_id)}</div>
            <div class="emp-name-en">${escapeHtml(tx.article_id)}</div>
          </td>
          <td><strong>${Number(tx.qty || 0)}</strong></td>
          <td>
            <div class="emp-name-th">${escapeHtml(tx.person_name || '-')}</div>
            <div class="emp-name-en">${escapeHtml(tx.emp_id || '-')}</div>
          </td>
          <td>
            <div>${escapeHtml(tx.site_ref || '-')}</div>
            <div class="emp-sub-txt">${escapeHtml(tx.note || '')}${tx.due_date ? ` · กำหนดคืน ${escapeHtml(tx.due_date)}` : ''}</div>
          </td>
          <td>
            <span class="emp-status-pill ${isBorrowing ? 'is-inactive' : 'is-active'}">
              ${isBorrowing ? 'กำลังยืม' : 'เสร็จสิ้น'}
            </span>
          </td>
          <td class="td-actions">
            ${isBorrowing
              ? `<button type="button" class="emp-row-btn edit" data-inv-return-tx="${escapeHtml(tx.id)}">รับคืน</button>`
              : '<span class="emp-sub-txt">-</span>'}
          </td>
        </tr>
      `;
    }).join('');
  }

  function openEditInventoryItem(articleId) {
    const item = invState.items.find(i => String(i.article_id) === String(articleId));
    if (!item) return;
    invState.editingArticleId = item.article_id;

    $('#invItemFormTitle').textContent = `แก้ไขข้อมูลอุปกรณ์ (${item.article_id})`;
    $('#invItemFormSub').textContent = 'อัปเดตรายละเอียดหรือจำนวนคงเหลือในตาราง inventory_items';
    const codeInput = $('#invNewCode');
    codeInput.value = item.article_id;
    codeInput.disabled = true;

    $('#invNewCategory').value = item.category || 'Optical & SFP';
    $('#invNewName').value = item.item_name || '';
    $('#invNewSerial').value = item.serial_no || '';
    $('#invNewQty').value = Number(item.qty || 0);
    $('#invNewMinQty').value = Number(item.min_qty || 0);
    $('#invNewUnit').value = item.unit || 'ชิ้น';
    $('#invNewLocation').value = item.location || '';

    switchInventoryTab('เพิ่มอุปกรณ์ในคลัง');
  }

  function resetAddItemForm() {
    invState.editingArticleId = null;
    $('#invItemFormTitle').textContent = 'เพิ่มอุปกรณ์ใหม่เข้าคลัง';
    $('#invItemFormSub').textContent = 'บันทึกลงตาราง inventory_items บน Supabase';
    const codeInput = $('#invNewCode');
    if (codeInput) {
      codeInput.value = '';
      codeInput.disabled = false;
    }
    $('#invAddItemForm')?.reset();
    const err = $('#invAddItemError');
    if (err) { err.textContent = ''; err.classList.remove('show'); }
  }

  function renderView(title, sub, isHome = false) {
    $('#contentTitle').textContent = title;
    if (sub) $('#contentSub').textContent = sub;
    const homeView = $('#homeView');
    const invView = $('#inventoryView');
    const empView = $('#employeeView');
    const otherView = $('#otherView');

    const hideAll = () => {
      if (homeView) homeView.style.display = 'none';
      if (invView) invView.style.display = 'none';
      if (empView) empView.style.display = 'none';
      if (otherView) otherView.style.display = 'none';
    };

    hideAll();

    if (isHome) {
      if (homeView) homeView.style.display = 'flex';
      render3DDonut();
      initHomeBarChart();
    } else if (INV_PAGES.includes(title)) {
      if (invView) invView.style.display = 'flex';
      loadInventoryData(false);
      const targetTab = title === 'คลังอุปกรณ์' ? 'อุปกรณ์คงเหลือ' : title;
      switchInventoryTab(targetTab);
    } else if (title === 'ข้อมูลพนักงาน') {
      if (empView) empView.style.display = 'flex';
      updateEmployeePermissionUI();
      fetchEmployeesList(false);
    } else {
      if (otherView) otherView.style.display = 'flex';
      $('#otherViewTitle').textContent = title;
    }
  }

  let morphT;
  function setExpanded(on) {
    if (on === !isCollapsed()) return;
    sidebar.classList.add('morph');
    sidebar.classList.toggle('expanded', on); sidebar.classList.toggle('collapsed', !on);
    dock.forEach(d => { d.s = d.t = 1; d.el.style.setProperty('--s', 1); });
    hideTip(); closePop();
    clearTimeout(morphT); morphT = setTimeout(() => sidebar.classList.remove('morph'), 1000);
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
      ['#maintenanceBtn', '#maintenanceSub'],
      ['#dataMgmtBtn', '#dataMgmtSub']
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
    renderView(page, page === 'หน้าหลัก' ? 'ภาพรวมระบบและสถานะการทำงานล่าสุด · V.8' : `กำลังแสดงหน้า ${page} · V.8`, page === 'หน้าหลัก');

    const subMap = {
      inventoryBtn: '#inventorySub',
      repairBtn: '#repairSub',
      holderBtn: '#holderSub',
      dismantleBtn: '#dismantleSub',
      maintenanceBtn: '#maintenanceSub',
      dataMgmtBtn: '#dataMgmtSub'
    };

    if (subMap[btn.id]) {
      closeOtherSubmenus('#' + btn.id);
      toggleSubmenu('#' + btn.id, subMap[btn.id]);
    } else {
      closeOtherSubmenus(null);
    }
    kick(900); notify(`${page} selected`);
  }

  /* ---------- password visibility toggles (V.8) ---------- */
  $$('[data-target-pass]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.targetPass;
      const input = targetId ? $(`#${targetId}`) : null;
      if (!input) return;
      input.type = input.type === 'password' ? 'text' : 'password';
    });
  });

  $('#openResetViewBtn')?.addEventListener('click', () => switchAuthMode('reset'));
  $('#backToLoginBtn')?.addEventListener('click', () => switchAuthMode('login'));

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

  $('#newPassInput')?.addEventListener('input', () => {
    setNewPasswordError('');
    syncPasswordPolicyUI();
  });

  $('#confirmPassInput')?.addEventListener('input', () => {
    setNewPasswordError('');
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

/* ---------- Inventory Module (Supabase Schema Sync · article_id) ---------- */
  const INV_PAGES = ['คลังอุปกรณ์', 'เบิก-ยืม-คืน', 'ประวัติเบิก-ยืม-คืน', 'เพิ่มอุปกรณ์ในคลัง', 'อุปกรณ์คงเหลือ'];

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
    txEmpQuery: '',
    editingArticleId: null
  };

  function setInventoryBanner(message, isError = false) {
    const banner = $('#invStatusBanner');
    if (!banner) return;
    banner.textContent = message;
    banner.style.color = isError ? '#fecaca' : '';
    banner.style.borderColor = isError ? 'rgba(248,113,113,.45)' : '';
    banner.style.background = isError ? 'rgba(127,29,29,.25)' : '';
  }

  function getItemTitle(item) {
    return item?.article_desc || item?.short_name || item?.article_no || item?.article_id || '-';
  }

  function getShelfText(item) {
    const parts = [item?.shelf_id, item?.shelf_row].filter(Boolean);
    return parts.length ? parts.join(' / ') : '-';
  }

  function getBrandModelText(item) {
    const parts = [item?.brand, item?.model].filter(Boolean);
    return parts.length ? parts.join(' · ') : '-';
  }

  async function loadEmployeeDirectoryForTx() {
    if (!supabaseClient) return;
    const { data, error } = await supabaseClient
      .from('employees')
      .select('emp_id, fullname_th, fullname_en, section, team, location_name, is_active')
      .order('emp_id', { ascending: true });

    if (!error && Array.isArray(data)) {
      invState.directoryEmployees = data;
    } else if (Array.isArray(empState.rows) && empState.rows.length) {
      invState.directoryEmployees = empState.rows;
    }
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

      setInventoryBanner(
        `เชื่อมต่อ Supabase สำเร็จ · inventory_items ${invState.items.length} รายการ · inventory_transactions ${invState.txList.length} รายการ`,
        false
      );
      syncInventoryUI();
      if (showToast) notify('รีเฟรชข้อมูลคลังอุปกรณ์จาก Supabase แล้ว');
    } catch (err) {
      console.error('loadInventoryData error:', err);
      invState.items = [];
      invState.txList = [];
      invState.dbError = `เชื่อมต่อตารางคลังใน Supabase ไม่สำเร็จ: ${err?.message || 'ตรวจสอบตาราง inventory_items / inventory_transactions และ RLS'}`;
      setInventoryBanner(invState.dbError, true);
      syncInventoryUI();
      if (showToast) notify('โหลดข้อมูลคลังจาก Supabase ไม่สำเร็จ');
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
      const active = btn.dataset.invTab === targetTab;
      btn.className = active ? 'emp-btn-primary' : 'emp-btn-ghost';
    });

    const secStock = $('#invTabStock');
    const secTx = $('#invTabTxForm');
    const secHist = $('#invTabHistory');
    const secAdd = $('#invTabAddItem');

    if (secStock) secStock.style.display = targetTab === 'อุปกรณ์คงเหลือ' ? 'flex' : 'none';
    if (secTx) secTx.style.display = targetTab === 'เบิก-ยืม-คืน' ? 'flex' : 'none';
    if (secHist) secHist.style.display = targetTab === 'ประวัติเบิก-ยืม-คืน' ? 'flex' : 'none';
    if (secAdd) secAdd.style.display = targetTab === 'เพิ่มอุปกรณ์ในคลัง' ? 'flex' : 'none';

    if (targetTab === 'เบิก-ยืม-คืน') {
      if (!invState.directoryEmployees.length) {
        loadEmployeeDirectoryForTx().then(() => renderTxEmployeeSearchResults());
      } else {
        renderTxEmployeeSearchResults();
      }
      renderFilteredInventorySelect();
      $('#invTxItemSearch')?.focus();
    } else if (targetTab === 'ประวัติเบิก-ยืม-คืน') {
      renderInventoryHistoryTable();
    } else if (targetTab === 'อุปกรณ์คงเหลือ') {
      renderInventoryTable();
    }
  }

  function syncInventoryUI() {
    const badge = $('#invDataSourceBadge');
    if (badge) {
      badge.textContent = invState.dbError ? 'Supabase Error' : 'Supabase Live';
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
    const totalOnhand = invState.items.reduce((sum, i) => sum + Number(i.onhand || 0), 0);
    const lowCount = invState.items.filter(i => Number(i.onhand || 0) <= Number(i.min_stock || 0)).length;
    const borrowedTotal = invState.items.reduce((sum, i) => sum + Number(i.borrowed_out || 0), 0);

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
      const hay = [
        item.article_id,
        item.article_no,
        item.article_desc,
        item.short_name,
        item.group_name,
        item.brand,
        item.model,
        getShelfText(item)
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });

    if (!matches.length) {
      sel.innerHTML = '<option value="" disabled>-- ไม่พบอุปกรณ์ที่ตรงกับคำค้นหา --</option>';
      updateTxStockHint('');
      return;
    }

    sel.innerHTML = matches.map(item => {
      const onhand = Number(item.onhand || 0);
      const unit = item.unit || 'PC';
      return `<option value="${escapeHtml(item.article_id)}">[${escapeHtml(item.article_id)}] ${escapeHtml(getItemTitle(item))} · คงคลัง ${onhand} ${escapeHtml(unit)}</option>`;
    }).join('');

    const hasPrev = matches.some(m => String(m.article_id) === String(currentSelection));
    sel.value = hasPrev ? currentSelection : matches[0].article_id;
    updateTxStockHint(sel.value);
  }

  function updateTxStockHint(articleId) {
    const hint = $('#invTxStockHint');
    if (!hint) return;
    if (!articleId) {
      hint.textContent = 'ยังไม่ได้เลือกรายการอุปกรณ์';
      return;
    }
    const item = invState.items.find(i => String(i.article_id) === String(articleId));
    if (!item) {
      hint.textContent = 'ไม่พบข้อมูลอุปกรณ์';
      return;
    }
    hint.textContent = `เลือกแล้ว: [${item.article_id}] ${getItemTitle(item)} — คงคลัง (onhand) ${Number(item.onhand || 0)} ${item.unit || 'PC'} · ยืมค้าง ${Number(item.borrowed_out || 0)} · ส่งซ่อม ${Number(item.in_repair || 0)}`;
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

    const matches = invState.directoryEmployees.filter(emp => {
      const empId = String(emp.emp_id || '').toLowerCase();
      const nameTh = String(emp.fullname_th || '').toLowerCase();
      const nameEn = String(emp.fullname_en || '').toLowerCase();
      return empId.includes(q) || nameTh.includes(q) || nameEn.includes(q);
    }).slice(0, 8);

    if (!matches.length) {
      box.innerHTML = '<div class="emp-search-empty">ไม่พบพนักงานที่ตรงกับ emp_id หรือชื่อ-นามสกุล</div>';
      box.style.display = 'block';
      return;
    }

    box.innerHTML = matches.map(emp => `
      <button type="button" class="emp-search-option" data-pick-emp-id="${escapeHtml(emp.emp_id)}" data-pick-emp-name="${escapeHtml(emp.fullname_th || '')}">
        <strong>${escapeHtml(emp.emp_id || '-')}</strong>
        <span>${escapeHtml(emp.fullname_th || '-')}</span>
        <small>${escapeHtml(emp.section || '')}${emp.team ? ` · ${escapeHtml(emp.team)}` : ''}</small>
      </button>
    `).join('');
    box.style.display = 'flex';
  }

  /* ตารางคลังอุปกรณ์: แสดงเป็นข้อมูลล้วน ๆ ไม่มีคอลัมน์ปุ่มจัดการ */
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
      const hay = [
        item.article_id,
        item.article_no,
        item.article_desc,
        item.short_name,
        item.group_name,
        item.brand,
        item.model,
        item.type,
        getShelfText(item)
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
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
        statusHtml = '<span class="emp-role-pill is-admin">หมดคลัง</span>';
      } else if (onhand <= minStock) {
        statusHtml = '<span class="emp-status-pill is-inactive" style="border-color:rgba(241,185,74,.5);color:#fde68a;">สต็อกต่ำ</span>';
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

  /* ตารางประวัติธุรกรรม: แสดงเป็นข้อมูลล้วน ๆ ตรงตาม inventory_transactions */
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
      const hay = [
        tx.id,
        tx.article_id,
        refItem?.article_no,
        refItem?.article_desc,
        tx.tx_type,
        tx.employee_id,
        tx.ref_doc_no,
        tx.note
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="emp-empty-cell">ไม่พบประวัติในตาราง inventory_transactions</td></tr>';
      return;
    }

    const typeMeta = {
      WITHDRAW:   { label: 'เบิกออก (WITHDRAW)', cls: 'is-staff' },
      BORROW:     { label: 'ยืมออก (BORROW)', cls: 'is-employee' },
      RETURN:     { label: 'รับคืน (RETURN)', cls: 'is-active' },
      REPAIR_OUT: { label: 'ส่งซ่อม (REPAIR_OUT)', cls: 'is-admin' },
      REPAIR_IN:  { label: 'รับกลับจากซ่อม (REPAIR_IN)', cls: 'is-active' },
      DISPOSE:    { label: 'จำหน่ายออก (DISPOSE)', cls: 'is-admin' },
      ADJUST:     { label: 'ปรับยอด (ADJUST)', cls: 'is-staff' }
    };

    tbody.innerHTML = filtered.map(tx => {
      const code = String(tx.tx_type || '').toUpperCase();
      const meta = typeMeta[code] || { label: code || '-', cls: 'is-staff' };
      const refItem = itemMap.get(String(tx.article_id));
      const dateStr = tx.created_at
        ? new Date(tx.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
        : '-';

      return `
        <tr>
          <td>${escapeHtml(dateStr)}</td>
          <td><span class="emp-role-pill ${meta.cls}">${escapeHtml(meta.label)}</span></td>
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

  function resetAddItemForm() {
    invState.editingArticleId = null;
    if ($('#invItemFormTitle')) $('#invItemFormTitle').textContent = 'เพิ่มอุปกรณ์ใหม่เข้าคลัง (inventory_items)';
    if ($('#invItemFormSub')) $('#invItemFormSub').textContent = 'บันทึกลงตาราง inventory_items บน Supabase';
    const codeInput = $('#invNewCode');
    if (codeInput) {
      codeInput.value = '';
      codeInput.disabled = false;
    }
    $('#invAddItemForm')?.reset();
    const err = $('#invAddItemError');
    if (err) { err.textContent = ''; err.classList.remove('show'); }
  }

  function renderView(title, sub, isHome = false) {
    $('#contentTitle').textContent = title;
    if (sub) $('#contentSub').textContent = sub;
    const homeView = $('#homeView');
    const invView = $('#inventoryView');
    const empView = $('#employeeView');
    const otherView = $('#otherView');

    const hideAll = () => {
      if (homeView) homeView.style.display = 'none';
      if (invView) invView.style.display = 'none';
      if (empView) empView.style.display = 'none';
      if (otherView) otherView.style.display = 'none';
    };

    hideAll();

    if (isHome) {
      if (homeView) homeView.style.display = 'flex';
      render3DDonut();
      initHomeBarChart();
    } else if (INV_PAGES.includes(title)) {
      if (invView) invView.style.display = 'flex';
      loadInventoryData(false);
      const targetTab = title === 'คลังอุปกรณ์' ? 'อุปกรณ์คงเหลือ' : title;
      switchInventoryTab(targetTab);
    } else if (title === 'ข้อมูลพนักงาน') {
      if (empView) empView.style.display = 'flex';
      updateEmployeePermissionUI();
      fetchEmployeesList(false);
    } else {
      if (otherView) otherView.style.display = 'flex';
      $('#otherViewTitle').textContent = title;
    }
  }

  let morphT;
  function setExpanded(on) {
    if (on === !isCollapsed()) return;
    sidebar.classList.add('morph');
    sidebar.classList.toggle('expanded', on); sidebar.classList.toggle('collapsed', !on);
    dock.forEach(d => { d.s = d.t = 1; d.el.style.setProperty('--s', 1); });
    hideTip(); closePop();
    clearTimeout(morphT); morphT = setTimeout(() => sidebar.classList.remove('morph'), 1000);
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
      ['#maintenanceBtn', '#maintenanceSub'],
      ['#dataMgmtBtn', '#dataMgmtSub']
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
    renderView(page, page === 'หน้าหลัก' ? 'ภาพรวมระบบและสถานะการทำงานล่าสุด · V.8' : `กำลังแสดงหน้า ${page} · V.8`, page === 'หน้าหลัก');

    const subMap = {
      inventoryBtn: '#inventorySub',
      repairBtn: '#repairSub',
      holderBtn: '#holderSub',
      dismantleBtn: '#dismantleSub',
      maintenanceBtn: '#maintenanceSub',
      dataMgmtBtn: '#dataMgmtSub'
    };

    if (subMap[btn.id]) {
      closeOtherSubmenus('#' + btn.id);
      toggleSubmenu('#' + btn.id, subMap[btn.id]);
    } else {
      closeOtherSubmenus(null);
    }
    kick(900); notify(`${page} selected`);
  }

  /* ---------- password visibility toggles (V.8) ---------- */
  $$('[data-target-pass]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.targetPass;
      const input = targetId ? $(`#${targetId}`) : null;
      if (!input) return;
      input.type = input.type === 'password' ? 'text' : 'password';
    });
  });

  $('#openResetViewBtn')?.addEventListener('click', () => switchAuthMode('reset'));
  $('#backToLoginBtn')?.addEventListener('click', () => switchAuthMode('login'));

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

  $('#newPassInput')?.addEventListener('input', () => {
    setNewPasswordError('');
    syncPasswordPolicyUI();
  });

  $('#confirmPassInput')?.addEventListener('input', () => {
    setNewPasswordError('');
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

  /* ---------- Inventory Events (Supabase Schema Sync · article_id) ---------- */
  $$('[data-inv-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.invTab;
      if (tab === 'เพิ่มอุปกรณ์ในคลัง') {
        resetAddItemForm();
      }
      $('#contentTitle').textContent = tab;
      $('#contentSub').textContent = `คลังอุปกรณ์ · ${tab} · V.8`;
      switchInventoryTab(tab);
    });
  });

  $('#invRefreshBtn')?.addEventListener('click', () => loadInventoryData(true));
  $('#invQuickAddBtn')?.addEventListener('click', () => {
    resetAddItemForm();
    $('#contentTitle').textContent = 'เพิ่มอุปกรณ์ในคลัง';
    switchInventoryTab('เพิ่มอุปกรณ์ในคลัง');
  });

  $$('[data-inv-kpi]').forEach(card => {
    card.addEventListener('click', () => {
      invState.kpiFilter = card.dataset.invKpi || 'all';
      syncInventoryUI();
    });
  });

  $('#invSearchInput')?.addEventListener('input', e => {
    invState.search = e.target.value;
    renderInventoryTable();
  });
  $('#invCategoryFilter')?.addEventListener('change', e => {
    invState.category = e.target.value;
    renderInventoryTable();
  });
  $('#invStockStatusFilter')?.addEventListener('change', e => {
    invState.stockStatus = e.target.value;
    renderInventoryTable();
  });

  $('#invTxItemSearch')?.addEventListener('input', e => {
    invState.txItemQuery = e.target.value;
    renderFilteredInventorySelect();
  });

  $('#invTxItemSelect')?.addEventListener('change', e => {
    updateTxStockHint(e.target.value);
  });

  $('#invTxEmpSearch')?.addEventListener('input', e => {
    invState.txEmpQuery = e.target.value;
    renderTxEmployeeSearchResults();
  });

  $('#invTxEmpResults')?.addEventListener('click', e => {
    const opt = e.target.closest('[data-pick-emp-id]');
    if (!opt) return;
    const pickedId = opt.dataset.pickEmpId || '';
    const pickedName = opt.dataset.pickEmpName || '';
    if ($('#invTxEmpId')) $('#invTxEmpId').value = pickedId;
    if ($('#invTxPerson')) $('#invTxPerson').value = pickedName;
    if ($('#invTxEmpSearch')) $('#invTxEmpSearch').value = `${pickedId} — ${pickedName}`;
    invState.txEmpQuery = '';
    renderTxEmployeeSearchResults();
  });

  $('#invTxType')?.addEventListener('change', e => {
    const dueGroup = $('#invTxDueDateGroup');
    if (dueGroup) {
      dueGroup.style.display = e.target.value === 'BORROW' ? 'flex' : 'none';
    }
  });

  $('#invTxResetBtn')?.addEventListener('click', () => {
    $('#invTxForm')?.reset();
    invState.txItemQuery = '';
    invState.txEmpQuery = '';
    renderTxEmployeeSearchResults();
    renderFilteredInventorySelect();
    const dueGroup = $('#invTxDueDateGroup');
    if (dueGroup) dueGroup.style.display = 'none';
    const err = $('#invTxError');
    if (err) { err.textContent = ''; err.classList.remove('show'); }
  });

  $('#invTxForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const errEl = $('#invTxError');
    const showErr = m => {
      if (!errEl) return;
      errEl.textContent = m;
      errEl.classList.add('show');
    };
    if (errEl) { errEl.textContent = ''; err.classList.remove('show'); }

    if (!supabaseClient) {
      return showErr('ไม่พบการเชื่อมต่อ Supabase');
    }

    const rawType = String($('#invTxType')?.value || 'WITHDRAW').toUpperCase();
    const allowedTypes = ['WITHDRAW', 'BORROW', 'RETURN', 'REPAIR_OUT', 'REPAIR_IN', 'DISPOSE', 'ADJUST'];
    const txType = allowedTypes.includes(rawType) ? rawType : 'WITHDRAW';

    const articleId = ($('#invTxItemSelect')?.value || '').trim();
    const qty = Math.max(1, parseInt($('#invTxQty')?.value || '1', 10));
    const employeeId = ($('#invTxEmpId')?.value || '').trim() || authState.employee?.emp_id || null;
    const personName = ($('#invTxPerson')?.value || '').trim();
    const refDocNo = ($('#invTxSite')?.value || '').trim() || null;
    const dueDate = ($('#invTxDueDate')?.value || '').trim();
    const rawNote = ($('#invTxNote')?.value || '').trim();

    if (!articleId) return showErr('กรุณาเลือกรายการอุปกรณ์ (article_id)');

    const item = invState.items.find(i => String(i.article_id) === String(articleId));
    if (!item) return showErr('ไม่พบข้อมูลอุปกรณ์ในตาราง inventory_items');

    let onhand = Number(item.onhand || 0);
    let inRepair = Number(item.in_repair || 0);
    let borrowedOut = Number(item.borrowed_out || 0);
    let disposedTotal = Number(item.disposed_total || 0);

    if (txType === 'WITHDRAW') {
      if (qty > onhand) return showErr(`ยอดคงคลัง (onhand) ไม่เพียงพอ (คงเหลือ ${onhand} ${item.unit || 'PC'})`);
      onhand -= qty;
    } else if (txType === 'BORROW') {
      if (qty > onhand) return showErr(`ยอดคงคลัง (onhand) ไม่เพียงพอสำหรับให้ยืม (คงเหลือ ${onhand} ${item.unit || 'PC'})`);
      onhand -= qty;
      borrowedOut += qty;
    } else if (txType === 'RETURN') {
      onhand += qty;
      borrowedOut = Math.max(0, borrowedOut - qty);
    } else if (txType === 'REPAIR_OUT') {
      if (qty > onhand) return showErr(`ยอดคงคลัง (onhand) ไม่เพียงพอสำหรับส่งซ่อม (คงเหลือ ${onhand} ${item.unit || 'PC'})`);
      onhand -= qty;
      inRepair += qty;
    } else if (txType === 'REPAIR_IN') {
      onhand += qty;
      inRepair = Math.max(0, inRepair - qty);
    } else if (txType === 'DISPOSE') {
      if (qty > onhand) return showErr(`ยอดคงคลัง (onhand) ไม่เพียงพอสำหรับจำหน่ายออก (คงเหลือ ${onhand} ${item.unit || 'PC'})`);
      onhand -= qty;
      disposedTotal += qty;
    } else if (txType === 'ADJUST') {
      onhand = Math.max(0, onhand + qty);
    }

    const noteParts = [];
    if (personName) noteParts.push(`ผู้รับ/ผู้ทำรายการ: ${personName}`);
    if (txType === 'BORROW' && dueDate) noteParts.push(`กำหนดคืน: ${dueDate}`);
    if (rawNote) noteParts.push(rawNote);

    const newTx = {
      article_id: item.article_id,
      tx_type: txType,
      qty,
      employee_id: employeeId,
      ref_doc_no: refDocNo,
      note: noteParts.length ? noteParts.join(' · ') : null,
      created_by: authState.session?.user?.id || null
    };

    const submitBtn = $('#invTxSubmitBtn');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const { error: uErr } = await supabaseClient
        .from('inventory_items')
        .update({
          onhand,
          in_repair: inRepair,
          borrowed_out: borrowedOut,
          disposed_total: disposedTotal,
          updated_at: new Date().toISOString()
        })
        .eq('article_id', item.article_id);
      if (uErr) throw uErr;

      const { error: iErr } = await supabaseClient
        .from('inventory_transactions')
        .insert([newTx]);
      if (iErr) throw iErr;

      await loadInventoryData(false);
      $('#invTxForm')?.reset();
      invState.txItemQuery = '';
      invState.txEmpQuery = '';
      renderTxEmployeeSearchResults();
      const dueGroup = $('#invTxDueDateGroup');
      if (dueGroup) dueGroup.style.display = 'none';
      notify('บันทึกรายการลง Supabase เรียบร้อยแล้ว');
      switchInventoryTab('ประวัติเบิก-ยืม-คืน');
    } catch (err) {
      console.error('invTxForm error:', err);
      showErr(err?.message || 'บันทึกรายการลง Supabase ไม่สำเร็จ');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  $('#invHistSearchInput')?.addEventListener('input', e => {
    invState.histSearch = e.target.value;
    renderInventoryHistoryTable();
  });
  $('#invHistTypeFilter')?.addEventListener('change', e => {
    invState.histType = e.target.value;
    renderInventoryHistoryTable();
  });

  $('#invAddItemCancelBtn')?.addEventListener('click', () => {
    resetAddItemForm();
    switchInventoryTab('อุปกรณ์คงเหลือ');
  });

  $('#invAddItemForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const errEl = $('#invAddItemError');
    const showErr = m => {
      if (!errEl) return;
      errEl.textContent = m;
      errEl.classList.add('show');
    };
    if (errEl) { errEl.textContent = ''; errEl.classList.remove('show'); }

    if (!supabaseClient) {
      return showErr('ไม่พบการเชื่อมต่อ Supabase');
    }

    const articleId = ($('#invNewCode')?.value || '').trim().toUpperCase();
    const groupName = ($('#invNewCategory')?.value || '').trim() || 'ทั่วไป';
    const articleDesc = ($('#invNewName')?.value || '').trim();
    const modelVal = ($('#invNewSerial')?.value || '').trim() || null;
    const onhand = Math.max(0, parseInt($('#invNewQty')?.value || '0', 10));
    const minStock = Math.max(0, parseInt($('#invNewMinQty')?.value || '1', 10));
    const unit = ($('#invNewUnit')?.value || 'PC').trim() || 'PC';
    const shelfRaw = ($('#invNewLocation')?.value || '').trim();

    if (!articleId) return showErr('กรุณากรอกรหัสอุปกรณ์ (article_id)');
    if (!articleDesc) return showErr('กรุณากรอกรายละเอียด/ชื่ออุปกรณ์ (article_desc)');

    const [shelfId, shelfRow] = shelfRaw.includes('/')
      ? shelfRaw.split('/').map(s => s.trim() || null)
      : [shelfRaw || null, null];

    const payload = {
      article_id: articleId,
      group_name: groupName,
      article_no: articleId,
      article_desc: articleDesc,
      short_name: articleDesc.slice(0, 60),
      model: modelVal,
      unit,
      type: 'Equipment',
      shelf_id: shelfId,
      shelf_row: shelfRow,
      onhand,
      min_stock: minStock,
      updated_at: new Date().toISOString()
    };

    const submitBtn = $('#invAddItemSubmitBtn');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const { error } = await supabaseClient
        .from('inventory_items')
        .insert([payload]);
      if (error) throw error;

      await loadInventoryData(false);
      notify(`เพิ่มอุปกรณ์ ${articleId} ลง inventory_items แล้ว`);
      resetAddItemForm();
      switchInventoryTab('อุปกรณ์คงเหลือ');
    } catch (err) {
      console.error('invAddItemForm error:', err);
      const msg = err?.code === '23505'
        ? `รหัสอุปกรณ์ (article_id) ${articleId} มีอยู่ในระบบแล้ว`
        : (err?.message || 'บันทึกข้อมูลอุปกรณ์ลง Supabase ไม่สำเร็จ');
      showErr(msg);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  /* ---------- dashboard events ---------- */
  $('#fullscreenBtn').addEventListener('click', toggleFullscreen);
  $('#logoutTopBtn').addEventListener('click', openLogoutModal);
  $('#logo').addEventListener('click', () => { if (isCollapsed()) setExpanded(true); });
  $('#collapse').addEventListener('click', () => setExpanded(false));
  $('#toggleSidebarBtn').addEventListener('click', () => setExpanded(isCollapsed()));

  $('#csBackHomeBtn').addEventListener('click', () => {
    const homeBtn = $('.nav[data-page="หน้าหลัก"]');
    if (homeBtn) activate(homeBtn);
  });

  $('#navs').addEventListener('click', e => {
    const sub = e.target.closest('[data-sub]');
    if (sub) {
      renderView(sub.dataset.sub, `เมนูย่อย: ${sub.dataset.sub} · V.8`, false);
      notify(`${sub.dataset.sub} opened`);
      return;
    }
    const b = e.target.closest('.nav'); if (b) activate(b);
  });

  $('#railBtns').addEventListener('click', e => {
    const b = e.target.closest('.rbtn');
    if (!b) return;
    const act = b.dataset.act;
    if (INV_PAGES.includes(act)) {
      renderView(act, `คลังอุปกรณ์ · ${act} · V.8`, false);
      notify(`${act} opened`);
      return;
    }
    notify(`${act} quick action`);
  });

  $('#pro')?.addEventListener('click', () => {
    refreshStorageUsage(isCollapsed());
  });

  $('#me')?.addEventListener('click', e => {
    e.stopPropagation();
    togglePop(e.currentTarget);
  });

  $('#meDotsBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    togglePop(e.currentTarget);
  });

  pop?.addEventListener('click', e => {
    const b = e.target.closest('[data-pop]');
    if (!b) return;
    if (b.dataset.pop === 'Sign out') {
      openLogoutModal();
      return;
    }
    notify(`${b.dataset.pop} (demo)`);
    closePop();
  });

  $('#cancelLogoutBtn')?.addEventListener('click', closeLogoutModal);
  $('#confirmLogoutBtn')?.addEventListener('click', async e => {
    e.preventDefault();
    e.stopPropagation();
    closeLogoutModal();
    await signOutEmployee();
  });
  logoutModal?.addEventListener('click', e => {
    if (e.target === logoutModal) closeLogoutModal();
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('#meRow') && !e.target.closest('#pop')) closePop();
    if (!e.target.closest('#invTxEmpSearch') && !e.target.closest('#invTxEmpResults')) {
      const box = $('#invTxEmpResults');
      if (box) box.style.display = 'none';
    }
  });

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
    else if (e.key === 'Escape') {
      if ($('#empDrawerBackdrop')?.classList.contains('show')) closeEmployeeDrawer();
      else if ($('#empActionModal')?.classList.contains('show')) closeEmployeeActionModal();
      else if (newPasswordModal?.classList.contains('show')) closeNewPasswordModal();
      else if (logoutModal.classList.contains('show')) closeLogoutModal();
      else if (pop.classList.contains('show')) closePop();
      else if (!isCollapsed()) setExpanded(false);
    }
  });

  addEventListener('resize', () => {
    render3DDonut();
    if (barChart) barChart.resize();
    kick(400);
  });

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

    if (authState.employee) return;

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

  /* ---------- Employee Management CRUD + Search + RBAC ---------- */
  const EMP_PAGE_SIZE = 10;
  const empState = {
    rows: [],
    loading: false,
    search: '',
    section: '',
    status: 'all',
    kpiCard: 'all',
    page: 1,
    mode: 'create',
    editingEmpId: null,
    pendingAction: null
  };

  let empSearchTimer = null;

  const isCurrentUserAdmin = () =>
    String(authState.employee?.role || '').toLowerCase() === 'admin';

  function updateEmployeePermissionUI() {
    const admin = isCurrentUserAdmin();
    const addBtn = $('#empAddBtn');
    const banner = $('#empRoleBanner');

    if (addBtn) {
      addBtn.style.display = admin ? 'inline-flex' : 'none';
      addBtn.disabled = !admin;
    }

    if (banner) {
      const roleText = String(authState.employee?.role || 'staff').toUpperCase();
      banner.textContent = admin
        ? `สิทธิ์ผู้ใช้งาน: ${roleText} — สามารถเพิ่ม แก้ไข เปลี่ยนสถานะ และลบข้อมูลพนักงานในตาราง employees ได้`
        : `สิทธิ์ผู้ใช้งาน: ${roleText} — สามารถดูและค้นหารายชื่อพนักงานได้ (การเพิ่ม/แก้ไข/ลบข้อมูลจำกัดเฉพาะผู้ดูแลระบบ Admin)`;
    }
  }

  function populateSectionFilterOptions() {
    const sel = $('#empSectionFilter');
    if (!sel) return;
    const prevVal = empState.section;
    const sections = [...new Set(
      empState.rows.map(r => (r.section || '').trim()).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, 'th'));

    sel.innerHTML = '<option value="">ทุก Section</option>' +
      sections.map(sec => `<option value="${escapeHtml(sec)}">${escapeHtml(sec)}</option>`).join('');

    if (sections.includes(prevVal)) {
      sel.value = prevVal;
    } else {
      empState.section = '';
      sel.value = '';
    }
  }

  function updateEmployeeKpis() {
    const total = empState.rows.length;
    const active = empState.rows.filter(r => Boolean(r.is_active)).length;
    const inactive = total - active;
    const admins = empState.rows.filter(r => String(r.role).toLowerCase() === 'admin').length;

    if ($('#empKpiTotal')) $('#empKpiTotal').textContent = String(total);
    if ($('#empKpiActive')) $('#empKpiActive').textContent = String(active);
    if ($('#empKpiInactive')) $('#empKpiInactive').textContent = String(inactive);
    if ($('#empKpiAdmin')) $('#empKpiAdmin').textContent = String(admins);

    $$('[data-emp-filter-card]').forEach(card => {
      card.classList.toggle('is-active', card.dataset.empFilterCard === empState.kpiCard);
    });
  }

  function getFilteredEmployees() {
    const q = empState.search.trim().toLowerCase();
    return empState.rows.filter(emp => {
      if (empState.kpiCard === 'active' && !emp.is_active) return false;
      if (empState.kpiCard === 'inactive' && emp.is_active) return false;
      if (empState.kpiCard === 'admin' && String(emp.role).toLowerCase() !== 'admin') return false;

      if (empState.status === 'active' && !emp.is_active) return false;
      if (empState.status === 'inactive' && emp.is_active) return false;

      if (empState.section && (emp.section || '') !== empState.section) return false;

      if (!q) return true;
      const hay = [
        emp.emp_id,
        emp.fullname_th,
        emp.fullname_en,
        emp.email,
        emp.phone,
        emp.section,
        emp.team,
        emp.location_id,
        emp.location_name,
        emp.role
      ].filter(Boolean).join(' ').toLowerCase();

      return hay.includes(q);
    });
  }

  function renderEmployeeTable() {
    const tbody = $('#empTableBody');
    const pageInfo = $('#empPageInfo');
    const pageNumEl = $('#empPageNum');
    const prevBtn = $('#empPrevPageBtn');
    const nextBtn = $('#empNextPageBtn');
    if (!tbody) return;

    updateEmployeePermissionUI();

    if (empState.loading) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">กำลังดึงข้อมูลพนักงานจาก Supabase...</td></tr>';
      if (pageInfo) pageInfo.textContent = 'กำลังโหลด...';
      return;
    }

    const filtered = getFilteredEmployees();
    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / EMP_PAGE_SIZE));
    if (empState.page > totalPages) empState.page = totalPages;

    const startIdx = (empState.page - 1) * EMP_PAGE_SIZE;
    const pageRows = filtered.slice(startIdx, startIdx + EMP_PAGE_SIZE);
    const admin = isCurrentUserAdmin();

    if (!pageRows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="emp-empty-cell">ไม่พบข้อมูลพนักงานตามเงื่อนไขที่ค้นหา</td></tr>';
    } else {
      tbody.innerHTML = pageRows.map(emp => {
        const isActive = Boolean(emp.is_active);
        const roleLower = String(emp.role || 'employee').toLowerCase();
        const roleClass = roleLower === 'admin'
          ? 'is-admin'
          : (roleLower === 'staff' ? 'is-staff' : 'is-employee');
        const toggleLabel = isActive ? 'ระงับ' : 'เปิดใช้';

        const actionButtons = admin
          ? `
            <button type="button" class="emp-row-btn edit" data-emp-edit="${escapeHtml(emp.emp_id)}">แก้ไข</button>
            <button type="button" class="emp-row-btn warn" data-emp-toggle="${escapeHtml(emp.emp_id)}">${toggleLabel}</button>
            <button type="button" class="emp-row-btn danger" data-emp-delete="${escapeHtml(emp.emp_id)}">ลบ</button>
          `
          : `<span class="emp-sub-txt">อ่านอย่างเดียว</span>`;

        return `
          <tr>
            <td><span class="emp-code-badge">${escapeHtml(emp.emp_id)}</span></td>
            <td>
              <div>
                <div class="emp-name-th">${escapeHtml(emp.fullname_th || '-')}</div>
                <div class="emp-name-en">${escapeHtml(emp.fullname_en || '-')}</div>
              </div>
            </td>
            <td>
              <div>${escapeHtml(emp.email || '-')}</div>
              <div class="emp-sub-txt">${escapeHtml(emp.phone || '-')}</div>
            </td>
            <td>
              <div>${escapeHtml(emp.section || '-')}</div>
              <div class="emp-sub-txt">${escapeHtml(emp.team || '-')}</div>
            </td>
            <td>
              <div>${escapeHtml(emp.location_name || '-')}</div>
              <div class="emp-sub-txt">${escapeHtml(emp.location_id || '')}</div>
            </td>
            <td>
              <span class="emp-role-pill ${roleClass}">
                ${escapeHtml(roleLower)}
              </span>
            </td>
            <td>
              <span class="emp-status-pill ${isActive ? 'is-active' : 'is-inactive'}">
                ${isActive ? 'Active' : 'Inactive'}
              </span>
            </td>
            <td class="td-actions">${actionButtons}</td>
          </tr>
        `;
      }).join('');
    }

    if (pageInfo) {
      const from = totalFiltered ? startIdx + 1 : 0;
      const to = Math.min(totalFiltered, startIdx + EMP_PAGE_SIZE);
      pageInfo.textContent = `แสดง ${from}–${to} จากทั้งหมด ${totalFiltered} รายการ`;
    }
    if (pageNumEl) pageNumEl.textContent = `หน้า ${empState.page} / ${totalPages}`;
    if (prevBtn) prevBtn.disabled = empState.page <= 1;
    if (nextBtn) nextBtn.disabled = empState.page >= totalPages;
  }

  async function fetchEmployeesList(showSuccessToast = false) {
    if (!supabaseClient) {
      notify('ยังไม่ได้ตั้งค่า Supabase Client');
      return;
    }
    empState.loading = true;
    renderEmployeeTable();

    try {
      const { data, error } = await supabaseClient
        .from('employees')
        .select('*')
        .order('emp_id', { ascending: true });

      if (error) throw error;

      empState.rows = Array.isArray(data) ? data : [];
      invState.directoryEmployees = empState.rows;
      populateSectionFilterOptions();
      updateEmployeeKpis();
      if (showSuccessToast) notify('รีเฟรชข้อมูลพนักงานแล้ว');
    } catch (err) {
      console.error('fetchEmployeesList error:', err);
      notify(err.message || 'ดึงข้อมูลพนักงานไม่สำเร็จ');
    } finally {
      empState.loading = false;
      renderEmployeeTable();
    }
  }

  function openEmployeeDrawer(mode = 'create', emp = null) {
    if (!isCurrentUserAdmin()) {
      notify('เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่เพิ่มหรือแก้ไขข้อมูลพนักงานได้');
      return;
    }
    empState.mode = mode;
    empState.editingEmpId = emp ? emp.emp_id : null;

    const errEl = $('#empFormError');
    if (errEl) {
      errEl.textContent = '';
      errEl.classList.remove('show');
    }

    $('#empDrawerTitle').textContent = mode === 'edit' ? 'แก้ไขข้อมูลพนักงาน' : 'เพิ่มข้อมูลพนักงาน';
    $('#empDrawerSub').textContent = mode === 'edit'
      ? `กำลังแก้ไขรหัส: ${emp.emp_id}`
      : 'กรอกข้อมูลให้ครบถ้วนตามโครงสร้างตาราง employees';

    const idInput = $('#empIdInput');
    idInput.value = emp?.emp_id || '';
    idInput.disabled = mode === 'edit';

    const initRole = ['admin', 'staff', 'employee'].includes(String(emp?.role || '').toLowerCase())
      ? String(emp.role).toLowerCase()
      : 'employee';
    $('#empRoleInput').value = initRole;
    $('#empFullnameThInput').value = emp?.fullname_th || '';
    $('#empFullnameEnInput').value = emp?.fullname_en || '';
    $('#empEmailInput').value = emp?.email || '';
    $('#empPhoneInput').value = emp?.phone || '';
    $('#empSectionInput').value = emp?.section || '';
    $('#empTeamInput').value = emp?.team || '';
    $('#empLocationIdInput').value = emp?.location_id || '';
    $('#empLocationNameInput').value = emp?.location_name || '';
    $('#empIsActiveInput').checked = emp ? Boolean(emp.is_active) : true;

    $('#empDrawerBackdrop')?.classList.add('show');
    $('#empDrawerBackdrop')?.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      if (mode === 'create') idInput.focus();
      else $('#empFullnameThInput')?.focus();
    }, 50);
  }

  function closeEmployeeDrawer() {
    if (document.activeElement && $('#empDrawerBackdrop')?.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    $('#empDrawerBackdrop')?.classList.remove('show');
    $('#empDrawerBackdrop')?.setAttribute('aria-hidden', 'true');
    empState.editingEmpId = null;
  }

  async function saveEmployeeForm(e) {
    e.preventDefault();
    if (!isCurrentUserAdmin()) {
      notify('ไม่มีสิทธิ์บันทึกข้อมูลพนักงาน');
      return;
    }

    const errEl = $('#empFormError');
    const showFormErr = msg => {
      if (!errEl) return;
      errEl.textContent = msg;
      errEl.classList.add('show');
    };
    if (errEl) {
      errEl.textContent = '';
      errEl.classList.remove('show');
    }

    const empId = ($('#empIdInput')?.value || '').trim();
    const fullnameTh = ($('#empFullnameThInput')?.value || '').trim();
    const fullnameEn = ($('#empFullnameEnInput')?.value || '').trim() || null;
    const email = ($('#empEmailInput')?.value || '').trim().toLowerCase();
    const phone = ($('#empPhoneInput')?.value || '').trim() || null;
    const section = ($('#empSectionInput')?.value || '').trim() || null;
    const team = ($('#empTeamInput')?.value || '').trim() || null;
    const locationId = ($('#empLocationIdInput')?.value || '').trim() || null;
    const locationName = ($('#empLocationNameInput')?.value || '').trim() || null;
    const rawRole = String($('#empRoleInput')?.value || 'employee').toLowerCase();
    const role = ['admin', 'staff', 'employee'].includes(rawRole) ? rawRole : 'employee';
    const isActive = Boolean($('#empIsActiveInput')?.checked);

    if (!empId) return showFormErr('กรุณากรอกรหัสพนักงาน (emp_id)');
    if (!fullnameTh) return showFormErr('กรุณากรอกชื่อ-นามสกุล (ภาษาไทย)');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return showFormErr('กรุณากรอกอีเมลให้ถูกต้อง');
    }

    const saveBtn = $('#empFormSaveBtn');
    if (saveBtn) saveBtn.disabled = true;

    try {
      if (empState.mode === 'create') {
        const { error } = await supabaseClient
          .from('employees')
          .insert([{
            emp_id: empId,
            fullname_th: fullnameTh,
            fullname_en: fullnameEn,
            email,
            phone,
            section,
            team,
            location_id: locationId,
            location_name: locationName,
            role,
            is_active: isActive
          }]);
        if (error) throw error;
        notify(`เพิ่มพนักงาน ${fullnameTh} (${empId}) เรียบร้อยแล้ว`);
      } else {
        const targetId = empState.editingEmpId || empId;
        const { error } = await supabaseClient
          .from('employees')
          .update({
            fullname_th: fullnameTh,
            fullname_en: fullnameEn,
            email,
            phone,
            section,
            team,
            location_id: locationId,
            location_name: locationName,
            role,
            is_active: isActive,
            updated_at: new Date().toISOString()
          })
          .eq('emp_id', targetId);
        if (error) throw error;
        notify(`อัปเดตข้อมูลพนักงาน ${fullnameTh} (${targetId}) แล้ว`);
      }

      closeEmployeeDrawer();
      await fetchEmployeesList(false);
    } catch (err) {
      console.error('saveEmployeeForm error:', err);
      const msg = err?.code === '23505'
        ? 'รหัสพนักงานหรืออีเมลนี้มีอยู่ในระบบแล้ว'
        : (err?.message || 'บันทึกข้อมูลพนักงานไม่สำเร็จ');
      showFormErr(msg);
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  function openEmployeeActionModal(type, emp) {
    if (!isCurrentUserAdmin()) {
      notify('เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น');
      return;
    }
    empState.pendingAction = { type, emp };
    const titleEl = $('#empActionTitle');
    const descEl = $('#empActionDesc');
    const confirmBtn = $('#empActionConfirmBtn');

    if (type === 'toggle') {
      const nextActive = !emp.is_active;
      if (titleEl) titleEl.textContent = nextActive ? 'ยืนยันการเปิดใช้งานพนักงาน' : 'ยืนยันการระงับพนักงาน';
      if (descEl) {
        descEl.textContent = `ต้องการ${nextActive ? 'เปิดใช้งาน' : 'ระงับการใช้งาน'}ของ ${emp.fullname_th} (${emp.emp_id}) ใช่หรือไม่`;
      }
      if (confirmBtn) confirmBtn.textContent = nextActive ? 'เปิดใช้งาน' : 'ยืนยันระงับ';
    } else {
      if (titleEl) titleEl.textContent = 'ยืนยันการลบข้อมูลพนักงาน';
      if (descEl) {
        descEl.textContent = `ต้องการลบแถวข้อมูลของ ${emp.fullname_th} (${emp.emp_id}) ออกจากตาราง employees ใช่หรือไม่ (หากมีประวัติผูกอยู่ แนะนำให้ใช้วิธีระงับแทน)`;
      }
      if (confirmBtn) confirmBtn.textContent = 'ลบข้อมูล';
    }

    $('#empActionModal')?.classList.add('show');
    $('#empActionModal')?.setAttribute('aria-hidden', 'false');
  }

  function closeEmployeeActionModal() {
    $('#empActionModal')?.classList.remove('show');
    $('#empActionModal')?.setAttribute('aria-hidden', 'true');
    empState.pendingAction = null;
  }

  async function executeEmployeeAction() {
    const pending = empState.pendingAction;
    if (!pending || !isCurrentUserAdmin()) return;

    const btn = $('#empActionConfirmBtn');
    if (btn) btn.disabled = true;

    try {
      if (pending.type === 'toggle') {
        const nextVal = !Boolean(pending.emp.is_active);
        const { error } = await supabaseClient
          .from('employees')
          .update({
            is_active: nextVal,
            updated_at: new Date().toISOString()
          })
          .eq('emp_id', pending.emp.emp_id);
        if (error) throw error;
        notify(`เปลี่ยนสถานะ ${pending.emp.emp_id} เป็น ${nextVal ? 'Active' : 'Inactive'} แล้ว`);
      } else {
        const { error } = await supabaseClient
          .from('employees')
          .delete()
          .eq('emp_id', pending.emp.emp_id);
        if (error) throw error;
        notify(`ลบข้อมูลพนักงาน ${pending.emp.emp_id} แล้ว`);
      }

      closeEmployeeActionModal();
      await fetchEmployeesList(false);
    } catch (err) {
      console.error('executeEmployeeAction error:', err);
      notify(err?.message || 'ดำเนินการไม่สำเร็จ');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  $('#empSearchInput')?.addEventListener('input', e => {
    clearTimeout(empSearchTimer);
    const val = e.target.value;
    empSearchTimer = setTimeout(() => {
      empState.search = val;
      empState.page = 1;
      renderEmployeeTable();
    }, 220);
  });

  $('#empSectionFilter')?.addEventListener('change', e => {
    empState.section = e.target.value;
    empState.page = 1;
    renderEmployeeTable();
  });

  $('#empStatusFilter')?.addEventListener('change', e => {
    empState.status = e.target.value;
    empState.page = 1;
    renderEmployeeTable();
  });

  $$('[data-emp-filter-card]').forEach(card => {
    card.addEventListener('click', () => {
      empState.kpiCard = card.dataset.empFilterCard || 'all';
      empState.page = 1;
      updateEmployeeKpis();
      renderEmployeeTable();
    });
  });

  $('#empRefreshBtn')?.addEventListener('click', () => fetchEmployeesList(true));
  $('#empAddBtn')?.addEventListener('click', () => openEmployeeDrawer('create', null));
  $('#empDrawerCloseBtn')?.addEventListener('click', closeEmployeeDrawer);
  $('#empDrawerCancelBtn')?.addEventListener('click', closeEmployeeDrawer);
  $('#empDrawerBackdrop')?.addEventListener('click', e => {
    if (e.target === $('#empDrawerBackdrop')) closeEmployeeDrawer();
  });
  $('#empForm')?.addEventListener('submit', saveEmployeeForm);

  $('#empTableBody')?.addEventListener('click', e => {
    const editBtn = e.target.closest('[data-emp-edit]');
    if (editBtn) {
      const target = empState.rows.find(r => r.emp_id === editBtn.dataset.empEdit);
      if (target) openEmployeeDrawer('edit', target);
      return;
    }
    const toggleBtn = e.target.closest('[data-emp-toggle]');
    if (toggleBtn) {
      const target = empState.rows.find(r => r.emp_id === toggleBtn.dataset.empToggle);
      if (target) openEmployeeActionModal('toggle', target);
      return;
    }
    const delBtn = e.target.closest('[data-emp-delete]');
    if (delBtn) {
      const target = empState.rows.find(r => r.emp_id === delBtn.dataset.empDelete);
      if (target) openEmployeeActionModal('delete', target);
    }
  });

  $('#empActionCancelBtn')?.addEventListener('click', closeEmployeeActionModal);
  $('#empActionConfirmBtn')?.addEventListener('click', executeEmployeeAction);
  $('#empActionModal')?.addEventListener('click', e => {
    if (e.target === $('#empActionModal')) closeEmployeeActionModal();
  });

  $('#empPrevPageBtn')?.addEventListener('click', () => {
    if (empState.page > 1) {
      empState.page -= 1;
      renderEmployeeTable();
    }
  });
  $('#empNextPageBtn')?.addEventListener('click', () => {
    empState.page += 1;
    renderEmployeeTable();
  });

  renderRail('หน้าหลัก');
  render3DDonut();
  const init = () => { buildDock(); kick(800); };
  init();
  restoreSessionOnLoad();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => kick(500));
  addEventListener('load', init);
})();
