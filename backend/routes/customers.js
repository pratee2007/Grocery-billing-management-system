const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const store = require('../data/store');
const { authenticate, adminOnly } = require('../middleware/auth');

router.use(authenticate);

router.get('/', (req, res) => {
  const { search } = req.query;
  let customers = [...store.customers];
  if (search) customers = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );
  res.json(customers);
});

router.get('/:id', (req, res) => {
  const c = store.customers.find(c => c.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Not found' });
  const invoices = store.invoices.filter(i => i.customerId === c.id);
  res.json({ ...c, invoices });
});

router.post('/', (req, res) => {
  const { name, email, phone, address } = req.body;
  if (!name || !phone) return res.status(400).json({ error: 'name and phone required' });
  const customer = { id: uuidv4(), name, email: email || '', phone, address: address || '', totalSpent: 0, visits: 0, createdAt: new Date().toISOString() };
  store.customers.push(customer);
  res.status(201).json(customer);
});

router.put('/:id', (req, res) => {
  const idx = store.customers.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const { name, email, phone, address } = req.body;
  const c = store.customers[idx];
  store.customers[idx] = { ...c, name: name ?? c.name, email: email ?? c.email, phone: phone ?? c.phone, address: address ?? c.address };
  res.json(store.customers[idx]);
});

router.delete('/:id', adminOnly, (req, res) => {
  const idx = store.customers.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  store.customers.splice(idx, 1);
  res.json({ message: 'Deleted' });
});

module.exports = router;