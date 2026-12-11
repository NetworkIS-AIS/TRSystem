(function () {
  'use strict';

  const SUPABASE_URL = 'https://fsxyvpcamnskexkrflpi.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZzeHl2cGNhbW5za2V4a3JmbHBpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjA2MTAsImV4cCI6MjExMTc5NjYxMH0.gLqkBY4C1WmhszzhZTUvOU6hXK5tx4b4vhml2Pw0XaM';
  const sbClient =
    window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : null;

  const INV_PAGES = [
    'ระบบคลัง & เบิก-ยืม',
    'อุปกรณ์คงเหลือ',
    'เบิก-ยืม-คืน',
    'ประวัติเบิก-ยืม-คืน',
    'เพิ่มอุปกรณ์ในคลัง'
  ];

  const SUB_TO_MAIN_TITLE = {
    'อุปกรณ์คงเหลือ': 'ระบบคลัง & เบิก-ยืม',
    'เบิก-ยืม-คืน': 'ระบบคลัง & เบิก-ยืม',
    'ประวัติเบิก-ยืม-คืน': 'ระบบคลัง & เบิก-ยืม',
    'เพิ่มอุปกรณ์ในคลัง': 'ระบบคลัง & เบิก-ยืม',
    'ข้อมูลพนักงาน': 'ระบบผู้ดูแล'
  };

  const DEFAULT_ITEMS = [
    { item_code: 'IT-001', item_name: 'Wireless Barcode Scanner', category: 'IT', onhand: 14, borrowed_out: 2, in_repair: 0, min_stock: 5, unit: 'เครื่อง' },
    { item_code: 'EQ-012', item_name: 'Digital Multimeter True RMS', category: 'เครื่องมือวัด', onhand: 8, borrowed_out: 1, in_repair: 1, min_stock: 3, unit: 'เครื่อง' },
    { item_code: 'PK-004', item_name: 'Acrylic Fabrication Sheet 6mm', category: 'วัสดุ', onhand: 25, borrowed_out: 0, in_repair: 0, min_stock: 8, unit: 'แผ่น' },
    { item_code: 'NT-009', item_name: 'Managed Gigabit Switch 24-Port', category: 'เครือข่าย', onhand: 5, borrowed_out: 1, in_repair: 0, min_stock: 2, unit: 'ตัว' }
  ];

  const DEFAULT_EMPLOYEES = [
    { emp_code: 'EMP-001', full_name: 'P.Thapwarit', position: 'Systems & Portal Lead', department: 'BBFMN Operations', status: 'ใช้งานอยู่' },
    { emp_code: 'EMP-002', full_name: 'Somchai K.', position: 'Inventory Specialist', department: 'คลังและพัสดุ', status: 'ใช้งานอยู่' },
    { emp_code: 'EMP-003', full_name: 'Nattapong R.', position: 'Maintenance Engineer', department: 'ซ่อมบำรุง (PM)', status: 'ใช้งานอยู่' }
  ];

  const invState = {
    items: [...DEFAULT_ITEMS],
    txList: [],
    kpiFilter: 'all',
    searchQuery: '',
    activeTab: 'อุปกรณ์คงเหลือ'
  };

  let employeesCache = [...DEFAULT_EMPLOYEES];
  let empDtInstance = null;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const container = $('#toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 2600);
  }

  function resolveMainMenuTitle(title) {
    if (SUB_TO_MAIN_TITLE[title]) return SUB_TO_MAIN_TITLE[title];
    const activeNav = $('.nav.on');
    const navMain = activeNav?.dataset?.page || activeNav?.querySelector('.nav-label')?.textContent?.trim();
    return navMain || title;
  }

  function stripMinStockNotes() {
    const tbody = $('#invTableBody');
    if (!tbody) return;
    tbody.querySelectorAll('td').forEach(td => {
      if (td.textContent && td.textContent.includes('ขั้นต่ำ')) {
        td.innerHTML = td.innerHTML.replace(/\s*\(?\s*ขั้นต่ำ[^)<]*/g, '');
      }
    });
  }

  const INV_CARD_SPECS = [
    {
      kpiKey: 'all',
      title: 'รายการอุปกรณ์ในคลัง',
      badge: 'INVENTORY',
      color: '#1d8cf8',
      pct: 68,
      icon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      getValue: () => String(invState.items.length)
    },
    {
      kpiKey: 'available',
      title: 'ยอดคงคลังรวม (onhand)',
      badge: 'HEALTHY',
      color: '#22c55e',
      pct: 76,
      icon: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5Z"/><path d="m9 14 2 2 4-4"/>',
      getValue: () => String(invState.items.reduce((sum, i) => sum + Number(i.onhand || 0), 0))
    },
    {
      kpiKey: 'borrowed',
      title: 'กำลังยืม / ส่งซ่อม',
      badge: 'IN USE',
      color: '#f43f5e',
      pct: 32,
      icon: '<rect x="5" y="12" width="3" height="7" rx="1"/><rect x="10.5" y="8" width="3" height="11" rx="1"/><rect x="16" y="5" width="3" height="14" rx="1"/>',
      getValue: () => String(invState.items.reduce((sum, i) => sum + Number(i.borrowed_out || 0) + Number(i.in_repair || 0), 0))
    },
    {
      kpiKey: 'low',
      title: 'ธุรกรรมคลังทั้งหมด',
      badge: 'LIVE LOG',
      color: '#a855f7',
      pct: 58,
      icon: '<path d="M4 19h16"/><path d="M7 16v-4"/><path d="M12 16V7"/><path d="M17 16v-6"/>',
      getValue: () => String(invState.txList.length)
    }
  ];

  function buildDashboardStyleInventoryCards() {
    const invView = $('#inventoryView');
    if (!invView) return;
    const kpiEls = $$('[data-inv-kpi]', invView);
    if (!kpiEls.length) return;

    const container = kpiEls[0].parentElement;
    if (container) container.classList.add('inv-kpi-grid');

    kpiEls.forEach((el, idx) => {
      const spec = INV_CARD_SPECS[idx] || INV_CARD_SPECS[0];
      const isActive = invState.kpiFilter === spec.kpiKey;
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
          <div class="bbfmn-kpi-value">${spec.getValue()}</div>
        </div>
        <div class="bbfmn-kpi-bar">
          <i style="width:${spec.pct}%;background:${spec.color}"></i>
        </div>
      `;
    });
  }

  function updateHomeSummary() {
    const totalItems = invState.items.length;
    const totalOnhand = invState.items.reduce((s, i) => s + Number(i.onhand || 0), 0);
    const totalActive = invState.items.reduce((s, i) => s + Number(i.borrowed_out || 0) + Number(i.in_repair || 0), 0);
    const totalEmp = employeesCache.length;

    if ($('#homeKpiItems')) $('#homeKpiItems').textContent = String(totalItems);
    if ($('#homeKpiOnhand')) $('#homeKpiOnhand').textContent = String(totalOnhand);
    if ($('#homeKpiActive')) $('#homeKpiActive').textContent = String(totalActive);
    if ($('#homeKpiEmployees')) $('#homeKpiEmployees').textContent = String(totalEmp);
  }

  function render3DDonut() {
    const canvas = $('#donutCanvas');
    const legend = $('#donutLegend');
    if (!canvas || !legend) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const avail = invState.items.reduce((s, i) => s + Number(i.onhand || 0), 0);
    const borrowed = invState.items.reduce((s, i) => s + Number(i.borrowed_out || 0), 0);
    const repair = invState.items.reduce((s, i) => s + Number(i.in_repair || 0), 0);

    const segments = [
      { label: 'คงเหลือพร้อมใช้', value: Math.max(avail, 1), color: '#22c55e' },
      { label: 'กำลังยืม', value: borrowed, color: '#38bdf8' },
      { label: 'กำลังส่งซ่อม', value: repair, color: '#f43f5e' }
    ];

    const total = segments.reduce((s, x) => s + x.value, 0) || 1;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const rOuter = 96;
    const rInner = 58;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let startAngle = -Math.PI / 2;
    segments.forEach(seg => {
      const slice = (seg.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rOuter, startAngle, startAngle + slice);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      startAngle += slice;
    });

    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
    ctx.fillStyle = document.body.dataset.theme === 'light' ? '#ffffff' : '#0f172a';
    ctx.fill();

    legend.innerHTML = segments
      .map(
        s => `
        <div class="legend-item">
          <span class="legend-dot" style="background:${s.color}"></span>
          <span>${escapeHtml(s.label)}: <strong>${s.value}</strong></span>
        </div>
      `
      )
      .join('');
  }

  function rebuildHomeBarChart() {
    const wrap = $('#homeBarChart');
    if (!wrap) return;

    const byCat = {};
    invState.items.forEach(item => {
      const cat = item.category || 'ทั่วไป';
      byCat[cat] = (byCat[cat] || 0) + Number(item.onhand || 0);
    });

    const entries = Object.entries(byCat);
    const maxVal = Math.max(...entries.map(([, v]) => v), 1);

    wrap.innerHTML = entries
      .map(
        ([cat, val]) => `
        <div class="bar-row">
          <span>${escapeHtml(cat)}</span>
          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.round((val / maxVal) * 100)}%"></div>
          </div>
          <strong>${val}</strong>
        </div>
      `
      )
      .join('');
  }

  function renderInventoryTable() {
    const tbody = $('#invTableBody');
    if (!tbody) return;

    const q = invState.searchQuery.trim().toLowerCase();
    const filtered = invState.items.filter(item => {
      const matchQuery =
        !q ||
        String(item.item_code || '').toLowerCase().includes(q) ||
        String(item.item_name || '').toLowerCase().includes(q) ||
        String(item.category || '').toLowerCase().includes(q);

      if (!matchQuery) return false;
      if (invState.kpiFilter === 'available') return Number(item.onhand || 0) > 0;
      if (invState.kpiFilter === 'borrowed') return Number(item.borrowed_out || 0) + Number(item.in_repair || 0) > 0;
      if (invState.kpiFilter === 'low') return Number(item.onhand || 0) <= Number(item.min_stock || 0);
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">ไม่พบข้อมูลอุปกรณ์</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map(item => {
        const activeCount = Number(item.borrowed_out || 0) + Number(item.in_repair || 0);
        const isLow = Number(item.onhand || 0) <= Number(item.min_stock || 0);
        const pillClass = isLow ? 'status-pill warn' : 'status-pill';
        const pillText = isLow ? 'ใกล้ขั้นต่ำ' : 'พร้อมใช้งาน';
        return `
          <tr>
            <td><strong>${escapeHtml(item.item_code)}</strong></td>
            <td>${escapeHtml(item.item_name)}</td>
            <td>${escapeHtml(item.category || '-')}</td>
            <td>${Number(item.onhand || 0)} <span class="emp-sub-txt">${escapeHtml(item.unit || 'ชิ้น')} <span class="inv-min-note">(ขั้นต่ำ ${Number(item.min_stock || 0)})</span></span></td>
            <td>${activeCount}</td>
            <td><span class="${pillClass}">${pillText}</span></td>
          </tr>
        `;
      })
      .join('');

    stripMinStockNotes();
    if ($('#invStatusSummary')) {
      $('#invStatusSummary').textContent = `แสดง ${filtered.length} จาก ${invState.items.length} รายการ`;
    }
  }

  function renderHistoryTable() {
    const tbody = $('#invHistoryBody');
    if (!tbody) return;
    if (!invState.txList.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">ยังไม่มีประวัติเบิก-ยืม-คืน</td></tr>';
      return;
    }
    tbody.innerHTML = invState.txList
      .map(
        tx => `
        <tr>
          <td>${escapeHtml(tx.created_at)}</td>
          <td><strong>${escapeHtml(tx.item_code)}</strong></td>
          <td>${escapeHtml(tx.tx_type)}</td>
          <td>${Number(tx.qty || 0)}</td>
          <td>${escapeHtml(tx.borrower || '-')}</td>
        </tr>
      `
      )
      .join('');
  }

  async function loadInventoryData(showNotify = false) {
    if (sbClient) {
      try {
        const { data, error } = await sbClient.from('inventory_items').select('*').order('item_code', { ascending: true });
        if (!error && Array.isArray(data) && data.length) {
          invState.items = data;
        }
      } catch (_) {
        // Fallback to local state when offline or unconfigured
      }
    }
    renderInventoryTable();
    renderHistoryTable();
    buildDashboardStyleInventoryCards();
    updateHomeSummary();
    if (showNotify) showToast('อัปเดตข้อมูลคลังเรียบร้อยแล้ว');
  }

  function switchInventoryTab(tabName) {
    invState.activeTab = tabName;
    $$('.inv-tab').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.invTab === tabName);
    });
    $$('.nav-sub-item[data-inv-tab]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.invTab === tabName);
    });

    if ($('#invPanelStock')) $('#invPanelStock').style.display = tabName === 'อุปกรณ์คงเหลือ' ? 'block' : 'none';
    if ($('#invPanelTx')) $('#invPanelTx').style.display = tabName === 'เบิก-ยืม-คืน' ? 'block' : 'none';
    if ($('#invPanelHistory')) $('#invPanelHistory').style.display = tabName === 'ประวัติเบิก-ยืม-คืน' ? 'block' : 'none';
    if ($('#invPanelAdd')) $('#invPanelAdd').style.display = tabName === 'เพิ่มอุปกรณ์ในคลัง' ? 'block' : 'none';
  }

  function initEmployeeDataTable() {
    const tbody = $('#employeeTableBody');
    if (!tbody) return;

    tbody.innerHTML = employeesCache
      .map(
        emp => `
        <tr>
          <td><strong>${escapeHtml(emp.emp_code)}</strong></td>
          <td>${escapeHtml(emp.full_name)}</td>
          <td>${escapeHtml(emp.position)}</td>
          <td>${escapeHtml(emp.department)}</td>
          <td><span class="status-pill">${escapeHtml(emp.status)}</span></td>
        </tr>
      `
      )
      .join('');

    if (window.jQuery && window.jQuery.fn && window.jQuery.fn.DataTable) {
      if (empDtInstance) {
        empDtInstance.destroy();
        empDtInstance = null;
      }
      empDtInstance = window.jQuery('#employeeDataTable').DataTable({
        pageLength: 10,
        language: {
          search: 'ค้นหา:',
          lengthMenu: 'แสดง _MENU_ รายการ',
          info: 'แสดง _START_ ถึง _END_ จาก _TOTAL_ รายการ',
          paginate: { previous: 'ก่อนหน้า', next: 'ถัดไป' }
        }
      });
    }
    updateHomeSummary();
  }

  function syncTopTabs(title) {
    const main = resolveMainMenuTitle(title);
    $$('.top-tab').forEach(tab => {
      const target = tab.dataset.page;
      tab.classList.toggle('is-active', target === main || target === title);
    });
  }

  function setActiveSidebar(title) {
    const main = resolveMainMenuTitle(title);
    $$('.nav').forEach(nav => {
      nav.classList.toggle('on', nav.dataset.page === main);
    });
    $$('.nav-sub-item').forEach(subBtn => {
      subBtn.classList.toggle('is-active', subBtn.dataset.page === title || subBtn.dataset.invTab === title);
    });
  }

  function renderView(title, sub, isHome = false) {
    const mainTitle = resolveMainMenuTitle(title);
    const isInv = INV_PAGES.includes(title);
    const isEmp = title === 'ข้อมูลพนักงาน';
    const cleanSub = sub || `${mainTitle} · BBFNM Portal V.1.0`;

    document.body.classList.toggle('is-inv-clean', Boolean(isInv && !isEmp));
    setActiveSidebar(title);

    if ($('#contentTitle')) $('#contentTitle').textContent = mainTitle;
    if ($('#contentSub')) $('#contentSub').textContent = cleanSub;
    syncTopTabs(title);

    if ($('#homeView')) $('#homeView').style.display = 'none';
    if ($('#inventoryView')) $('#inventoryView').style.display = 'none';
    if ($('#employeeView')) $('#employeeView').style.display = 'none';
    if ($('#otherView')) $('#otherView').style.display = 'none';

    if (isHome) {
      if ($('#homeView')) $('#homeView').style.display = 'flex';
      updateHomeSummary();
      render3DDonut();
      rebuildHomeBarChart();
    } else if (isInv) {
      if ($('#inventoryView')) $('#inventoryView').style.display = 'flex';
      loadInventoryData(false);
      switchInventoryTab(title === 'ระบบคลัง & เบิก-ยืม' ? 'อุปกรณ์คงเหลือ' : title);
      buildDashboardStyleInventoryCards();
      setTimeout(stripMinStockNotes, 100);
    } else if (isEmp) {
      if ($('#employeeView')) $('#employeeView').style.display = 'flex';
      initEmployeeDataTable();
    } else {
      if ($('#otherView')) $('#otherView').style.display = 'flex';
      if ($('#otherViewTitle')) $('#otherViewTitle').textContent = mainTitle;
    }
  }

  function bindEvents() {
    $('#toggleSidebarBtn')?.addEventListener('click', () => {
      document.body.classList.toggle('sidebar-collapsed');
    });

    $('#themeToggleBtn')?.addEventListener('click', () => {
      const next = document.body.dataset.theme === 'light' ? 'dark' : 'light';
      document.body.dataset.theme = next;
      render3DDonut();
      showToast(next === 'light' ? 'เปลี่ยนเป็นธีมสว่าง' : 'เปลี่ยนเป็นธีมมืด');
    });

    $('#fullscreenBtn')?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    $$('.nav[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.page;
        renderView(page, '', page === 'แดชบอร์ดภาพรวม');
      });
    });

    $$('.nav-sub-item[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        renderView(btn.dataset.page, '');
      });
    });

    $$('.nav-sub-item[data-inv-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        renderView(btn.dataset.invTab, '');
      });
    });

    $$('.top-tab[data-page]').forEach(tab => {
      tab.addEventListener('click', () => {
        const page = tab.dataset.page;
        renderView(page, '', page === 'แดชบอร์ดภาพรวม');
      });
    });

    $$('.inv-tab[data-inv-tab]').forEach(tab => {
      tab.addEventListener('click', () => {
        switchInventoryTab(tab.dataset.invTab);
      });
    });

    $('#inventoryView')?.addEventListener('click', e => {
      const card = e.target.closest('[data-inv-kpi]');
      if (!card) return;
      const key = card.dataset.invKpi;
      invState.kpiFilter = invState.kpiFilter === key ? 'all' : key;
      buildDashboardStyleInventoryCards();
      renderInventoryTable();
    });

    $('#invSearchInput')?.addEventListener('input', e => {
      invState.searchQuery = e.target.value || '';
      renderInventoryTable();
    });

    $('#invFilterResetBtn')?.addEventListener('click', () => {
      invState.kpiFilter = 'all';
      invState.searchQuery = '';
      if ($('#invSearchInput')) $('#invSearchInput').value = '';
      buildDashboardStyleInventoryCards();
      renderInventoryTable();
    });

    $('#invRefreshBtn')?.addEventListener('click', () => {
      loadInventoryData(true);
    });

    $('#invTxForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const code = $('#txItemCode')?.value.trim();
      const type = $('#txType')?.value || 'เบิก';
      const qty = Math.max(1, Number($('#txQty')?.value || 1));
      const borrower = $('#txBorrower')?.value.trim() || '-';

      const target = invState.items.find(i => i.item_code.toLowerCase() === code.toLowerCase());
      if (!target) {
        showToast('ไม่พบรหัสอุปกรณ์นี้ในคลัง');
        return;
      }

      if (type === 'เบิก') {
        if (Number(target.onhand || 0) < qty) {
          showToast('ยอดคงคลังไม่เพียงพอสำหรับการเบิก');
          return;
        }
        target.onhand = Number(target.onhand || 0) - qty;
      } else if (type === 'ยืม') {
        if (Number(target.onhand || 0) < qty) {
          showToast('ยอดคงคลังไม่เพียงพอสำหรับการยืม');
          return;
        }
        target.onhand = Number(target.onhand || 0) - qty;
        target.borrowed_out = Number(target.borrowed_out || 0) + qty;
      } else if (type === 'คืน') {
        const retQty = Math.min(qty, Number(target.borrowed_out || 0));
        target.borrowed_out = Math.max(0, Number(target.borrowed_out || 0) - retQty);
        target.onhand = Number(target.onhand || 0) + (retQty || qty);
      }

      invState.txList.unshift({
        created_at: new Date().toLocaleString('th-TH'),
        item_code: target.item_code,
        tx_type: type,
        qty,
        borrower
      });

      e.target.reset();
      renderInventoryTable();
      renderHistoryTable();
      buildDashboardStyleInventoryCards();
      updateHomeSummary();
      switchInventoryTab('ประวัติเบิก-ยืม-คืน');
      showToast(`บันทึกการ${type}เรียบร้อยแล้ว`);
    });

    $('#invAddForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const code = $('#newItemCode')?.value.trim();
      const name = $('#newItemName')?.value.trim();
      if (!code || !name) return;

      invState.items.push({
        item_code: code,
        item_name: name,
        category: $('#newItemCat')?.value.trim() || 'ทั่วไป',
        onhand: Math.max(0, Number($('#newItemQty')?.value || 0)),
        borrowed_out: 0,
        in_repair: 0,
        min_stock: Math.max(0, Number($('#newItemMin')?.value || 0)),
        unit: $('#newItemUnit')?.value.trim() || 'ชิ้น'
      });

      e.target.reset();
      renderInventoryTable();
      buildDashboardStyleInventoryCards();
      updateHomeSummary();
      switchInventoryTab('อุปกรณ์คงเหลือ');
      showToast('เพิ่มอุปกรณ์เข้าคลังเรียบร้อยแล้ว');
    });

    $('#empReloadBtn')?.addEventListener('click', () => {
      initEmployeeDataTable();
      showToast('รีเฟรชรายชื่อพนักงานแล้ว');
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    renderView('แดชบอร์ดภาพรวม', '', true);
  });
})();
