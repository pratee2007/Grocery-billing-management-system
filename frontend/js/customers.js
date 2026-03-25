// ========================
// CUSTOMERS MODULE
// ========================

let allCustomers = [];

async function loadCustomers() {
  try {
    allCustomers = await API.get('/customers');
    renderCustomers(allCustomers);
  } catch (e) { showToast('Failed to load customers', 'error'); }
}

function renderCustomers(customers) {
  document.getElementById('customer-count').textContent = `${customers.length} customer${customers.length !== 1 ? 's' : ''}`;
  const tbody = document.getElementById('customers-tbody');
  if (!customers.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No customers found</td></tr>';
    return;
  }
  tbody.innerHTML = customers.map(c => `
    <tr>
      <td><strong>${c.name}</strong></td>
      <td>${c.phone}</td>
      <td>${c.email || '—'}</td>
      <td>${c.visits}</td>
      <td><strong>$${(c.totalSpent || 0).toFixed(2)}</strong></td>
      <td>
        <button class="btn-icon" onclick='editCustomer(${JSON.stringify(c).replace(/'/g,"&#39;")})'>✏️</button>
        ${currentUser?.role === 'admin' ? `<button class="btn-icon danger" onclick="deleteCustomer('${c.id}', '${c.name.replace(/'/g,"\\'")}')">🗑</button>` : ''}
      </td>
    </tr>
  `).join('');
}

function filterCustomers(val) {
  const filtered = val ? allCustomers.filter(c =>
    c.name.toLowerCase().includes(val.toLowerCase()) ||
    c.phone.includes(val) ||
    (c.email || '').toLowerCase().includes(val.toLowerCase())
  ) : allCustomers;
  renderCustomers(filtered);
}

function editCustomer(c) {
  document.getElementById('customer-modal-title').textContent = 'Edit Customer';
  document.getElementById('edit-customer-id').value = c.id;
  document.getElementById('cm-name').value = c.name;
  document.getElementById('cm-phone').value = c.phone;
  document.getElementById('cm-email').value = c.email || '';
  document.getElementById('cm-address').value = c.address || '';
  showModal('add-customer-modal');
}

async function saveCustomer() {
  const id = document.getElementById('edit-customer-id').value;
  const body = {
    name: document.getElementById('cm-name').value.trim(),
    phone: document.getElementById('cm-phone').value.trim(),
    email: document.getElementById('cm-email').value.trim(),
    address: document.getElementById('cm-address').value.trim()
  };
  if (!body.name || !body.phone) { showToast('Name and phone are required', 'warn'); return; }
  try {
    const saved = id ? await API.put(`/customers/${id}`, body) : await API.post('/customers', body);
    showToast(id ? 'Customer updated' : 'Customer added', 'success');
    hideModal('add-customer-modal');
    // Reset form
    document.getElementById('edit-customer-id').value = '';
    ['cm-name','cm-phone','cm-email','cm-address'].forEach(f => document.getElementById(f).value = '');
    document.getElementById('customer-modal-title').textContent = 'Add Customer';
    // If on billing page, select the customer
    if (document.getElementById('page-billing').classList.contains('active') && !id) {
      selectCustomer(saved);
    }
    loadCustomers();
  } catch (e) { showToast(e.message, 'error'); }
}

async function deleteCustomer(id, name) {
  if (!confirm(`Delete customer "${name}"?`)) return;
  try {
    await API.delete(`/customers/${id}`);
    showToast('Customer deleted', 'warn');
    loadCustomers();
  } catch (e) { showToast(e.message, 'error'); }
}