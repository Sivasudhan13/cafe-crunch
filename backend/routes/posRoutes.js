import express from 'express';
import { db } from '../store/dbAdapter.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

async function decrementStock(items = []) {
  for (const item of items) {
    if (!item.productId) continue;
    const prod = await db.findById('products', item.productId);
    if (prod) {
      const nextStock = Math.max(0, (prod.stock || 0) - (Number(item.qty) || 1));
      await db.updateById('products', prod._id, {
        stock: nextStock,
        available: nextStock > 0 ? prod.available : false
      });
    }
  }
}

// Public Digital Invoice Link
router.get('/public/invoice/:billNumber', async (req, res) => {
  const bill = await db.findOne('bills', { billNumber: req.params.billNumber })
    || await db.findById('bills', req.params.billNumber);
  if (!bill) return res.status(404).json({ error: 'Invoice not found' });
  const settingsList = await db.find('settings');
  res.json({ bill, cafe: settingsList[0] || {} });
});

// Public Online Order Placement from Cafe Crunch Website
router.post('/public/orders', async (req, res) => {
  try {
    const { customerName, customerPhone, customerId, orderType, tableNumber, address, items, notes } = req.body;
    if (!customerName || !customerPhone || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Name, phone, and at least one item are required' });
    }
    const subtotal = items.reduce((s, i) => s + (Number(i.price) * Number(i.qty)), 0);
    const gstAmount = Number((subtotal * 0.05).toFixed(2));
    const grandTotal = Number((subtotal + gstAmount).toFixed(2));
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;

    if (customerId && address) {
      const cust = await db.findById('customers', customerId);
      if (cust && !cust.address) {
        await db.updateById('customers', customerId, { address });
      }
    }

    const created = await db.create('onlineOrders', {
      orderNumber,
      customerName,
      customerPhone,
      orderType: orderType || 'delivery',
      tableNumber: tableNumber || '',
      address: address || '',
      items: items.map(i => ({
        productId: i.productId || i._id,
        name: i.name,
        price: Number(i.price),
        qty: Number(i.qty),
        gstRate: Number(i.gstRate ?? 5),
        total: Number(i.price) * Number(i.qty)
      })),
      subtotal,
      gstAmount,
      grandTotal,
      paymentMethod: 'cod',
      status: 'pending',
      notes: notes || ''
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public Order Tracking
router.get('/public/orders/:orderNumber', async (req, res) => {
  const order = await db.findOne('onlineOrders', { orderNumber: req.params.orderNumber });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// Public Customer Order History (by phone)
router.get('/public/customer/orders', async (req, res) => {
  const phone = (req.query.phone || '').trim();
  if (!phone) return res.json([]);
  const allOrders = await db.find('onlineOrders');
  const mine = allOrders.filter((o) => o.customerPhone === phone);
  res.json(mine);
});

// Admin / Staff Online Orders Management (Cafe Crunch Section)
router.get('/online-orders', requireAuth, async (req, res) => {
  const orders = await db.find('onlineOrders');
  res.json(orders);
});

router.patch('/online-orders/:id/status', requireAuth, async (req, res) => {
  const { status } = req.body;
  const updated = await db.updateById('onlineOrders', req.params.id, { status });
  if (!updated) return res.status(404).json({ error: 'Order not found' });
  res.json(updated);
});

router.post('/online-orders/:id/convert-bill', requireAuth, async (req, res) => {
  try {
    const order = await db.findById('onlineOrders', req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const billNumber = `CC-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
    const bill = await db.create('bills', {
      billNumber,
      type: 'online',
      tableNumber: order.tableNumber || '',
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      items: order.items,
      subtotal: order.subtotal,
      discountType: 'flat',
      discountValue: 0,
      discountAmount: 0,
      gstAmount: order.gstAmount,
      grandTotal: order.grandTotal,
      paymentMethod: order.paymentMethod || 'upi',
      paymentStatus: 'paid',
      status: 'completed',
      kotPrinted: true,
      createdBy: req.user?.name || 'Staff',
      notes: `Online Order ${order.orderNumber}`
    });

    await decrementStock(order.items);
    const updatedOrder = await db.updateById('onlineOrders', order._id, {
      status: 'completed',
      billId: bill.billNumber
    });

    res.json({ bill, order: updatedOrder });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POS Bills
router.get('/bills', requireAuth, async (req, res) => {
  const bills = await db.find('bills');
  res.json(bills);
});

router.post('/bills', requireAuth, async (req, res) => {
  try {
    const b = req.body;
    const billNumber = b.billNumber || `CC-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
    const bill = await db.create('bills', {
      ...b,
      billNumber,
      createdBy: b.createdBy || req.user?.name || 'Staff'
    });

    if (bill.status === 'completed') {
      await decrementStock(bill.items);
      if (bill.customerId) {
        const cust = await db.findById('customers', bill.customerId);
        if (cust) {
          await db.updateById('customers', cust._id, {
            totalSpent: (cust.totalSpent || 0) + Number(bill.grandTotal),
            visits: (cust.visits || 0) + 1,
            lastVisit: new Date().toISOString(),
            khataBalance: bill.paymentMethod === 'khata'
              ? (cust.khataBalance || 0) + Number(bill.grandTotal)
              : cust.khataBalance
          });
        }
      }
    }
    res.status(201).json(bill);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/bills/:id', requireAuth, async (req, res) => {
  const prev = await db.findById('bills', req.params.id);
  if (!prev) return res.status(404).json({ error: 'Bill not found' });
  const updated = await db.updateById('bills', req.params.id, req.body);
  if (prev.status === 'held' && updated.status === 'completed') {
    await decrementStock(updated.items);
  }
  res.json(updated);
});

router.delete('/bills/:id', requireAuth, async (req, res) => {
  const deleted = await db.deleteById('bills', req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Bill not found' });
  res.json({ success: true });
});

// Offline Bills Auto-Sync
router.post('/bills/sync', requireAuth, async (req, res) => {
  try {
    const { bills } = req.body;
    if (!Array.isArray(bills)) return res.status(400).json({ error: 'bills array required' });
    const synced = [];
    for (const b of bills) {
      const existing = await db.findOne('bills', { billNumber: b.billNumber });
      if (!existing) {
        const created = await db.create('bills', {
          ...b,
          offlineSynced: true,
          createdBy: b.createdBy || req.user?.name || 'Staff'
        });
        if (created.status === 'completed') {
          await decrementStock(created.items);
        }
        synced.push(created);
      }
    }
    res.json({ syncedCount: synced.length, synced });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
