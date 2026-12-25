import express from 'express';
import { db } from '../store/dbAdapter.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const toDateKey = (val) => {
  if (!val) return '';
  try {
    return new Date(val).toISOString().slice(0, 10);
  } catch {
    return '';
  }
};

// Dashboard Overview
router.get('/dashboard/stats', requireAuth, async (req, res) => {
  try {
    const [bills, products, onlineOrders, customers, expenses] = await Promise.all([
      db.find('bills'),
      db.find('products'),
      db.find('onlineOrders'),
      db.find('customers'),
      db.find('expenses')
    ]);

    const completedBills = bills.filter(b => b.status === 'completed');
    const todayStr = new Date().toISOString().slice(0, 10);
    const todaysBills = completedBills.filter(b => toDateKey(b.createdAt) === todayStr);

    const todaysSales = todaysBills.reduce((s, b) => s + Number(b.grandTotal || 0), 0);
    const totalRevenue = completedBills.reduce((s, b) => s + Number(b.grandTotal || 0), 0);
    const lowStockProducts = products.filter(p => (p.stock || 0) <= (p.lowStockThreshold || 10));
    const pendingOnlineOrders = onlineOrders.filter(o => !['completed', 'cancelled'].includes(o.status));
    const totalKhataDue = customers.reduce((s, c) => s + Number(c.khataBalance || 0), 0);
    const totalExpenses = expenses.filter(e => e.type === 'expense').reduce((s, e) => s + Number(e.amount || 0), 0);

    res.json({
      todaysSales: Number(todaysSales.toFixed(2)),
      todaysBillsCount: todaysBills.length,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalBillsCount: completedBills.length,
      heldBillsCount: bills.filter(b => b.status === 'held').length,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      pendingOnlineOrdersCount: pendingOnlineOrders.length,
      totalKhataDue: Number(totalKhataDue.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      recentBills: completedBills.slice(0, 8),
      recentOnlineOrders: onlineOrders.slice(0, 6)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Customers / CRM / Khata
router.get('/customers', requireAuth, async (req, res) => {
  res.json(await db.find('customers'));
});

router.post('/customers', requireAuth, async (req, res) => {
  const c = await db.create('customers', {
    name: req.body.name,
    phone: req.body.phone,
    email: req.body.email || '',
    khataBalance: Number(req.body.khataBalance) || 0,
    totalSpent: Number(req.body.totalSpent) || 0,
    visits: Number(req.body.visits) || 0,
    notes: req.body.notes || ''
  });
  res.status(201).json(c);
});

router.post('/customers/:id/khata-pay', requireAuth, async (req, res) => {
  const cust = await db.findById('customers', req.params.id);
  if (!cust) return res.status(404).json({ error: 'Customer not found' });
  const amount = Number(req.body.amount) || 0;
  const nextBalance = Math.max(0, (cust.khataBalance || 0) - amount);
  const updated = await db.updateById('customers', cust._id, { khataBalance: nextBalance });
  await db.create('expenses', {
    title: `Khata Payment from ${cust.name}`,
    category: 'Khata Recovery',
    amount,
    type: 'income',
    paymentMethod: req.body.paymentMethod || 'upi'
  });
  res.json(updated);
});

router.delete('/customers/:id', requireAuth, async (req, res) => {
  await db.deleteById('customers', req.params.id);
  res.json({ success: true });
});

// Suppliers & Purchases / ERP
router.get('/suppliers', requireAuth, async (req, res) => {
  res.json(await db.find('suppliers'));
});

router.post('/suppliers', requireAuth, async (req, res) => {
  res.status(201).json(await db.create('suppliers', req.body));
});

router.delete('/suppliers/:id', requireAuth, async (req, res) => {
  await db.deleteById('suppliers', req.params.id);
  res.json({ success: true });
});

router.get('/purchases', requireAuth, async (req, res) => {
  res.json(await db.find('purchases'));
});

router.post('/purchases', requireAuth, async (req, res) => {
  try {
    const p = req.body;
    const created = await db.create('purchases', p);
    // Stock Inward: increment product stock
    for (const item of p.items || []) {
      if (item.productId) {
        const prod = await db.findById('products', item.productId);
        if (prod) {
          await db.updateById('products', prod._id, {
            stock: (prod.stock || 0) + Number(item.qty || 0),
            available: true
          });
        }
      }
    }
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sticky Notes
router.get('/sticky-notes', requireAuth, async (req, res) => {
  const notes = await db.find('stickyNotes');
  notes.sort((a, b) => Number(b.pinned) - Number(a.pinned));
  res.json(notes);
});

router.post('/sticky-notes', requireAuth, async (req, res) => {
  const created = await db.create('stickyNotes', {
    ...req.body,
    author: req.user?.name || 'Staff'
  });
  res.status(201).json(created);
});

router.put('/sticky-notes/:id', requireAuth, async (req, res) => {
  const updated = await db.updateById('stickyNotes', req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Note not found' });
  res.json(updated);
});

router.delete('/sticky-notes/:id', requireAuth, async (req, res) => {
  await db.deleteById('stickyNotes', req.params.id);
  res.json({ success: true });
});

// Business Tools: Attendance & Finance
router.get('/attendance', requireAuth, async (req, res) => {
  res.json(await db.find('attendance'));
});

router.post('/attendance', requireAuth, async (req, res) => {
  const staffId = req.body.staffId || req.user.id;
  const date = req.body.date || new Date().toISOString().slice(0, 10);
  const existing = await db.findOne('attendance', { staffId, date });
  if (existing) {
    return res.status(400).json({ error: 'Attendance already marked for today (1/Day rule)' });
  }
  const record = await db.create('attendance', {
    staffId,
    staffName: req.body.staffName || req.user.name,
    date,
    checkIn: req.body.checkIn || new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    checkOut: req.body.checkOut || '',
    status: req.body.status || 'present',
    notes: req.body.notes || ''
  });
  res.status(201).json(record);
});

router.put('/attendance/:id', requireAuth, async (req, res) => {
  const updated = await db.updateById('attendance', req.params.id, req.body);
  res.json(updated);
});

router.get('/expenses', requireAuth, async (req, res) => {
  res.json(await db.find('expenses'));
});

router.post('/expenses', requireAuth, async (req, res) => {
  res.status(201).json(await db.create('expenses', req.body));
});

router.delete('/expenses/:id', requireAuth, async (req, res) => {
  await db.deleteById('expenses', req.params.id);
  res.json({ success: true });
});

// Reports (Daily, Weekly, Monthly, GST)
router.get('/reports', requireAuth, async (req, res) => {
  const bills = (await db.find('bills')).filter(b => b.status === 'completed');
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const monthAgo = new Date(now.getTime() - 30 * 86400000);

  const summarize = (list) => ({
    count: list.length,
    subtotal: Number(list.reduce((s, b) => s + Number(b.subtotal || 0), 0).toFixed(2)),
    discount: Number(list.reduce((s, b) => s + Number(b.discountAmount || 0), 0).toFixed(2)),
    gst: Number(list.reduce((s, b) => s + Number(b.gstAmount || 0), 0).toFixed(2)),
    cgst: Number((list.reduce((s, b) => s + Number(b.gstAmount || 0), 0) / 2).toFixed(2)),
    sgst: Number((list.reduce((s, b) => s + Number(b.gstAmount || 0), 0) / 2).toFixed(2)),
    total: Number(list.reduce((s, b) => s + Number(b.grandTotal || 0), 0).toFixed(2))
  });

  const daily = summarize(bills.filter(b => toDateKey(b.createdAt) === todayStr));
  const weekly = summarize(bills.filter(b => new Date(b.createdAt) >= weekAgo));
  const monthly = summarize(bills.filter(b => new Date(b.createdAt) >= monthAgo));

  const byPayment = ['cash', 'upi', 'card', 'khata'].map(method => ({
    method,
    ...summarize(bills.filter(b => b.paymentMethod === method))
  }));

  res.json({ daily, weekly, monthly, byPayment, bills });
});

// Settings
router.get('/settings', requireAuth, async (req, res) => {
  const list = await db.find('settings');
  res.json(list[0] || {});
});

router.put('/settings', requireAuth, async (req, res) => {
  const list = await db.find('settings');
  if (list[0]) {
    res.json(await db.updateById('settings', list[0]._id, req.body));
  } else {
    res.status(201).json(await db.create('settings', req.body));
  }
});

// Generic Business Tools CRUD (CRM Leads, ERP Transfers, Job Cards, Salary Payouts, Projects, Helpdesk)
const businessCollections = [
  { path: 'crm-leads', col: 'crmLeads' },
  { path: 'erp-transfers', col: 'erpTransfers' },
  { path: 'erp-jobcards', col: 'erpJobCards' },
  { path: 'salary-payouts', col: 'salaryPayouts' },
  { path: 'projects', col: 'projects' },
  { path: 'helpdesk', col: 'helpdeskTickets' }
];

for (const { path: routePath, col } of businessCollections) {
  router.get(`/${routePath}`, requireAuth, async (req, res) => {
    res.json(await db.find(col));
  });
  router.post(`/${routePath}`, requireAuth, async (req, res) => {
    res.status(201).json(await db.create(col, req.body));
  });
  router.put(`/${routePath}/:id`, requireAuth, async (req, res) => {
    const updated = await db.updateById(col, req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Not found' });
    res.json(updated);
  });
  router.delete(`/${routePath}/:id`, requireAuth, async (req, res) => {
    await db.deleteById(col, req.params.id);
    res.json({ success: true });
  });
}

// Public Reviews (>= 4.5 only for Website) & Admin Feedback & Reviews (All)
router.get('/public/reviews', async (req, res) => {
  const all = await db.find('reviews');
  res.json(all.filter((r) => Number(r.rating) >= 4.5));
});

router.post('/public/reviews', async (req, res) => {
  const { customerName, customerPhone, billNumber, rating, comment } = req.body;
  const numRating = Number(rating);
  if (!numRating || numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Rating between 1 and 5 is required' });
  }
  const created = await db.create('reviews', {
    customerName: (customerName || 'Guest').trim(),
    customerPhone: customerPhone || '',
    billNumber: billNumber || '',
    rating: numRating,
    comment: (comment || '').trim(),
    isPublic: numRating >= 4.5
  });
  res.status(201).json(created);
});

router.get('/reviews', requireAuth, async (req, res) => {
  res.json(await db.find('reviews'));
});

router.delete('/reviews/:id', requireAuth, async (req, res) => {
  await db.deleteById('reviews', req.params.id);
  res.json({ success: true });
});

export default router;
