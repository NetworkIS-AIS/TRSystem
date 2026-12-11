<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BBFMN Portal V.1.0 · Network Workspace</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bai+Jamjuree:wght@400;500;600;700&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Kanit:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&family=Prompt:wght@400;500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
</head>
<body>
  <div class="space-backdrop" aria-hidden="true">
    <div class="liquid-ribbon ribbon-1"></div>
    <div class="liquid-ribbon ribbon-2"></div>
    <div class="nebula-orb orb-a"></div>
    <div class="nebula-orb orb-b"></div>
  </div>
  <div id="stars" aria-hidden="true"></div>

  <!-- LOGIN / RESET SCREEN -->
  <section id="loginScreen" class="login-screen">
    <div class="login-card vision-glass">
      <div>
        <h2 id="authCardTitle">เข้าสู่ระบบ BBFMN Portal V.1.0</h2>
        <p id="authCardSub">Network Workspace · iOS 27 Liquid Glass</p>
      </div>

      <form id="loginForm" class="login-form">
        <div class="emp-field">
          <label for="loginUser">อีเมลผู้ใช้งาน</label>
          <input id="loginUser" type="email" autocomplete="email" placeholder="name@company.com" required />
        </div>
        <div class="emp-field">
          <label for="loginPass">รหัสผ่าน</label>
          <div class="pass-wrap">
            <input id="loginPass" type="password" autocomplete="current-password" placeholder="••••••••" required />
            <button type="button" class="pass-toggle" data-target-pass="loginPass">แสดง</button>
          </div>
        </div>
        <div id="loginError" class="login-error"></div>
        <button type="submit" class="emp-btn-primary" style="justify-content:center;padding:10px 14px;">เข้าสู่ระบบ</button>
        <button type="button" id="openResetViewBtn" class="emp-btn-ghost" style="justify-content:center;">ลืมรหัสผ่าน / ส่งลิงก์รีเซ็ต</button>
      </form>

      <form id="resetRequestForm" class="login-form" style="display:none;">
        <div class="emp-field">
          <label for="resetEmail">อีเมลสำหรับรับลิงก์รีเซ็ตรหัสผ่าน</label>
          <input id="resetEmail" type="email" autocomplete="email" placeholder="name@company.com" required />
        </div>
        <div id="resetRequestError" class="login-error"></div>
        <div id="resetRequestSuccess" style="display:none;color:#6ee7b7;font-size:12px;"></div>
        <button type="submit" id="sendResetLinkBtn" class="emp-btn-primary" style="justify-content:center;">ส่งลิงก์รีเซ็ตรหัสผ่าน</button>
        <button type="button" id="backToLoginBtn" class="emp-btn-ghost" style="justify-content:center;">กลับไปหน้าเข้าสู่ระบบ</button>
      </form>
    </div>
  </section>

  <!-- MAIN PORTAL SHELL -->
  <div id="appShell" class="app-shell locked">
    <aside id="sidebar" class="sidebar vision-glass expanded" aria-label="แถบเมนูหลัก">
      <div id="band" class="band"></div>

      <div class="sb-top">
        <div id="logo" class="logo dock" data-tip="BBFMN Portal V.1.0">
          <div class="face" data-i="leaf"></div>
          <div class="brand-txt">
            <strong>BBFMN Portal V.1.0</strong>
            <span>Network Workspace</span>
          </div>
        </div>
        <button id="toggleSidebarBtn" class="icon-btn" type="button" title="สลับขนาดเมนู" aria-label="สลับขนาดเมนู">
          <span data-i="open"></span>
        </button>
      </div>

      <div class="sb-body">
        <nav id="navs" class="navs">
          <button class="nav dock on" type="button" data-page="แดชบอร์ดภาพรวม">
            <span data-i="home"></span>
            <span class="nav-label">แดชบอร์ดภาพรวม</span>
          </button>

          <button id="inventoryBtn" class="nav dock" type="button" data-page="ระบบคลัง & เบิก-ยืม" aria-expanded="false">
            <span data-i="measure"></span>
            <span class="nav-label">ระบบคลัง &amp; เบิก-ยืม</span>
            <span class="chev" data-i="chevD"></span>
          </button>
          <div id="inventorySub" class="sub-wrap">
            <button class="sub-item" type="button" data-sub="อุปกรณ์คงเหลือ">อุปกรณ์คงเหลือ</button>
            <button class="sub-item" type="button" data-sub="เบิก-ยืม-คืน">เบิก-ยืม-คืน</button>
            <button class="sub-item" type="button" data-sub="ประวัติเบิก-ยืม-คืน">ประวัติเบิก-ยืม-คืน</button>
            <button class="sub-item" type="button" data-sub="เพิ่มอุปกรณ์ในคลัง">เพิ่มอุปกรณ์ในคลัง</button>
          </div>

          <button id="holderBtn" class="nav dock" type="button" data-page="ทะเบียนทรัพย์สิน" aria-expanded="false">
            <span data-i="analyze"></span>
            <span class="nav-label">ทะเบียนทรัพย์สิน</span>
            <span class="chev" data-i="chevD"></span>
          </button>
          <div id="holderSub" class="sub-wrap">
            <button class="sub-item" type="button" data-sub="รายการทรัพย์สิน">รายการทรัพย์สิน</button>
            <button class="sub-item" type="button" data-sub="ผู้ถือครองทรัพย์สิน">ผู้ถือครองทรัพย์สิน</button>
          </div>

          <button id="repairBtn" class="nav dock" type="button" data-page="ระบบส่งซ่อม (Repair)" aria-expanded="false">
            <span data-i="reduce"></span>
            <span class="nav-label">ระบบส่งซ่อม (Repair)</span>
            <span class="chev" data-i="chevD"></span>
          </button>
          <div id="repairSub" class="sub-wrap">
            <button class="sub-item" type="button" data-sub="ใบส่งซ่อม">ใบส่งซ่อม</button>
            <button class="sub-item" type="button" data-sub="สถานะการซ่อม">สถานะการซ่อม</button>
          </div>

          <button id="maintenanceBtn" class="nav dock" type="button" data-page="แผนบำรุงรักษา (PM)" aria-expanded="false">
            <span data-i="bars"></span>
            <span class="nav-label">แผนบำรุงรักษา (PM)</span>
            <span class="chev" data-i="chevD"></span>
          </button>
          <div id="maintenanceSub" class="sub-wrap">
            <button class="sub-item" type="button" data-sub="ตาราง PM รายเดือน">ตาราง PM รายเดือน</button>
            <button class="sub-item" type="button" data-sub="บันทึกตรวจเช็ก">บันทึกตรวจเช็ก</button>
          </div>

          <button class="nav dock" type="button" data-page="เอกสารภายในหน่วยงาน">
            <span data-i="report"></span>
            <span class="nav-label">เอกสารภายในหน่วยงาน</span>
          </button>

          <button class="nav dock" type="button" data-page="รายงาน BBFNM">
            <span data-i="bars"></span>
            <span class="nav-label">รายงาน BBFNM</span>
          </button>

          <button id="dataMgmtBtn" class="nav dock" type="button" data-page="ระบบผู้ดูแล" aria-expanded="false">
            <span data-i="database"></span>
            <span class="nav-label">ระบบผู้ดูแล</span>
            <span class="chev" data-i="chevD"></span>
          </button>
          <div id="dataMgmtSub" class="sub-wrap">
            <button class="sub-item" type="button" data-sub="ข้อมูลพนักงาน">ข้อมูลพนักงาน</button>
          </div>
        </nav>
      </div>

      <!-- SUPABASE STORAGE WIDGET (สีโลโก้ Supabase ล็อกคงที่ ไม่เปลี่ยนตาม Accent) -->
      <div id="pro" class="pro dock" data-tip="Supabase Storage">
        <div class="sb-logo-box" aria-hidden="true">
          <svg class="supabase-mark" viewBox="0 0 109 113" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M63.7076 110.284C60.8481 113.885 55.0502 111.912 54.9813 107.314L53.9738 40.0627L99.1935 40.0627C107.384 40.0627 111.952 49.5228 106.859 55.9374L63.7076 110.284Z" fill="url(#sb_grad_1)"/>
            <path d="M63.7076 110.284C60.8481 113.885 55.0502 111.912 54.9813 107.314L53.9738 40.0627L99.1935 40.0627C107.384 40.0627 111.952 49.5228 106.859 55.9374L63.7076 110.284Z" fill="url(#sb_grad_2)" fill-opacity="0.2"/>
            <path d="M45.317 2.07103C48.1765 -1.53037 53.9745 0.442937 54.0434 5.041L54.4849 72.2922H9.83113C1.64038 72.2922 -2.92775 62.8321 2.1655 56.4175L45.317 2.07103Z" fill="#3ECF8E"/>
            <defs>
              <linearGradient id="sb_grad_1" x1="53.9738" y1="54.974" x2="94.1635" y2="71.8295" gradientUnits="userSpaceOnUse">
                <stop stop-color="#249361"/>
                <stop offset="1" stop-color="#3ECF8E"/>
              </linearGradient>
              <linearGradient id="sb_grad_2" x1="36.1558" y1="30.578" x2="54.4844" y2="65.0806" gradientUnits="userSpaceOnUse">
                <stop/>
                <stop offset="1" stop-opacity="0"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div class="pro-info">
          <strong id="storageTitle">Supabase storage</strong>
          <span id="storageMeta">0.00 / 1.0 GB</span>
        </div>
      </div>

      <div id="meRow" class="me-row">
        <button id="me" class="me dock" type="button" aria-expanded="false">
          <div class="avatar">PT<i></i></div>
          <div class="me-meta">
            <strong id="currentUserName">P.Thapwarit</strong>
            <span id="currentUserRole">STAFF</span>
          </div>
        </button>
        <button id="meDotsBtn" class="icon-btn me-dots" type="button" aria-haspopup="dialog" aria-controls="userMenuModal" title="ตัวเลือกผู้ใช้งาน">⋯</button>
      </div>
    </aside>

    <main class="main-area">
      <header class="topbar vision-glass">
        <div class="topbar-left">
          <button id="csBackHomeBtn" class="icon-btn" type="button" title="กลับแดชบอร์ดภาพรวม">
            <span data-i="home"></span>
          </button>
          <div class="topbar-heading">
            <h1 id="contentTitle">แดชบอร์ดภาพรวม</h1>
            <p id="contentSub">BBFMN Portal V.1.0 · Network Workspace</p>
          </div>

          <nav class="top-tabs" aria-label="ทางลัดด่วน">
            <button type="button" class="top-tab is-active" data-top-jump="แดชบอร์ดภาพรวม">ภาพรวม</button>
            <button type="button" class="top-tab" data-top-jump="อุปกรณ์คงเหลือ">คลังอุปกรณ์</button>
            <button type="button" class="top-tab" data-top-jump="เบิก-ยืม-คืน">เบิก-ยืม</button>
            <button type="button" class="top-tab" data-top-jump="ประวัติเบิก-ยืม-คืน">ประวัติ</button>
          </nav>
        </div>

        <div class="topbar-right">
          <div id="appearanceDropdownWrap" class="appearance-wrap">
            <button id="appearanceToggleBtn" class="top-btn appearance-trigger" type="button" aria-expanded="false" aria-haspopup="true">
              <span class="accent-dot-preview" aria-hidden="true"></span>
              <span id="appearanceBtnLabel">ธีม &amp; ฟอนต์ · Prompt</span>
              <span class="dd-chev" data-i="chevD"></span>
            </button>

            <div id="appearanceMenu" class="appearance-menu vision-glass" role="menu" aria-label="ตั้งค่าสี Accent และฟอนต์">
              <div class="dd-section">
                <div class="dd-title">
                  <span>One Accent Color</span>
                  <strong id="activeAccentName">Cosmic Blue</strong>
                </div>
                <div id="accentPicker" class="accent-grid">
                  <button type="button" class="accent-swatch is-selected" data-accent="#5ba4ff" data-accent-name="Cosmic Blue" style="--sw-color:#5ba4ff;" title="Cosmic Blue"></button>
                  <button type="button" class="accent-swatch" data-accent="#38bdf8" data-accent-name="vision Cyan" style="--sw-color:#38bdf8;" title="vision Cyan"></button>
                  <button type="button" class="accent-swatch" data-accent="#a78bfa" data-accent-name="Nebula Violet" style="--sw-color:#a78bfa;" title="Nebula Violet"></button>
                  <button type="button" class="accent-swatch" data-accent="#34d399" data-accent-name="Aurora Mint" style="--sw-color:#34d399;" title="Aurora Mint"></button>
                  <button type="button" class="accent-swatch" data-accent="#fb923c" data-accent-name="Solar Amber" style="--sw-color:#fb923c;" title="Solar Amber"></button>
                  <button type="button" class="accent-swatch" data-accent="#f472b6" data-accent-name="iOS Coral Pink" style="--sw-color:#f472b6;" title="iOS Coral Pink"></button>
                </div>
              </div>

              <div class="dd-divider"></div>

              <div class="dd-section">
                <div class="dd-title">
                  <span>แบบอักษร (Font Family)</span>
                  <strong id="activeFontName">Prompt</strong>
                </div>
                <div id="fontPicker" class="font-list">
                  <button type="button" class="font-option is-selected" data-font="Prompt" style="font-family:'Prompt',sans-serif;">
                    <span>Prompt (ค่าเริ่มต้น)</span>
                    <small>Aa กขค</small>
                  </button>
                  <button type="button" class="font-option" data-font="Sarabun" style="font-family:'Sarabun',sans-serif;">
                    <span>Sarabun</span>
                    <small>Aa กขค</small>
                  </button>
                  <button type="button" class="font-option" data-font="Kanit" style="font-family:'Kanit',sans-serif;">
                    <span>Kanit</span>
                    <small>Aa กขค</small>
                  </button>
                  <button type="button" class="font-option" data-font="Bai Jamjuree" style="font-family:'Bai Jamjuree',sans-serif;">
                    <span>Bai Jamjuree</span>
                    <small>Aa กขค</small>
                  </button>
                  <button type="button" class="font-option" data-font="IBM Plex Sans Thai" style="font-family:'IBM Plex Sans Thai',sans-serif;">
                    <span>IBM Plex Sans Thai</span>
                    <small>Aa กขค</small>
                  </button>
                  <button type="button" class="font-option" data-font="Noto Sans Thai" style="font-family:'Noto Sans Thai',sans-serif;">
                    <span>Noto Sans Thai</span>
                    <small>Aa กขค</small>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button id="fullscreenBtn" class="top-btn" type="button" aria-pressed="false" title="เต็มหน้าจอ">
            <svg id="fullscreenIcon" viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>
            <span id="fullscreenLabel">Full screen</span>
          </button>

          <button id="logoutTopBtn" class="top-btn danger" type="button">ออกจากระบบ</button>
        </div>
      </header>

      <!-- DASHBOARD VIEW -->
      <section id="homeView" class="view-panel">
        <div class="stats-grid">
          <div class="stat-card vision-glass">
            <small>รายการอุปกรณ์ในคลัง</small>
            <strong id="dashKpiItems">—</strong>
            <span>article_id active</span>
          </div>
          <div class="stat-card vision-glass">
            <small>ยอดคงคลังรวม (onhand)</small>
            <strong id="dashKpiOnhand">—</strong>
            <span>พร้อมใช้งาน</span>
          </div>
          <div class="stat-card vision-glass">
            <small>กำลังยืม / ส่งซ่อม</small>
            <strong id="dashKpiActiveTx">—</strong>
            <span>borrowed &amp; repair</span>
          </div>
          <div class="stat-card vision-glass">
            <small>ประวัติธุรกรรมล่าสุด</small>
            <strong id="dashKpiTxCount">—</strong>
            <span>inventory_transactions</span>
          </div>
        </div>

        <div class="charts-grid">
          <div class="chart-card vision-glass">
            <h3>สัดส่วนสถานะงานระบบ (Liquid Glass 3D)</h3>
            <div class="chart-canvas-wrap" style="display:grid;place-items:center;">
              <svg id="donut3dSvg" viewBox="0 0 320 230" style="width:100%;max-width:340px;height:225px;"></svg>
            </div>
          </div>

          <div class="chart-card vision-glass">
            <h3>แนวโน้มการเบิก-ยืมและส่งซ่อมรายเดือน</h3>
            <div class="chart-canvas-wrap">
              <canvas id="homeBarChart"></canvas>
            </div>
          </div>
        </div>
      </section>

      <!-- INVENTORY VIEW -->
      <section id="inventoryView" class="view-panel" style="display:none;">
        <div class="inv-header-card vision-glass">
          <div class="inv-top-row">
            <div>
              <h3 style="margin:0;font-size:16px;">ระบบคลัง &amp; เบิก-ยืม <span id="invDataSourceBadge" class="emp-code-badge" style="margin-left:8px;">Supabase Live</span></h3>
              <p id="invStatusBanner" style="margin:4px 0 0;font-size:12px;color:var(--text-sub);">กำลังเชื่อมต่อตาราง inventory_items และ inventory_transactions...</p>
            </div>
            <div style="display:flex;gap:8px;">
              <button id="invRefreshBtn" type="button" class="emp-btn-ghost">รีเฟรชข้อมูล</button>
              <button id="invQuickAddBtn" type="button" class="emp-btn-primary">+ เพิ่มอุปกรณ์</button>
            </div>
          </div>

          <div class="inv-tabs">
            <button type="button" class="emp-btn-primary" data-inv-tab="อุปกรณ์คงเหลือ">อุปกรณ์คงเหลือ</button>
            <button type="button" class="emp-btn-ghost" data-inv-tab="เบิก-ยืม-คืน">เบิก-ยืม-คืน</button>
            <button type="button" class="emp-btn-ghost" data-inv-tab="ประวัติเบิก-ยืม-คืน">ประวัติเบิก-ยืม-คืน</button>
            <button type="button" class="emp-btn-ghost" data-inv-tab="เพิ่มอุปกรณ์ในคลัง">เพิ่มอุปกรณ์ในคลัง</button>
          </div>
        </div>

        <div id="invTabStock" class="view-panel">
          <div class="emp-kpi-grid">
            <button type="button" class="emp-kpi-card vision-glass is-active" data-inv-kpi="all">
              <small>รายการอุปกรณ์ทั้งหมด</small>
              <strong id="invKpiTotal">0</strong>
            </button>
            <button type="button" class="emp-kpi-card vision-glass" data-inv-kpi="available">
              <small>ยอดคงคลังรวม (onhand)</small>
              <strong id="invKpiAvailQty">0</strong>
            </button>
            <button type="button" class="emp-kpi-card vision-glass" data-inv-kpi="low">
              <small>ต่ำกว่าจุดสั่งซื้อ (min_stock)</small>
              <strong id="invKpiLow">0</strong>
            </button>
            <button type="button" class="emp-kpi-card vision-glass" data-inv-kpi="borrowed">
              <small>กำลังยืมออก (borrowed_out)</small>
              <strong id="invKpiBorrowed">0</strong>
            </button>
          </div>

          <div class="emp-toolbar-card vision-glass">
            <div class="emp-filter-row">
              <div class="emp-search-box">
                <span data-i="search"></span>
                <input id="invSearchInput" type="search" placeholder="ค้นหา article_id, article_no, article_desc, brand, model, ชั้นวาง..." />
              </div>
              <select id="invCategoryFilter" class="emp-select" style="max-width:220px;">
                <option value="">ทุกกลุ่มอุปกรณ์ (group_name)</option>
              </select>
              <select id="invStockStatusFilter" class="emp-select" style="max-width:190px;">
                <option value="all">ทุกสถานะคงคลัง</option>
                <option value="normal">พร้อมใช้งาน</option>
                <option value="low">สต็อกต่ำ</option>
                <option value="out">หมดคลัง</option>
              </select>
            </div>
          </div>

          <div class="emp-table-card vision-glass">
            <div class="emp-table-wrap">
              <table class="emp-table">
                <thead>
                  <tr>
                    <th>รหัสอุปกรณ์ (article_id)</th>
                    <th>รายละเอียด / ยี่ห้อ &amp; รุ่น</th>
                    <th>กลุ่ม / ประเภท</th>
                    <th>จุดจัดเก็บ (shelf)</th>
                    <th>คงคลัง (onhand)</th>
                    <th>สถานะ</th>
                    <th>ยอดติดตาม (ยืม/ซ่อม/จำหน่าย)</th>
                  </tr>
                </thead>
                <tbody id="invTableBody"></tbody>
              </table>
            </div>
          </div>
        </div>

        <div id="invTabTxForm" class="emp-toolbar-card vision-glass" style="display:none;flex-direction:column;gap:14px;">
          <div>
            <h3 style="margin:0;font-size:15px;">บันทึกธุรกรรมคลัง (inventory_transactions)</h3>
            <p id="invTxStockHint" style="margin:4px 0 0;font-size:12px;color:rgb(var(--accent-rgb));">ยังไม่ได้เลือกรายการอุปกรณ์</p>
          </div>

          <form id="invTxForm" class="emp-form-grid">
            <div class="emp-field">
              <label for="invTxType">ประเภทรายการ (tx_type)</label>
              <select id="invTxType">
                <option value="WITHDRAW">WITHDRAW — เบิกใช้งาน</option>
                <option value="BORROW">BORROW — ยืมใช้งาน</option>
                <option value="RETURN">RETURN — รับคืนเข้าคลัง</option>
                <option value="REPAIR_OUT">REPAIR_OUT — ส่งซ่อม</option>
                <option value="REPAIR_IN">REPAIR_IN — รับกลับจากซ่อม</option>
                <option value="DISPOSE">DISPOSE — จำหน่ายออก</option>
                <option value="ADJUST">ADJUST — ปรับยอดคงคลัง</option>
              </select>
            </div>

            <div class="emp-field">
              <label for="invTxQty">จำนวน (qty)</label>
              <input id="invTxQty" type="number" min="1" value="1" required />
            </div>

            <div class="emp-field span-2">
              <label for="invTxItemSearch">ค้นหาอุปกรณ์ (article_id / article_no / article_desc)</label>
              <input id="invTxItemSearch" type="search" placeholder="พิมพ์รหัสหรือชื่ออุปกรณ์เพื่อกรองรายการ..." />
              <select id="invTxItemSelect" style="margin-top:8px;"></select>
            </div>

            <div class="emp-field span-2">
              <label for="invTxEmpSearch">ค้นหาพนักงาน (emp_id หรือชื่อ-นามสกุล)</label>
              <input id="invTxEmpSearch" type="search" autocomplete="off" placeholder="พิมพ์รหัสพนักงานหรือชื่อ..." />
              <div id="invTxEmpResults" class="emp-search-results"></div>
            </div>

            <div class="emp-field">
              <label for="invTxEmpId">รหัสพนักงาน (employee_id)</label>
              <input id="invTxEmpId" type="text" placeholder="เช่น EMP-001" />
            </div>

            <div class="emp-field">
              <label for="invTxPerson">ชื่อผู้เบิก / ผู้ทำรายการ</label>
              <input id="invTxPerson" type="text" placeholder="ระบุชื่อพนักงาน" />
            </div>

            <div class="emp-field">
              <label for="invTxSite">เลขที่เอกสารอ้างอิง / หน้างาน (ref_doc_no)</label>
              <input id="invTxSite" type="text" placeholder="เช่น DOC-2026-001 หรือ Site BBFNM" />
            </div>

            <div id="invTxDueDateGroup" class="emp-field" style="display:none;">
              <label for="invTxDueDate">กำหนดวันคืน (กรณี BORROW)</label>
              <input id="invTxDueDate" type="date" />
            </div>

            <div class="emp-field span-2">
              <label for="invTxNote">หมายเหตุ (note)</label>
              <textarea id="invTxNote" rows="2" placeholder="รายละเอียดเพิ่มเติม..."></textarea>
            </div>

            <div id="invTxError" class="emp-form-error span-2"></div>

            <div class="span-2" style="display:flex;justify-content:flex-end;gap:10px;">
              <button id="invTxResetBtn" type="button" class="emp-btn-ghost">ล้างฟอร์ม</button>
              <button id="invTxSubmitBtn" type="submit" class="emp-btn-primary">บันทึกรายการ</button>
            </div>
          </form>
        </div>

        <div id="invTabHistory" class="view-panel" style="display:none;">
          <div class="emp-toolbar-card vision-glass">
            <div class="emp-filter-row">
              <div class="emp-search-box">
                <span data-i="search"></span>
                <input id="invHistSearchInput" type="search" placeholder="ค้นหา article_id, employee_id, ref_doc_no, note..." />
              </div>
              <select id="invHistTypeFilter" class="emp-select" style="max-width:230px;">
                <option value="all">ทุกประเภท (tx_type)</option>
                <option value="WITHDRAW">WITHDRAW</option>
                <option value="BORROW">BORROW</option>
                <option value="RETURN">RETURN</option>
                <option value="REPAIR_OUT">REPAIR_OUT</option>
                <option value="REPAIR_IN">REPAIR_IN</option>
                <option value="DISPOSE">DISPOSE</option>
                <option value="ADJUST">ADJUST</option>
              </select>
            </div>
          </div>

          <div class="emp-table-card vision-glass">
            <div class="emp-table-wrap">
              <table class="emp-table">
                <thead>
                  <tr>
                    <th>วัน-เวลา</th>
                    <th>ประเภท (tx_type)</th>
                    <th>อุปกรณ์ (article_id)</th>
                    <th>จำนวน (qty)</th>
                    <th>รหัสพนักงาน (employee_id)</th>
                    <th>เลขที่อ้างอิง (ref_doc_no)</th>
                    <th>หมายเหตุ (note)</th>
                  </tr>
                </thead>
                <tbody id="invHistTableBody"></tbody>
              </table>
            </div>
          </div>
        </div>

        <div id="invTabAddItem" class="emp-toolbar-card vision-glass" style="display:none;flex-direction:column;gap:14px;">
          <div>
            <h3 id="invItemFormTitle" style="margin:0;font-size:15px;">เพิ่มอุปกรณ์ใหม่เข้าคลัง (inventory_items)</h3>
            <p id="invItemFormSub" style="margin:4px 0 0;font-size:12px;color:var(--text-sub);">บันทึกลงตาราง inventory_items บน Supabase</p>
          </div>

          <form id="invAddItemForm" class="emp-form-grid">
            <div class="emp-field">
              <label for="invNewCode">รหัสหลัก (article_id) *</label>
              <input id="invNewCode" type="text" placeholder="เช่น ART-0001" required />
            </div>
            <div class="emp-field">
              <label for="invNewCategory">กลุ่มอุปกรณ์ (group_name) *</label>
              <input id="invNewCategory" type="text" placeholder="เช่น Optical / Network / Power" required />
            </div>
            <div class="emp-field span-2">
              <label for="invNewName">รายละเอียดอุปกรณ์ (article_desc) *</label>
              <input id="invNewName" type="text" placeholder="ระบุชื่อและรายละเอียดอุปกรณ์" required />
            </div>
            <div class="emp-field">
              <label for="invNewBrand">ยี่ห้อ (brand)</label>
              <input id="invNewBrand" type="text" placeholder="เช่น Huawei / Cisco" />
            </div>
            <div class="emp-field">
              <label for="invNewModel">รุ่น (model)</label>
              <input id="invNewModel" type="text" placeholder="ระบุรุ่นอุปกรณ์" />
            </div>
            <div class="emp-field">
              <label for="invNewQty">ยอดคงคลังเริ่มต้น (onhand)</label>
              <input id="invNewQty" type="number" min="0" value="0" required />
            </div>
            <div class="emp-field">
              <label for="invNewMinQty">จุดสั่งซื้อขั้นต่ำ (min_stock)</label>
              <input id="invNewMinQty" type="number" min="0" value="1" required />
            </div>
            <div class="emp-field">
              <label for="invNewUnit">หน่วยนับ (unit)</label>
              <input id="invNewUnit" type="text" value="PC" required />
            </div>
            <div class="emp-field">
              <label for="invNewLocation">ชั้นวาง / แถว (shelf_id / shelf_row)</label>
              <input id="invNewLocation" type="text" placeholder="เช่น SH-01 / R2" />
            </div>

            <div id="invAddItemError" class="emp-form-error span-2"></div>

            <div class="span-2" style="display:flex;justify-content:flex-end;gap:10px;">
              <button id="invAddItemCancelBtn" type="button" class="emp-btn-ghost">ยกเลิก</button>
              <button id="invAddItemSubmitBtn" type="submit" class="emp-btn-primary">บันทึกอุปกรณ์</button>
            </div>
          </form>
        </div>
      </section>

      <!-- EMPLOYEE VIEW -->
      <section id="employeeView" class="view-panel" style="display:none;">
        <div class="emp-toolbar-card vision-glass">
          <div class="inv-top-row">
            <div>
              <h3 style="margin:0;font-size:16px;">ข้อมูลพนักงาน (employees)</h3>
              <p id="empRoleBanner" style="margin:4px 0 0;font-size:12px;color:var(--text-sub);">กำลังตรวจสอบสิทธิ์...</p>
            </div>
            <div style="display:flex;gap:8px;">
              <button id="empRefreshBtn" type="button" class="emp-btn-ghost">รีเฟรช</button>
            </div>
          </div>
        </div>

        <div class="emp-table-card vision-glass">
          <div class="emp-table-wrap">
            <table class="emp-table">
              <thead>
                <tr>
                  <th>รหัส (emp_id)</th>
                  <th>ชื่อ-นามสกุล</th>
                  <th>อีเมล / โทรศัพท์</th>
                  <th>Section / Team</th>
                  <th>Location</th>
                  <th>Role</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody id="empTableBody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- OTHER PAGES VIEW -->
      <section id="otherView" class="view-panel" style="display:none;">
        <div class="inv-header-card vision-glass">
          <h3 id="otherViewTitle" style="margin:0;font-size:17px;">โมดูลระบบ</h3>
          <p style="margin:6px 0 0;font-size:13px;color:var(--text-sub);">BBFMN Portal V.1.0 · Network Workspace</p>
        </div>
      </section>
    </main>
  </div>

  <!-- USER OPTIONS MODAL (ปุ่ม ⋯ ใกล้ User) -->
  <div id="userMenuModal" class="modal-backdrop" aria-hidden="true">
    <div class="modal-card vision-glass user-modal-card">
      <div class="user-modal-head">
        <div class="av" id="modalUserAv">PT</div>
        <div>
          <strong id="modalUserName">P.Thapwarit</strong>
          <span id="modalUserMeta">STAFF · Network Workspace</span>
        </div>
      </div>

      <div class="user-modal-actions">
        <button type="button" id="modalProfileBtn" class="emp-btn-ghost" style="justify-content:flex-start;">ดูข้อมูลโปรไฟล์ผู้ใช้งาน</button>
        <button type="button" id="modalResetPassBtn" class="emp-btn-ghost" style="justify-content:flex-start;">ส่งลิงก์รีเซ็ตรหัสผ่าน</button>
        <button type="button" id="modalSignOutBtn" class="top-btn danger" style="justify-content:flex-start;">ออกจากระบบ</button>
      </div>

      <div class="modal-actions">
        <button type="button" id="closeUserMenuModalBtn" class="emp-btn-primary">ปิดหน้าต่าง</button>
      </div>
    </div>
  </div>

  <div id="toast" class="toast vision-glass"></div>

  <div id="logoutModal" class="modal-backdrop" aria-hidden="true">
    <div class="modal-card vision-glass">
      <h3 style="margin:0;font-size:16px;">ยืนยันการออกจากระบบ</h3>
      <p style="margin:8px 0 0;font-size:13px;color:var(--text-sub);">ต้องการออกจากเซสชัน BBFMN Portal V.1.0 ใช่หรือไม่</p>
      <div class="modal-actions">
        <button id="cancelLogoutBtn" type="button" class="emp-btn-ghost">ยกเลิก</button>
        <button id="confirmLogoutBtn" type="button" class="emp-btn-primary">ยืนยันออกจากระบบ</button>
      </div>
    </div>
  </div>

  <script src="app.js"></script>
</body>
</html>
