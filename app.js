// AuditManage — Complete Interactive Application Controller

(() => {
  const Data = window.AIAuditData;
  const Engine = window.AIAuditEngine;
  const Charts = window.AIAuditCharts;
  const STORAGE_KEY = 'auditmanage_state_v2';
  const LEGACY_STORAGE_KEY = 'ai_audit_state_v1';

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const money = (n, decimals = 0) => {
    const v = Number(n) || 0;
    const sign = v < 0 ? '-' : '';
    return sign + '$' + Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };
  const fmtHour = (hr) => hr === 12 ? '12p' : hr > 12 ? (hr - 12) + 'p' : hr + 'a';
  const fmtBold = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');

  const TAB_META = {
    overview: ['Executive Overview', 'Financial health score, spending habits, payroll ratio, and cracks detected by AI Bo'],
    statements: ['Statements & Bank Audit', 'Upload CSV bank statements (monthly or yearly) — auto-categorized with duplicate & anomaly checks'],
    spreadsheet: ['Spreadsheet Breakdown', 'Interactive finance spreadsheets with category pivots, inline edits, and 1-click CSV exports'],
    payroll: ['Payroll & Missing Roles', 'Calculate payroll spend, check off crucial business positions, and spot high-impact missing hires'],
    scheduler: ['Smart Employee Scheduler', 'Balance shifts to prevent employee burnout and eliminate overstaffed low-demand clock-ins'],
    mileage: ['Gas & Mileage Tracker', 'Log fuel, trips, MPG, and calculate estimated IRS business mileage deductions'],
    taxes: ['Taxes & Write-Offs Center', 'Track Federal, State, SE/Payroll & Sales taxes owed, apply IRS write-off rules, and export CPA packets'],
    efficiency: ['Cost Cuts & Forecast', 'Savings opportunities, subscription auditor, break-even calculator & 6-month cash forecast'],
    aibo: ['AI Bo Assistant', 'Ask live questions about your bank statements, system cracks, payroll, shifts, fuel, and taxes'],
    billing: ['Billing & Payment Portal', 'Manage your 14-day free trial, choose your plan ($20 / $50 / $130), and pay securely via Stripe'],
    team: ['Team & Plan Access', 'Manage your 2-week free trial, $20 / $50 / $130 plan tier, user seats, and role permissions'],
    admin: ['Owner Admin — Users & Revenue', 'View registered users, trials, MRR, configure Stripe Payment Links, and export customer records']
  };

  const QUICK_PROMPTS = [
    'Where are the cracks in my business?',
    'Audit payroll & missing employees',
    'Check employee burnout & schedule',
    'Where can I cut costs right now?',
    'Summarize my gas & mileage',
    'Estimate my tax deductions',
    'How much do I owe in state & federal taxes?'
  ];

  function buildInitialPositions(industryId) {
    const ind = Data.INDUSTRIES[industryId] || Data.INDUSTRIES.restaurant;
    const map = {};
    (ind.positions || []).forEach(p => { map[p.id] = !!p.filled; });
    return map;
  }

  function simpleFallbackHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'fh_' + (h >>> 0).toString(16);
  }

  async function hashPassword(password, salt = 'auditmanage_v1') {
    const input = `${salt}:${password}`;
    try {
      if (window.crypto?.subtle) {
        const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (_) {}
    return simpleFallbackHash(input);
  }

  function daysLeftForAccount(acc) {
    if (!acc || acc.status === 'Paid') return 999;
    if (acc.status === 'Expired' || acc.status === 'Canceled') return 0;
    const end = new Date(acc.trialEndsAt).getTime();
    const diff = Math.ceil((end - Date.now()) / 86400000);
    return Math.max(0, diff);
  }

  function isoDaysFromNow(days) {
    return new Date(Date.now() + days * 86400000).toISOString();
  }

  function defaultState() {
    const industryId = 'restaurant';
    return {
      view: 'landing',
      tab: 'overview',
      industryId,
      period: 'year',
      planId: 'growth',
      trialDaysLeft: 14,
      trialEmail: '',
      currentUserId: null,
      authMode: 'signup',
      authPresetPlan: 'growth',
      adminSearch: '',
      stripeLinks: { starter: '', growth: '', enterprise: '' },
      accounts: [
        {
          id: 'acct_owner',
          username: 'owner',
          email: 'owner@auditmanage.com',
          pwHash: 'OWNER_DEMO_NO_PLAIN',
          isOwnerDemo: true,
          role: 'owner',
          planId: 'enterprise',
          industryId: 'restaurant',
          status: 'Paid',
          createdAt: '2026-12-01',
          lastLogin: '2026-12-31',
          trialEndsAt: isoDaysFromNow(365),
          source: 'Owner Account'
        },
        {
          id: 'acct_demo1',
          username: 'bistro_maya',
          email: 'maya@downtownbistro.com',
          pwHash: 'DEMO_LOCKED',
          role: 'customer',
          planId: 'growth',
          industryId: 'restaurant',
          status: 'Trial',
          createdAt: '2026-12-20',
          lastLogin: '2026-12-30',
          trialEndsAt: isoDaysFromNow(2),
          source: 'Demo Sample'
        },
        {
          id: 'acct_demo2',
          username: 'apex_builders',
          email: 'billing@apexbuilders.co',
          pwHash: 'DEMO_LOCKED',
          role: 'customer',
          planId: 'enterprise',
          industryId: 'construction',
          status: 'Paid',
          createdAt: '2026-11-12',
          lastLogin: '2026-12-31',
          trialEndsAt: isoDaysFromNow(30),
          source: 'Demo Sample'
        },
        {
          id: 'acct_demo3',
          username: 'jordan_solo',
          email: 'jordan@gmail.com',
          pwHash: 'DEMO_LOCKED',
          role: 'customer',
          planId: 'starter',
          industryId: 'personal',
          status: 'Trial',
          createdAt: '2026-12-26',
          lastLogin: '2026-12-29',
          trialEndsAt: isoDaysFromNow(9),
          source: 'Demo Sample'
        }
      ],
      invoices: [
        { id: 'INV-1001', date: '2026-12-12', plan: 'Business Growth ($50/mo)', amount: 50, status: 'Paid', method: 'Stripe Checkout' }
      ],
      transactions: Data.generateSampleTransactions(industryId),
      checkedPositions: buildInitialPositions(industryId),
      employees: JSON.parse(JSON.stringify(Data.INDUSTRIES[industryId].employees)),
      shifts: Data.generateSampleShifts(industryId),
      mileage: Data.generateSampleMileage('business'),
      mileageRate: 0.70,
      team: JSON.parse(JSON.stringify(Data.SAMPLE_TEAM)),
      sheetSubTab: 'summary',
      sheetSearch: '',
      sheetCatFilter: 'all',
      acceptedOpps: {},
      startingCash: 42000,
      revGrowthPct: 4,
      taxSubTab: 'writeoffs',
      taxFilter: 'all',
      taxSettings: {
        entityType: 'sole_prop',
        stateCode: 'GA',
        fedRate: 22,
        stateRate: 5.39,
        seTaxRate: 15.3,
        employerFicaRate: 7.65,
        collectSalesTax: false,
        salesTaxRate: 4.0,
        localOtherOwed: 0,
        vehicleMethod: 'mileage'
      },
      customWriteOffs: [
        { id: 'cw_1', label: 'Home Office Deduction (220 sq ft × $5)', amount: 1100, pct: 100, irsLine: 'Line 30 — Home Office', notes: 'Simplified IRS method' },
        { id: 'cw_2', label: 'Business Cell Phone & Home Internet (60% use)', amount: 2400, pct: 60, irsLine: 'Line 25 — Utilities & Internet', notes: 'Prorated business share' }
      ],
      taxPayments: [
        { id: 'tp_1', date: '2026-06-15', type: 'State', amount: 1850, notes: 'State Dept. of Revenue Q2' }
      ],
      chat: [
        { role: 'bot', text: 'Hey! I\'m **AI Bo**. I\'ve scanned your current statements, roles checklist, shifts, and mileage logs.\n\nAsk me **"Where are the cracks in my business?"**, **"Audit payroll & missing employees"**, or tap any quick prompt below.' }
      ],
      statementMeta: { source: 'Preloaded 12-Month Sample', uploadedAt: '2026-12-31' }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.transactions && Data.INDUSTRIES[parsed.industryId]) {
          const def = defaultState();
          return {
            ...def,
            ...parsed,
            taxSettings: { ...def.taxSettings, ...(parsed.taxSettings || {}) },
            stripeLinks: { ...def.stripeLinks, ...(parsed.stripeLinks || {}) },
            accounts: Array.isArray(parsed.accounts) && parsed.accounts.length ? parsed.accounts : def.accounts,
            invoices: Array.isArray(parsed.invoices) ? parsed.invoices : def.invoices
          };
        }
      }
    } catch (_) {}
    return defaultState();
  }

  function getCurrentUser() {
    if (!state.currentUserId) return null;
    return (state.accounts || []).find(a => a.id === state.currentUserId) || null;
  }

  function isTrialExpired(acc) {
    if (!acc || acc.role === 'owner' || acc.status === 'Paid') return false;
    return acc.status === 'Expired' || acc.status === 'Canceled' || daysLeftForAccount(acc) <= 0;
  }

  let state = loadState();
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function toast(msg) {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3100);
  }

  function downloadFile(filename, content, mime = 'text/csv;charset=utf-8;') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast(`Downloaded ${filename}`);
  }

  function getComputed() {
    const industry = Data.INDUSTRIES[state.industryId] || Data.INDUSTRIES.restaurant;
    const plan = Data.PLANS.find(p => p.id === state.planId) || Data.PLANS[1];
    const audit = Engine.analyzeFinancials(state.transactions, industry, state.period);
    const sched = Engine.analyzeSchedule(state.employees, state.shifts, industry.demandCurve);
    const mileage = Engine.analyzeMileage(state.mileage, state.mileageRate);
    const taxes = Engine.analyzeTaxes(audit, mileage, state.taxSettings, state.customWriteOffs || [], state.taxPayments || [], industry);
    return { industry, plan, audit, sched, mileage, taxes };
  }

  function switchIndustry(industryId, reloadSampleTx = true) {
    if (!Data.INDUSTRIES[industryId]) return;
    const ind = Data.INDUSTRIES[industryId];
    state.industryId = industryId;
    state.checkedPositions = buildInitialPositions(industryId);
    state.employees = JSON.parse(JSON.stringify(ind.employees || []));
    state.shifts = Data.generateSampleShifts(industryId);
    state.mileage = Data.generateSampleMileage(ind.mode);
    if (ind.mode === 'personal') {
      state.taxSettings.entityType = 'personal';
      state.taxSettings.collectSalesTax = false;
    } else if (state.taxSettings.entityType === 'personal') {
      state.taxSettings.entityType = 'sole_prop';
    }
    if (reloadSampleTx) {
      state.transactions = Data.generateSampleTransactions(industryId);
      state.statementMeta = { source: `Sample 12-Mo — ${ind.name}`, uploadedAt: '2026-12-31' };
      state.acceptedOpps = {};
    }
    saveState();
    toast(`Switched to ${ind.name}`);
    renderApp();
  }

  // ======================== LANDING PAGE ========================
  function renderLanding() {
    const indGrid = document.getElementById('landing-industry-grid');
    if (indGrid) {
      indGrid.innerHTML = Object.values(Data.INDUSTRIES).map(ind => `
        <button class="ind-chip" data-launch-industry="${ind.id}">
          <span class="ind-icon">${ind.icon}</span>
          <strong>${esc(ind.name)}</strong>
          <small>${ind.positions.length} checklist items${ind.mode === 'business' ? ` · ${ind.payrollBenchmark[0]}–${ind.payrollBenchmark[1]}% payroll` : ' · Personal mode'}</small>
        </button>
      `).join('');
    }

    const priceGrid = document.getElementById('landing-pricing-grid');
    if (priceGrid) {
      priceGrid.innerHTML = Data.PLANS.map(p => `
        <article class="plan-card ${p.popular ? 'popular' : ''} ${p.id === 'enterprise' ? 'enterprise' : ''}">
          ${p.popular ? '<span class="popular-ribbon">Most Popular</span>' : ''}
          <div class="plan-name">${esc(p.name)}</div>
          <p class="plan-tagline">${esc(p.tagline)}</p>
          <div class="plan-price-row">
            <span class="plan-price">$${p.priceMonthly}</span>
            <span class="plan-meta">/ month</span>
          </div>
          <span class="plan-trial-badge">Includes 2-week (14-day) free trial</span>
          <div class="plan-seats">👥 ${esc(p.userLabel)} · ${esc(p.access)}</div>
          <ul class="plan-features">
            ${p.features.map(f => `<li>${esc(f)}</li>`).join('')}
          </ul>
          <button class="btn ${p.popular ? 'btn-primary' : p.id === 'enterprise' ? 'btn-light' : 'btn-outline'} btn-lg" data-action="open-trial" data-plan="${p.id}">
            ${esc(p.cta)}
          </button>
        </article>
      `).join('');
    }

    const faqList = document.getElementById('landing-faq-list');
    if (faqList) {
      faqList.innerHTML = Data.FAQS.map((f, idx) => `
        <div class="faq-item">
          <button class="faq-q" data-faq="${idx}" aria-expanded="${idx === 0 ? 'true' : 'false'}">
            <span>${esc(f.q)}</span>
            <span>${idx === 0 ? '−' : '+'}</span>
          </button>
          <div class="faq-a" ${idx === 0 ? '' : 'hidden'}>${esc(f.a)}</div>
        </div>
      `).join('');
    }
  }

  function showView(viewName, tabName) {
    const landing = document.getElementById('landing-view');
    const app = document.getElementById('app-view');
    const auth = document.getElementById('auth-view');

    if (viewName === 'app' && !getCurrentUser()) {
      state.view = 'auth';
      if (tabName) state.tab = tabName;
      landing.hidden = true;
      app.hidden = true;
      auth.hidden = false;
      window.scrollTo(0, 0);
      renderAuth();
      saveState();
      return;
    }

    state.view = viewName;
    if (tabName) state.tab = tabName;
    landing.hidden = viewName !== 'landing';
    app.hidden = viewName !== 'app';
    auth.hidden = viewName !== 'auth';
    window.scrollTo(0, 0);
    if (viewName === 'app') renderApp();
    else if (viewName === 'auth') renderAuth();
    saveState();
  }

  // ======================== AUTH GATE (SIGN UP / LOG IN) ========================
  function renderAuth(errorMsg = '') {
    const card = document.getElementById('auth-card');
    if (!card) return;
    const isSignup = state.authMode !== 'login';

    card.innerHTML = `
      <div class="tab-pills" style="margin-bottom:18px;width:100%">
        <button class="tab-pill ${isSignup ? 'active' : ''}" style="flex:1" id="auth-tab-signup">Create Account</button>
        <button class="tab-pill ${!isSignup ? 'active' : ''}" style="flex:1" id="auth-tab-login">Sign In</button>
      </div>
      <h2 style="margin-bottom:4px">${isSignup ? 'Start your 2-week free trial' : 'Welcome back to AuditManage'}</h2>
      <p class="muted" style="font-size:0.86rem;margin-bottom:16px">${isSignup ? 'Create a username & password to access your AuditManage workspace.' : 'Sign in with your username or email and password.'}</p>
      ${errorMsg ? `<div class="auth-error">${esc(errorMsg)}</div>` : ''}
      ${isSignup ? `
        <form id="auth-signup-form">
          <div class="field" style="margin-bottom:10px"><label>Username</label><input type="text" name="username" placeholder="e.g. alex_business" minlength="3" required /></div>
          <div class="field" style="margin-bottom:10px"><label>Email Address</label><input type="email" name="email" placeholder="you@company.com" required /></div>
          <div class="form-grid" style="margin-bottom:10px">
            <div class="field"><label>Password (min 6 chars)</label><input type="password" name="password" minlength="6" required /></div>
            <div class="field"><label>Confirm Password</label><input type="password" name="confirm" minlength="6" required /></div>
          </div>
          <div class="field" style="margin-bottom:10px"><label>Select Plan (14-Day Free Trial)</label>
            <select name="planId">
              ${Data.PLANS.map(p => `<option value="${p.id}" ${p.id === state.authPresetPlan ? 'selected' : ''}>${esc(p.name)} — $${p.priceMonthly}/mo (${esc(p.userLabel)})</option>`).join('')}
            </select>
          </div>
          <div class="field" style="margin-bottom:16px"><label>Business Field or Personal</label>
            <select name="industryId">
              ${Object.values(Data.INDUSTRIES).map(i => `<option value="${i.id}" ${i.id === state.industryId ? 'selected' : ''}>${i.icon} ${esc(i.name)}</option>`).join('')}
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-lg" style="width:100%">Create Account &amp; Start Free Trial →</button>
        </form>
      ` : `
        <form id="auth-login-form">
          <div class="field" style="margin-bottom:10px"><label>Username or Email</label><input type="text" name="identifier" placeholder="username or you@company.com" required /></div>
          <div class="field" style="margin-bottom:16px"><label>Password</label><input type="password" name="password" placeholder="Enter your password" required /></div>
          <button type="submit" class="btn btn-primary btn-lg" style="width:100%">Sign In to Workspace →</button>
        </form>
      `}
      <div class="auth-hint">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <span><strong>Site Owner?</strong> Open your Admin &amp; Stripe setup panel:</span>
          <button type="button" class="btn btn-outline btn-xs" id="btn-owner-demo-login">Log In as Owner (@owner)</button>
        </div>
        <div style="margin-top:8px;font-size:0.74rem;color:var(--muted)">
          <button type="button" class="link-btn" style="text-decoration:underline" id="btn-auth-back">← Back to Website</button>
        </div>
      </div>
    `;

    document.getElementById('auth-tab-signup')?.addEventListener('click', () => { state.authMode = 'signup'; renderAuth(); });
    document.getElementById('auth-tab-login')?.addEventListener('click', () => { state.authMode = 'login'; renderAuth(); });
    document.getElementById('btn-auth-back')?.addEventListener('click', () => showView('landing'));

    document.getElementById('btn-owner-demo-login')?.addEventListener('click', () => {
      const owner = state.accounts.find(a => a.role === 'owner');
      if (owner) {
        owner.lastLogin = new Date().toISOString().slice(0, 10);
        state.currentUserId = owner.id;
        state.planId = owner.planId;
        saveState();
        toast('Signed in as Owner (@owner)');
        showView('app', 'admin');
      }
    });

    document.getElementById('auth-signup-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const username = String(fd.get('username')).trim().toLowerCase();
      const email = String(fd.get('email')).trim().toLowerCase();
      const password = String(fd.get('password'));
      const confirm = String(fd.get('confirm'));
      const planId = String(fd.get('planId'));
      const industryId = String(fd.get('industryId'));

      if (username.length < 3 || !/^[a-z0-9_.-]+$/.test(username)) return renderAuth('Username must be at least 3 chars (letters, numbers, _ . -).');
      if (password !== confirm) return renderAuth('Passwords do not match.');
      if (state.accounts.some(a => a.username.toLowerCase() === username || a.email.toLowerCase() === email)) {
        return renderAuth('That username or email is already registered. Try signing in instead.');
      }
            // Send customer to Stripe Checkout
      const selectedPlan = Data.PLANS.find(p => p.id === planId);

      let stripePlan;

      if (Number(selectedPlan?.priceMonthly) === 20) {
        stripePlan = 'starter';
      } else if (Number(selectedPlan?.priceMonthly) === 50) {
        stripePlan = 'growth';
      } else if (Number(selectedPlan?.priceMonthly) === 130) {
        stripePlan = 'enterprise';
      } else {
        return renderAuth('Unable to identify your selected subscription plan.');
      }

      try {
        const response = await fetch(
          'https://auditmanage-stripe.islandbarnes-press.workers.dev',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              plan: stripePlan,
              email: email
            })
          }
        );

        const result = await response.json();

        if (!response.ok || !result.url) {
          return renderAuth(result.error || 'Unable to connect to Stripe. Please try again.');
        }

        window.location.href = result.url;
        return;

      } catch (error) {
        return renderAuth('Could not connect to Stripe. Please try again.');
      }
      const pwHash = await hashPassword(password);
      const now = new Date().toISOString().slice(0, 10);
      const newAcc = {
        id: 'acct_' + Date.now(),
        username,
        email,
        pwHash,
        role: 'customer',
        planId,
        industryId,
        status: 'Trial',
        createdAt: now,
        lastLogin: now,
        trialEndsAt: isoDaysFromNow(14),
        source: 'Self-Signup'
      };
      state.accounts.unshift(newAcc);
      state.currentUserId = newAcc.id;
      state.planId = planId;
      state.trialEmail = email;
      state.trialDaysLeft = 14;
      const targetPlan = Data.PLANS.find(x => x.id === planId);
      if (targetPlan && state.team.length > targetPlan.maxUsers) state.team = state.team.slice(0, targetPlan.maxUsers);
      saveState();
      switchIndustry(industryId, true);
      showView('app', 'overview');
      toast(`Account @${username} created! Your 14-day free trial has started.`);
    });

    document.getElementById('auth-login-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const ident = String(fd.get('identifier')).trim().toLowerCase();
      const pw = String(fd.get('password'));
      const acc = state.accounts.find(a => a.username.toLowerCase() === ident || a.email.toLowerCase() === ident);
      if (!acc) return renderAuth('No account found with that username or email.');
      if (acc.isOwnerDemo) {
        acc.lastLogin = new Date().toISOString().slice(0, 10);
        state.currentUserId = acc.id;
        state.planId = acc.planId;
        saveState();
        toast(`Welcome back, @${acc.username}!`);
        return showView('app', 'admin');
      }
      const pwHash = await hashPassword(pw);
      if (acc.pwHash !== pwHash) return renderAuth('Incorrect password. Please try again.');
      acc.lastLogin = new Date().toISOString().slice(0, 10);
      state.currentUserId = acc.id;
      state.planId = acc.planId;
      state.trialDaysLeft = daysLeftForAccount(acc);
      state.trialEmail = acc.email;
      saveState();
      toast(`Welcome back, @${acc.username}!`);
      showView('app', isTrialExpired(acc) ? 'billing' : 'overview');
    });
  }

  // ======================== WORKSPACE SHELL ========================
  function syncShellControls(industry, plan) {
    const indSel = document.getElementById('global-industry-select');
    if (indSel) {
      indSel.innerHTML = Object.values(Data.INDUSTRIES).map(i => `<option value="${i.id}" ${i.id === state.industryId ? 'selected' : ''}>${i.icon} ${esc(i.name)}</option>`).join('');
    }
    const perSel = document.getElementById('global-period-select');
    if (perSel) {
      const monthOpts = Data.MONTHS.map((m, idx) => {
        const val = `2026-${String(idx + 1).padStart(2, '0')}`;
        return `<option value="${val}" ${state.period === val ? 'selected' : ''}>${m} 2026 (Month)</option>`;
      }).reverse().join('');
      perSel.innerHTML = `
        <option value="year" ${state.period === 'year' ? 'selected' : ''}>Full Year 2026</option>
        <option value="quarter" ${state.period === 'quarter' ? 'selected' : ''}>Q4 2026 (Oct–Dec)</option>
        ${monthOpts}
      `;
    }

    const curUser = getCurrentUser();
    const daysLeft = curUser ? daysLeftForAccount(curUser) : state.trialDaysLeft;
    state.trialDaysLeft = daysLeft;

    const unameEl = document.getElementById('sidebar-username');
    if (unameEl) unameEl.textContent = curUser ? `@${curUser.username}` : '@guest';
    const uroleEl = document.getElementById('sidebar-user-role');
    if (uroleEl) uroleEl.textContent = curUser?.role === 'owner' ? 'Site Owner (Admin)' : (curUser?.status === 'Paid' ? 'Paid Subscriber' : `${daysLeft}d Trial`);
    const pillEl = document.getElementById('sidebar-trial-pill');
    if (pillEl) {
      pillEl.textContent = curUser?.status === 'Paid' ? 'Active Paid Plan' : isTrialExpired(curUser) ? 'Trial Expired' : `${daysLeft}-Day Free Trial`;
      pillEl.style.background = curUser?.status === 'Paid' ? '#059669' : isTrialExpired(curUser) ? '#DC2626' : '#059669';
    }
    const adminLink = document.getElementById('nav-admin-link');
    if (adminLink) adminLink.hidden = !(curUser?.role === 'owner');

    document.getElementById('sidebar-plan-name').textContent = `${plan.name} · $${plan.priceMonthly}/mo`;
    document.getElementById('sidebar-seat-info').textContent = `${state.team.length} of ${plan.maxUsers} user seat${plan.maxUsers > 1 ? 's' : ''} used`;

    const meta = TAB_META[state.tab] || TAB_META.overview;
    document.getElementById('app-page-title').textContent = meta[0];
    document.getElementById('app-page-subtitle').textContent = meta[1];

    document.querySelectorAll('.side-link[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === state.tab);
    });

    const fab = document.getElementById('aibo-fab');
    if (fab) fab.hidden = state.tab === 'aibo';
  }

  function renderApp() {
    const ctx = getComputed();
    const curUser = getCurrentUser();
    if (isTrialExpired(curUser) && state.tab !== 'billing' && state.tab !== 'admin') {
      state.tab = 'billing';
    }
    syncShellControls(ctx.industry, ctx.plan);
    const root = document.getElementById('app-content');
    if (!root) return;

    switch (state.tab) {
      case 'overview': renderOverview(root, ctx); break;
      case 'statements': renderStatements(root, ctx); break;
      case 'spreadsheet': renderSpreadsheet(root, ctx); break;
      case 'payroll': renderPayroll(root, ctx); break;
      case 'scheduler': renderScheduler(root, ctx); break;
      case 'mileage': renderMileage(root, ctx); break;
      case 'taxes': renderTaxes(root, ctx); break;
      case 'efficiency': renderEfficiency(root, ctx); break;
      case 'aibo': renderAIBoPage(root, ctx); break;
      case 'billing': renderBilling(root, ctx); break;
      case 'team': renderTeam(root, ctx); break;
      case 'admin': renderAdmin(root, ctx); break;
      default: renderOverview(root, ctx);
    }
    renderAIBoDrawerMessages();
  }

  // ======================== TAB 1: OVERVIEW ========================
  function renderOverview(root, { industry, audit, sched, mileage, taxes }) {
    const missingRoles = industry.positions.filter(p => !state.checkedPositions[p.id]);
    const periodLabel = state.period === 'year' ? 'Full Year 2026' : state.period === 'quarter' ? 'Q4 2026' : state.period;

    const monthlySeries = Data.MONTHS.map((m, idx) => {
      const k = `2026-${String(idx + 1).padStart(2, '0')}`;
      const d = audit.byMonth[k] || { income: 0, expense: 0 };
      return { label: m, income: d.income, expense: d.expense };
    });
    const visibleSeries = state.period === 'quarter' ? monthlySeries.slice(9) : state.period.startsWith('2026-') ? monthlySeries.filter((_, i) => `2026-${String(i + 1).padStart(2, '0')}` === state.period) : monthlySeries;

    const cracks = [];
    if (audit.duplicates.length) cracks.push({ cls: 'danger', title: `${audit.duplicates.length} duplicate charge(s) found`, text: `${money(audit.duplicates.reduce((s, d) => s + Math.abs(d.amount), 0), 2)} recoverable on your statement.`, tab: 'statements' });
    if (industry.mode === 'business' && sched.burnoutCount > 0) cracks.push({ cls: 'danger', title: `${sched.burnoutCount} employee burnout alert(s)`, text: `6+ consecutive days or short rest turnaround detected.`, tab: 'scheduler' });
    if (industry.mode === 'business' && sched.monthlyWasteEst > 120) cracks.push({ cls: 'warning', title: `~${money(sched.monthlyWasteEst)}/mo labor waste`, text: `Off-peak shift overlap & overtime detected — auto-optimize available.`, tab: 'scheduler' });
    const flaggedSubs = audit.subscriptions.filter(s => s.flagged).length;
    if (flaggedSubs) cracks.push({ cls: 'warning', title: `${flaggedSubs} overlapping / unused subscriptions`, text: `Audit SaaS & recurring bills to cut waste immediately.`, tab: 'efficiency' });
    if (missingRoles.length) cracks.push({ cls: 'info', title: `${missingRoles.length} crucial ${industry.mode === 'personal' ? 'checklist item(s)' : 'role(s)'} missing`, text: `Top priority: ${missingRoles[0].title}`, tab: 'payroll' });
    if (taxes.balanceRemaining > 500) cracks.push({ cls: 'warning', title: `${money(taxes.balanceRemaining)} est. taxes still owed`, text: `Federal + State + SE/Payroll balance remaining (${money(taxes.writeOffTaxSavings)} saved via write-offs).`, tab: 'taxes' });
    if (!cracks.length) cracks.push({ cls: 'good', title: 'No critical cracks detected', text: 'Your audited systems look clean and balanced.', tab: 'efficiency' });

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span>Total Income</span><span class="badge badge-neutral">${esc(periodLabel)}</span></div>
          <div class="kpi-value text-emerald">${money(audit.totalIncome)}</div>
          <div class="kpi-foot">${money(audit.monthlyRev)}/mo avg · ${audit.txs.length} transactions</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Total Expenses</span></div>
          <div class="kpi-value">${money(audit.totalExpenses)}</div>
          <div class="kpi-foot">${money(audit.monthlyBurn)}/mo avg burn rate</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Net Cash Flow / Profit</span><span class="badge ${audit.profitMargin >= industry.targetMargin ? 'badge-success' : 'badge-warning'}">${audit.profitMargin.toFixed(1)}%</span></div>
          <div class="kpi-value ${audit.netIncome >= 0 ? 'text-emerald' : 'text-rose'}">${money(audit.netIncome)}</div>
          <div class="kpi-foot">Target margin: ${industry.targetMargin}% for ${esc(industry.name)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Savings Found by AuditManage</span><span class="badge badge-success">Actionable</span></div>
          <div class="kpi-value text-emerald">${money(audit.totalPotentialMonthlySavings)}<small style="font-size:0.8rem;color:var(--muted)">/mo</small></div>
          <div class="kpi-foot"><strong>${money(audit.totalPotentialMonthlySavings * 12)}/yr</strong> estimated recovery</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div><h3>Income vs. Expenses</h3><p>Hover any bar to inspect monthly net cash flow</p></div>
            <div class="legend-inline"><span><i style="background:#059669"></i>Income</span><span><i style="background:#0F172A"></i>Expenses</span></div>
          </div>
          <div id="ov-bar-chart"></div>
        </div>
        <div class="card">
          <div class="card-head">
            <div><h3>Spending Breakdown</h3><p>Top categorized habits across your statement</p></div>
            <button class="btn btn-outline btn-xs" data-tab-jump="spreadsheet">Open Spreadsheet</button>
          </div>
          <div id="ov-donut-chart"></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div><h3>System Cracks Flagged by AI Bo</h3><p>Prioritized leaks, burnout risks, and missing roles</p></div>
            <button class="btn btn-primary btn-xs" data-tab-jump="aibo">Ask AI Bo</button>
          </div>
          <div class="alert-list">
            ${cracks.map(c => `
              <div class="alert-item ${c.cls}">
                <div style="flex:1"><strong>${esc(c.title)}</strong><span>${esc(c.text)}</span></div>
                <button class="btn btn-outline btn-xs" data-tab-jump="${c.tab}">Fix →</button>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-head">
            <div><h3>Financial Health Score</h3><p>${esc(industry.icon + ' ' + industry.name)}</p></div>
          </div>
          <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:14px">
            <div id="ov-gauge"></div>
            <div style="flex:1;min-width:160px;font-size:0.84rem;color:var(--text-2)">
              ${industry.mode === 'business'
                ? `<div style="margin-bottom:6px"><strong>Payroll Ratio:</strong> <span class="mono">${audit.payrollPctOfRev.toFixed(1)}%</span> <small>(target ${industry.payrollBenchmark[0]}–${industry.payrollBenchmark[1]}%)</small></div>`
                : `<div style="margin-bottom:6px"><strong>Savings Rate:</strong> <span class="mono">${audit.profitMargin.toFixed(1)}%</span></div>`}
              <div style="margin-bottom:6px"><strong>Deductibles Tagged:</strong> <span class="mono">${money(audit.deductibleTotal)}</span></div>
              <div><strong>Mileage Write-Off:</strong> <span class="mono">${money(mileage.taxDeduction)}</span> <small>(${mileage.bizMiles} mi)</small></div>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-outline btn-sm" data-tab-jump="statements">Upload Bank CSV</button>
            <button class="btn btn-outline btn-sm" data-tab-jump="taxes">Taxes &amp; Write-Offs</button>
            <button class="btn btn-outline btn-sm" id="ov-quick-export">Export Summary CSV</button>
          </div>
        </div>
      </div>
    `;

    Charts.barComparison(document.getElementById('ov-bar-chart'), visibleSeries);
    Charts.donutChart(document.getElementById('ov-donut-chart'), audit.categories, 'Total Spend');
    Charts.healthGauge(document.getElementById('ov-gauge'), audit.score);

    document.getElementById('ov-quick-export')?.addEventListener('click', () => exportCategorySummaryCSV(audit, industry));
  }

  // ======================== TAB 2: STATEMENTS & AUDIT ========================
  function renderStatements(root, { industry, audit }) {
    root.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div><h3>Upload Your Bank Statement</h3><p>Currently loaded: <strong>${esc(state.statementMeta.source)}</strong> (${state.transactions.length} transactions)</p></div>
          </div>
          <div class="dropzone" id="csv-dropzone">
            <div style="font-size:2rem">📥</div>
            <h3>Drag &amp; drop a bank statement CSV here</h3>
            <p>Supports Chase, Bank of America, Wells Fargo, Amex, Capital One, Mercury, Stripe &amp; generic Date / Description / Amount CSVs. Parsed 100% locally in your browser.</p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
              <label class="btn btn-primary btn-sm" style="cursor:pointer">
                Choose CSV File
                <input type="file" id="csv-file-input" accept=".csv,text/csv" hidden />
              </label>
              <button class="btn btn-outline btn-sm" id="btn-download-template">Download Sample CSV Template</button>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;align-items:center">
            <span class="muted" style="font-size:0.8rem">Or reload sample statements:</span>
            <button class="btn btn-outline btn-xs" id="btn-load-biz">12-Mo Business Sample</button>
            <button class="btn btn-outline btn-xs" id="btn-load-personal">12-Mo Individual Sample</button>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><div><h3>Automated Statement Audit Checks</h3><p>Duplicates, unrecognized fees &amp; categorization coverage</p></div></div>
          <div class="kpi-grid" style="grid-template-columns:1fr 1fr;margin-bottom:12px">
            <div class="kpi-card" style="padding:12px">
              <div class="kpi-label">Duplicate Charges</div>
              <div class="kpi-value ${audit.duplicates.length ? 'text-rose' : 'text-emerald'}" style="font-size:1.3rem">${audit.duplicates.length}</div>
              <div class="kpi-foot">${money(audit.duplicates.reduce((s, d) => s + Math.abs(d.amount), 0), 2)} flagged</div>
            </div>
            <div class="kpi-card" style="padding:12px">
              <div class="kpi-label">Unusual / Fee Spikes</div>
              <div class="kpi-value ${audit.anomalies.length ? 'text-amber' : 'text-emerald'}" style="font-size:1.3rem">${audit.anomalies.length}</div>
              <div class="kpi-foot">Auto-flagged for review</div>
            </div>
          </div>
          <div class="alert-list">
            ${audit.duplicates.map(d => `<div class="alert-item danger"><div><strong>Duplicate: ${esc(d.merchant)}</strong><span>${d.date} · <span class="mono">${money(Math.abs(d.amount), 2)}</span> — ${esc(d.reason)}</span></div></div>`).join('')}
            ${audit.anomalies.map(a => `<div class="alert-item warning"><div><strong>Unusual: ${esc(a.merchant)}</strong><span>${a.date} · <span class="mono">${money(Math.abs(a.amount), 2)}</span> — ${esc(a.reason)}</span></div></div>`).join('')}
            ${!audit.duplicates.length && !audit.anomalies.length ? '<div class="alert-item good"><div><strong>Clean Statement</strong><span>No duplicates or unusual fee spikes detected in this period.</span></div></div>' : ''}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div><h3>Audit Spending Category Summary (${esc(industry.name)})</h3><p>Auto-grouped from your bank statement across every spending habit</p></div>
          <button class="btn btn-primary btn-sm" data-tab-jump="spreadsheet">Edit &amp; Export Spreadsheet →</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Category</th><th class="text-right">Transactions</th><th class="text-right">Total Spend</th><th class="text-right">Monthly Avg</th><th class="text-right">% of Expenses</th><th>Share</th></tr></thead>
            <tbody>
              ${audit.categories.map(c => `
                <tr>
                  <td><strong>${c.icon} ${esc(c.label)}</strong></td>
                  <td class="text-right mono">${c.count}</td>
                  <td class="text-right mono"><strong>${money(c.total, 2)}</strong></td>
                  <td class="text-right mono">${money(c.monthlyAvg, 2)}</td>
                  <td class="text-right mono">${c.pct.toFixed(1)}%</td>
                  <td style="width:160px"><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, c.pct)}%;background:${c.color}"></div></div></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const dz = document.getElementById('csv-dropzone');
    const fi = document.getElementById('csv-file-input');
    const handleFile = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = Engine.parseCSVText(String(reader.result || ''), file.name);
        if (res.error) { toast(res.error); return; }
        state.transactions = res.transactions;
        state.period = 'year';
        state.statementMeta = { source: `Uploaded: ${file.name}`, uploadedAt: new Date().toISOString().slice(0, 10) };
        saveState();
        toast(`Imported & audited ${res.transactions.length} transactions from ${file.name}!`);
        renderApp();
      };
      reader.readAsText(file);
    };
    dz?.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
    dz?.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz?.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('dragover'); handleFile(e.dataTransfer.files[0]); });
    fi?.addEventListener('change', e => handleFile(e.target.files[0]));

    document.getElementById('btn-download-template')?.addEventListener('click', () => {
      const sample = Engine.toCSV(
        ['Date', 'Description', 'Amount', 'Category'],
        [
          ['2026-12-01', 'Stripe Sales Deposit', '12450.00', 'revenue'],
          ['2026-12-03', 'Whole Foods Market', '-214.65', 'grocery'],
          ['2026-12-05', 'Shell Gas Station', '-68.40', 'fuel_gas'],
          ['2026-12-07', 'Staples Office Supplies', '-142.10', 'office_supplies'],
          ['2026-12-10', 'Bistro Dinner & Movie', '-98.50', 'entertainment'],
          ['2026-12-12', 'Delta Air Lines', '-410.00', 'travel'],
          ['2026-12-14', 'Gusto Payroll Run', '-6820.00', 'payroll'],
          ['2026-12-16', 'Amazon Retail Shopping', '-129.99', 'shopping']
        ]
      );
      downloadFile('auditmanage-statement-template.csv', sample);
    });
    document.getElementById('btn-load-biz')?.addEventListener('click', () => switchIndustry(industry.mode === 'business' ? state.industryId : 'restaurant', true));
    document.getElementById('btn-load-personal')?.addEventListener('click', () => switchIndustry('personal', true));
  }

  // ======================== TAB 3: SPREADSHEET BREAKDOWN ========================
  function exportCategorySummaryCSV(audit, industry) {
    const csv = Engine.toCSV(
      ['Category', 'Transactions', 'Total Spend', 'Monthly Avg', 'Percent of Expenses', 'Tax Deductible Total'],
      audit.categories.map(c => [c.label, c.count, c.total.toFixed(2), c.monthlyAvg.toFixed(2), c.pct.toFixed(1) + '%', c.deductible.toFixed(2)])
    );
    downloadFile(`auditmanage-category-breakdown-${industry.id}-${state.period}.csv`, csv);
  }

  function exportLedgerCSV(txs, industry) {
    const csv = Engine.toCSV(
      ['Date', 'Merchant / Description', 'Category', 'Account', 'Amount', 'Tax Deductible', 'Notes'],
      txs.map(t => [t.date, t.merchant, Data.CATEGORIES[t.category]?.label || t.category, t.account, t.amount.toFixed(2), t.deductible ? 'Yes' : 'No', t.notes || ''])
    );
    downloadFile(`auditmanage-ledger-${industry.id}-${state.period}.csv`, csv);
  }

  function exportPivotCSV(audit, industry) {
    const header = ['Category', ...Data.MONTHS.map(m => m + ' 2026'), 'Annual Total'];
    const rows = audit.categories.map(c => {
      const vals = Data.MONTHS.map((_, i) => (audit.byMonth[`2026-${String(i + 1).padStart(2, '0')}`]?.cats[c.id] || 0).toFixed(2));
      return [c.label, ...vals, c.total.toFixed(2)];
    });
    downloadFile(`auditmanage-monthly-pivot-${industry.id}.csv`, Engine.toCSV(header, rows));
  }

  function renderSpreadsheet(root, { industry, audit }) {
    const catOpts = Object.values(Data.CATEGORIES).map(c => `<option value="${c.id}" ${state.sheetCatFilter === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('');
    let filtered = audit.txs.filter(t => {
      if (state.sheetCatFilter !== 'all' && t.category !== state.sheetCatFilter) return false;
      if (state.sheetSearch && !(t.merchant + ' ' + (t.notes || '')).toLowerCase().includes(state.sheetSearch.toLowerCase())) return false;
      return true;
    });

    let bodyHTML = '';
    if (state.sheetSubTab === 'summary') {
      bodyHTML = `
        <div class="table-scroll">
          <table class="data-table spreadsheet-table">
            <thead><tr><th>Row</th><th>Spending Category</th><th class="text-right">Count</th><th class="text-right">Total Spend</th><th class="text-right">Monthly Avg</th><th class="text-right">% Share</th><th class="text-right">Tax Deductible</th></tr></thead>
            <tbody>
              ${audit.categories.map((c, idx) => `
                <tr>
                  <td class="mono muted">${idx + 1}</td>
                  <td><strong>${c.icon} ${esc(c.label)}</strong></td>
                  <td class="text-right mono">${c.count}</td>
                  <td class="text-right mono"><strong>${money(c.total, 2)}</strong></td>
                  <td class="text-right mono">${money(c.monthlyAvg, 2)}</td>
                  <td class="text-right mono">${c.pct.toFixed(1)}%</td>
                  <td class="text-right mono text-emerald">${money(c.deductible, 2)}</td>
                </tr>
              `).join('')}
              <tr style="background:#F8FAFC;font-weight:700">
                <td>—</td><td>TOTAL EXPENSES</td>
                <td class="text-right mono">${audit.txs.filter(t => t.amount < 0).length}</td>
                <td class="text-right mono">${money(audit.totalExpenses, 2)}</td>
                <td class="text-right mono">${money(audit.monthlyBurn, 2)}</td>
                <td class="text-right mono">100.0%</td>
                <td class="text-right mono text-emerald">${money(audit.deductibleTotal, 2)}</td>
              </tr>
            </tbody>
          </table>
        </div>`;
    } else if (state.sheetSubTab === 'pivot') {
      bodyHTML = `
        <div class="table-scroll">
          <table class="data-table spreadsheet-table">
            <thead>
              <tr><th>Category</th>${Data.MONTHS.map(m => `<th class="text-right">${m}</th>`).join('')}<th class="text-right">Total</th></tr>
            </thead>
            <tbody>
              ${audit.categories.map(c => `
                <tr>
                  <td><strong>${esc(c.label)}</strong></td>
                  ${Data.MONTHS.map((_, i) => {
                    const v = audit.byMonth[`2026-${String(i + 1).padStart(2, '0')}`]?.cats[c.id] || 0;
                    return `<td class="text-right mono" style="${v === 0 ? 'color:#CBD5E1' : ''}">${v === 0 ? '—' : money(v)}</td>`;
                  }).join('')}
                  <td class="text-right mono"><strong>${money(c.total)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>`;
    } else {
      bodyHTML = `
        <div class="table-scroll">
          <table class="data-table spreadsheet-table">
            <thead><tr><th>Date</th><th>Merchant / Description</th><th>Category (Editable)</th><th>Account</th><th class="text-right">Amount</th><th style="text-align:center">Tax Ded.</th><th></th></tr></thead>
            <tbody>
              ${filtered.slice(0, 120).map(t => `
                <tr>
                  <td class="mono">${esc(t.date)}</td>
                  <td><strong>${esc(t.merchant)}</strong>${t.notes ? `<div class="muted" style="font-size:0.74rem">${esc(t.notes)}</div>` : ''}</td>
                  <td>
                    <select class="inline-select" data-tx-cat="${t.id}">
                      ${Object.values(Data.CATEGORIES).map(c => `<option value="${c.id}" ${c.id === t.category ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
                    </select>
                  </td>
                  <td class="muted" style="font-size:0.78rem">${esc(t.account)}</td>
                  <td class="text-right mono ${t.amount >= 0 ? 'text-emerald' : ''}"><strong>${t.amount >= 0 ? '+' : ''}${money(t.amount, 2)}</strong></td>
                  <td style="text-align:center"><input type="checkbox" data-tx-ded="${t.id}" ${t.deductible ? 'checked' : ''} aria-label="Tax deductible" /></td>
                  <td><button class="icon-btn" style="color:var(--rose)" data-tx-del="${t.id}" title="Delete row">✕</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${filtered.length > 120 ? `<p class="muted" style="font-size:0.78rem;margin:10px 0 0">Showing first 120 of ${filtered.length} rows. Export CSV to download all ${filtered.length} rows.</p>` : ''}`;
    }

    root.innerHTML = `
      <div class="card">
        <div class="toolbar-row">
          <div class="tab-pills">
            <button class="tab-pill ${state.sheetSubTab === 'summary' ? 'active' : ''}" data-sheet-tab="summary">Category Summary</button>
            <button class="tab-pill ${state.sheetSubTab === 'pivot' ? 'active' : ''}" data-sheet-tab="pivot">Month × Category Pivot</button>
            <button class="tab-pill ${state.sheetSubTab === 'ledger' ? 'active' : ''}" data-sheet-tab="ledger">Full Ledger (${filtered.length})</button>
          </div>
          <div class="spacer"></div>
          <button class="btn btn-outline btn-sm" id="btn-add-tx">+ Add Entry</button>
          <button class="btn btn-primary btn-sm" id="btn-export-sheet">⬇ Export Active CSV</button>
          <button class="btn btn-outline btn-sm" id="btn-export-tax">Tax Deductions CSV</button>
        </div>

        ${state.sheetSubTab === 'ledger' ? `
          <div class="toolbar-row">
            <input type="search" id="sheet-search" placeholder="Search merchant or note…" value="${esc(state.sheetSearch)}" />
            <select id="sheet-cat-filter"><option value="all">All Categories</option>${catOpts}</select>
          </div>
        ` : ''}

        ${bodyHTML}
      </div>
    `;

    root.querySelectorAll('[data-sheet-tab]').forEach(b => b.addEventListener('click', () => { state.sheetSubTab = b.dataset.sheetTab; renderApp(); }));
    document.getElementById('sheet-search')?.addEventListener('input', e => { state.sheetSearch = e.target.value; renderApp(); });
    document.getElementById('sheet-cat-filter')?.addEventListener('change', e => { state.sheetCatFilter = e.target.value; renderApp(); });
    document.getElementById('btn-export-sheet')?.addEventListener('click', () => {
      if (state.sheetSubTab === 'summary') exportCategorySummaryCSV(audit, industry);
      else if (state.sheetSubTab === 'pivot') exportPivotCSV(audit, industry);
      else exportLedgerCSV(filtered, industry);
    });
    document.getElementById('btn-export-tax')?.addEventListener('click', () => {
      exportLedgerCSV(audit.txs.filter(t => t.deductible && t.amount < 0), industry);
    });
    document.getElementById('btn-add-tx')?.addEventListener('click', openAddTxModal);

    root.querySelectorAll('[data-tx-cat]').forEach(sel => {
      sel.addEventListener('change', () => {
        const tx = state.transactions.find(x => x.id === sel.dataset.txCat);
        if (tx) { tx.category = sel.value; saveState(); toast('Category updated'); renderApp(); }
      });
    });
    root.querySelectorAll('[data-tx-ded]').forEach(chk => {
      chk.addEventListener('change', () => {
        const tx = state.transactions.find(x => x.id === chk.dataset.txDed);
        if (tx) { tx.deductible = chk.checked; saveState(); renderApp(); }
      });
    });
    root.querySelectorAll('[data-tx-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.transactions = state.transactions.filter(x => x.id !== btn.dataset.txDel);
        saveState(); toast('Transaction removed'); renderApp();
      });
    });
  }

  // ======================== TAB 4: PAYROLL & MISSING ROLES ========================
  function renderPayroll(root, { industry, audit, sched }) {
    const filledCount = industry.positions.filter(p => state.checkedPositions[p.id]).length;
    const totalCount = industry.positions.length;
    const fillPct = totalCount ? Math.round((filledCount / totalCount) * 100) : 0;
    const missing = industry.positions.filter(p => !state.checkedPositions[p.id]);
    const estMissingCost = missing.reduce((s, r) => s + (r.estMonthlyPay || 0), 0);
    const [minP, maxP] = industry.payrollBenchmark;
    const pStatus = audit.payrollPctOfRev > maxP ? 'badge-danger' : audit.payrollPctOfRev < minP ? 'badge-warning' : 'badge-success';

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span>Payroll Paid (Period)</span></div>
          <div class="kpi-value">${money(audit.totalPayroll)}</div>
          <div class="kpi-foot">${industry.mode === 'personal' ? 'Personal mode — switch to business field for payroll' : `${money(audit.totalPayroll / audit.monthsCovered)}/mo average`}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Payroll % of Revenue</span>${industry.mode === 'business' ? `<span class="badge ${pStatus}">${minP}–${maxP}% target</span>` : ''}</div>
          <div class="kpi-value ${industry.mode === 'business' && audit.payrollPctOfRev > maxP ? 'text-rose' : ''}">${industry.mode === 'business' ? audit.payrollPctOfRev.toFixed(1) + '%' : 'N/A'}</div>
          <div class="kpi-foot">${industry.mode === 'business' ? (audit.payrollPctOfRev > maxP ? 'Above target — check Smart Scheduler' : 'Healthy payroll ratio') : 'No payroll in personal mode'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Positions Filled</span><span class="badge badge-info">${fillPct}%</span></div>
          <div class="kpi-value">${filledCount} / ${totalCount}</div>
          <div class="progress-track" style="margin-top:6px"><div class="progress-fill" style="width:${fillPct}%;background:#059669"></div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Scheduled Weekly Labor</span></div>
          <div class="kpi-value">${money(sched.totalWeeklyCost)}<small style="font-size:0.78rem;color:var(--muted)">/wk</small></div>
          <div class="kpi-foot">${sched.totalWeeklyHours} hrs · ${sched.totalOTHours}h overtime</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-head">
          <div>
            <h3>Select Your Field of Business</h3>
            <p>Tailors crucial positions checklist, payroll benchmarks, and demand-based schedules automatically</p>
          </div>
        </div>
        <div class="industry-chips">
          ${Object.values(Data.INDUSTRIES).map(ind => `
            <button class="ind-chip" style="${ind.id === state.industryId ? 'border-color:var(--emerald);background:#F0FDF4' : ''}" data-pick-ind="${ind.id}">
              <span class="ind-icon">${ind.icon}</span>
              <strong>${esc(ind.name)}</strong>
              <small>${ind.positions.length} roles</small>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div><h3>Crucial Positions Checklist — ${esc(industry.name)}</h3><p>Check every role you currently have filled to uncover operational gaps</p></div>
            <span class="badge ${missing.length ? 'badge-warning' : 'badge-success'}">${missing.length} Missing</span>
          </div>
          <div class="alert-list">
            ${industry.positions.map(p => {
              const filled = !!state.checkedPositions[p.id];
              const prBadge = p.priority === 'Critical' ? 'badge-danger' : p.priority === 'High' ? 'badge-warning' : 'badge-neutral';
              return `
                <label class="checklist-item ${filled ? 'filled' : ''}">
                  <input type="checkbox" data-role-chk="${p.id}" ${filled ? 'checked' : ''} />
                  <div class="checklist-body">
                    <div class="checklist-head">
                      <strong>${esc(p.title)}</strong>
                      <span class="badge badge-neutral">${esc(p.dept)}</span>
                      <span class="badge ${prBadge}">${esc(p.priority)}</span>
                      ${p.estMonthlyPay ? `<span class="mono muted" style="font-size:0.75rem;margin-left:auto">~${money(p.estMonthlyPay)}/mo</span>` : ''}
                    </div>
                    <p>${esc(p.whyNeeded)}</p>
                    ${!filled ? `<div class="checklist-crack">⚠ Risk if missing: ${esc(p.systemCrack)}</div>` : ''}
                  </div>
                </label>
              `;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><div><h3>AI Hiring &amp; Payroll Suggestions</h3><p>Prioritized recommendations for missing crucial roles</p></div></div>
          ${missing.length ? `
            <div class="alert-item info" style="margin-bottom:12px">
              <div>
                <strong>Estimated Budget to Fill All Missing Roles: <span class="mono">${money(estMissingCost)}/mo</span></strong>
                <span>Offset part of this cost first by reclaiming <span class="mono"><strong>${money(sched.monthlyWasteEst)}/mo</strong></span> in overstaffed hours and <span class="mono"><strong>${money(audit.totalPotentialMonthlySavings)}/mo</strong></span> in audit savings.</span>
              </div>
            </div>
            <div class="alert-list">
              ${missing.slice(0, 5).map((r, i) => `
                <div class="alert-item ${r.priority === 'Critical' ? 'danger' : 'warning'}">
                  <div>
                    <strong>#${i + 1} Priority: ${esc(r.title)}</strong>
                    <span>${esc(r.systemCrack)}</span>
                    ${r.estMonthlyPay ? `<div style="margin-top:4px;font-size:0.76rem">Suggested starting budget: <strong class="mono">${money(r.estMonthlyPay)}/mo</strong> (consider part-time/fractional first if payroll ratio is high)</div>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `<div class="alert-item good"><div><strong>All Crucial Positions Filled!</strong><span>Your core org chart is covered. Focus on burnout prevention and cross-training in Smart Scheduler.</span></div></div>`}
          <div style="margin-top:14px">
            <button class="btn btn-primary btn-sm" data-tab-jump="scheduler">Optimize Employee Schedules →</button>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-pick-ind]').forEach(btn => btn.addEventListener('click', () => switchIndustry(btn.dataset.pickInd, true)));
    root.querySelectorAll('[data-role-chk]').forEach(chk => {
      chk.addEventListener('change', () => {
        state.checkedPositions[chk.dataset.roleChk] = chk.checked;
        saveState();
        renderApp();
      });
    });
  }

  // ======================== TAB 5: SMART SCHEDULER ========================
  function renderScheduler(root, { industry, sched }) {
    if (industry.mode === 'personal' || !state.employees.length) {
      root.innerHTML = `
        <div class="card" style="text-align:center;padding:48px 24px">
          <div style="font-size:2.4rem;margin-bottom:10px">🗓️</div>
          <h3>Smart Scheduling is for Business Accounts</h3>
          <p class="muted">Switch to any business industry field (Restaurant, Retail, Construction, Healthcare, Agency, etc.) to unlock burnout protection and labor-cost optimization.</p>
          <button class="btn btn-primary" id="btn-switch-biz-sched">Switch to Restaurant &amp; Hospitality Demo</button>
        </div>`;
      document.getElementById('btn-switch-biz-sched')?.addEventListener('click', () => switchIndustry('restaurant', true));
      return;
    }

    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span>Weekly Labor Cost</span></div>
          <div class="kpi-value">${money(sched.totalWeeklyCost)}</div>
          <div class="kpi-foot">~${money(sched.totalWeeklyCost * 4.33)}/mo projected</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Overtime Hours / Wk</span></div>
          <div class="kpi-value ${sched.totalOTHours > 0 ? 'text-amber' : 'text-emerald'}">${sched.totalOTHours}h</div>
          <div class="kpi-foot">${sched.totalOTHours > 0 ? '1.5× rate premium eating budget' : 'Zero overtime — optimal!'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Burnout Risk Staff</span></div>
          <div class="kpi-value ${sched.burnoutCount > 0 ? 'text-rose' : 'text-emerald'}">${sched.burnoutCount}</div>
          <div class="kpi-foot">Checks 40h+, 6-day streaks &amp; &lt;10h rest</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Est. Monthly Waste</span></div>
          <div class="kpi-value ${sched.monthlyWasteEst > 100 ? 'text-rose' : 'text-emerald'}">${money(sched.monthlyWasteEst)}</div>
          <div class="kpi-foot">${sched.wasteHoursPerWeek} slow-hour overlap hrs/wk</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div><h3>Demand Curve vs. Slow-Day Staffing (Tue/Wed)</h3><p>Red bars mark hours where too many staff are clocked in for low demand</p></div>
            <div class="legend-inline"><span><i style="background:#DC2626"></i>Overstaffed</span><span><i style="background:#059669"></i>Demand %</span></div>
          </div>
          <div id="sched-demand-chart"></div>
        </div>
        <div class="card">
          <div class="card-head">
            <div><h3>Burnout &amp; Cost Alerts</h3><p>Live diagnostic from your current shift grid</p></div>
            <button class="btn btn-primary btn-sm" id="btn-auto-opt">✨ Auto-Optimize Schedule</button>
          </div>
          <div class="alert-list">
            ${sched.alerts.length ? sched.alerts.map(a => `<div class="alert-item ${a.type === 'danger' ? 'danger' : 'warning'}"><div><span>${esc(a.text)}</span></div></div>`).join('') : '<div class="alert-item good"><div><strong>Schedule Optimized!</strong><span>Zero burnout risks, zero overtime, and staffing aligns tightly with peak demand.</span></div></div>'}
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-head">
          <div><h3>Weekly Employee Shift Grid</h3><p>Add shifts or remove overlaps to balance workload and cut wasted payroll</p></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-outline btn-sm" id="btn-add-shift">+ Add Shift</button>
            <button class="btn btn-outline btn-sm" id="btn-reset-sched">Reset Demo</button>
            <button class="btn btn-outline btn-sm" id="btn-export-sched">⬇ Export Schedule CSV</button>
          </div>
        </div>
        <div class="table-scroll">
          <table class="shift-grid">
            <thead>
              <tr><th>Employee / Risk</th>${days.map(d => `<th>${d}</th>`).join('')}<th>Hrs / Cost</th></tr>
            </thead>
            <tbody>
              ${sched.empStats.map(es => {
                const riskCls = es.risk === 'High' ? 'badge-danger' : es.risk === 'Moderate' ? 'badge-warning' : 'badge-success';
                return `
                  <tr>
                    <td>
                      <strong>${esc(es.emp.name)}</strong>
                      <div class="muted" style="font-size:0.74rem">${esc(es.emp.role)} · $${es.emp.hourlyRate}/hr</div>
                      <span class="badge ${riskCls}" style="margin-top:4px">${es.risk} Burnout (${es.burnoutScore})</span>
                    </td>
                    ${days.map(day => {
                      const list = es.shifts.filter(s => s.day === day);
                      return `<td>${list.map(sh => {
                        const cls = es.risk === 'High' ? 'risk' : es.otHours > 0 ? 'warn' : '';
                        return `<div class="shift-chip ${cls}"><span>${fmtHour(sh.start)}–${fmtHour(sh.end)}</span><button data-del-shift="${sh.id}" title="Remove shift">×</button></div>`;
                      }).join('')}</td>`;
                    }).join('')}
                    <td class="mono" style="font-size:0.8rem">
                      <strong>${es.totalHours}h</strong>${es.otHours ? ` <span class="text-rose">(${es.otHours} OT)</span>` : ''}
                      <div class="muted">${money(es.weeklyCost)}/wk</div>
                      <div class="muted" style="font-size:0.71rem">${es.maxStreak}d streak</div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    Charts.demandVsStaff(document.getElementById('sched-demand-chart'), sched.hourlyStaff);

    document.getElementById('btn-auto-opt')?.addEventListener('click', () => {
      const beforeCost = sched.totalWeeklyCost;
      state.shifts = Engine.optimizeSchedule(state.employees, industry);
      saveState();
      const after = Engine.analyzeSchedule(state.employees, state.shifts, industry.demandCurve);
      const savedMo = Math.round((beforeCost - after.totalWeeklyCost) * 4.33);
      toast(`Optimized! Burnout risks → ${after.burnoutCount}, OT → ${after.totalOTHours}h${savedMo > 0 ? `, saving ~${money(savedMo)}/mo` : ''}.`);
      renderApp();
    });
    document.getElementById('btn-reset-sched')?.addEventListener('click', () => {
      state.shifts = Data.generateSampleShifts(state.industryId);
      saveState(); toast('Demo schedule restored'); renderApp();
    });
    document.getElementById('btn-add-shift')?.addEventListener('click', openAddShiftModal);
    document.getElementById('btn-export-sched')?.addEventListener('click', () => {
      const csv = Engine.toCSV(
        ['Employee', 'Role', 'Day', 'Start', 'End', 'Hours', 'Rate', 'Est Cost'],
        state.shifts.map(sh => {
          const e = state.employees.find(x => x.id === sh.empId) || { name: 'Unknown', role: '', hourlyRate: 0 };
          const hrs = sh.end - sh.start;
          return [e.name, e.role, sh.day, fmtHour(sh.start), fmtHour(sh.end), hrs, e.hourlyRate, (hrs * e.hourlyRate).toFixed(2)];
        })
      );
      downloadFile(`auditmanage-schedule-${industry.id}.csv`, csv);
    });
    root.querySelectorAll('[data-del-shift]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.shifts = state.shifts.filter(s => s.id !== btn.dataset.delShift);
        saveState(); renderApp();
      });
    });
  }

  // ======================== TAB 6: GAS & MILEAGE ========================
  function renderMileage(root, { audit, mileage }) {
    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span>Total Miles Logged</span></div>
          <div class="kpi-value">${mileage.totalMiles.toLocaleString()}</div>
          <div class="kpi-foot">${mileage.bizMiles} business · ${mileage.personalMiles} personal (${mileage.bizPct.toFixed(0)}% biz)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Est. Tax Deduction</span><span class="badge badge-success">$${state.mileageRate.toFixed(2)}/mi</span></div>
          <div class="kpi-value text-emerald">${money(mileage.taxDeduction, 2)}</div>
          <div class="kpi-foot">Based on IRS standard rate (editable below)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Fuel Efficiency</span></div>
          <div class="kpi-value">${mileage.avgMpg.toFixed(1)} <small style="font-size:0.8rem;color:var(--muted)">MPG</small></div>
          <div class="kpi-foot">${money(mileage.costPerMile, 2)} fuel cost per mile</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Bank Fuel Spend</span></div>
          <div class="kpi-value text-amber">${money(audit.byCategory['fuel_gas']?.total || 0)}</div>
          <div class="kpi-foot">Total gas transactions in selected period</div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar-row">
          <h3 style="margin:0">Gas &amp; Mileage Log</h3>
          <div class="spacer"></div>
          <label style="font-size:0.8rem;color:var(--muted);display:flex;align-items:center;gap:6px">
            Rate/mi ($):
            <input type="number" step="0.01" min="0.1" max="2" id="mileage-rate-input" value="${state.mileageRate.toFixed(2)}" style="width:76px;padding:6px 8px;border:1px solid var(--border-strong);border-radius:7px" />
          </label>
          <button class="btn btn-primary btn-sm" id="btn-add-mileage">+ Log Trip / Fuel</button>
          <button class="btn btn-outline btn-sm" id="btn-export-mileage">⬇ Export Mileage CSV</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Vehicle</th><th>Trip Purpose</th><th>Type</th><th class="text-right">Miles</th><th class="text-right">Fuel ($)</th><th class="text-right">MPG</th><th class="text-right">Deduction Est.</th><th></th></tr></thead>
            <tbody>
              ${state.mileage.map(l => `
                <tr>
                  <td class="mono">${esc(l.date)}</td>
                  <td><strong>${esc(l.vehicle)}</strong></td>
                  <td>${esc(l.purpose)}</td>
                  <td><span class="badge ${l.category === 'Business' ? 'badge-success' : 'badge-neutral'}">${esc(l.category)}</span></td>
                  <td class="text-right mono">${l.miles}</td>
                  <td class="text-right mono">${money(l.fuelCost, 2)}</td>
                  <td class="text-right mono">${l.mpg}</td>
                  <td class="text-right mono text-emerald">${l.category === 'Business' ? money(l.miles * state.mileageRate, 2) : '—'}</td>
                  <td><button class="icon-btn" style="color:var(--rose)" data-del-ml="${l.id}">✕</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('mileage-rate-input')?.addEventListener('change', e => {
      const v = parseFloat(e.target.value);
      if (v > 0) { state.mileageRate = v; saveState(); renderApp(); }
    });
    document.getElementById('btn-add-mileage')?.addEventListener('click', openAddMileageModal);
    document.getElementById('btn-export-mileage')?.addEventListener('click', () => {
      const csv = Engine.toCSV(
        ['Date', 'Vehicle', 'Purpose', 'Type', 'Miles', 'Fuel Cost', 'MPG', 'Deduction Est'],
        state.mileage.map(l => [l.date, l.vehicle, l.purpose, l.category, l.miles, l.fuelCost.toFixed(2), l.mpg, l.category === 'Business' ? (l.miles * state.mileageRate).toFixed(2) : '0.00'])
      );
      downloadFile('auditmanage-mileage-log.csv', csv);
    });
    root.querySelectorAll('[data-del-ml]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.mileage = state.mileage.filter(x => x.id !== btn.dataset.delMl);
        saveState(); renderApp();
      });
    });
  }

  // ======================== TAB 7: TAXES & WRITE-OFFS ========================
  function exportCPATaxPacket(taxes, industry) {
    const summaryRows = [
      ['TAX LIABILITY SUMMARY', 'State/Entity', 'Rate', 'Amount'],
      ['Federal Income Tax', taxes.entity, taxes.fedRate + '%', taxes.federalOwed.toFixed(2)],
      ['State Income Tax', state.taxSettings.stateCode, taxes.stateRate + '%', taxes.stateOwed.toFixed(2)],
      ['Self-Employment Tax', taxes.entity === 'sole_prop' ? '92.35% net profit' : 'N/A', taxes.seTaxRate + '%', taxes.seOwed.toFixed(2)],
      ['Employer Payroll / FICA', industry.mode, taxes.employerFicaRate + '%', taxes.employerPayrollOwed.toFixed(2)],
      ['Sales Tax Collected/Owed', taxes.collectSalesTax ? state.taxSettings.stateCode : 'Off', taxes.salesTaxRate + '%', taxes.salesTaxOwed.toFixed(2)],
      ['Local / Other Taxes', 'Manual', '-', taxes.localOtherOwed.toFixed(2)],
      ['TOTAL ESTIMATED TAXES OWED', '-', taxes.effectiveRate.toFixed(1) + '% eff.', taxes.totalTaxesOwed.toFixed(2)],
      ['Total Payments Made (Bank + Manual)', '-', '-', taxes.totalTaxesPaid.toFixed(2)],
      ['REMAINING BALANCE OWED', '-', '-', taxes.balanceRemaining.toFixed(2)],
      ['Estimated Tax Saved via Write-Offs', '-', '-', taxes.writeOffTaxSavings.toFixed(2)],
      ['', '', '', ''],
      ['IRS WRITE-OFF SUMMARY', 'Gross Spend', 'Count', 'Deductible Claimed'],
      ...taxes.irsLines.map(l => [l.line, l.gross.toFixed(2), l.count, l.deductible.toFixed(2)]),
      ['', '', '', ''],
      ['ITEMIZED DEDUCTIBLE TRANSACTIONS', 'Date', 'Deductible % / Line', 'Claimed Amount'],
      ...taxes.writeOffItems.filter(w => w.claimed > 0).map(w => [w.merchant, w.date, `${w.deductPct}% | ${w.irsLine}`, w.claimed.toFixed(2)]),
      ...state.customWriteOffs.map(cw => [cw.label, 'Custom', `${cw.pct}% | ${cw.irsLine}`, (cw.amount * cw.pct / 100).toFixed(2)])
    ];
    downloadFile(`auditmanage-cpa-tax-packet-${industry.id}-${state.taxSettings.stateCode}.csv`, Engine.toCSV(['Item', 'Col 2', 'Col 3', 'Col 4'], summaryRows));
  }

  function renderTaxes(root, { industry, taxes }) {
    const ts = state.taxSettings;
    const stateOpts = Data.STATE_TAX_RATES.map(s => `<option value="${s.code}" ${s.code === ts.stateCode ? 'selected' : ''}>${esc(s.code)} — ${esc(s.name)} (${s.rate}%)</option>`).join('');
    const entOpts = Data.ENTITY_TYPES.map(e => `<option value="${e.id}" ${e.id === ts.entityType ? 'selected' : ''}>${esc(e.label)}</option>`).join('');
    const owedPctPaid = taxes.totalTaxesOwed > 0 ? Math.min(100, (taxes.totalTaxesPaid / taxes.totalTaxesOwed) * 100) : 100;
    const savePctBar = taxes.taxWithoutWriteOffs > 0 ? Math.min(100, (taxes.totalTaxesOwed / taxes.taxWithoutWriteOffs) * 100) : 0;

    let subHTML = '';
    if (state.taxSubTab === 'writeoffs') {
      const list = taxes.writeOffItems.filter(w => {
        if (state.taxFilter === 'deductible') return w.claimed > 0;
        if (state.taxFilter === 'review') return (w.abs >= 75 && w.claimed > 0 && (!w.notes || w.notes.length < 4)) || (w.category === 'entertainment' && w.deductPct === 100) || w.category === 'grocery' || w.category === 'shopping' || w.category === 'misc';
        if (state.taxFilter === 'none') return w.claimed === 0;
        return true;
      });
      subHTML = `
        <div class="toolbar-row">
          <div class="tab-pills">
            <button class="tab-pill ${state.taxFilter === 'all' ? 'active' : ''}" data-tf="all">All (${taxes.writeOffItems.length})</button>
            <button class="tab-pill ${state.taxFilter === 'deductible' ? 'active' : ''}" data-tf="deductible">Write-Offs (${taxes.writeOffItems.filter(w => w.claimed > 0).length})</button>
            <button class="tab-pill ${state.taxFilter === 'review' ? 'active' : ''}" data-tf="review">Needs Review</button>
            <button class="tab-pill ${state.taxFilter === 'none' ? 'active' : ''}" data-tf="none">0% Personal</button>
          </div>
          <div class="spacer"></div>
          <button class="btn btn-primary btn-sm" id="btn-auto-writeoffs">✨ Auto-Apply IRS Rules</button>
          <button class="btn btn-outline btn-sm" id="btn-add-cw">+ Add Custom Write-Off</button>
        </div>
        <div class="table-scroll">
          <table class="data-table spreadsheet-table">
            <thead><tr><th>Date</th><th>Expense / Vendor</th><th>IRS Tax Line</th><th class="text-right">Gross</th><th>Write-Off %</th><th class="text-right">Claimed</th><th class="text-right">Tax Saved</th><th>Audit Memo</th></tr></thead>
            <tbody>
              ${list.slice(0, 100).map(w => {
                const taxSaved = w.claimed * (taxes.combinedMarginal / 100);
                return `
                  <tr>
                    <td class="mono" style="font-size:0.78rem">${esc(w.date)}</td>
                    <td><strong>${esc(w.merchant)}</strong><div class="muted" style="font-size:0.72rem">${esc(Data.CATEGORIES[w.category]?.label || w.category)}</div></td>
                    <td style="font-size:0.77rem">${esc(w.irsLine)}${w.isFuelBlocked ? `<div class="text-amber" style="font-size:0.7rem">${esc(w.ruleNote)}</div>` : ''}</td>
                    <td class="text-right mono">${money(w.abs, 2)}</td>
                    <td>
                      <select class="inline-select" style="width:92px" data-wo-pct="${w.id}" ${w.isFuelBlocked ? 'disabled' : ''}>
                        <option value="0" ${w.deductPct === 0 ? 'selected' : ''}>0% None</option>
                        <option value="50" ${w.deductPct === 50 ? 'selected' : ''}>50% Meal</option>
                        <option value="100" ${w.deductPct === 100 ? 'selected' : ''}>100% Full</option>
                      </select>
                    </td>
                    <td class="text-right mono"><strong>${money(w.claimed, 2)}</strong></td>
                    <td class="text-right mono text-emerald">${money(taxSaved, 2)}</td>
                    <td><input type="text" class="inline-select" style="width:155px" placeholder="Add receipt note…" value="${esc(w.notes || '')}" data-wo-note="${w.id}" /></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        ${list.length > 100 ? `<p class="muted" style="font-size:0.78rem;margin:10px 0 0">Showing first 100 of ${list.length} expenses. Export CPA Tax Packet CSV for all rows.</p>` : ''}
      `;
    } else if (state.taxSubTab === 'custom') {
      subHTML = `
        <div class="toolbar-row">
          <div><strong>Custom Finance-Manager Write-Offs</strong><span class="muted" style="font-size:0.8rem;margin-left:8px">Home Office, Section 179 Equipment, SEP-IRA, Phone/Internet %, Health Insurance</span></div>
          <div class="spacer"></div>
          <button class="btn btn-primary btn-sm" id="btn-add-cw">+ Add Custom Write-Off</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Write-Off Item</th><th>IRS Line</th><th class="text-right">Total Expense</th><th class="text-right">Business %</th><th class="text-right">Deductible</th><th class="text-right">Est. Tax Saved</th><th></th></tr></thead>
            <tbody>
              ${state.customWriteOffs.map(cw => {
                const ded = (Number(cw.amount) || 0) * ((Number(cw.pct) || 100) / 100);
                return `
                  <tr>
                    <td><strong>${esc(cw.label)}</strong><div class="muted" style="font-size:0.74rem">${esc(cw.notes || '')}</div></td>
                    <td style="font-size:0.8rem">${esc(cw.irsLine)}</td>
                    <td class="text-right mono">${money(cw.amount, 2)}</td>
                    <td class="text-right mono">${cw.pct}%</td>
                    <td class="text-right mono"><strong>${money(ded, 2)}</strong></td>
                    <td class="text-right mono text-emerald">${money(ded * (taxes.combinedMarginal / 100), 2)}</td>
                    <td><button class="icon-btn" style="color:var(--rose)" data-del-cw="${cw.id}">✕</button></td>
                  </tr>
                `;
              }).join('')}
              ${!state.customWriteOffs.length ? '<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">No custom write-offs added yet. Click "+ Add Custom Write-Off".</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.taxSubTab === 'payments') {
      subHTML = `
        <div class="toolbar-row">
          <div><strong>Quarterly Estimated Tax Schedule (IRS Calendar)</strong></div>
          <div class="spacer"></div>
          <button class="btn btn-primary btn-sm" id="btn-log-tax-pay">+ Log Tax Payment</button>
        </div>
        <div class="table-scroll" style="margin-bottom:18px">
          <table class="data-table">
            <thead><tr><th>Quarter</th><th>Income Period</th><th>IRS Due Date</th><th class="text-right">Est. Target</th><th class="text-right">Paid</th><th class="text-right">Remaining</th><th>Status</th></tr></thead>
            <tbody>
              ${taxes.quarterlySchedule.map(q => `
                <tr>
                  <td><strong>${q.q}</strong></td><td>${q.period}</td><td class="mono">${q.due}</td>
                  <td class="text-right mono">${money(q.target, 2)}</td>
                  <td class="text-right mono text-emerald">${money(q.paid, 2)}</td>
                  <td class="text-right mono"><strong>${money(q.remaining, 2)}</strong></td>
                  <td><span class="badge ${q.status === 'Paid' ? 'badge-success' : q.status === 'Partial' ? 'badge-warning' : 'badge-danger'}">${q.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <h4 style="margin:0 0 8px">Manual Tax Payment Log (Bank statement tax drafts: ${money(taxes.bankTaxPayments, 2)} auto-counted)</h4>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Agency / Type</th><th class="text-right">Amount Paid</th><th>Memo / Confirmation</th><th></th></tr></thead>
            <tbody>
              ${state.taxPayments.map(p => `
                <tr>
                  <td class="mono">${esc(p.date)}</td>
                  <td><span class="badge badge-info">${esc(p.type)}</span></td>
                  <td class="text-right mono text-emerald"><strong>${money(p.amount, 2)}</strong></td>
                  <td>${esc(p.notes || '')}</td>
                  <td><button class="icon-btn" style="color:var(--rose)" data-del-tp="${p.id}">✕</button></td>
                </tr>
              `).join('')}
              ${!state.taxPayments.length ? '<tr><td colspan="5" class="muted" style="text-align:center;padding:18px">No manual tax payments logged yet.</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      `;
    } else {
      subHTML = `
        <div class="grid-2" style="margin-bottom:0">
          <div>
            <h4 style="margin:0 0 10px">IRS Line-Item Deduction Summary (CPA Ready)</h4>
            <div class="table-scroll">
              <table class="data-table">
                <thead><tr><th>IRS Form Line</th><th class="text-right">Entries</th><th class="text-right">Gross Spend</th><th class="text-right">Deductible</th></tr></thead>
                <tbody>
                  ${taxes.irsLines.map(l => `
                    <tr>
                      <td><strong>${esc(l.line)}</strong></td>
                      <td class="text-right mono">${l.count}</td>
                      <td class="text-right mono">${money(l.gross, 2)}</td>
                      <td class="text-right mono text-emerald"><strong>${money(l.deductible, 2)}</strong></td>
                    </tr>
                  `).join('')}
                  <tr style="background:#F8FAFC;font-weight:700">
                    <td>TOTAL WRITE-OFFS</td><td>—</td><td>—</td>
                    <td class="text-right mono text-emerald">${money(taxes.totalWriteOffs, 2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h4 style="margin:0 0 10px">Audit Readiness Check (Score: ${taxes.auditScore}/100)</h4>
            <div class="alert-list">
              ${taxes.flaggedMeals > 0 ? `<div class="alert-item danger"><div><strong>${taxes.flaggedMeals} Meal/Entertainment item(s) at 100%</strong><span>IRS limits most business meals to 50%. Click "Auto-Apply IRS Rules" in Write-Off Builder.</span></div></div>` : '<div class="alert-item good"><div><strong>50% Meal Rule Compliant</strong><span>No over-claimed entertainment/meal write-offs flagged.</span></div></div>'}
              ${taxes.flaggedMissingNotes > 0 ? `<div class="alert-item warning"><div><strong>${taxes.flaggedMissingNotes} write-off(s) ≥ $75 need stronger notes</strong><span>Add business purpose &amp; receipt memos in case of IRS audit.</span></div></div>` : '<div class="alert-item good"><div><strong>Documentation Strong</strong><span>All major write-offs have notes attached.</span></div></div>'}
              <div class="alert-item info"><div><strong>Vehicle Method: ${taxes.useStandardMileage ? 'Standard Mileage' : 'Actual Fuel Expenses'}</strong><span>${taxes.useStandardMileage ? `Claiming ${money(taxes.mileageWriteOff, 2)} mileage deduction (bank fuel blocked to prevent double-counting).` : `Claiming actual bank fuel spend (mileage deduction disabled to prevent double-counting).`}</span></div></div>
            </div>
          </div>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span>Total Est. Taxes Owed</span><span class="badge badge-neutral">${taxes.effectiveRate.toFixed(1)}% eff.</span></div>
          <div class="kpi-value">${money(taxes.totalTaxesOwed)}</div>
          <div class="kpi-foot">Fed ${money(taxes.federalOwed)} · State ${money(taxes.stateOwed)}${taxes.seOwed > 0 ? ` · SE ${money(taxes.seOwed)}` : ''}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Taxes Already Paid</span><span class="badge badge-info">${owedPctPaid.toFixed(0)}% paid</span></div>
          <div class="kpi-value text-emerald">${money(taxes.totalTaxesPaid)}</div>
          <div class="kpi-foot">Bank: ${money(taxes.bankTaxPayments)} · Manual: ${money(taxes.manualPaidTotal)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>${taxes.balanceRemaining >= 0 ? 'Balance Still Owed' : 'Estimated Refund / Credit'}</span></div>
          <div class="kpi-value ${taxes.balanceRemaining > 0 ? 'text-rose' : 'text-emerald'}">${money(Math.abs(taxes.balanceRemaining))}</div>
          <div class="progress-track" style="margin-top:6px"><div class="progress-fill" style="width:${owedPctPaid}%;background:${taxes.balanceRemaining > 0 ? '#D97706' : '#059669'}"></div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Total Tax Write-Offs</span><span class="badge badge-success">Saves ${money(taxes.writeOffTaxSavings)}</span></div>
          <div class="kpi-value text-emerald">${money(taxes.totalWriteOffs)}</div>
          <div class="kpi-foot">Taxable income: ${money(taxes.taxableIncome)}</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div><h3>Federal, State &amp; Business Tax Settings</h3><p>Adjust your state, entity type, and rates to estimate what you owe accurately</p></div>
          </div>
          <div class="form-grid">
            <div class="field"><label>Business / Filing Entity</label><select id="tax-entity">${entOpts}</select></div>
            <div class="field"><label>State (Auto-fills Tax Rate)</label><select id="tax-state">${stateOpts}</select></div>
            <div class="field"><label>Federal Tax Rate (%)</label><input type="number" step="0.5" min="0" max="50" id="tax-fed-rate" value="${ts.fedRate}" /></div>
            <div class="field"><label>State Tax Rate (%)</label><input type="number" step="0.05" min="0" max="20" id="tax-state-rate" value="${ts.stateRate}" /></div>
            <div class="field"><label>${ts.entityType === 'sole_prop' ? 'Self-Employment Tax (%)' : 'Employer FICA on Payroll (%)'}</label><input type="number" step="0.05" min="0" max="20" id="tax-se-rate" value="${ts.entityType === 'sole_prop' ? ts.seTaxRate : ts.employerFicaRate}" /></div>
            <div class="field"><label>Vehicle Write-Off Method</label>
              <select id="tax-veh-method">
                <option value="mileage" ${ts.vehicleMethod !== 'actual' ? 'selected' : ''}>Standard Mileage (${money(taxes.mileageWriteOff, 2)})</option>
                <option value="actual" ${ts.vehicleMethod === 'actual' ? 'selected' : ''}>Actual Fuel Spend (${money(taxes.fuelActualTotal, 2)})</option>
              </select>
            </div>
            <div class="field"><label>Local / Excise / Franchise Tax ($)</label><input type="number" step="10" min="0" id="tax-local-amt" value="${ts.localOtherOwed || 0}" /></div>
            <div class="field" style="justify-content:center">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:16px">
                <input type="checkbox" id="tax-sales-chk" ${ts.collectSalesTax ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--emerald)" />
                Include Sales Tax (${ts.salesTaxRate}%)
              </label>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div><h3>Taxes Owed Breakdown</h3><p>Before vs. after your AuditManage write-offs</p></div>
            <button class="btn btn-primary btn-xs" id="btn-export-cpa">⬇ Export CPA Packet</button>
          </div>
          <div class="table-scroll" style="margin-bottom:12px">
            <table class="data-table">
              <tbody>
                <tr><td>Federal Income Tax (${ts.fedRate}%)</td><td class="text-right mono"><strong>${money(taxes.federalOwed, 2)}</strong></td></tr>
                <tr><td>State Income Tax — ${esc(ts.stateCode)} (${ts.stateRate}%)</td><td class="text-right mono"><strong>${money(taxes.stateOwed, 2)}</strong></td></tr>
                ${taxes.seOwed > 0 ? `<tr><td>Self-Employment Tax (15.3% × 92.35%)</td><td class="text-right mono"><strong>${money(taxes.seOwed, 2)}</strong></td></tr>` : ''}
                ${taxes.employerPayrollOwed > 0 ? `<tr><td>Employer Payroll / FICA (${ts.employerFicaRate}%)</td><td class="text-right mono"><strong>${money(taxes.employerPayrollOwed, 2)}</strong></td></tr>` : ''}
                ${taxes.salesTaxOwed > 0 ? `<tr><td>Sales Tax Collected / Owed (${ts.salesTaxRate}%)</td><td class="text-right mono"><strong>${money(taxes.salesTaxOwed, 2)}</strong></td></tr>` : ''}
                ${taxes.localOtherOwed > 0 ? `<tr><td>Local / Excise / Franchise Tax</td><td class="text-right mono"><strong>${money(taxes.localOtherOwed, 2)}</strong></td></tr>` : ''}
                <tr style="background:#F8FAFC"><td><strong>Total Estimated Owed</strong></td><td class="text-right mono"><strong>${money(taxes.totalTaxesOwed, 2)}</strong></td></tr>
                <tr><td class="text-emerald">Less Payments Made (Bank + Manual)</td><td class="text-right mono text-emerald">−${money(taxes.totalTaxesPaid, 2)}</td></tr>
                <tr style="background:${taxes.balanceRemaining > 0 ? '#FEF2F2' : '#ECFDF5'}"><td><strong>${taxes.balanceRemaining >= 0 ? 'Remaining Balance Owed' : 'Estimated Refund'}</strong></td><td class="text-right mono ${taxes.balanceRemaining > 0 ? 'text-rose' : 'text-emerald'}"><strong>${money(Math.abs(taxes.balanceRemaining), 2)}</strong></td></tr>
              </tbody>
            </table>
          </div>
          <div style="font-size:0.78rem;color:var(--text-2);margin-bottom:4px;display:flex;justify-content:space-between">
            <span>Without write-offs: <strong class="mono">${money(taxes.taxWithoutWriteOffs)}</strong></span>
            <span class="text-emerald"><strong>Saved ${money(taxes.writeOffTaxSavings)}</strong></span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${savePctBar}%;background:#059669"></div></div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar-row">
          <div class="tab-pills">
            <button class="tab-pill ${state.taxSubTab === 'writeoffs' ? 'active' : ''}" data-tax-tab="writeoffs">Write-Off Builder</button>
            <button class="tab-pill ${state.taxSubTab === 'custom' ? 'active' : ''}" data-tax-tab="custom">Custom Write-Offs (${state.customWriteOffs.length})</button>
            <button class="tab-pill ${state.taxSubTab === 'payments' ? 'active' : ''}" data-tax-tab="payments">Quarterly &amp; Payments</button>
            <button class="tab-pill ${state.taxSubTab === 'cpa' ? 'active' : ''}" data-tax-tab="cpa">IRS Line Summary</button>
          </div>
          <div class="spacer"></div>
          <span class="badge badge-indigo">Audit Readiness: ${taxes.auditScore}/100</span>
        </div>
        ${subHTML}
      </div>
    `;

    // Settings bindings
    document.getElementById('tax-entity')?.addEventListener('change', e => {
      const ent = Data.ENTITY_TYPES.find(x => x.id === e.target.value);
      if (ent) {
        ts.entityType = ent.id;
        ts.fedRate = ent.fedRate;
        ts.seTaxRate = ent.seTaxRate;
        ts.employerFicaRate = ent.employerFicaRate;
        saveState(); renderApp();
      }
    });
    document.getElementById('tax-state')?.addEventListener('change', e => {
      const st = Data.STATE_TAX_RATES.find(x => x.code === e.target.value);
      if (st) {
        ts.stateCode = st.code;
        ts.stateRate = st.rate;
        ts.salesTaxRate = st.salesTax;
        saveState(); toast(`Applied ${st.name} tax rates`); renderApp();
      }
    });
    document.getElementById('tax-fed-rate')?.addEventListener('change', e => { ts.fedRate = parseFloat(e.target.value) || 0; saveState(); renderApp(); });
    document.getElementById('tax-state-rate')?.addEventListener('change', e => { ts.stateRate = parseFloat(e.target.value) || 0; saveState(); renderApp(); });
    document.getElementById('tax-se-rate')?.addEventListener('change', e => {
      const v = parseFloat(e.target.value) || 0;
      if (ts.entityType === 'sole_prop') ts.seTaxRate = v; else ts.employerFicaRate = v;
      saveState(); renderApp();
    });
    document.getElementById('tax-veh-method')?.addEventListener('change', e => { ts.vehicleMethod = e.target.value; saveState(); renderApp(); });
    document.getElementById('tax-local-amt')?.addEventListener('change', e => { ts.localOtherOwed = parseFloat(e.target.value) || 0; saveState(); renderApp(); });
    document.getElementById('tax-sales-chk')?.addEventListener('change', e => { ts.collectSalesTax = e.target.checked; saveState(); renderApp(); });

    // Subtabs & actions
    root.querySelectorAll('[data-tax-tab]').forEach(b => b.addEventListener('click', () => { state.taxSubTab = b.dataset.taxTab; renderApp(); }));
    root.querySelectorAll('[data-tf]').forEach(b => b.addEventListener('click', () => { state.taxFilter = b.dataset.tf; renderApp(); }));
    document.getElementById('btn-export-cpa')?.addEventListener('click', () => exportCPATaxPacket(taxes, industry));
    document.getElementById('btn-add-cw')?.addEventListener('click', openAddCustomWriteOffModal);
    document.getElementById('btn-log-tax-pay')?.addEventListener('click', openLogTaxPaymentModal);

    document.getElementById('btn-auto-writeoffs')?.addEventListener('click', () => {
      let updated = 0;
      state.transactions.forEach(t => {
        if (t.amount >= 0) return;
        const rule = Data.IRS_WRITE_OFF_MAP[t.category] || Data.IRS_WRITE_OFF_MAP.misc;
        t.deductPct = rule.defaultPct;
        t.deductible = rule.defaultPct > 0;
        updated++;
      });
      saveState();
      toast(`Auto-applied IRS write-off rules (100% / 50% meal / 0% personal) across ${updated} expenses!`);
      renderApp();
    });

    root.querySelectorAll('[data-wo-pct]').forEach(sel => {
      sel.addEventListener('change', () => {
        const tx = state.transactions.find(x => x.id === sel.dataset.woPct);
        if (tx) {
          const pct = Number(sel.value);
          tx.deductPct = pct;
          tx.deductible = pct > 0;
          saveState(); renderApp();
        }
      });
    });
    root.querySelectorAll('[data-wo-note]').forEach(inp => {
      inp.addEventListener('change', () => {
        const tx = state.transactions.find(x => x.id === inp.dataset.woNote);
        if (tx) { tx.notes = inp.value; saveState(); toast('Audit memo saved'); }
      });
    });
    root.querySelectorAll('[data-del-cw]').forEach(b => b.addEventListener('click', () => {
      state.customWriteOffs = state.customWriteOffs.filter(x => x.id !== b.dataset.delCw);
      saveState(); renderApp();
    }));
    root.querySelectorAll('[data-del-tp]').forEach(b => b.addEventListener('click', () => {
      state.taxPayments = state.taxPayments.filter(x => x.id !== b.dataset.delTp);
      saveState(); renderApp();
    }));
  }

  function openAddCustomWriteOffModal() {
    openModal(`
      <div class="modal-head"><h3>Add Custom Tax Write-Off</h3><button class="icon-btn" style="color:var(--text)" data-close-modal>✕</button></div>
      <form id="cw-form">
        <div class="field" style="margin-bottom:10px"><label>Quick Preset (Optional)</label>
          <select id="cw-preset">
            <option value="">Choose a preset or enter custom below…</option>
            <option value="Home Office Deduction (Simplified)|1500|100|Line 30 — Home Office">Home Office (300 sq ft × $5 = $1,500)</option>
            <option value="Equipment Purchase (Section 179)|4500|100|Line 13 — Section 179 / Equip.">Equipment / Laptop (Section 179)</option>
            <option value="Health Insurance Premiums (Self-Employed)|6000|100|Schedule 1 — Health Insurance">Self-Employed Health Insurance</option>
            <option value="SEP-IRA / Solo 401(k) Contribution|5000|100|Schedule 1 — Retirement">Retirement Contribution (SEP-IRA / 401k)</option>
            <option value="Cell Phone & Home Internet (Business Use)|2200|60|Line 25 — Utilities & Internet">Cell &amp; Internet (60% business share)</option>
          </select>
        </div>
        <div class="field" style="margin-bottom:10px"><label>Write-Off Description</label><input type="text" name="label" id="cw-label" placeholder="e.g., Home Office / Laptop" required /></div>
        <div class="form-grid">
          <div class="field"><label>Total Amount ($)</label><input type="number" step="0.01" min="1" name="amount" id="cw-amount" required /></div>
          <div class="field"><label>Business Use %</label><input type="number" min="1" max="100" name="pct" id="cw-pct" value="100" required /></div>
          <div class="field" style="grid-column:span 2"><label>IRS Line / Category</label><input type="text" name="irsLine" id="cw-line" value="Line 27a — Other Deductions" required /></div>
          <div class="field" style="grid-column:span 2"><label>Audit Note / Documentation</label><input type="text" name="notes" placeholder="Receipt saved / square footage proof" /></div>
        </div>
        <div class="modal-actions"><button type="button" class="btn btn-outline" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary">Save Write-Off</button></div>
      </form>
    `);
    document.getElementById('cw-preset')?.addEventListener('change', e => {
      if (!e.target.value) return;
      const [label, amt, pct, line] = e.target.value.split('|');
      document.getElementById('cw-label').value = label;
      document.getElementById('cw-amount').value = amt;
      document.getElementById('cw-pct').value = pct;
      document.getElementById('cw-line').value = line;
    });
    document.getElementById('cw-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.customWriteOffs.push({
        id: 'cw_' + Date.now(), label: fd.get('label'), amount: parseFloat(fd.get('amount')) || 0,
        pct: parseFloat(fd.get('pct')) || 100, irsLine: fd.get('irsLine'), notes: fd.get('notes') || ''
      });
      state.taxSubTab = 'custom';
      saveState(); closeModal(); toast('Custom write-off added!'); renderApp();
    });
  }

  function openLogTaxPaymentModal() {
    openModal(`
      <div class="modal-head"><h3>Log Tax Payment Made</h3><button class="icon-btn" style="color:var(--text)" data-close-modal>✕</button></div>
      <form id="tp-form">
        <div class="form-grid">
          <div class="field"><label>Date Paid</label><input type="date" name="date" value="2026-12-31" required /></div>
          <div class="field"><label>Tax Type</label><select name="type"><option value="Federal">Federal (IRS)</option><option value="State">State Dept. of Revenue</option><option value="Payroll">Payroll / FICA</option><option value="Sales">Sales Tax</option><option value="Local">Local / Franchise</option></select></div>
          <div class="field"><label>Amount Paid ($)</label><input type="number" step="0.01" min="1" name="amount" required /></div>
          <div class="field"><label>Memo / Confirmation #</label><input type="text" name="notes" placeholder="EFTPS ref #" /></div>
        </div>
        <div class="modal-actions"><button type="button" class="btn btn-outline" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary">Record Payment</button></div>
      </form>
    `);
    document.getElementById('tp-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.taxPayments.unshift({ id: 'tp_' + Date.now(), date: fd.get('date'), type: fd.get('type'), amount: parseFloat(fd.get('amount')) || 0, notes: fd.get('notes') || '' });
      state.taxSubTab = 'payments';
      saveState(); closeModal(); toast('Tax payment recorded!'); renderApp();
    });
  }

  // ======================== TAB 8: COST CUTS & FORECAST ========================
  function renderEfficiency(root, { industry, audit, mileage }) {
    const acceptedTotal = audit.opportunities.reduce((s, o) => s + (state.acceptedOpps[o.id] ? o.monthlySavings : 0), 0);
    const fixedEst = ((audit.byCategory['rent']?.monthlyAvg || 0) + (audit.byCategory['insurance']?.monthlyAvg || 0) + (audit.byCategory['utilities']?.monthlyAvg || 0) + (audit.byCategory['software']?.monthlyAvg || 0) + (audit.byCategory['payroll']?.monthlyAvg || 0) + (audit.byCategory['loan_debt']?.monthlyAvg || 0));
    const varEst = Math.max(0, audit.monthlyBurn - fixedEst);
    const varRatio = audit.monthlyRev > 0 ? Math.min(0.85, varEst / audit.monthlyRev) : 0.35;
    const breakEven = fixedEst > 0 ? fixedEst / Math.max(0.15, 1 - varRatio) : 0;

    // 6-month forecast
    const baseMonthlyNet = audit.monthlyRev - audit.monthlyBurn;
    const monthlySaveBoost = acceptedTotal || audit.totalPotentialMonthlySavings * 0.7;
    const points = [];
    let curBase = state.startingCash, curOpt = state.startingCash;
    for (let i = 1; i <= 6; i++) {
      const growthFactor = Math.pow(1 + state.revGrowthPct / 100, i);
      curBase += (audit.monthlyRev * growthFactor) - audit.monthlyBurn;
      curOpt += (audit.monthlyRev * growthFactor) - (audit.monthlyBurn - monthlySaveBoost);
      points.push({ label: `Mo +${i}`, baseline: curBase, optimized: curOpt });
    }
    const runwayMonths = baseMonthlyNet >= 0 ? 'Cash-Flow Positive ∞' : `${Math.max(0, state.startingCash / Math.abs(baseMonthlyNet)).toFixed(1)} months`;

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span>Selected Savings Plan</span></div>
          <div class="kpi-value text-emerald">${money(acceptedTotal)}<small style="font-size:0.78rem;color:var(--muted)">/mo</small></div>
          <div class="kpi-foot">${money(acceptedTotal * 12)}/yr locked in (check items below)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Break-Even Revenue</span></div>
          <div class="kpi-value">${money(breakEven)}<small style="font-size:0.78rem;color:var(--muted)">/mo</small></div>
          <div class="kpi-foot">Current avg: ${money(audit.monthlyRev)}/mo</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Quarterly Tax Reserve</span></div>
          <div class="kpi-value text-indigo">${money(audit.quarterlyTaxEst)}</div>
          <div class="kpi-foot">Est. deductions: ${money(audit.deductibleTotal + mileage.taxDeduction)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Cash Runway</span></div>
          <div class="kpi-value" style="font-size:1.25rem">${runwayMonths}</div>
          <div class="kpi-foot">Based on ${money(state.startingCash)} cash on hand</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head"><div><h3>Cost-Cutting Opportunities</h3><p>Check the actions you plan to execute — updates your forecast live</p></div></div>
          <div class="alert-list">
            ${audit.opportunities.map(o => {
              const checked = !!state.acceptedOpps[o.id];
              return `
                <label class="checklist-item ${checked ? 'filled' : ''}">
                  <input type="checkbox" data-opp-chk="${o.id}" ${checked ? 'checked' : ''} />
                  <div class="checklist-body">
                    <div class="checklist-head">
                      <strong>${esc(o.title)}</strong>
                      <span class="badge badge-neutral">${esc(o.category)}</span>
                      <span class="badge badge-success" style="margin-left:auto">+${money(o.monthlySavings)}/mo</span>
                    </div>
                    <p>${esc(o.detail)} · <strong>${money(o.monthlySavings * 12)}/yr</strong></p>
                  </div>
                </label>
              `;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div><h3>6-Month Cash Flow Forecast</h3><p>Current trajectory vs. applying AuditManage savings</p></div>
            <div class="legend-inline"><span><i style="background:#64748B"></i>Current</span><span><i style="background:#059669"></i>Optimized</span></div>
          </div>
          <div id="eff-forecast-chart" style="margin-bottom:14px"></div>
          <div class="slider-row">
            <label><span>Starting Cash Balance</span><span class="mono">${money(state.startingCash)}</span></label>
            <input type="range" id="sl-cash" min="5000" max="200000" step="1000" value="${state.startingCash}" />
          </div>
          <div class="slider-row">
            <label><span>Monthly Revenue Growth</span><span class="mono">${state.revGrowthPct}%</span></label>
            <input type="range" id="sl-growth" min="-10" max="20" step="1" value="${state.revGrowthPct}" />
          </div>
        </div>
      </div>

      <div class="grid-even">
        <div class="card">
          <div class="card-head"><div><h3>Subscription &amp; Recurring Charge Auditor</h3><p>Catches overlapping tools &amp; unused licenses</p></div></div>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Service</th><th class="text-right">Monthly</th><th class="text-right">Yearly</th><th>Status</th></tr></thead>
              <tbody>
                ${audit.subscriptions.map(s => `
                  <tr>
                    <td><strong>${esc(s.name)}</strong><div class="muted" style="font-size:0.74rem">${esc(s.note)}</div></td>
                    <td class="text-right mono">${money(s.monthlyCost, 2)}</td>
                    <td class="text-right mono">${money(s.annualCost)}</td>
                    <td><span class="badge ${s.flagged ? 'badge-warning' : 'badge-success'}">${s.flagged ? 'Review' : 'Active'}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><div><h3>Top Vendors to Negotiate</h3><p>Highest cumulative spend across this period</p></div></div>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Vendor</th><th class="text-right">Charges</th><th class="text-right">Total Paid</th></tr></thead>
              <tbody>
                ${audit.topVendors.map(v => `
                  <tr>
                    <td><strong>${esc(v.name)}</strong></td>
                    <td class="text-right mono">${v.count}</td>
                    <td class="text-right mono"><strong>${money(v.total, 2)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    Charts.forecastChart(document.getElementById('eff-forecast-chart'), points);

    root.querySelectorAll('[data-opp-chk]').forEach(chk => {
      chk.addEventListener('change', () => {
        state.acceptedOpps[chk.dataset.oppChk] = chk.checked;
        saveState(); renderApp();
      });
    });
    document.getElementById('sl-cash')?.addEventListener('input', e => {
      state.startingCash = Number(e.target.value);
      saveState(); renderApp();
    });
    document.getElementById('sl-growth')?.addEventListener('input', e => {
      state.revGrowthPct = Number(e.target.value);
      saveState(); renderApp();
    });
  }

  // ======================== TAB 8: AI BO ASSISTANT ========================
  function sendAIBoMessage(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    state.chat.push({ role: 'user', text: clean });
    const ctx = getComputed();
    const reply = Engine.askAIBo(clean, {
      industry: ctx.industry,
      audit: ctx.audit,
      schedAnalysis: ctx.sched,
      mileageAnalysis: ctx.mileage,
      taxAnalysis: ctx.taxes,
      taxSettings: state.taxSettings,
      checkedPositions: state.checkedPositions,
      employees: state.employees
    });
    state.chat.push({ role: 'bot', text: reply });
    saveState();
    if (state.tab === 'aibo') renderApp();
    renderAIBoDrawerMessages();
  }

  function renderAIBoPage(root, { industry, audit }) {
    root.innerHTML = `
      <div class="aibo-shell">
        <div class="aibo-banner">
          <div class="aibo-banner-left">
            <div class="aibo-avatar">AI</div>
            <div>
              <strong>AI Bo — Business &amp; Finance Diagnostics</strong>
              <p>Live context: ${esc(industry.name)} · Score ${audit.score}/100 · ${audit.txs.length} transactions analyzed</p>
            </div>
          </div>
          <button class="btn btn-outline-light btn-xs" id="btn-clear-chat">Clear Chat</button>
        </div>
        <div class="aibo-messages" id="aibo-page-messages">
          ${state.chat.map(m => `<div class="msg ${m.role}">${fmtBold(m.text)}</div>`).join('')}
        </div>
        <div class="aibo-quick-chips">
          ${QUICK_PROMPTS.map(q => `<button class="chip-btn" data-ai-prompt="${esc(q)}">${esc(q)}</button>`).join('')}
        </div>
        <form class="aibo-input-row" id="aibo-page-form">
          <input type="text" id="aibo-page-input" placeholder="Ask AI Bo anything about spending, cracks, payroll, shifts, fuel, or taxes…" autocomplete="off" />
          <button type="submit" class="btn btn-primary">Send</button>
        </form>
      </div>
    `;
    const box = document.getElementById('aibo-page-messages');
    if (box) box.scrollTop = box.scrollHeight;

    document.getElementById('aibo-page-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const inp = document.getElementById('aibo-page-input');
      sendAIBoMessage(inp.value);
      inp.value = '';
    });
    root.querySelectorAll('[data-ai-prompt]').forEach(b => b.addEventListener('click', () => sendAIBoMessage(b.dataset.aiPrompt)));
    document.getElementById('btn-clear-chat')?.addEventListener('click', () => {
      state.chat = [state.chat[0]];
      saveState(); renderApp();
    });
  }

  function renderAIBoDrawerMessages() {
    const body = document.getElementById('aibo-drawer-messages');
    if (body) {
      body.innerHTML = state.chat.map(m => `<div class="msg ${m.role}">${fmtBold(m.text)}</div>`).join('');
      body.scrollTop = body.scrollHeight;
    }
    const chips = document.getElementById('aibo-drawer-chips');
    if (chips) {
      chips.innerHTML = QUICK_PROMPTS.slice(0, 4).map(q => `<button class="chip-btn" data-drawer-prompt="${esc(q)}">${esc(q)}</button>`).join('');
      chips.querySelectorAll('[data-drawer-prompt]').forEach(b => b.addEventListener('click', () => sendAIBoMessage(b.dataset.drawerPrompt)));
    }
  }

  // ======================== TAB 10: BILLING & PAYMENT PORTAL ========================
  function renderBilling(root, { plan }) {
    const user = getCurrentUser();
    const expired = isTrialExpired(user);
    const daysLeft = user ? daysLeftForAccount(user) : 14;
    const isPaid = user?.status === 'Paid';
    const linkSet = !!(state.stripeLinks.starter || state.stripeLinks.growth || state.stripeLinks.enterprise);

    root.innerHTML = `
      ${expired ? `
        <div class="paywall-banner">
          <div>
            <h3>Your 14-day free trial has ended</h3>
            <p>Choose a plan below and complete payment via Stripe to immediately unlock your AuditManage workspace and keep all your saved audits.</p>
          </div>
          <span class="stripe-badge">Secured by Stripe</span>
        </div>
      ` : ''}

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span>Subscription Status</span><span class="stripe-badge">Stripe</span></div>
          <div class="kpi-value ${isPaid ? 'text-emerald' : expired ? 'text-rose' : 'text-amber'}" style="font-size:1.3rem">${isPaid ? 'Active Paid' : expired ? 'Trial Expired' : 'Free Trial'}</div>
          <div class="kpi-foot">${isPaid ? 'Renews monthly' : expired ? 'Payment required to unlock' : `${daysLeft} day(s) left before billing`}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Current Plan</span></div>
          <div class="kpi-value" style="font-size:1.3rem">${esc(plan.name)}</div>
          <div class="kpi-foot">${money(plan.priceMonthly)}/mo · ${esc(plan.userLabel)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Account</span></div>
          <div class="kpi-value" style="font-size:1.15rem">@${esc(user?.username || 'guest')}</div>
          <div class="kpi-foot">${esc(user?.email || 'No email')}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Trial Test Controls</span></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
            <button class="btn btn-outline btn-xs" id="btn-sim-expire">${expired ? 'Restore 14d Trial' : 'Test Expired Paywall'}</button>
            ${user?.role === 'owner' ? `<button class="btn btn-primary btn-xs" data-tab-jump="admin">Configure Stripe</button>` : ''}
          </div>
          <div class="kpi-foot" style="margin-top:6px">Preview how users pay after trial</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-head">
          <div><h3>Choose Your Plan &amp; Pay Securely</h3><p>Never enter card numbers into an unverified form — payments process through PCI-compliant <strong>Stripe Payment Links</strong>.</p></div>
          <span class="badge ${linkSet ? 'badge-success' : 'badge-warning'}">${linkSet ? 'Live Stripe Links Configured' : 'Stripe Links Not Set Yet (Demo Mode)'}</span>
        </div>
        <div class="mini-plan-grid">
          ${Data.PLANS.map(p => {
            const url = (state.stripeLinks[p.id] || '').trim();
            const active = p.id === state.planId;
            return `
              <div class="mini-plan ${active ? 'selected' : ''}" style="cursor:default">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>${esc(p.name)}</strong>
                  <span class="mono" style="font-weight:800;font-size:1.15rem">$${p.priceMonthly}/mo</span>
                </div>
                <div style="font-size:0.8rem;color:var(--emerald-dark);font-weight:600">${esc(p.userLabel)} · 14-day free trial</div>
                <div class="muted" style="font-size:0.76rem;margin-bottom:10px">${esc(p.access)}</div>
                ${url
                  ? `<a href="${esc(url)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm" style="width:100%">Pay $${p.priceMonthly}/mo via Stripe ↗</a>`
                  : `<button class="btn btn-primary btn-sm" style="width:100%" data-demo-pay="${p.id}">Activate $${p.priceMonthly}/mo (Demo Checkout)</button>`
                }
                <button class="btn btn-outline btn-xs" style="width:100%;margin-top:4px" data-switch-plan="${p.id}">${active ? 'Selected Plan' : 'Select Plan'}</button>
              </div>
            `;
          }).join('')}
        </div>
        ${!linkSet ? `<div class="alert-item info"><div><strong>Owner tip — start receiving real money in 2 minutes:</strong><span>Go to <strong>Owner Admin (Users) → Stripe Payment Links</strong> and paste your 3 live Stripe Payment Link URLs from <code>dashboard.stripe.com/payment-links</code>. Every "Pay via Stripe" button above will send money straight to your bank account.</span></div></div>` : ''}
      </div>

      <div class="card">
        <div class="card-head">
          <div><h3>Invoices &amp; Payment History</h3><p>Download or review past subscription receipts</p></div>
          ${isPaid ? `<button class="btn btn-danger btn-xs" id="btn-cancel-sub">Cancel Subscription</button>` : ''}
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Invoice</th><th>Date</th><th>Plan</th><th>Method</th><th class="text-right">Amount</th><th>Status</th></tr></thead>
            <tbody>
              ${state.invoices.map(inv => `
                <tr>
                  <td class="mono"><strong>${esc(inv.id)}</strong></td>
                  <td class="mono">${esc(inv.date)}</td>
                  <td>${esc(inv.plan)}</td>
                  <td>${esc(inv.method)}</td>
                  <td class="text-right mono">${money(inv.amount, 2)}</td>
                  <td><span class="badge badge-success">${esc(inv.status)}</span></td>
                </tr>
              `).join('')}
              ${!state.invoices.length ? '<tr><td colspan="6" class="muted" style="text-align:center;padding:18px">No invoices yet.</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('btn-sim-expire')?.addEventListener('click', () => {
      if (!user) return;
      if (expired) {
        user.status = 'Trial';
        user.trialEndsAt = isoDaysFromNow(14);
        toast('Restored 14-day free trial');
      } else {
        user.status = 'Expired';
        user.trialEndsAt = isoDaysFromNow(-1);
        toast('Simulated trial expired — paywall locked');
      }
      saveState(); renderApp();
    });
    document.getElementById('btn-cancel-sub')?.addEventListener('click', () => {
      if (!user) return;
      user.status = 'Canceled';
      saveState(); toast('Subscription canceled'); renderApp();
    });
    root.querySelectorAll('[data-switch-plan]').forEach(b => b.addEventListener('click', () => {
      state.planId = b.dataset.switchPlan;
      if (user) user.planId = state.planId;
      saveState(); toast('Plan updated'); renderApp();
    }));
    root.querySelectorAll('[data-demo-pay]').forEach(b => b.addEventListener('click', () => {
      const p = Data.PLANS.find(x => x.id === b.dataset.demoPay);
      if (!p || !user) return;
      user.planId = p.id;
      user.status = 'Paid';
      state.planId = p.id;
      state.invoices.unshift({
        id: 'INV-' + Math.floor(1000 + Math.random() * 9000),
        date: new Date().toISOString().slice(0, 10),
        plan: `${p.name} ($${p.priceMonthly}/mo)`,
        amount: p.priceMonthly,
        status: 'Paid',
        method: 'Demo Checkout (Connect Stripe for live cards)'
      });
      saveState(); toast(`Demo payment recorded! ${p.name} is now Active.`); renderApp();
    }));
  }

  // ======================== TAB 11: TEAM & PLAN ACCESS ========================
  function renderTeam(root, { plan }) {
    const seatPct = Math.min(100, Math.round((state.team.length / plan.maxUsers) * 100));
    const canAdd = state.team.length < plan.maxUsers;

    root.innerHTML = `
      <div class="card" style="margin-bottom:16px">
          <div class="card-head">
            <div><h3>Active Subscription &amp; 2-Week Free Trial</h3><p>${state.trialEmail ? `Trial registered to ${esc(state.trialEmail)} · ` : ''}${state.trialDaysLeft} days remaining in your free trial</p></div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span class="badge badge-success">${esc(plan.name)} · $${plan.priceMonthly}/mo</span>
              <button class="btn btn-outline btn-xs" id="btn-reset-all-demo">Reset Demo Data</button>
            </div>
          </div>
        <div class="mini-plan-grid">
          ${Data.PLANS.map(p => `
            <div class="mini-plan ${p.id === state.planId ? 'selected' : ''}" data-select-plan="${p.id}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong>${esc(p.name)}</strong>
                <span class="mono" style="font-weight:800">$${p.priceMonthly}/mo</span>
              </div>
              <div style="font-size:0.8rem;color:var(--emerald-dark);font-weight:600">${esc(p.userLabel)} · 14-day free trial</div>
              <div class="muted" style="font-size:0.76rem">${esc(p.access)}</div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;align-items:center;gap:12px;font-size:0.84rem">
          <strong>Seat Usage: ${state.team.length} / ${plan.maxUsers} users</strong>
          <div class="progress-track" style="flex:1;max-width:260px"><div class="progress-fill" style="width:${seatPct}%;background:${canAdd ? '#059669' : '#DC2626'}"></div></div>
          <button class="btn btn-primary btn-sm" id="btn-invite-user" ${canAdd ? '' : 'disabled'}>+ Invite Team Member</button>
        </div>
        ${!canAdd ? `<p class="text-rose" style="font-size:0.8rem;margin:8px 0 0">You've reached the ${plan.maxUsers}-user limit on ${esc(plan.name)}. Upgrade above to unlock more seats.</p>` : ''}
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head"><div><h3>Team Members</h3><p>Assign business access levels per person</p></div></div>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>User</th><th>Role</th><th>Status</th><th></th></tr></thead>
              <tbody>
                ${state.team.map(u => `
                  <tr>
                    <td><strong>${esc(u.name)}</strong><div class="muted" style="font-size:0.75rem">${esc(u.email)}</div></td>
                    <td>
                      <select class="inline-select" data-user-role="${u.id}">
                        ${Data.ROLE_DEFINITIONS.map(r => `<option value="${r.id}" ${u.role === r.id ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}
                      </select>
                    </td>
                    <td><span class="badge badge-success">${esc(u.status)}</span></td>
                    <td>${u.id !== 'u1' ? `<button class="icon-btn" style="color:var(--rose)" data-del-user="${u.id}">✕</button>` : '<span class="muted" style="font-size:0.72rem">Owner</span>'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><div><h3>Role Permission Matrix</h3><p>Granular access control for businesses</p></div></div>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Role</th><th>Audits</th><th>Payroll</th><th>Sched.</th><th>Billing</th><th>Export</th></tr></thead>
              <tbody>
                ${Data.ROLE_DEFINITIONS.map(r => `
                  <tr>
                    <td><strong>${esc(r.label)}</strong><div class="muted" style="font-size:0.72rem">${esc(r.desc)}</div></td>
                    <td>${r.perms.audits ? '✓' : '—'}</td>
                    <td>${r.perms.payroll ? '✓' : '—'}</td>
                    <td>${r.perms.scheduler ? '✓' : '—'}</td>
                    <td>${r.perms.billing ? '✓' : '—'}</td>
                    <td>${r.perms.export ? '✓' : '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-select-plan]').forEach(el => {
      el.addEventListener('click', () => {
        state.planId = el.dataset.selectPlan;
        const p = Data.PLANS.find(x => x.id === state.planId);
        if (state.team.length > p.maxUsers) state.team = state.team.slice(0, p.maxUsers);
        saveState(); toast(`Switched to ${p.name} ($${p.priceMonthly}/mo · ${p.userLabel})`); renderApp();
      });
    });
    document.getElementById('btn-invite-user')?.addEventListener('click', openInviteUserModal);
    document.getElementById('btn-reset-all-demo')?.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      state = defaultState();
      state.view = 'app';
      state.tab = 'team';
      saveState();
      toast('All demo data reset to fresh defaults');
      renderApp();
    });
    root.querySelectorAll('[data-user-role]').forEach(sel => {
      sel.addEventListener('change', () => {
        const u = state.team.find(x => x.id === sel.dataset.userRole);
        if (u) { u.role = sel.value; saveState(); toast('Role permissions updated'); }
      });
    });
    root.querySelectorAll('[data-del-user]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.team = state.team.filter(x => x.id !== btn.dataset.delUser);
        saveState(); renderApp();
      });
    });
  }

  // ======================== TAB 12: OWNER ADMIN (USERS & STRIPE) ========================
  function renderAdmin(root) {
    const accounts = state.accounts || [];
    const totalUsers = accounts.length;
    const paidAccs = accounts.filter(a => a.status === 'Paid' && a.role !== 'owner');
    const trialAccs = accounts.filter(a => a.status === 'Trial' && daysLeftForAccount(a) > 0);
    const expiringSoon = trialAccs.filter(a => daysLeftForAccount(a) <= 3);
    const mrr = paidAccs.reduce((s, a) => s + (Data.PLANS.find(p => p.id === a.planId)?.priceMonthly || 0), 0);

    const q = (state.adminSearch || '').toLowerCase();
    const filtered = accounts.filter(a => !q || (a.username + ' ' + a.email + ' ' + a.status + ' ' + a.planId).toLowerCase().includes(q));

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span>Total Accounts</span></div>
          <div class="kpi-value">${totalUsers}</div>
          <div class="kpi-foot">${accounts.filter(a => a.source === 'Self-Signup').length} self-signed up on this browser</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Active Free Trials</span></div>
          <div class="kpi-value text-amber">${trialAccs.length}</div>
          <div class="kpi-foot">${expiringSoon.length} expiring within 3 days</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Paid Subscribers</span></div>
          <div class="kpi-value text-emerald">${paidAccs.length}</div>
          <div class="kpi-foot">Excluding owner seat</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Estimated MRR</span></div>
          <div class="kpi-value text-emerald">${money(mrr)}<small style="font-size:0.78rem;color:var(--muted)">/mo</small></div>
          <div class="kpi-foot">${money(mrr * 12)}/yr run rate</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-head">
          <div><h3>💳 Receive Real Payments — Stripe Payment Links</h3><p>Create 3 recurring links in <strong>Stripe Dashboard → Payment Links</strong> ($20, $50, $130/mo) and paste them here so customers pay straight into your bank account.</p></div>
          <span class="stripe-badge">Stripe Checkout</span>
        </div>
        <form id="stripe-links-form">
          <div class="grid-3" style="margin-bottom:12px">
            <div class="field"><label>Starter ($20/mo) Link</label><input type="url" name="starter" placeholder="https://buy.stripe.com/..." value="${esc(state.stripeLinks.starter)}" /></div>
            <div class="field"><label>Business Growth ($50/mo) Link</label><input type="url" name="growth" placeholder="https://buy.stripe.com/..." value="${esc(state.stripeLinks.growth)}" /></div>
            <div class="field"><label>Enterprise ($130/mo) Link</label><input type="url" name="enterprise" placeholder="https://buy.stripe.com/..." value="${esc(state.stripeLinks.enterprise)}" /></div>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Save Stripe Payment Links</button>
        </form>
      </div>

      <div class="card">
        <div class="toolbar-row">
          <div><h3 style="margin:0">Registered Users Directory</h3><p class="muted" style="font-size:0.78rem;margin:2px 0 0">Manage trials, mark paid after Stripe confirmation, or export your user list</p></div>
          <div class="spacer"></div>
          <input type="search" id="admin-search" placeholder="Search username or email…" value="${esc(state.adminSearch)}" />
          <button class="btn btn-outline btn-sm" id="btn-export-users">⬇ Export Users CSV</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>User</th><th>Plan</th><th>Status</th><th>Trial Left</th><th>Signed Up</th><th>Source</th><th>Actions</th></tr></thead>
            <tbody>
              ${filtered.map(a => {
                const pl = Data.PLANS.find(p => p.id === a.planId) || Data.PLANS[0];
                const dLeft = daysLeftForAccount(a);
                const badge = a.status === 'Paid' ? 'badge-success' : a.status === 'Trial' && dLeft > 0 ? (dLeft <= 3 ? 'badge-warning' : 'badge-info') : 'badge-danger';
                return `
                  <tr>
                    <td><strong>@${esc(a.username)}</strong><div class="muted" style="font-size:0.74rem">${esc(a.email)}</div></td>
                    <td>${esc(pl.name)} <span class="mono muted">$${pl.priceMonthly}</span></td>
                    <td><span class="badge ${badge}">${esc(a.status === 'Trial' && dLeft === 0 ? 'Expired' : a.status)}</span></td>
                    <td class="mono">${a.status === 'Paid' ? 'Paid' : `${dLeft}d`}</td>
                    <td class="mono muted" style="font-size:0.78rem">${esc(a.createdAt || '—')}</td>
                    <td><span class="badge badge-neutral">${esc(a.source || 'User')}</span></td>
                    <td>
                      ${a.role === 'owner' ? '<span class="muted" style="font-size:0.74rem">Owner</span>' : `
                        <div style="display:flex;gap:4px;flex-wrap:wrap">
                          <button class="btn btn-outline btn-xs" data-acc-paid="${a.id}">${a.status === 'Paid' ? 'Set Trial' : 'Mark Paid'}</button>
                          <button class="btn btn-outline btn-xs" data-acc-ext="${a.id}">+7d</button>
                          <button class="btn btn-danger btn-xs" data-acc-exp="${a.id}">Expire</button>
                          <button class="icon-btn" style="color:var(--rose)" data-acc-del="${a.id}" title="Delete user">✕</button>
                        </div>
                      `}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="architecture-note">
        <h4>Important: How to see ALL customers across every phone &amp; computer</h4>
        <p style="margin:0">Right now AuditManage is hosted as a <strong>static site on GitHub Pages</strong>, which has no central database — so accounts created here are stored privately in each visitor's own browser (<code>localStorage</code>), and Stripe Payment Links work immediately to collect real money into your Stripe dashboard.</p>
        <ul>
          <li><strong>Step 1 (Collect Money Today):</strong> Create free Stripe account → add 3 Payment Links ($20, $50, $130/mo w/ 14-day free trial) → paste them above. You can see every paying customer immediately inside <strong>dashboard.stripe.com/customers</strong>.</li>
          <li><strong>Step 2 (Central User Database &amp; Real Login):</strong> Connect a free <strong>Supabase</strong> (Auth + Postgres) or <strong>Firebase</strong> backend so every visitor's username/password account is synced to one real admin table you can view from anywhere.</li>
          <li><strong>Step 3 (Auto-Unlock on Payment):</strong> Connect a Stripe webhook (Supabase Edge Function or Vercel API route) to automatically flip a customer's status from <code>Trial</code> → <code>Paid</code> when Stripe charges their card.</li>
        </ul>
      </div>
    `;

    document.getElementById('stripe-links-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.stripeLinks = {
        starter: String(fd.get('starter') || '').trim(),
        growth: String(fd.get('growth') || '').trim(),
        enterprise: String(fd.get('enterprise') || '').trim()
      };
      saveState(); toast('Stripe Payment Links saved!'); renderApp();
    });
    document.getElementById('admin-search')?.addEventListener('input', e => { state.adminSearch = e.target.value; renderApp(); });
    document.getElementById('btn-export-users')?.addEventListener('click', () => {
      const csv = Engine.toCSV(
        ['Username', 'Email', 'Plan', 'Monthly Price', 'Status', 'Trial Days Left', 'Signed Up', 'Last Login', 'Source'],
        state.accounts.map(a => {
          const pl = Data.PLANS.find(p => p.id === a.planId) || Data.PLANS[0];
          return [a.username, a.email, pl.name, pl.priceMonthly, a.status, a.status === 'Paid' ? 'Paid' : daysLeftForAccount(a), a.createdAt, a.lastLogin, a.source];
        })
      );
      downloadFile('auditmanage-users.csv', csv);
    });
    root.querySelectorAll('[data-acc-paid]').forEach(b => b.addEventListener('click', () => {
      const a = state.accounts.find(x => x.id === b.dataset.accPaid);
      if (a) { a.status = a.status === 'Paid' ? 'Trial' : 'Paid'; if (a.status === 'Trial') a.trialEndsAt = isoDaysFromNow(14); saveState(); renderApp(); }
    }));
    root.querySelectorAll('[data-acc-ext]').forEach(b => b.addEventListener('click', () => {
      const a = state.accounts.find(x => x.id === b.dataset.accExt);
      if (a) {
        const base = Math.max(Date.now(), new Date(a.trialEndsAt).getTime());
        a.trialEndsAt = new Date(base + 7 * 86400000).toISOString();
        a.status = 'Trial';
        saveState(); toast(`Extended @${a.username}'s trial by 7 days`); renderApp();
      }
    }));
    root.querySelectorAll('[data-acc-exp]').forEach(b => b.addEventListener('click', () => {
      const a = state.accounts.find(x => x.id === b.dataset.accExp);
      if (a) { a.status = 'Expired'; a.trialEndsAt = isoDaysFromNow(-1); saveState(); toast(`Expired @${a.username}'s trial`); renderApp(); }
    }));
    root.querySelectorAll('[data-acc-del]').forEach(b => b.addEventListener('click', () => {
      state.accounts = state.accounts.filter(x => x.id !== b.dataset.accDel);
      saveState(); toast('User deleted'); renderApp();
    }));
  }

  // ======================== MODALS ========================
  function openModal(html) {
    const bd = document.getElementById('modal-backdrop');
    const card = document.getElementById('modal-card');
    card.innerHTML = html;
    bd.hidden = false;
    card.querySelector('[data-close-modal]')?.addEventListener('click', closeModal);
  }
  function closeModal() { document.getElementById('modal-backdrop').hidden = true; }

  function openTrialModal(planId = 'growth') {
    const p = Data.PLANS.find(x => x.id === planId) || Data.PLANS[1];
    openModal(`
      <div class="modal-head"><h3>Start Your 2-Week Free Trial</h3><button class="icon-btn" style="color:var(--text)" data-close-modal>✕</button></div>
      <p class="muted" style="font-size:0.86rem">Try <strong>${esc(p.name)}</strong> (<strong>$${p.priceMonthly}/mo</strong> after 14 days · ${esc(p.userLabel)}). No credit card charged in this demo.</p>
      <form id="trial-form">
        <div class="field" style="margin-bottom:10px"><label>Select Plan</label>
          <select name="planId">${Data.PLANS.map(pl => `<option value="${pl.id}" ${pl.id === p.id ? 'selected' : ''}>${esc(pl.name)} — $${pl.priceMonthly}/mo (${esc(pl.userLabel)})</option>`).join('')}</select>
        </div>
        <div class="field" style="margin-bottom:10px"><label>Business Field or Personal</label>
          <select name="industryId">${Object.values(Data.INDUSTRIES).map(i => `<option value="${i.id}" ${i.id === state.industryId ? 'selected' : ''}>${i.icon} ${esc(i.name)}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Work or Personal Email</label><input type="email" name="email" placeholder="you@company.com" required /></div>
        <div class="modal-actions">
          <button type="button" class="btn btn-outline" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary">Activate 14-Day Free Trial →</button>
        </div>
      </form>
    `);
    document.getElementById('trial-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.planId = fd.get('planId');
      state.trialEmail = fd.get('email');
      state.trialDaysLeft = 14;
      const indId = fd.get('industryId');
      const targetPlan = Data.PLANS.find(x => x.id === state.planId);
      if (state.team.length > targetPlan.maxUsers) state.team = state.team.slice(0, targetPlan.maxUsers);
      closeModal();
      switchIndustry(indId, true);
      showView('app', 'overview');
      toast(`14-day free trial active on ${targetPlan.name}!`);
    });
  }

  function openAddTxModal() {
    openModal(`
      <div class="modal-head"><h3>Add Manual Transaction</h3><button class="icon-btn" style="color:var(--text)" data-close-modal>✕</button></div>
      <form id="tx-form">
        <div class="form-grid">
          <div class="field"><label>Date</label><input type="date" name="date" value="2026-12-30" required /></div>
          <div class="field"><label>Amount (negative = expense)</label><input type="number" step="0.01" name="amount" placeholder="-125.00" required /></div>
          <div class="field"><label>Merchant / Description</label><input type="text" name="merchant" placeholder="Staples / Client Deposit" required /></div>
          <div class="field"><label>Category</label><select name="category">${Object.values(Data.CATEGORIES).map(c => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}</select></div>
        </div>
        <div class="modal-actions"><button type="button" class="btn btn-outline" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary">Save Entry</button></div>
      </form>
    `);
    document.getElementById('tx-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const cat = fd.get('category');
      state.transactions.unshift({
        id: 'tx_' + Date.now(), date: fd.get('date'), merchant: fd.get('merchant'),
        amount: parseFloat(fd.get('amount')) || 0, category: cat, account: 'Manual Entry',
        deductible: !!Data.CATEGORIES[cat]?.deductible, notes: 'Added manually'
      });
      saveState(); closeModal(); toast('Transaction added'); renderApp();
    });
  }

  function openAddShiftModal() {
    openModal(`
      <div class="modal-head"><h3>Add Employee Shift</h3><button class="icon-btn" style="color:var(--text)" data-close-modal>✕</button></div>
      <form id="shift-form">
        <div class="form-grid">
          <div class="field"><label>Employee</label><select name="empId">${state.employees.map(e => `<option value="${e.id}">${esc(e.name)} (${esc(e.role)})</option>`).join('')}</select></div>
          <div class="field"><label>Day</label><select name="day">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<option value="${d}">${d}</option>`).join('')}</select></div>
          <div class="field"><label>Start Hour (6–21)</label><input type="number" name="start" min="6" max="21" value="9" required /></div>
          <div class="field"><label>End Hour (7–23)</label><input type="number" name="end" min="7" max="23" value="17" required /></div>
        </div>
        <div class="modal-actions"><button type="button" class="btn btn-outline" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary">Add Shift</button></div>
      </form>
    `);
    document.getElementById('shift-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const start = parseInt(fd.get('start'), 10), end = parseInt(fd.get('end'), 10);
      if (end <= start) { toast('End hour must be after start hour'); return; }
      state.shifts.push({ id: 'sh_' + Date.now(), empId: fd.get('empId'), day: fd.get('day'), start, end });
      saveState(); closeModal(); toast('Shift added'); renderApp();
    });
  }

  function openAddMileageModal() {
    openModal(`
      <div class="modal-head"><h3>Log Trip &amp; Gas Expense</h3><button class="icon-btn" style="color:var(--text)" data-close-modal>✕</button></div>
      <form id="ml-form">
        <div class="form-grid">
          <div class="field"><label>Date</label><input type="date" name="date" value="2026-12-31" required /></div>
          <div class="field"><label>Vehicle</label><input type="text" name="vehicle" placeholder="Ford Transit #1" required /></div>
          <div class="field"><label>Trip Purpose</label><input type="text" name="purpose" placeholder="Supplier pickup / client visit" required /></div>
          <div class="field"><label>Type</label><select name="category"><option value="Business">Business (Deductible)</option><option value="Personal">Personal</option></select></div>
          <div class="field"><label>Miles Driven</label><input type="number" name="miles" min="1" step="0.1" value="42" required /></div>
          <div class="field"><label>Fuel Cost ($)</label><input type="number" name="fuelCost" min="0" step="0.01" value="9.50" required /></div>
          <div class="field"><label>Vehicle MPG</label><input type="number" name="mpg" min="5" max="150" step="0.1" value="21" required /></div>
        </div>
        <div class="modal-actions"><button type="button" class="btn btn-outline" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary">Save Log</button></div>
      </form>
    `);
    document.getElementById('ml-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.mileage.unshift({
        id: 'ml_' + Date.now(), date: fd.get('date'), vehicle: fd.get('vehicle'),
        purpose: fd.get('purpose'), category: fd.get('category'),
        miles: parseFloat(fd.get('miles')) || 0, fuelCost: parseFloat(fd.get('fuelCost')) || 0, mpg: parseFloat(fd.get('mpg')) || 20
      });
      saveState(); closeModal(); toast('Trip & fuel logged'); renderApp();
    });
  }

  function openInviteUserModal() {
    openModal(`
      <div class="modal-head"><h3>Invite Team Member</h3><button class="icon-btn" style="color:var(--text)" data-close-modal>✕</button></div>
      <form id="user-form">
        <div class="field" style="margin-bottom:10px"><label>Full Name</label><input type="text" name="name" placeholder="Taylor Brooks" required /></div>
        <div class="field" style="margin-bottom:10px"><label>Email</label><input type="email" name="email" placeholder="taylor@yourbusiness.com" required /></div>
        <div class="field"><label>Access Role</label><select name="role">${Data.ROLE_DEFINITIONS.map(r => `<option value="${r.id}">${esc(r.label)}</option>`).join('')}</select></div>
        <div class="modal-actions"><button type="button" class="btn btn-outline" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary">Send Invite</button></div>
      </form>
    `);
    document.getElementById('user-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.team.push({ id: 'u_' + Date.now(), name: fd.get('name'), email: fd.get('email'), role: fd.get('role'), status: 'Invited', lastActive: 'Pending' });
      saveState(); closeModal(); toast('Team member invited!'); renderApp();
    });
  }

  // ======================== GLOBAL EVENT BINDINGS ========================
  document.addEventListener('click', (e) => {
    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const act = actionEl.dataset.action;
      if (act === 'open-app') {
        if (actionEl.dataset.tab) state.tab = actionEl.dataset.tab;
        showView('app', state.tab);
      } else if (act === 'open-login') {
        state.authMode = 'login';
        showView('auth');
      } else if (act === 'open-signup' || act === 'open-trial') {
        state.authMode = 'signup';
        state.authPresetPlan = actionEl.dataset.plan || 'growth';
        showView('auth');
      }
    }

    const launchInd = e.target.closest('[data-launch-industry]');
    if (launchInd) {
      switchIndustry(launchInd.dataset.launchIndustry, true);
      showView('app', 'payroll');
    }

    const tabJump = e.target.closest('[data-tab-jump]');
    if (tabJump) {
      state.tab = tabJump.dataset.tabJump;
      saveState(); renderApp();
      document.getElementById('app-sidebar')?.classList.remove('open');
    }

    const sideTab = e.target.closest('.side-link[data-tab]');
    if (sideTab) {
      state.tab = sideTab.dataset.tab;
      saveState(); renderApp();
      document.getElementById('app-sidebar')?.classList.remove('open');
    }

    const faqBtn = e.target.closest('[data-faq]');
    if (faqBtn) {
      const ans = faqBtn.nextElementSibling;
      const open = !ans.hidden;
      ans.hidden = open;
      faqBtn.setAttribute('aria-expanded', String(!open));
      faqBtn.lastElementChild.textContent = open ? '+' : '−';
    }
  });

  document.getElementById('btn-back-landing')?.addEventListener('click', () => showView('landing'));
  document.getElementById('app-brand-home')?.addEventListener('click', (e) => { e.preventDefault(); showView('landing'); });
  document.getElementById('auth-brand-home')?.addEventListener('click', (e) => { e.preventDefault(); showView('landing'); });
  document.getElementById('btn-signout')?.addEventListener('click', () => {
    state.currentUserId = null;
    saveState();
    toast('Signed out');
    showView('landing');
  });
  document.getElementById('btn-print-report')?.addEventListener('click', () => { window.print(); });
  document.getElementById('global-industry-select')?.addEventListener('change', (e) => switchIndustry(e.target.value, true));
  document.getElementById('global-period-select')?.addEventListener('change', (e) => { state.period = e.target.value; saveState(); renderApp(); });

  document.getElementById('mobile-nav-toggle')?.addEventListener('click', () => document.querySelector('.site-nav')?.classList.toggle('open'));
  document.getElementById('sidebar-open')?.addEventListener('click', () => document.getElementById('app-sidebar')?.classList.add('open'));
  document.getElementById('sidebar-close')?.addEventListener('click', () => document.getElementById('app-sidebar')?.classList.remove('open'));
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => { if (e.target.id === 'modal-backdrop') closeModal(); });

  // AI Bo drawer toggle
  const toggleDrawer = (force) => {
    const d = document.getElementById('aibo-drawer');
    if (!d) return;
    d.hidden = force !== undefined ? !force : !d.hidden;
    if (!d.hidden) renderAIBoDrawerMessages();
  };
  document.getElementById('aibo-fab')?.addEventListener('click', () => toggleDrawer());
  document.getElementById('topbar-aibo-btn')?.addEventListener('click', () => toggleDrawer(true));
  document.getElementById('aibo-drawer-close')?.addEventListener('click', () => toggleDrawer(false));
  document.getElementById('aibo-drawer-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const inp = document.getElementById('aibo-drawer-input');
    sendAIBoMessage(inp.value);
    inp.value = '';
  });

  // Boot
  renderLanding();
  showView(state.view, state.tab);
})();
