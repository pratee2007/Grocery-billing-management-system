const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const store = require('../data/store');
const { JWT_SECRET, authenticate, adminOnly } = require('../middleware/auth');

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = store.users.find(u => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '12h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// Get all users (admin only)
router.get('/users', authenticate, adminOnly, (req, res) => {
  res.json(store.users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt })));
});

// Create user (admin only)
router.post('/users', authenticate, adminOnly, (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ error: 'All fields required' });
  if (store.users.find(u => u.email === email)) return res.status(400).json({ error: 'Email already exists' });
  const user = { id: uuidv4(), name, email, password: bcrypt.hashSync(password, 10), role, createdAt: new Date().toISOString() };
  store.users.push(user);
  res.status(201).json({ id: user.id, name, email, role, createdAt: user.createdAt });
});

// Delete user (admin only)
router.delete('/users/:id', authenticate, adminOnly, (req, res) => {
  const idx = store.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  if (store.users[idx].role === 'admin' && store.users.filter(u => u.role === 'admin').length === 1) {
    return res.status(400).json({ error: 'Cannot delete last admin' });
  }
  store.users.splice(idx, 1);
  res.json({ message: 'Deleted' });
});

module.exports = router;