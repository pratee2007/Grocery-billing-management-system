// ========================
// USERS MODULE
// ========================

async function loadUsers() {
  try {
    const users = await API.get('/auth/users');
    const tbody = document.getElementById('users-tbody');
    if (!users.length) { tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No users</td></tr>'; return; }
    tbody.innerHTML = users.map(u => `
      <tr>
        <td><strong>${u.name}</strong></td>
        <td>${u.email}</td>
        <td><span class="badge ${u.role === 'admin' ? 'green' : 'grey'}">${u.role}</span></td>
        <td>${new Date(u.createdAt).toLocaleDateString()}</td>
        <td>
          ${u.id !== currentUser.id ? `<button class="btn-icon danger" onclick="deleteUser('${u.id}', '${u.name.replace(/'/g,"\\'")}')">🗑</button>` : '<span style="color:var(--text-light);font-size:12px">You</span>'}
        </td>
      </tr>
    `).join('');
  } catch (e) { showToast('Failed to load users', 'error'); }
}

async function saveUser() {
  const body = {
    name: document.getElementById('um-name').value.trim(),
    email: document.getElementById('um-email').value.trim(),
    password: document.getElementById('um-password').value,
    role: document.getElementById('um-role').value
  };
  if (!body.name || !body.email || !body.password) { showToast('All fields required', 'warn'); return; }
  if (body.password.length < 6) { showToast('Password must be at least 6 characters', 'warn'); return; }
  try {
    await API.post('/auth/users', body);
    showToast('User created', 'success');
    hideModal('add-user-modal');
    ['um-name','um-email','um-password'].forEach(f => document.getElementById(f).value = '');
    loadUsers();
  } catch (e) { showToast(e.message, 'error'); }
}

async function deleteUser(id, name) {
  if (!confirm(`Delete user "${name}"?`)) return;
  try {
    await API.delete(`/auth/users/${id}`);
    showToast('User deleted', 'warn');
    loadUsers();
  } catch (e) { showToast(e.message, 'error'); }
}