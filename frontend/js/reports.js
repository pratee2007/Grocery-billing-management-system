// ========================
// REPORTS MODULE
// ========================

async function loadReport() {
  const days = parseInt(document.getElementById('report-range').value) || 30;
  const from = new Date(); from.setDate(from.getDate() - days);
  const fromStr = from.toISOString().split('T')[0];
  try {
    const [sales, dashboard] = await Promise.all([
      API.get(`/analytics/sales?from=${fromStr}&groupBy=day`),
      API.get('/analytics/dashboard')
    ]);
    renderReportSalesChart(sales);
    renderCategoryChart(dashboard.categoryBreakdown);
    renderTopProducts(dashboard.topProducts, 'report-top-products');
  } catch (e) { showToast('Failed to load report', 'error'); }
}

function renderReportSalesChart(data) {
  const el = document.getElementById('report-sales-chart');
  if (!data.length) { el.innerHTML = '<div class="empty-state small">No data</div>'; return; }
  const max = Math.max(...data.map(d => d.revenue), 1);
  // Show last 14 if too many
  const display = data.length > 20 ? data.slice(-20) : data;
  el.innerHTML = display.map(d => {
    const pct = (d.revenue / max) * 100;
    const label = d.date.slice(5);
    return `
      <div class="bar-group">
        <div class="bar-val">$${d.revenue}</div>
        <div class="bar" style="height:${Math.max(pct, 2)}%; background: var(--accent)" title="${d.date}: $${d.revenue}"></div>
        <div class="bar-label">${label}</div>
      </div>
    `;
  }).join('');
}

function renderCategoryChart(cats) {
  const el = document.getElementById('report-category-chart');
  if (!cats.length) { el.innerHTML = '<div class="empty-state small">No data</div>'; return; }
  const total = cats.reduce((s, c) => s + c.revenue, 0);
  const colors = ['#2d6a4f','#40916c','#74c69d','#f4a261','#e76f51','#264653','#2a9d8f','#e9c46a'];
  el.innerHTML = `<div class="pie-list">${cats.map((c, i) => `
    <div class="pie-item">
      <div class="pie-dot" style="background:${colors[i % colors.length]}"></div>
      <div class="pie-label">${c.name}</div>
      <div class="pie-val">$${c.revenue.toFixed(0)} (${Math.round(c.revenue/total*100)}%)</div>
    </div>
  `).join('')}</div>`;
}