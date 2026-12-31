// AuditManage — Client-side Financial Audit Engine, Tax Write-Off Builder, CSV Parser, Scheduler Optimizer & AI Bo

window.AIAuditEngine = (() => {
  const { CATEGORIES, MONTHS, IRS_WRITE_OFF_MAP } = window.AIAuditData;

  const KEYWORD_RULES = [
    { cat: 'revenue', terms: ['deposit', 'payroll deposit', 'direct dep', 'stripe', 'square', 'shopify', 'settlement', 'invoice paid', 'ach credit', 'client payment', 'paycheck', 'salary'] },
    { cat: 'payroll', terms: ['gusto', 'adp', 'paychex', 'rippling', 'payroll', 'wages', 'direct wage', 'employee pay'] },
    { cat: 'rent', terms: ['rent', 'lease', 'property', 'apartments', 'landlord', 'commerce park', 'storage unit'] },
    { cat: 'inventory', terms: ['sysco', 'us foods', 'wholesale', 'mckesson', 'home depot pro', 'supplier', 'inventory', 'distributor', 'uline'] },
    { cat: 'grocery', terms: ['whole foods', 'trader joe', 'costco', 'kroger', 'safeway', 'aldi', 'walmart grocery', 'publix', 'grocery', 'supermarket', 'fresh market', 'instacart'] },
    { cat: 'fuel_gas', terms: ['shell', 'chevron', 'exxon', 'mobil', 'bp ', 'texaco', 'gas station', 'fuel', 'sunoco', 'speedway', 'fleet card', 'pilot', 'loves travel'] },
    { cat: 'travel', terms: ['delta', 'united', 'american air', 'southwest', 'airline', 'hotel', 'marriott', 'hilton', 'airbnb', 'hyatt', 'expedia', 'uber', 'lyft', 'hertz', 'enterprise rent', 'courier'] },
    { cat: 'entertainment', terms: ['amc', 'netflix live', 'concert', 'ticketmaster', 'bistro', 'restaurant', 'bar ', 'ramen', 'dining', 'starbucks', 'coffee', 'bowling', 'golf', 'brewery', 'cinema', 'movie', 'doordash', 'ubereats', 'chipotle', 'entertainment'] },
    { cat: 'office_supplies', terms: ['staples', 'office depot', 'officemax', 'paper', 'toner', 'amazon business', 'fedex office', 'ups store', 'supplies'] },
    { cat: 'software', terms: ['quickbooks', 'slack', 'google workspace', 'adobe', 'canva', 'hubspot', 'zoom', 'netflix', 'spotify', 'hulu', 'disney+', 'openai', 'aws', 'azure', 'dropbox', 'notion', 'salesforce', 'figma', 'microsoft 365', 'software', 'saas', 'fitness gym', 'crm', 'subscription'] },
    { cat: 'marketing', terms: ['meta ads', 'facebook ads', 'google ads', 'tiktok ads', 'linkedin ads', 'mailchimp', 'klaviyo', 'yelp ads', 'print promo', 'marketing', 'advertising'] },
    { cat: 'utilities', terms: ['electric', 'water', 'comcast', 'xfinity', 'verizon', 'at&t', 't-mobile', 'internet', 'fiber', 'utility', 'pg&e', 'coned', 'sewer', 'waste mgmt'] },
    { cat: 'insurance', terms: ['insurance', 'geico', 'state farm', 'progressive', 'allstate', 'next commercial', 'hartford', 'workers comp', 'hiscox'] },
    { cat: 'maintenance', terms: ['repair', 'hvac', 'plumbing', 'mechanic', 'autozone', 'jiffy lube', 'tire', 'maintenance', 'service call', 'handyman'] },
    { cat: 'professional_services', terms: ['cpa', 'accounting', 'legal', 'attorney', 'law firm', 'consulting', 'advisory', 'harbor cpa'] },
    { cat: 'taxes', terms: ['irs', 'tax payment', 'franchise tax', 'sales tax', 'treasury', 'dept of revenue', 'estimated tax'] },
    { cat: 'loan_debt', terms: ['loan', 'sba', 'debt', 'financing', 'mortgage', 'equipment term', 'interest payment'] },
    { cat: 'shopping', terms: ['amazon', 'target', 'best buy', 'walmart', 'apple store', 'ikea', 'nordstrom', 'nike', 'mall', 'retail', 'etsy', 'wayfair'] }
  ];

  function autoCategorize(merchant, amount) {
    const text = String(merchant || '').toLowerCase();
    if (amount > 0) {
      if (text.includes('refund') || text.includes('return')) return 'shopping';
      return 'revenue';
    }
    for (const rule of KEYWORD_RULES) {
      if (rule.cat === 'revenue') continue;
      if (rule.terms.some(t => text.includes(t))) return rule.cat;
    }
    return 'misc';
  }

  function parseCSVText(csvText, accountLabel = 'Uploaded Bank CSV') {
    const lines = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim().length > 0);
    if (lines.length < 2) return { transactions: [], error: 'CSV needs a header row and at least one transaction row.' };

    const splitLine = (line) => {
      const out = [];
      let cur = '', inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { inQ = !inQ; continue; }
        if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; continue; }
        cur += ch;
      }
      out.push(cur.trim());
      return out;
    };

    const headers = splitLine(lines[0]).map(h => h.toLowerCase());
    const findIdx = (keys) => headers.findIndex(h => keys.some(k => h.includes(k)));

    const dateIdx = findIdx(['date', 'posted', 'trans']);
    const descIdx = findIdx(['description', 'merchant', 'name', 'payee', 'memo']);
    const amtIdx = findIdx(['amount', 'total', 'value']);
    const debitIdx = findIdx(['debit', 'withdrawal', 'outflow']);
    const creditIdx = findIdx(['credit', 'deposit', 'inflow']);
    const catIdx = findIdx(['category']);

    if (dateIdx === -1 || descIdx === -1 || (amtIdx === -1 && debitIdx === -1 && creditIdx === -1)) {
      return { transactions: [], error: 'Could not detect Date, Description, and Amount columns. Download our sample CSV template for the expected format.' };
    }

    const parseMoney = (s) => {
      if (!s) return 0;
      const cleaned = String(s).replace(/[$,\s]/g, '').replace(/\((.+)\)/, '-$1');
      const v = parseFloat(cleaned);
      return Number.isFinite(v) ? v : 0;
    };

    const normalizeDate = (s) => {
      const str = String(s || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
      const slash = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
      if (slash) {
        let y = slash[3];
        if (y.length === 2) y = '20' + y;
        return `${y}-${String(slash[1]).padStart(2, '0')}-${String(slash[2]).padStart(2, '0')}`;
      }
      const d = new Date(str);
      if (!isNaN(d.getTime())) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
      return '2026-12-01';
    };

    const parsed = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitLine(lines[i]);
      if (cols.length < 2) continue;
      const merchant = cols[descIdx] || 'Bank Transaction';
      let amount = 0;
      if (amtIdx !== -1 && cols[amtIdx] !== '') {
        amount = parseMoney(cols[amtIdx]);
      } else {
        const deb = debitIdx !== -1 ? Math.abs(parseMoney(cols[debitIdx])) : 0;
        const cred = creditIdx !== -1 ? Math.abs(parseMoney(cols[creditIdx])) : 0;
        amount = cred - deb;
      }
      if (amount === 0) continue;

      let category = autoCategorize(merchant, amount);
      if (catIdx !== -1 && cols[catIdx]) {
        const rawCat = cols[catIdx].toLowerCase();
        const matched = Object.values(CATEGORIES).find(c => c.id === rawCat || c.label.toLowerCase().includes(rawCat));
        if (matched) category = matched.id;
      }

      parsed.push({
        id: `csv_${Date.now()}_${i}`,
        date: normalizeDate(cols[dateIdx]),
        merchant,
        amount: Number(amount.toFixed(2)),
        category,
        account: accountLabel,
        deductible: !!CATEGORIES[category]?.deductible,
        notes: 'Imported from CSV'
      });
    }

    if (!parsed.length) return { transactions: [], error: 'No valid transaction rows were found in that file.' };
    return { transactions: parsed.sort((a, b) => b.date.localeCompare(a.date)), error: null };
  }

  function filterTransactions(transactions, period) {
    if (!period || period === 'year' || period === 'all') return transactions;
    // Month format: '2026-12'
    if (/^\d{4}-\d{2}$/.test(period)) {
      return transactions.filter(t => t.date.startsWith(period));
    }
    if (period === 'quarter') {
      return transactions.filter(t => {
        const m = parseInt((t.date || '').slice(5, 7), 10);
        return m >= 10 && m <= 12;
      });
    }
    return transactions;
  }

  function analyzeFinancials(transactions, industry, period = 'year') {
    const txs = filterTransactions(transactions, period);
    const monthsCovered = new Set(txs.map(t => t.date.slice(0, 7))).size || 1;

    let totalIncome = 0, totalExpenses = 0, totalPayroll = 0, deductibleTotal = 0;
    const byCategory = {};
    const byMonth = {};
    const merchantStats = {};

    MONTHS.forEach((_, idx) => {
      const mKey = `2026-${String(idx + 1).padStart(2, '0')}`;
      byMonth[mKey] = { income: 0, expense: 0, net: 0, payroll: 0, cats: {} };
    });

    txs.forEach(t => {
      const amt = Number(t.amount) || 0;
      const cat = CATEGORIES[t.category] ? t.category : 'misc';
      const mKey = (t.date || '').slice(0, 7);
      if (!byMonth[mKey]) byMonth[mKey] = { income: 0, expense: 0, net: 0, payroll: 0, cats: {} };

      if (amt >= 0) {
        totalIncome += amt;
        byMonth[mKey].income += amt;
      } else {
        const abs = Math.abs(amt);
        totalExpenses += abs;
        byMonth[mKey].expense += abs;
        byMonth[mKey].cats[cat] = (byMonth[mKey].cats[cat] || 0) + abs;
        if (cat === 'payroll') {
          totalPayroll += abs;
          byMonth[mKey].payroll += abs;
        }
        if (t.deductible) deductibleTotal += abs;
        if (!byCategory[cat]) {
          byCategory[cat] = { id: cat, label: CATEGORIES[cat].label, color: CATEGORIES[cat].color, icon: CATEGORIES[cat].icon, total: 0, count: 0, deductible: 0, monthlyAvg: 0 };
        }
        byCategory[cat].total += abs;
        byCategory[cat].count += 1;
        if (t.deductible) byCategory[cat].deductible += abs;

        const mNorm = t.merchant.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
        if (!merchantStats[mNorm]) {
          merchantStats[mNorm] = { name: t.merchant, total: 0, count: 0, amounts: [], months: new Set(), cat };
        }
        merchantStats[mNorm].total += abs;
        merchantStats[mNorm].count += 1;
        merchantStats[mNorm].amounts.push(abs);
        merchantStats[mNorm].months.add(mKey);
      }
      byMonth[mKey].net = byMonth[mKey].income - byMonth[mKey].expense;
    });

    const categories = Object.values(byCategory)
      .map(c => {
        c.pct = totalExpenses > 0 ? (c.total / totalExpenses) * 100 : 0;
        c.monthlyAvg = c.total / monthsCovered;
        return c;
      })
      .sort((a, b) => b.total - a.total);

    // Duplicate detection (same date, same merchant, same amount)
    const dupMap = {};
    const duplicates = [];
    txs.forEach(t => {
      if (t.amount >= 0) return;
      const key = `${t.date}|${t.merchant.toLowerCase().trim()}|${Math.abs(t.amount).toFixed(2)}`;
      if (dupMap[key]) {
        duplicates.push({ ...t, reason: 'Duplicate date, merchant & exact amount' });
      } else {
        dupMap[key] = t;
      }
    });

    // Unusual / high-variance anomalies
    const anomalies = [];
    txs.forEach(t => {
      if (t.amount >= 0) return;
      const lower = (t.merchant + ' ' + (t.notes || '')).toLowerCase();
      if (lower.includes('unrecognized') || lower.includes('surcharge') || lower.includes('penalty') || lower.includes('unexpected')) {
        anomalies.push({ ...t, reason: t.notes || 'Flagged unusual charge' });
      }
    });

    // Recurring subscriptions detector
    const subscriptions = Object.values(merchantStats)
      .filter(m => m.months.size >= 3 && (m.cat === 'software' || m.name.toLowerCase().includes('gym') || m.name.toLowerCase().includes('internet') || m.name.toLowerCase().includes('insurance')))
      .map(m => {
        const avg = m.total / m.months.size;
        const lower = m.name.toLowerCase();
        const flagged = lower.includes('unused') || lower.includes('legacy') || lower.includes('overlaps') || lower.includes('adobe') || lower.includes('zoom');
        let note = 'Active recurring charge';
        if (lower.includes('legacy')) note = 'Overlaps active CRM — likely removable';
        else if (lower.includes('unused')) note = 'Low usage detected — candidate to cancel';
        else if (lower.includes('adobe')) note = 'Audit seat count — often 1+ idle license';
        else if (lower.includes('zoom')) note = 'Overlaps Google Workspace Meet';
        return { name: m.name, monthlyCost: avg, annualCost: avg * 12, monthsSeen: m.months.size, cat: m.cat, flagged, note };
      })
      .sort((a, b) => (b.flagged ? 1 : 0) - (a.flagged ? 1 : 0) || b.monthlyCost - a.monthlyCost);

    const netIncome = totalIncome - totalExpenses;
    const profitMargin = totalIncome > 0 ? (netIncome / totalIncome) * 100 : 0;
    const payrollPctOfRev = totalIncome > 0 ? (totalPayroll / totalIncome) * 100 : 0;
    const monthlyBurn = totalExpenses / monthsCovered;
    const monthlyRev = totalIncome / monthsCovered;
    const estTaxesOwed = Math.max(0, netIncome * (industry.mode === 'personal' ? 0.18 : 0.21));
    const quarterlyTaxEst = (estTaxesOwed / monthsCovered) * 3;

    // Health Score (0-100)
    let score = 76;
    if (profitMargin >= (industry.targetMargin || 15)) score += 10;
    else if (profitMargin < 5) score -= 18;
    else if (profitMargin < 10) score -= 8;
    if (industry.mode === 'business') {
      const [minP, maxP] = industry.payrollBenchmark;
      if (payrollPctOfRev > maxP + 4) score -= 12;
      else if (payrollPctOfRev > maxP) score -= 5;
      else if (payrollPctOfRev >= minP) score += 6;
    }
    score -= duplicates.length * 4;
    score -= anomalies.length * 3;
    const flaggedSubs = subscriptions.filter(s => s.flagged).length;
    score -= flaggedSubs * 3;
    score = Math.max(28, Math.min(97, Math.round(score)));

    // Actionable Cost-Cutting Opportunities
    const opportunities = [];
    const flaggedSubSavings = subscriptions.filter(s => s.flagged).reduce((s, x) => s + x.monthlyCost * (x.name.toLowerCase().includes('adobe') ? 0.33 : 1), 0);
    if (flaggedSubSavings > 10) {
      opportunities.push({
        id: 'opp_saas',
        title: 'Cancel unused & overlapping subscriptions',
        category: 'Software & Subscriptions',
        monthlySavings: Math.round(flaggedSubSavings),
        effort: 'Easy',
        impact: 'High',
        detail: `${flaggedSubs} recurring subscriptions flagged for overlap or idle seats.`
      });
    }
    if (duplicates.length > 0) {
      const dupTotal = duplicates.reduce((s, d) => s + Math.abs(d.amount), 0);
      opportunities.push({
        id: 'opp_dup',
        title: 'Dispute duplicate bank charges',
        category: 'Audit Recovery',
        monthlySavings: Math.round(dupTotal / monthsCovered),
        effort: 'Easy',
        impact: 'High',
        detail: `${duplicates.length} exact duplicate charge(s) totaling $${dupTotal.toFixed(2)} detected.`
      });
    }
    if (industry.mode === 'business' && payrollPctOfRev > industry.payrollBenchmark[1] - 0.5) {
      const targetPayroll = monthlyRev * (industry.payrollBenchmark[1] / 100);
      const excess = Math.max(450, (totalPayroll / monthsCovered) - targetPayroll);
      opportunities.push({
        id: 'opp_payroll',
        title: 'Trim off-peak overstaffing & overtime',
        category: 'Payroll & Scheduling',
        monthlySavings: Math.round(excess * 0.7),
        effort: 'Medium',
        impact: 'Critical',
        detail: `Payroll is ${payrollPctOfRev.toFixed(1)}% of revenue (healthy range: ${industry.payrollBenchmark[0]}–${industry.payrollBenchmark[1]}%).`
      });
    }
    const fuelCat = byCategory['fuel_gas'];
    if (fuelCat && fuelCat.monthlyAvg > 90) {
      opportunities.push({
        id: 'opp_fuel',
        title: 'Batch routes & enforce fuel card rebates',
        category: 'Gas & Mileage',
        monthlySavings: Math.round(fuelCat.monthlyAvg * 0.14),
        effort: 'Easy',
        impact: 'Medium',
        detail: `Average fuel spend is $${fuelCat.monthlyAvg.toFixed(0)}/mo. Batching errands cuts ~14%.`
      });
    }
    const officeCat = byCategory['office_supplies'];
    if (officeCat && officeCat.monthlyAvg > 80) {
      opportunities.push({
        id: 'opp_office',
        title: 'Consolidate office supply orders to bulk vendor',
        category: 'Office Supplies',
        monthlySavings: Math.round(officeCat.monthlyAvg * 0.18),
        effort: 'Easy',
        impact: 'Medium',
        detail: `Switching ad-hoc supply orders to monthly bulk saves ~18%.`
      });
    }
    const entCat = byCategory['entertainment'];
    if (entCat && entCat.monthlyAvg > 120) {
      opportunities.push({
        id: 'opp_ent',
        title: 'Set monthly cap on entertainment & dining',
        category: 'Entertainment & Dining',
        monthlySavings: Math.round(entCat.monthlyAvg * 0.22),
        effort: 'Easy',
        impact: 'Medium',
        detail: `Entertainment & dining averages $${entCat.monthlyAvg.toFixed(0)}/mo — trimming 22% keeps lifestyle intact.`
      });
    }
    const shopCat = byCategory['shopping'];
    if (shopCat && shopCat.monthlyAvg > 120) {
      opportunities.push({
        id: 'opp_shop',
        title: 'Add 48-hour approval rule on retail shopping',
        category: 'Shopping & Retail',
        monthlySavings: Math.round(shopCat.monthlyAvg * 0.2),
        effort: 'Easy',
        impact: 'Medium',
        detail: `Average shopping spend is $${shopCat.monthlyAvg.toFixed(0)}/mo across ${shopCat.count} purchases.`
      });
    }
    if (byCategory['grocery'] && byCategory['grocery'].monthlyAvg > 280) {
      opportunities.push({
        id: 'opp_groc',
        title: 'Meal-plan & shift pantry items to bulk',
        category: 'Grocery & Food',
        monthlySavings: Math.round(byCategory['grocery'].monthlyAvg * 0.15),
        effort: 'Easy',
        impact: 'Medium',
        detail: `Grocery spend averages $${byCategory['grocery'].monthlyAvg.toFixed(0)}/mo.`
      });
    }

    const totalPotentialMonthlySavings = opportunities.reduce((s, o) => s + o.monthlySavings, 0);

    // Top Vendors
    const topVendors = Object.values(merchantStats)
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    return {
      txs,
      monthsCovered,
      totalIncome,
      totalExpenses,
      netIncome,
      profitMargin,
      totalPayroll,
      payrollPctOfRev,
      monthlyBurn,
      monthlyRev,
      deductibleTotal,
      quarterlyTaxEst,
      categories,
      byCategory,
      byMonth,
      duplicates,
      anomalies,
      subscriptions,
      opportunities,
      totalPotentialMonthlySavings,
      topVendors,
      score
    };
  }

  function analyzeSchedule(employees, shifts, demandCurve) {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const empStats = employees.map(emp => {
      const empShifts = shifts.filter(s => s.empId === emp.id);
      const totalHours = empShifts.reduce((s, sh) => s + Math.max(0, sh.end - sh.start), 0);
      const otHours = Math.max(0, totalHours - 40);
      const regHours = totalHours - otHours;
      const weeklyCost = regHours * emp.hourlyRate + otHours * emp.hourlyRate * 1.5;

      // Consecutive days worked
      const daySet = new Set(empShifts.map(s => s.day));
      let maxStreak = 0, cur = 0;
      days.forEach(d => {
        if (daySet.has(d)) { cur++; maxStreak = Math.max(maxStreak, cur); } else { cur = 0; }
      });

      // Short turnaround ("clopening") check (< 10h rest between consecutive days)
      let shortRests = 0;
      for (let i = 0; i < days.length - 1; i++) {
        const today = empShifts.filter(s => s.day === days[i]);
        const tomorrow = empShifts.filter(s => s.day === days[i + 1]);
        if (today.length && tomorrow.length) {
          const latestEnd = Math.max(...today.map(s => s.end));
          const earliestStart = Math.min(...tomorrow.map(s => s.start));
          const rest = (24 - latestEnd) + earliestStart;
          if (rest < 10) shortRests++;
        }
      }

      // Burnout Risk Score (0-100)
      let burnoutScore = 15;
      if (totalHours > 40) burnoutScore += (totalHours - 40) * 4.5;
      if (totalHours > 48) burnoutScore += 18;
      if (maxStreak >= 6) burnoutScore += 28;
      else if (maxStreak === 5) burnoutScore += 10;
      burnoutScore += shortRests * 22;
      burnoutScore = Math.min(100, Math.round(burnoutScore));

      const risk = burnoutScore >= 65 ? 'High' : burnoutScore >= 40 ? 'Moderate' : 'Healthy';
      return { emp, shifts: empShifts, totalHours, otHours, weeklyCost, maxStreak, shortRests, burnoutScore, risk };
    });

    const totalWeeklyHours = empStats.reduce((s, e) => s + e.totalHours, 0);
    const totalOTHours = empStats.reduce((s, e) => s + e.otHours, 0);
    const totalWeeklyCost = empStats.reduce((s, e) => s + e.weeklyCost, 0);

    // Hourly staffing count averaged across Tue/Wed (slow days) vs Peak curve (7am-10pm => hours 7..22)
    const hours = Array.from({ length: 16 }, (_, i) => i + 7);
    const hourlyStaff = hours.map((hr, idx) => {
      const demand = demandCurve && demandCurve[idx] !== undefined ? demandCurve[idx] : 50;
      const tueWedCount = ['Tue', 'Wed'].reduce((sum, day) => {
        return sum + shifts.filter(s => s.day === day && hr >= s.start && hr < s.end).length;
      }, 0) / 2;
      const peakCount = ['Fri', 'Sat'].reduce((sum, day) => {
        return sum + shifts.filter(s => s.day === day && hr >= s.start && hr < s.end).length;
      }, 0) / 2;
      const ideal = Math.max(1, Math.round((demand / 100) * Math.max(2, Math.ceil(employees.length * 0.72))));
      return { hour: hr, demand, tueWedCount, peakCount, ideal };
    });

    // Estimate overstaffing waste
    let wasteHoursPerWeek = 0;
    const avgRate = employees.length ? employees.reduce((s, e) => s + e.hourlyRate, 0) / employees.length : 20;
    const alerts = [];

    days.forEach(day => {
      const isSlow = day === 'Mon' || day === 'Tue' || day === 'Wed';
      hours.forEach((hr, idx) => {
        const demand = demandCurve?.[idx] ?? 50;
        const count = shifts.filter(s => s.day === day && hr >= s.start && hr < s.end).length;
        const ideal = Math.max(1, Math.round((demand / 100) * (isSlow ? 0.7 : 0.9) * Math.max(2, employees.length * 0.78)));
        if (count > ideal + 1 && demand < 45) {
          wasteHoursPerWeek += (count - (ideal + 1));
        }
      });
    });

    empStats.forEach(es => {
      if (es.otHours > 0) alerts.push({ type: 'warning', text: `${es.emp.name} is scheduled ${es.totalHours}h (${es.otHours}h overtime — extra $${Math.round(es.otHours * es.emp.hourlyRate * 0.5)}/wk premium).` });
      if (es.maxStreak >= 6) alerts.push({ type: 'danger', text: `${es.emp.name} works ${es.maxStreak} consecutive days — high burnout risk.` });
      if (es.shortRests > 0) alerts.push({ type: 'danger', text: `${es.emp.name} has ${es.shortRests} short turnaround (<10h rest) shift transition.` });
    });
    if (wasteHoursPerWeek > 2) {
      alerts.push({ type: 'cost', text: `Detected ~${Math.round(wasteHoursPerWeek)} overstaffed low-demand hrs/wk (~$${Math.round(wasteHoursPerWeek * avgRate * 4.33)}/mo potential savings).` });
    }

    const monthlyWasteEst = Math.round(wasteHoursPerWeek * avgRate * 4.33 + totalOTHours * avgRate * 0.5 * 4.33);
    const burnoutCount = empStats.filter(e => e.risk === 'High').length;

    return { empStats, totalWeeklyHours, totalOTHours, totalWeeklyCost, hourlyStaff, wasteHoursPerWeek: Math.round(wasteHoursPerWeek), monthlyWasteEst, burnoutCount, alerts };
  }

  function optimizeSchedule(employees, industry) {
    // Creates a balanced, zero-overtime, zero-clopening, peak-aligned schedule
    const optimized = [];
    let sid = 1;
    const isField = industry.id === 'construction' || industry.id === 'healthcare' || industry.id === 'agency';
    const dayTemplates = isField
      ? [
          ['Mon', 8, 16], ['Tue', 8, 16], ['Wed', 8, 16], ['Thu', 8, 16], ['Fri', 8, 15]
        ]
      : [
          ['Thu', 11, 19], ['Fri', 12, 20], ['Sat', 12, 20], ['Sun', 11, 18], ['Tue', 14, 19]
        ];

    employees.forEach((emp, idx) => {
      let hoursLeft = Math.min(emp.targetHours || 36, 38); // cap below 40h to eliminate OT
      const offset = idx % 2;
      const pool = isField
        ? dayTemplates
        : idx === 0
          ? [['Mon', 9, 17], ['Tue', 9, 17], ['Thu', 10, 18], ['Fri', 10, 18], ['Sat', 11, 17]]
          : idx === 1
            ? [['Wed', 11, 19], ['Thu', 12, 20], ['Fri', 12, 20], ['Sat', 12, 20], ['Sun', 11, 18]]
            : dayTemplates.map((d, i) => dayTemplates[(i + offset) % dayTemplates.length]);

      let used = new Set();
      for (const [day, start, end] of pool) {
        if (used.has(day) || hoursLeft <= 4) continue;
        const maxLen = Math.min(end - start, hoursLeft, 8);
        if (maxLen >= 4) {
          optimized.push({ id: `opt_${sid++}`, empId: emp.id, day, start, end: start + maxLen });
          hoursLeft -= maxLen;
          used.add(day);
        }
      }
    });
    return optimized;
  }

  function analyzeMileage(logs, ratePerMile = 0.70) {
    let totalMiles = 0, bizMiles = 0, personalMiles = 0, totalFuel = 0, weightedMpg = 0;
    logs.forEach(l => {
      const m = Number(l.miles) || 0;
      const f = Number(l.fuelCost) || 0;
      totalMiles += m;
      totalFuel += f;
      if (l.category === 'Business') bizMiles += m;
      else personalMiles += m;
      weightedMpg += (Number(l.mpg) || 20) * m;
    });
    const avgMpg = totalMiles > 0 ? weightedMpg / totalMiles : 0;
    const costPerMile = totalMiles > 0 ? totalFuel / totalMiles : 0;
    const taxDeduction = bizMiles * ratePerMile;
    const bizPct = totalMiles > 0 ? (bizMiles / totalMiles) * 100 : 0;
    return { totalMiles, bizMiles, personalMiles, totalFuel, avgMpg, costPerMile, taxDeduction, bizPct, ratePerMile };
  }

  function analyzeTaxes(audit, mileage, taxSettings, customWriteOffs = [], manualPayments = [], industry) {
    const entity = taxSettings.entityType || (industry.mode === 'personal' ? 'personal' : 'sole_prop');
    const fedRate = Number(taxSettings.fedRate) || 0;
    const stateRate = Number(taxSettings.stateRate) || 0;
    const seTaxRate = entity === 'sole_prop' ? (Number(taxSettings.seTaxRate) ?? 15.3) : 0;
    const employerFicaRate = (entity === 's_corp' || entity === 'c_corp') ? (Number(taxSettings.employerFicaRate) ?? 7.65) : 0;
    const salesTaxRate = Number(taxSettings.salesTaxRate) || 0;
    const collectSalesTax = !!taxSettings.collectSalesTax;
    const useStandardMileage = taxSettings.vehicleMethod !== 'actual';

    // Compute per-transaction write-off amounts (respecting 0%, 50%, 100% rules)
    const irsLines = {};
    let txWriteOffTotal = 0;
    let fuelActualTotal = 0;
    let flaggedMissingNotes = 0;
    let flaggedMeals = 0;
    const writeOffItems = [];

    audit.txs.forEach(t => {
      if (t.amount >= 0) return;
      const abs = Math.abs(t.amount);
      const mapInfo = IRS_WRITE_OFF_MAP[t.category] || IRS_WRITE_OFF_MAP.misc;
      let pct = t.deductPct !== undefined ? Number(t.deductPct) : (t.deductible ? (t.category === 'entertainment' ? 50 : 100) : 0);

      // Avoid double-counting actual fuel if user selected Standard Mileage method
      const isFuelBlocked = t.category === 'fuel_gas' && useStandardMileage;
      if (t.category === 'fuel_gas') fuelActualTotal += abs;
      const claimed = isFuelBlocked ? 0 : abs * (pct / 100);

      if (claimed > 0) {
        txWriteOffTotal += claimed;
        if (!irsLines[mapInfo.line]) irsLines[mapInfo.line] = { line: mapInfo.line, gross: 0, deductible: 0, count: 0 };
        irsLines[mapInfo.line].gross += abs;
        irsLines[mapInfo.line].deductible += claimed;
        irsLines[mapInfo.line].count += 1;
        if (abs >= 75 && (!t.notes || t.notes.trim().length < 4)) flaggedMissingNotes++;
        if (t.category === 'entertainment' && pct === 100) flaggedMeals++;
      }

      writeOffItems.push({
        ...t,
        abs,
        deductPct: pct,
        claimed,
        isFuelBlocked,
        irsLine: mapInfo.line,
        ruleNote: isFuelBlocked ? 'Switched to Standard Mileage (no double-count)' : mapInfo.note
      });
    });

    // Mileage write-off (only when using standard mileage method)
    const mileageWriteOff = useStandardMileage ? mileage.taxDeduction : 0;
    if (mileageWriteOff > 0) {
      const mLine = 'Line 9 — Standard Mileage Deduction';
      irsLines[mLine] = { line: mLine, gross: mileageWriteOff, deductible: mileageWriteOff, count: mileage.bizMiles > 0 ? 1 : 0 };
    }

    // Custom finance-manager write-offs (Home Office, Section 179 Equipment, SEP-IRA, Phone/Internet %, etc.)
    let customWriteOffTotal = 0;
    customWriteOffs.forEach(cw => {
      const amt = Number(cw.amount) || 0;
      const pct = Number(cw.pct ?? 100);
      const ded = amt * (pct / 100);
      customWriteOffTotal += ded;
      const key = cw.irsLine || 'Line 27a — Other Deductions';
      if (!irsLines[key]) irsLines[key] = { line: key, gross: 0, deductible: 0, count: 0 };
      irsLines[key].gross += amt;
      irsLines[key].deductible += ded;
      irsLines[key].count += 1;
    });

    const totalWriteOffs = txWriteOffTotal + mileageWriteOff + customWriteOffTotal;
    const grossIncome = audit.totalIncome;
    const taxableIncomeBefore = Math.max(0, grossIncome);
    const taxableIncome = Math.max(0, grossIncome - totalWriteOffs);

    // Individual tax buckets
    const federalOwed = taxableIncome * (fedRate / 100);
    const stateOwed = taxableIncome * (stateRate / 100);
    // SE tax applies to 92.35% of net profit for sole props
    const seOwed = entity === 'sole_prop' ? (taxableIncome * 0.9235 * (seTaxRate / 100)) : 0;
    const employerPayrollOwed = industry.mode === 'business' ? (audit.totalPayroll * (employerFicaRate / 100)) : 0;
    const salesTaxOwed = (industry.mode === 'business' && collectSalesTax) ? (grossIncome * (salesTaxRate / 100)) : 0;
    const localOtherOwed = Number(taxSettings.localOtherOwed) || 0;

    const totalTaxesOwed = federalOwed + stateOwed + seOwed + employerPayrollOwed + salesTaxOwed + localOtherOwed;

    // Without write-offs comparison (shows exact dollar value AuditManage saved them!)
    const taxWithoutWriteOffs = taxableIncomeBefore * ((fedRate + stateRate + (entity === 'sole_prop' ? 0.9235 * seTaxRate : 0)) / 100) + employerPayrollOwed + salesTaxOwed + localOtherOwed;
    const writeOffTaxSavings = Math.max(0, taxWithoutWriteOffs - totalTaxesOwed);

    // Taxes paid: from bank statement `taxes` category + manually logged payments
    const bankTaxPayments = audit.byCategory['taxes']?.total || 0;
    const manualFedPaid = manualPayments.filter(p => p.type === 'Federal').reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const manualStatePaid = manualPayments.filter(p => p.type === 'State').reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const manualOtherPaid = manualPayments.filter(p => p.type !== 'Federal' && p.type !== 'State').reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const manualPaidTotal = manualFedPaid + manualStatePaid + manualOtherPaid;
    const totalTaxesPaid = bankTaxPayments + manualPaidTotal;

    const balanceRemaining = totalTaxesOwed - totalTaxesPaid;
    const effectiveRate = grossIncome > 0 ? (totalTaxesOwed / grossIncome) * 100 : 0;
    const combinedMarginal = fedRate + stateRate + (entity === 'sole_prop' ? seTaxRate * 0.9235 : 0);

    // Quarterly estimate schedule (IRS estimated payment calendar)
    const quarterlyTarget = totalTaxesOwed / 4;
    const quarterlySchedule = [
      { q: 'Q1 2026', period: 'Jan 1 – Mar 31', due: 'Apr 15, 2026', target: quarterlyTarget },
      { q: 'Q2 2026', period: 'Apr 1 – May 31', due: 'Jun 15, 2026', target: quarterlyTarget },
      { q: 'Q3 2026', period: 'Jun 1 – Aug 31', due: 'Sep 15, 2026', target: quarterlyTarget },
      { q: 'Q4 2026', period: 'Sep 1 – Dec 31', due: 'Jan 15, 2027', target: quarterlyTarget }
    ].map((item, idx) => {
      const cumulativeTarget = quarterlyTarget * (idx + 1);
      const paidSoFar = Math.min(quarterlyTarget, Math.max(0, totalTaxesPaid - quarterlyTarget * idx));
      return { ...item, paid: paidSoFar, remaining: Math.max(0, item.target - paidSoFar), status: totalTaxesPaid >= cumulativeTarget - 1 ? 'Paid' : paidSoFar > 0 ? 'Partial' : 'Due' };
    });

    // Audit Readiness Score (flags missing notes or 100% meals)
    let auditScore = 94;
    auditScore -= Math.min(25, flaggedMissingNotes * 2);
    auditScore -= Math.min(20, flaggedMeals * 6);
    if (balanceRemaining > totalTaxesOwed * 0.35 && totalTaxesOwed > 500) auditScore -= 12;
    auditScore = Math.max(40, Math.min(99, Math.round(auditScore)));

    return {
      entity, fedRate, stateRate, seTaxRate, employerFicaRate, salesTaxRate, collectSalesTax, useStandardMileage,
      grossIncome,
      txWriteOffTotal,
      mileageWriteOff,
      fuelActualTotal,
      customWriteOffTotal,
      totalWriteOffs,
      taxableIncome,
      federalOwed,
      stateOwed,
      seOwed,
      employerPayrollOwed,
      salesTaxOwed,
      localOtherOwed,
      totalTaxesOwed,
      taxWithoutWriteOffs,
      writeOffTaxSavings,
      bankTaxPayments,
      manualPaidTotal,
      totalTaxesPaid,
      balanceRemaining,
      effectiveRate,
      combinedMarginal,
      quarterlyTarget,
      quarterlySchedule,
      irsLines: Object.values(irsLines).sort((a, b) => b.deductible - a.deductible),
      writeOffItems,
      flaggedMissingNotes,
      flaggedMeals,
      auditScore
    };
  }

  function askAIBo(question, state) {
    const { industry, audit, schedAnalysis, mileageAnalysis, taxAnalysis, checkedPositions } = state;
    const q = (question || '').toLowerCase();
    const money = (n) => '$' + Math.round(n || 0).toLocaleString();
    const missingRoles = (industry.positions || []).filter(p => !checkedPositions[p.id]);
    const topCat = audit.categories[0];

    // Intent routing using real computed metrics!
    if (q.includes('crack') || q.includes('wrong') || q.includes('system') || q.includes('audit summary') || q.includes('health')) {
      const lines = [
        `**AI Bo System Diagnostics — ${industry.name}**`,
        `Overall Financial Health Score: **${audit.score}/100** (Profit/Savings Margin: **${audit.profitMargin.toFixed(1)}%**, Target: **${industry.targetMargin}%**).`,
        ``,
        `**Top cracks found in your system:**`
      ];
      if (audit.duplicates.length) lines.push(`• **Duplicate charges:** ${audit.duplicates.length} exact duplicate(s) totaling **${money(audit.duplicates.reduce((s, d) => s + Math.abs(d.amount), 0))}**. Dispute immediately.`);
      if (audit.subscriptions.filter(s => s.flagged).length) lines.push(`• **Subscription bloat:** ${audit.subscriptions.filter(s => s.flagged).length} overlapping or idle recurring tools draining cash every month.`);
      if (industry.mode === 'business' && schedAnalysis.burnoutCount > 0) lines.push(`• **Burnout risk:** ${schedAnalysis.burnoutCount} employee(s) over safe shift thresholds (6+ consecutive days or short <10h rest).`);
      if (industry.mode === 'business' && schedAnalysis.monthlyWasteEst > 100) lines.push(`• **Overstaffing / OT leak:** ~**${money(schedAnalysis.monthlyWasteEst)}/mo** wasted on off-peak shift overlap and overtime premiums.`);
      if (missingRoles.length) lines.push(`• **Missing crucial roles:** ${missingRoles.length} unchecked position(s), starting with **${missingRoles[0].title}** (${missingRoles[0].systemCrack}).`);
      lines.push(``, `Total realistic recovery opportunity: **${money(audit.totalPotentialMonthlySavings)}/mo** (**${money(audit.totalPotentialMonthlySavings * 12)}/yr**).`);
      return lines.join('\n');
    }

    if (q.includes('payroll') || q.includes('employee') || q.includes('missing') || q.includes('hire') || q.includes('role')) {
      if (industry.mode === 'personal') {
        return `You're currently in **Individual / Personal Finance** mode, so payroll tracking is turned off. Here's your **Personal Financial Checklist** instead:\n\n` +
          (missingRoles.length ? missingRoles.map(r => `• **${r.title}** (${r.priority}): ${r.whyNeeded}`).join('\n') : 'All checklist items are covered! Great job.') +
          `\n\nTip: Switch to any business industry field in the **Payroll & Missing Roles** tab to analyze payroll % and staffing needs.`;
      }
      const [minP, maxP] = industry.payrollBenchmark;
      const status = audit.payrollPctOfRev > maxP ? '⚠️ above benchmark' : audit.payrollPctOfRev < minP ? 'below benchmark (possible understaffing)' : '✅ inside the healthy range';
      return `**Payroll & Staffing Audit (${industry.name})**\n` +
        `• Total Payroll in period: **${money(audit.totalPayroll)}** (**${audit.payrollPctOfRev.toFixed(1)}%** of revenue — ${status}; target is **${minP}–${maxP}%**).\n` +
        `• Active Schedule Labor Cost: **${money(schedAnalysis.totalWeeklyCost)}/wk** (${schedAnalysis.totalWeeklyHours} hrs total, **${schedAnalysis.totalOTHours}h OT**).\n` +
        `• Missing Crucial Roles (${missingRoles.length} unchecked):\n` +
        (missingRoles.length ? missingRoles.slice(0, 4).map(r => `  - **${r.title}** (${r.priority}, est. ${money(r.estMonthlyPay)}/mo): ${r.whyNeeded}`).join('\n') : '  - Every crucial position is filled!') +
        `\n\nRecommendation: ${schedAnalysis.monthlyWasteEst > 200 ? `Run **Auto-Optimize Schedule** first to recapture ~${money(schedAnalysis.monthlyWasteEst)}/mo in overstaffing/OT, then prioritize hiring **${missingRoles[0]?.title || 'cross-trained backups'}**.` : `Your staffing efficiency is solid. Keep monitoring OT as revenue grows.`}`;
    }

    if (q.includes('schedule') || q.includes('burnout') || q.includes('shift') || q.includes('overstaff')) {
      if (industry.mode === 'personal') return `Shift scheduling activates in Business mode. Switch your business field in **Payroll & Missing Roles** to use the Burnout & Labor Cost Scheduler.`;
      return `**Burnout & Schedule Efficiency Check**\n` +
        `• Scheduled: **${schedAnalysis.totalWeeklyHours} hrs/wk** across **${state.employees.length} employees** (**${money(schedAnalysis.totalWeeklyCost)}/wk**).\n` +
        `• High Burnout Risk Staff: **${schedAnalysis.burnoutCount}**\n` +
        `• Overtime Hours: **${schedAnalysis.totalOTHours}h/wk**\n` +
        `• Est. Off-Peak Overstaffing + OT Waste: **${money(schedAnalysis.monthlyWasteEst)}/mo**\n\n` +
        `**Key Alerts:**\n` +
        (schedAnalysis.alerts.length ? schedAnalysis.alerts.slice(0, 4).map(a => `• ${a.text}`).join('\n') : '• No burnout or overstaffing alerts — your schedule is balanced!') +
        `\n\nOpen **Smart Scheduler** and click **Auto-Optimize Schedule** to rebalance shifts around peak demand automatically.`;
    }

    if (q.includes('gas') || q.includes('mile') || q.includes('fuel') || q.includes('drive')) {
      return `**Gas & Mileage Summary**\n` +
        `• Total Miles Logged: **${mileageAnalysis.totalMiles.toLocaleString()} mi** (${mileageAnalysis.bizMiles} business / ${mileageAnalysis.personalMiles} personal).\n` +
        `• Fuel Logged: **${money(mileageAnalysis.totalFuel)}** (**$${mileageAnalysis.costPerMile.toFixed(2)}/mi**, avg **${mileageAnalysis.avgMpg.toFixed(1)} MPG**).\n` +
        `• Estimated Mileage Tax Deduction (@ $${mileageAnalysis.ratePerMile.toFixed(2)}/mi): **${money(mileageAnalysis.taxDeduction)}**.\n` +
        `• Bank-Statement Fuel Spend (selected period): **${money(audit.byCategory['fuel_gas']?.total || 0)}**.\n\n` +
        `Tip: Batching errands and eliminating single-stop supply runs typically trims **12–16%** of fuel spend.`;
    }

    if (q.includes('cut') || q.includes('save') || q.includes('cost') || q.includes('leak') || q.includes('spend') || q.includes('subscription')) {
      return `**Top Cost-Cutting Moves (${money(audit.totalPotentialMonthlySavings)}/mo total)**\n` +
        audit.opportunities.slice(0, 5).map(o => `• **${o.title}** — save ~**${money(o.monthlySavings)}/mo** (${money(o.monthlySavings * 12)}/yr). *${o.detail}*`).join('\n') +
        `\n\nLargest spending category right now: **${topCat ? `${topCat.label} (${money(topCat.total)}, ${topCat.pct.toFixed(1)}% of expenses)` : 'N/A'}**.`;
    }

    if (q.includes('tax') || q.includes('deduct') || q.includes('irs') || q.includes('owe') || q.includes('write') || q.includes('state') || q.includes('federal')) {
      if (taxAnalysis) {
        return `**Tax Owed & Write-Off Report (AuditManage)**\n` +
          `• **Federal Tax Owed:** ${money(taxAnalysis.federalOwed)} (${taxAnalysis.fedRate}%)\n` +
          `• **State Tax Owed (${state.taxSettings?.stateCode || '—'}):** ${money(taxAnalysis.stateOwed)} (${taxAnalysis.stateRate}%)\n` +
          (taxAnalysis.seOwed > 0 ? `• **Self-Employment Tax:** ${money(taxAnalysis.seOwed)}\n` : '') +
          (taxAnalysis.employerPayrollOwed > 0 ? `• **Employer Payroll/FICA Tax:** ${money(taxAnalysis.employerPayrollOwed)}\n` : '') +
          (taxAnalysis.salesTaxOwed > 0 ? `• **Sales Tax Collected/Owed:** ${money(taxAnalysis.salesTaxOwed)}\n` : '') +
          `• **Total Estimated Taxes Owed:** **${money(taxAnalysis.totalTaxesOwed)}**\n` +
          `• **Already Paid:** ${money(taxAnalysis.totalTaxesPaid)} | **Balance Remaining:** **${money(taxAnalysis.balanceRemaining)}**\n\n` +
          `**Finance-Manager Write-Offs:**\n` +
          `• Total Write-Offs Claimed: **${money(taxAnalysis.totalWriteOffs)}** (Tx: ${money(taxAnalysis.txWriteOffTotal)} + Mileage: ${money(taxAnalysis.mileageWriteOff)} + Custom: ${money(taxAnalysis.customWriteOffTotal)})\n` +
          `• **Estimated Tax Dollars Saved:** **${money(taxAnalysis.writeOffTaxSavings)}**\n` +
          (taxAnalysis.flaggedMeals > 0 ? `• ⚠ ${taxAnalysis.flaggedMeals} meal/entertainment entry marked 100% — review IRS 50% rule!\n` : '') +
          `\nOpen **Taxes & Write-Offs** to auto-apply IRS rules, add Home Office/Equipment deductions, log payments, and export your CPA Tax Packet.`;
      }
      return `**Tax Readiness Snapshot**\n` +
        `• Deductible Expenses Identified: **${money(audit.deductibleTotal)}**\n` +
        `• Mileage Write-Off Estimate: **${money(mileageAnalysis.taxDeduction)}**\n` +
        `• Estimated Quarterly Tax Set-Aside: **${money(audit.quarterlyTaxEst)}**\n\n` +
        `Open **Taxes & Write-Offs** for State, Federal, and write-off management.`;
    }

    if (q.includes('price') || q.includes('plan') || q.includes('trial') || q.includes('user')) {
      return `**AuditManage Pricing & Access Levels**\nAll plans start with a **2-week (14-day) free trial**:\n• **Starter — $20/mo:** 1 user (Personal or Solo)\n• **Business Growth — $50/mo:** Up to 5 users with role permissions (Owner, Finance, Ops, Bookkeeper, Staff)\n• **Enterprise — $130/mo:** Up to 25 users across multiple locations & external CPAs`;
    }

    // Default intelligent summary
    return `Here's a quick pulse on your **${industry.name}** audit:\n` +
      `• **Income:** ${money(audit.totalIncome)} | **Expenses:** ${money(audit.totalExpenses)} | **Net:** ${money(audit.netIncome)} (${audit.profitMargin.toFixed(1)}% margin)\n` +
      `• **Top Spend:** ${topCat ? `${topCat.label} (${money(topCat.total)})` : 'N/A'}\n` +
      `• **Savings Identified:** **${money(audit.totalPotentialMonthlySavings)}/mo** (${money(audit.totalPotentialMonthlySavings * 12)}/yr)\n` +
      `• **System Health:** **${audit.score}/100**\n\n` +
      `Ask me about **"cracks in my business"**, **"payroll & missing roles"**, **"employee burnout & schedule"**, **"where to cut costs"**, **"gas & mileage"**, or **"tax deductions"**.`;
  }

  function toCSV(headers, rows) {
    const esc = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
  }

  return {
    autoCategorize,
    parseCSVText,
    filterTransactions,
    analyzeFinancials,
    analyzeTaxes,
    analyzeSchedule,
    optimizeSchedule,
    analyzeMileage,
    askAIBo,
    toCSV
  };
})();
