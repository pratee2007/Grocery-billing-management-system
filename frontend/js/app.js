// ========================
// CORE APP — Auth + Nav + Dashboard
// ========================

let currentUser = null;
let lastInvoice = null;

// ——— INIT ———
window.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('gb_token');
  const savedUser = localStorage.getItem('gb_user');
  if (saved && savedUser) {
    API.token = saved;
    currentUser = JSON.parse(savedUser);
    showApp();
    navigate('dashboard');
  }

  // Payment method radio styling
  document.querySelectorAll('.pm-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.pm-opt').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      opt.querySelector('input').checked = true;
    });
  });
});

// ——— AUTH ———
async function login() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-error');
  const btn = document.getElementById('login-btn');

  if (!email || !password) { showLoginError('Please enter email and password'); return; }
  btn.textContent = 'Signing in…'; btn.disabled = true;

  try {
    const data = await API.post('/auth/login', { email, password });
    API.token = data.token;
    currentUser = data.user;
    localStorage.setItem('gb_token', data.token);
    localStorage.setItem('gb_user', JSON.stringify(data.user));
    errEl.style.display = 'none';
    showApp();
    navigate('dashboard');
  } catch (e) {
    showLoginError(e.message || 'Invalid credentials');
  } finally {
    btn.textContent = 'Sign In'; btn.disabled = false;
  }
}

function showLoginError(msg) {
  const el = document.getElementById('login-error');
  el.textContent = msg;
  el.style.display = 'block';
}

function logout() {
  API.token = null; currentUser = null;
  localStorage.removeItem('gb_token');
  localStorage.removeItem('gb_user');
  document.getElementById('app').classList.remove('active');
  document.getElementById('login-page').classList.add('active');
}

function showApp() {
  document.getElementById('login-page').classList.remove('active');
  document.getElementById('app').classList.add('active');

  // Set user info
  document.getElementById('user-name').textContent = currentUser.name;
  document.getElementById('user-role').textContent = currentUser.role;
  document.getElementById('user-avatar').textContent = currentUser.name[0].toUpperCase();

  // Admin-only elements
  document.querySelectorAll('.admin-only').forEach(el => {
    el.style.display = currentUser.role === 'admin' ? '' : 'none';
  });
}

// ——— NAVIGATION ———
function navigate(page) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`.nav-item[data-page="${page}"]`)?.classList.add('active');
  document.querySelectorAll('.content-page').forEach(p => p.classList.remove('active'));
  document.getElementById(`page-${page}`)?.classList.add('active');

  if (page === 'dashboard') loadDashboard();
  else if (page === 'invoices') loadInvoices();
  else if (page === 'products') loadProducts();
  else if (page === 'customers') loadCustomers();
  else if (page === 'reports') loadReport();
  else if (page === 'users') loadUsers();
}

// ——— DASHBOARD ———
async function loadDashboard() {
  const greeting = ['Good morning', 'Good afternoon', 'Good evening'];
  const h = new Date().getHours();
  document.getElementById('dashboard-greeting').textContent = h < 12 ? greeting[0] : h < 17 ? greeting[1] : greeting[2];

  try {
    const d = await API.get('/analytics/dashboard');
    renderStats(d);
    renderSalesChart(d.last7DaysSales, 'sales-chart');
    renderTopProducts(d.topProducts, 'top-products-list');
    renderPaymentChart(d.paymentMethods);
    renderLowStock(d.lowStock);
  } catch (e) { showToast('Failed to load dashboard: ' + e.message, 'error'); }
}

function renderStats(d) {
  const grid = document.getElementById('stat-grid');
  const stats = [
    { label: "Today's Revenue", value: `$${d.today.revenue.toFixed(2)}`, sub: `${d.today.invoices} invoices` },
    { label: 'This Month', value: `$${d.month.revenue.toFixed(2)}`, sub: `${d.month.invoices} invoices` },
    { label: 'All-Time Revenue', value: `$${d.total.revenue.toFixed(2)}`, sub: `${d.total.invoices} total` },
    { label: 'Customers', value: d.customers, sub: 'registered' },
    { label: 'Products', value: d.products, sub: 'in catalogue' }
  ];
  grid.innerHTML = stats.map(s => `
    <div class="stat-card">
      <div class="stat-label">${s.label}</div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-sub">${s.sub}</div>
    </div>
  `).join('');
}

function renderSalesChart(data, containerId) {
  const container = document.getElementById(containerId);
  if (!data.length) { container.innerHTML = '<div class="empty-state small">No data</div>'; return; }
  const max = Math.max(...data.map(d => d.sales), 1);
  container.innerHTML = data.map(d => {
    const pct = (d.sales / max) * 100;
    const label = d.date.slice(5); // MM-DD
    return `
      <div class="bar-group">
        <div class="bar-val">$${d.sales}</div>
        <div class="bar" style="height:${Math.max(pct, 3)}%" title="${d.date}: $${d.sales}"></div>
        <div class="bar-label">${label}</div>
      </div>
    `;
  }).join('');
}

function renderTopProducts(products, containerId) {
  const el = document.getElementById(containerId);
  if (!products.length) { el.innerHTML = '<div class="empty-state small">No sales yet</div>'; return; }
  el.innerHTML = `<div class="rank-list">${products.map((p, i) => `
    <div class="rank-item">
      <div class="rank-no">${i+1}</div>
      <div class="rank-name">${p.name}</div>
      <div class="rank-val">$${p.revenue.toFixed(2)}</div>
    </div>
  `).join('')}</div>`;
}

function renderPaymentChart(methods) {
  const colors = { cash: '#2d6a4f', card: '#f4a261', paynow: '#40916c' };
  const total = methods.reduce((s, m) => s + m.count, 0);
  const el = document.getElementById('payment-chart');
  el.innerHTML = `<div class="pie-list">${methods.map(m => `
    <div class="pie-item">
      <div class="pie-dot" style="background:${colors[m.method] || '#999'}"></div>
      <div class="pie-label" style="text-transform:capitalize">${m.method}</div>
      <div class="pie-val">${m.count} (${Math.round(m.count/total*100)}%)</div>
    </div>
  `).join('')}</div>`;
}

function renderLowStock(items) {
  const el = document.getElementById('low-stock-list');
  if (!items.length) { el.innerHTML = '<div class="empty-state small">✅ All products are well stocked</div>'; return; }
  el.innerHTML = `<div class="low-stock-grid">${items.map(p => `
    <div class="low-stock-tag ${p.stock === 0 ? 'critical' : 'warn'}">
      ${p.stock === 0 ? '🔴' : '🟡'} ${p.name} — ${p.stock} left
    </div>
  `).join('')}</div>`;
}

// ——— INVOICES LIST ———
async function loadInvoices() {
  const from = document.getElementById('inv-from').value;
  const to = document.getElementById('inv-to').value;
  let url = '/invoices?';
  if (from) url += `from=${from}&`;
  if (to) url += `to=${to}`;
  try {
    const data = await API.get(url);
    const tbody = document.getElementById('invoices-tbody');
    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty-state">No invoices found</td></tr>`;
      return;
    }
    tbody.innerHTML = data.map(inv => `
      <tr>
        <td><strong>${inv.id}</strong></td>
        <td>${inv.customerName}</td>
        <td>${inv.items.length}</td>
        <td><strong>$${inv.total.toFixed(2)}</strong></td>
        <td style="text-transform:capitalize">${inv.paymentMethod}</td>
        <td><span class="badge ${inv.status === 'paid' ? 'green' : 'red'}">${inv.status}</span></td>
        <td>${new Date(inv.createdAt).toLocaleDateString()}</td>
        <td>
          <button class="btn-icon" onclick="viewInvoice('${inv.id}')">👁</button>
        </td>
      </tr>
    `).join('');
  } catch (e) { showToast('Failed to load invoices', 'error'); }
}

async function viewInvoice(id) {
  try {
    const inv = await API.get(`/invoices/${id}`);
    lastInvoice = inv;
    renderInvoiceDetail(inv);
    document.getElementById('void-btn').style.display = inv.status === 'paid' && currentUser.role === 'admin' ? '' : 'none';
    showModal('invoice-modal');
  } catch (e) { showToast('Failed to load invoice', 'error'); }
}

function renderInvoiceDetail(inv) {
  const el = document.getElementById('invoice-detail-content');
  el.innerHTML = `
    <div class="invoice-detail">
      <div class="invoice-meta">
        <div class="invoice-meta-item"><span>Invoice #</span>${inv.id}</div>
        <div class="invoice-meta-item"><span>Date</span>${new Date(inv.createdAt).toLocaleString()}</div>
        <div class="invoice-meta-item"><span>Customer</span>${inv.customerName}</div>
        <div class="invoice-meta-item"><span>Payment</span>${inv.paymentMethod.toUpperCase()}</div>
        <div class="invoice-meta-item"><span>Created By</span>${inv.createdByName || '—'}</div>
        <div class="invoice-meta-item"><span>Status</span><span class="badge ${inv.status === 'paid' ? 'green' : 'red'}">${inv.status}</span></div>
      </div>
      <table class="invoice-items-table">
        <thead><tr><th>Item</th><th>Price</th><th>Qty</th><th>Subtotal</th></tr></thead>
        <tbody>${inv.items.map(it => `
          <tr><td>${it.productName}</td><td>$${it.price.toFixed(2)}</td><td>${it.quantity}</td><td>$${it.subtotal.toFixed(2)}</td></tr>
        `).join('')}</tbody>
      </table>
      <div class="invoice-totals">
        <div class="invoice-total-row"><span>Subtotal</span><span>$${inv.subtotal.toFixed(2)}</span></div>
        ${inv.discount ? `<div class="invoice-total-row"><span>Discount (${inv.discount}%)</span><span>-$${inv.discountAmt?.toFixed(2) || '0.00'}</span></div>` : ''}
        <div class="invoice-total-row"><span>Tax (${inv.taxRate}% GST)</span><span>$${inv.tax.toFixed(2)}</span></div>
        <div class="invoice-total-row grand"><span>TOTAL</span><span>$${inv.total.toFixed(2)}</span></div>
      </div>
    </div>
  `;
}

async function voidInvoice() {
  if (!lastInvoice || !confirm(`Void invoice ${lastInvoice.id}? This will restore stock.`)) return;
  try {
    await API.patch(`/invoices/${lastInvoice.id}/void`);
    showToast('Invoice voided', 'warn');
    hideModal('invoice-modal');
    loadInvoices();
  } catch (e) { showToast(e.message, 'error'); }
}

function printInvoice() { window.print(); }
function printLastInvoice() {
  if (!lastInvoice) return;
  viewInvoice(lastInvoice.id).then(() => window.print());
}

// ——— MODALS ———
function showModal(id) {
  document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
  document.getElementById(id).style.display = 'block';
  document.getElementById('modal-overlay').classList.add('active');
}
function hideModal(id) {
  document.getElementById(id).style.display = 'none';
  const visible = [...document.querySelectorAll('.modal')].some(m => m.style.display !== 'none');
  if (!visible) document.getElementById('modal-overlay').classList.remove('active');
}
function closeModal(e) {
  if (e.target === document.getElementById('modal-overlay')) {
    document.getElementById('modal-overlay').classList.remove('active');
    document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
  }
}

// ——— TOAST ———
function showToast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = type === 'success' ? '✓ ' + msg : type === 'error' ? '✕ ' + msg : '⚠ ' + msg;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3200);
}