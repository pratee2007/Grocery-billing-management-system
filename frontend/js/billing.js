// ========================
// BILLING MODULE
// ========================

let cart = [];
let selectedCustomer = null;
let customerSearchTimeout = null;
let productSearchTimeout = null;
const TAX_RATE = 9;

function resetBilling() {
  cart = [];
  selectedCustomer = null;
  document.getElementById('customer-search').value = '';
  document.getElementById('product-search').value = '';
  document.getElementById('customer-dropdown').style.display = 'none';
  document.getElementById('product-dropdown').style.display = 'none';
  document.getElementById('selected-customer').style.display = 'none';
  document.getElementById('discount-input').value = 0;
  renderCart();
}

// ——— CUSTOMER SEARCH ———
function searchCustomer(val) {
  clearTimeout(customerSearchTimeout);
  if (!val.trim()) { document.getElementById('customer-dropdown').style.display = 'none'; return; }
  customerSearchTimeout = setTimeout(async () => {
    try {
      const data = await API.get(`/customers?search=${encodeURIComponent(val)}`);
      const dd = document.getElementById('customer-dropdown');
      if (!data.length) { dd.style.display = 'none'; return; }
      dd.innerHTML = data.map(c => `
        <div class="dropdown-item" onclick="selectCustomer(${JSON.stringify(c).replace(/"/g,'&quot;')})">
          <span>${c.name}</span>
          <span class="item-stock">${c.phone}</span>
        </div>
      `).join('');
      dd.style.display = 'block';
    } catch {}
  }, 300);
}

function selectCustomer(c) {
  selectedCustomer = c;
  document.getElementById('customer-search').value = '';
  document.getElementById('customer-dropdown').style.display = 'none';
  const el = document.getElementById('selected-customer');
  el.style.display = 'flex';
  el.innerHTML = `
    <div>
      <div class="cust-name">${c.name}</div>
      <div class="cust-phone">${c.phone} ${c.email ? '• ' + c.email : ''}</div>
    </div>
    <button class="btn-icon" onclick="clearCustomer()">✕</button>
  `;
}

function clearCustomer() {
  selectedCustomer = null;
  document.getElementById('selected-customer').style.display = 'none';
}

// ——— PRODUCT SEARCH ———
function searchProduct(val) {
  clearTimeout(productSearchTimeout);
  if (!val.trim()) { document.getElementById('product-dropdown').style.display = 'none'; return; }
  productSearchTimeout = setTimeout(async () => {
    try {
      const data = await API.get(`/products?search=${encodeURIComponent(val)}`);
      const dd = document.getElementById('product-dropdown');
      if (!data.length) {
        dd.innerHTML = '<div class="dropdown-item" style="color:var(--text-light)">No products found</div>';
        dd.style.display = 'block'; return;
      }
      dd.innerHTML = data.map(p => `
        <div class="dropdown-item" onclick="addToCart(${JSON.stringify(p).replace(/"/g,'&quot;')})">
          <span>${p.name} <small style="color:var(--text-light)">(${p.category})</small></span>
          <span>
            <span class="item-price">$${p.price.toFixed(2)}</span>
            <span class="item-stock">Stock: ${p.stock}</span>
          </span>
        </div>
      `).join('');
      dd.style.display = 'block';
    } catch {}
  }, 300);
}

function addToCart(product) {
  if (product.stock === 0) { showToast('Out of stock!', 'error'); return; }
  const existing = cart.find(i => i.productId === product.id);
  if (existing) {
    if (existing.quantity >= product.stock) { showToast('Max stock reached', 'warn'); return; }
    existing.quantity++;
    existing.subtotal = +(existing.price * existing.quantity).toFixed(2);
  } else {
    cart.push({ productId: product.id, productName: product.name, price: product.price, quantity: 1, subtotal: product.price, maxStock: product.stock });
  }
  document.getElementById('product-search').value = '';
  document.getElementById('product-dropdown').style.display = 'none';
  renderCart();
}

function changeQty(productId, delta) {
  const item = cart.find(i => i.productId === productId);
  if (!item) return;
  item.quantity = Math.max(1, Math.min(item.quantity + delta, item.maxStock));
  item.subtotal = +(item.price * item.quantity).toFixed(2);
  if (item.quantity === 0) cart = cart.filter(i => i.productId !== productId);
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter(i => i.productId !== productId);
  renderCart();
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const empty = document.getElementById('cart-empty');
  if (!cart.length) {
    container.innerHTML = '';
    empty.style.display = 'block';
    recalcTotals();
    return;
  }
  empty.style.display = 'none';
  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-name">
        ${item.productName}
        <div class="cart-item-price">$${item.price.toFixed(2)} each</div>
      </div>
      <div class="qty-control">
        <button class="qty-btn" onclick="changeQty('${item.productId}', -1)">−</button>
        <div class="qty-num">${item.quantity}</div>
        <button class="qty-btn" onclick="changeQty('${item.productId}', 1)">+</button>
      </div>
      <div class="cart-item-sub">$${item.subtotal.toFixed(2)}</div>
      <button class="btn-icon danger" onclick="removeFromCart('${item.productId}')">✕</button>
    </div>
  `).join('');
  recalcTotals();
}

function recalcTotals() {
  const subtotal = cart.reduce((s, i) => s + i.subtotal, 0);
  const discount = Math.min(100, Math.max(0, parseFloat(document.getElementById('discount-input').value) || 0));
  const afterDiscount = subtotal * (1 - discount / 100);
  const tax = afterDiscount * TAX_RATE / 100;
  const total = afterDiscount + tax;
  document.getElementById('sum-subtotal').textContent = `$${subtotal.toFixed(2)}`;
  document.getElementById('sum-tax').textContent = `$${tax.toFixed(2)}`;
  document.getElementById('sum-total').textContent = `$${total.toFixed(2)}`;
}

async function createInvoice() {
  if (!cart.length) { showToast('Add items to cart first', 'warn'); return; }
  const paymentMethod = document.querySelector('input[name="pm"]:checked')?.value || 'cash';
  const discount = parseFloat(document.getElementById('discount-input').value) || 0;
  const btn = document.getElementById('create-invoice-btn');
  btn.disabled = true; btn.textContent = 'Processing…';
  try {
    const inv = await API.post('/invoices', {
      customerId: selectedCustomer?.id || null,
      items: cart.map(i => ({ productId: i.productId, quantity: i.quantity })),
      discount,
      paymentMethod
    });
    lastInvoice = inv;
    // Show success
    document.getElementById('success-invoice-id').textContent = inv.id;
    document.getElementById('success-total').textContent = `Total: $${inv.total.toFixed(2)} — ${paymentMethod.toUpperCase()}`;
    resetBilling();
    showModal('invoice-success-modal');
    showToast(`Invoice ${inv.id} created!`, 'success');
  } catch (e) {
    showToast(e.message || 'Failed to create invoice', 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Generate Invoice';
  }
}

function newBill() {
  hideModal('invoice-success-modal');
  resetBilling();
}