const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const store = require('../data/store');
const { authenticate, adminOnly } = require('../middleware/auth');

router.use(authenticate);

router.get('/', (req, res) => {
  const { search, category } = req.query;
  let products = [...store.products];
  if (search) products = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.barcode === search);
  if (category) products = products.filter(p => p.category === category);
  res.json(products);
});

router.get('/categories', (req, res) => {
  const cats = [...new Set(store.products.map(p => p.category))].sort();
  res.json(cats);
});

router.get('/:id', (req, res) => {
  const p = store.products.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json(p);
});

router.post('/', adminOnly, (req, res) => {
  const { name, category, price, stock, unit, barcode } = req.body;
  if (!name || !category || price === undefined || stock === undefined) {
    return res.status(400).json({ error: 'name, category, price, stock required' });
  }
  if (barcode && store.products.find(p => p.barcode === barcode)) {
    return res.status(400).json({ error: 'Barcode already exists' });
  }
  const product = { id: uuidv4(), name, category, price: +price, stock: +stock, unit: unit || 'unit', barcode: barcode || '', createdAt: new Date().toISOString() };
  store.products.push(product);
  res.status(201).json(product);
});

router.put('/:id', adminOnly, (req, res) => {
  const idx = store.products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const { name, category, price, stock, unit, barcode } = req.body;
  const p = store.products[idx];
  store.products[idx] = { ...p, name: name ?? p.name, category: category ?? p.category, price: price !== undefined ? +price : p.price, stock: stock !== undefined ? +stock : p.stock, unit: unit ?? p.unit, barcode: barcode ?? p.barcode };
  res.json(store.products[idx]);
});

router.delete('/:id', adminOnly, (req, res) => {
  const idx = store.products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  store.products.splice(idx, 1);
  res.json({ message: 'Deleted' });
});

module.exports = router;