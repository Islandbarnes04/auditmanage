// AuditManage — Lightweight, responsive inline SVG chart renderers (zero external dependencies)

window.AIAuditCharts = (() => {
  const fmtShort = (n) => {
    const abs = Math.abs(n);
    if (abs >= 1000000) return (n < 0 ? '-' : '') + '$' + (abs / 1000000).toFixed(1) + 'M';
    if (abs >= 1000) return (n < 0 ? '-' : '') + '$' + (abs / 1000).toFixed(abs >= 10000 ? 0 : 1) + 'k';
    return (n < 0 ? '-' : '') + '$' + Math.round(abs);
  };

  function barComparison(container, items) {
    if (!container) return;
    if (!items || !items.length) {
      container.innerHTML = '<div class="chart-empty">No monthly data for this selection.</div>';
      return;
    }
    const w = 680, h = 230, padL = 52, padR = 16, padT = 18, padB = 34;
    const innerW = w - padL - padR, innerH = h - padT - padB;
    const maxVal = Math.max(100, ...items.flatMap(d => [d.income, d.expense])) * 1.12;
    const step = innerW / items.length;
    const bw = Math.min(18, Math.max(6, step * 0.32));

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const val = (maxVal / 4) * i;
      const y = padT + innerH - (val / maxVal) * innerH;
      grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#E2E8F0" stroke-dasharray="3 3" />`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#64748B" font-size="11">${fmtShort(val)}</text>`;
    }

    let bars = '';
    items.forEach((d, idx) => {
      const cx = padL + idx * step + step / 2;
      const hInc = (d.income / maxVal) * innerH;
      const hExp = (d.expense / maxVal) * innerH;
      bars += `
        <g class="chart-bar-group">
          <title>${d.label} — Income: ${fmtShort(d.income)} | Expenses: ${fmtShort(d.expense)} | Net: ${fmtShort(d.income - d.expense)}</title>
          <rect x="${cx - bw - 1.5}" y="${padT + innerH - hInc}" width="${bw}" height="${Math.max(1, hInc)}" rx="3" fill="#059669" opacity="0.92"></rect>
          <rect x="${cx + 1.5}" y="${padT + innerH - hExp}" width="${bw}" height="${Math.max(1, hExp)}" rx="3" fill="#0F172A" opacity="0.8"></rect>
          <text x="${cx}" y="${h - 12}" text-anchor="middle" fill="#64748B" font-size="11">${d.label}</text>
        </g>`;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" class="svg-chart" role="img" aria-label="Income vs Expenses chart">
        ${grid}${bars}
      </svg>`;
  }

  function donutChart(container, categories, centerLabel = 'Total Spend') {
    if (!container) return;
    if (!categories || !categories.length) {
      container.innerHTML = '<div class="chart-empty">No expenses recorded.</div>';
      return;
    }
    const top = categories.slice(0, 6);
    const restTotal = categories.slice(6).reduce((s, c) => s + c.total, 0);
    const slices = restTotal > 0 ? [...top, { label: 'Other Categories', total: restTotal, color: '#CBD5E1' }] : top;
    const total = slices.reduce((s, x) => s + x.total, 0) || 1;

    const r = 64, cx = 86, cy = 86, circ = 2 * Math.PI * r;
    let offset = 0;
    const arcs = slices.map(s => {
      const frac = s.total / total;
      const len = Math.max(0, frac * circ - 1.5);
      const dash = `${len} ${circ}`;
      const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="22" stroke-dasharray="${dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})"><title>${s.label}: $${Math.round(s.total).toLocaleString()} (${(frac * 100).toFixed(1)}%)</title></circle>`;
      offset += frac * circ;
      return arc;
    }).join('');

    const legend = slices.map(s => {
      const pct = ((s.total / total) * 100).toFixed(1);
      return `<div class="donut-legend-row">
        <span class="donut-dot" style="background:${s.color}"></span>
        <span class="donut-name">${s.label}</span>
        <span class="donut-val">${fmtShort(s.total)} <small>${pct}%</small></span>
      </div>`;
    }).join('');

    container.innerHTML = `
      <div class="donut-wrap">
        <svg viewBox="0 0 172 172" class="donut-svg" role="img" aria-label="Spending breakdown donut chart">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F1F5F9" stroke-width="22" />
          ${arcs}
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="#0F172A" font-size="16" font-weight="700">${fmtShort(total)}</text>
          <text x="${cx}" y="${cy + 14}" text-anchor="middle" fill="#64748B" font-size="10">${centerLabel}</text>
        </svg>
        <div class="donut-legend">${legend}</div>
      </div>`;
  }

  function healthGauge(container, score) {
    if (!container) return;
    const s = Math.max(0, Math.min(100, score));
    const color = s >= 78 ? '#059669' : s >= 58 ? '#D97706' : '#DC2626';
    const r = 46, circ = Math.PI * r;
    const dash = `${(s / 100) * circ} ${circ}`;
    const label = s >= 78 ? 'Strong' : s >= 58 ? 'Needs Tuning' : 'At Risk';

    container.innerHTML = `
      <svg viewBox="0 0 120 74" class="gauge-svg" role="img" aria-label="Financial health score ${s} out of 100">
        <path d="M 14 62 A 46 46 0 0 1 106 62" fill="none" stroke="#E2E8F0" stroke-width="11" stroke-linecap="round" />
        <path d="M 14 62 A 46 46 0 0 1 106 62" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${dash}" />
        <text x="60" y="54" text-anchor="middle" font-size="22" font-weight="800" fill="#0F172A">${s}</text>
        <text x="60" y="69" text-anchor="middle" font-size="10" font-weight="600" fill="${color}">${label}</text>
      </svg>`;
  }

  function demandVsStaff(container, hourlyStaff) {
    if (!container || !hourlyStaff?.length) return;
    const w = 680, h = 215, padL = 42, padR = 16, padT = 18, padB = 32;
    const innerW = w - padL - padR, innerH = h - padT - padB;
    const maxStaff = Math.max(4, ...hourlyStaff.flatMap(d => [d.tueWedCount, d.peakCount, d.ideal])) + 1;
    const step = innerW / hourlyStaff.length;
    const bw = Math.min(18, step * 0.48);

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const val = Math.round((maxStaff / 4) * i);
      const y = padT + innerH - (val / maxStaff) * innerH;
      grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#E2E8F0" stroke-dasharray="3 3" />`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#64748B" font-size="10">${val}</text>`;
    }

    const fmtHr = (hr) => hr === 12 ? '12p' : hr > 12 ? (hr - 12) + 'p' : hr + 'a';
    let bars = '', linePts = [];

    hourlyStaff.forEach((d, idx) => {
      const cx = padL + idx * step + step / 2;
      const barH = (d.tueWedCount / maxStaff) * innerH;
      const over = d.tueWedCount > d.ideal + 0.5 && d.demand < 55;
      bars += `<rect x="${cx - bw / 2}" y="${padT + innerH - barH}" width="${bw}" height="${Math.max(1, barH)}" rx="3" fill="${over ? '#DC2626' : '#94A3B8'}" opacity="0.82"><title>${fmtHr(d.hour)} — Avg Tue/Wed staff: ${d.tueWedCount.toFixed(1)} | Ideal: ${d.ideal} | Demand: ${d.demand}%</title></rect>`;
      const ly = padT + innerH - ((d.demand / 100) * (maxStaff * 0.85) / maxStaff) * innerH;
      linePts.push(`${cx},${ly}`);
      if (idx % 2 === 0) {
        bars += `<text x="${cx}" y="${h - 10}" text-anchor="middle" fill="#64748B" font-size="10">${fmtHr(d.hour)}</text>`;
      }
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" class="svg-chart" role="img" aria-label="Demand vs scheduled staffing chart">
        ${grid}${bars}
        <polyline points="${linePts.join(' ')}" fill="none" stroke="#059669" stroke-width="2.5" stroke-linejoin="round" />
      </svg>`;
  }

  function forecastChart(container, points) {
    if (!container || !points?.length) return;
    const w = 680, h = 210, padL = 56, padR = 20, padT = 18, padB = 30;
    const innerW = w - padL - padR, innerH = h - padT - padB;
    const vals = points.flatMap(p => [p.baseline, p.optimized]);
    const maxV = Math.max(1000, ...vals) * 1.12;
    const minV = Math.min(0, ...vals) * 1.1;
    const range = maxV - minV || 1;
    const toY = (v) => padT + innerH - ((v - minV) / range) * innerH;
    const toX = (i) => padL + (i / Math.max(1, points.length - 1)) * innerW;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const v = minV + (range / 4) * i;
      const y = toY(v);
      grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#E2E8F0" stroke-dasharray="3 3" />`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#64748B" font-size="11">${fmtShort(v)}</text>`;
    }

    const baseLine = points.map((p, i) => `${toX(i)},${toY(p.baseline)}`).join(' ');
    const optLine = points.map((p, i) => `${toX(i)},${toY(p.optimized)}`).join(' ');
    const labels = points.map((p, i) => `<text x="${toX(i)}" y="${h - 10}" text-anchor="middle" fill="#64748B" font-size="11">${p.label}</text>`).join('');
    const dots = points.map((p, i) => `
      <circle cx="${toX(i)}" cy="${toY(p.baseline)}" r="3.5" fill="#64748B"><title>${p.label} Current Path: ${fmtShort(p.baseline)}</title></circle>
      <circle cx="${toX(i)}" cy="${toY(p.optimized)}" r="4" fill="#059669"><title>${p.label} With AuditManage Savings: ${fmtShort(p.optimized)}</title></circle>
    `).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" class="svg-chart" role="img" aria-label="6-month cash flow forecast">
        ${grid}
        <polyline points="${baseLine}" fill="none" stroke="#64748B" stroke-width="2" stroke-dasharray="5 4" />
        <polyline points="${optLine}" fill="none" stroke="#059669" stroke-width="2.8" />
        ${dots}${labels}
      </svg>`;
  }

  return { barComparison, donutChart, healthGauge, demandVsStaff, forecastChart };
})();
