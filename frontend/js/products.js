// ========================
// PRODUCTS MODULE
// ========================

let allProducts = [];

async function loadProducts() {
  try {
    allProducts = await API.get('/products');
    const cats = await API.get('/products/categories');
    const dl = document.getElementById('cat-list');
    if (dl) dl.innerHTML = cats.map(c => `<option value="${c}">`).join('');
    renderProducts(allProducts);
  } catch (e) { showToast('Failed to load products', 'error'); }
}

function renderProducts(products) {
  document.getElementById('product-count').textContent = `${products.length} product${products.length !== 1 ? 's' : ''}`;
  const tbody = document.getElementById('products-tbody');
  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No products found</td></tr>';
    return;
  }
  const isAdmin = currentUser?.role === 'admin';
  tbody.innerHTML = products.map(p => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td>${p.category}</td>
      <td>$${p.price.toFixed(2)}</td>
      <td>
        <span class="badge ${p.stock === 0 ? 'red' : p.stock <= 10 ? 'orange' : 'green'}">
          ${p.stock}
        </span>
      </td>
      <td>${p.unit}</td>
      <td>${p.barcode || '—'}</td>
      <td class="admin-only" style="display:${isAdmin ? '' : 'none'}">
        <button class="btn-icon" onclick='editProduct(${JSON.stringify(p).replace(/'/g,"&#39;")})'>✏️</button>
        <button class="btn-icon danger" onclick="deleteProduct('${p.id}', '${p.name.replace(/'/g, "\\'")}')">🗑</button>
      </td>
    </tr>
  `).join('');
}

function filterProducts(val) {
  const filtered = val ? allProducts.filter(p =>
    p.name.toLowerCase().includes(val.toLowerCase()) ||
    p.category.toLowerCase().includes(val.toLowerCase()) ||
    p.barcode.includes(val)
  ) : allProducts;
  renderProducts(filtered);
}

function editProduct(p) {
  document.getElementById('product-modal-title').textContent = 'Edit Product';
  document.getElementById('edit-product-id').value = p.id;
  document.getElementById('pm-name').value = p.name;
  document.getElementById('pm-category').value = p.category;
  document.getElementById('pm-price').value = p.price;
  document.getElementById('pm-stock').value = p.stock;
  document.getElementById('pm-unit').value = p.unit;
  document.getElementById('pm-barcode').value = p.barcode;
  showModal('add-product-modal');
}

function openAddProduct() {
  document.getElementById('product-modal-title').textContent = 'Add Product';
  document.getElementById('edit-product-id').value = '';
  ['pm-name','pm-category','pm-price','pm-stock','pm-unit','pm-barcode'].forEach(id => document.getElementById(id).value = '');
  showModal('add-product-modal');
}

async function saveProduct() {
  const id = document.getElementById('edit-product-id').value;
  const body = {
    name: document.getElementById('pm-name').value.trim(),
    category: document.getElementById('pm-category').value.trim(),
    price: parseFloat(document.getElementById('pm-price').value),
    stock: parseInt(document.getElementById('pm-stock').value),
    unit: document.getElementById('pm-unit').value.trim() || 'unit',
    barcode: document.getElementById('pm-barcode').value.trim()
  };
  if (!body.name || !body.category || isNaN(body.price) || isNaN(body.stock)) {
    showToast('Please fill all required fields', 'warn'); return;
  }
  try {
    if (id) await API.put(`/products/${id}`, body);
    else await API.post('/products', body);
    showToast(id ? 'Product updated' : 'Product added', 'success');
    hideModal('add-product-modal');
    loadProducts();
  } catch (e) { showToast(e.message, 'error'); }
}

async function deleteProduct(id, name) {
  if (!confirm(`Delete "${name}"?`)) return;
  try {
    await API.delete(`/products/${id}`);
    showToast('Product deleted', 'warn');
    loadProducts();
  } catch (e) { showToast(e.message, 'error'); }
}