// In-memory data store (replace with a real DB in production)
const bcrypt = require('bcryptjs');

const store = {
  users: [
    {
      id: 'u1',
      name: 'Admin User',
      email: 'admin@grocery.com',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      createdAt: new Date().toISOString()
    },
    {
      id: 'u2',
      name: 'Cashier One',
      email: 'cashier@grocery.com',
      password: bcrypt.hashSync('cashier123', 10),
      role: 'cashier',
      createdAt: new Date().toISOString()
    }
  ],

  products: [
    { id: 'p1', name: 'Basmati Rice (5kg)', category: 'Grains', price: 12.50, stock: 120, unit: 'bag', barcode: '1001', createdAt: new Date().toISOString() },
    { id: 'p2', name: 'Sunflower Oil (1L)', category: 'Oils', price: 3.80, stock: 80, unit: 'bottle', barcode: '1002', createdAt: new Date().toISOString() },
    { id: 'p3', name: 'Full Cream Milk (1L)', category: 'Dairy', price: 2.20, stock: 60, unit: 'carton', barcode: '1003', createdAt: new Date().toISOString() },
    { id: 'p4', name: 'Eggs (12pcs)', category: 'Dairy', price: 4.50, stock: 45, unit: 'tray', barcode: '1004', createdAt: new Date().toISOString() },
    { id: 'p5', name: 'Whole Wheat Bread', category: 'Bakery', price: 2.80, stock: 30, unit: 'loaf', barcode: '1005', createdAt: new Date().toISOString() },
    { id: 'p6', name: 'Chicken Breast (1kg)', category: 'Meat', price: 8.90, stock: 25, unit: 'kg', barcode: '1006', createdAt: new Date().toISOString() },
    { id: 'p7', name: 'Tomatoes (1kg)', category: 'Vegetables', price: 1.50, stock: 90, unit: 'kg', barcode: '1007', createdAt: new Date().toISOString() },
    { id: 'p8', name: 'Bananas (1kg)', category: 'Fruits', price: 1.20, stock: 75, unit: 'kg', barcode: '1008', createdAt: new Date().toISOString() },
    { id: 'p9', name: 'Pasta (500g)', category: 'Grains', price: 1.90, stock: 100, unit: 'pack', barcode: '1009', createdAt: new Date().toISOString() },
    { id: 'p10', name: 'Cheddar Cheese (200g)', category: 'Dairy', price: 3.60, stock: 40, unit: 'pack', barcode: '1010', createdAt: new Date().toISOString() }
  ],

  customers: [
    { id: 'c1', name: 'Rajesh Kumar', email: 'rajesh@email.com', phone: '+65 9123 4567', address: '12 Orchard Rd, Singapore', totalSpent: 0, visits: 0, createdAt: new Date().toISOString() },
    { id: 'c2', name: 'Priya Singh', email: 'priya@email.com', phone: '+65 8234 5678', address: '45 Bukit Timah Rd, Singapore', totalSpent: 0, visits: 0, createdAt: new Date().toISOString() },
    { id: 'c3', name: 'Ahmad Bin Yusof', email: 'ahmad@email.com', phone: '+65 9345 6789', address: '78 Tampines St, Singapore', totalSpent: 0, visits: 0, createdAt: new Date().toISOString() }
  ],

  invoices: [],

  nextIds: {
    invoice: 1001
  }
};

// Generate some historical invoices for analytics
function generateSeedInvoices() {
  const now = new Date();
  for (let i = 30; i >= 1; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const numInvoices = Math.floor(Math.random() * 4) + 1;
    for (let j = 0; j < numInvoices; j++) {
      const customer = store.customers[Math.floor(Math.random() * store.customers.length)];
      const numItems = Math.floor(Math.random() * 4) + 1;
      const items = [];
      const usedProducts = new Set();
      for (let k = 0; k < numItems; k++) {
        let product;
        do { product = store.products[Math.floor(Math.random() * store.products.length)]; }
        while (usedProducts.has(product.id));
        usedProducts.add(product.id);
        const qty = Math.floor(Math.random() * 3) + 1;
        items.push({ productId: product.id, productName: product.name, price: product.price, quantity: qty, subtotal: +(product.price * qty).toFixed(2) });
      }
      const subtotal = +items.reduce((s, it) => s + it.subtotal, 0).toFixed(2);
      const tax = +(subtotal * 0.09).toFixed(2);
      const total = +(subtotal + tax).toFixed(2);
      const invoice = {
        id: `INV-${store.nextIds.invoice++}`,
        customerId: customer.id,
        customerName: customer.name,
        items,
        subtotal,
        taxRate: 9,
        tax,
        discount: 0,
        total,
        paymentMethod: ['cash', 'card', 'paynow'][Math.floor(Math.random() * 3)],
        status: 'paid',
        createdBy: 'u1',
        createdAt: date.toISOString()
      };
      store.invoices.push(invoice);
      customer.totalSpent = +(customer.totalSpent + total).toFixed(2);
      customer.visits += 1;
    }
  }
}

generateSeedInvoices();

module.exports = store;
