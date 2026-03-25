const router = require('express').Router();
const store = require('../data/store');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', (req, res) => {
  const { from, to, customerId, status } = req.query;
  let invoices = [...store.invoices].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (from) invoices = invoices.filter(i => new Date(i.createdAt) >= new Date(from));
  if (to) { const t = new Date(to); t.setHours(23,59,59,999); invoices = invoices.filter(i => new Date(i.createdAt) <= t); }
  if (customerId) invoices = invoices.filter(i => i.customerId === customerId);
  if (status) invoices = invoices.filter(i => i.status === status);
  res.json(invoices);
});

router.get('/:id', (req, res) => {
  const inv = store.invoices.find(i => i.id === req.params.id);
  if (!inv) return res.status(404).json({ error: 'Not found' });
  res.json(inv);
});

router.post('/', (req, res) => {
  const { customerId, items, taxRate = 9, discount = 0, paymentMethod } = req.body;
  if (!items || !items.length) return res.status(400).json({ error: 'Items required' });
  if (!paymentMethod) return res.status(400).json({ error: 'Payment method required' });

  const invoiceItems = [];
  for (const item of items) {
    const product = store.products.find(p => p.id === item.productId);
    if (!product) return res.status(404).json({ error: `Product ${item.productId} not found` });
    if (product.stock < item.quantity) return res.status(400).json({ error: `Insufficient stock for ${product.name}` });
    invoiceItems.push({ productId: product.id, productName: product.name, price: product.price, quantity: item.quantity, subtotal: +(product.price * item.quantity).toFixed(2) });
    product.stock -= item.quantity;
  }

  const subtotal = +invoiceItems.reduce((s, i) => s + i.subtotal, 0).toFixed(2);
  const discountAmt = +(subtotal * discount / 100).toFixed(2);
  const taxable = +(subtotal - discountAmt).toFixed(2);
  const tax = +(taxable * taxRate / 100).toFixed(2);
  const total = +(taxable + tax).toFixed(2);

  let customer = null;
  if (customerId) {
    customer = store.customers.find(c => c.id === customerId);
    if (customer) { customer.totalSpent = +(customer.totalSpent + total).toFixed(2); customer.visits += 1; }
  }

  const invoice = {
    id: `INV-${store.nextIds.invoice++}`,
    customerId: customerId || null,
    customerName: customer ? customer.name : 'Walk-in Customer',
    items: invoiceItems,
    subtotal,
    discount,
    discountAmt,
    taxRate,
    tax,
    total,
    paymentMethod,
    status: 'paid',
    createdBy: req.user.id,
    createdByName: req.user.name,
    createdAt: new Date().toISOString()
  };

  store.invoices.push(invoice);
  res.status(201).json(invoice);
});

router.patch('/:id/void', (req, res) => {
  const inv = store.invoices.find(i => i.id === req.params.id);
  if (!inv) return res.status(404).json({ error: 'Not found' });
  if (inv.status === 'void') return res.status(400).json({ error: 'Already voided' });
  // Restore stock
  for (const item of inv.items) {
    const product = store.products.find(p => p.id === item.productId);
    if (product) product.stock += item.quantity;
  }
  // Update customer totals
  if (inv.customerId) {
    const customer = store.customers.find(c => c.id === inv.customerId);
    if (customer) { customer.totalSpent = Math.max(0, +(customer.totalSpent - inv.total).toFixed(2)); customer.visits = Math.max(0, customer.visits - 1); }
  }
  inv.status = 'void';
  res.json(inv);
});

module.exports = router;