const router = require('express').Router();
const store = require('../data/store');
const { authenticate, adminOnly } = require('../middleware/auth');

router.use(authenticate, adminOnly);

router.get('/dashboard', (req, res) => {
  const paid = store.invoices.filter(i => i.status === 'paid');
  const today = new Date(); today.setHours(0,0,0,0);
  const todayInvoices = paid.filter(i => new Date(i.createdAt) >= today);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthInvoices = paid.filter(i => new Date(i.createdAt) >= monthStart);

  // Last 7 days sales
  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const next = new Date(d); next.setDate(next.getDate() + 1);
    const dayInv = paid.filter(inv => new Date(inv.createdAt) >= d && new Date(inv.createdAt) < next);
    last7.push({ date: d.toISOString().split('T')[0], sales: +dayInv.reduce((s, i) => s + i.total, 0).toFixed(2), count: dayInv.length });
  }

  // Top products
  const productSales = {};
  for (const inv of paid) {
    for (const item of inv.items) {
      if (!productSales[item.productId]) productSales[item.productId] = { name: item.productName, qty: 0, revenue: 0 };
      productSales[item.productId].qty += item.quantity;
      productSales[item.productId].revenue = +(productSales[item.productId].revenue + item.subtotal).toFixed(2);
    }
  }
  const topProducts = Object.values(productSales).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

  // Category breakdown
  const catMap = {};
  for (const inv of paid) {
    for (const item of inv.items) {
      const p = store.products.find(p => p.id === item.productId);
      const cat = p ? p.category : 'Unknown';
      catMap[cat] = +(( catMap[cat] || 0) + item.subtotal).toFixed(2);
    }
  }
  const categoryBreakdown = Object.entries(catMap).map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue);

  // Payment methods
  const paymentMap = {};
  for (const inv of paid) { paymentMap[inv.paymentMethod] = (paymentMap[inv.paymentMethod] || 0) + 1; }
  const paymentMethods = Object.entries(paymentMap).map(([method, count]) => ({ method, count }));

  // Low stock
  const lowStock = store.products.filter(p => p.stock <= 10).sort((a, b) => a.stock - b.stock);

  res.json({
    today: { revenue: +todayInvoices.reduce((s,i)=>s+i.total,0).toFixed(2), invoices: todayInvoices.length },
    month: { revenue: +monthInvoices.reduce((s,i)=>s+i.total,0).toFixed(2), invoices: monthInvoices.length },
    total: { revenue: +paid.reduce((s,i)=>s+i.total,0).toFixed(2), invoices: paid.length },
    customers: store.customers.length,
    products: store.products.length,
    last7DaysSales: last7,
    topProducts,
    categoryBreakdown,
    paymentMethods,
    lowStock
  });
});

router.get('/sales', (req, res) => {
  const { from, to, groupBy = 'day' } = req.query;
  let invoices = store.invoices.filter(i => i.status === 'paid');
  if (from) invoices = invoices.filter(i => new Date(i.createdAt) >= new Date(from));
  if (to) { const t = new Date(to); t.setHours(23,59,59,999); invoices = invoices.filter(i => new Date(i.createdAt) <= t); }

  const grouped = {};
  for (const inv of invoices) {
    const d = new Date(inv.createdAt);
    let key;
    if (groupBy === 'month') key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    else key = d.toISOString().split('T')[0];
    if (!grouped[key]) grouped[key] = { date: key, revenue: 0, invoices: 0, items: 0 };
    grouped[key].revenue = +(grouped[key].revenue + inv.total).toFixed(2);
    grouped[key].invoices += 1;
    grouped[key].items += inv.items.reduce((s,i) => s+i.quantity, 0);
  }
  res.json(Object.values(grouped).sort((a,b) => a.date.localeCompare(b.date)));
});

module.exports = router;